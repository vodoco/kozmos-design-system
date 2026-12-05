// Moved to recipes/panel-detents.ts, shared with @kozmos-ds/vue's shell:
// framework-free, so Vue builds it in. Re-exported by name, so the shell's
// card still owns them (scripts/skills/claude-design-source.mjs).
export {
  type PanelDetent,
  PANEL_DETENT_RULES,
  type PanelDetentMeasures,
  anchoredCollapsedHeight,
  panelDetentHeight,
  panelDetentKey,
  panelDetentEquals,
  orderPanelDetents,
  nearestPanelDetent,
  type PanelDragKind,
  decidePanelDrag,
  PANEL_DRAG_SLOP,
  panelDetentDescription,
} from "../../recipes/panel-detents";
