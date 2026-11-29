import type { Meta, StoryObj } from "@storybook/vue3";
import { defineComponent, h, nextTick, ref, type Component } from "vue";
import {
  Building02,
  Grid01,
  LayersThree01,
  LayersTwo01,
  Map01,
} from "@kozmos-ds/icons/vue";
import {
  KozmosAccordion,
  KozmosAccordionContent,
  KozmosAccordionItem,
  KozmosAccordionTrigger,
  KozmosBox,
  KozmosButton,
  KozmosDensityScope,
  KozmosInput,
  KozmosStack,
} from "../../index";

/**
 * Vue's Accordion: the stories React's has, with their names, each drawn
 * as React's story draws it, from Kozmos parts only, inside the
 * KozmosThemeProvider the Storybook's decorator gives every story.
 * test/parity/accordion.parity.spec.ts draws each in both.
 */
type Args = Record<string, unknown>;

const meta: Meta<Args> = {
  title: "Vue/Core/Data display/Accordion",
  component: KozmosAccordion,
};

export default meta;
type Story = StoryObj<Args>;

const faq = [
  {
    value: "item-1",
    title: "Is it accessible?",
    body: "Yes. It adheres to the WAI-ARIA design pattern.",
  },
  {
    value: "item-2",
    title: "Is it styled?",
    body: "Yes. It comes with default styles that matches the other components' aesthetic.",
  },
  {
    value: "item-3",
    title: "Is it animated?",
    body: "Yes. It's animated by default, but you can disable it if you prefer.",
  },
];

export const Default: Story = {
  render: () => ({
    setup: () => () =>
      h(
        KozmosAccordion,
        { type: "single", collapsible: true, class: "w-full" },
        () =>
          faq.map(({ value, title, body }) =>
            h(KozmosAccordionItem, { value }, () => [
              h(KozmosAccordionTrigger, null, () => title),
              h(KozmosAccordionContent, null, () => body),
            ]),
          ),
      ),
  }),
};

// The building editor's panel: 408 wide, or the width there is.
const panel = { width: "408px", maxWidth: "100%" };

const sections: { value: string; icon: Component; title: string }[] = [
  { value: "details", icon: Building02, title: "Building details" },
  { value: "location", icon: Map01, title: "Location" },
  { value: "levels", icon: LayersTwo01, title: "Levels" },
  { value: "plans", icon: LayersThree01, title: "Floor plans" },
  { value: "review", icon: Grid01, title: "Review" },
];

/**
 * Adding a building: a later section is disabled until the one before it is
 * done. What opens when, the "Step n/5" words and the buttons are the
 * product's; Kozmos draws the sections. Continue moves it on here, and takes
 * focus with it: the button sits inside the section it closes, so focus would
 * fall to the page. The next trigger can't take focus until it is enabled,
 * which is why the drawing is awaited first.
 */
const AddBuilding = defineComponent({
  name: "AddBuilding",
  setup() {
    const reached = ref(0);
    const open = ref("details");
    const triggers: Record<string, HTMLButtonElement | null> = {};
    return () =>
      h(KozmosDensityScope, { density: "compact" }, () =>
        h(KozmosBox, { style: panel }, () =>
          h(
            KozmosAccordion,
            {
              type: "single",
              variant: "boxed",
              modelValue: open.value,
              "onUpdate:modelValue": (value: string | string[]) =>
                (open.value = value as string),
            },
            () =>
              sections.map(({ value, icon, title }, index) =>
                h(
                  KozmosAccordionItem,
                  { key: value, value, disabled: index > reached.value },
                  () => [
                    h(
                      KozmosAccordionTrigger,
                      {
                        ref: (trigger: unknown) => {
                          triggers[value] =
                            (
                              trigger as { $el?: HTMLElement } | null
                            )?.$el?.querySelector("button") ?? null;
                        },
                      },
                      {
                        icon: () => h(icon),
                        label: () => `Step ${index + 1}/5`,
                        default: () => title,
                      },
                    ),
                    h(KozmosAccordionContent, null, () =>
                      h(KozmosStack, { gap: 3 }, () => [
                        h(KozmosInput, {
                          "aria-label": `${title} name`,
                          placeholder: "Name",
                        }),
                        h(
                          KozmosButton,
                          {
                            onClick: async () => {
                              const next = sections[index + 1]?.value;
                              if (!next) return;
                              reached.value = Math.max(
                                reached.value,
                                index + 1,
                              );
                              open.value = next;
                              await nextTick();
                              triggers[next]?.focus();
                            },
                          },
                          () => "Continue",
                        ),
                      ]),
                    ),
                  ],
                ),
              ),
          ),
        ),
      );
  },
});

export const Boxed: Story = {
  render: () => ({ setup: () => () => h(AddBuilding) }),
};

/**
 * Editing a building: Steps 3 and 4 are loading, so they say so and take no
 * press or focus until the product clears `loading` and they open.
 */
export const BoxedLoading: Story = {
  render: () => ({
    setup: () => () =>
      h(KozmosDensityScope, { density: "compact" }, () =>
        h(KozmosBox, { style: panel }, () =>
          h(
            KozmosAccordion,
            {
              type: "single",
              variant: "boxed",
              collapsible: true,
              defaultValue: "details",
            },
            () =>
              sections.map(({ value, icon, title }, index) =>
                h(KozmosAccordionItem, { key: value, value }, () => [
                  h(
                    KozmosAccordionTrigger,
                    { loading: value === "levels" || value === "plans" },
                    {
                      icon: () => h(icon),
                      label: () => `Step ${index + 1}/5`,
                      default: () => title,
                    },
                  ),
                  h(KozmosAccordionContent, null, () => [
                    "The form for ",
                    title,
                    ".",
                  ]),
                ]),
              ),
          ),
        ),
      ),
  }),
};

const stateItem = (
  value: string,
  label: string | null,
  title: string,
  body: string,
  options: { disabled?: boolean; loading?: boolean } = {},
) =>
  h(
    KozmosAccordionItem,
    { value, ...(options.disabled ? { disabled: true } : {}) },
    () => [
      h(
        KozmosAccordionTrigger,
        options.loading ? { loading: true } : null,
        label === null
          ? { default: () => title }
          : {
              icon: () => h(Building02),
              label: () => label,
              default: () => title,
            },
      ),
      h(KozmosAccordionContent, null, () => body),
    ],
  );

/** Closed, open, disabled and loading, at the page's own density. */
export const BoxedStates: Story = {
  render: () => ({
    setup: () => () =>
      h(KozmosBox, { style: panel }, () =>
        h(
          KozmosAccordion,
          {
            type: "single",
            variant: "boxed",
            collapsible: true,
            defaultValue: "open",
          },
          () => [
            stateItem("closed", "Closed", "Building details", "The form."),
            stateItem(
              "open",
              "Open",
              "Building details",
              "The form, in the panel's flow.",
            ),
            stateItem("disabled", "Disabled", "Building details", "The form.", {
              disabled: true,
            }),
            stateItem("loading", "Loading", "Building details", "The form.", {
              loading: true,
            }),
            stateItem("plain", null, "No icon and no label", "The form."),
          ],
        ),
      ),
  }),
};
