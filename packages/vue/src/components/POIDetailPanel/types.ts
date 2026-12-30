import type { KozmosIconComponent } from "@kozmos-ds/icons/vue";

/**
 * POIDetailPanel's public prop types, written out so the package's
 * declarations name nothing outside it but the contracts and the icons.
 */

/** An action's state: React's `POIActionState`. */
export interface KozmosPOIActionState {
  disabled?: boolean;
  loading?: boolean;
  /**
   * What the action is waiting for while `loading`, in the product's words
   * (decision 248): "Finding your location…", then "Finding your route…".
   * Go draws it under its label in its estimate's place, and is 56 tall
   * with or without it (decision 249); every action says it in its name
   * and politely as it changes. Blank, empty or white space, is none.
   */
  loadingLabel?: string;
  pressed?: boolean;
  message?: string;
  messageTone?: "status" | "error";
}

/**
 * The icons a place uses, by the `iconName` its host actions, services,
 * group items and tags give: `{ "map-01": Map01, wifi: Wifi }`, the
 * components from `@kozmos-ds/icons/vue`, as React's panel takes
 * `@kozmos-ds/icons`' (decision 290: web only, named imports).
 */
export type KozmosPOIDetailIcons = Readonly<
  Partial<Record<string, KozmosIconComponent>>
>;

/** How the panel is held: a card of its own, or in a sheet or side panel. */
export type KozmosPOIDetailPresentation = "inline" | "sheet" | "panel";
