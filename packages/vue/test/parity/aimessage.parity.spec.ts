// @vitest-environment jsdom
import { describe, expect, it } from "vitest";
import * as KozmosReact from "@kozmos-ds/react";
import { createCommentVNode, h } from "vue";
import {
  KozmosActionCard,
  KozmosAIMessage,
  KozmosList,
  KozmosListItem,
} from "../../src/index";
import * as ReactStories from "../../../react/src/components/AIMessage/AIMessage.stories";
import * as VueStories from "../../src/components/AIMessage/AIMessage.stories";
import { FRAMEWORKS, mountIn } from "./in-each";
import { e, serverBoth, useOverlayPage } from "./overlays";

/**
 * AIMessage in both: its three stories are drawn from their args by
 * stories.parity.spec.ts; here, on a server, each state React's tests draw
 * (AIMessage.test.tsx) and what a Vue slot can hold that a React node
 * cannot, and, mounted, a turn moving through its states. What it is doing
 * rests under reduced motion by owned CSS both draw (`kozmos-ai-activity`),
 * which React's test reads from the stylesheet.
 */
type Status = "complete" | "streaming" | "timedOut";
interface Props {
  status?: Status;
  activity?: string;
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
  // Each with what it draws, and what it does not.
  const drawings: Record<string, [Props, string, string?]> = {
    "what it is doing, before the first word": [
      { status: "streaming", activity: "Looking through this building" },
      '<span class="kozmos-ai-activity">\n          "Looking through this building"',
    ],
    "Thinking, where the app says nothing": [
      { status: "streaming" },
      '<span aria-hidden="true" class="kozmos-ai-activity">\n          "Thinking"',
    ],
    "the words alone, once one is here": [
      {
        status: "streaming",
        activity: "Looking through this building",
        words: "The closest",
      },
      '" The closest"',
      "kozmos-ai-activity",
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
  for (const [name, [props, holds, lacks]] of Object.entries(drawings))
    it(name, async () => {
      const { react, vue } = await serverBoth(reactMessage(props), () =>
        vueMessage(props),
      );
      expect(react).toContain(holds);
      if (lacks) expect(react).not.toContain(lacks);
      expect(vue).toBe(react);
    });

  it("Steps: a numbered list in the reply, as React's story draws it (GAP-502)", async () => {
    const { react, vue } = await serverBoth(
      e(ReactStories.Steps.render as never),
      () => h(VueStories.Steps.render!({}, {} as never) as never),
    );
    expect(react).toContain('<ol class="kozmos-text-list');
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
  // GAP-502: the thread is a polite log, which says what is added to it. A
  // step drawn again, or a list made anew, would be said again from its first.
  it("only adds to a list that arrives line by line", async () => {
    interface Steps {
      steps: string[];
      status: "streaming" | "complete";
    }
    const app = await mountIn<Steps>(
      framework,
      {
        react: ({ steps, status }) =>
          e(
            KozmosReact.AIMessage,
            { status },
            "To book a desk:",
            e(
              KozmosReact.List,
              { marker: "number" },
              steps.map((step, i) => e(KozmosReact.ListItem, { key: i }, step)),
            ),
          ),
        vue: ({ steps, status }) =>
          h(KozmosAIMessage, { status }, () => [
            "To book a desk:",
            h(KozmosList, { marker: "number" }, () =>
              steps.map((step, i) => h(KozmosListItem, { key: i }, () => step)),
            ),
          ]),
      },
      { steps: ["Open"], status: "streaming" },
    );
    const list = document.querySelector("ol")!;
    const first = list.firstElementChild!;
    const seen: string[] = [];
    const watch = new MutationObserver((changes) => {
      for (const { addedNodes, removedNodes, target, type } of changes) {
        if (type === "characterData") seen.push(`grew: ${target.textContent}`);
        for (const node of addedNodes) seen.push(`added: ${node.textContent}`);
        for (const node of removedNodes)
          seen.push(`removed: ${node.textContent}`);
      }
    });
    watch.observe(list, {
      characterData: true,
      childList: true,
      subtree: true,
    });
    await app.set({ steps: ["Open the map."] });
    await app.set({ steps: ["Open the map.", "Choose a desk."] });
    await app.set({ status: "complete" });
    watch.disconnect();
    expect(seen).toEqual(["grew: Open the map.", "added: Choose a desk."]);
    expect(document.querySelector("ol")).toBe(list);
    expect(list.firstElementChild).toBe(first);
  });

  it("names the speaker first, on every turn, and keeps its bubble through every state", async () => {
    const app = await mountIn<Props>(
      framework,
      { react: reactMessage, vue: vueMessage },
      { status: "streaming", activity: "Looking through this building" },
    );
    const bubble = document.querySelector("[data-status] .rounded-container")!;
    expect(bubble.textContent).toBe(
      "Assistant said Assistant is replying Looking through this building",
    );
    await app.set({ words: "Found" });
    expect(bubble.textContent).toBe(
      "Assistant said Assistant is replying Found",
    );
    await app.set({ status: "complete", words: "Found it." });
    expect(bubble.isConnected).toBe(true);
    expect(bubble.textContent).toBe("Assistant said Found it.");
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
