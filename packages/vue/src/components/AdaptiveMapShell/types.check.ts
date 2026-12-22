/**
 * Compile-time only: the map shell's public types equal the shared recipe's
 * (`#kozmos-recipes`). vue-tsc fails here when they differ; nothing here is
 * exported or bundled.
 */
import type {
  PANEL_DETENT_RULES,
  PanelDetentMeasures,
  PanelDragKind,
} from "#kozmos-recipes";
import type {
  KozmosPanelDetentMeasures,
  KozmosPanelDetentRules,
  KozmosPanelDragKind,
} from "./types";

type Equal<A, B> =
  (<T>() => T extends A ? 1 : 2) extends <T>() => T extends B ? 1 : 2
    ? true
    : false;
type Expect<T extends true> = T;
/** An interface as the plain object type it stands for. */
type Plain<T> = { [K in keyof T]: T[K] };

export type AdaptiveMapShellTypesMatchTheRecipe = [
  Expect<Equal<Plain<KozmosPanelDetentMeasures>, Plain<PanelDetentMeasures>>>,
  Expect<Equal<KozmosPanelDragKind, PanelDragKind>>,
  Expect<Equal<Plain<KozmosPanelDetentRules>, typeof PANEL_DETENT_RULES>>,
];
