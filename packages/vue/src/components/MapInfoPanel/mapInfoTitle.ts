import type { Component, InjectionKey } from "vue";

/**
 * The dialog's title, when the panel is inside one: a component that draws
 * its slot's heading as the title naming the dialog. MapInfo provides it, so
 * the dialog is named once, by the panel's own heading. React's
 * `map-info-title.ts`. Internal.
 */
export const MapInfoDialogTitleKey: InjectionKey<Component> = Symbol(
  "KozmosMapInfoDialogTitle",
);
