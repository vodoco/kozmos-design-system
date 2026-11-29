import type { Meta, StoryObj } from "@storybook/vue3";
import { h, ref, type VNode } from "vue";
import {
  KozmosInput,
  KozmosList,
  KozmosSettingsRow,
  KozmosSwitch,
  type KozmosSettingsRowState,
} from "../../index";

/**
 * Vue's SettingsRow: the stories React's has, with the same names and args,
 * each drawn as React's story draws it, inside the KozmosThemeProvider the
 * Storybook's decorator gives every story. test/parity/settings-row.parity.spec.ts
 * draws each in both and holds Vue's render to React's.
 */
type Args = Record<string, unknown>;
const NODES = ["label", "description", "disabledReason"];

/** A row from React's props: its node props are Vue's slots. */
const row = (args: Args, control: () => VNode) => {
  const props: Args = {};
  const slots: Record<string, () => unknown> = { control };
  for (const [key, value] of Object.entries(args)) {
    if (!NODES.includes(key)) props[key] = value;
    else if (value !== undefined && value !== null)
      slots[key] = () => String(value);
  }
  return h(KozmosSettingsRow, props, slots);
};
const list = (rows: VNode[], props: Args = {}) =>
  h(KozmosList, { style: { maxInlineSize: "640px" }, ...props }, () => rows);

const meta: Meta<Args> = {
  title: "Vue/Core/Data display/SettingsRow",
  component: KozmosSettingsRow,
  parameters: { layout: "padded" },
  args: {
    label: "Show the floor selector",
    description: "Lets visitors change levels on the map.",
    state: "inherited",
  },
  render: (args) => ({
    setup: () => () =>
      list([row(args, () => h(KozmosSwitch, { checked: true }))]),
  }),
};

export default meta;
type Story = StoryObj<Args>;

export const Default: Story = {};

/**
 * Pointr Cloud's SDK Configuration (GAP-040): each parameter is a row, its
 * value inherited from the system until the site changes it. Overridden, the
 * row offers Reset to default; a row that cannot change says why.
 */
export const SdkConfiguration: Story = {
  render: () => ({
    setup: () => {
      const banner = ref(true);
      const bannerState = ref<KozmosSettingsRowState>("overridden");
      return () =>
        list([
          row(
            {
              label: "Analytics",
              description: "Send anonymous usage events to Pointr.",
              state: "inherited",
            },
            () => h(KozmosSwitch, { checked: true }),
          ),
          row(
            {
              label: "Show the banner",
              description: "A message above the map. Effective once published.",
              state: bannerState.value,
              onReset: () => {
                banner.value = false;
                bannerState.value = "inherited";
              },
            },
            () =>
              h(KozmosSwitch, {
                checked: banner.value,
                "onUpdate:checked": (next: boolean) => {
                  banner.value = next;
                  bannerState.value = "overridden";
                },
              }),
          ),
          row(
            {
              label: "Location refresh (seconds)",
              description: "How often the blue dot is updated.",
              state: "inherited",
            },
            () =>
              h(KozmosInput, {
                type: "number",
                defaultValue: 5,
                style: { inlineSize: "96px" },
              }),
          ),
          row(
            {
              label: "Geofencing",
              description: "Notify visitors as they enter a zone.",
              state: "overridden",
              onReset: () => {},
              disabled: true,
              disabledReason: "Turn on Positioning first.",
            },
            () => h(KozmosSwitch),
          ),
        ]);
    },
  }),
};

/** In the compact density, as Pointr Cloud's dashboard draws it. */
export const Compact: Story = {
  render: () => ({
    setup: () => () =>
      list(
        [
          row(
            {
              label: "Analytics",
              description: "Send anonymous usage events to Pointr.",
              state: "inherited",
            },
            () => h(KozmosSwitch, { checked: true }),
          ),
          row(
            {
              label: "Show the banner",
              state: "overridden",
              onReset: () => {},
            },
            () => h(KozmosSwitch, { checked: true }),
          ),
        ],
        { density: "compact" },
      ),
  }),
};
