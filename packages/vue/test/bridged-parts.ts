import * as KozmosReact from "@kozmos-ds/react";
import {
  createVueWrapper,
  describeBooleans,
  describeParts,
  eventValue,
  type Booleans,
} from "../src/react-bridge/react-adapter";
import { PART_BOOLEANS } from "../src/react-bridge/part-takes";

/**
 * React's Search, Menu and ToggleButton, mounted through the bridge's adapter as
 * `@kozmos-ds/vue`'s bridge mounted them until their native ports (wave
 * V3), SearchBar and SaveLocationCard until theirs (Vue SDK S3),
 * AdaptiveMapShell until its own (S9), and WayfindingCard, its input row
 * and RouteOptionCard until theirs (S6), for the
 * bridge's specs: Search a plain text field with a DOM-event
 * `v-model`, which they drive to hold the adapter's text-field model,
 * listeners and booleans to React's; Menu a part that draws no element and
 * opens in a portal, whose listeners are heard from what it draws in place
 * and never from its portal. The bridge exports neither kind any more
 * (DatePicker's and TimePicker's `v-model` is Search's model, on fields a
 * test cannot type words into), so the specs mount these. Not exported from
 * any entry. Each is described as bridge-takes.mjs described it: Search as
 * SearchBar was, with its own `clearable` and `error`; Menu by its root's
 * props. SearchBar is a field whose own `onChange` is named like the DOM's
 * event and reports its text, inside a row of its own; SaveLocationCard a
 * card with a boolean of its own (`isSaved`): no part still bridged is
 * either. ToggleButton is a Radix part (Toggle) that takes its own onClick,
 * through which `.prevent` reaches Radix's handler: the bridge has no such
 * part since Accordion's trigger went native (wave V3), so the listeners
 * spec mounts this one, described as bridge-takes.mjs described it.
 * AdaptiveMapShell's `v-model:panelDetent` has a nothing that depends on the
 * part's own props (`empty` a function, which the adapter gives an app's
 * wrapper too): the detent it is told to start at, else medium.
 * WayfindingCard is a compound that draws its slot in place, and whose
 * `onClose` is named like an event React knows; its input row a part with two
 * named models, its callbacks its own; and RouteOptionCard a button whose
 * props omit onClick, so a click on it is the box's. Each is described as
 * bridge-takes.mjs described it.
 */
const html = PART_BOOLEANS.get(KozmosReact.DirectionStep)!;
const bar: Booleans = {
  flags: [
    ...html.flags,
    "checked",
    "disabled",
    "formNoValidate",
    "multiple",
    "readOnly",
    "required",
  ],
  unions: [...html.unions, "capture"],
  texts: html.texts,
};
describeParts([
  [KozmosReact.Search, { dom: true, own: ["onClear"] }],
  [KozmosReact.SearchBar, { dom: true, own: ["onClear"] }],
  [
    KozmosReact.SaveLocationCard,
    { dom: true, own: ["onEditNote", "onRouteToLocation", "onSaveToggle"] },
  ],
]);
describeBooleans([
  [KozmosReact.SearchBar, bar],
  [
    KozmosReact.SaveLocationCard,
    { ...html, flags: [...html.flags, "isSaved"] },
  ],
  [
    KozmosReact.Search,
    {
      // SearchBar's, and Search's own `clearable` and `error`.
      flags: [...bar.flags, "clearable"],
      unions: bar.unions,
      texts: [...bar.texts, "error"],
    },
  ],
]);

describeParts([[KozmosReact.Menu, { dom: false, own: ["onOpenChange"] }]]);
describeBooleans([
  [
    KozmosReact.Menu,
    { flags: ["defaultOpen", "modal", "open"], unions: [], texts: [] },
  ],
]);

describeParts([
  [KozmosReact.WayfindingCard, { dom: true, own: ["onClose"] }],
  [
    KozmosReact.WayfindingInputRow,
    { dom: true, own: ["onDestinationChange", "onOriginChange", "onSwap"] },
  ],
  [KozmosReact.RouteOptionCard, { dom: true, except: ["onClick"], own: [] }],
]);
// A plain button's booleans, RouteOptionCard's, and ToggleButton's own.
const button: Booleans = {
  ...html,
  flags: [...html.flags, "disabled", "formNoValidate"],
};
describeBooleans([
  [KozmosReact.WayfindingCard, html],
  [KozmosReact.WayfindingInputRow, html],
  [KozmosReact.RouteOptionCard, button],
]);
describeParts([
  [
    KozmosReact.ToggleButton,
    { dom: true, own: ["onPressedChange", "onResetMixed"] },
  ],
]);
describeBooleans([
  [
    KozmosReact.ToggleButton,
    {
      flags: [...button.flags, "asChild", "defaultPressed", "mixed", "pressed"],
      unions: button.unions,
      texts: button.texts,
    },
  ],
]);

describeParts([
  [
    KozmosReact.AdaptiveMapShell,
    {
      dom: true,
      own: ["onCollisionInsetsChange", "onLayoutChange", "onPanelDetentChange"],
    },
  ],
]);
describeBooleans([
  [
    KozmosReact.AdaptiveMapShell,
    {
      ...html,
      flags: [
        ...html.flags,
        "bottomControlsPadCamera",
        "controlsPadCamera",
        "followsKeyboard",
      ],
    },
  ],
]);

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
