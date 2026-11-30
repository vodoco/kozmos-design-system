import {
  defineComponent,
  h,
  normalizeClass,
  type SlotsType,
  type VNode,
} from "vue";
import {
  cn,
  USER_MESSAGE_BUBBLE_CLASS,
  USER_MESSAGE_ROW_CLASS,
  USER_MESSAGE_SPEAKER_CLASS,
} from "#kozmos-recipes";

/**
 * Vue's counterpart of React's UserMessage: the visitor's turn, filled and
 * at the end of its row against the assistant's outlined bubble at the
 * start, so the two differ by more than colour. The row and bubble React
 * draws, from the shared recipe (recipes/user-message.ts).
 *
 * `speaker-label` is read before the words and never drawn ("You said" by
 * default; the product has the language); an empty string leaves it out.
 * A space follows it, so WebKit keeps it a word of its own.
 */
export const KozmosUserMessage = defineComponent({
  name: "KozmosUserMessage",
  inheritAttrs: false,
  props: {
    /** Who is speaking, for a screen reader: read before the words. */
    speakerLabel: { type: String, default: "You said" },
  },
  slots: Object as SlotsType<{
    /** The visitor's words, as React's `children`. */
    default?: () => VNode[];
  }>,
  setup(props, { attrs, slots }) {
    return () => {
      const { class: className, ...rest } = attrs;
      return h(
        "div",
        {
          class: cn(USER_MESSAGE_ROW_CLASS, normalizeClass(className)),
          ...rest,
        },
        [
          h("div", { class: USER_MESSAGE_BUBBLE_CLASS }, [
            props.speakerLabel
              ? [
                  h(
                    "span",
                    { class: USER_MESSAGE_SPEAKER_CLASS },
                    props.speakerLabel,
                  ),
                  " ",
                ]
              : null,
            slots.default?.(),
          ]),
        ],
      );
    };
  },
});
