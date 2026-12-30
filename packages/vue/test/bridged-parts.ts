import type { Component } from "vue";
import * as KozmosReact from "@kozmos-ds/react";
import {
  bridgeOf,
  createVueWrapper,
  describeBooleans,
  describeParts,
  eventValue,
  type Booleans,
  type Takes,
} from "../src/react-bridge/react-adapter";
import type { BridgedPart } from "./react-bridge-harness";

/**
 * React's Search, Menu and ToggleButton, mounted through the bridge's adapter
 * as `@kozmos-ds/vue`'s bridge mounted them until their native ports (wave
 * V3), SearchBar and SaveLocationCard until theirs (Vue SDK S3),
 * AdaptiveMapShell until its own (S9), and WayfindingCard, its input row
 * and RouteOptionCard until theirs (S6), for the bridge's specs. The bridge
 * exports no part any more: these are what its adapter is held to, one of
 * each kind it carries, and stand for a React part of an app's own. Not
 * exported from any entry.
 *
 * - Search: a plain text field with a DOM-event `v-model`, its text-field
 *   model, listeners and booleans.
 * - SearchBar: a field whose own `onChange` is named like the DOM's event
 *   and reports its text, inside a row of its own.
 * - SaveLocationCard: a card with a boolean of its own (`isSaved`).
 * - Menu: draws no element and opens in a portal; its listeners are heard
 *   from what it draws in place and never from its portal.
 * - ToggleButton: a Radix part (Toggle) that takes its own onClick, through
 *   which `.prevent` reaches Radix's handler.
 * - AdaptiveMapShell: its `v-model:panelDetent` has a nothing that depends on
 *   the part's own props (`empty` a function, which the adapter gives an
 *   app's wrapper too): the detent it is told to start at, else medium.
 * - WayfindingCard: a compound that draws its slot in place, and whose
 *   `onClose` is named like an event React knows.
 * - WayfindingInputRow: two named models, its callbacks its own.
 * - RouteOptionCard: a button whose props omit onClick, so a click on it is
 *   the box's.
 */
/**
 * React's `HTMLAttributes`' booleans, as bridge-takes.mjs reads them from
 * React's types: Booleans.spec.ts holds this to them.
 */
export const HTML_BOOLEANS: Booleans = {
  flags: [
    "autoFocus",
    "defaultChecked",
    "hidden",
    "itemScope",
    "suppressContentEditableWarning",
    "suppressHydrationWarning",
  ],
  unions: [
    "aria-atomic",
    "aria-busy",
    "aria-checked",
    "aria-current",
    "aria-disabled",
    "aria-expanded",
    "aria-grabbed",
    "aria-haspopup",
    "aria-hidden",
    "aria-invalid",
    "aria-modal",
    "aria-multiline",
    "aria-multiselectable",
    "aria-pressed",
    "aria-readonly",
    "aria-required",
    "aria-selected",
    "contentEditable",
    "draggable",
    "spellCheck",
  ],
  texts: [],
};
/** Those, and a part's own. */
const html = (
  flags: string[] = [],
  unions: string[] = [],
  texts: string[] = [],
): Booleans => ({
  flags: [...HTML_BOOLEANS.flags, ...flags],
  unions: [...HTML_BOOLEANS.unions, ...unions],
  texts: [...HTML_BOOLEANS.texts, ...texts],
});
/** An `<input>`'s, a search bar's. */
const INPUT = [
  "checked",
  "disabled",
  "formNoValidate",
  "multiple",
  "readOnly",
  "required",
];
/** A `<button>`'s. */
const BUTTON = ["disabled", "formNoValidate"];

/**
 * What each takes, by its React export, as bridge-takes.mjs would write it
 * in part-takes.ts: Listeners.spec.ts holds `takes`, and Booleans.spec.ts
 * `booleans`, to what React's types say, both ways.
 */
export const OWN_TAKES: Readonly<
  Record<string, { takes: Takes; booleans: Booleans }>
> = {
  Search: {
    takes: { dom: true, own: ["onClear"] },
    // SearchBar's, and Search's own `clearable` and `error`.
    booleans: html([...INPUT, "clearable"], ["capture"], ["error"]),
  },
  SearchBar: {
    takes: { dom: true, own: ["onClear"] },
    booleans: html(INPUT, ["capture"]),
  },
  SaveLocationCard: {
    takes: {
      dom: true,
      own: ["onEditNote", "onRouteToLocation", "onSaveToggle"],
    },
    booleans: html(["isSaved"]),
  },
  Menu: {
    takes: { dom: false, own: ["onOpenChange"] },
    booleans: {
      flags: ["defaultOpen", "modal", "open"],
      unions: [],
      texts: [],
    },
  },
  ToggleButton: {
    takes: { dom: true, own: ["onPressedChange", "onResetMixed"] },
    booleans: html([
      ...BUTTON,
      "asChild",
      "defaultPressed",
      "mixed",
      "pressed",
    ]),
  },
  AdaptiveMapShell: {
    takes: {
      dom: true,
      own: ["onCollisionInsetsChange", "onLayoutChange", "onPanelDetentChange"],
    },
    booleans: html([
      "bottomControlsPadCamera",
      "controlsPadCamera",
      "followsKeyboard",
    ]),
  },
  WayfindingCard: {
    takes: { dom: true, own: ["onClose"] },
    booleans: html(),
  },
  WayfindingInputRow: {
    takes: {
      dom: true,
      own: ["onDestinationChange", "onOriginChange", "onSwap"],
    },
    booleans: html(),
  },
  RouteOptionCard: {
    takes: { dom: true, except: ["onClick"], own: [] },
    booleans: html(BUTTON),
  },
};
const partOf = (name: string) => (KozmosReact as Record<string, unknown>)[name];
describeParts(
  Object.entries(OWN_TAKES).map(([name, { takes }]) => [partOf(name), takes]),
);
describeBooleans(
  Object.entries(OWN_TAKES).map(([name, { booleans }]) => [
    partOf(name),
    booleans,
  ]),
);

export const KozmosMenu = createVueWrapper(KozmosReact.Menu);

export const KozmosAdaptiveMapShell = createVueWrapper(
  KozmosReact.AdaptiveMapShell,
  {
    panelDetent: {
      prop: "panelDetent",
      callback: "onPanelDetentChange",
      empty: ({ defaultPanelDetent }) => defaultPanelDetent ?? "medium",
    },
  },
);

export const KozmosToggleButton = createVueWrapper(KozmosReact.ToggleButton, {
  pressed: { prop: "pressed", callback: "onPressedChange", empty: false },
});

export const KozmosSearch = createVueWrapper(KozmosReact.Search, {
  modelValue: {
    prop: "value",
    callback: "onChange",
    read: eventValue,
    empty: "",
  },
});

export const KozmosSearchBar = createVueWrapper(KozmosReact.SearchBar, {
  modelValue: { prop: "value", callback: "onChange", empty: "" },
});

export const KozmosSaveLocationCard = createVueWrapper(
  KozmosReact.SaveLocationCard,
);

export const KozmosWayfindingCard = createVueWrapper(
  KozmosReact.WayfindingCard,
);

export const KozmosWayfindingInputRow = createVueWrapper(
  KozmosReact.WayfindingInputRow,
  {
    originValue: { prop: "originValue", callback: "onOriginChange", empty: "" },
    destinationValue: {
      prop: "destinationValue",
      callback: "onDestinationChange",
      empty: "",
    },
  },
);

export const KozmosRouteOptionCard = createVueWrapper(
  KozmosReact.RouteOptionCard,
);

const OWN: Readonly<Record<keyof typeof OWN_TAKES, Component>> = {
  Search: KozmosSearch,
  SearchBar: KozmosSearchBar,
  SaveLocationCard: KozmosSaveLocationCard,
  Menu: KozmosMenu,
  ToggleButton: KozmosToggleButton,
  AdaptiveMapShell: KozmosAdaptiveMapShell,
  WayfindingCard: KozmosWayfindingCard,
  WayfindingInputRow: KozmosWayfindingInputRow,
  RouteOptionCard: KozmosRouteOptionCard,
};

/**
 * The specs' own parts, each read as `bridgedParts()` reads an export of the
 * bridge's. The bridge has no part left, so what each of its specs holds
 * "every part" to is held of these beside it: with nothing of these a check
 * over the bridge's parts alone would pass having read none.
 */
export const ownParts = (): BridgedPart[] =>
  Object.keys(OWN_TAKES).map((react) => ({
    name: `Kozmos${react}`,
    component: OWN[react],
    bridge: bridgeOf(OWN[react] as object) ?? null,
    react,
  }));
