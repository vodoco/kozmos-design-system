import {
  defineComponent,
  h,
  inject,
  normalizeClass,
  onBeforeUnmount,
  onMounted,
  shallowRef,
  type SlotsType,
  type VNode,
} from "vue";
import {
  cn,
  USER_MESSAGE_BUBBLE_CLASS,
  USER_MESSAGE_ROW_CLASS,
  USER_MESSAGE_SPEAKER_CLASS,
} from "#kozmos-recipes";
import { AIMessageListThreadKey } from "../AIMessageList/thread";

/**
 * Vue's counterpart of React's UserMessage: the visitor's turn, filled and
 * at the end of its row against the assistant's outlined bubble at the
 * start, so the two differ by more than colour. The row and bubble React
 * draws, from the shared recipe (recipes/user-message.ts).
 *
 * `speaker-label` is read before the words and never drawn ("You said" by
 * default; the product has the language); an empty string leaves it out.
 * A space follows it, so WebKit keeps it a word of its own.
 *
 * Added below the turns of a KozmosAIMessageList, it is a send, as React's
 * is: the thread goes to its end however far up the visitor had scrolled, or
 * to this message 16 below the top where the end would put it above
 * (decisions 259 and 262), and a long reply is then read from it. Once, as
 * it is added; nothing outside a thread.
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
    const thread = inject(AIMessageListThreadKey, null);
    const own = shallowRef<HTMLElement | null>(null);
    let leave: (() => void) | undefined;
    // As it mounts, before the thread's observers measure what it added: the
    // thread judges a send against where its turns ended before it.
    onMounted(() => {
      if (own.value) leave = thread?.sent(own.value);
    });
    onBeforeUnmount(() => leave?.());
    return () => {
      const { class: className, ...rest } = attrs;
      return h(
        "div",
        {
          class: cn(USER_MESSAGE_ROW_CLASS, normalizeClass(className)),
          ...rest,
          ref: own,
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
