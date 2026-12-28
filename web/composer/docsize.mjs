// supernice. Kollage: Leinwandgroesse.
// Die kurze Kante ist die feste Groesse, alles rastet auf 32 px ein und die
// Ebenen wandern und skalieren mit, damit nie ein leerer Streifen entsteht.
import { PixaromaEditor } from "./core.mjs?v=1.0.1";
import { snap32 } from "../framework/canvas.mjs?v=1.0.1";

PixaromaEditor.prototype._applyDocSize = function (W, H) {
  this.docWidth = W; this.docHeight = H;
  this.canvasContainer.style.width = W + "px";
  this.canvasContainer.style.height = H + "px";
  this.canvas.width = W; this.canvas.height = H;
  const p = this.selPad || 0;
  if (this.selCanvas) { this.selCanvas.width = W + 2 * p; this.selCanvas.height = H + 2 * p; }
  if (this.selHitArea) {
    this.selHitArea.style.width = W + 2 * p + "px";
    this.selHitArea.style.height = H + 2 * p + "px";
  }
  if (this._dimLabel) this._dimLabel.textContent = `${W}\u00d7${H}`;
};

// Unterste sichtbare Bildebene = Hintergrund
PixaromaEditor.prototype.backgroundLayer = function () {
  return this.layers.find((l) => l && l.img && !l.isAdjustment && l.visible !== false) || null;
};

PixaromaEditor.prototype.resizeDoc = function (W, H, { push = true } = {}) {
  if (W === this.docWidth && H === this.docHeight) return;
  if (this.activeMode === "crop") this.setMode(null);
  // Mehrmaliges Umschalten rechnet immer vom selben Ausgangsstand, sonst wuerde
  // jeder Formatwechsel weiter hineinzoomen. Jede andere Aenderung setzt ihn neu.
  const state = () => JSON.stringify([this.docWidth, this.docHeight, this.layers.map((l) => [l.id, l.cx, l.cy, l.scaleX, l.scaleY, l.rotation])]);
  if (!this._sizeBase || this._sizeLast !== state()) {
    this._sizeBase = { W: this.docWidth, H: this.docHeight, t: new Map(this.layers.map((l) => [l.id, [l.cx, l.cy, l.scaleX, l.scaleY]])) };
  } else {
    this.layers.forEach((l) => { if (!l.isAdjustment) [l.cx, l.cy, l.scaleX, l.scaleY] = this._sizeBase.t.get(l.id); });
  }
  const oW = this._sizeBase.W, oH = this._sizeBase.H;
  let k = Math.min(W, H) / Math.min(oW, oH);
  const b = this.backgroundLayer();
  if (b && Math.abs((b.rotation || 0) % 180) < 0.01) {
    // Fuellte der Hintergrund die alte Leinwand, muss er auch die neue fuellen
    const rx = (b.img.width * Math.abs(b.scaleX)) / 2 - Math.abs(b.cx - oW / 2);
    const ry = (b.img.height * Math.abs(b.scaleY)) / 2 - Math.abs(b.cy - oH / 2);
    if (rx >= oW / 2 - 2 && ry >= oH / 2 - 2) k = Math.max(k, W / 2 / rx, H / 2 / ry);
  }
  this.layers.forEach((l) => {
    if (!l || l.isAdjustment) return;
    l.cx = W / 2 + (l.cx - oW / 2) * k;
    l.cy = H / 2 + (l.cy - oH / 2) * k;
    l.scaleX *= k; l.scaleY *= k;
  });
  this._applyDocSize(W, H);
  this._sizeLast = state();
  this.fitViewToWorkspace();
  this.ui.updateActiveLayerUI();
  this.draw();
  if (push) this.pushHistory();
};

PixaromaEditor.prototype._restoreDocSize = function (doc) {
  if (!doc || (doc[0] === this.docWidth && doc[1] === this.docHeight)) return;
  this._applyDocSize(doc[0], doc[1]);
  this._canvasSettings?.setSize(doc[0], doc[1]);
  this.fitViewToWorkspace();
};

// Aeltere Kollagen koennen krumme Masse haben: beim Oeffnen einrasten
PixaromaEditor.prototype.snapDocTo32 = function () {
  const W = snap32(this.docWidth), H = snap32(this.docHeight);
  if (W === this.docWidth && H === this.docHeight) return;
  this.resizeDoc(W, H, { push: false });
  this._canvasSettings?.setSize(W, H);
};

PixaromaEditor.prototype.fillWithBackground = function () {
  const b = this.backgroundLayer();
  if (!b) return;
  coverLayer(b, this.docWidth, this.docHeight);
  this.ui.updateActiveLayerUI();
  this.draw();
  this.pushHistory();
};

export function coverLayer(l, W, H, mode = "cover") {
  const r = ((l.rotation || 0) * Math.PI) / 180;
  const c = Math.abs(Math.cos(r)), s = Math.abs(Math.sin(r));
  const w = l.img.width * c + l.img.height * s, h = l.img.width * s + l.img.height * c;
  const k = mode === "cover" ? Math.max(W / w, H / h) : Math.min(W / w, H / h);
  l.scaleX = l.scaleY = k; l.cx = W / 2; l.cy = H / 2;
}
