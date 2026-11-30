import type { Component, VNode } from "vue";

/**
 * A command a Combobox's popup lists after its options (React's
 * `ComboboxPopupAction`): "Current position", "Select from map". It shares
 * the arrows and Enter with the options but never becomes the value or the
 * query. Its id is its identity, and every command sharing an id, or with
 * a blank one, is left out. React's `icon` is a node; Vue's is a Vue
 * component (an `@kozmos-ds/icons/vue` glyph) or a VNode.
 */
export interface KozmosComboboxPopupAction {
  id: string;
  label: string;
  icon?: Component | VNode;
  disabled?: boolean;
  onAction: () => void;
}
