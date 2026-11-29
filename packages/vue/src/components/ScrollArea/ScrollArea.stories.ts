import type { Meta, StoryObj } from "@storybook/vue3";
import { h } from "vue";
import { KozmosCard, KozmosScrollArea } from "../../index";

/**
 * Vue's ScrollArea: the stories React's has, with the same names and
 * layout, each drawn as React's story draws it, from Kozmos parts only,
 * inside the KozmosThemeProvider the Storybook's decorator gives every
 * story. test/parity/scroll-area.parity.spec.ts draws them in both.
 */
type Args = Record<string, unknown>;

const meta: Meta<Args> = {
  title: "Vue/Core/Layout/ScrollArea",
  component: KozmosScrollArea,
  parameters: { layout: "padded" },
};

export default meta;
type Story = StoryObj<Args>;

export const HorizontalQuickAccess: Story = {
  render: () => ({
    setup: () => () =>
      h(
        "div",
        { class: "w-[360px] border rounded-container bg-card overflow-hidden" },
        [
          h(
            KozmosScrollArea,
            { orientation: "horizontal", snap: "x", class: "p-4 w-full" },
            () =>
              h(
                "div",
                { class: "flex gap-4" },
                [1, 2, 3, 4, 5, 6].map((i) =>
                  h("div", { key: i, class: "snap-start shrink-0" }, [
                    h(
                      KozmosCard,
                      {
                        class:
                          "w-[200px] h-[120px] flex items-center justify-center bg-muted",
                      },
                      // React's `Item {i}`: two text nodes, as Chromium lays them out.
                      () => ["Item ", String(i)],
                    ),
                  ]),
                ),
              ),
          ),
        ],
      ),
  }),
};

export const VerticalContent: Story = {
  render: () => ({
    setup: () => () =>
      h(
        "div",
        { class: "w-[300px] h-[400px] border rounded-container bg-card" },
        [
          h(
            KozmosScrollArea,
            { orientation: "vertical", class: "p-4 h-full w-full" },
            () =>
              Array.from({ length: 50 }).map((_, i) =>
                h(
                  "div",
                  { key: i, class: "py-2 border-b last:border-b-0 text-sm" },
                  ["Scroll Item ", String(i + 1)],
                ),
              ),
          ),
        ],
      ),
  }),
};
