// ╔═══════════════════════════════════════════════════════════════╗
// ║  Pixaroma Editor Framework — Canvas Components               ║
// ║  Canvas settings, frame overlay, and toolbar                 ║
// ╚═══════════════════════════════════════════════════════════════╝

import { createButton, createPanel, _dangerIcon } from "./components.mjs?v=1.0.1";
import { UI_ICON } from "./theme.mjs?v=1.0.1";
import { pixAsset } from "../shared/api_url.mjs?v=1.0.1";

// ── Canvas Settings (document size/ratio) ────────────────────

const CANVAS_RATIOS = [
  { label: "Free", w: 0, h: 0 },
  { label: "1:1", w: 1, h: 1 },
  { label: "4:3", w: 4, h: 3 },
  { label: "3:2", w: 3, h: 2 },
  { label: "16:9", w: 16, h: 9 },
  { label: "4:5", w: 4, h: 5 },
  { label: "3:4", w: 3, h: 4 },
  { label: "2:3", w: 2, h: 3 },
  { label: "9:16", w: 9, h: 16 },
  { label: "5:4", w: 5, h: 4 },
];

export const SHORT_KEY = "supernice.kollage.kurzeKante";
export const snap32 = (v) => Math.max(256, Math.min(8192, Math.round((Number(v) || 0) / 32) * 32));
export function storedShort() {
  try { const v = parseInt(localStorage.getItem(SHORT_KEY)); if (v) return Math.min(4096, snap32(v)); } catch {}
  return 2048;
}

export function createCanvasSettings(config) {
  const { width = 2048, height = 2048, ratioIndex = 0, startCollapsed = true, onChange } = config;
  let curW = width, curH = height, curRatio = ratioIndex;
  let short = storedShort();     // feste kurze Kante
  let free = width / height;     // Seitenverhaeltnis im Modus Free

  const panel = createPanel("Canvas Settings", { collapsible: true, collapsed: startCollapsed });
  const wrapper = document.createElement("div");
  wrapper.className = "snk-canvas-settings";

  // ── Kurze Kante ──
  const box = document.createElement("div");
  box.style.cssText = "border:1px solid #f66744;border-radius:5px;padding:7px 8px;margin-bottom:8px;background:rgba(246,103,68,.07);";
  const head = document.createElement("div");
  head.style.cssText = "display:flex;align-items:center;justify-content:space-between;gap:8px;";
  const lab = document.createElement("span");
  lab.textContent = "Kurze Kante";
  lab.style.cssText = "font-size:12px;font-weight:700;color:#eee;";
  lab.title = "Feste Größe der kurzen Kante. Gilt für jedes Format und jedes neue Bild und bleibt gespeichert.";
  const sInput = document.createElement("input");
  sInput.type = "number"; sInput.step = 32; sInput.min = 256; sInput.max = 4096;
  sInput.className = "snk-size-input"; sInput.style.cssText = "width:84px;flex:none;";
  sInput.dataset.kurzeKante = "1";
  head.append(lab, sInput);
  const presets = document.createElement("div");
  presets.style.cssText = "display:grid;grid-template-columns:repeat(4,1fr);gap:4px;margin-top:6px;";
  const pBtns = [2048, 2560, 3072, 4096].map((v) => {
    const b = document.createElement("button");
    b.className = "snk-ratio-btn"; b.textContent = v;
    b.addEventListener("click", () => _setShort(v));
    presets.appendChild(b);
    return b;
  });
  const info = document.createElement("div");
  info.style.cssText = "font-size:11px;color:#aaa;margin-top:6px;line-height:1.4;";
  box.append(head, presets, info);
  wrapper.appendChild(box);

  // ── Formate ──
  const ratioGrid = document.createElement("div");
  ratioGrid.className = "snk-ratio-grid";
  const ratioBtns = CANVAS_RATIOS.map((r, i) => {
    const btn = document.createElement("button");
    btn.className = "snk-ratio-btn"; btn.textContent = r.label;
    btn.addEventListener("click", () => _setRatio(i));
    ratioGrid.appendChild(btn);
    return btn;
  });
  wrapper.appendChild(ratioGrid);

  // ── B x H ──
  const sizeRow = document.createElement("div");
  sizeRow.className = "snk-size-row";
  const mk = (t) => {
    const l = document.createElement("span"); l.className = "snk-size-label"; l.textContent = t;
    const i = document.createElement("input"); i.type = "number"; i.step = 32; i.min = 256; i.max = 8192; i.className = "snk-size-input";
    return [l, i];
  };
  const [wLabel, wInput] = mk("W"), [hLabel, hInput] = mk("H");
  const xSign = document.createElement("span"); xSign.className = "snk-size-x"; xSign.textContent = "\u00d7";
  const swapBtn = createButton("", { variant: "icon", iconSrc: pixAsset(UI_ICON + "swap.svg"), onClick: () => _swap(), title: "Breite und Höhe tauschen" });
  sizeRow.append(wLabel, wInput, xSign, hLabel, hInput, swapBtn);
  wrapper.appendChild(sizeRow);
  panel.content.appendChild(wrapper);

  const ratio = () => { const r = CANVAS_RATIOS[curRatio]; return r && r.w ? r.w / r.h : free; };
  // Groesse aus kurzer Kante und Verhaeltnis, beide Seiten Vielfache von 32
  function _fromShort() {
    const r = ratio();
    let S = short;
    const long = Math.max(r, 1 / r);
    if (S * long > 8192) S = Math.floor(8192 / long / 32) * 32;
    if (r >= 1) { curH = S; curW = snap32(S * r); } else { curW = S; curH = snap32(S / r); }
  }
  function _paint() {
    wInput.value = curW; hInput.value = curH; sInput.value = Math.min(curW, curH);
    ratioBtns.forEach((b, i) => b.classList.toggle("active", i === curRatio));
    pBtns.forEach((b) => b.classList.toggle("active", Number(b.textContent) === Math.min(curW, curH)));
    const ok = curW % 32 === 0 && curH % 32 === 0;
    info.textContent = `${curW} \u00d7 ${curH} px, ${((curW * curH) / 1e6).toFixed(1).replace(".", ",")} MP, ${ok ? "durch 32 teilbar \u2713" : "nicht durch 32 teilbar"}`;
    info.style.color = ok ? "#6fbf73" : "#e57";
  }
  function _fire() { _paint(); if (onChange) onChange({ width: curW, height: curH, ratioIndex: curRatio }); }
  function _store() { try { localStorage.setItem(SHORT_KEY, String(short)); } catch {} }
  function _setShort(v) { short = Math.min(4096, snap32(v)); _store(); _fromShort(); _fire(); }
  function _setRatio(i) { curRatio = i; if (!CANVAS_RATIOS[i].w) free = curW / curH; _fromShort(); _fire(); }
  function _swap() {
    free = 1 / ratio();
    const r = CANVAS_RATIOS[curRatio];
    if (r && r.w) { const inv = CANVAS_RATIOS.findIndex((p) => p.w === r.h && p.h === r.w); curRatio = inv >= 0 ? inv : 0; }
    _fromShort(); _fire();
  }
  function _typed(isW) {
    const v = snap32(isW ? wInput.value : hInput.value);
    const fixed = CANVAS_RATIOS[curRatio]?.w > 0;
    if (isW) { curW = v; if (fixed) curH = snap32(v / ratio()); } else { curH = v; if (fixed) curW = snap32(v * ratio()); }
    if (!fixed) free = curW / curH;
    short = Math.min(4096, curW, curH); _store();
    _fire();
  }
  sInput.addEventListener("change", () => _setShort(sInput.value));
  wInput.addEventListener("change", () => _typed(true));
  hInput.addEventListener("change", () => _typed(false));
  // Pfeiltasten und Buchstaben gehoeren dem Feld, nicht dem Editor
  [sInput, wInput, hInput].forEach((i) => i.addEventListener("keydown", (e) => { e.stopPropagation(); if (e.key === "Enter") i.blur(); }));
  _paint();

  return {
    el: panel.el,
    getWidth: () => curW,
    getHeight: () => curH,
    getRatioIndex: () => curRatio,
    getShort: () => short,
    /** nur anzeigen, loest keine Aenderung aus */
    setSize(w, h) {
      curW = w; curH = h; free = w / h;
      short = Math.min(4096, w, h); // geoeffnete Kollage behaelt ihre Groesse
      const r = CANVAS_RATIOS[curRatio];
      if (r && r.w && Math.abs(r.w / r.h / free - 1) > 0.02) curRatio = 0;
      _paint();
    },
    /** erstes Bild: Format vom Bild, Groesse von der kurzen Kante */
    setImage(w, h) { short = storedShort(); curRatio = 0; free = w / h; _fromShort(); _paint(); return [curW, curH]; },
    setRatio: _setRatio,
    swap: _swap,
  };
}

// ── Canvas Frame ─────────────────────────────────────────────

export function createCanvasFrame(workspace) {
  const masks = [];
  for (let i = 0; i < 4; i++) {
    const m = document.createElement("div");
    m.className = "snk-canvas-mask";
    workspace.appendChild(m);
    masks.push(m);
  }

  const frame = document.createElement("div");
  frame.className = "snk-canvas-frame";
  workspace.appendChild(frame);

  const label = document.createElement("div");
  label.className = "snk-canvas-frame-label";
  frame.appendChild(label);

  let lastRect = { left: 0, top: 0, width: 0, height: 0, scale: 1 };

  let lastDocW = 0,
    lastDocH = 0;
  const ro = new ResizeObserver(() => {
    if (lastDocW > 0 && lastDocH > 0) update(lastDocW, lastDocH);
  });
  ro.observe(workspace);

  function update(docW, docH) {
    lastDocW = docW;
    lastDocH = docH;
    const vpW = workspace.clientWidth,
      vpH = workspace.clientHeight;
    if (!vpW || !vpH || !docW || !docH) return;

    const pad = 40;
    const availW = vpW - pad * 2,
      availH = vpH - pad * 2;
    const s = Math.min(availW / docW, availH / docH, 1);
    const fw = docW * s,
      fh = docH * s;
    const fl = (vpW - fw) / 2,
      ft = (vpH - fh) / 2;

    lastRect = { left: fl, top: ft, width: fw, height: fh, scale: s };

    Object.assign(frame.style, {
      left: fl + "px",
      top: ft + "px",
      width: fw + "px",
      height: fh + "px",
    });
    label.textContent = `${docW}\u00d7${docH}`;

    const [mT, mB, mL, mR] = masks;
    Object.assign(mT.style, {
      left: "0",
      top: "0",
      width: vpW + "px",
      height: ft + "px",
    });
    Object.assign(mB.style, {
      left: "0",
      top: ft + fh + "px",
      width: vpW + "px",
      height: vpH - ft - fh + "px",
    });
    Object.assign(mL.style, {
      left: "0",
      top: ft + "px",
      width: fl + "px",
      height: fh + "px",
    });
    Object.assign(mR.style, {
      left: fl + fw + "px",
      top: ft + "px",
      width: vpW - fl - fw + "px",
      height: fh + "px",
    });
  }

  function remove() {
    ro.disconnect();
    frame.remove();
    masks.forEach((m) => m.remove());
  }

  function setVisible(v) {
    const d = v ? "" : "none";
    frame.style.display = d;
    masks.forEach((m) => (m.style.display = d));
  }

  return {
    update,
    getRect() {
      return lastRect;
    },
    setVisible,
    remove,
  };
}

// ── Canvas Toolbar ───────────────────────────────────────────

function _makeIconButton(iconSrc, label, onClick, title = "") {
  const btn = document.createElement("button");
  btn.className = "snk-btn-full";
  btn.title = title || label;
  btn.style.cssText =
    "display:flex;align-items:center;justify-content:center;gap:6px;font-size:11px;padding:6px 8px;";
  const img = document.createElement("img");
  img.src = iconSrc;
  img.style.cssText =
    "width:14px;height:14px;filter:brightness(0) invert(0.7);";
  btn.appendChild(img);
  btn.appendChild(document.createTextNode(label));
  btn.addEventListener("click", onClick);
  btn.addEventListener("mouseenter", () => {
    img.style.filter = "brightness(0) invert(1)";
  });
  btn.addEventListener("mouseleave", () => {
    img.style.filter = "brightness(0) invert(0.7)";
  });
  return btn;
}

export function createCanvasToolbar(config) {
  const {
    onAddImage,
    onBgColorChange,
    onClear,
    onReset,
    bgColor = "#ffffff",
    showBgColor = true,
    showClear = true,
    showReset = true,
    addImageLabel = "Add Image",
    clearLabel = "Clear Canvas",
    resetLabel = "Reset to Default",
  } = config;

  const wrapper = document.createElement("div");
  wrapper.className = "snk-canvas-toolbar";

  const fileInput = document.createElement("input");
  fileInput.type = "file";
  fileInput.accept = "image/*";
  fileInput.style.display = "none";
  fileInput.addEventListener("change", () => {
    const file = fileInput.files?.[0];
    if (file && onAddImage) onAddImage(file);
    fileInput.value = "";
  });
  wrapper.appendChild(fileInput);

  const addBtn = createButton(addImageLabel, {
    variant: "full",
    iconSrc: pixAsset(UI_ICON + "upload.svg"),
    onClick: () => fileInput.click(),
    title: "Browse for an image file",
  });

  let colorInput = null;
  let _bgColor = bgColor;
  let _transparentBg = false;
  if (showBgColor) {
    const addRow = document.createElement("div");
    addRow.className = "snk-canvas-toolbar-row";
    addBtn.style.flex = "1";
    const label = document.createElement("span");
    label.style.cssText = "font-size:10px;color:#888;flex-shrink:0;";
    label.textContent = "BG:";
    colorInput = document.createElement("input");
    colorInput.type = "color";
    colorInput.value = bgColor;
    colorInput.className = "snk-color-input";
    colorInput.style.cssText = "width:36px;height:28px;flex-shrink:0;";
    colorInput.addEventListener("input", () => {
      _bgColor = colorInput.value;
      if (onBgColorChange) onBgColorChange(colorInput.value);
    });
    addRow.append(addBtn, label, colorInput);
    wrapper.appendChild(addRow);

    const transpRow = document.createElement("label");
    transpRow.className = "snk-check-row";
    transpRow.title = "Save to Disk with transparent background (no background color)";
    transpRow.style.cssText = "margin:4px 0 0 2px;font-size:11px;opacity:0.85;";
    const transpCb = document.createElement("input");
    transpCb.type = "checkbox";
    transpCb.addEventListener("change", () => { _transparentBg = transpCb.checked; });
    transpRow.appendChild(transpCb);
    transpRow.append("Transparent BG (Save to Disk)");
    wrapper.appendChild(transpRow);
  } else {
    wrapper.appendChild(addBtn);
  }

  if ((showClear && onClear) || (showReset && onReset)) {
    const dangerRow = document.createElement("div");
    dangerRow.className = "snk-canvas-toolbar-row";
    dangerRow.style.cssText = "gap:4px;";

    if (showClear && onClear) {
      const clearBtn = createButton(clearLabel, {
        variant: "full",
        onClick: onClear,
        title: "Clear all content",
      });
      clearBtn.classList.add("snk-btn-danger");
      clearBtn.style.flex = "1";
      clearBtn.insertBefore(
        _dangerIcon(
          "M11.4,21.4h41.2l-5.1,38.2c-.3,1.9-1.9,3.3-3.9,3.3h-23.2c-1.9,0-3.6-1.4-3.9-3.3l-5.1-38.2ZM50.1,6.9h-13v-2.9c0-1.2-1-2.1-2.1-2.1h-6c-1.2,0-2.1,1-2.1,2.1v2.9h-13c-3.9.2-7,3.5-7,7.4v3h50.3v-3c0-3.9-3.1-7.2-7-7.4Z",
        ),
        clearBtn.firstChild,
      );
      dangerRow.appendChild(clearBtn);
    }

    if (showReset && onReset) {
      const resetBtn = createButton(resetLabel, {
        variant: "full",
        onClick: onReset,
        title: "Reset all settings to default",
      });
      resetBtn.classList.add("snk-btn-danger");
      resetBtn.style.flex = "1";
      resetBtn.insertBefore(
        _dangerIcon(
          "M5.1,36.2h8c-.1,8,5.1,15,12.2,17.7,7.8,2.9,16.4.6,21.5-5.8,3.3-4.1,4.6-9.2,4-14.4-1-8.6-7.8-15.3-16.4-16.4v6.5c0,.6-.6,1.3-1.1,1.4-.5.2-1.5.2-1.9-.2l-12-10.2c-.6-.5-.8-1.1-.8-1.9,0-.7.4-1.3,1-1.8l11.6-9.9c.6-.5,1.4-.6,2.1-.3.5.2,1,.9,1,1.6v6.4c4.6.5,9,1.9,12.8,4.5,6.5,4.5,10.6,11.2,11.6,19,.3,2.7.4,5,0,7.6-.9,6.2-3.9,12-8.4,16.2-12.2,11.1-30.9,8.9-40.4-4.6-3.1-4.4-4.8-9.7-4.8-15.5ZM38.7,41.7v-9.2c0-1.1-.7-1.9-1.7-2.2h-10.1c-1,.2-1.7,1.1-1.7,2.1v9.3c0,1.2.9,2.1,2.1,2.1h9.1c1.2,0,2.3-1,2.3-2.2Z",
        ),
        resetBtn.firstChild,
      );
      dangerRow.appendChild(resetBtn);
    }

    wrapper.appendChild(dangerRow);
  }

  function setupDropZone(workspace) {
    if (!workspace || !onAddImage) return;

    const overlay = document.createElement("div");
    overlay.className = "snk-drop-overlay";
    overlay.innerHTML = '<span class="snk-drop-label">Drop image here</span>';
    workspace.appendChild(overlay);

    let dragCounter = 0;
    workspace.addEventListener("dragenter", (e) => {
      e.preventDefault();
      e.stopPropagation();
      dragCounter++;
      if (e.dataTransfer?.types?.includes("Files"))
        overlay.classList.add("active");
    });
    workspace.addEventListener("dragleave", (e) => {
      e.preventDefault();
      e.stopPropagation();
      dragCounter--;
      if (dragCounter <= 0) {
        dragCounter = 0;
        overlay.classList.remove("active");
      }
    });
    workspace.addEventListener("dragover", (e) => {
      e.preventDefault();
      e.stopPropagation();
      e.dataTransfer.dropEffect = "copy";
    });
    workspace.addEventListener("drop", (e) => {
      e.preventDefault();
      e.stopPropagation();
      dragCounter = 0;
      overlay.classList.remove("active");
      const file = e.dataTransfer?.files?.[0];
      if (file && file.type.startsWith("image/")) onAddImage(file);
    });

    const overlayEl = workspace.closest(".snk-overlay");
    if (overlayEl) {
      ["dragenter", "dragover", "dragleave", "drop"].forEach((evt) => {
        overlayEl.addEventListener(evt, (e) => {
          e.preventDefault();
          e.stopPropagation();
        });
      });
    }

    const _pasteHandler = (e) => {
      if (!overlayEl?.isConnected) {
        window.removeEventListener("paste", _pasteHandler, true);
        return;
      }
      const items = e.clipboardData?.items;
      if (!items) return;
      for (const item of items) {
        if (item.type.startsWith("image/")) {
          e.preventDefault();
          e.stopPropagation();
          const file = item.getAsFile();
          if (file) onAddImage(file);
          break;
        }
      }
    };
    window.addEventListener("paste", _pasteHandler, true);
  }

  return {
    el: wrapper,
    fileInput,
    get transparentBg() { return _transparentBg; },
    setBgColor(hex) {
      _bgColor = hex;
      if (colorInput) colorInput.value = hex;
    },
    getBgColor() {
      return _bgColor;
    },
    setupDropZone,
  };
}
