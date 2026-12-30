import React from "react";
import { Star01 as Star, ThumbsDown, ThumbsUp } from "@kozmos-ds/icons";
import { cn } from "../../utils";
import { useKozmosAnalytics } from "../../utils/analytics";
// The recipe is shared with Vue's KozmosRating (recipes/rating.ts).
import {
  defaultRatingItemLabel,
  defaultRatingValueLabel,
  RATING_CLASS,
  RATING_ITEM_CLASS,
  RATING_STARS_CLASS,
  RATING_HALF_CLASSES,
  RATING_HALF_SMALL_CLASSES,
  RATING_THUMB_ICON_CLASS,
  RATING_THUMB_ICON_SMALL_CLASS,
  ratingItemSize,
  ratingOptions,
  ratingStarClass,
  ratingThumbClass,
  roundRatingToHalf,
} from "../../recipes/rating";

/**
 * What a rating is measured on.
 *
 * `stars` is an ordinal scale: choosing four means "at least four", so four
 * fill. `thumbs` is a choice between two, and exactly the one chosen fills —
 * a thumbs-up is not "two thumbs". The value is still a number so a product
 * stores one shape either way: **0 is unanswered, 1 is down, 2 is up**, which
 * is the same "1 is the lowest" rule the stars follow.
 */
export type RatingVariant = "stars" | "thumbs";

/** How large a rating's marks are (GAP-507). */
export type RatingSize = "default" | "sm";

export interface RatingProps extends Omit<
  React.HTMLAttributes<HTMLDivElement>,
  "onChange"
> {
  variant?: RatingVariant;
  /**
   * How large the marks are (GAP-507). `sm` is for a rating in a line of
   * small controls, thumbs under a reply beside a small Button: a star or a
   * thumb's icon is 16, not 24 or 20, and a thumb's disc 28, not 40. An
   * option is as large as a small IconButton, 44 on touch and 28 in compact
   * density.
   */
  size?: RatingSize;
  /**
   * Draw thumbs up before thumbs down (GAP-507). The values keep their
   * meaning, 1 down and 2 up, and the arrow keys, Home and End follow the
   * order drawn. Stars take no notice of it.
   */
  thumbsUpFirst?: boolean;
  /** Ignored when `variant` is `thumbs`, which is always a choice of two. */
  max?: number;
  /**
   * `0` is unanswered. Choosing what is already chosen returns to it. A
   * read-only star rating draws a score that is not whole to the nearest
   * half: `Math.round(value * 2) / 2`, so 4.3 is 4.5 and 4.2 is 4.
   */
  value?: number;
  onChange?: (value: number) => void;
  readOnly?: boolean;
  /**
   * The group's accessible name. It was the fixed English "Rating", which is
   * a control an Arabic or Japanese visitor cannot hear in their language.
   */
  label?: string;
  /**
   * Each option's accessible name. The default said "Rate 3 out of 5 stars",
   * fixed in English and wrong the moment the scale is thumbs.
   */
  itemLabel?: (value: number, max: number, variant: RatingVariant) => string;
  /**
   * How a chosen rating reads when `readOnly`. On the stars it is given the
   * value rounded to the nearest half, as it is drawn: 4.3 reads as 4.5.
   */
  valueLabel?: (value: number, max: number, variant: RatingVariant) => string;
}

const defaultItemLabel: NonNullable<RatingProps["itemLabel"]> =
  defaultRatingItemLabel;
const defaultValueLabel: NonNullable<RatingProps["valueLabel"]> =
  defaultRatingValueLabel;

const Rating = React.forwardRef<HTMLDivElement, RatingProps>(
  (
    {
      className,
      variant = "stars",
      size = "default",
      thumbsUpFirst = false,
      max: callerMax = 5,
      value = 0,
      onChange,
      readOnly = false,
      label = "Rating",
      itemLabel = defaultItemLabel,
      valueLabel = defaultValueLabel,
      ...props
    },
    ref,
  ) => {
    const thumbs = variant === "thumbs";
    const max = thumbs ? 2 : callerMax;
    const small = size === "sm";
    const options = ratingOptions(max, thumbs && thumbsUpFirst);
    const [hoverValue, setHoverValue] = React.useState<number | null>(null);
    const { trackEvent } = useKozmosAnalytics();
    const group = React.useRef<HTMLDivElement | null>(null);
    const setGroup = React.useCallback(
      (node: HTMLDivElement | null) => {
        group.current = node;
        if (typeof ref === "function") ref(node);
        else if (ref) ref.current = node;
      },
      [ref],
    );

    // A read-only rating is not a control. It used to be a radiogroup of
    // DISABLED radios, which drops out of the tab order entirely: a screen
    // reader user could not reach a rating they were only meant to read.
    if (readOnly) {
      // A score read from somewhere else, an average of reviews, is rarely
      // whole: the stars show it to the nearest half (decision 181), and the
      // label says what is drawn. Thumbs are a choice, never an average.
      const shown = thumbs ? value : roundRatingToHalf(value);
      const filled = (item: number) =>
        thumbs ? item === shown : item <= shown;
      return (
        <div
          ref={setGroup}
          role="img"
          aria-label={valueLabel(shown, max, variant)}
          className={cn(RATING_CLASS, className)}
          {...props}
        >
          {options.map((item) => (
            <Face
              key={item}
              filled={filled(item)}
              half={!thumbs && item - 0.5 === shown}
              item={item}
              small={small}
              thumbs={thumbs}
            />
          ))}
        </div>
      );
    }

    const select = (next: number) => {
      // Choosing what is already chosen clears it: a visitor who taps the
      // wrong thumb can undo it without dismissing the whole dialog.
      const resolved = next === value ? 0 : next;
      trackEvent("Rating", "rating_changed", { value: resolved, max, variant });
      onChange?.(resolved);
    };

    // By place, not by value: the keys follow the order that is seen.
    const move = (from: number, step: number) => {
      const place = Math.min(max - 1, Math.max(0, from + step));
      const next = options[place];
      const button =
        group.current?.querySelectorAll<HTMLButtonElement>('[role="radio"]')[
          place
        ];
      button?.focus();
      // A radiogroup selects as it moves; that is the pattern, and without it
      // a keyboard visitor can reach an option but not take it.
      if (next !== value) {
        trackEvent("Rating", "rating_changed", { value: next, max, variant });
        onChange?.(next);
      }
    };

    const onKeyDown = (event: React.KeyboardEvent, place: number) => {
      // Left and right are the writing direction's, not the screen's: in
      // Arabic the first option is on the right, so ArrowLeft must go forward.
      const rtl =
        group.current && getComputedStyle(group.current).direction === "rtl";
      const forward = rtl ? "ArrowLeft" : "ArrowRight";
      const back = rtl ? "ArrowRight" : "ArrowLeft";
      switch (event.key) {
        case forward:
        case "ArrowDown":
          event.preventDefault();
          move(place, 1);
          break;
        case back:
        case "ArrowUp":
          event.preventDefault();
          move(place, -1);
          break;
        case "Home":
          event.preventDefault();
          move(0, 0);
          break;
        case "End":
          event.preventDefault();
          move(max - 1, 0);
          break;
        default:
          break;
      }
    };

    // One tab stop for the group, not one per option: tabbing through five
    // stars to get past a rating is the radiogroup pattern done wrong.
    const tabStop = value > 0 ? value : options[0];
    // Hover previews the scale, so it may light the stars — but it must not
    // touch aria-checked. It did, so a pointer passing over the fifth star
    // made a screen reader announce five when the answer was three.
    const shown = !thumbs && hoverValue !== null ? hoverValue : value;

    return (
      <div
        ref={setGroup}
        role="radiogroup"
        aria-label={label}
        className={cn(thumbs ? RATING_CLASS : RATING_STARS_CLASS, className)}
        {...props}
      >
        {options.map((item, place) => {
          const filled = thumbs ? item === shown : item <= shown;
          return (
            <button
              key={item}
              type="button"
              role="radio"
              aria-checked={item === value}
              aria-label={itemLabel(item, max, variant)}
              tabIndex={item === tabStop ? 0 : -1}
              data-size={ratingItemSize(small)}
              className={RATING_ITEM_CLASS}
              onClick={() => select(item)}
              onKeyDown={(event) => onKeyDown(event, place)}
              onMouseEnter={() => !thumbs && setHoverValue(item)}
              onMouseLeave={() => !thumbs && setHoverValue(null)}
            >
              <Face filled={filled} item={item} small={small} thumbs={thumbs} />
            </button>
          );
        })}
      </div>
    );
  },
);
Rating.displayName = "Rating";

/** The mark itself, so the read-only and interactive forms cannot drift. */
function Face({
  filled,
  half = false,
  item,
  small,
  thumbs,
}: {
  filled: boolean;
  /** A read-only star filled to its middle: only its start half is drawn. */
  half?: boolean;
  item: number;
  small: boolean;
  thumbs: boolean;
}) {
  if (!thumbs && half) {
    const classes = small ? RATING_HALF_SMALL_CLASSES : RATING_HALF_CLASSES;
    // The empty star, and the filled one over it clipped to its inline start
    // half: the left in a left-to-right page, the right in a right-to-left
    // one, since `start-0` is a logical side and the clipped box's own
    // content starts there too.
    return (
      <span aria-hidden="true" className={classes.box}>
        <Star className={classes.empty} />
        <span className={classes.clip} data-rating-half="">
          <Star className={classes.filled} />
        </span>
      </span>
    );
  }
  if (!thumbs) {
    return (
      <Star aria-hidden="true" className={ratingStarClass(filled, small)} />
    );
  }
  const Icon = item === 1 ? ThumbsDown : ThumbsUp;
  return (
    <span
      aria-hidden="true"
      // The chosen thumb is the theme's tint, theme/0, ringed and marked in
      // theme 600, as SwiftUI, Compose and Figma draw it. It was a theme 600
      // fill with foreground/1000 on it (decision 59).
      className={ratingThumbClass(filled, small)}
    >
      <Icon
        className={
          small ? RATING_THUMB_ICON_SMALL_CLASS : RATING_THUMB_ICON_CLASS
        }
      />
    </span>
  );
}

export { Rating };
