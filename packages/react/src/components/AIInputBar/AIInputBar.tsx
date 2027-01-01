import React from "react";
import { IconButton } from "../IconButton/IconButton";
import {
  Microphone01,
  MicrophoneOff01,
  Send01,
  VolumeMax,
} from "@kozmos-ds/icons";
import { cn } from "../../utils";
import { emotionSurfaceProperties } from "../../utils/emotion";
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
  type AIVoiceMark,
} from "../../recipes/ai-input-bar";
import { SpinnerArc } from "../Spinner/SpinnerArc";
import { DensityScope } from "../../theme/DensityScope";
import { useAssistantDensity } from "../../theme/assistant-density";
import type { AIVoiceState } from "@kozmos-ds/product-contracts";

// The voice state is a shared contract (`@kozmos-ds/product-contracts`), so
// Vue's AIInputBar names the same type; React re-exports it unchanged.
export type { AIVoiceState };

export interface AIInputBarProps extends Omit<
  React.FormHTMLAttributes<HTMLFormElement>,
  "onSubmit"
> {
  value: string;
  onValueChange: (value: string) => void;
  /** Called with the trimmed text. Never called with an empty string. */
  onSubmit: (value: string) => void;
  placeholder?: string;
  sendLabel?: string;
  inputLabel?: string;
  /**
   * Offline (Story 3 AC1), for one. The field shows it as well as the send
   * button: until row 59 only the button did, and the field looked ready to
   * type into. `trailing` is the product's, so disable it with the same flag.
   * The microphone shows as unavailable, unless a conversation is live: that
   * one can always be ended.
   */
  disabled?: boolean;
  /**
   * How large its controls are (GAP-500). Left out, the bar is its
   * AICompanionPanel's, and touch outside one, whatever the page is: 44, as
   * the SDK draws it. A desktop product may ask for `compact`: a field, a
   * microphone and a send of 40 in a slimmer bar. `inherit` follows the page,
   * or the DensityScope it is in.
   */
  density?: "touch" | "compact" | "inherit";
  /** Inside the field, at its end: a control of the product's own. */
  trailing?: React.ReactNode;
  /**
   * The text field itself, for a product that has to put focus there — when
   * the assistant opens, after a send, after an error. The component's own
   * ref stays the form's: moving it would break every caller holding one.
   */
  inputRef?: React.Ref<HTMLInputElement>;
  /**
   * A spoken conversation, the assistant answering aloud (decision 22).
   * Passing this draws a microphone between the field and send; a product
   * with no voice model — an App Clip, PointrExpress — leaves it out, and
   * there is none. Called when the visitor presses it to start one: ask for
   * the microphone, connect the voice model, and move `voiceState` along.
   * Kozmos draws the control and announces it; it never records or plays.
   */
  onVoiceStart?: () => void;
  /**
   * Called when the visitor ends the conversation, pressing the microphone
   * while it connects, listens or speaks: close the connection and set
   * `voiceState` back to `idle`.
   */
  onVoiceEnd?: () => void;
  /** Where the conversation is: the product's to keep. `idle` by default. */
  voiceState?: AIVoiceState;
  /** The microphone's name while a press starts a conversation. */
  voiceStartLabel?: string;
  /** Its name while a press ends one. */
  voiceEndLabel?: string;
  /**
   * Announced as the conversation starts to connect, and shown in the empty
   * field while it does. Every voice label is English by default — the
   * product has the language — and an empty string leaves its announcement
   * out.
   */
  voiceConnectingLabel?: string;
  /** Announced, and shown in the empty field, when it is the visitor's turn. */
  voiceListeningLabel?: string;
  /** Announced, and shown in the empty field, while the assistant speaks. */
  voiceSpeakingLabel?: string;
  /** Announced when a live conversation goes back to `idle`. */
  voiceEndedLabel?: string;
  /**
   * Announced when voice becomes unavailable, and the microphone's name while
   * it is (the start label, if this is empty).
   */
  voiceUnavailableLabel?: string;
  /** Announced when the conversation fails to start, or drops. */
  voiceErrorLabel?: string;
}

/** The microphone's mark: silent, since the button's name says it all. */
const voiceMark = (mark: AIVoiceMark) => {
  if (mark === "spinner")
    return (
      <SpinnerArc
        className={AI_INPUT_BAR_ICON_CLASS}
        size={AI_INPUT_BAR_SPINNER_SIZE}
      />
    );
  const Mark =
    mark === "speaker"
      ? VolumeMax
      : mark === "struck"
        ? MicrophoneOff01
        : Microphone01;
  return <Mark aria-hidden="true" className={AI_INPUT_BAR_ICON_CLASS} />;
};

/**
 * Text in, question out.
 *
 * A form rather than an input and a button, so Enter submits the way every
 * other field on the platform does. Typing by voice is the keyboard's own
 * microphone, which Kozmos leaves alone (decision 21). What it does draw,
 * when the product has a voice model, is the microphone that starts a spoken
 * conversation (decision 22) — its states, its names and what it announces.
 * The model, the audio and the permissions are the product's.
 */
const AIInputBar = React.forwardRef<HTMLFormElement, AIInputBarProps>(
  (
    {
      className,
      value,
      onValueChange,
      onSubmit,
      placeholder = "Ask anything",
      sendLabel = "Send",
      inputLabel = "Ask the assistant",
      disabled,
      density: asked,
      trailing,
      inputRef,
      onVoiceStart,
      onVoiceEnd,
      voiceState = "idle",
      voiceStartLabel = "Start voice conversation",
      voiceEndLabel = "End voice conversation",
      voiceConnectingLabel = "Connecting…",
      voiceListeningLabel = "Listening…",
      voiceSpeakingLabel = "Assistant is speaking…",
      voiceEndedLabel = "Voice conversation ended",
      voiceUnavailableLabel = "Voice conversation unavailable",
      voiceErrorLabel = "Voice conversation failed. Try again.",
      ...props
    },
    ref,
  ) => {
    const density = useAssistantDensity(asked);
    // A kiosk's sizes are touch's, drawn larger.
    const own = density === "compact" ? density : "touch";
    const trimmed = value.trim();
    const canSend = !disabled && trimmed.length > 0;

    const voiceOn = Boolean(onVoiceStart);
    const words = {
      start: voiceStartLabel,
      end: voiceEndLabel,
      connecting: voiceConnectingLabel,
      listening: voiceListeningLabel,
      speaking: voiceSpeakingLabel,
      ended: voiceEndedLabel,
      unavailable: voiceUnavailableLabel,
      error: voiceErrorLabel,
    };
    const voice = aiVoice(voiceState, disabled, words);
    // What the region says: the words for each state the conversation moves
    // to, set as it renders so they are there when the state is. Nothing for
    // the state it is first drawn in: nothing changed.
    const [said, setSaid] = React.useState({ state: voiceState, words: "" });
    if (said.state !== voiceState)
      setSaid({
        state: voiceState,
        words: aiVoiceSaid(said.state, voiceState, words),
      });

    return (
      // The SDK's geometry under any density (decision 89): a compact
      // ThemeProvider leaves the bar touch, its 44 send included, unless the
      // product asks (GAP-500).
      <DensityScope density={density} asChild>
        <form
          className={cn(AI_INPUT_BAR_CLASS[own], className)}
          onSubmit={(event) => {
            event.preventDefault();
            if (!canSend) return;
            onSubmit(trimmed);
          }}
          ref={ref}
          {...props}
        >
          <div className={aiInputBarFieldClass(disabled)}>
            <input
              aria-label={inputLabel}
              className={AI_INPUT_BAR_INPUT_CLASS}
              disabled={disabled}
              onChange={(event) => onValueChange(event.target.value)}
              placeholder={
                (voiceOn && aiVoicePlaceholder(voiceState, words)) ||
                placeholder
              }
              ref={inputRef}
              type="text"
              value={value}
            />
            {trailing}
          </div>
          {voiceOn && (
            <>
              {/* Beside the field, not in it: a microphone in the field reads
                as typing by voice, the keyboard's own job. The name is what
                a press does, so there is no aria-pressed — a toggle's name
                must not change with its state. One element through every
                state, never `disabled`, so focus stays on it: unavailable is
                aria-disabled, found by the keyboard and inert. */}
              <button
                aria-disabled={voice.unavailable || undefined}
                aria-label={voice.name}
                className={voice.className}
                onClick={() => {
                  if (voice.unavailable) return;
                  if (voice.live) onVoiceEnd?.();
                  else onVoiceStart?.();
                }}
                style={voice.emotion && emotionSurfaceProperties(voice.emotion)}
                // Inside a form a button submits it unless it says otherwise,
                // and the draft in the field would go with it.
                type="button"
              >
                {voiceMark(voice.mark)}
              </button>
              {/* In the page from the start, so a change is read: a region
                that arrives with its words often is not. Polite — a change
                of state never cuts off what is being read. */}
              <span
                aria-live="polite"
                className={AI_INPUT_BAR_STATUS_CLASS}
                role="status"
              >
                {said.words}
              </span>
            </>
          )}
          <IconButton
            aria-label={sendLabel}
            variant="default"
            className={AI_INPUT_BAR_SEND_CLASS}
            disabled={!canSend}
            size={AI_INPUT_BAR_SEND_SIZE[own]}
            type="submit"
          >
            <Send01 aria-hidden="true" className={AI_INPUT_BAR_ICON_CLASS} />
          </IconButton>
        </form>
      </DensityScope>
    );
  },
);
AIInputBar.displayName = "AIInputBar";

export { AIInputBar };
