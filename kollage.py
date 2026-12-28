"""supernice. Kollage

Klon des Image Composer aus ComfyUI-Pixaroma (MIT, siehe LICENSE-Pixaroma.txt):
feste kurze Kante, immer Vielfache von 32, keine 50 MB Grenze beim Speichern.
"""
import io
import json
import os
import time

import numpy as np
import torch
from PIL import Image, ImageChops, ImageCms, ImageFilter, ImageOps

import folder_paths
from server import PromptServer

from .bg_removal import get_birefnet_inventory, is_birefnet_model_id, run_birefnet_on_pil
from .fx_adjust import _fx_seed, apply_fx, is_neutral

_PREVIEW = "supernice_kollage_preview"
_SRGB = ImageCms.createProfile("sRGB")


class _Any(str):
    def __ne__(self, other):
        return False


class _FlexOptional(dict):
    """Platzhalter Eingaenge image_1, image_2, ... legt der Editor selbst an."""

    def __getitem__(self, key):
        return (_Any("*"),)

    def __contains__(self, key):
        return True


def _in_input(rel):
    """Pfad unterhalb von input, sonst None."""
    if not rel or not isinstance(rel, str) or rel.replace("\\", "/").startswith("/") or os.path.splitdrive(rel)[0]:
        return None
    root = os.path.realpath(folder_paths.get_input_directory())
    full = os.path.realpath(os.path.join(root, rel))
    return full if full.startswith(root + os.sep) and os.path.isfile(full) else None


def open_like_browser(path_or_file):
    """Bild so oeffnen, wie es der Browser zeigt: gedreht, sRGB, 8 Bit."""
    img = Image.open(path_or_file)
    icc = img.info.get("icc_profile")
    img = ImageOps.exif_transpose(img)
    if img.mode == "I" or img.mode.startswith("I;16"):
        img = img.convert("I").point(lambda px: px * (1 / 257)).convert("L")
    if icc and img.mode in ("RGB", "RGBA"):
        try:
            alpha = img.getchannel("A") if img.mode == "RGBA" else None
            rgb = ImageCms.profileToProfile(img.convert("RGB"), ImageCms.ImageCmsProfile(io.BytesIO(icc)), _SRGB, outputMode="RGB")
            if alpha is not None:
                rgb.putalpha(alpha)
            img = rgb
        except Exception:
            pass
    return img.convert("RGBA")


def _load_server_image(src, input_dir=None):
    full = _in_input(src)
    return open_like_browser(full) if full else None


def _remove_background(img, quality="auto"):
    order = [quality] if is_birefnet_model_id(quality) else []
    order += [v["id"] for v in get_birefnet_inventory()["variants"] if v["installed"]]
    for model in order:
        try:
            return run_birefnet_on_pil(img.convert("RGB"), model).convert("RGBA")
        except Exception as e:
            print(f"[supernice. Kollage] Freistellen mit {model} fehlgeschlagen: {e}")
    return img


# ── Helpers for placeholder compositing ──────────────────────────────────────

def _hex_to_rgba(hex_str):
    try:
        h = (hex_str or "").lstrip("#")
        return (int(h[0:2], 16), int(h[2:4], 16), int(h[4:6], 16), 255)
    except (ValueError, IndexError, TypeError):
        return (30, 30, 30, 255)  # neutral fallback on a malformed colour


def _tensor_to_pil(tensor):
    """Convert ComfyUI IMAGE tensor [B,H,W,C] float32 0-1 → PIL RGBA."""
    arr = tensor[0].cpu().numpy()
    arr = (arr * 255).clip(0, 255).astype(np.uint8)
    img = Image.fromarray(arr, "RGB" if arr.shape[2] == 3 else "RGBA")
    return img.convert("RGBA")


def _pil_to_tensor(img):
    """Convert PIL RGB image → ComfyUI IMAGE tensor [1,H,W,3] float32 0-1."""
    arr = np.array(img.convert("RGB")).astype(np.float32) / 255.0
    return torch.from_numpy(arr)[None,]


def _fit_to_placeholder(img, ph_w, ph_h, mode="cover"):
    """Resize and crop/pad img to fit placeholder dimensions using the given mode."""
    src_w, src_h = img.size
    if mode == "fill":
        return img.resize((ph_w, ph_h), Image.LANCZOS)
    elif mode == "contain":
        scale = min(ph_w / src_w, ph_h / src_h)
        new_w = max(1, int(src_w * scale))
        new_h = max(1, int(src_h * scale))
        resized = img.resize((new_w, new_h), Image.LANCZOS)
        result = Image.new("RGBA", (ph_w, ph_h), (0, 0, 0, 0))
        result.paste(resized, ((ph_w - new_w) // 2, (ph_h - new_h) // 2))
        return result
    else:  # cover
        scale = max(ph_w / src_w, ph_h / src_h)
        new_w = max(1, int(src_w * scale))
        new_h = max(1, int(src_h * scale))
        resized = img.resize((new_w, new_h), Image.LANCZOS)
        left = (new_w - ph_w) // 2
        top = (new_h - ph_h) // 2
        return resized.crop((left, top, left + ph_w, top + ph_h))


def _apply_eraser_mask(img, mask_path, input_dir):
    """Apply eraser mask to image alpha. Mask white pixels = erased."""
    mask_img = _load_server_image(mask_path, input_dir)
    if mask_img is None:
        return img
    mask_img = mask_img.resize(img.size, Image.LANCZOS)
    # Mask uses destination-out: opaque pixels in mask = erased
    # So we subtract mask alpha from image alpha
    r, g, b, a = img.split()
    mask_a = mask_img.split()[3]  # alpha channel of mask (opaque = erased)
    # destination-out: result_alpha = image_alpha * (1 - mask_alpha). Use
    # multiply(a, invert(mask_a)) NOT subtract, so soft-brush partial alpha and
    # already-transparent pixels match the editor's canvas compositing exactly.
    a = ImageChops.multiply(a, ImageChops.invert(mask_a))
    return Image.merge("RGBA", (r, g, b, a))


def _rgb_to_hsl(rgb):
    """rgb: (...,3) float 0-1 → (...,3) float HSL (H 0-1, S 0-1, L 0-1)."""
    r, g, b = rgb[..., 0], rgb[..., 1], rgb[..., 2]
    mx = np.max(rgb, axis=-1)
    mn = np.min(rgb, axis=-1)
    l = (mx + mn) / 2
    d = mx - mn
    s = np.where(d == 0, 0, d / np.where(l < 0.5, mx + mn, 2 - mx - mn + 1e-10))
    h = np.zeros_like(l)
    mask = d != 0
    rc = (mx - r) / np.where(d == 0, 1, d)
    gc = (mx - g) / np.where(d == 0, 1, d)
    bc = (mx - b) / np.where(d == 0, 1, d)
    h = np.where((r == mx) & mask, bc - gc, h)
    h = np.where((g == mx) & mask, 2 + rc - bc, h)
    h = np.where((b == mx) & mask, 4 + gc - rc, h)
    h = (h / 6) % 1
    return np.stack([h, s, l], axis=-1)


def _hsl_to_rgb(hsl):
    h, s, l = hsl[..., 0], hsl[..., 1], hsl[..., 2]
    q = np.where(l < 0.5, l * (1 + s), l + s - l * s)
    p = 2 * l - q

    def hue2rgb(t):
        t = t % 1
        return np.where(t < 1/6, p + (q - p) * 6 * t,
               np.where(t < 1/2, q,
               np.where(t < 2/3, p + (q - p) * (2/3 - t) * 6, p)))

    r = np.where(s == 0, l, hue2rgb(h + 1/3))
    g = np.where(s == 0, l, hue2rgb(h))
    b = np.where(s == 0, l, hue2rgb(h - 1/3))
    return np.stack([r, g, b], axis=-1)


def _blend_over(base_rgba, top_rgba, mode):
    """Porter-Duff source-over with a blend function per W3C Compositing L1.
    Returns a new PIL RGBA image. Both inputs must be the same size RGBA."""
    if not mode or mode == "Normal":
        return Image.alpha_composite(base_rgba, top_rgba)

    b = np.asarray(base_rgba, dtype=np.float32) / 255.0
    t = np.asarray(top_rgba, dtype=np.float32) / 255.0
    base_rgb = b[..., :3]
    top_rgb = t[..., :3]
    base_a = b[..., 3:4]
    top_a = t[..., 3:4]

    if mode == "Multiply":
        blended = base_rgb * top_rgb
    elif mode == "Screen":
        blended = 1 - (1 - base_rgb) * (1 - top_rgb)
    elif mode == "Overlay":
        blended = np.where(base_rgb < 0.5, 2 * base_rgb * top_rgb, 1 - 2 * (1 - base_rgb) * (1 - top_rgb))
    elif mode == "Darken":
        blended = np.minimum(base_rgb, top_rgb)
    elif mode == "Lighten":
        blended = np.maximum(base_rgb, top_rgb)
    elif mode == "Color Dodge":
        blended = np.where(top_rgb >= 1, 1.0, np.minimum(1.0, base_rgb / np.maximum(1 - top_rgb, 1e-6)))
    elif mode == "Color Burn":
        blended = np.where(top_rgb <= 0, 0.0, np.maximum(0.0, 1 - (1 - base_rgb) / np.maximum(top_rgb, 1e-6)))
    elif mode == "Hard Light":
        blended = np.where(top_rgb < 0.5, 2 * base_rgb * top_rgb, 1 - 2 * (1 - base_rgb) * (1 - top_rgb))
    elif mode == "Soft Light":
        gd = np.where(base_rgb < 0.25, ((16 * base_rgb - 12) * base_rgb + 4) * base_rgb, np.sqrt(np.maximum(base_rgb, 0)))
        blended = np.where(top_rgb < 0.5,
                           base_rgb - (1 - 2 * top_rgb) * base_rgb * (1 - base_rgb),
                           base_rgb + (2 * top_rgb - 1) * (gd - base_rgb))
    elif mode == "Difference":
        blended = np.abs(base_rgb - top_rgb)
    elif mode == "Exclusion":
        blended = base_rgb + top_rgb - 2 * base_rgb * top_rgb
    elif mode in ("Hue", "Saturation", "Color", "Luminosity"):
        base_hsl = _rgb_to_hsl(base_rgb)
        top_hsl = _rgb_to_hsl(top_rgb)
        if mode == "Hue":
            out_hsl = np.stack([top_hsl[..., 0], base_hsl[..., 1], base_hsl[..., 2]], axis=-1)
        elif mode == "Saturation":
            out_hsl = np.stack([base_hsl[..., 0], top_hsl[..., 1], base_hsl[..., 2]], axis=-1)
        elif mode == "Color":
            out_hsl = np.stack([top_hsl[..., 0], top_hsl[..., 1], base_hsl[..., 2]], axis=-1)
        else:  # Luminosity
            out_hsl = np.stack([base_hsl[..., 0], base_hsl[..., 1], top_hsl[..., 2]], axis=-1)
        blended = _hsl_to_rgb(out_hsl)
    else:
        blended = top_rgb

    # W3C compositing: source_color = (1 - αb) * Cs + αb * B(Cb, Cs)
    # Then standard source-over with αs.
    adjusted_top = (1 - base_a) * top_rgb + base_a * np.clip(blended, 0, 1)
    out_rgb = top_a * adjusted_top + (1 - top_a) * base_a * base_rgb
    out_a = top_a + (1 - top_a) * base_a
    safe_a = np.where(out_a > 0, out_a, 1)
    out_rgb = np.where(out_a > 0, out_rgb / safe_a, 0)
    out = np.concatenate([out_rgb, out_a], axis=-1)
    out = (np.clip(out, 0, 1) * 255).astype(np.uint8)
    return Image.fromarray(out, "RGBA")


def _apply_layer_transform(img, layer, doc_w, doc_h):
    """Apply layer transforms and return a doc-sized RGBA canvas."""
    nat_w, nat_h = img.size
    scale_x = abs(layer.get("scaleX", 1.0))
    scale_y = abs(layer.get("scaleY", 1.0))
    new_w = max(1, int(nat_w * scale_x))
    new_h = max(1, int(nat_h * scale_y))
    img = img.resize((new_w, new_h), Image.LANCZOS)

    if layer.get("flippedX"):
        img = img.transpose(Image.FLIP_LEFT_RIGHT)
    if layer.get("flippedY"):
        img = img.transpose(Image.FLIP_TOP_BOTTOM)

    rotation = layer.get("rotation", 0)
    if rotation:
        img = img.rotate(-rotation, expand=True, resample=Image.BICUBIC)

    opacity = layer.get("opacity", 1.0)
    if opacity < 1.0:
        r, g, b, a = img.split()
        a = a.point(lambda x: int(x * opacity))
        img = Image.merge("RGBA", (r, g, b, a))

    cx = layer.get("cx", doc_w / 2)
    cy = layer.get("cy", doc_h / 2)
    paste_x = int(cx - img.width / 2)
    paste_y = int(cy - img.height / 2)

    canvas = Image.new("RGBA", (doc_w, doc_h), (0, 0, 0, 0))
    canvas.paste(img, (paste_x, paste_y), img)
    return canvas



def _snap(img):
    """Sicherheitsnetz: Ausgabe immer durch 32 teilbar."""
    w, h = (max(32, round(v / 32) * 32) for v in img.size)
    return img if (w, h) == img.size else img.resize((w, h), Image.LANCZOS)


class SuperniceKollage:
    DESCRIPTION = (
        "Kollage direkt in ComfyUI bauen: Bilder reinziehen, freistellen, platzieren. "
        "Die kurze Kante stellst du im Editor fest ein, das Ergebnis ist immer durch 32 teilbar."
    )
    RETURN_TYPES = ("IMAGE", "INT", "INT")
    RETURN_NAMES = ("image", "width", "height")
    FUNCTION = "run"
    CATEGORY = "supernice."
    OUTPUT_NODE = True

    @classmethod
    def INPUT_TYPES(cls):
        return {"required": {}, "optional": _FlexOptional()}

    @staticmethod
    def _meta(kwargs):
        data = kwargs.get("ComposerWidget")
        try:
            raw = data.get("project_json", "{}") if isinstance(data, dict) else str(data or "{}")
            meta = json.loads(raw or "{}")
            return meta if isinstance(meta, dict) else {}
        except Exception:
            return {}

    @classmethod
    def IS_CHANGED(cls, **kwargs):
        meta = cls._meta(kwargs)
        full = _in_input(meta.get("composite_path"))
        return f"{json.dumps(meta, sort_keys=True)}|{os.path.getmtime(full) if full else ''}"

    def run(self, **kwargs):
        meta = self._meta(kwargs)
        layers = meta.get("layers") or []
        if not layers:
            raise ValueError("supernice. Kollage: noch keine Kollage gespeichert. Auf 'Kollage öffnen' klicken, bauen und speichern.")
        doc_w, doc_h = int(meta["doc_w"]), int(meta["doc_h"])
        live = any(l.get("isPlaceholder") or l.get("removeBgOnExec") for l in layers)
        baked = _in_input(meta.get("composite_path"))
        if baked and not live:
            # Genau das Bild aus dem Editor
            img = Image.open(baked).convert("RGB")
        else:
            img = self._compose(meta, layers, doc_w, doc_h, kwargs).convert("RGB")
            self._send_preview(img, meta)
        img = _snap(img)
        return (_pil_to_tensor(img), img.width, img.height)

    @staticmethod
    def _compose(meta, layers, doc_w, doc_h, kwargs):
        input_dir = os.path.realpath(folder_paths.get_input_directory())
        bg_rgba = _hex_to_rgba(meta.get("bg_color") or "#1e1e1e")
        canvas = Image.new("RGBA", (doc_w, doc_h), bg_rgba)
        for layer in layers:
            if not layer.get("visible", True):
                continue
            # FX adjustment layer: grade everything composited so far
            # (canvas = every layer below this one), then move on. The
            # static fast path bakes the grade at save time; this branch
            # re-applies it on the dynamic path (placeholder/rembg/mask)
            # where live pixels differ from the baked composite.
            if layer.get("isAdjustment"):
                amount01 = float(layer.get("opacity", 1) or 0)
                adj = layer.get("adjustments") or {}
                if is_neutral(adj, amount01):
                    continue
                seed = _fx_seed(layer.get("id", ""))
                rgb = np.asarray(canvas.convert("RGB"), dtype=np.float32) / 255.0
                graded = apply_fx(rgb, adj, amount01, seed)
                graded_img = Image.fromarray(
                    (graded * 255.0).round().astype(np.uint8), "RGB"
                ).convert("RGBA")
                graded_img.putalpha(canvas.getchannel("A"))
                canvas = graded_img
                continue
            if layer.get("isPlaceholder"):
                ph_w = layer.get("naturalWidth", 512)
                ph_h = layer.get("naturalHeight", 512)
                img_input = kwargs.get(f"image_{layer.get('inputIndex', 1)}")
                if img_input is not None:
                    layer_img = _tensor_to_pil(img_input)
                    if layer.get("removeBgOnExec"):
                        layer_img = _remove_background(layer_img, layer.get("bgRemovalQuality", "normal"))
                    # Quality fix: scale the slot up to source resolution
                    # if the upstream image is larger. Adjust scaleX/Y in
                    # a layer copy so the visual size matches the editor.
                    # Mirrors js/composer/placeholder.mjs previewPlaceholderInput.
                    sw, sh = layer_img.size
                    upscale = max(1.0, sw / ph_w, sh / ph_h)
                    if upscale > 1.0:
                        new_ph_w = int(round(ph_w * upscale))
                        new_ph_h = int(round(ph_h * upscale))
                        compensation = ph_w / new_ph_w
                        ph_w, ph_h = new_ph_w, new_ph_h
                        layer = {
                            **layer,
                            "scaleX": layer.get("scaleX", 1.0) * compensation,
                            "scaleY": layer.get("scaleY", 1.0) * compensation,
                        }
                    layer_img = _fit_to_placeholder(layer_img, ph_w, ph_h, layer.get("fillMode", "cover"))
                else:
                    color = _hex_to_rgba(layer.get("placeholderColor", "#808080"))
                    layer_img = Image.new("RGBA", (ph_w, ph_h), color)
            else:
                src = layer.get("src") or ""
                if not src or src == "__placeholder__":
                    continue
                layer_img = _load_server_image(src, input_dir)
                if layer_img is None:
                    continue
                if layer.get("removeBgOnExec"):
                    layer_img = _remove_background(layer_img, layer.get("bgRemovalQuality", "normal"))
            # Apply non-destructive crop (cropRect is in source-image
            # pixels). Order matches the JS bake: crop -> mask -> transform.
            # The eraser mask is saved at the cropped size, so it must run
            # AFTER the crop. (Crop-only layers without a placeholder/mask
            # take the fast path and never reach here - their crop is
            # already baked into the saved composite PNG.)
            crop = layer.get("cropRect")
            if crop and layer_img is not None:
                try:
                    cx0 = max(0, int(crop["x"]))
                    cy0 = max(0, int(crop["y"]))
                    cx1 = min(layer_img.width, int(crop["x"]) + int(crop["w"]))
                    cy1 = min(layer_img.height, int(crop["y"]) + int(crop["h"]))
                    if cx1 > cx0 and cy1 > cy0:
                        layer_img = layer_img.crop((cx0, cy0, cx1, cy1))
                except (KeyError, TypeError, ValueError):
                    pass
            # Apply eraser mask if present (mask white = erased)
            mask_src = layer.get("maskSrc")
            if mask_src:
                layer_img = _apply_eraser_mask(layer_img, mask_src, input_dir)
            # Transform + blur + blend are the only unguarded throw-risk
            # left in the loop (earlier branches already handle their own
            # failures). Isolate them so one malformed layer is skipped
            # instead of failing the whole composite.
            try:
                composed = _apply_layer_transform(layer_img, layer, doc_w, doc_h)
                # Quadratic curve: slider 0-100 maps to actual blur 0-50px
                # (finer control at low end). Mirrored in
                # js/composer/render.mjs + js/composer/index.js.
                blur_slider = layer.get("blur", 0)
                if blur_slider and blur_slider > 0:
                    blur_radius = (blur_slider / 100.0) ** 2 * 50.0
                    composed = composed.filter(ImageFilter.GaussianBlur(radius=blur_radius))
                canvas = _blend_over(canvas, composed, layer.get("blendMode", "Normal"))
            except Exception as _le:
                print(f"[supernice. Kollage] Composer: skipped a layer that failed to render: {_le}")
                continue

        return canvas

    @staticmethod
    def _send_preview(img, meta):
        try:
            d = os.path.join(folder_paths.get_temp_directory(), _PREVIEW)
            os.makedirs(d, exist_ok=True)
            fn = f"kollage_{int(time.time() * 1000)}.png"
            img.save(os.path.join(d, fn), compress_level=1)
            PromptServer.instance.send_sync("supernice-kollage-preview", {
                "project_id": meta.get("project_id"), "filename": fn, "subfolder": _PREVIEW,
                "type": "temp", "doc_w": img.width, "doc_h": img.height,
            })
        except Exception as e:
            print(f"[supernice. Kollage] Vorschau: {e}")
