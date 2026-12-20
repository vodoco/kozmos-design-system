import type { Meta, StoryObj } from "@storybook/vue3";
import { h, ref } from "vue";
import {
  KozmosButton,
  KozmosDialog,
  KozmosDialogContent,
  KozmosDialogDescription,
  KozmosDialogFooter,
  KozmosDialogHeader,
  KozmosDialogTitle,
  KozmosImageCropper,
  KozmosText,
  type KozmosImageCropperCrop,
} from "../../index";

/**
 * Vue's ImageCropper: the stories React's has, with the same names, args
 * and renders, inside the KozmosThemeProvider the Storybook's decorator
 * gives every story, each in React's 320 px column.
 * test/parity/image-cropper.parity.spec.ts draws each in both and holds
 * Vue's render to React's.
 */
type Args = Record<string, unknown>;

// A 1600 × 1200 picture, drawn in the page so the stories need no network:
// a client's logo on a wide background, as an upload would be.
const PICTURE =
  "data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='1600' height='1200'%3E%3Crect width='1600' height='1200' fill='%23DCE7FD'/%3E%3Ccircle cx='800' cy='600' r='360' fill='%23135BEC'/%3E%3Ctext x='800' y='680' text-anchor='middle' fill='white' font-family='sans-serif' font-size='240' font-weight='700'%3EAB%3C/text%3E%3C/svg%3E";

const meta: Meta<Args> = {
  title: "Vue/Core/Inputs/ImageCropper",
  component: KozmosImageCropper,
  parameters: { layout: "padded" },
  args: { src: PICTURE, alt: "Acme Airports logo" },
  decorators: [
    () => ({ template: `<div style="max-inline-size: 320px"><story /></div>` }),
  ],
  render: (args) => ({
    setup: () => () => h(KozmosImageCropper, args as never),
  }),
};

export default meta;
type Story = StoryObj<Args>;

/** A square frame, as a client's logo takes (MAP-32), in the middle at 100%. */
export const Default: Story = {};

/** Any ratio: a 16:9 cover, opened on a frame the product kept. */
export const Landscape: Story = {
  args: {
    aspectRatio: 16 / 9,
    defaultValue: { x: 0.2, y: 0.2, width: 0.6, height: 0.45 },
  },
};

/**
 * What `crop` hands back: the frame as fractions of the image, never
 * pixels. The product crops. `imageLoad` hands back the starting frame,
 * which a product applies if the person changes nothing.
 */
export const CropResult: Story = {
  render: (args) => ({
    setup: () => {
      const crop = ref<KozmosImageCropperCrop | null>(null);
      const set = (next: KozmosImageCropperCrop) => (crop.value = next);
      const percent = (value: number) => `${Math.round(value * 100)}%`;
      return () =>
        h("div", { style: { display: "grid", gap: "12px" } }, [
          h(KozmosImageCropper, {
            ...args,
            onImageLoad: set,
            onCrop: set,
          } as never),
          h(KozmosText, { size: "sm", color: "muted" }, () =>
            crop.value
              ? `x ${percent(crop.value.x)}, y ${percent(crop.value.y)}, ${percent(crop.value.width)} × ${percent(crop.value.height)} of the image`
              : "Loading the image",
          ),
        ]);
    },
  }),
};

/** The crop step in a Dialog, with Apply and Cancel: the logo flow's. */
export const InADialog: Story = {
  render: (args) => ({
    setup: () => {
      const open = ref(false);
      // What Apply would take, as React's story keeps it in a ref.
      const crop = { current: null as KozmosImageCropperCrop | null };
      return () => [
        h(
          KozmosButton,
          { onClick: () => (open.value = true) },
          () => "Frame the logo",
        ),
        h(
          KozmosDialog,
          {
            open: open.value,
            "onUpdate:open": (next: boolean) => (open.value = next),
          },
          () =>
            h(KozmosDialogContent, null, () => [
              h(KozmosDialogHeader, null, () => [
                h(KozmosDialogTitle, null, () => "Frame the logo"),
                h(
                  KozmosDialogDescription,
                  null,
                  () => "Drag the logo, or zoom, until it sits in the square.",
                ),
              ]),
              h(KozmosImageCropper, {
                ...args,
                onCrop: (next: KozmosImageCropperCrop) => {
                  crop.current = next;
                },
              } as never),
              h(KozmosDialogFooter, null, () => [
                h(
                  KozmosButton,
                  { variant: "outline", onClick: () => (open.value = false) },
                  () => "Cancel",
                ),
                h(
                  KozmosButton,
                  { onClick: () => (open.value = false) },
                  () => "Apply",
                ),
              ]),
            ]),
        ),
      ];
    },
  }),
};

/** Without the zoom row: the keyboard and a pinch still zoom. */
export const WithoutZoomControls: Story = {
  args: { showZoomControls: false },
};

export const Disabled: Story = { args: { disabled: true } };
