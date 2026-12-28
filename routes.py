"""Server Routen des Editors. Bilder kommen als rohe Bytes und werden gestreamt,
deshalb gilt weder das 50 MB Limit von Pixaroma noch --max-upload-size."""
import asyncio
import io
import os
import re
import time
import uuid

from aiohttp import web
from PIL import Image
from server import PromptServer
import folder_paths

from .bg_removal import get_birefnet_inventory, is_birefnet_model_id, run_birefnet_on_pil
from .kollage import open_like_browser

SUB = "supernice_kollage"
MAX_BYTES = 600 * 1024 * 1024
MAX_EDGE = 16384
KEEP = 8  # so viele fertige Kollagen je Projekt bleiben liegen
_ID = re.compile(r"^[A-Za-z0-9_\-.]{1,80}$")
_EXT = {"PNG": "png", "JPEG": "jpg", "WEBP": "webp"}
routes = PromptServer.instance.routes


def _root():
    d = os.path.join(folder_paths.get_input_directory(), SUB)
    os.makedirs(d, exist_ok=True)
    return d


async def _read(request):
    buf, n = io.BytesIO(), 0
    async for chunk in request.content.iter_chunked(1 << 20):
        n += len(chunk)
        if n > MAX_BYTES:
            raise ValueError("Bild ist größer als 600 MB")
        buf.write(chunk)
    if not n:
        raise ValueError("Leerer Upload")
    buf.seek(0)
    return buf


def _store(kind, ident, buf):
    with Image.open(buf) as img:
        fmt, size = img.format, img.size
        img.load()  # kaputte Dateien hier abfangen
    if max(size) > MAX_EDGE:
        raise ValueError(f"{size[0]}x{size[1]} ist zu groß, Grenze ist {MAX_EDGE} px")
    # Punkte raus: der Name darf nur eine Endung haben
    ident = ident.replace(".", "_")
    stamp = f"__{int(time.time() * 1000)}" if kind == "composite" else ""
    root = _root()
    if fmt in _EXT:
        name = f"{kind}_{ident}{stamp}.{_EXT[fmt]}"
        tmp = os.path.join(root, f".{uuid.uuid4().hex}.tmp")
        with open(tmp, "wb") as f:
            f.write(buf.getbuffer())
        os.replace(tmp, os.path.join(root, name))
    else:
        name = f"{kind}_{ident}{stamp}.png"
        buf.seek(0)
        open_like_browser(buf).save(os.path.join(root, name), compress_level=4)
    if kind == "composite":
        old = sorted(f for f in os.listdir(root) if f.startswith(f"composite_{ident}__"))
        for f in old[:-KEEP]:
            try:
                os.remove(os.path.join(root, f))
            except OSError:
                pass
    return f"{SUB}/{name}"


@routes.post("/supernice_kollage/upload")
async def upload(request):
    kind, ident = request.query.get("kind", ""), request.query.get("id", "")
    if kind not in ("layer", "composite") or not _ID.match(ident):
        return web.json_response({"error": "Ungültige Anfrage"}, status=400)
    try:
        buf = await _read(request)
        path = await asyncio.get_running_loop().run_in_executor(None, _store, kind, ident, buf)
        return web.json_response({"path": path})
    except Exception as e:
        return web.json_response({"error": str(e)}, status=400)


@routes.get("/supernice_kollage/remove_bg_info")
async def remove_bg_info(request):
    return web.json_response({"rembgInstalled": False, "models": [], "birefnet": get_birefnet_inventory()})


@routes.post("/supernice_kollage/remove_bg")
async def remove_bg(request):
    model = request.query.get("model", "auto")
    if not is_birefnet_model_id(model):
        model = next((v["id"] for v in get_birefnet_inventory()["variants"] if v["installed"]), None)
        if model is None:
            return web.json_response({"error": "Kein BiRefNet Modell in models/background_removal gefunden"}, status=400)
    try:
        img = open_like_browser(await _read(request))
        out = io.BytesIO()
        run_birefnet_on_pil(img, model).save(out, "PNG", compress_level=3)
        return web.Response(body=out.getvalue(), content_type="image/png", headers={"X-Model": model})
    except Exception as e:
        print(f"[supernice. Kollage] Freistellen: {e}")
        return web.json_response({"error": str(e)}, status=500)
