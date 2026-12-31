import type { Meta, StoryObj } from "@storybook/vue3";
import { h, ref } from "vue";
import {
  KozmosAdaptiveMapShell,
  KozmosLanguageSwitcher,
  KozmosThemeProvider,
} from "../../index";

/**
 * Vue's LanguageSwitcher: the stories React's has, with the same names and
 * args, inside the KozmosThemeProvider the Storybook's decorator gives
 * every story. test/parity draws each of React's in both and holds Vue's
 * render to React's.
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
/**
 * In a wide map's bottom start corner. On a phone, where the shell reports its
 * bottom sheet's layout, the map draws none: a phone follows its own language.
 */
export const EmbeddedMap: Story = {
  render: (args, { globals }) => ({
    setup() {
      // This synchronous fixture models an accepted change only. Production
      // hosts await app/SDK application before committing selectedLocale and
      // direction.
      const locale = ref("en");
      const wide = ref(false);
      return () =>
        h(
          KozmosThemeProvider,
          {
            theme: globals.theme === "dark" ? "dark" : "light",
            dir: locale.value === "ar" ? "rtl" : "ltr",
          },
          () =>
            h(
              KozmosAdaptiveMapShell,
              {
                style: { width: "800px", maxWidth: "100%", height: "480px" },
                onLayoutChange: (layout: {
                  presentation: string;
                  screen: string;
                }) => {
                  wide.value =
                    layout.presentation !== "bottom" &&
                    layout.screen !== "phone";
                },
              },
              {
                map: () => [h("div")],
                controlsBottomStart: () =>
                  wide.value
                    ? [
                        h(KozmosLanguageSwitcher, {
                          ...(args as {
                            languages: typeof languages;
                          }),
                          selectedLocale: locale.value,
                          onLocaleRequest: (next: string) => {
                            locale.value = next;
                          },
                        }),
                      ]
                    : [],
              },
            ),
        );
    },
  }),
};
