import type { Meta, StoryObj } from "@storybook/vue3";
import { defineComponent, h, ref, type ComponentPublicInstance } from "vue";
import {
  KozmosButton,
  KozmosHotspot,
  KozmosStack,
  KozmosThemeProvider,
  KozmosTourStep,
} from "../../index";

/**
 * Vue's Hotspot: the stories React's has, with the same names, inside the
 * KozmosThemeProvider the Storybook's decorator gives every story. A template
 * ref on a KozmosButton is what it marks.
 * test/parity/hotspot.parity.spec.ts draws them in both.
 */
type Instance = ComponentPublicInstance | null;

const meta: Meta<typeof KozmosHotspot> = {
  title: "Vue/Core/Overlays/Hotspot",
  component: KozmosHotspot,
};

export default meta;
type Story = StoryObj<Record<string, unknown>>;

/** Three controls, the middle one marked. */
const Tools = defineComponent({
  setup() {
    const room = ref<Instance>(null);
    return () =>
      h(
        KozmosStack,
        { direction: "row", gap: 2, wrap: "wrap", class: "p-6" },
        () => [
          h(KozmosButton, { variant: "outline" }, () => "Select"),
          h(
            KozmosButton,
            { ref: room, variant: "outline" },
            () => "Draw a room",
          ),
          h(KozmosButton, { variant: "outline" }, () => "Publish"),
          h(KozmosHotspot, { target: room.value }),
        ],
      );
  },
});

/**
 * The control to press, marked: three ripples, then a still circle, and one
 * ripple more when it is hovered or focused.
 */
export const Default: Story = {
  render: () => ({ setup: () => () => h(Tools) }),
};

/**
 * On the control a tour step wants pressed, over the step's dim. The step and
 * the hotspot take the same ref.
 */
export const InATour: Story = {
  render: (_args, { viewMode }: { viewMode?: string }) => ({
    setup: () => {
      const room = ref<Instance>(null);
      // Shut on the docs page, where an open step would dim the page's text.
      const open = ref(viewMode !== "docs");
      const shut = () => {
        open.value = false;
      };
      return () =>
        h(
          KozmosStack,
          { gap: 4, class: "p-6", style: { minHeight: "24rem" } },
          () => [
            h(KozmosStack, { direction: "row", gap: 2, wrap: "wrap" }, () => [
              h(
                KozmosButton,
                { ref: room, variant: "outline" },
                () => "Draw a room",
              ),
              h(
                KozmosButton,
                {
                  variant: "ghost",
                  onClick: () => {
                    open.value = true;
                  },
                },
                () => "Show the step",
              ),
            ]),
            h(KozmosHotspot, { target: room.value, visible: open.value }),
            h(
              KozmosTourStep,
              {
                open: open.value,
                target: room.value,
                side: "bottom",
                align: "start",
                step: 2,
                stepCount: 3,
                onNext: shut,
                onClose: shut,
              },
              {
                tourLabel: () => "Add a room",
                title: () => "Draw a room",
                body: () =>
                  "Click each corner of the room, then click the first again.",
              },
            ),
          ],
        );
    },
  }),
};

/** In a right-to-left interface it sits on the corner at the line's end. */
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
        () => h(Tools),
      ),
  }),
};
