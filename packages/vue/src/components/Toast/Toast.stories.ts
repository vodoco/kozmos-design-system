import type { Meta, StoryObj } from "@storybook/vue3";
import { h, onBeforeUnmount, onMounted, ref } from "vue";
import {
  KozmosButton,
  KozmosToast,
  KozmosToastAction,
  KozmosToastClose,
  KozmosToastDescription,
  KozmosToaster,
  KozmosToastProvider,
  KozmosToastTitle,
  KozmosToastViewport,
  toast,
  type KozmosToastOptions,
} from "../../index";

/**
 * Vue's Toast: the stories React's has, with the same names, each drawn as
 * React's story draws it, from Kozmos parts only, inside the
 * KozmosThemeProvider the Storybook's decorator gives every story: the parts
 * composed by hand, and `toast()` with a KozmosToaster.
 * test/parity/toast.parity.spec.ts draws each in both.
 */
type Args = Record<string, unknown>;

const meta: Meta<Args> = {
  title: "Vue/Core/Feedback/Toast",
  component: KozmosToast,
};

export default meta;
type Story = StoryObj<Args>;

/** The toast's words, title over description. */
const words = (title: string, description: string) =>
  h("div", { class: "grid gap-1" }, [
    h(KozmosToastTitle, null, () => title),
    h(KozmosToastDescription, null, () => description),
  ]);

export const Default: Story = {
  render: () => ({
    setup: () => {
      const open = ref(false);
      return () =>
        h(KozmosToastProvider, null, () => [
          h(
            KozmosButton,
            { onClick: () => (open.value = true) },
            () => "Show Toast",
          ),
          h(
            KozmosToast,
            {
              open: open.value,
              "onUpdate:open": (next: boolean) => (open.value = next),
            },
            () => [
              words(
                "Scheduled: Catch up",
                "Friday, February 10, 2023 at 5:57 PM",
              ),
              h(KozmosToastAction, { altText: "Goto schedule" }, () => "Undo"),
            ],
          ),
          h(KozmosToastViewport),
        ]);
    },
  }),
};

/**
 * The toast as it shows, so a drawing holds its surface: background/0 under
 * the foreground ink, as SwiftUI and Compose draw it. It stays until it is
 * closed, so the visual review sees it.
 */
export const Open: Story = {
  render: () => ({
    setup: () => () =>
      h(KozmosToastProvider, { duration: Infinity }, () => [
        h(KozmosToast, { defaultOpen: true }, () => [
          words("Scheduled: Catch up", "Friday, February 10, 2023 at 5:57 PM"),
          h(KozmosToastAction, { altText: "Goto schedule" }, () => "Undo"),
        ]),
        h(KozmosToastViewport),
      ]),
  }),
};

/**
 * The close shown the whole time, `visible="always"` (GAP-268), beside one
 * shown on hover or focus, the default. The Toaster's `close-visible`, or a
 * toast's own, says the same for toast().
 */
export const CloseAlwaysVisible: Story = {
  name: "Close always visible",
  render: () => ({
    setup: () => () =>
      h(KozmosToastProvider, { duration: Infinity }, () => [
        h(KozmosToast, { defaultOpen: true }, () => [
          words("Units merged", "The merge is saved as a draft."),
          h(KozmosToastClose, { visible: "always" }),
        ]),
        h(KozmosToast, { defaultOpen: true }, () => [
          words("Scheduled: Catch up", "Hover it to show its close."),
          h(KozmosToastClose),
        ]),
        h(KozmosToastViewport),
      ]),
  }),
};

// One of each tone, in the words a venue's app would use.
const TONED: [string, KozmosToastOptions][] = [
  ["Route copied", { description: "Paste it into a message." }],
  [
    "Location saved",
    { tone: "success", description: "Find it in your saved places." },
  ],
  [
    "New floor plan",
    { tone: "info", description: "Level 2 was updated today." },
  ],
  [
    "Location is approximate",
    { tone: "warning", description: "Move near a window for a closer fix." },
  ],
  [
    "Could not save",
    {
      tone: "critical",
      description: "Check your connection and try again.",
      action: { label: "Retry", altText: "Save again from the place's card" },
    },
  ],
];

/**
 * `toast()`: one call from anywhere, drawn by the page's KozmosToaster in
 * the provider's portal. Each button shows its tone; a critical toast is
 * announced at once, every other politely. Hover or focus them (F8) to keep
 * them.
 */
export const FromACall: Story = {
  name: "toast() and Toaster",
  render: () => ({
    setup: () => () =>
      h("div", { class: "flex flex-wrap gap-2" }, [
        ...TONED.map(([title, options]) =>
          h(
            KozmosButton,
            { variant: "outline", onClick: () => toast(title, options) },
            () => options.tone ?? "neutral",
          ),
        ),
        h(KozmosToaster),
      ]),
  }),
};

/**
 * Every tone as the Toaster draws it: the icon in the tone's text colour, on
 * the toast's own surface. They stay until closed, so the visual review sees
 * them; `toast.dismiss()` closes them all.
 */
export const Tones: Story = {
  render: () => ({
    setup: () => {
      let ids: string[] = [];
      onMounted(() => {
        ids = TONED.map(([title, options]) =>
          toast(title, { ...options, duration: Infinity }),
        );
      });
      onBeforeUnmount(() => ids.forEach((id) => toast.dismiss(id)));
      return () =>
        h("div", null, [
          h(
            KozmosButton,
            { variant: "outline", onClick: () => toast.dismiss() },
            () => "Dismiss all",
          ),
          h(KozmosToaster, { limit: 5 }),
        ]);
    },
  }),
};
