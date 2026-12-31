/**
 * Compile-time only: LocationPin's public types equal the shared recipe's
 * (`#kozmos-recipes`). vue-tsc fails here when they differ; nothing here is
 * exported or bundled.
 */
import type {
  LocationPinLabelPlacement,
  LocationPinStatus,
} from "#kozmos-recipes";
import type {
  KozmosLocationPinLabelPlacement,
  KozmosLocationPinStatus,
} from "./types";

type Equal<A, B> =
  (<T>() => T extends A ? 1 : 2) extends <T>() => T extends B ? 1 : 2
    ? true
    : false;
type Expect<T extends true> = T;

export type LocationPinTypesMatchTheRecipe = [
  Expect<Equal<KozmosLocationPinLabelPlacement, LocationPinLabelPlacement>>,
  Expect<Equal<KozmosLocationPinStatus, LocationPinStatus>>,
];
