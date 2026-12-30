import {
  defineComponent,
  h,
  normalizeClass,
  ref,
  type PropType,
  type SlotsType,
  type VNode,
} from "vue";
import { Star01 as Star, ThumbsDown, ThumbsUp } from "@kozmos-ds/icons/vue";
import {
  cn,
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
} from "#kozmos-recipes";
import { useKozmosAnalytics } from "../AnalyticsProvider/AnalyticsProvider";
import type {
  KozmosRatingLabel,
  KozmosRatingSize,
  KozmosRatingVariant,
} from "./types";

// React's defaults, typed as Vue's own: a declaration naming the recipe's
// would name a module the package does not ship.
const itemLabelDefault: KozmosRatingLabel = defaultRatingItemLabel;
const valueLabelDefault: KozmosRatingLabel = defaultRatingValueLabel;

/** The mark itself, so the read-only and interactive forms cannot drift. */
function face(
  filled: boolean,
  item: number,
  thumbs: boolean,
  small: boolean,
  half = false,
) {
  const halfClasses = small ? RATING_HALF_SMALL_CLASSES : RATING_HALF_CLASSES;
  if (!thumbs && half)
    // The empty star, and the filled one over it clipped to its inline
    // start half: the left in a left-to-right page, the right in a
    // right-to-left one.
    return h("span", { "aria-hidden": "true", class: halfClasses.box }, [
      h(Star, { class: halfClasses.empty }),
      h("span", { class: halfClasses.clip, "data-rating-half": "" }, [
        h(Star, { class: halfClasses.filled }),
      ]),
    ]);
  if (!thumbs)
    return h(Star, {
      "aria-hidden": "true",
      class: ratingStarClass(filled, small),
    });
  return h(
    "span",
    { "aria-hidden": "true", class: ratingThumbClass(filled, small) },
    [
      h(item === 1 ? ThumbsDown : ThumbsUp, {
        class: small ? RATING_THUMB_ICON_SMALL_CLASS : RATING_THUMB_ICON_CLASS,
      }),
    ],
  );
}

/**
 * Vue's counterpart of React's Rating: the scale React's draws, from the same
 * recipe (`recipes/rating.ts`). `v-model` is React's `value` and `onChange`:
 * 0 is unanswered, and choosing what is already chosen returns to it. On
 * `stars` it is a mark out of `max`; on `thumbs`, a choice of two, 1 down
 * and 2 up, where exactly the one chosen fills.
 *
 * It is a radiogroup named by `label`, one tab stop, its options named by
 * `item-label`; the arrows move and choose as a radiogroup does, in the
 * writing direction, and Home and End reach its ends. A pointer over the
 * stars lights them without touching `aria-checked`. Each choice is
 * reported as `rating_changed`, with React's properties, before
 * `update:modelValue` is emitted.
 *
 * `read-only` is not a control: one image, named by `value-label`, its stars
 * drawn to the nearest half (decision 181).
 */
export const KozmosRating = defineComponent({
  name: "KozmosRating",
  inheritAttrs: false,
  props: {
    variant: {
      type: String as PropType<KozmosRatingVariant>,
      default: "stars",
    },
    /**
     * How large the marks are (GAP-507). `sm` is for a rating in a line of
     * small controls: a star or a thumb's icon is 16 and a thumb's disc 28,
     * and an option is as large as a small icon button, 44 on touch and 28
     * in compact density.
     */
    size: {
      type: String as PropType<KozmosRatingSize>,
      default: "default",
    },
    /**
     * Draw thumbs up before thumbs down (GAP-507). The values keep their
     * meaning, 1 down and 2 up, and the arrow keys, Home and End follow the
     * order drawn. Stars take no notice of it.
     */
    thumbsUpFirst: { type: Boolean, default: false },
    /** Ignored when `variant` is `thumbs`, which is always a choice of two. */
    max: { type: Number, default: 5 },
    /** React's `value`: 0 is unanswered. */
    modelValue: { type: Number, default: 0 },
    readOnly: { type: Boolean, default: false },
    /** The group's accessible name. */
    label: { type: String, default: "Rating" },
    /** Each option's accessible name. */
    itemLabel: {
      type: Function as PropType<KozmosRatingLabel>,
      default: itemLabelDefault,
    },
    /** How a chosen rating reads when `read-only`. */
    valueLabel: {
      type: Function as PropType<KozmosRatingLabel>,
      default: valueLabelDefault,
    },
  },
  emits: {
    /** React's `onChange`: the value chosen, 0 when it was cleared. */
    "update:modelValue": (_value: number) => true,
  },
  slots: Object as SlotsType<{
    /** Taken and not drawn: React's Rating draws its own options there. */
    default?: () => VNode[];
  }>,
  setup(props, { attrs, emit }) {
    const { trackEvent } = useKozmosAnalytics();
    const hoverValue = ref<number | null>(null);
    const group = ref<HTMLDivElement | null>(null);

    return () => {
      const { class: className, ...rest } = attrs;
      const variant = props.variant;
      const thumbs = variant === "thumbs";
      const max = thumbs ? 2 : props.max;
      const small = props.size === "sm";
      const options = ratingOptions(max, thumbs && props.thumbsUpFirst);
      const value = props.modelValue;

      // A read-only rating is not a control.
      if (props.readOnly) {
        const shown = thumbs ? value : roundRatingToHalf(value);
        const filled = (item: number) =>
          thumbs ? item === shown : item <= shown;
        return h(
          "div",
          {
            ref: group,
            role: "img",
            "aria-label": props.valueLabel(shown, max, variant),
            class: cn(RATING_CLASS, normalizeClass(className)),
            ...rest,
          },
          options.map((item) =>
            face(
              filled(item),
              item,
              thumbs,
              small,
              !thumbs && item - 0.5 === shown,
            ),
          ),
        );
      }

      const choose = (next: number) => {
        trackEvent("Rating", "rating_changed", { value: next, max, variant });
        emit("update:modelValue", next);
      };
      // Choosing what is already chosen clears it.
      const select = (next: number) => choose(next === value ? 0 : next);
      // By place, not by value: the keys follow the order that is seen.
      const move = (from: number, step: number) => {
        const place = Math.min(max - 1, Math.max(0, from + step));
        const next = options[place];
        const drawn =
          group.value?.querySelectorAll<HTMLButtonElement>('[role="radio"]');
        drawn?.[place]?.focus();
        // A radiogroup selects as it moves.
        if (next !== value) choose(next);
      };
      const onKeydown = (event: KeyboardEvent, place: number) => {
        // Left and right are the writing direction's, not the screen's.
        const rtl =
          group.value && getComputedStyle(group.value).direction === "rtl";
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

      // One tab stop for the group, not one per option.
      const tabStop = value > 0 ? value : options[0];
      // Hover previews the scale; it never touches aria-checked.
      const shown =
        !thumbs && hoverValue.value !== null ? hoverValue.value : value;
      return h(
        "div",
        {
          ref: group,
          role: "radiogroup",
          "aria-label": props.label,
          class: cn(
            thumbs ? RATING_CLASS : RATING_STARS_CLASS,
            normalizeClass(className),
          ),
          ...rest,
        },
        options.map((item, place) => {
          const filled = thumbs ? item === shown : item <= shown;
          return h(
            "button",
            {
              key: item,
              type: "button",
              role: "radio",
              "aria-checked": item === value,
              "aria-label": props.itemLabel(item, max, variant),
              tabindex: item === tabStop ? 0 : -1,
              "data-size": ratingItemSize(small),
              class: RATING_ITEM_CLASS,
              onClick: () => select(item),
              onKeydown: (event: KeyboardEvent) => onKeydown(event, place),
              onMouseenter: () => {
                if (!thumbs) hoverValue.value = item;
              },
              onMouseleave: () => {
                if (!thumbs) hoverValue.value = null;
              },
            },
            [face(filled, item, thumbs, small)],
          );
        }),
      );
    };
  },
});
