import {
  defineComponent,
  h,
  normalizeClass,
  ref,
  shallowRef,
  watch,
  type PropType,
  type SlotsType,
} from "vue";
import { CheckCircle } from "@kozmos-ds/icons/vue";
import {
  cn,
  FEEDBACK_CARD_COMMENT_CLASS,
  FEEDBACK_CARD_DESCRIPTION_CLASS,
  FEEDBACK_CARD_FORM_CLASS,
  FEEDBACK_CARD_HEADING_CLASS,
  FEEDBACK_CARD_QUESTION_CLASS,
  FEEDBACK_CARD_RATING_CLASS,
  FEEDBACK_CARD_SUBMIT_CLASS,
  FEEDBACK_CARD_SUCCESS_CLASS,
  FEEDBACK_CARD_SUCCESS_HEADING_CLASS,
  FEEDBACK_CARD_SUCCESS_ICON_CLASS,
  FEEDBACK_CARD_SUCCESS_MARK_CLASS,
  feedbackCardClass,
} from "#kozmos-recipes";
import { useKozmosAnalytics } from "../AnalyticsProvider/AnalyticsProvider";
import { KozmosButton } from "../Button/Button";
import type { KozmosCharacterCount } from "../Input/types";
import { KozmosRating } from "../Rating/Rating";
import type { KozmosRatingVariant } from "../Rating/types";
import { KozmosWithoutGenericClick } from "../shared/layers";
import type { KozmosSurfaceVariant } from "../Surface/types";
import { KozmosTextarea } from "../Textarea/Textarea";

/**
 * Vue's counterpart of React's FeedbackCard: a question, a Rating on its
 * scale (stars, or `thumbs` for a yes or a no), a comment in a Textarea
 * (counted with `count`), and a submit that stays disabled until it is
 * answered; once sent, a thanks with a success mark in its place. The card
 * React draws, from the shared recipe (recipes/feedback-card.ts), on the
 * native Rating, Textarea and Button.
 *
 * Every word is the caller's, React's English by default; `title-level`
 * gives the heading its level. The submit reports `feedback_submitted`
 * with the rating, and no `button_clicked`, then emits `submitFeedback`
 * with the rating and the comment, as React's onSubmitFeedback.
 */
export const KozmosFeedbackCard = defineComponent({
  name: "KozmosFeedbackCard",
  inheritAttrs: false,
  props: {
    /** What the card sits on: solid by default, glass where the product asks for it. */
    surface: {
      type: String as PropType<KozmosSurfaceVariant>,
      default: "solid",
    },
    title: { type: String, default: "Rate your experience" },
    description: { type: String, default: "How was your navigation today?" },
    isSubmitting: { type: Boolean, default: false },
    successMessage: {
      type: String,
      default: "Thank you for the feedback!",
    },
    /** The scale: `thumbs` is a yes or a no, not a mark out of five. */
    variant: {
      type: String as PropType<KozmosRatingVariant>,
      default: "stars",
    },
    /** A character count on the comment, with the product's own limits. */
    count: {
      type: Object as PropType<KozmosCharacterCount>,
      default: undefined,
    },
    submitLabel: { type: String, default: "Submit Feedback" },
    submittingLabel: {
      type: String,
      default: "Submitting...",
    },
    commentPlaceholder: {
      type: String,
      default: "Tell us more about your experience...",
    },
    /** The heading level the card's title takes. */
    titleLevel: { type: Number as PropType<2 | 3 | 4 | 5 | 6>, default: 3 },
  },
  emits: {
    /** React's onSubmitFeedback: the rating and the comment. */
    submitFeedback: (_rating: number, _comment: string) => true,
  },
  // It takes no content: React's takes no children (GAP-310). `{}` is how
  // the contract reads "no slots" (read-contract.ts).
  // eslint-disable-next-line @typescript-eslint/no-empty-object-type
  slots: Object as SlotsType<{}>,
  setup(props, { attrs, emit }) {
    const { trackEvent } = useKozmosAnalytics();
    const rating = ref(0);
    const comment = ref("");
    const submitted = ref(false);
    // Submit leaves the page with the form: focus it held, or focus that was
    // nowhere, moves to the thanks, as React's does (GAP-309).
    const thanks = shallowRef<HTMLElement | null>(null);
    let focusThanks = false;
    const submit = (event: MouseEvent) => {
      const button = event.currentTarget as HTMLElement | null;
      const active = button?.ownerDocument.activeElement;
      focusThanks =
        !active || active === button || active === button?.ownerDocument.body;
      trackEvent("FeedbackCard", "feedback_submitted", {
        rating: rating.value,
      });
      emit("submitFeedback", rating.value, comment.value);
      submitted.value = true;
    };
    watch(
      submitted,
      (done) => {
        if (!done || !focusThanks) return;
        focusThanks = false;
        thanks.value?.focus();
      },
      { flush: "post" },
    );
    return () => {
      const { class: className, ...rest } = attrs;
      const heading = `h${props.titleLevel}`;
      return h(
        "div",
        {
          class: cn(
            feedbackCardClass(props.surface),
            normalizeClass(className),
          ),
          ...rest,
        },
        submitted.value
          ? [
              h("div", { class: FEEDBACK_CARD_SUCCESS_CLASS }, [
                h("div", { class: FEEDBACK_CARD_SUCCESS_MARK_CLASS }, [
                  h(CheckCircle, {
                    "aria-hidden": "true",
                    class: FEEDBACK_CARD_SUCCESS_ICON_CLASS,
                  }),
                ]),
                h(
                  heading,
                  {
                    ref: thanks,
                    tabindex: "-1",
                    class: FEEDBACK_CARD_SUCCESS_HEADING_CLASS,
                  },
                  props.successMessage,
                ),
              ]),
            ]
          : [
              h("div", { class: FEEDBACK_CARD_QUESTION_CLASS }, [
                h(heading, { class: FEEDBACK_CARD_HEADING_CLASS }, props.title),
                h(
                  "p",
                  { class: FEEDBACK_CARD_DESCRIPTION_CLASS },
                  props.description,
                ),
              ]),
              h("div", { class: FEEDBACK_CARD_RATING_CLASS }, [
                h(KozmosRating, {
                  modelValue: rating.value,
                  variant: props.variant,
                  "onUpdate:modelValue": (value: number) => {
                    rating.value = value;
                  },
                }),
              ]),
              h("div", { class: FEEDBACK_CARD_FORM_CLASS }, [
                h(KozmosTextarea, {
                  count: props.count,
                  placeholder: props.commentPlaceholder,
                  modelValue: comment.value,
                  "onUpdate:modelValue": (value: string) => {
                    comment.value = value;
                  },
                  class: FEEDBACK_CARD_COMMENT_CLASS,
                }),
                h(KozmosWithoutGenericClick, null, {
                  default: () => [
                    h(
                      KozmosButton,
                      {
                        class: FEEDBACK_CARD_SUBMIT_CLASS,
                        disabled: rating.value === 0 || props.isSubmitting,
                        onClick: submit,
                      },
                      {
                        default: () =>
                          props.isSubmitting
                            ? props.submittingLabel
                            : props.submitLabel,
                      },
                    ),
                  ],
                }),
              ]),
            ],
      );
    };
  },
});
