/**
 * `@kozmos-ds/vue/react-bridge`: `createVueWrapper`, which mounts a React
 * part in a Vue app. Every Kozmos part Vue has is native, in the main entry
 * (the Vue SDK's routes and guidance were the last here), so this entry
 * exports none, and one name is never two components: test/coverage.spec.ts
 * fails when a part comes back. What it is for is a React part of an app's
 * own. A wrapper in no other wrapper's slot is a React root; one in
 * another's slot is drawn in that one's React tree, and the Vue providers
 * around it (KozmosThemeProvider, KozmosDensityScope,
 * KozmosAnalyticsProvider) reach every part it draws (GAP-230, decision 172;
 * react-adapter.ts). It needs `react`, `react-dom` and `@kozmos-ds/react`,
 * which the main entry never imports.
 *
 * A React part of Kozmos's that has no Vue port yet is wrapped here until it
 * has one: exported as `Kozmos<Name>`, a model named for each controlled
 * pair it has (VModel.spec.ts), and `bridge:takes` run, which reads its
 * props from React's types.
 */
import { describeBooleans, describeParts } from "./react-adapter";
import { PART_BOOLEANS, PART_TAKES } from "./part-takes";

// Which `on…` props each React part wrapped here takes, read from React's
// types (part-takes.ts; none while none is): a listener whose prop the part
// takes is the part's, and any other a native listener on the wrapper's box
// (react-adapter.ts). And which of its props are booleans: a bare attribute
// of one is true.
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
