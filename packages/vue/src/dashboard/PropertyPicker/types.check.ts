/**
 * Compile-time only: PropertyPicker's property is what the shared recipe
 * (`#kozmos-dashboard-recipes`) reads. vue-tsc fails here when they differ;
 * nothing here is exported or bundled.
 */
import type { PropertyPickerEntry } from "#kozmos-dashboard-recipes";
import type { KozmosPropertyPickerProperty } from "./types";

type Equal<A, B> =
  (<T>() => T extends A ? 1 : 2) extends <T>() => T extends B ? 1 : 2
    ? true
    : false;
type Expect<T extends true> = T;

export type PropertyPickerTypesMatchTheRecipe = [
  Expect<Equal<KozmosPropertyPickerProperty, PropertyPickerEntry>>,
];
