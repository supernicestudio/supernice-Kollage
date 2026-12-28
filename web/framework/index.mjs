// ╔═══════════════════════════════════════════════════════════════╗
// ║  Pixaroma Editor Framework — Barrel Export                   ║
// ║  Re-exports everything for backward-compatible imports       ║
// ╚═══════════════════════════════════════════════════════════════╝

export { BRAND, UI_ICON, _uiIcon, injectFrameworkStyles } from "./theme.mjs?v=1.0.1";
export { createEditorLayout } from "./layout.mjs?v=1.0.1";
export {
  createButton,
  createPanel,
  createSliderRow,
  createNumberInput,
  createSelectInput,
  createColorInput,
  createRow,
  createButtonRow,
  createPillGrid,
  createToolButton,
  createToolGrid,
  createCheckbox,
  createDivider,
  createInfo,
  createZoomControls,
  createTransformPanel,
} from "./components.mjs?v=1.0.1";
export {
  createLayerItem,
  createLayersList,
  createLayerPanel,
} from "./layers.mjs?v=1.0.1";
export {
  createCanvasSettings,
  createCanvasFrame,
  createCanvasToolbar,
} from "./canvas.mjs?v=1.0.1";

// Text Overlay infrastructure (used by Text Overlay node + future Composer text layers)
export {
  getFontCatalog,
  resolveFontVariant,
  ensureFontLoaded,
  canvasFontString,
  loadFontForLayer,
} from "./fonts.mjs?v=1.0.1";
export { renderTextLayer } from "./text_render.mjs?v=1.0.1";
export { createTextEditorPanel } from "./text_editor.mjs?v=1.0.1";
