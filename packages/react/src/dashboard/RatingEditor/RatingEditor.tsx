import React from "react";
import { clsx } from "clsx";
import { NumberInput } from "../../components/NumberInput/NumberInput";
import { Rating } from "../../components/Rating/Rating";
import { Text } from "../../components/Text/Text";
import {
  RATING_FIELDS,
  ratingField,
  readRating,
  type RatingEditorField,
  type RatingEditorMessages,
  type RatingEditorValue,
} from "../recipes/rating-editor";

export { ratingStars, validateRating } from "../recipes/rating-editor";
export type {
  RatingEditorErrors,
  RatingEditorField,
  RatingEditorMessages,
  RatingEditorValue,
} from "../recipes/rating-editor";

export interface RatingEditorProps extends Omit<
  React.HTMLAttributes<HTMLDivElement>,
  "defaultValue" | "onChange"
> {
  /** The rating, for a product that holds it. */
  value?: RatingEditorValue;
  /** The rating an editor that holds its own starts with: empty, out of 5. */
  defaultValue?: RatingEditorValue;
  /** Called with the whole rating after each edit. */
  onValueChange?: (value: RatingEditorValue) => void;
  /** The fields' labels. Defaults "Rating", "Max rating", "Number of ratings". */
  labels?: Partial<Record<RatingEditorField, string>>;
  /** The errors' words (validateRating's). */
  messages?: Partial<RatingEditorMessages>;
  /** Formats the numbers in the messages and the preview. */
  locale?: string;
  /**
   * The preview's words, under the stars. Default `4.3 of 5 · 120 ratings`,
   * without the count when it is empty.
   */
  summary?: (rating: string, max: string, count: number | null) => string;
  /**
   * Fields whose values differ across a multi-selection (GAP-153): each
   * shows `mixedLabel` and no number, and the preview waits for them.
   */
  mixed?: Partial<Record<RatingEditorField, boolean>>;
  /** Default "Multiple values". */
  mixedLabel?: string;
  /** Per field, going back to the several values: give it for one that was. */
  onResetMixed?: Partial<Record<RatingEditorField, () => void>>;
  disabled?: boolean;
}

/**
 * The Rating property's editor (CLOUD-UI-004, decision 180): three number
 * fields, the rating (one decimal), its max (1 or more: 5 usually, 100 at
 * times) and the number of ratings (a whole number, 0 or more), checked
 * against each other: a rating above its max is an error on both. Each
 * error is the field's own, invalid and described by its message. Under
 * them, a read-only preview: five stars filled to the rating's share of its
 * max, to the nearest half (decision 181), and the real numbers in words,
 * "4.3 of 5 · 120 ratings". A Dashboard module (decision 183).
 */
const RatingEditor = React.forwardRef<HTMLDivElement, RatingEditorProps>(
  (
    {
      className,
      value: valueProp,
      defaultValue = { rating: null, max: 5, count: null },
      onValueChange,
      labels,
      messages,
      locale,
      summary,
      mixed = {},
      mixedLabel = "Multiple values",
      onResetMixed = {},
      disabled,
      ...props
    },
    ref,
  ) => {
    const [held, setHeld] = React.useState(defaultValue);
    const value = valueProp ?? held;
    const { errors, preview } = readRating(value, {
      locale,
      messages,
      mixed,
      summary,
    });

    return (
      <div
        ref={ref}
        className={clsx("kozmos-rating-editor", className)}
        {...props}
      >
        {RATING_FIELDS.map((field) => (
          <NumberInput
            key={field}
            {...ratingField(field, labels)}
            value={value[field] ?? ""}
            error={errors[field]}
            disabled={disabled}
            mixed={mixed[field] ?? false}
            mixedLabel={mixedLabel}
            onResetMixed={onResetMixed[field]}
            onValueChange={(next) => {
              const edited = { ...value, [field]: next };
              if (valueProp === undefined) setHeld(edited);
              onValueChange?.(edited);
            }}
          />
        ))}
        {preview ? (
          <div className="kozmos-rating-editor-preview">
            {/* The words say the exact value; the stars are their picture. */}
            <Rating readOnly aria-hidden="true" value={preview.stars} />
            <Text as="span" size="sm" color="muted">
              {preview.words}
            </Text>
          </div>
        ) : null}
      </div>
    );
  },
);
RatingEditor.displayName = "RatingEditor";

export { RatingEditor };
