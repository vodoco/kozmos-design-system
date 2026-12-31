// @vitest-environment jsdom
import { describe, expect, it, vi } from "vitest";
import * as KozmosReact from "@kozmos-ds/react";
import type { AIVoiceState } from "@kozmos-ds/product-contracts";
import { h, ref } from "vue";
import { KozmosAIInputBar } from "../../src/index";
import { FRAMEWORKS, mountIn, type Each } from "./in-each";
import { button, e, serverBoth, useOverlayPage } from "./overlays";

/**
 * AIInputBar in both. Each state its stories draw, on a server
 * (story-renders.parity.spec.ts draws each story itself, mounted); then
 * React's own tests (AIInputBar.test.tsx), each run in React and in Vue:
 * what it sends, who it hands its field to, and a spoken conversation's
 * states, names and what it says (decision 22). Last, what is Vue's own:
 * `v-model` and its modifiers.
 */
interface Props {
  value: string;
  onValueChange?: (value: string) => void;
  onSubmit?: (value: string) => void;
  onVoiceStart?: () => void;
  onVoiceEnd?: () => void;
  onKeyDown?: () => void;
  voiceState?: AIVoiceState;
  disabled?: boolean;
  trailing?: string;
  className?: string;
  inputRef?: unknown;
  [label: string]: unknown;
}
const noop = () => {};
const reactBar = ({ trailing, ...props }: Props) =>
  e(KozmosReact.AIInputBar, {
    onSubmit: noop,
    onValueChange: noop,
    ...props,
    trailing: trailing && e("button", { type: "button" }, trailing),
  } as never);
const vueBar = ({
  value,
  onValueChange,
  onKeyDown,
  trailing,
  className,
  onVoiceStart,
  ...props
}: Props) =>
  h(
    KozmosAIInputBar,
    {
      ...props,
      // Listened for or left out, as a template's `v-on` does: Vue draws
      // nothing again for a listener whose value alone changes.
      ...(onVoiceStart ? { onVoiceStart } : {}),
      modelValue: value,
      ...(onValueChange ? { "onUpdate:modelValue": onValueChange } : {}),
      ...(onKeyDown ? { onKeydown: onKeyDown } : {}),
      ...(className ? { class: className } : {}),
    } as never,
    trailing
      ? { trailing: () => h("button", { type: "button" }, trailing) }
      : undefined,
  );
const STATES = [
  "idle",
  "connecting",
  "listening",
  "speaking",
  "unavailable",
  "error",
] as const;

useOverlayPage();

describe("KozmosAIInputBar draws what React's AIInputBar draws", () => {
  const voice = { onVoiceStart: noop, onVoiceEnd: noop };
  const drawings: Record<string, [Props, string]> = {
    "Default: an empty bar, its send disabled": [
      { value: "" },
      'placeholder="Ask anything"',
    ],
    "a question to send": [{ value: "Where is gate B4?" }, "Where is gate B4?"],
    "Disabled: the field and the button": [
      { value: "", disabled: true },
      "bg-disabled",
    ],
    "the product's words, and what stands in the field": [
      {
        value: "",
        placeholder: "Frag mich",
        sendLabel: "Senden",
        inputLabel: "Den Assistenten fragen",
        trailing: "Clear",
      },
      "Den Assistenten fragen",
    ],
    "its class and attributes, the form's": [
      {
        value: "",
        className: "px-2",
        "aria-label": "Assistant",
        role: "search",
      },
      'role="search"',
    ],
    "compact, with a microphone (GAP-500)": [
      { value: "ask", density: "compact", ...voice },
      'data-kozmos-density="compact"',
    ],
    "touch, asked for": [
      { value: "ask", density: "touch", ...voice },
      'data-kozmos-density="touch"',
    ],
    "the density around it, where there is none": [
      { value: "ask", density: "inherit" },
      'data-kozmos-density="touch"',
    ],
    "no microphone for a state alone": [
      { value: "", voiceState: "listening" },
      "Ask anything",
    ],
    ...Object.fromEntries(
      STATES.flatMap((voiceState) =>
        [false, true].map((disabled) => [
          `Voice ${voiceState}${disabled ? ", offline" : ""}`,
          [{ value: "", voiceState, disabled, ...voice }, 'role="status"'],
        ]),
      ),
    ),
  };
  for (const [name, [props, holds]] of Object.entries(drawings))
    it(name, async () => {
      const { react, vue } = await serverBoth(reactBar(props), () =>
        vueBar(props),
      );
      expect(react).toContain(holds);
      expect(vue).toBe(react);
    });
});

const input = () => document.querySelector("input")!;
const form = () => document.querySelector("form")!;
const status = () => document.querySelector('[role="status"]');
/** The microphone: the one button beside the field and send. */
const microphone = (name: string) => {
  const found = button(name);
  expect(found, `no button named "${name}"`).toBeDefined();
  return found!;
};

describe.each(FRAMEWORKS)("%s's bar", (framework) => {
  let app: Each<Props>;
  const open = async (props: Props) => {
    app = await mountIn<Props>(
      framework,
      { react: reactBar, vue: vueBar },
      props,
    );
  };
  const submits = () =>
    app.act(() =>
      form().dispatchEvent(
        new Event("submit", { bubbles: true, cancelable: true }),
      ),
    );

  it("submit never sends an empty or whitespace-only question, and trims what it does send", async () => {
    const onSubmit = vi.fn();
    await open({ value: "   ", onSubmit });
    expect(button("Send")!.disabled).toBe(true);
    await submits();
    expect(onSubmit).not.toHaveBeenCalled();
    await app.set({ value: "  where is a quiet desk  " });
    expect(button("Send")!.disabled).toBe(false);
    await submits();
    expect(onSubmit.mock.calls).toEqual([["where is a quiet desk"]]);
    await app.set({ disabled: true });
    await submits();
    expect(onSubmit, "offline").toHaveBeenCalledTimes(1);
  });

  it("submit never leaves the page: the form's own is prevented, empty or not", async () => {
    await open({ value: "" });
    for (const value of ["", "ask"]) {
      await app.set({ value });
      const event = new Event("submit", { bubbles: true, cancelable: true });
      await app.act(() => form().dispatchEvent(event));
      expect(event.defaultPrevented, `"${value}"`).toBe(true);
    }
  });

  it("hears each keystroke, and shows what its product holds", async () => {
    const heard: string[] = [];
    await open({ value: "", onValueChange: (value) => heard.push(value) });
    // Typed: the text a keystroke leaves, set as the browser sets it.
    const type = (text: string) =>
      app.act(() => {
        Object.getOwnPropertyDescriptor(
          HTMLInputElement.prototype,
          "value",
        )!.set!.call(input(), text);
        input().dispatchEvent(new Event("input", { bubbles: true }));
      });
    await type("w");
    expect(heard).toEqual(["w"]);
    // Refused: the product kept its own.
    expect(input().value).toBe("");
    await app.set({ value: "where" });
    expect(input().value).toBe("where");
    // Sent, and cleared by the product.
    await app.set({ value: "" });
    expect(input().value).toBe("");
  });

  it("hands its field to a function and to { current }, once, and takes it back as it goes", async () => {
    const called: (Element | null)[] = [];
    const held = { current: null as HTMLInputElement | null };
    await open({
      value: "",
      inputRef: (node: Element | null) => void called.push(node),
    });
    const field = input();
    await app.set({ value: "ask" });
    expect(called).toEqual([field]);
    await app.set({ inputRef: held });
    expect(called).toEqual([field, null]);
    held.current!.focus();
    expect(document.activeElement).toBe(field);
    await app.unmount();
    expect(held.current).toBeNull();
  });

  it("draws a microphone only while its product can start a conversation", async () => {
    await open({ value: "" });
    expect(document.querySelectorAll("button")).toHaveLength(1);
    // A state alone turns nothing on: a press would have nothing to do.
    await app.set({ voiceState: "listening" });
    expect(document.querySelectorAll("button")).toHaveLength(1);
    expect(status()).toBeNull();
    await app.set({ voiceState: "idle", onVoiceStart: noop });
    const mic = microphone("Start voice conversation");
    expect(input().parentElement!.contains(mic), "beside the field").toBe(
      false,
    );
    expect([...document.querySelectorAll("button")]).toEqual([
      mic,
      button("Send"),
    ]);
  });

  it("voiceStart and voiceEnd start and end the conversation, and never send the question", async () => {
    const onVoiceStart = vi.fn();
    const onVoiceEnd = vi.fn();
    const onSubmit = vi.fn();
    await open({
      value: "where is gate b4",
      onSubmit,
      onVoiceEnd,
      onVoiceStart,
    });
    const presses = (name: string) => app.act(() => microphone(name).click());
    await presses("Start voice conversation");
    expect(onVoiceStart).toHaveBeenCalledTimes(1);
    for (const voiceState of ["connecting", "listening", "speaking"] as const) {
      await app.set({ voiceState });
      await presses("End voice conversation");
    }
    expect(onVoiceEnd).toHaveBeenCalledTimes(3);
    await app.set({ voiceState: "error" });
    await presses("Start voice conversation");
    expect(onVoiceStart, "after a failure").toHaveBeenCalledTimes(2);
    expect(onSubmit).not.toHaveBeenCalled();
  });

  it("names the microphone for what a press does, never as a pressed toggle, in the product's words", async () => {
    await open({ value: "", onVoiceStart: noop, onVoiceEnd: noop });
    const names: Record<AIVoiceState, string> = {
      idle: "Start voice conversation",
      connecting: "End voice conversation",
      listening: "End voice conversation",
      speaking: "End voice conversation",
      unavailable: "Voice conversation unavailable",
      error: "Start voice conversation",
    };
    for (const voiceState of STATES) {
      await app.set({ voiceState });
      expect(microphone(names[voiceState]).hasAttribute("aria-pressed")).toBe(
        false,
      );
    }
    await app.set({
      voiceState: "speaking",
      voiceEndLabel: "Sprachgespräch beenden",
    });
    microphone("Sprachgespräch beenden");
    // Blanking the unavailable words leaves the control a name all the same.
    await app.set({ voiceState: "unavailable", voiceUnavailableLabel: "" });
    expect(
      microphone("Start voice conversation").getAttribute("aria-disabled"),
    ).toBe("true");
  });

  it("says each change of state, politely, through one region, each once", async () => {
    await open({ value: "", onVoiceStart: noop, onVoiceEnd: noop });
    const region = status()!;
    expect(region.getAttribute("aria-live")).toBe("polite");
    expect(region.textContent).toBe("");
    const changes: string[] = [];
    const observer = new MutationObserver(() =>
      changes.push(region.textContent!),
    );
    observer.observe(region, {
      childList: true,
      characterData: true,
      subtree: true,
    });
    const said: [AIVoiceState, string][] = [
      ["connecting", "Connecting…"],
      ["listening", "Listening…"],
      ["speaking", "Assistant is speaking…"],
      ["listening", "Listening…"],
      ["idle", "Voice conversation ended"],
      ["error", "Voice conversation failed. Try again."],
      ["unavailable", "Voice conversation unavailable"],
      ["idle", ""],
    ];
    for (const [voiceState, words] of said) {
      await app.set({ voiceState });
      // The words are there when the state is, in the region there was.
      expect(status()).toBe(region);
      expect(region.textContent, `after "${voiceState}"`).toBe(words);
      // A render of the same state says nothing again.
      await app.set({ value: `after ${voiceState}` });
    }
    observer.disconnect();
    expect(changes).toEqual(said.map(([, words]) => words));
  });

  it("says nothing for the state it is first drawn in, and leaves out what the product blanks", async () => {
    for (const voiceState of ["listening", "unavailable", "error"] as const) {
      await open({ value: "", onVoiceStart: noop, voiceState });
      expect(status()!.textContent, voiceState).toBe("");
    }
    await open({
      value: "",
      onVoiceStart: noop,
      voiceConnectingLabel: "",
      voiceListeningLabel: "Ich höre zu…",
      voiceEndedLabel: "Sprachgespräch beendet",
    });
    for (const [voiceState, words] of [
      ["connecting", ""],
      ["listening", "Ich höre zu…"],
      ["idle", "Sprachgespräch beendet"],
    ] as const) {
      await app.set({ voiceState });
      expect(status()!.textContent, voiceState).toBe(words);
    }
  });

  it("keeps an unavailable microphone in reach, and does nothing when it is pressed", async () => {
    const onVoiceStart = vi.fn();
    const onVoiceEnd = vi.fn();
    await open({
      value: "",
      onVoiceStart,
      onVoiceEnd,
      voiceState: "unavailable",
    });
    const mic = microphone("Voice conversation unavailable");
    expect(mic.getAttribute("aria-disabled")).toBe("true");
    expect(mic.disabled).toBe(false);
    mic.focus();
    expect(document.activeElement).toBe(mic);
    await app.act(() => mic.click());
    expect(onVoiceStart).not.toHaveBeenCalled();
    expect(onVoiceEnd).not.toHaveBeenCalled();
  });

  it("keeps focus on the one microphone through every change of state", async () => {
    await open({ value: "", onVoiceStart: noop, onVoiceEnd: noop });
    const mic = microphone("Start voice conversation");
    mic.focus();
    for (const voiceState of [...STATES.slice(1), "idle"] as const) {
      await app.set({ voiceState });
      expect(document.activeElement, voiceState).toBe(mic);
    }
  });

  it("says the live state in the empty field, and gives the product's placeholder back after", async () => {
    const placeholder = "Ask about this building";
    await open({ value: "", onVoiceStart: noop, placeholder });
    const shown: [AIVoiceState, string][] = [
      ["connecting", "Connecting…"],
      ["listening", "Listening…"],
      ["speaking", "Assistant is speaking…"],
      ["unavailable", placeholder],
      ["error", placeholder],
      ["idle", placeholder],
    ];
    for (const [voiceState, words] of shown) {
      await app.set({ voiceState });
      expect(input().placeholder, voiceState).toBe(words);
    }
    await app.set({ voiceState: "listening", voiceListeningLabel: "" });
    expect(input().placeholder, "blanked").toBe(placeholder);
    await app.set({ voiceListeningLabel: "Listening…" });
    expect(input().placeholder).toBe("Listening…");
    await app.set({ onVoiceStart: undefined });
    expect(input().placeholder, "no microphone").toBe(placeholder);
  });

  it("offline, shows a microphone not in use as unavailable, and lets one in use be ended", async () => {
    const onVoiceStart = vi.fn();
    const onVoiceEnd = vi.fn();
    await open({ value: "", disabled: true, onVoiceStart, onVoiceEnd });
    await app.act(() => microphone("Voice conversation unavailable").click());
    expect(onVoiceStart).not.toHaveBeenCalled();
    await app.set({ voiceState: "listening" });
    const mic = microphone("End voice conversation");
    expect(mic.hasAttribute("aria-disabled")).toBe(false);
    await app.act(() => mic.click());
    expect(onVoiceEnd).toHaveBeenCalledTimes(1);
  });

  it("gives its form the app's listeners, for a key in the field too", async () => {
    const onKeyDown = vi.fn();
    await open({ value: "", onKeyDown });
    await app.act(() =>
      input().dispatchEvent(
        new KeyboardEvent("keydown", { key: "a", bubbles: true }),
      ),
    );
    expect(onKeyDown).toHaveBeenCalledTimes(1);
  });
});

describe("KozmosAIInputBar's own Vue", () => {
  const type = async (app: Each<object>, text: string) =>
    app.act(() => {
      input().value = text;
      input().dispatchEvent(new Event("input"));
    });

  it("update:modelValue is v-model: with .trim, a space being typed stays in the field", async () => {
    const question = ref("");
    const app = await mountIn(
      "Vue",
      {
        react: () => e("i"),
        vue: () =>
          h(KozmosAIInputBar, {
            modelValue: question.value,
            modelModifiers: { trim: true },
            "onUpdate:modelValue": (next: string) => {
              question.value = next;
            },
          } as never),
      },
      {},
    );
    await type(app, "where ");
    expect(question.value).toBe("where");
    expect(input().value).toBe("where ");
    // The modifiers are v-model's, not the form's.
    expect(form().getAttributeNames().sort()).toEqual([
      "class",
      "data-kozmos-density",
    ]);
  });

  it("tells its app what is typed, asked, started and ended, by the events its types name", async () => {
    const heard: [string, string?][] = [];
    const question = ref("");
    const voiceState = ref<AIVoiceState>("idle");
    const app = await mountIn(
      "Vue",
      {
        react: () => e("i"),
        vue: () =>
          h(KozmosAIInputBar, {
            modelValue: question.value,
            voiceState: voiceState.value,
            "onUpdate:modelValue": (next) => {
              heard.push(["update:modelValue", next]);
              question.value = next;
            },
            onSubmit: (asked) => heard.push(["submit", asked]),
            onVoiceStart: () => {
              heard.push(["voiceStart"]);
              voiceState.value = "listening";
            },
            onVoiceEnd: () => {
              heard.push(["voiceEnd"]);
              voiceState.value = "idle";
            },
          }),
      },
      {},
    );
    await type(app, " where ");
    await app.act(() => button("Send")!.click());
    await app.act(() => microphone("Start voice conversation").click());
    await app.act(() => microphone("End voice conversation").click());
    expect(heard).toEqual([
      ["update:modelValue", " where "],
      ["submit", "where"],
      ["voiceStart"],
      ["voiceEnd"],
    ]);
  });

  it("hands its field to a Vue ref", async () => {
    const field = ref<HTMLInputElement | null>(null);
    const app = await mountIn(
      "Vue",
      {
        react: () => e("i"),
        vue: () => h(KozmosAIInputBar, { modelValue: "", inputRef: field }),
      },
      {},
    );
    expect(field.value).toBe(input());
    await app.unmount();
    expect(field.value).toBeNull();
  });
});
