import {
  defineComponent,
  h,
  isRef,
  normalizeClass,
  ref,
  watch,
  type PropType,
  type SlotsType,
  type VNode,
} from "vue";
import type { AIVoiceState } from "@kozmos-ds/product-contracts";
import {
  Microphone01,
  MicrophoneOff01,
  Send01,
  VolumeMax,
} from "@kozmos-ds/icons/vue";
import {
  AI_INPUT_BAR_CLASS,
  AI_INPUT_BAR_ICON_CLASS,
  AI_INPUT_BAR_INPUT_CLASS,
  AI_INPUT_BAR_SEND_CLASS,
  AI_INPUT_BAR_SEND_SIZE,
  AI_INPUT_BAR_SPINNER_SIZE,
  AI_INPUT_BAR_STATUS_CLASS,
  aiInputBarFieldClass,
  aiVoice,
  aiVoicePlaceholder,
  aiVoiceSaid,
  cn,
  emotionSurfaceVariables,
  type AIVoiceMark,
} from "#kozmos-recipes";
import { KozmosDensityScope } from "../DensityScope/DensityScope";
import {
  useListens,
  useTextModel,
  withoutModelAttributes,
} from "../FieldWrapper/fieldModel";
import { KozmosIconButton } from "../IconButton/IconButton";
import { spinnerArc } from "../Spinner/SpinnerArc";
import { styleAttribute } from "../style";
import { useAssistantDensity } from "../../theme/injection";
import type { KozmosAIInputBarInputRef } from "./types";

/** Hands the field on, to whichever of the three the product gave. */
function give(
  target: KozmosAIInputBarInputRef | undefined,
  input: HTMLInputElement | null,
) {
  if (typeof target === "function") target(input);
  else if (target && !isRef(target) && "current" in target)
    target.current = input;
  else if (target) (target as { value: HTMLInputElement | null }).value = input;
}

/** The microphone's mark: silent, since the button's name says it all. */
function voiceMark(mark: AIVoiceMark) {
  if (mark === "spinner")
    return spinnerArc({
      className: AI_INPUT_BAR_ICON_CLASS,
      size: AI_INPUT_BAR_SPINNER_SIZE,
    });
  return h(
    mark === "speaker"
      ? VolumeMax
      : mark === "struck"
        ? MicrophoneOff01
        : Microphone01,
    { "aria-hidden": "true", class: AI_INPUT_BAR_ICON_CLASS },
  );
}

/**
 * Vue's counterpart of React's AIInputBar: text in, question out, drawn from
 * the same recipe (`recipes/ai-input-bar.ts`) under a KozmosDensityScope,
 * touch (decision 89) unless its panel or its `density` asks for another
 * (GAP-500). It is a `<form>`, so Enter sends as it does in every other field
 * on the platform.
 *
 * `v-model` is the question, React's `value` with `onValueChange`; `submit`
 * hears it trimmed, and never an empty one. Clearing the field is the
 * product's. `#trailing` stands in the field, at its end. `input-ref` hands
 * the field itself to a product that focuses it, as the panel opens.
 *
 * Listening for `voice-start` draws the microphone that starts a spoken
 * conversation (decision 22), as React's draws it only for `onVoiceStart`:
 * `voice-state` is where the conversation is, `voice-end` asks to end it,
 * and the bar draws, names and says each state in the product's words. The
 * model, the audio and the permissions are the product's.
 *
 * React's `children` is never drawn, so the default slot is declared and not
 * drawn, as React's is. Every other attribute and listener lands on the
 * `<form>`.
 */
export const KozmosAIInputBar = defineComponent({
  name: "KozmosAIInputBar",
  inheritAttrs: false,
  props: {
    /** The question typed, `v-model`: React's `value`. */
    modelValue: { type: String, required: true },
    placeholder: { type: String, default: "Ask anything" },
    sendLabel: { type: String, default: "Send" },
    /** The field's accessible name. */
    inputLabel: { type: String, default: "Ask the assistant" },
    /** Offline, or while a reply is on its way. */
    disabled: { type: Boolean, default: undefined },
    /**
     * How large its controls are (GAP-500): its panel's when left out, touch
     * outside one; `inherit` follows the page or the scope it is in.
     */
    density: {
      type: String as PropType<"touch" | "compact" | "inherit">,
      default: undefined,
    },
    /** The field itself, for a product that focuses it. */
    inputRef: {
      type: [Function, Object] as PropType<KozmosAIInputBarInputRef>,
      default: undefined,
    },
    /** Where the spoken conversation is. */
    voiceState: { type: String as PropType<AIVoiceState>, default: "idle" },
    voiceStartLabel: { type: String, default: "Start voice conversation" },
    voiceEndLabel: { type: String, default: "End voice conversation" },
    voiceConnectingLabel: { type: String, default: "Connecting…" },
    voiceListeningLabel: { type: String, default: "Listening…" },
    voiceSpeakingLabel: { type: String, default: "Assistant is speaking…" },
    voiceEndedLabel: { type: String, default: "Voice conversation ended" },
    voiceUnavailableLabel: {
      type: String,
      default: "Voice conversation unavailable",
    },
    voiceErrorLabel: {
      type: String,
      default: "Voice conversation failed. Try again.",
    },
  },
  emits: {
    /** React's onValueChange: the text, at each keystroke. */
    "update:modelValue": (_value: string) => true,
    /** React's onSubmit: the question sent, trimmed and never empty. */
    submit: (_value: string) => true,
    /** React's onVoiceStart: listening for it draws the microphone. */
    voiceStart: () => true,
    /** React's onVoiceEnd: pressed while the conversation is live. */
    voiceEnd: () => true,
  },
  slots: Object as SlotsType<{
    /** In the field, at its end. */
    trailing?: () => VNode[];
    /** React's `children`, which its bar never draws. */
    default?: () => VNode[];
  }>,
  setup(props, { attrs, emit, slots }) {
    const voiceOn = useListens("onVoiceStart");
    const density = useAssistantDensity(() => props.density);
    const model = useTextModel({
      model: () => props.modelValue,
      attrs: {},
      emit: (text) => emit("update:modelValue", text),
    });
    let input: HTMLInputElement | null = null;
    let handed: KozmosAIInputBarInputRef | undefined;
    // Handed on as it comes and as it goes, not at every render.
    const setInput = (node: unknown) => {
      const next = (node ?? null) as HTMLInputElement | null;
      const target = props.inputRef;
      model.field.value = next;
      if (next === input && target === handed) return;
      if (input && target !== handed) give(handed, null);
      input = next;
      handed = target;
      give(target, next);
    };
    const words = () => ({
      start: props.voiceStartLabel,
      end: props.voiceEndLabel,
      connecting: props.voiceConnectingLabel,
      listening: props.voiceListeningLabel,
      speaking: props.voiceSpeakingLabel,
      ended: props.voiceEndedLabel,
      unavailable: props.voiceUnavailableLabel,
      error: props.voiceErrorLabel,
    });
    // What the region says: the words for each state the conversation moves
    // to, set before it is drawn so they are there when the state is.
    // Nothing for the state it is first drawn in: nothing changed.
    const said = ref("");
    watch(
      () => props.voiceState,
      (to, from) => {
        said.value = aiVoiceSaid(from, to, words());
      },
    );
    return () => {
      const { class: className, ...rest } = withoutModelAttributes(attrs);
      const question = (props.modelValue ?? "").trim();
      const canSend = !props.disabled && question.length > 0;
      const voice = aiVoice(props.voiceState, props.disabled, words());
      const scope = { density: density.value, asChild: true };
      // A kiosk's sizes are touch's, drawn larger.
      const own = density.value === "compact" ? density.value : "touch";
      return h(KozmosDensityScope, scope, () => [
        h(
          "form",
          {
            class: cn(AI_INPUT_BAR_CLASS[own], normalizeClass(className)),
            onSubmit: (event: Event) => {
              event.preventDefault();
              if (canSend) emit("submit", question);
            },
            ...rest,
          },
          [
            h("div", { class: aiInputBarFieldClass(props.disabled) }, [
              h("input", {
                "aria-label": props.inputLabel,
                class: AI_INPUT_BAR_INPUT_CLASS,
                disabled: props.disabled,
                onInput: model.onInput,
                onChange: model.onChange,
                placeholder:
                  (voiceOn() &&
                    aiVoicePlaceholder(props.voiceState, words())) ||
                  props.placeholder,
                ref: setInput,
                type: "text",
                value: model.value(),
              }),
              slots.trailing?.(),
            ]),
            voiceOn()
              ? [
                  // Beside the field, not in it: a microphone in the field
                  // reads as typing by voice, the keyboard's own job. One
                  // element through every state, never `disabled`, so focus
                  // stays on it: unavailable is aria-disabled and inert.
                  h(
                    "button",
                    {
                      "aria-disabled": voice.unavailable || undefined,
                      "aria-label": voice.name,
                      class: voice.className,
                      onClick: () => {
                        if (voice.unavailable) return;
                        if (voice.live) emit("voiceEnd");
                        else emit("voiceStart");
                      },
                      ...styleAttribute(
                        voice.emotion && emotionSurfaceVariables(voice.emotion),
                      ),
                      // A button in a form submits it unless it says not.
                      type: "button",
                    },
                    [voiceMark(voice.mark)],
                  ),
                  // In the page from the start, so a change is read; polite,
                  // so it never cuts off what is being read.
                  h(
                    "span",
                    {
                      "aria-live": "polite",
                      class: AI_INPUT_BAR_STATUS_CLASS,
                      role: "status",
                    },
                    said.value,
                  ),
                ]
              : null,
            h(
              KozmosIconButton,
              {
                "aria-label": props.sendLabel,
                variant: "default",
                class: AI_INPUT_BAR_SEND_CLASS,
                size: AI_INPUT_BAR_SEND_SIZE[own],
                disabled: !canSend,
                type: "submit",
              },
              () =>
                h(Send01, {
                  "aria-hidden": "true",
                  class: AI_INPUT_BAR_ICON_CLASS,
                }),
            ),
          ],
        ),
      ]);
    };
  },
});
