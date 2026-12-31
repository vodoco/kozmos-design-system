import type { Meta, StoryObj } from "@storybook/vue3";
import { h } from "vue";
import { KozmosFileUpload } from "../../index";

/**
 * Vue's FileUpload: the stories React's has, with the same names, each drawn
 * as React's story draws it, inside the KozmosThemeProvider the Storybook's
 * decorator gives every story. test/parity/file-upload.parity.spec.ts draws
 * each in both and holds Vue's render to React's.
 */
type Args = Record<string, unknown>;

const meta: Meta<Args> = {
  title: "Vue/Core/Inputs/FileUpload",
  component: KozmosFileUpload,
  parameters: { layout: "centered" },
};

export default meta;
type Story = StoryObj<Args>;

const inBox = (props: Args) => () =>
  h("div", { class: "w-96" }, [h(KozmosFileUpload, props)]);

export const Default: Story = {
  render: (args) => ({
    setup: () =>
      inBox({
        accept: ".jpg,.png,.pdf",
        helperText: "Images and PDFs up to 8 MB.",
        label: "Attachment",
        maxSize: 8 * 1024 * 1024,
        ...args,
      }),
  }),
};

export const Multiple: Story = {
  render: () => ({
    setup: () =>
      inBox({
        multiple: true,
        maxFiles: 3,
        label: "Documents",
        emptyDescription: "Drop up to three files.",
      }),
  }),
};

// Files a visitor chose before, so the list and its rows are drawn (GAP-401).
const plans = [
  new File([new Uint8Array(248_000)], "ground-floor.pdf", {
    type: "application/pdf",
  }),
  new File(
    [new Uint8Array(1_640_000)],
    "north-terminal-level-2-security-and-gates-b1-to-b38-as-built.pdf",
    { type: "application/pdf" },
  ),
];

export const HeldFiles: Story = {
  render: () => ({
    setup: () =>
      inBox({
        multiple: true,
        maxFiles: 3,
        label: "Floor plans",
        helperText: "PDF, up to 10 MB each.",
        accept: ".pdf",
        defaultFiles: plans,
      }),
  }),
};

export const Error: Story = {
  render: () => ({
    setup: () =>
      inBox({ label: "Evidence", error: "Upload at least one document." }),
  }),
};

// A client's logo, as New Client picks it (GAP-270): a square picture file,
// made here so the story needs no network.
const acmeLogo = new File(
  [
    '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64"><rect width="64" height="64" fill="#1F2A44"/><circle cx="32" cy="32" r="16" fill="#F2B544"/></svg>',
  ],
  "acme-logo.svg",
  { type: "image/svg+xml" },
);

export const ImagePreview: Story = {
  render: () => ({
    setup: () =>
      inBox({
        preview: "image",
        label: "Logo",
        previewAlt: "Acme logo",
        helperText: "PNG, JPG or SVG, up to 2 MB.",
        maxSize: 2 * 1024 * 1024,
        defaultFiles: [acmeLogo],
      }),
  }),
};

export const ImagePreviewEmpty: Story = {
  render: () => ({
    setup: () =>
      inBox({
        preview: "image",
        label: "Logo",
        helperText: "PNG, JPG or SVG, up to 2 MB.",
        maxSize: 2 * 1024 * 1024,
      }),
  }),
};
