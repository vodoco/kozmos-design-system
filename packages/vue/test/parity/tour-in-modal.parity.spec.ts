// @vitest-environment jsdom
import { describe, expect, it } from "vitest";
import * as React from "react";
import { act } from "react";
import * as KozmosReact from "@kozmos-ds/react";
import { h, ref, type VNode } from "vue";
import {
  KozmosBackdrop,
  KozmosDialog,
  KozmosDialogContent,
  KozmosDialogDescription,
  KozmosDialogTitle,
  KozmosTourStep,
} from "../../src/index";
import {
  e,
  focused,
  key,
  mountReact,
  mountVue,
  press,
  settle,
  useOverlayPage,
} from "./overlays";

/**
 * GAP-298: a Backdrop or a TourStep drawn inside a native Dialog stays
 * inside the Dialog's layer, as React's inside React's Dialog. Bridged, each
 * was drawn by a React root of its own, outside the modal: Vue's Dialog then
 * took a press on either as outside (and closed), and its focus trap took
 * focus back from the step's card. Native, both join the one layering
 * module (`src/components/shared/layers.ts`): the Backdrop is drawn in the
 * Dialog's content, and the step's card opens a layer above the Dialog.
 * Each step is run in both frameworks and its outcome compared.
 */

type Part = "backdrop" | "tour step";

function reactTree(part: Part, heard: string[]) {
  function Tree() {
    const target = React.useRef<HTMLButtonElement>(null);
    const [open, setOpen] = React.useState(true);
    return e(
      KozmosReact.Dialog,
      {
        open: true,
        onOpenChange: (next: boolean) => heard.push(`dialog ${next}`),
      },
      e(
        KozmosReact.DialogContent,
        null,
        e(KozmosReact.DialogTitle, null, "Sites"),
        e(KozmosReact.DialogDescription, null, "Every site of this client."),
        e("button", { ref: target, type: "button" }, "Healthcare Center"),
        part === "backdrop"
          ? e(KozmosReact.Backdrop, { "data-part": "backdrop" })
          : e(KozmosReact.TourStep, {
              open,
              target,
              title: "Open a site",
              body: "Each site in this client is listed here.",
              onNext: () => heard.push("next"),
              onClose: () => {
                heard.push("close");
                setOpen(false);
              },
            }),
      ),
    );
  }
  return e(Tree);
}

function vueTree(part: Part, heard: string[]): () => VNode {
  const target = ref<HTMLButtonElement | null>(null);
  const open = ref(true);
  return () =>
    h(
      KozmosDialog,
      {
        open: true,
        "onUpdate:open": (next: boolean) => heard.push(`dialog ${next}`),
      },
      () =>
        h(KozmosDialogContent, null, () => [
          h(KozmosDialogTitle, null, () => "Sites"),
          h(KozmosDialogDescription, null, () => "Every site of this client."),
          h("button", { ref: target, type: "button" }, "Healthcare Center"),
          part === "backdrop"
            ? h(KozmosBackdrop, { "data-part": "backdrop" })
            : h(
                KozmosTourStep,
                {
                  open: open.value,
                  target: target.value,
                  onNext: () => heard.push("next"),
                  onClose: () => {
                    heard.push("close");
                    open.value = false;
                  },
                },
                {
                  title: () => "Open a site",
                  body: () => "Each site in this client is listed here.",
                },
              ),
        ]),
    );
}

/** Where things are, and what has focus. */
function state(heard: string[]) {
  const dialog = document.querySelector<HTMLElement>(
    "[role=dialog]:not(.kozmos-tour-step)",
  );
  const backdrop = document.querySelector(".kozmos-backdrop-layer");
  const card = document.querySelector(".kozmos-tour-step");
  return {
    dialog: !!dialog,
    backdropInDialog: !!backdrop && !!dialog?.contains(backdrop),
    card: !!card,
    focus: focused(),
    focusInCard: !!card && card.contains(document.activeElement),
    focusInDialog: !!dialog && dialog.contains(document.activeElement),
    heard: [...heard],
  };
}

async function inBoth(part: Part, steps: (() => void | Promise<void>)[]) {
  const seen = { react: [] as unknown[], vue: [] as unknown[] };
  for (const side of ["react", "vue"] as const) {
    const heard: string[] = [];
    if (side === "react") await mountReact(reactTree(part, heard));
    else await mountVue(vueTree(part, heard));
    await settle();
    await settle();
    seen[side].push(state(heard));
    for (const step of steps) {
      if (side === "react") await act(async () => void (await step()));
      else await step();
      await settle();
      await settle();
      seen[side].push(state(heard));
    }
  }
  return seen;
}

const pressOn = (selector: string) => () =>
  press(document.querySelector(selector)!);
/** Focus moved outside the card, as a press or Tab to the Dialog's button would. */
const focusDialogButton = () =>
  [...document.querySelectorAll<HTMLElement>("button")]
    .find((b) => b.textContent === "Healthcare Center")!
    .focus();

useOverlayPage();

describe("GAP-298: a Backdrop and a TourStep inside a native Dialog are inside its layer", () => {
  it("Backdrop: drawn in the Dialog's content; a press on it does not close the Dialog, and focus stays in it", async () => {
    const seen = await inBoth("backdrop", [
      pressOn(".kozmos-backdrop-layer"),
      () => key(document.activeElement ?? document.body, "Escape"),
    ]);
    expect(seen.react[0]).toMatchObject({
      dialog: true,
      backdropInDialog: true,
    });
    // A press on the scrim is inside the modal: it stays open.
    expect(seen.react[1]).toMatchObject({ dialog: true, heard: [] });
    // Escape still closes the Dialog: the scrim is no layer of its own.
    expect(seen.react[2]).toMatchObject({ heard: ["dialog false"] });
    expect(seen.vue).toEqual(seen.react);
  });

  it("TourStep: its cut-out in the Dialog's content, its card above it with focus; a press on either leaves both open; Escape closes the step first", async () => {
    const seen = await inBoth("tour step", [
      pressOn(".kozmos-tour-step-backdrop .kozmos-backdrop-scrim"),
      pressOn(".kozmos-tour-step-title"),
      () => key(document.activeElement ?? document.body, "Escape"),
    ]);
    expect(seen.react[0]).toMatchObject({
      dialog: true,
      backdropInDialog: true,
      card: true,
      focus: "Next",
      focusInCard: true,
      heard: [],
    });
    // A press on the dim, then on the card, closes neither.
    expect(seen.react[1]).toMatchObject({
      dialog: true,
      card: true,
      heard: [],
    });
    expect(seen.react[2]).toMatchObject({
      dialog: true,
      card: true,
      focusInCard: true,
      heard: [],
    });
    // Escape reaches the step, the highest layer: the Dialog stays open,
    // and focus stays in it.
    expect(seen.react[3]).toMatchObject({
      dialog: true,
      card: false,
      focusInDialog: true,
      heard: ["close"],
    });
    // Where in the Dialog focus lands differs, and only that: Radix's focus
    // scope takes it to the Dialog's content when the step's cut-out leaves
    // the content with focus lost (a MutationObserver Reka's scope does not
    // act on), before Radix tells the card's close a task later; Reka tells
    // it at once, and KozmosPopoverContent gives focus back to what had it
    // as the step opened, the Dialog's first control.
    const without = (states: unknown[]) =>
      states.map((state, i) =>
        i === 3 ? { ...(state as object), focus: undefined } : state,
      );
    expect(without(seen.vue)).toEqual(without(seen.react));
    expect(seen.react[3]).toMatchObject({
      focus: "SitesEvery site of this client.Healthcare Center",
    });
    expect(seen.vue[3]).toMatchObject({
      focus: "Healthcare Center",
      focusInDialog: true,
    });
  });

  it("TourStep: the Dialog's focus trap leaves focus on the card, and focus moved to the Dialog stays in it", async () => {
    const seen = await inBoth("tour step", [focusDialogButton]);
    expect(seen.react[0]).toMatchObject({ focusInCard: true });
    expect(seen.react[1]).toMatchObject({
      dialog: true,
      card: true,
      focus: "Healthcare Center",
      heard: [],
    });
    expect(seen.vue).toEqual(seen.react);
  });
});
