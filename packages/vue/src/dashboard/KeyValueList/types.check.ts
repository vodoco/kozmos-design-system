/**
 * Compile-time only: KeyValueList's public types equal the shared recipe's
 * (`#kozmos-dashboard-recipes`). vue-tsc fails here when they differ;
 * nothing here is exported or bundled.
 */
import type { KeyValueRow, KeyValueType } from "#kozmos-dashboard-recipes";
import type { KozmosKeyValueRow, KozmosKeyValueType } from "./types";

type Equal<A, B> =
  (<T>() => T extends A ? 1 : 2) extends <T>() => T extends B ? 1 : 2
    ? true
    : false;
type Expect<T extends true> = T;

export type KeyValueListTypesMatchTheRecipe = [
  Expect<Equal<KozmosKeyValueType, KeyValueType>>,
  Expect<Equal<KozmosKeyValueRow, KeyValueRow>>,
];
