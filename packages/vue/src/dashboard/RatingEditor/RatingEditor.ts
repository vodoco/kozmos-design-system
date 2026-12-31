import {
  defineComponent,
  h,
  shallowRef,
  type PropType,
  type SlotsType,
  type VNode,
} from "vue";
import * as recipe from "#kozmos-dashboard-recipes";
import { KozmosNumberInput } from "../../components/NumberInput/NumberInput";
import { KozmosRating } from "../../components/Rating/Rating";
import { KozmosText } from "../../components/Text/Text";
import type {
  KozmosRatingEditorErrors,
  KozmosRatingEditorField,
  KozmosRatingEditorMessages,
  KozmosRatingEditorValue,
} from "./types";

/**
 * Checks a rating (decision 180): the rating 0 or more, one decimal at
 * most, and no more than the max; the max 1 or more; the count a whole
 * number of 0 or more. A rating above its max is an error on both fields.
 * Returns each field's message; a product disables Save while any is set.
 */
export const validateRating: (
  value: KozmosRatingEditorValue,
  messages?: Partial<KozmosRatingEditorMessages>,
  format?: (value: number) => string,
) => KozmosRatingEditorErrors = recipe.validateRating;

/**
 * The preview's stars: always five, filled to the rating's share of its
 * max, to the nearest half (decision 181), a half rounding up: 4.3 of 5 is
 * 4.5, 86 of 100 is 4.5, 3.2 of 5 is 3, 3.3 of 6 is 3.
 */
export const ratingStars: (rating: number, max: number) => number =
  recipe.ratingStars;

/**
 * Vue's counterpart of React's RatingEditor, the Rating property's editor
 * (CLOUD-UI-004, decision 180): three number fields, the rating (one
 * decimal), its max (1 or more) and the number of ratings, checked against
 * each other by `validateRating`: a rating above its max is an error on
 * both. Under them, while the three can be read, a preview: five stars
 * filled to the rating's share of its max (decision 181), and the real
 * numbers in words, "4.3 of 5 · 120 ratings", in `locale`.
 *
 * `v-model` is the whole rating, as React's `value` and `onValueChange`;
 * without one the editor holds its own, from `default-value`. `mixed` names
 * the fields whose values differ across a multi-selection (GAP-153), and
 * `on-reset-mixed`, as React's `onResetMixed`, gives each field that was
 * its way back: a function per field, not an event.
 *
 * A Dashboard module (decision 183): import it from
 * `@kozmos-ds/vue/dashboard`, with `@kozmos-ds/styles/dashboard.css` after
 * the package's style.css.
 */
export const KozmosRatingEditor = defineComponent({
  name: "KozmosRatingEditor",
  inheritAttrs: false,
  props: {
    /** The rating, `v-model`: React's `value`. */
    modelValue: {
      type: Object as PropType<KozmosRatingEditorValue>,
      default: undefined,
    },
    /** The rating an editor that holds its own starts with: empty, out of 5. */
    defaultValue: {
      type: Object as PropType<KozmosRatingEditorValue>,
      default: (): KozmosRatingEditorValue => ({
        rating: null,
        max: 5,
        count: null,
      }),
    },
    /** The fields' labels. Defaults "Rating", "Max rating", "Number of ratings". */
    labels: {
      type: Object as PropType<
        Partial<Record<KozmosRatingEditorField, string>>
      >,
      default: undefined,
    },
    /** The errors' words (validateRating's). */
    messages: {
      type: Object as PropType<Partial<KozmosRatingEditorMessages>>,
      default: undefined,
    },
    /** Formats the numbers in the messages and the preview. */
    locale: { type: String, default: undefined },
    /**
     * The preview's words, under the stars. Default `4.3 of 5 · 120
     * ratings`, without the count when it is empty.
     */
    summary: {
      type: Function as PropType<
        (rating: string, max: string, count: number | null) => string
      >,
      default: undefined,
    },
    /** Fields whose values differ across a multi-selection (GAP-153). */
    mixed: {
      type: Object as PropType<
        Partial<Record<KozmosRatingEditorField, boolean>>
      >,
      default: () => ({}),
    },
    mixedLabel: { type: String, default: "Multiple values" },
    /** Per field, going back to the several values: give it for one that was. */
    onResetMixed: {
      type: Object as PropType<
        Partial<Record<KozmosRatingEditorField, () => void>>
      >,
      default: () => ({}),
    },
    disabled: { type: Boolean, default: undefined },
  },
  emits: {
    /** The whole rating after each edit: React's onValueChange. */
    "update:modelValue": (_value: KozmosRatingEditorValue) => true,
  },
  slots: Object as SlotsType<{
    /** Taken and not drawn: React's editor draws its fields there. */
    default?: () => VNode[];
  }>,
  setup(props, { attrs, emit }) {
    const held = shallowRef(props.defaultValue);
    const value = () => props.modelValue ?? held.value;
    const edit = (field: KozmosRatingEditorField, next: number | null) => {
      const edited = { ...value(), [field]: next };
      if (props.modelValue === undefined) held.value = edited;
      emit("update:modelValue", edited);
    };
    return () => {
      const { class: className, ...rest } = attrs;
      const { mixed, onResetMixed } = props;
      const rating = value();
      const { errors, preview } = recipe.readRating(rating, props);
      return h("div", { class: ["kozmos-rating-editor", className], ...rest }, [
        recipe.RATING_FIELDS.map((field) =>
          h(KozmosNumberInput, {
            key: field,
            ...recipe.ratingField(field, props.labels),
            modelValue: rating[field] ?? "",
            error: errors[field],
            disabled: props.disabled,
            mixed: mixed[field] ?? false,
            mixedLabel: props.mixedLabel,
            onResetMixed: onResetMixed[field],
            "onUpdate:modelValue": (next: number | null) => edit(field, next),
          }),
        ),
        preview
          ? h("div", { class: "kozmos-rating-editor-preview" }, [
              // The words say the exact value; the stars are their picture.
              h(KozmosRating, {
                readOnly: true,
                "aria-hidden": "true",
                modelValue: preview.stars,
              }),
              h(
                KozmosText,
                { as: "span", size: "sm", color: "muted" },
                () => preview.words,
              ),
            ])
          : null,
      ]);
    };
  },
});
