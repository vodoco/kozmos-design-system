import type { Meta, StoryObj } from "@storybook/vue3";
import { defineComponent, h, ref } from "vue";
import {
  KozmosButton,
  KozmosInactivityPrompt,
  KozmosStack,
  KozmosText,
  type KozmosInactivityReason,
} from "../../index";

/**
 * Vue's InactivityPrompt (decision 354): the stories React's has, with their
 * names. test/parity/inactivity-prompt.parity.spec.ts draws it in both, asking
 * and answered.
 */
type Args = Record<string, unknown>;

const SAID: Record<KozmosInactivityReason | "kept", string> = {
  kept: "Someone is still there.",
  pressed: "Started over: they asked to.",
  timeout: "Started over: nobody answered.",
};

/** A screen that is left alone, from the button's press on or from the start. */
const LeftAlone = defineComponent({
  inheritAttrs: false,
  props: { left: Boolean },
  setup(props, { attrs }) {
    const left = ref(props.left);
    const said = ref("");
    const say = (what: keyof typeof SAID) => {
      left.value = false;
      said.value = SAID[what];
    };
    return () =>
      h(KozmosStack, { gap: 4, align: "start" }, () => [
        h(
          KozmosText,
          () =>
            "Press the button, then touch nothing. It asks after three seconds.",
        ),
        h(
          KozmosButton,
          {
            variant: "outline",
            onClick: () => {
              said.value = "";
              left.value = true;
            },
          },
          () => "Leave the screen alone",
        ),
        h(KozmosText, { role: "status" }, () => said.value),
        h(KozmosInactivityPrompt, {
          ...attrs,
          enabled: left.value,
          onKeep: () => say("kept"),
          onStartOver: say,
        }),
      ]);
  },
});

const meta: Meta<Args> = {
  title: "Vue/Core/Overlays/InactivityPrompt",
  component: KozmosInactivityPrompt,
  args: { after: 3 },
};

export default meta;
type Story = StoryObj<Args>;

/** Nobody touches the screen for three seconds: it asks. */
export const Default: Story = {
  render: (args) => ({ setup: () => () => h(LeftAlone, args) }),
};

/** On a route, with its own words, and minutes to answer in. */
export const OnARoute: Story = {
  args: {
    after: 0,
    countdown: 300,
    description: (seconds: number) =>
      `This route closes in ${Math.ceil(seconds / 60)} minutes.`,
    keepLabel: "Keep this route",
  },
  render: (args) => ({
    setup: () => () => h(LeftAlone, { ...args, left: true }),
  }),
};
