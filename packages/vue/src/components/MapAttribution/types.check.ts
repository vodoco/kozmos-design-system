/**
 * Compile-time only: MapAttribution's public types equal the shared
 * recipe's (`#kozmos-recipes`). vue-tsc fails here when they differ; nothing
 * here is exported or bundled.
 */
import type {
  MapAttributionAppearance,
  MapAttributionCreditShape,
} from "#kozmos-recipes";
import type {
  KozmosMapAttributionAppearance,
  KozmosMapAttributionCredit,
} from "./types";

type Equal<A, B> =
  (<T>() => T extends A ? 1 : 2) extends <T>() => T extends B ? 1 : 2
    ? true
    : false;
type Expect<T extends true> = T;

export type MapAttributionTypesMatchTheRecipe = [
  Expect<Equal<KozmosMapAttributionCredit, MapAttributionCreditShape>>,
  Expect<Equal<KozmosMapAttributionAppearance, MapAttributionAppearance>>,
];
