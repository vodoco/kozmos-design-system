import {
  defineComponent,
  h,
  normalizeClass,
  Text,
  type PropType,
  type SlotsType,
  type VNode,
} from "vue";
import type { AIMessageStatus } from "@kozmos-ds/product-contracts";
import {
  AI_MESSAGE_CLASS,
  AI_MESSAGE_DOT_CLASS,
  AI_MESSAGE_DOTS_CLASS,
  AI_MESSAGE_READ_CLASS,
  AI_MESSAGE_ROW_CLASS,
  aiMessageBubbleClass,
  cn,
} from "#kozmos-recipes";
import { KozmosDensityScope } from "../DensityScope/DensityScope";
import { useAssistantDensity } from "../../theme/injection";
import { drawsSomething } from "../drawn";

/**
 * Whether a reply has arrived. A template that writes `{{ words }}` beside
 * another slot leaves a space after them, so a text of spaces alone is none.
 */
const arrived = (reply: VNode[] | undefined) =>
  drawsSomething(
    reply?.filter(
      (node) => node.type !== Text || String(node.children).trim() !== "",
    ),
  );

/**
 * Vue's counterpart of React's AIMessage: the assistant's turn, outlined and
 * at the start of its row against the visitor's filled bubble at the end, so
 * the two differ by more than colour. Drawn from the same recipe
 * (`recipes/ai-message.ts`) under a KozmosDensityScope, touch (decision 89)
 * or its panel's (GAP-500).
 *
 * The default slot is the reply. It may grow while `status` is `streaming`:
 * the dots sit beside its words, not instead of them, and the bubble and what
 * is in it stay the same elements, so the thread's log says each word once
 * and nothing but the words. `timedOut` keeps what had arrived; when nothing
 * had, it says `timed-out-label`, so a failed reply is never an empty bubble.
 * `#trailing` stands beside the bubble, as the prototype's replay does, and
 * `#actionCard` under it, still inside the conversation.
 *
 * `speaker-label` is read before the words and never drawn; an empty string
 * leaves it out. A space follows it, so WebKit keeps it a word of its own.
 * Every other attribute and listener lands on the root, as React's props do.
 */
export const KozmosAIMessage = defineComponent({
  name: "KozmosAIMessage",
  inheritAttrs: false,
  props: {
    /** `streaming` draws the dots; `timedOut` says so in words. */
    status: { type: String as PropType<AIMessageStatus>, default: "complete" },
    /** What the dots are read as: they are drawn, never read. */
    streamingLabel: { type: String, default: "Assistant is replying" },
    /** Said in place of a reply that never came. */
    timedOutLabel: {
      type: String,
      default: "The assistant did not reply in time.",
    },
    /** Who is speaking, for a screen reader: read before the words. */
    speakerLabel: { type: String, default: "Assistant said" },
  },
  slots: Object as SlotsType<{
    /** The reply, as React's `children`. */
    default?: () => VNode[];
    /** Results, a place or a hand-off, under the words. */
    actionCard?: () => VNode[];
    /** Beside the bubble: a replay, a copy. */
    trailing?: () => VNode[];
  }>,
  setup(props, { attrs, slots }) {
    const density = useAssistantDensity();
    return () => {
      const { class: className, ...rest } = attrs;
      const scope = { density: density.value, asChild: true };
      return h(KozmosDensityScope, scope, () => {
        const reply = slots.default?.();
        return [
          h(
            "div",
            {
              class: cn(AI_MESSAGE_CLASS, normalizeClass(className)),
              "data-status": props.status,
              ...rest,
            },
            [
              h("div", { class: AI_MESSAGE_ROW_CLASS }, [
                h("div", { class: aiMessageBubbleClass(props.status) }, [
                  // First, and on every turn: a label added only once a reply
                  // completed would be said by the thread's log on its own.
                  props.speakerLabel
                    ? [
                        h(
                          "span",
                          { class: AI_MESSAGE_READ_CLASS },
                          props.speakerLabel,
                        ),
                        " ",
                      ]
                    : null,
                  props.status === "streaming"
                    ? h("span", { class: AI_MESSAGE_DOTS_CLASS }, [
                        h(
                          "span",
                          { class: AI_MESSAGE_READ_CLASS },
                          props.streamingLabel,
                        ),
                        ...[0, 1, 2].map(() =>
                          h("span", {
                            "aria-hidden": "true",
                            class: AI_MESSAGE_DOT_CLASS,
                          }),
                        ),
                      ])
                    : null,
                  // One place for the reply whatever it draws yet, so its
                  // first word replaces nothing around it.
                  arrived(reply) || props.status !== "timedOut"
                    ? reply
                    : props.timedOutLabel,
                ]),
                slots.trailing?.(),
              ]),
              slots.actionCard?.(),
            ],
          ),
        ];
      });
    };
  },
});
