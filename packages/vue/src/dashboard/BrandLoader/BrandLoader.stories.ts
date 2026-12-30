import type { Meta, StoryObj } from "@storybook/vue3";
import { h } from "vue";
import {
  KozmosButton,
  KozmosCard,
  KozmosCardContent,
  KozmosCardHeader,
  KozmosCardTitle,
  KozmosDesignConfigProvider,
  KozmosStack,
  KozmosText,
} from "../../index";
import { KozmosBrandLoader } from "../index";

/**
 * Vue's BrandLoader, a Dashboard module (`@kozmos-ds/vue/dashboard`): the
 * stories React's has, with the same names and args, each inside the
 * KozmosThemeProvider the Storybook's decorator gives every story.
 * test/parity draws each of React's in both and holds Vue's render to
 * React's.
 */
type Args = Record<string, unknown>;

const meta: Meta<Args> = {
  title: "Vue/Dashboard/BrandLoader",
  component: KozmosBrandLoader,
  args: { label: "Loading Pointr Cloud" },
  render: (args) => ({ setup: () => () => h(KozmosBrandLoader, args) }),
};

export default meta;
type Story = StoryObj<Args>;

/** In place: the pin, and the rings rippling out from it. */
export const Default: Story = {};

/**
 * Under reduced motion, the reader's or the design config's, it stands
 * still: one ring at rest round the pin.
 */
export const Still: Story = {
  render: (args) => ({
    setup: () => () =>
      h(
        KozmosDesignConfigProvider,
        { persistKey: null, config: { motion: "reduced" } },
        () => h(KozmosBrandLoader, args),
      ),
  }),
};

/**
 * Over the page while it loads, as Pointr Cloud shows it until the app is
 * ready: the theme's scrim, the loader in the middle. The page under it is
 * inert and busy, and the scrim takes the pointer.
 */
export const Overlay: Story = {
  parameters: { layout: "fullscreen" },
  args: { overlay: true },
  render: (args) => ({
    setup: () => () =>
      h(KozmosStack, { gap: 4 }, () => [
        h(KozmosCard, null, () => [
          h(KozmosCardHeader, null, () =>
            h(KozmosCardTitle, null, () => "Sites"),
          ),
          h(KozmosCardContent, null, () =>
            h(KozmosStack, { gap: 3 }, () => [
              h(KozmosText, null, () => "Istanbul Airport, Terminal 1"),
              h(KozmosButton, null, () => "Open"),
            ]),
          ),
        ]),
        h(KozmosBrandLoader, args),
      ]),
  }),
};
