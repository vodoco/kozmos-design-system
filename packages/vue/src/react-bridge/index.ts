/**
 * `@kozmos-ds/vue/react-bridge`: the Kozmos parts that have no Vue port yet,
 * each mounting its React component. A wrapper in no other wrapper's slot
 * is a React root; one in another's slot is drawn in that one's React tree,
 * so a wayfinding card and the rows in its slot are one React tree, and the
 * Vue providers around it (KozmosThemeProvider, KozmosDensityScope,
 * KozmosAnalyticsProvider) reach every part it draws (GAP-230, decision
 * 172; react-adapter.ts). It needs `react`, `react-dom` and
 * `@kozmos-ds/react`, which the main entry never imports. A part leaves
 * this file when its Vue port lands in the main entry (`KozmosButton` and
 * `KozmosThemeProvider` were the first, Vue 3 Phase 0;
 * `KozmosAnalyticsProvider` left in 0.17.0), so one name is never two
 * components.
 */
import {
  createVueWrapper,
  describeBooleans,
  describeParts,
} from "./react-adapter";
import { PART_BOOLEANS, PART_TAKES } from "./part-takes";
import {
  WayfindingCard,
  WayfindingInputRow,
  DirectionStep,
  RouteSummary,
  RoutingInputGroup,
  POIDetailPanel,
  RouteOptionCard,
  RoutePreviewPanel,
} from "@kozmos-ds/react";

// Which `on…` props each React part takes, read from React's types
// (part-takes.ts): a listener whose prop the part takes is the part's, and
// any other a native listener on the wrapper's box (react-adapter.ts). And
// which of its props are booleans: a bare attribute of one is true.
describeParts(PART_TAKES);
describeBooleans(PART_BOOLEANS);

// What a consumer needs to wrap a React part of its own. The rest of
// react-adapter.ts is the bridge's.
export { createVueWrapper } from "./react-adapter";
export type {
  ModelBinding,
  ModelBindings,
  WrapperOptions,
} from "./react-adapter";

// ----------------------------------------------------------------------
// v-model, wrapper by wrapper (react-adapter.ts, VModel.spec.ts): React's
// prop for the value, the callback that reports a change, the value's own
// where the part has one (onValueChange), the DOM's onChange only where it
// has none, and what the part shows when the model is null (`empty`). Every
// controlled pair a part has is a model (VModel.spec.ts holds each part's
// pairs, read from its types, to this list): its `value` is `v-model`, any
// other `v-model:<prop>`, as the Vue ports name theirs (decision 160), and
// `open` and `checked` are every wrapper's (RADIX_MODELS).
// ----------------------------------------------------------------------

// ----------------------------------------------------------------------
// Universal Kozmos Vue 3 Component Exports (The Armada)
// ----------------------------------------------------------------------
export const KozmosWayfindingCard = createVueWrapper(WayfindingCard);
export const KozmosWayfindingInputRow = createVueWrapper(WayfindingInputRow, {
  originValue: { prop: "originValue", callback: "onOriginChange", empty: "" },
  destinationValue: {
    prop: "destinationValue",
    callback: "onDestinationChange",
    empty: "",
  },
});
export const KozmosDirectionStep = createVueWrapper(DirectionStep);
export const KozmosRouteSummary = createVueWrapper(RouteSummary);
export const KozmosRoutingInputGroup = createVueWrapper(RoutingInputGroup);

// ----------------------------------------------------------------------
// Components added after the original adapter list was written.
// ----------------------------------------------------------------------
export const KozmosPOIDetailPanel = createVueWrapper(POIDetailPanel);
export const KozmosRouteOptionCard = createVueWrapper(RouteOptionCard);
export const KozmosRoutePreviewPanel = createVueWrapper(RoutePreviewPanel);
