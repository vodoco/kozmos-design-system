import {
  defineComponent,
  h,
  normalizeClass,
  onBeforeUnmount,
  onMounted,
  provide,
  ref,
  shallowRef,
  useId,
  watch,
  type SlotsType,
  type VNode,
} from "vue";
import { ArrowDown } from "@kozmos-ds/icons/vue";
import {
  AI_MESSAGE_LIST_CLASS,
  AI_MESSAGE_LIST_JUMP_CLASS,
  AI_MESSAGE_LIST_LOG_CLASS,
  aiMessageListThread,
  cn,
  FLOATING_ACTION_BUTTON_PLUS_CLASS,
  USER_LEVEL_DOT_CLASS,
  type AIMessageListJump,
} from "#kozmos-recipes";
import { KozmosDensityScope } from "../DensityScope/DensityScope";
import { useAssistantDensity } from "../../theme/injection";
import { KozmosFloatingActionButton } from "../FloatingActionButton/FloatingActionButton";
import { styleAttribute } from "../style";
import { AIMessageListThreadKey } from "./thread";

/** An element a function ref is given, a part's own or a component's. */
const elementOf = (node: unknown): HTMLElement | null => {
  const element = (node as { $el?: unknown } | null)?.$el ?? node;
  return element instanceof HTMLElement ? element : null;
};

/**
 * Vue's counterpart of React's AIMessageList: the thread, a polite
 * `role="log"` that says each turn as it arrives and scrolls on its own,
 * drawn from the same recipe (`recipes/ai-message-list.ts`) under a
 * KozmosDensityScope, touch (decision 89) or its panel's (GAP-500).
 *
 * It keeps the reader's place by the recipe React's keeps it by (decisions
 * 259, 261 and 262), so a slot that grows word by word is followed as
 * React's children are: only while the reader is at the end, and never so
 * far that their own question leaves the top. A KozmosUserMessage added at
 * the end is a send, and brings the thread there however far up they were.
 * Away from the end, a "jump to latest" floats over the thread, with a dot
 * once something new has arrived below; `jump-to-latest` off draws none, and
 * `follow-latest` off leaves the scroll to the product.
 *
 * `class` and `style` reach the thread's box, its place in the product's
 * layout; every other attribute and listener reaches the log, as React's
 * props do. A template ref's `$el` is the log, React's ref, for a product
 * that scrolls or reads it.
 */
export const KozmosAIMessageList = defineComponent({
  name: "KozmosAIMessageList",
  inheritAttrs: false,
  props: {
    /** The log's accessible name. */
    label: { type: String, default: "Assistant conversation" },
    /** Keep the newest turn in view while the reader is at the end. */
    followLatest: { type: Boolean, default: true },
    /** Float a way back to the end while the reader is away from it. */
    jumpToLatest: { type: Boolean, default: true },
    jumpToLatestLabel: { type: String, default: "Jump to latest" },
    /** Read as the jump's description once something new is below. */
    newActivityLabel: { type: String, default: "New messages below" },
  },
  slots: Object as SlotsType<{
    /** The turns, as React's `children`. */
    default?: () => VNode[];
  }>,
  setup(props, { attrs, expose, slots }) {
    const newsId = useId();
    const log = shallowRef<HTMLElement | null>(null);
    const jump = ref<AIMessageListJump>(0);
    let control: HTMLElement | null = null;
    const setLog = (node: unknown) => {
      log.value = elementOf(node);
    };
    const setControl = (node: unknown) => {
      control = elementOf(node);
    };
    expose(
      Object.defineProperty({}, "$el", {
        get: () => log.value,
        enumerable: true,
      }),
    );

    // The turns inside tell it of each send as they mount, before the list
    // itself has: it judges them from then on.
    const thread = aiMessageListThread();
    const density = useAssistantDensity();
    provide(AIMessageListThreadKey, thread);
    let stop: (() => void) | undefined;
    const follow = () => {
      stop?.();
      stop =
        log.value === null
          ? undefined
          : thread.follow(
              log.value,
              props.followLatest,
              () => control,
              (next) => {
                jump.value = next;
              },
            );
    };
    onMounted(follow);
    watch(() => props.followLatest, follow, { flush: "post" });
    onBeforeUnmount(() => stop?.());

    return () => {
      const { class: className, style, ...rest } = attrs;
      const scope = { density: density.value, asChild: true };
      return h(KozmosDensityScope, scope, () => [
        h(
          "div",
          {
            class: cn(AI_MESSAGE_LIST_CLASS, normalizeClass(className)),
            ...styleAttribute(style),
          },
          [
            h(
              "div",
              {
                "aria-live": "polite",
                "aria-label": props.label,
                class: AI_MESSAGE_LIST_LOG_CLASS,
                // A shell reading its panel at its content's height holds
                // this at the room its box gives it (AdaptiveMapShell).
                "data-kozmos-fill-scroller": "",
                role: "log",
                // A Tab stop: a keyboard scrolls the thread from it, and it
                // is where the jump hands focus as it goes (decision 261).
                tabindex: 0,
                ...rest,
                ref: setLog,
              },
              slots.default?.(),
            ),
            props.jumpToLatest && jump.value
              ? // Outside the log, so it is never said as a turn: its name,
                // and the news as its description, are read when reached.
                h(
                  KozmosFloatingActionButton,
                  {
                    "aria-describedby": newsId,
                    "aria-label": props.jumpToLatestLabel,
                    class: AI_MESSAGE_LIST_JUMP_CLASS,
                    onClick: thread.toLatest,
                    ref: setControl,
                    size: "sm",
                    type: "button",
                    variant: "secondary",
                  },
                  () => [
                    h(ArrowDown, { class: FLOATING_ACTION_BUTTON_PLUS_CLASS }),
                    jump.value > 1
                      ? // FloorSelector's dot (decision 38).
                        h("span", {
                          "aria-hidden": "true",
                          class: USER_LEVEL_DOT_CLASS,
                        })
                      : null,
                    h(
                      "span",
                      { hidden: true, id: newsId },
                      jump.value > 1 ? props.newActivityLabel : undefined,
                    ),
                  ],
                )
              : null,
          ],
        ),
      ]);
    };
  },
});
