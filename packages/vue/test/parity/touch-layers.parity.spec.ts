// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import * as KozmosReact from "@kozmos-ds/react";
import { h } from "vue";
import {
  KozmosDialog,
  KozmosDialogContent,
  KozmosDialogDescription,
  KozmosDialogTitle,
  KozmosMenu,
  KozmosMenuContent,
  KozmosMenuItem,
  KozmosMenuTrigger,
  KozmosPopover,
  KozmosPopoverContent,
  KozmosPopoverTrigger,
  KozmosSelect,
  KozmosSelectContent,
  KozmosSelectItem,
  KozmosSelectTrigger,
  KozmosSelectValue,
} from "../../src/index";
import {
  STEPS_TIMEOUT,
  e,
  key,
  mountReact,
  mountVue,
  settle,
  useOverlayPage,
} from "./overlays";

/**
 * GAP-315: a tap on empty space outside a layer closes it in mobile WebKit.
 * Radix's and Reka's layers close on the click after a touch press outside,
 * and WebKit fires that click only on an element with a click listener on
 * it or an ancestor below the document: while a layer is open, React's and
 * Vue's each hold a listener on the page's root element
 * (recipes/touch-click.ts), and take it away as the last one closes. jsdom
 * fires every click, so this holds the listener itself; the phone suites
 * (WebKit, an iPhone) and React's e2e/TapTargets.spec.tsx hold the tap.
 *
 * GAP-314: Select's list is no taller than the room the popper gives it, in
 * both: the content's cap is Radix's available height (Vue maps Reka's), not
 * a fixed 384.
 */
useOverlayPage();

/** The click listeners on the page's root element, by their count. */
let held = 0;
let restore: () => void = () => {};
beforeEach(() => {
  held = 0;
  const root = document.documentElement;
  const add = root.addEventListener;
  const remove = root.removeEventListener;
  const listeners = new Set<unknown>();
  root.addEventListener = function (
    this: HTMLElement,
    type: string,
    listener: EventListenerOrEventListenerObject | null,
    options?: boolean | AddEventListenerOptions,
  ) {
    if (type === "click" && listener && !listeners.has(listener)) {
      listeners.add(listener);
      held++;
    }
    return add.call(this, type, listener, options);
  } as typeof root.addEventListener;
  root.removeEventListener = function (
    this: HTMLElement,
    type: string,
    listener: EventListenerOrEventListenerObject | null,
    options?: boolean | EventListenerOptions,
  ) {
    if (type === "click" && listener && listeners.delete(listener)) held--;
    return remove.call(this, type, listener, options);
  } as typeof root.removeEventListener;
  restore = () => {
    root.addEventListener = add;
    root.removeEventListener = remove;
  };
});
afterEach(() => restore());

const layer = () =>
  document.querySelector(
    "[role=dialog], [role=menu], [role=listbox]",
  ) as HTMLElement | null;

/** Each layer, open, in React and in Vue. */
const LAYERS: [
  string,
  () => ReturnType<typeof e>,
  () => ReturnType<typeof h>,
][] = [
  [
    "Popover",
    () =>
      e(
        KozmosReact.Popover,
        { defaultOpen: true },
        e(KozmosReact.PopoverTrigger, null, "Open"),
        e(KozmosReact.PopoverContent, null, "Panel"),
      ),
    () =>
      h(
        KozmosPopover,
        { defaultOpen: true },
        {
          default: () => [
            h(KozmosPopoverTrigger, null, () => "Open"),
            h(KozmosPopoverContent, null, () => "Panel"),
          ],
        },
      ),
  ],
  [
    "Menu",
    () =>
      e(
        KozmosReact.Menu,
        { defaultOpen: true, modal: false },
        e(KozmosReact.MenuTrigger, null, "Open"),
        e(
          KozmosReact.MenuContent,
          null,
          e(KozmosReact.MenuItem, null, "Rename"),
        ),
      ),
    () =>
      h(
        KozmosMenu,
        { defaultOpen: true, modal: false },
        {
          default: () => [
            h(KozmosMenuTrigger, null, () => "Open"),
            h(KozmosMenuContent, null, () =>
              h(KozmosMenuItem, null, () => "Rename"),
            ),
          ],
        },
      ),
  ],
  [
    "Dialog",
    () =>
      e(
        KozmosReact.Dialog,
        { defaultOpen: true },
        e(
          KozmosReact.DialogContent,
          null,
          e(KozmosReact.DialogTitle, null, "Title"),
          e(KozmosReact.DialogDescription, null, "Words"),
        ),
      ),
    () =>
      h(
        KozmosDialog,
        { defaultOpen: true },
        {
          default: () =>
            h(KozmosDialogContent, null, () => [
              h(KozmosDialogTitle, null, () => "Title"),
              h(KozmosDialogDescription, null, () => "Words"),
            ]),
        },
      ),
  ],
];

describe("an open layer makes a tap outside it fire its click (GAP-315)", () => {
  it.each(LAYERS)(
    "%s: holds a click listener on the page's root while open, in both, and lets it go as it closes",
    { timeout: STEPS_TIMEOUT },
    async (_name, react, vue) => {
      const out: Record<string, [number, number]> = {};
      for (const side of ["react", "vue"] as const) {
        held = 0;
        if (side === "react") await mountReact(react());
        else await mountVue(() => vue());
        expect(layer(), `${side} opened`).not.toBeNull();
        const open = held;
        key(layer()!, "Escape");
        await settle();
        await settle();
        expect(layer(), `${side} closed`).toBeNull();
        out[side] = [open, held];
      }
      expect(out.react).toEqual([1, 0]);
      expect(out.vue).toEqual(out.react);
    },
  );
});

describe("Select's list fits the room the popper gives it (GAP-314)", () => {
  it("caps the open list at the available height, 384 at most, in both", async () => {
    const classes: Record<string, string[]> = {};
    for (const side of ["react", "vue"] as const) {
      if (side === "react")
        await mountReact(
          e(
            KozmosReact.Select,
            { defaultOpen: true, defaultValue: "a" },
            e(
              KozmosReact.SelectTrigger,
              { "aria-label": "Zone" },
              e(KozmosReact.SelectValue),
            ),
            e(
              KozmosReact.SelectContent,
              null,
              e(KozmosReact.SelectItem, { value: "a" }, "Zone A"),
            ),
          ),
        );
      else
        await mountVue(() =>
          h(
            KozmosSelect,
            { defaultOpen: true, defaultValue: "a" },
            {
              default: () => [
                h(KozmosSelectTrigger, { "aria-label": "Zone" }, () =>
                  h(KozmosSelectValue),
                ),
                h(KozmosSelectContent, null, () =>
                  h(KozmosSelectItem, { value: "a" }, () => "Zone A"),
                ),
              ],
            },
          ),
        );
      // The panel the listbox scrolls in (GAP-337) carries the cap.
      const list = document
        .querySelector("[role=listbox]")
        ?.closest("[data-state]") as HTMLElement;
      expect(list, side).not.toBeNull();
      classes[side] = [...list.classList].filter((name) =>
        name.startsWith("max-h-"),
      );
    }
    expect(classes.react).toEqual([
      "max-h-[min(24rem,var(--radix-select-content-available-height)/var(--kozmos-zoom,1))]",
    ]);
    expect(classes.vue).toEqual(classes.react);
  });
});
