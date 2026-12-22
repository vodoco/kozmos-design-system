import type { Meta, StoryObj } from "@storybook/vue3";
import { h, ref, type VNode } from "vue";
import {
  Accessibility,
  InfoCircle as Info,
  NavigationPointer01 as Focus,
  NavigationPointerOff01 as NoPosition,
} from "@kozmos-ds/icons/vue";
import { KozmosMapControlButton } from "../../index";

/**
 * Vue's MapControlButton: the stories React's has, with the same names and
 * args, each drawn as React's story draws it, inside the
 * KozmosThemeProvider the Storybook's decorator gives every story.
 * test/parity draws each of React's in both and holds Vue's render to
 * React's. React's `icon` node is Vue's `icon` slot: each story's `icon`
 * arg draws it.
 */
type Args = Record<string, unknown>;

/** The control, its `icon` arg drawn in its `icon` slot. */
const control = ({ icon, ...props }: Args) =>
  h(
    KozmosMapControlButton,
    props as never,
    icon ? { icon: icon as () => VNode } : undefined,
  );

const meta: Meta<Args> = {
  title: "Vue/SDK/Map controls/MapControlButton",
  component: KozmosMapControlButton,
  parameters: { layout: "centered" },
  // React's `fn()` handler: a press, heard and dropped.
  args: { onClick: () => {} },
  render: (args) => ({ setup: () => () => control(args) }),
};

export default meta;
type Story = StoryObj<Args>;

export const IconOnly: Story = {
  args: {
    icon: () => h(Info),
    label: "Map information",
  },
};

export const LabelledState: Story = {
  args: {
    icon: () => h(Focus),
    label: "Focus",
    presentation: "labelled",
    pressed: false,
    stateLabel: "Off",
  },
};

export const StackedState: Story = {
  args: {
    icon: () => h(Focus),
    label: "Focus",
    labelPlacement: "stacked",
    presentation: "labelled",
    pressed: true,
    stateLabel: "On",
  },
};

/**
 * A state that says it all, drawn alone: the SDK's "No Location" has no
 * "Focus" over it. The name still starts what a screen reader hears —
 * "Focus, No Location".
 */
export const StateAlone: Story = {
  args: {
    icon: () => h(NoPosition),
    label: "Focus",
    labelPlacement: "stacked",
    presentation: "labelled",
    pressed: false,
    showLabel: false,
    stateLabel: "No Location",
  },
};

export const FilledEmphasis: Story = {
  args: {
    emphasis: "filled",
    icon: () => h(Focus),
    label: "Focus",
    presentation: "labelled",
    pressed: true,
    stateLabel: "On",
  },
};

/** A toggle that says its new mode as it changes, then collapses back. */
const toggled = (args: Args) => ({
  setup() {
    const on = ref(false);
    return () =>
      control({
        ...args,
        pressed: on.value,
        stateLabel: on.value ? "On" : "Off",
        onClick: () => {
          on.value = !on.value;
        },
      });
  },
});

/**
 * A map mode toggle at rest is icon-only. When its mode changes it widens to
 * say which mode it is now, waits long enough to be read, and collapses back
 * so it stops covering the map. `reveal-on-change` is that behaviour.
 */
export const RevealsOnChange: Story = {
  args: {
    icon: () => h(Focus),
    label: "Focus",
    labelPlacement: "stacked",
    revealOnChange: true,
  },
  render: toggled,
};

/**
 * A change that takes time to settle reveals its new state once the work is
 * done: `reveal-delay` is the recalculation the SDK's step-free toggle waits
 * out before it says "On".
 */
export const RevealsAfterWork: Story = {
  args: {
    icon: () => h(Accessibility, { size: 24 }),
    label: "Step-free",
    labelPlacement: "stacked",
    revealDelay: 1400,
    revealDuration: 3000,
    revealOnChange: true,
  },
  render: toggled,
};
