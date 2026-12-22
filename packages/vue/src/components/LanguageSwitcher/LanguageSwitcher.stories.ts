import type { Meta, StoryObj } from "@storybook/vue3";
import { h } from "vue";
import { KozmosLanguageSwitcher } from "../../index";

/**
 * Vue's LanguageSwitcher: the stories React's has, with the same names and
 * args, inside the KozmosThemeProvider the Storybook's decorator gives
 * every story. test/parity draws each of React's in both and holds Vue's
 * render to React's. React's EmbeddedMap draws the switcher in an
 * AdaptiveMapShell, which Vue draws natively from SDK S9: it is drawn here
 * then (story-renders.parity.spec.ts's NOT_DRAWN), and
 * language-switcher.parity.spec.ts gives the switcher the shell's popup
 * region meanwhile.
 */
type Args = Record<string, unknown>;

const languages = [
  { id: "en", label: "English" },
  { id: "de", label: "Deutsch" },
  { id: "fr", label: "Français" },
  { id: "ar", label: "العربية", direction: "rtl" as const },
];

const meta: Meta<Args> = {
  title: "Vue/SDK/Map controls/LanguageSwitcher",
  component: KozmosLanguageSwitcher,
  // React's `fn()` handler: a request, heard and dropped.
  args: { languages, selectedLocale: "en", onLocaleRequest: () => {} },
  parameters: { layout: "centered" },
  render: (args) => ({
    setup: () => () => h(KozmosLanguageSwitcher, args as never),
  }),
};

export default meta;
type Story = StoryObj<Args>;

export const Default: Story = {};
export const Pending: Story = { args: { pending: true } };
export const Failed: Story = {
  // React's `fn()` retry: listened for, so the Retry is drawn.
  args: { error: "Language could not be changed.", onRetry: () => {} },
};
export const SingleLanguage: Story = { args: { languages: [languages[0]] } };
export const NoLanguages: Story = {
  args: { languages: [], selectedLocale: "" },
};
export const RightToLeft: Story = {
  args: { dir: "rtl", selectedLocale: "ar", label: "اللغة" },
};
