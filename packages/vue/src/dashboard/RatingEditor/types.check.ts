/**
 * Compile-time only: RatingEditor's public types equal the shared recipe's
 * (`#kozmos-dashboard-recipes`). vue-tsc fails here when they differ;
 * nothing here is exported or bundled.
 */
import type {
  RatingEditorErrors,
  RatingEditorField,
  RatingEditorMessages,
  RatingEditorValue,
} from "#kozmos-dashboard-recipes";
import type {
  KozmosRatingEditorErrors,
  KozmosRatingEditorField,
  KozmosRatingEditorMessages,
  KozmosRatingEditorValue,
} from "./types";

type Equal<A, B> =
  (<T>() => T extends A ? 1 : 2) extends <T>() => T extends B ? 1 : 2
    ? true
    : false;
type Expect<T extends true> = T;

export type RatingEditorTypesMatchTheRecipe = [
  Expect<Equal<KozmosRatingEditorValue, RatingEditorValue>>,
  Expect<Equal<KozmosRatingEditorField, RatingEditorField>>,
  Expect<Equal<KozmosRatingEditorErrors, RatingEditorErrors>>,
  Expect<Equal<KozmosRatingEditorMessages, RatingEditorMessages>>,
];
