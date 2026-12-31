/**
 * A rating as a product stores it: the score, the scale it is out of, and
 * how many ratings it averages. `null` is a field left empty.
 */
export interface RatingEditorValue {
  rating: number | null;
  max: number | null;
  count: number | null;
}
export type RatingEditorField = keyof RatingEditorValue;

/** What is wrong with each field, in the editor's words; empty when valid. */
export type RatingEditorErrors = Partial<Record<RatingEditorField, string>>;

export interface RatingEditorMessages {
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

const MESSAGES: RatingEditorMessages = {
  ratingAboveMax: (max) => `Rating can't be more than the max rating, ${max}.`,
  maxBelowRating: (rating) =>
    `Max rating can't be less than the rating, ${rating}.`,
  rating: "Rating must be 0 or more, with one decimal at most.",
  max: "Max rating must be 1 or more.",
  count: "Number of ratings must be a whole number, 0 or more.",
};

/**
 * Checks a rating (decision 180): the rating 0 or more, one decimal at
 * most, and no more than the max; the max 1 or more; the count a whole
 * number of 0 or more. A rating above its max is an error on both fields.
 * Returns each field's message; a product disables Save while any is set.
 */
export function validateRating(
  { rating, max, count }: RatingEditorValue,
  messages: Partial<RatingEditorMessages> = {},
  format: (value: number) => string = String,
): RatingEditorErrors {
  const say = { ...MESSAGES, ...messages };
  const errors: RatingEditorErrors = {};
  if (
    rating !== null &&
    (rating < 0 || Math.abs(Math.round(rating * 10) - rating * 10) > 1e-9)
  )
    errors.rating = say.rating;
  if (max !== null && max < 1) errors.max = say.max;
  if (
    rating !== null &&
    max !== null &&
    !errors.rating &&
    !errors.max &&
    rating > max
  ) {
    errors.rating = say.ratingAboveMax(format(max));
    errors.max = say.maxBelowRating(format(rating));
  }
  if (count !== null && (count < 0 || !Number.isInteger(count)))
    errors.count = say.count;
  return errors;
}

/**
 * The preview's stars: always five, filled to the rating's share of its
 * max, to the nearest half (decision 181), a half rounding up: 4.3 of 5 is
 * 4.5, 86 of 100 is 4.5, 3.2 of 5 is 3, 3.3 of 6 is 3.
 *
 * The rating has one decimal at most, so its tenths are a whole number, and
 * a whole number over the max is a half exactly when it should be: rating
 * / max * 10 rounded 3.3 of 6 (2.75 stars, 5.4999… halves) down to 2.5.
 * Checked over every one-decimal rating for every max from 1 to 100.
 */
export function ratingStars(rating: number, max: number) {
  return Math.round(Math.round(rating * 10) / max) / 2;
}

/** The editor's fields, in the order it draws them. */
export const RATING_FIELDS: RatingEditorField[] = ["rating", "max", "count"];

const LABELS: Record<RatingEditorField, string> = {
  rating: "Rating",
  max: "Max rating",
  count: "Number of ratings",
};

/** A number field of the editor's: its label, and the numbers it steps by. */
export const ratingField = (
  field: RatingEditorField,
  labels: Partial<Record<RatingEditorField, string>> | undefined,
) => ({
  label: labels?.[field] ?? LABELS[field],
  min: field === "max" ? 1 : 0,
  step: field === "rating" ? 0.1 : 1,
});

/**
 * What the editor says of a rating: each field's error, and the preview, its
 * stars and its words, or null while a number it needs is missing, wrong or
 * mixed. The numbers are written in `locale`, one decimal at most.
 */
export function readRating(
  value: RatingEditorValue,
  {
    locale,
    messages,
    mixed,
    summary,
  }: {
    locale?: string;
    messages?: Partial<RatingEditorMessages>;
    mixed: Partial<Record<RatingEditorField, boolean>>;
    summary?: (rating: string, max: string, count: number | null) => string;
  },
) {
  const format = (number: number) =>
    new Intl.NumberFormat(locale, { maximumFractionDigits: 1 }).format(number);
  const errors = validateRating(value, messages, format);
  const { rating, max, count } = value;
  if (
    RATING_FIELDS.some((field) => mixed[field] || errors[field]) ||
    rating === null ||
    max === null
  )
    return { errors, preview: null };
  const of = `${format(rating)} of ${format(max)}`;
  return {
    errors,
    preview: {
      stars: ratingStars(rating, max),
      words: summary
        ? summary(format(rating), format(max), count)
        : count === null
          ? of
          : `${of} · ${format(count)} ${count === 1 ? "rating" : "ratings"}`,
    },
  };
}
