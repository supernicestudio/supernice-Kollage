// ╔═══════════════════════════════════════════════════════════════╗
// ║  Pixaroma Editor Framework — Theme & CSS Injection           ║
// ║  Brand colors, CSS custom properties, and shared stylesheet  ║
// ╚═══════════════════════════════════════════════════════════════╝

import { pixAsset } from "../shared/api_url.mjs?v=1.0.1";

/** Brand accent color hex — re-exported for editor-specific use. */
export const BRAND = "#f66744";

/**
 * Asset TAIL for UI icon SVGs - NOT a usable url on its own.
 *
 * It is deliberately a bare tail so callers build the url as
 * `pixAsset(UI_ICON + "save.svg")`. Do NOT turn this into a pre-built base
 * (`pixAsset("icons/ui/")`): a hosted ComfyUI appends its auth token as a
 * query string, so a wrapped base that is then concatenated puts the token in
 * the MIDDLE of the url and the request dies. See js/shared/api_url.mjs.
 */
export const UI_ICON = "icons/ui/";

/**
 * Creates an <img> element pointing to a UI icon SVG.
 * @param {string} name - Filename inside the UI icons folder (e.g. "save.svg")
 * @param {number} [size=14] - Width and height in px
 * @returns {HTMLImageElement}
 */
export function _uiIcon(name, size = 14) {
  const img = document.createElement("img");
  img.src = pixAsset("icons/ui/" + name);
  img.style.cssText = `width:${size}px;height:${size}px;pointer-events:none;`;
  img.draggable = false;
  return img;
}

/** ID used for the injected <style> element — prevents duplicate injection. */
const STYLE_ID = "supernice-kollage-framework";

// ═════════════════════════════════════════════════════════════════
//  CSS Injection
// ═════════════════════════════════════════════════════════════════

export function injectFrameworkStyles() {
  if (document.getElementById(STYLE_ID)) return;
  const s = document.createElement("style");
  s.id = STYLE_ID;
  s.textContent = `
/* ═══════════════════════════════════════════════════════
   Pixaroma Editor Framework — Shared Stylesheet
   ═══════════════════════════════════════════════════════ */

/* ── CSS Custom Properties ──────────────────────────── */
.snk-overlay {
  --snk-accent: #f66744;
  --snk-accent-hover: #e05535;
  --snk-bg-darkest: #131415;
  --snk-bg-dark: #171718;
  --snk-bg-sidebar: #181a1b;
  --snk-bg-panel: #242628;
  --snk-bg-input: #111;
  --snk-bg-btn: #353535;
  --snk-border: #3a3d40;
  --snk-border-subtle: #2a2c2e;
  --snk-border-titlebar: #2e3033;
  --snk-text: #e0e0e0;
  --snk-text-dim: #888;
  --snk-text-dimmer: #666;
  --snk-text-label: #999;
  --snk-select-bg: #2a1800;
  --snk-select-border: #f66744;
  --snk-multi-bg: #0a1a2a;
  --snk-multi-border: #0ea5e9;
  --snk-danger: #d46060;
  --snk-danger-bg: #2a1a1a;
  --snk-font: 'Segoe UI', system-ui, sans-serif;
  --snk-font-mono: monospace;
}

/* ── Overlay (fullscreen editor) ────────────────────── */
.snk-overlay {
  position: fixed; inset: 0; z-index: 11000;
  display: flex; flex-direction: column;
  background: var(--snk-bg-dark);
  font-family: var(--snk-font);
  color: var(--snk-text);
  overflow: hidden; user-select: none;
}

/* ── Titlebar ───────────────────────────────────────── */
.snk-titlebar {
  display: flex; align-items: center; gap: 6px;
  padding: 6px 12px; background: var(--snk-bg-darkest);
  border-bottom: 1px solid var(--snk-border-titlebar);
  flex-shrink: 0; height: 38px;
}
.snk-title {
  color: #fff; font-size: 13px; font-weight: bold;
  display: flex; align-items: center; gap: 6px;
  flex-shrink: 0;
}
.snk-title-brand { color: var(--snk-accent); }
.snk-title-logo { width: 20px; height: 20px; }
.snk-titlebar-center {
  flex: 1; display: flex; align-items: center; justify-content: center; gap: 6px;
  min-width: 0;
}
.snk-titlebar-actions {
  display: flex; align-items: center; gap: 6px;
  flex-shrink: 0;
}
.snk-titlebar-zoom {
  display: flex; align-items: center; gap: 3px;
  background: rgba(255,255,255,0.05); border: 1px solid var(--snk-border);
  border-radius: 5px; padding: 2px 4px;
}
.snk-titlebar-zoom .snk-zoom-label {
  font-size: 10px; color: var(--snk-text-dim);
  min-width: 36px; text-align: center;
}
.snk-titlebar-sep {
  width: 1px; height: 18px; background: var(--snk-border); flex-shrink: 0;
  margin: 0 4px;
}

/* ── Top options bar (below titlebar, e.g. Paint brush opts) ── */
.snk-top-options {
  display: flex; align-items: center; gap: 6px; flex-wrap: wrap;
  padding: 4px 10px; background: var(--snk-bg-darkest);
  border-bottom: 1px solid var(--snk-border-subtle);
  flex-shrink: 0; min-height: 34px;
}

/* ── Body (sidebars + workspace) ────────────────────── */
.snk-body {
  display: flex; flex: 1; overflow: hidden; min-height: 0;
}

/* ── Sidebars ───────────────────────────────────────── */
.snk-sidebar {
  flex-shrink: 0; background: var(--snk-bg-sidebar);
  display: flex; flex-direction: column;
  overflow-y: auto; overflow-x: hidden;
  scrollbar-gutter: stable;
  position: relative; z-index: 5;
}
.snk-sidebar-left { border-right: 1px solid var(--snk-border-subtle); }
.snk-sidebar-right { border-left: 1px solid var(--snk-border-subtle); overflow-y: hidden; }

/* Sidebar scrollbar */
.snk-sidebar::-webkit-scrollbar { width: 5px; }
.snk-sidebar::-webkit-scrollbar-track { background: var(--snk-bg-input); }
.snk-sidebar::-webkit-scrollbar-thumb { background: var(--snk-border); border-radius: 3px; }
.snk-sidebar::-webkit-scrollbar-thumb:hover { background: var(--snk-accent); }

/* ── Workspace (center canvas area) ─────────────────── */
.snk-workspace {
  flex: 1; position: relative; overflow: hidden;
  background: #111315;
  display: flex; align-items: center; justify-content: center;
}

/* Sidebar footer (save/close/help — always at bottom) */
.snk-sidebar-footer {
  padding: 10px 12px; margin-top: auto;
  border-top: 1px solid var(--snk-border-titlebar);
  display: flex; flex-direction: column; gap: 6px;
  flex-shrink: 0;
}

/* ── Tool info (floating tooltip in workspace, bottom-left) ── */
.snk-tool-info {
  position: absolute; bottom: 10px; left: 10px;
  background: rgba(0,0,0,0.75); color: #ccc;
  padding: 5px 12px; border-radius: 5px;
  font-size: 10px; font-family: var(--snk-font-mono);
  pointer-events: none; z-index: 5;
  max-width: 80%;
  transition: color 0.15s ease;
}
/* Editors that never write status text (AudioReact) leave this element
   empty — its padding + dark background still rendered a small box that
   overlapped AudioReact's bottom-left transport buttons. :empty hides it
   until an editor actually writes text via setStatusText(). */
.snk-tool-info:empty { display: none; }
.snk-tool-info.warn { color: #f66744; }
.snk-tool-info.error { color: #f08080; }

/* ── Panel / Section ────────────────────────────────── */
.snk-panel {
  padding: 8px 10px;
  border-bottom: 1px solid var(--snk-border-subtle);
}
.snk-panel-title {
  font-size: 9px; color: var(--snk-accent); font-weight: bold;
  text-transform: uppercase; letter-spacing: .06em;
  margin-bottom: 6px; cursor: default;
  display: flex; align-items: center; gap: 4px;
}
.snk-panel-title-arrow {
  font-size: 8px; transition: transform .15s; display: inline-block;
}
.snk-panel.collapsed .snk-panel-title-arrow { transform: rotate(-90deg); }
.snk-panel.collapsed .snk-panel-content { display: none; }
.snk-panel-title.clickable { cursor: pointer; }
.snk-panel-title.clickable:hover { color: #fff; }

/* ── Buttons ────────────────────────────────────────── */
.snk-btn, .snk-btn-full, .snk-btn-sm {
  font-family: inherit; cursor: pointer;
  border-radius: 5px; border: 1px solid var(--snk-border);
  transition: all .15s ease; white-space: nowrap;
  display: inline-flex; align-items: center; justify-content: center; gap: 5px;
}
.snk-btn:disabled, .snk-btn-full:disabled, .snk-btn-sm:disabled {
  opacity: 0.35; cursor: default; pointer-events: none;
}
.snk-btn img, .snk-btn-full img, .snk-btn-sm img {
  width: 14px; height: 14px; filter: brightness(0) invert(0.7);
  pointer-events: none;
}
.snk-btn:hover img, .snk-btn-full:hover img, .snk-btn-sm:hover img {
  filter: brightness(0) invert(1);
}

.snk-btn {
  background: var(--snk-bg-btn); color: #ccc;
  padding: 6px 14px; font-size: 12px;
}
.snk-btn:hover { background: #2e3033; color: var(--snk-accent); border-color: var(--snk-accent); }

.snk-btn.snk-btn-accent, .snk-btn-accent {
  background: var(--snk-accent); border-color: var(--snk-accent);
  color: #fff; font-weight: bold;
}
.snk-btn.snk-btn-accent:hover, .snk-btn-accent:hover {
  background: var(--snk-accent-hover); border-color: var(--snk-accent-hover);
}
.snk-btn-accent img { filter: brightness(0) invert(1); }

.snk-btn.snk-btn-danger, .snk-btn-full.snk-btn-danger, .snk-btn-sm.snk-btn-danger {
  background: #1e2022 !important; color: #ccc !important;
  border-color: #d93523 !important;
}
.snk-btn.snk-btn-danger:hover, .snk-btn-full.snk-btn-danger:hover, .snk-btn-sm.snk-btn-danger:hover {
  background: #d93523 !important; color: #fff !important;
  border-color: #d93523 !important;
}
.snk-btn-danger img, .snk-btn-danger svg {
  filter: none !important;
}
.snk-btn-danger:hover img, .snk-btn-danger:hover svg {
  filter: brightness(0) invert(1) !important;
}

.snk-btn-full {
  width: 100%; padding: 7px 10px; font-size: 11px;
  background: #1e2022; color: #ccc;
}
.snk-btn-full:hover { background: #2e3033; color: var(--snk-accent); border-color: var(--snk-accent); }

.snk-btn-sm {
  min-width: 28px; height: 28px; padding: 0 4px; flex-shrink: 0;
  background: var(--snk-bg-panel); color: #ccc; font-size: 13px;
}
.snk-btn-sm:hover { background: #2e3033; color: var(--snk-accent); border-color: var(--snk-accent); }

.snk-btn-icon {
  background: none; border: none; color: #ccc; padding: 4px;
  cursor: pointer; font-size: 16px; border-radius: 4px; transition: all .15s;
  display: inline-flex; align-items: center; justify-content: center;
}
.snk-btn-icon:hover { color: var(--snk-accent); background: rgba(255,255,255,0.05); }
.snk-btn-icon:disabled { opacity: 0.3; cursor: default; pointer-events: none; }

.snk-btn-row { display: flex; gap: 6px; }
.snk-btn-row > .snk-btn, .snk-btn-row > .snk-btn-full { flex: 1; }

.snk-btn.active { background: var(--snk-accent); border-color: var(--snk-accent); color: #fff; }
.snk-btn.active img { filter: brightness(0) invert(1); }

/* ── Pill grid ─────────────────────────────────────── */
.snk-pill-grid { display: grid; gap: 4px; }
.snk-pill {
  font-size: 10px; background: #1e2022; border: 1px solid var(--snk-border);
  color: #aaa; border-radius: 3px; padding: 4px 0; cursor: pointer;
  transition: all .1s; text-align: center; font-family: inherit;
}
.snk-pill:hover { background: #444; color: #fff; }
.snk-pill.active { background: var(--snk-accent); border-color: var(--snk-accent); color: #fff; }

/* ── Slider row ─────────────────────────────────────── */
.snk-slider-row {
  display: flex; align-items: center; gap: 5px; margin-bottom: 5px;
}
.snk-slider-label {
  font-size: 10px; color: var(--snk-text-dim); flex-shrink: 0;
}
.snk-slider-row input[type=number] {
  width: 48px; background: var(--snk-bg-input); color: var(--snk-text);
  border: 1px solid var(--snk-border); border-radius: 4px;
  padding: 3px 4px; font-size: 10px; font-family: var(--snk-font-mono);
  flex-shrink: 0; text-align: center;
}
.snk-slider-row input[type=number]:focus {
  border-color: var(--snk-accent); outline: none;
}

/* ── Unified slider styling ──────────────────────────── */
.snk-overlay input[type=range] {
  -webkit-appearance: none; appearance: none;
  flex: 1; min-width: 0; height: 6px; cursor: pointer;
  background: linear-gradient(to right,
    var(--snk-accent) 0%, var(--snk-accent) var(--snk-fill, 50%),
    var(--snk-border) var(--snk-fill, 50%), var(--snk-border) 100%);
  border-radius: 3px; border: none; outline: none;
}
.snk-overlay input[type=range]::-webkit-slider-thumb {
  -webkit-appearance: none; appearance: none;
  width: 12px; height: 12px; border-radius: 50%;
  background: var(--snk-accent); border: none;
  box-shadow: 0 0 3px rgba(0,0,0,0.5);
  cursor: pointer; margin-top: -3px;
}
.snk-overlay input[type=range]::-moz-range-thumb {
  width: 12px; height: 12px; border-radius: 50%;
  background: var(--snk-accent); border: none;
  box-shadow: 0 0 3px rgba(0,0,0,0.5);
  cursor: pointer;
}
.snk-overlay input[type=range]::-webkit-slider-runnable-track {
  height: 6px; border-radius: 3px; background: transparent;
}
.snk-overlay input[type=range]::-moz-range-track {
  height: 6px; border-radius: 3px; background: transparent;
}
.snk-overlay input[type=range]::-moz-range-progress {
  height: 6px; border-radius: 3px; background: var(--snk-accent);
}

/* ── Number input ───────────────────────────────────── */
.snk-input-num {
  width: 55px; background: var(--snk-bg-input); color: var(--snk-text);
  border: 1px solid var(--snk-border); border-radius: 3px;
  padding: 3px 4px; font-size: 10px; font-family: var(--snk-font-mono);
  text-align: center;
}

/* ── Select dropdown ────────────────────────────────── */
.snk-select {
  background: var(--snk-bg-input); color: var(--snk-text);
  border: 1px solid var(--snk-border); border-radius: 4px;
  padding: 4px 6px; font-size: 11px; font-family: inherit;
  cursor: pointer; width: 100%;
}

/* ── Color input ────────────────────────────────────── */
.snk-color-input {
  width: 50px; height: 22px; cursor: pointer;
  border: 1px solid var(--snk-border); border-radius: 4px;
  background: var(--snk-bg-input); padding: 0;
}

/* ── Row (label + content) ──────────────────────────── */
.snk-row {
  display: flex; align-items: center; gap: 6px; margin-bottom: 5px;
}
.snk-row-label {
  font-size: 10px; color: var(--snk-text-dim); flex-shrink: 0;
}

/* ── Button row ─────────────────────────────────────── */
.snk-btn-row { display: flex; gap: 6px; }

/* ── Tool button ────────────────────────────────────── */
.snk-tool-btn {
  display: flex; flex-direction: column; align-items: center;
  justify-content: center; gap: 1px;
  height: 38px; background: #1c1e1f; border: 1px solid var(--snk-border);
  color: #ccc; border-radius: 4px; cursor: pointer;
  font-family: inherit; font-size: 10px; transition: all .12s;
  padding: 2px;
}
.snk-tool-btn:hover { background: #2e3033; color: #fff; border-color: #555; }
.snk-tool-btn.active { background: var(--snk-accent); border-color: var(--snk-accent); color: #fff; }
.snk-tool-btn-icon { font-size: 14px; line-height: 1; }
.snk-tool-btn-label { font-size: 8px; line-height: 1; }

/* ── Tool grid ──────────────────────────────────────── */
.snk-tool-grid { display: grid; gap: 4px; }

/* ── Layer Panel (unified Photoshop-style) ──────────── */
.snk-layer-panel {
  display: flex; flex-direction: column; min-height: 0; flex: 1;
}
.snk-layer-blend-row {
  display: flex; align-items: center; gap: 6px;
  padding: 6px 8px; border-bottom: 1px solid var(--snk-border-subtle);
}
.snk-layer-blend-select {
  flex: 1; background: var(--snk-bg-input); color: var(--snk-text);
  border: 1px solid var(--snk-border); border-radius: 4px;
  padding: 4px 6px; font-size: 11px; font-family: inherit;
}
.snk-layer-opacity-row {
  display: flex; align-items: center; gap: 5px;
  padding: 6px 8px; border-bottom: 1px solid var(--snk-border-subtle);
}
.snk-layer-opacity-label {
  font-size: 9px; color: var(--snk-text-dim); flex-shrink: 0;
}
.snk-layer-opacity-row input[type=number] {
  width: 42px; background: var(--snk-bg-input); color: var(--snk-text);
  border: 1px solid var(--snk-border); border-radius: 4px;
  padding: 3px 4px; font-size: 10px; font-family: var(--snk-font-mono);
  text-align: center; flex-shrink: 0;
}
.snk-layer-opacity-row input[type=number]:focus {
  border-color: var(--snk-accent); outline: none;
}

/* Layer list */
.snk-layers-list {
  overflow-y: auto; min-height: 40px; flex: 1;
  padding: 2px 0;
}
.snk-layers-resize {
  height: 1px; background: var(--snk-border-subtle); flex-shrink: 0;
}
.snk-layers-list::-webkit-scrollbar { width: 4px; }
.snk-layers-list::-webkit-scrollbar-track { background: transparent; }
.snk-layers-list::-webkit-scrollbar-thumb { background: var(--snk-border); border-radius: 2px; }

/* Layer item */
.snk-layer-item {
  display: flex; align-items: center; gap: 4px;
  padding: 3px 6px; border-radius: 4px;
  border: 1px solid transparent; cursor: pointer;
  font-size: 11px; transition: background .1s;
  min-height: 30px;
}
.snk-layer-item:hover { background: rgba(255,255,255,0.04); }
.snk-layer-item.active {
  background: var(--snk-select-bg); border-color: var(--snk-select-border);
}
.snk-layer-item.multi-selected {
  background: var(--snk-multi-bg); border-color: var(--snk-multi-border);
}
.snk-layer-item.drag-over-top { border-top: 2px solid var(--snk-accent); }
.snk-layer-item.drag-over-bottom { border-bottom: 2px solid var(--snk-accent); }
.snk-layer-item.dragging { opacity: 0.35; }

/* Layer icon buttons (eye, lock) */
.snk-layer-icon {
  width: 16px; height: 16px; flex-shrink: 0; cursor: pointer;
  opacity: 0.5; transition: opacity .15s;
  display: flex; align-items: center; justify-content: center;
}
.snk-layer-icon:hover { opacity: 1; }
.snk-layer-icon img {
  width: 12px; height: 12px; display: block;
  filter: brightness(0) invert(0.7);
}
.snk-layer-icon:hover img { filter: brightness(0) invert(1); }
.snk-layer-item.active .snk-layer-icon img { filter: brightness(0) invert(0.9); }

/* Layer thumbnail */
.snk-layer-thumb {
  width: 28px; height: 28px; flex-shrink: 0; border-radius: 3px;
  background: repeating-conic-gradient(#333 0% 25%, #222 0% 50%) 50% / 8px 8px;
  overflow: hidden; border: 1px solid rgba(255,255,255,0.06);
}

/* Layer name */
.snk-layer-name {
  flex: 1; font-size: 11px; color: #ccc;
  white-space: nowrap; overflow: hidden; text-overflow: ellipsis;
  padding: 2px 4px; min-width: 0;
}
.snk-layer-name-input {
  flex: 1; background: var(--snk-bg-input); color: var(--snk-text);
  border: 1px solid var(--snk-accent); border-radius: 3px;
  font-size: 11px; padding: 2px 6px; outline: none;
  font-family: inherit; min-width: 0;
}

/* Action bar (add, dup, delete, up, down, merge) */
.snk-layers-actions {
  display: flex; gap: 2px; padding: 5px 4px;
  border-top: 1px solid var(--snk-border-subtle);
  justify-content: center;
}
.snk-layer-action-btn {
  width: 28px; height: 28px; padding: 0;
  display: flex; align-items: center; justify-content: center;
  background: var(--snk-bg-panel); border: 1px solid var(--snk-border);
  border-radius: 4px; cursor: pointer; transition: all .12s;
}
.snk-layer-action-btn:hover {
  background: #2e3033; border-color: var(--snk-accent);
}
.snk-layer-action-btn:disabled { opacity: 0.3; cursor: default; pointer-events: none; }
.snk-layer-action-btn img {
  width: 14px; height: 14px; display: block;
  filter: brightness(0) invert(0.7);
}
.snk-layer-action-btn:hover img { filter: brightness(0) invert(1); }
.snk-layer-action-btn.danger { border-color: #d93523; }
.snk-layer-action-btn.danger:hover {
  background: #d93523; border-color: #d93523;
}
.snk-layer-action-btn.danger:hover img {
  filter: brightness(0) invert(1) !important;
}

/* ── Canvas Toolbar (Add Image, BG Color, Clear) ───── */
.snk-canvas-toolbar {
  display: flex; flex-direction: column; gap: 5px;
  padding: 8px 10px; border-bottom: 1px solid var(--snk-border-subtle);
}
.snk-canvas-toolbar-row {
  display: flex; align-items: center; gap: 6px;
}
.snk-canvas-toolbar .snk-btn-full {
  font-size: 11px; padding: 6px 8px;
}
/* Drag & drop overlay on workspace */
.snk-drop-overlay {
  display: none; position: absolute; inset: 0; z-index: 50;
  background: rgba(246, 103, 68, 0.08);
  border: 3px dashed var(--snk-accent);
  border-radius: 8px;
  pointer-events: none;
  align-items: center; justify-content: center;
}
.snk-drop-overlay.active { display: flex; }
.snk-drop-label {
  background: rgba(0,0,0,0.7); color: var(--snk-accent);
  padding: 12px 24px; border-radius: 8px;
  font-size: 14px; font-weight: bold;
}

/* ── Help overlay (unified modal, 2-column layout) ───── */
.snk-help-overlay {
  display: none; position: absolute; top: 50%; left: 50%;
  transform: translate(-50%, -50%);
  background: #171718; border: 1px solid var(--snk-accent);
  border-radius: 10px; padding: 0;
  width: 960px; max-width: 95%; max-height: 86vh;
  z-index: 100; overflow: hidden;
  box-shadow: 0 12px 40px rgba(0,0,0,0.6);
  font-family: var(--snk-font);
}
.snk-help-header {
  display: flex; align-items: center; padding: 14px 20px;
  border-bottom: 1px solid #2a2a2a;
}
.snk-help-header h3 { flex: 1; color: var(--snk-accent); font-size: 14px; margin: 0; font-weight: 600; }
.snk-help-content {
  padding: 18px 24px; overflow-y: auto;
  max-height: calc(86vh - 110px);
  font-size: 11px; line-height: 1.7; color: #ccc;
  column-count: 2; column-gap: 36px;
}
.snk-help-section {
  break-inside: avoid; margin-bottom: 14px;
}
.snk-help-section:last-child { margin-bottom: 0; }
.snk-help-section h4 {
  color: var(--snk-accent);
  margin: 0 0 6px 0; font-size: 11px; font-weight: 700;
  letter-spacing: 0.6px; text-transform: uppercase;
}
.snk-help-grid {
  display: grid; grid-template-columns: max-content 1fr;
  gap: 3px 14px;
}
.snk-help-grid b { color: #eee; white-space: nowrap; font-weight: 600; }
.snk-help-grid span { color: #bbb; }
.snk-help-content kbd {
  background: #2a2c2e; border: 1px solid #444; border-radius: 3px;
  padding: 1px 5px; font-size: 10px; color: var(--snk-text);
  font-family: var(--snk-font-mono, monospace);
}
.snk-help-content b { color: #eee; }
.snk-help-footer {
  padding: 10px 20px; border-top: 1px solid #2a2a2a;
  font-size: 10px; color: #666; text-align: center; line-height: 1.6;
  flex-shrink: 0;
}
.snk-help-footer a { color: var(--snk-accent); text-decoration: none; }
.snk-help-footer a:hover { text-decoration: underline; }

/* ── Zoom controls ──────────────────────────────────── */
.snk-zoom-bar {
  position: absolute; bottom: 8px; left: 50%;
  transform: translateX(-50%);
  display: flex; align-items: center; gap: 4px;
  background: rgba(20,20,22,0.85); border: 1px solid var(--snk-border);
  border-radius: 6px; padding: 3px 6px;
}
.snk-zoom-label {
  font-size: 10px; color: var(--snk-text-dim);
  min-width: 36px; text-align: center;
}

/* ── Checkbox ───────────────────────────────────────── */
.snk-check-row {
  display: flex; align-items: center; gap: 6px; cursor: pointer;
  font-size: 11px; color: #ccc;
}
.snk-check-row input[type=checkbox] { accent-color: var(--snk-accent); }

/* ── Divider ────────────────────────────────────────── */
.snk-divider {
  height: 1px; background: var(--snk-border-subtle);
  margin: 6px 0; flex-shrink: 0;
}

/* ── Info text ──────────────────────────────────────── */
.snk-info { font-size: 10px; color: var(--snk-text-dim); line-height: 1.6; }
.snk-info b { color: #ccc; font-weight: 600; }

/* ── Canvas Frame (orange border + dimension label + gray masks) ── */
.snk-canvas-frame {
  position: absolute; pointer-events: none; z-index: 2;
  box-sizing: border-box;
  border: 2px solid rgba(249, 115, 22, 0.45);
}
.snk-canvas-frame-label {
  position: absolute; bottom: -18px; right: 0;
  font-size: 12px; color: rgba(249, 115, 22, 0.6);
  font-family: var(--snk-font-mono); white-space: nowrap;
  transform-origin: bottom right;
}
.snk-canvas-mask {
  position: absolute; pointer-events: none; z-index: 1;
  background: rgba(0, 0, 0, 0.4);
}

/* ── Canvas Settings component ──────────────────────── */
.snk-canvas-settings { display: flex; flex-direction: column; gap: 6px; }
.snk-ratio-grid { display: grid; grid-template-columns: repeat(5, 1fr); gap: 4px; }
.snk-ratio-btn {
  font-size: 10px; background: #1e2022; border: 1px solid var(--snk-border);
  color: #aaa; border-radius: 4px; padding: 5px 0; cursor: pointer;
  transition: all .12s; text-align: center; font-family: inherit;
  font-weight: 500;
}
.snk-ratio-btn:hover { background: #444; color: #fff; border-color: #555; }
.snk-ratio-btn.active {
  background: var(--snk-accent); border-color: var(--snk-accent); color: #fff;
}
.snk-size-row {
  display: flex; align-items: center; gap: 4px;
}
.snk-size-input {
  flex: 1; background: var(--snk-bg-input); color: var(--snk-text);
  border: 1px solid var(--snk-border); border-radius: 4px;
  padding: 5px 6px; font-size: 11px; font-family: var(--snk-font-mono);
  text-align: center; min-width: 0;
}
.snk-size-label {
  font-size: 9px; color: var(--snk-text-dim); width: 14px; flex-shrink: 0;
  text-align: center;
}
.snk-size-x { font-size: 10px; color: var(--snk-text-dimmer); flex-shrink: 0; }
.snk-swap-btn {
  width: 100%; padding: 5px; font-size: 11px; text-align: center;
  background: #1e2022; border: 1px solid var(--snk-border); color: #aaa;
  border-radius: 4px; cursor: pointer; transition: all .12s; font-family: inherit;
}
.snk-swap-btn:hover { background: var(--snk-accent); border-color: var(--snk-accent); color: #fff; }
  `;
  document.head.appendChild(s);

  // ── Slider Fill System ──────────────────────────────────────
  if (!window._snkSliderFillInit) {
    window._snkSliderFillInit = true;
    window._snkUpdateFill = function (input) {
      const mn = parseFloat(input.min) || 0,
        mx = parseFloat(input.max) || 100;
      const v = parseFloat(input.value) || 0;
      input.style.setProperty(
        "--snk-fill",
        Math.max(0, Math.min(100, ((v - mn) / (mx - mn)) * 100)) + "%",
      );
    };
    document.addEventListener("input", (e) => {
      if (e.target.type === "range" && e.target.closest(".snk-overlay"))
        window._snkUpdateFill(e.target);
    });
    const desc = Object.getOwnPropertyDescriptor(
      HTMLInputElement.prototype,
      "value",
    );
    const origSet = desc.set;
    desc.set = function (v) {
      origSet.call(this, v);
      if (this.type === "range" && this.closest(".snk-overlay"))
        window._snkUpdateFill(this);
    };
    Object.defineProperty(HTMLInputElement.prototype, "value", desc);
  }
}
