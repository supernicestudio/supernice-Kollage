"""supernice. H3 Fusion

MiniMax H3 Image liest Referenzbilder ab Werk mit hoechstens 2048 px an der kurzen
Kante. Rechnet man groesser, passen Referenz und Ergebnis nicht mehr aufeinander und
das Bild verschiebt sich. Dieser Node hebt die Grenze fuer die Kollage an, damit H3 sie
in genau der Groesse liest, in der es auch rechnet.
"""
import threading

import comfy.utils

_LOCK = threading.Lock()


def _fit_short(image, limit):
    """Weitere Referenzen auf hoechstens limit an der kurzen Kante bringen."""
    h, w = image.shape[1:3]
    if min(h, w) <= limit:
        return image
    k = limit / min(h, w)
    s = comfy.utils.common_upscale(image.movedim(-1, 1), round(w * k), round(h * k), "lanczos", "disabled")
    return s.movedim(1, -1)


def _snap32(image, limit):
    h, w = image.shape[1:3]
    k = min(1.0, limit / min(h, w))
    W, H = (max(32, round(v * k / 32) * 32) for v in (w, h))
    if (W, H) == (w, h):
        return image
    s = comfy.utils.common_upscale(image.movedim(-1, 1), W, H, "lanczos", "disabled")
    return s.movedim(1, -1)


class SuperniceH3Fusion:
    DESCRIPTION = "Prompt und Kollage an MiniMax H3 Image, ohne die 2048 px Grenze. Das Ergebnis hat genau die Größe der Kollage. Gewichte wie (wort:1.4) funktionieren."
    RETURN_TYPES = ("MODEL", "CONDITIONING", "LATENT", "IMAGE")
    RETURN_NAMES = ("model", "positive", "latent", "kollage")
    OUTPUT_TOOLTIPS = ("", "", "", "Die Kollage in Ergebnisgröße, für den Vergleich")
    FUNCTION = "run"
    CATEGORY = "supernice."

    @classmethod
    def INPUT_TYPES(cls):
        return {
            "required": {
                "model": ("MODEL",),
                "clip": ("CLIP",),
                "vae": ("VAE",),
                "kollage": ("IMAGE",),
                "text": ("STRING", {"multiline": True, "default": ""}),
                "max_kurze_kante": ("INT", {"default": 4096, "min": 1024, "max": 4096, "step": 32,
                                            "tooltip": "Größere Kollagen werden auf diese kurze Kante verkleinert, kleinere bleiben wie sie sind."}),
                "gewichtung": ("FLOAT", {"default": 1.0, "min": -4.0, "max": 4.0, "step": 0.05,
                                         "tooltip": "Stärke der (wort:1.4) Gewichte im Prompt."}),
            },
            "optional": {"referenz_2": ("IMAGE",), "referenz_3": ("IMAGE",)},
        }

    def run(self, model, clip, vae, kollage, text, max_kurze_kante, gewichtung, referenz_2=None, referenz_3=None):
        from comfy_extras import nodes_minimax_h3 as h3
        import nodes

        kollage = _snap32(kollage[:1, ..., :3], max_kurze_kante)
        images = {"image_0": kollage}
        for i, ref in enumerate((referenz_2, referenz_3), 1):
            if ref is not None:
                images[f"image_{i}"] = _fit_short(ref[:1, ..., :3], 2048)

        weight = nodes.NODE_CLASS_MAPPINGS.get("MiniMaxH3PromptWeight")
        with _LOCK:
            old = h3.IMAGE_REF_VAE_MAX_SHORT_EDGE
            h3.IMAGE_REF_VAE_MAX_SHORT_EDGE = max(old, max_kurze_kante)
            try:
                if weight is not None:
                    out = weight.execute(model=model, clip=clip, text=text, strength=gewichtung, width=0, height=0,
                                         mode={"mode": "edit", "vae": vae, "images": images, "start_percent": 0.0, "end_percent": 1.0})
                    model, positive, latent = out.result
                else:
                    positive, latent = h3.MiniMaxH3ImageConditioning.execute(clip, text, 0, 0, vae=vae, images=images).result
            finally:
                h3.IMAGE_REF_VAE_MAX_SHORT_EDGE = old

        lh, lw = latent["samples"].shape[-2:]
        if (lh * 16, lw * 16) != tuple(kollage.shape[1:3]):
            print(f"[supernice. H3 Fusion] Achtung: Ergebnis {lw * 16}x{lh * 16} passt nicht zur Kollage {kollage.shape[2]}x{kollage.shape[1]}, Drift möglich")
        return (model, positive, latent, kollage)
