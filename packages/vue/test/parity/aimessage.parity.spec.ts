// @vitest-environment jsdom
import { describe, expect, it } from "vitest";
import * as KozmosReact from "@kozmos-ds/react";
import { createCommentVNode, h } from "vue";
import { KozmosActionCard, KozmosAIMessage } from "../../src/index";
import { FRAMEWORKS, mountIn } from "./in-each";
import { e, serverBoth, useOverlayPage } from "./overlays";

/**
 * AIMessage in both: its three stories are drawn from their args by
 * stories.parity.spec.ts; here, on a server, each state React's tests draw
 * (AIMessage.test.tsx) and what a Vue slot can hold that a React node
 * cannot, and, mounted, a turn moving through its states. Its dots rest
 * under reduced motion by owned CSS both draw (`kozmos-ai-message-dot`),
 * which React's test reads from the stylesheet.
 */
type Status = "complete" | "streaming" | "timedOut";
interface Props {
  status?: Status;
  streamingLabel?: string;
  timedOutLabel?: string;
  speakerLabel?: string;
  words?: string;
  card?: string;
  replay?: string;
  className?: string;
  id?: string;
}
const reactMessage = ({ words, card, replay, ...props }: Props) =>
  e(
    KozmosReact.AIMessage,
    {
      ...props,
      actionCard:
        card && e(KozmosReact.ActionCard, { title: "1 result" }, card),
      trailing: replay && e("button", { type: "button" }, replay),
    } as never,
    words,
  );
const vueMessage = ({ words, card, replay, className, ...props }: Props) =>
  h(
    KozmosAIMessage,
    { ...props, ...(className ? { class: className } : {}) } as never,
    {
      ...(words === undefined ? {} : { default: () => words }),
      ...(card
        ? {
            actionCard: () =>
              h(KozmosActionCard, null, {
                title: () => "1 result",
                default: () => card,
              }),
          }
        : {}),
      ...(replay
        ? { trailing: () => h("button", { type: "button" }, replay) }
        : {}),
    } as never,
  );

useOverlayPage();

describe("KozmosAIMessage draws what React's AIMessage draws", () => {
  const drawings: Record<string, [Props, string]> = {
    "an acknowledgement beside its dots, not instead of it": [
      { status: "streaming", words: "Looking through this building…" },
      "Assistant is replying",
    ],
    "the dots alone, before the first word": [
      { status: "streaming" },
      "kozmos-ai-message-dot",
    ],
    "a turn that timed out, in words": [
      { status: "timedOut" },
      "The assistant did not reply in time.",
    ],
    "a turn that timed out with a reply begun, which it keeps": [
      { status: "timedOut", words: "The closest" },
      "The closest",
    ],
    "a card under the bubble and a replay beside it": [
      { words: "Found it", card: "rows", replay: "Listen" },
      "1 result",
    ],
    "the product's words": [
      {
        status: "streaming",
        speakerLabel: "Der Assistent sagte",
        streamingLabel: "Der Assistent antwortet",
        words: "Einen Moment",
      },
      "Der Assistent antwortet",
    ],
    "the product's words for a reply that never came": [
      { status: "timedOut", timedOutLabel: "Keine Antwort." },
      "Keine Antwort.",
    ],
    "no speaker, where everyone can see who it is": [
      { speakerLabel: "", words: "Der Aufzug ist hinter Ihnen." },
      "Der Aufzug ist hinter Ihnen.",
    ],
    "a complete turn with nothing in it": [{}, "Assistant said"],
    "its class and attributes, the root's": [
      { words: "Hi", className: "gap-4", id: "turn" },
      "gap-4",
    ],
  };
  for (const [name, [props, holds]] of Object.entries(drawings))
    it(name, async () => {
      const { react, vue } = await serverBoth(reactMessage(props), () =>
        vueMessage(props),
      );
      expect(react).toContain(holds);
      expect(vue).toBe(react);
    });

  it("says it timed out for a slot that draws nothing yet, as React's with none", async () => {
    const { react } = await serverBoth(
      reactMessage({ status: "timedOut" }),
      () => vueMessage({ status: "timedOut" }),
    );
    for (const nothing of [
      // What `v-if` leaves in a slot while it is false, what `{{ words }}`
      // draws while `words` is undefined, and what it draws then in a template
      // that fills another slot too.
      () => [createCommentVNode("v-if")],
      () => "",
      () => " ",
    ])
      expect(
        (
          await serverBoth(reactMessage({}), () =>
            h(KozmosAIMessage, { status: "timedOut" }, nothing as never),
          )
        ).vue,
      ).toBe(react);
  });
});

describe.each(FRAMEWORKS)("%s's assistant turn", (framework) => {
  it("names the speaker first, on every turn, and keeps its bubble through every state", async () => {
    const app = await mountIn<Props>(
      framework,
      { react: reactMessage, vue: vueMessage },
      { status: "streaming", words: "Looking through this building…" },
    );
    const bubble = document.querySelector("[data-status] .rounded-container")!;
    expect(bubble.textContent).toBe(
      "Assistant said Assistant is replyingLooking through this building…",
    );
    await app.set({ words: "Looking through this building… Found it." });
    await app.set({ status: "complete" });
    expect(bubble.isConnected).toBe(true);
    expect(bubble.textContent).toBe(
      "Assistant said Looking through this building… Found it.",
    );
    await app.set({ status: "timedOut", words: undefined });
    expect(bubble.isConnected).toBe(true);
    expect(bubble.textContent).toBe(
      "Assistant said The assistant did not reply in time.",
    );
    expect(
      document.querySelector("[data-status]")!.getAttribute("data-status"),
    ).toBe("timedOut");
  });
});
