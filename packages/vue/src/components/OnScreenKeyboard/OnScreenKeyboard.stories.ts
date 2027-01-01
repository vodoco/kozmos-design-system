import type { Meta, StoryObj } from "@storybook/vue3";
import { defineComponent, h, ref, type ComponentPublicInstance } from "vue";
import {
  KozmosInput,
  KozmosOnScreenKeyboard,
  KozmosSearchBar,
  KozmosStack,
  KozmosSurface,
  KozmosText,
  KozmosThemeProvider,
  ON_SCREEN_KEYBOARD_ARABIC,
  ON_SCREEN_KEYBOARD_ENGLISH,
  ON_SCREEN_KEYBOARD_GERMAN,
  ON_SCREEN_KEYBOARD_TURKISH,
} from "../../index";

/**
 * Vue's OnScreenKeyboard: the stories React's has, with the same names. A
 * template ref on a KozmosSearchBar, or on a KozmosInput, is the field it
 * types in. test/parity/on-screen-keyboard.parity.spec.ts draws them in both.
 */
type Instance = ComponentPublicInstance | null;

const meta: Meta<typeof KozmosOnScreenKeyboard> = {
  title: "Vue/Core/Inputs/OnScreenKeyboard",
  component: KozmosOnScreenKeyboard,
};

export default meta;
type Story = StoryObj<Record<string, unknown>>;

const kiosk = (children: () => unknown) =>
  h(
    KozmosSurface,
    { class: "rounded-panel p-3", style: { width: "min(40rem, 100%)" } },
    () => h(KozmosStack, { gap: 3 }, children),
  );

/**
 * Under a kiosk's search. Its language key goes from English to German, then
 * to Arabic.
 */
export const Default: Story = {
  render: () => ({
    setup: () => {
      const field = ref<Instance>(null);
      const query = ref("gate");
      return () =>
        kiosk(() => [
          h(KozmosSearchBar, {
            ref: field,
            variant: "inline",
            inputmode: "none",
            placeholder: "Search for a place",
            modelValue: query.value,
            "onUpdate:modelValue": (value: string) => {
              query.value = value;
            },
          }),
          h(KozmosOnScreenKeyboard, {
            target: field.value,
            layouts: [
              ON_SCREEN_KEYBOARD_ENGLISH,
              ON_SCREEN_KEYBOARD_GERMAN,
              ON_SCREEN_KEYBOARD_ARABIC,
            ],
          }),
        ]);
    },
  }),
};

/**
 * One alphabet, so there is no language key, and every word in the page's
 * language. Enter sends the form.
 */
export const OneAlphabet: Story = {
  render: () => ({
    setup: () => {
      const field = ref<Instance>(null);
      const gate = ref("B1");
      const sent = ref("");
      return () =>
        kiosk(() => [
          h(
            "form",
            {
              lang: "tr",
              onSubmit: (event: Event) => {
                event.preventDefault();
                sent.value = gate.value;
              },
            },
            [
              h(KozmosInput, {
                ref: field,
                label: "Kapı",
                inputmode: "none",
                autocomplete: "off",
                modelValue: gate.value,
                "onUpdate:modelValue": (value: string) => {
                  gate.value = value;
                },
              }),
            ],
          ),
          h(KozmosOnScreenKeyboard, {
            lang: "tr",
            target: field.value,
            layouts: [ON_SCREEN_KEYBOARD_TURKISH],
            enterLabel: "Git",
            labels: {
              keyboard: "Klavye",
              delete: "Sil",
              space: "Boşluk",
              numbersName: "Sayılar ve işaretler",
              lettersName: "Harfler",
            },
          }),
          h(
            KozmosText,
            { size: "sm", role: "status" },
            () => sent.value && `Kapı: ${sent.value}`,
          ),
        ]);
    },
  }),
};

const Arabic = defineComponent({
  setup() {
    const field = ref<Instance>(null);
    const query = ref("بوابة");
    return () =>
      kiosk(() => [
        h(KozmosSearchBar, {
          ref: field,
          variant: "inline",
          inputmode: "none",
          placeholder: "ابحث عن مكان",
          clearLabel: "مسح البحث",
          modelValue: query.value,
          "onUpdate:modelValue": (value: string) => {
            query.value = value;
          },
        }),
        h(KozmosOnScreenKeyboard, {
          target: field.value,
          layouts: [ON_SCREEN_KEYBOARD_ARABIC, ON_SCREEN_KEYBOARD_ENGLISH],
          enterLabel: "بحث",
          labels: {
            keyboard: "لوحة المفاتيح",
            delete: "حذف",
            space: "مسافة",
            numbersName: "أرقام ورموز",
            letters: "أ ب ج",
            lettersName: "حروف",
            nextLayout: (label: string) =>
              `لغة لوحة المفاتيح، التالية: ${label}`,
          },
        }),
      ]);
  },
});

/**
 * In a right-to-left interface its keys stand where a real keyboard has them,
 * and the field runs its own way.
 */
export const RightToLeft: Story = {
  render: (_args, { globals }: { globals?: Record<string, unknown> }) => ({
    setup: () => () =>
      h(
        KozmosThemeProvider,
        {
          dir: "rtl",
          theme: globals?.theme === "dark" ? "dark" : "light",
          density: globals?.density === "compact" ? "compact" : "touch",
        },
        () => h(Arabic),
      ),
  }),
};
