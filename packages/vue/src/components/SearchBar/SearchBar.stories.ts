import type { Meta, StoryObj } from "@storybook/vue3";
import { h, ref } from "vue";
import { KozmosMapOverlay, KozmosSearchBar } from "../../index";

/**
 * Vue's SearchBar: the stories React's has, with the same names and args,
 * each drawn as React's story draws it, inside the KozmosThemeProvider the
 * Storybook's decorator gives every story. test/parity draws each of
 * React's in both and holds Vue's render to React's. Its value is held in
 * Vue (`v-model`), where React's story holds it in state.
 */
type Args = Record<string, unknown>;

const meta: Meta<Args> = {
  title: "Vue/SDK/Search and browse/SearchBar",
  component: KozmosSearchBar,
  parameters: { layout: "centered" },
};

export default meta;
type Story = StoryObj<Args>;

export const Default: Story = {
  render: () => ({
    setup() {
      const query = ref("");
      return () =>
        h("div", { class: "w-[400px]" }, [
          h(KozmosSearchBar, {
            modelValue: query.value,
            "onUpdate:modelValue": (next: string) => {
              query.value = next;
            },
            placeholder: "Where to?",
          }),
        ]);
    },
  }),
};

/**
 * Disabled, the bar draws its query in the muted foreground; read only, the
 * query is as it is. Either way the clear takes no press and is its 24 mark
 * at half (decision 267). Stacked, so a phone's width holds both.
 */
export const DisabledAndReadOnly: Story = {
  name: "Disabled and read only",
  render: () => ({
    setup: () => () =>
      h("div", { class: "flex w-[400px] max-w-full flex-col gap-3" }, [
        h(KozmosSearchBar, {
          "aria-label": "Search, disabled",
          modelValue: "Gate B12",
          disabled: true,
        }),
        h(KozmosSearchBar, {
          "aria-label": "Search, read only",
          modelValue: "Gate B12",
          readonly: true,
        }),
      ]),
  }),
};

export const FloatingOverlay: Story = {
  render: () => ({
    setup() {
      const query = ref("");
      return () =>
        h(
          "div",
          {
            class:
              "relative w-full min-w-0 md:min-w-[800px] h-[500px] bg-muted rounded-panel overflow-hidden border",
          },
          [
            h(
              "span",
              {
                class:
                  "absolute inset-0 flex items-center justify-center text-muted-foreground font-mono",
              },
              "Map rendering simulation",
            ),
            h(KozmosMapOverlay, { position: "top-center" }, () =>
              h(KozmosSearchBar, {
                variant: "floating",
                modelValue: query.value,
                "onUpdate:modelValue": (next: string) => {
                  query.value = next;
                },
                placeholder: "Search buildings or places...",
              }),
            ),
          ],
        );
    },
  }),
};
