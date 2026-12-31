/**
 * A rating as a product stores it: the score, the scale it is out of, and
 * how many ratings it averages. `null` is a field left empty.
 */
export interface KozmosRatingEditorValue {
  rating: number | null;
  max: number | null;
  count: number | null;
}
export type KozmosRatingEditorField = keyof KozmosRatingEditorValue;

/** What is wrong with each field, in the editor's words; empty when valid. */
export type KozmosRatingEditorErrors = Partial<
  Record<KozmosRatingEditorField, string>
>;

/** The errors' words. */
export interface KozmosRatingEditorMessages {
  /** The rating is above the max. */
  ratingAboveMax: (max: string) => string;
  /** The max is below the rating. */
  maxBelowRating: (rating: string) => string;
  /** The rating is negative or has more than one decimal. */
  rating: string;
  /** The max is below 1. */
  max: string;
  /** The count is not a whole number of 0 or more. */
  count: string;
}
