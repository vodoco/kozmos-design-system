import type { Meta, StoryObj } from "@storybook/vue3";
import { defineComponent, h, ref } from "vue";
import { KozmosButton, KozmosScannerViewfinder } from "../../index";

/**
 * Vue's ScannerViewfinder: the stories React's has, with the same names.
 * test/parity/scanner-viewfinder.parity.spec.ts draws them in both.
 */
const meta: Meta<typeof KozmosScannerViewfinder> = {
  title: "Vue/Core/Media/ScannerViewfinder",
  component: KozmosScannerViewfinder,
  parameters: { layout: "fullscreen" },
  // It fills the box it is put in: a phone's window here.
  decorators: [
    () => ({ template: '<div style="height: 640px"><story /></div>' }),
  ],
};

export default meta;
type Story = StoryObj<Record<string, unknown>>;

const words = {
  title: "Scan a code",
  closeLabel: "Close the scanner",
  frameLabel: "Hold the code inside the square",
  hint: "Point the camera at the code on the wall.",
};

/** A stand-in for the camera's picture: a wall with a label on it. */
const wall = `data:image/svg+xml,${encodeURIComponent(
  '<svg xmlns="http://www.w3.org/2000/svg" width="390" height="640" viewBox="0 0 390 640"><path fill="#4a5562" d="M0 0h390v640H0z"/><path stroke="#39434e" stroke-width="3" d="M0 90h390M0 270h390M0 450h390M80 0v640M310 0v640"/><rect width="110" height="110" x="140" y="220" fill="#e4e7ea" rx="16"/><path fill="#17191c" d="M158 238h24v24h-24zM208 238h24v24h-24zM158 288h24v24h-24zM192 250h8v22h-8zM196 282h14v10h-14zM218 296h14v8h-14zM204 300h8v12h-8z"/></svg>',
)}`;
const picture = () => h("img", { src: wall, alt: "" });

/** Over the picture your app draws: a `<video>` in an app, a still here. */
export const Default: Story = {
  render: () => () =>
    h(KozmosScannerViewfinder, words, {
      default: picture,
      action: () =>
        h(KozmosButton, { variant: "link" }, () => "Enter a code instead"),
    }),
};

const Reads = defineComponent({
  setup() {
    const read = ref(true);
    return () =>
      h(
        KozmosScannerViewfinder,
        {
          ...words,
          detected: read.value,
          hint: read.value ? "Code found." : words.hint,
        },
        {
          default: picture,
          action: () =>
            h(
              KozmosButton,
              { variant: "link", onClick: () => (read.value = !read.value) },
              () => (read.value ? "Scan another" : "Enter a code instead"),
            ),
        },
      );
  },
});

/** Your app has read a code. The hint says so too, and the square stays. */
export const Detected: Story = { render: () => () => h(Reads) };
