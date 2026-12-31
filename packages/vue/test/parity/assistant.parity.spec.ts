// @vitest-environment jsdom
import { afterEach, describe, expect, it, vi } from "vitest";
import * as KozmosReact from "@kozmos-ds/react";
import { createSSRApp, h, ref, type App } from "vue";
import { renderToString } from "vue/server-renderer";
import {
  KozmosActionCard,
  KozmosAICompanionPanel,
  KozmosAIInputBar,
  KozmosAIMessage,
  KozmosAIMessageList,
  KozmosThemeProvider,
  KozmosUserMessage,
} from "../../src/index";
import { button, e, serverBoth, settle, useOverlayPage } from "./overlays";

/**
 * The assistant whole, as a product builds it: AICompanionPanel round an
 * AIMessageList of UserMessage and AIMessage turns, an ActionCard and an
 * AIInputBar in a spoken conversation. Drawn on a server as React draws it,
 * then taken over in the browser: by the server's own elements, with no
 * mismatch, saying nothing again, and working from then on.
 */
useOverlayPage();
const noop = () => {};

const reactTree = e(
  KozmosReact.AICompanionPanel,
  { onClose: noop, open: true, banner: e("p", null, "Offline") } as never,
  e(
    KozmosReact.AIMessageList,
    null,
    e(KozmosReact.UserMessage, null, "Where is gate B4?"),
    e(
      KozmosReact.AIMessage,
      {
        actionCard: e(KozmosReact.ActionCard, { title: "1 result" }, "Gate B4"),
      } as never,
      "Straight ahead.",
    ),
    e(KozmosReact.AIMessage, { status: "streaming" }),
  ),
  e(KozmosReact.AIInputBar, {
    onSubmit: noop,
    onValueChange: noop,
    onVoiceStart: noop,
    value: "",
    voiceState: "listening",
  }),
);

const build = () => {
  const open = ref(true);
  const reply = ref("");
  const question = ref("");
  const voiceState = ref<"listening" | "idle">("listening");
  const tree = () =>
    h(
      KozmosAICompanionPanel,
      { open: open.value, onClose: () => (open.value = false) },
      {
        banner: () => h("p", "Offline"),
        default: () => [
          h(KozmosAIMessageList, null, () => [
            h(KozmosUserMessage, null, () => "Where is gate B4?"),
            h(KozmosAIMessage, null, {
              default: () => "Straight ahead.",
              actionCard: () =>
                h(KozmosActionCard, null, {
                  title: () => "1 result",
                  default: () => "Gate B4",
                }),
            }),
            h(KozmosAIMessage, { status: "streaming" }, () => reply.value),
          ]),
          h(KozmosAIInputBar, {
            modelValue: question.value,
            "onUpdate:modelValue": (next: string) => (question.value = next),
            onVoiceStart: noop,
            onVoiceEnd: () => (voiceState.value = "idle"),
            voiceState: voiceState.value,
          }),
        ],
      },
    );
  return { open, question, reply, tree };
};

describe("the assistant", () => {
  let app: App | undefined;
  afterEach(() => {
    app?.unmount();
    app = undefined;
    vi.restoreAllMocks();
  });

  it("is drawn on a server as React draws it", async () => {
    const { react, vue } = await serverBoth(reactTree, build().tree);
    expect(react).toContain('role="log"');
    expect(vue).toBe(react);
  });

  it("is taken over with no mismatch, by the elements it was drawn with, and works", async () => {
    const warn = vi.spyOn(console, "warn").mockImplementation(noop);
    const error = vi.spyOn(console, "error").mockImplementation(noop);
    const themed = (tree: () => ReturnType<typeof h>) =>
      createSSRApp({ render: () => h(KozmosThemeProvider, null, tree) });
    const host = document.body.appendChild(document.createElement("div"));
    host.innerHTML = await renderToString(themed(build().tree));
    const parts = () =>
      [
        '[role="region"]',
        '[role="log"]',
        '[role="log"] > :last-child',
        "form",
        "input",
        '[role="status"]',
      ].map((selector) => document.querySelector(selector));
    const drawn = parts();
    expect(drawn).not.toContain(null);
    const before = drawn[0]!.outerHTML;

    const { open, question, reply, tree } = build();
    app = themed(tree);
    app.mount(host);
    await settle();
    parts().forEach((part, at) => expect(part).toBe(drawn[at]));
    expect(drawn[0]!.outerHTML === before, "not drawn again").toBe(true);
    expect([...warn.mock.calls, ...error.mock.calls]).toEqual([]);

    // The reply grows in the bubble the server drew.
    reply.value = "Ten steps";
    await settle();
    expect(drawn[2]!.textContent).toContain("Ten steps");
    // The question is typed, and the conversation ended from its button.
    const input = drawn[4] as HTMLInputElement;
    input.value = "And B5?";
    input.dispatchEvent(new Event("input"));
    await settle();
    expect(question.value).toBe("And B5?");
    button("End voice conversation")!.click();
    await settle();
    expect(drawn[5]!.textContent).toBe("Voice conversation ended");
    button("Close assistant")!.click();
    await settle();
    expect(open.value).toBe(false);
    expect(document.querySelector('[role="region"]')).toBeNull();
    expect([...warn.mock.calls, ...error.mock.calls]).toEqual([]);
  });
});
