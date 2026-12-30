/**
 * Compile-time only: ImageField's frame and words are the shared recipe's
 * (`#kozmos-dashboard-recipes`), `hint` aside, which has no word of its own:
 * unset, it is made from the types, the size limit and the ratio. vue-tsc
 * fails here when they differ; nothing here is exported or bundled.
 */
import type {
  IMAGE_FIELD_LABELS,
  ImageFieldFrame,
} from "#kozmos-dashboard-recipes";
import type { KozmosImageFieldCrop, KozmosImageFieldLabels } from "./types";

type Equal<A, B> =
  (<T>() => T extends A ? 1 : 2) extends <T>() => T extends B ? 1 : 2
    ? true
    : false;
type Expect<T extends true> = T;

export type ImageFieldTypesMatchTheRecipe = [
  Expect<Equal<KozmosImageFieldCrop, ImageFieldFrame>>,
  Expect<
    Equal<
      keyof Omit<KozmosImageFieldLabels, "hint">,
      keyof typeof IMAGE_FIELD_LABELS
    >
  >,
];
