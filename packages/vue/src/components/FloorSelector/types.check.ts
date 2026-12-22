/**
 * Compile-time only: FloorSelector's public types equal the shared recipe's
 * (`#kozmos-recipes`). vue-tsc fails here when they differ; nothing here is
 * exported or bundled.
 */
import type {
  FloorOptionValue,
  FloorSelectorVariantName,
} from "#kozmos-recipes";
import type {
  KozmosFloorSelectorOption,
  KozmosFloorSelectorVariant,
} from "./types";

type Equal<A, B> =
  (<T>() => T extends A ? 1 : 2) extends <T>() => T extends B ? 1 : 2
    ? true
    : false;
type Expect<T extends true> = T;

export type FloorSelectorTypesMatchTheRecipe = [
  Expect<Equal<KozmosFloorSelectorOption, FloorOptionValue>>,
  Expect<Equal<KozmosFloorSelectorVariant, FloorSelectorVariantName>>,
];
