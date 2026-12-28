"""supernice. Kollage und H3 Fusion fuer ComfyUI."""
from .h3_fusion import SuperniceH3Fusion
from .kollage import SuperniceKollage
from . import routes  # noqa: F401  registriert die Server Routen

NODE_CLASS_MAPPINGS = {"SuperniceKollage": SuperniceKollage, "SuperniceH3Fusion": SuperniceH3Fusion}
NODE_DISPLAY_NAME_MAPPINGS = {"SuperniceKollage": "supernice. Kollage", "SuperniceH3Fusion": "supernice. H3 Fusion"}
WEB_DIRECTORY = "./web"
__version__ = "1.0.1"
