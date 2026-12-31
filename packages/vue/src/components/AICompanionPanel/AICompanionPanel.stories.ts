import type { Meta, StoryObj } from "@storybook/vue3";
import { MessagePlusSquare } from "@kozmos-ds/icons/vue";
import { h, ref, type VNode } from "vue";
import {
  KozmosActionCard,
  KozmosAICompanionPanel,
  KozmosAIInputBar,
  KozmosAIMessage,
  KozmosAIMessageList,
  KozmosAISearchButton,
  KozmosIconButton,
  KozmosPOIResultCard,
  KozmosUserMessage,
} from "../../index";

/**
 * Vue's AICompanionPanel: the stories React's has, with the same names, each
 * drawn as React's story draws it, inside the KozmosThemeProvider the
 * Storybook's decorator gives every story. test/parity draws each of
 * React's in both and holds Vue's render to React's.
 */
type Args = Record<string, unknown>;

const meta: Meta<Args> = {
  title: "Vue/SDK/Assistant/AICompanionPanel",
  component: KozmosAICompanionPanel,
  parameters: { layout: "centered" },
};

export default meta;
type Story = StoryObj<Args>;

const poi = {
  id: "restroom-east",
  name: "Restroom East Wing",
  floorId: "2",
  floorLabel: "Second floor",
  media: [],
  availability: "open" as const,
  availabilityLabel: "Open",
  actions: ["navigate" as const],
};
const GREETING =
  "Hello! What are you looking for? Describe it in your own words, like “somewhere quiet to work.”";
const QUESTION = "Where is the nearest accessible restroom?";
const noop = () => {};

const frame = (child: VNode) =>
  h(
    "div",
    {
      class:
        "h-[560px] w-[360px] overflow-hidden rounded-container border border-border",
    },
    [child],
  );
/** The panel, on screen from the start unless its story opens it. */
const panel = (
  props: Args,
  turns: () => VNode[],
  input: Args = {},
  slots: Record<string, () => VNode | string> = {},
) =>
  h(
    KozmosAICompanionPanel,
    { onClose: noop, open: true, ...props } as never,
    {
      ...slots,
      default: () => [
        h(KozmosAIMessageList, (input.list ?? {}) as never, turns),
        h(KozmosAIInputBar, {
          modelValue: "",
          ...(input.bar as object | undefined),
        }),
      ],
    } as never,
  );
/** An action for the header, as a new conversation is. */
const newConversation = () =>
  h(
    KozmosIconButton,
    { "aria-label": "New conversation", onClick: noop, variant: "ghost" },
    () => h(MessagePlusSquare, { "aria-hidden": "true", size: 20 }),
  );
const assistant = (props: Args, words?: string) =>
  h(KozmosAIMessage, props as never, words ? () => words : undefined);
const visitor = (words: string) => h(KozmosUserMessage, null, () => words);

/**
 * The whole surface: header, thread and input. On screen from the start, so
 * it passes `open`: nobody opened it, and it takes no focus (decision 16).
 */
export const Conversation: Story = {
  render: () => ({
    setup() {
      const question = ref("");
      return () =>
        frame(
          panel(
            {},
            () => [
              assistant({}, GREETING),
              visitor(QUESTION),
              h(KozmosAIMessage, null, {
                default: () =>
                  "The closest accessible restroom is on the second floor, 2 minutes away.",
                actionCard: () =>
                  h(KozmosActionCard, null, {
                    title: () => "1 result",
                    default: () =>
                      h(KozmosPOIResultCard, {
                        onSelect: noop,
                        poi,
                        result: {
                          poiId: poi.id,
                          resultIndex: 0,
                          selected: false,
                          featured: false,
                          floorId: poi.floorId,
                        },
                      }),
                  }),
              } as never),
            ],
            {
              bar: {
                modelValue: question.value,
                "onUpdate:modelValue": (next: string) => {
                  question.value = next;
                },
              },
            },
          ),
        );
    },
  }),
};

/** Story 10: what it is doing counts as the first visible response. */
export const Streaming: Story = {
  render: () => ({
    setup: () => () =>
      frame(
        panel({}, () => [
          visitor(QUESTION),
          assistant({
            status: "streaming",
            activity: "Looking through this building",
          }),
        ]),
      ),
  }),
};

/**
 * Row 60 and decision 16: the panel stays mounted and `open` opens it. Open
 * it from the button and focus goes into the panel; close it and focus comes
 * back to the button, which stayed beneath it all along. The other stories
 * are on screen from the start and pass `open` too, so none of them takes
 * focus.
 */
export const OpenAndClose: Story = {
  render: () => ({
    setup() {
      const open = ref(false);
      return () =>
        frame(
          h("div", { class: "relative h-full" }, [
            h("div", { class: "flex h-full items-center justify-center" }, [
              h(KozmosAISearchButton, {
                onClick: () => {
                  open.value = true;
                },
              }),
            ]),
            panel(
              {
                class: "absolute inset-0",
                open: open.value,
                onClose: () => {
                  open.value = false;
                },
              },
              () => [assistant({}, GREETING)],
            ),
          ]),
        );
    },
  }),
};

/**
 * Decision 22: a spoken conversation, the assistant answering aloud. The
 * product has a voice model, so it turns the microphone on and drives its
 * state; the thread shows what was said. While the conversation is live the
 * thread stops announcing itself (`aria-live="off"`), or a screen reader
 * would read out the words the assistant is already speaking.
 */
export const VoiceConversation: Story = {
  render: () => ({
    setup: () => () =>
      frame(
        panel(
          {},
          () => [
            assistant({}, GREETING),
            visitor(QUESTION),
            assistant(
              { status: "streaming" },
              "The closest accessible restroom is on the second floor",
            ),
          ],
          {
            list: { "aria-live": "off" },
            bar: {
              onVoiceEnd: noop,
              onVoiceStart: noop,
              voiceState: "speaking",
            },
          },
        ),
      ),
  }),
};

/**
 * An action in the header (GAP-501): New conversation, before the close and
 * reached before it. A long title is cut short before the two.
 */
export const HeaderActions: Story = {
  render: () => ({
    setup: () => () =>
      frame(
        panel(
          {},
          () => [assistant({}, GREETING)],
          {},
          {
            actions: newConversation,
            title: () => "Assistant for the northern campus",
          },
        ),
      ),
  }),
};

/**
 * The assistant as one of a product's side panels (GAP-506): no mark and no
 * line, its title and its close where the other panels' stand.
 */
export const SidePanel: Story = {
  render: () => ({
    setup: () => () =>
      frame(
        panel(
          { headerVariant: "panel" },
          () => [assistant({}, GREETING)],
          {},
          { actions: newConversation },
        ),
      ),
  }),
};

/**
 * On a compact desktop page (GAP-500): the panel asks for `compact`, and its
 * thread and its bar follow. The field, the microphone and send are 40 in a
 * slimmer bar, and the header's icon buttons 32.
 */
export const Compact: Story = {
  render: () => ({
    setup: () => () =>
      frame(
        panel(
          { density: "compact", headerVariant: "panel" },
          () => [assistant({}, GREETING)],
          { bar: { onVoiceStart: noop } },
          { actions: newConversation },
        ),
      ),
  }),
};

/** Story 10: the ten-second hard stop, drawn rather than left silent. */
export const TimedOut: Story = {
  render: () => ({
    setup: () => () =>
      frame(
        panel({}, () => [visitor(QUESTION), assistant({ status: "timedOut" })]),
      ),
  }),
};
