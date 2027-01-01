import type { AIVoiceState } from "@kozmos-ds/product-contracts";
import type { Meta, StoryObj } from "@storybook/vue3";
import { h, onBeforeUnmount, ref } from "vue";
import { KozmosAIInputBar } from "../../index";

/**
 * Vue's AIInputBar: the stories React's has, with the same names and args,
 * each drawn as React's story draws it, inside the KozmosThemeProvider the
 * Storybook's decorator gives every story. test/parity draws each of
 * React's in both and holds Vue's render to React's. React's `value` is
 * `modelValue`, and its `fn()` callbacks are listeners: listened for,
 * `voiceStart` draws the microphone.
 */
type Args = Record<string, unknown>;

const bar = (args: Args) => h(KozmosAIInputBar, args as never);
const framed = (args: Args) =>
  h("div", { class: "w-80 rounded-container border border-border" }, [
    bar(args),
  ]);

const meta: Meta<Args> = {
  title: "Vue/SDK/Assistant/AIInputBar",
  component: KozmosAIInputBar,
  parameters: { layout: "centered" },
  render: (args) => ({ setup: () => () => bar(args) }),
};

export default meta;
type Story = StoryObj<Args>;

export const Default: Story = {
  args: { modelValue: "" },
  render: () => ({
    setup() {
      const question = ref("");
      return () =>
        framed({
          modelValue: question.value,
          "onUpdate:modelValue": (next: string) => {
            question.value = next;
          },
        });
    },
  }),
};

/** Send stays disabled until there is something to ask. */
export const Empty: Story = { args: { modelValue: "" } };

/** Offline (Story 3 AC1): the field says so, not only the send button. */
export const Disabled: Story = {
  args: { disabled: true, modelValue: "" },
  render: (args) => ({ setup: () => () => framed(args) }),
};

/**
 * A spoken conversation in one state, drawn from its args: flip `voiceState`
 * in the controls to see the others.
 */
const voiceStory = (voiceState: AIVoiceState): Story => ({
  args: {
    onVoiceEnd: () => {},
    onVoiceStart: () => {},
    modelValue: "",
    voiceState,
  },
  render: (args) => ({ setup: () => () => framed(args) }),
});

/**
 * Decision 22: the product has a voice model, so it listens for
 * `voice-start` and a microphone sits between the field and send. Pressed,
 * it starts a spoken conversation.
 */
export const VoiceIdle = voiceStory("idle");

/** The product is reaching its voice model. A press calls it off. */
export const VoiceConnecting = voiceStory("connecting");

/** The visitor's turn to speak. The empty field says so too. */
export const VoiceListening = voiceStory("listening");

/** The assistant answering aloud. */
export const VoiceSpeaking = voiceStory("speaking");

/**
 * Voice is on for this product but cannot start now: the microphone is
 * refused, or the voice model cannot be reached. It stays focusable, so a
 * keyboard or screen-reader visitor can find it and hear why, and a press
 * does nothing.
 */
export const VoiceUnavailable = voiceStory("unavailable");

/** The conversation could not start, or dropped. A press tries again. */
export const VoiceError = voiceStory("error");

/**
 * The product's side, played by a timer: a press asks to start, the voice
 * model answers a moment later, and the conversation stays live until the
 * visitor ends it. Nothing here listens or speaks.
 */
export const VoiceConversation: Story = {
  args: { modelValue: "" },
  render: () => ({
    setup() {
      const question = ref("");
      const voiceState = ref<AIVoiceState>("idle");
      let connecting: number | undefined;
      onBeforeUnmount(() => window.clearTimeout(connecting));
      return () =>
        framed({
          modelValue: question.value,
          "onUpdate:modelValue": (next: string) => {
            question.value = next;
          },
          voiceState: voiceState.value,
          onVoiceStart: () => {
            voiceState.value = "connecting";
            connecting = window.setTimeout(() => {
              voiceState.value = "listening";
            }, 1500);
          },
          onVoiceEnd: () => {
            window.clearTimeout(connecting);
            voiceState.value = "idle";
          },
        });
    },
  }),
};

/**
 * On a compact desktop page (GAP-500): the field, the microphone and send are
 * the page's own 40, in a bar 12 slimmer. The microphone only where the
 * product has a voice model.
 */
export const Compact: Story = {
  args: { density: "compact", modelValue: "", onVoiceStart: () => {} },
  render: (args) => ({ setup: () => () => framed(args) }),
};
