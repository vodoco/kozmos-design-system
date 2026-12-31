import type { Meta, StoryObj } from "@storybook/vue3";
import { h } from "vue";
import { KozmosCard, KozmosCardContent } from "../../components/Card/Card";
import { KozmosImageField, type KozmosImageFieldImage } from "../index";

/**
 * Vue's ImageField, a Dashboard module (`@kozmos-ds/vue/dashboard`): the
 * stories React's has, with the same names and args. test/parity draws each
 * of React's in both and holds Vue's render to React's.
 */
type Args = Record<string, unknown>;

// The images are drawn in place, as SVG, so a story never waits on a network.
const picture = (label: string, color: string) =>
  `data:image/svg+xml,${encodeURIComponent(
    `<svg xmlns="http://www.w3.org/2000/svg" width="1600" height="1200" viewBox="0 0 1600 1200"><rect width="1600" height="1200" fill="${color}"/><text x="800" y="600" text-anchor="middle" dominant-baseline="middle" font-family="system-ui" font-size="96" fill="#17191c">${label}</text></svg>`,
  )}`;

const images: KozmosImageFieldImage[] = [
  {
    id: "entrance",
    src: picture("Entrance", "#dff3ef"),
    alt: "Main entrance, from the car park",
    crop: { x: 0, y: 0.125, width: 1, height: 0.75 },
  },
  {
    id: "counter",
    src: picture("Counter", "#f4e6ff"),
    alt: "",
    crop: { x: 0.25, y: 0.3, width: 0.5, height: 0.375 },
  },
];

const meta: Meta<Args> = {
  title: "Vue/Dashboard/ImageField",
  component: KozmosImageField,
  // In the form side panel it lives in (CLOUD-UI-001), 400 wide.
  decorators: [
    () => ({
      components: { KozmosCard, KozmosCardContent },
      template: `<KozmosCard style="max-inline-size: 25rem"><KozmosCardContent><story /></KozmosCardContent></KozmosCard>`,
    }),
  ],
  args: {
    label: "Images",
    max: 7,
    maxSize: 2 * 1024 * 1024,
    aspectRatio: 16 / 9,
    defaultValue: images,
  },
  render: (args) => ({
    setup: () => () => h(KozmosImageField, args as never),
  }),
};

export default meta;
type Story = StoryObj<Args>;

/**
 * Pointr Cloud's Images: up to seven, JPG or PNG, 2 MB each, framed at
 * 16:9. Each image has its alt text, Preview, Frame and Remove.
 */
export const Default: Story = {};

/** Pointr Cloud's Logo: one image, and none yet. */
export const Logo: Story = {
  args: { label: "Logo", max: 1, aspectRatio: 1, defaultValue: [] },
};

/** Full: the count says so, and the drop zone and the URL row are off. */
export const Full: Story = {
  args: { max: 2 },
};

/** Without a ratio, there is no cropper: each image is drawn whole. */
export const NoRatio: Story = {
  args: { aspectRatio: undefined },
};

export const Disabled: Story = {
  args: { disabled: true },
};

/**
 * Right to left: the field mirrors, its words in the product's language;
 * an image's own pixels do not.
 */
export const RightToLeft: Story = {
  args: {
    dir: "rtl",
    label: "الصور",
    labels: {
      count: (count: number, max: number) => `${count} من ${max}`,
      upload: "تحميل صورة",
      browse: "تصفح",
      drop: "أو اسحب صورة إلى هنا",
      urlLabel: "رابط الصورة",
      addUrl: "إضافة",
      altText: (n: number) => `النص البديل، الصورة ${n}`,
      preview: (n: number) => `معاينة الصورة ${n}`,
      frame: (n: number) => `تأطير الصورة ${n}`,
      remove: (n: number) => `إزالة الصورة ${n}`,
    },
  },
};
