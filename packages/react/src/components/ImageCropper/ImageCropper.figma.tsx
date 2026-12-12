import figma from "@figma/code-connect";
import { ImageCropper } from "./ImageCropper";

const imageCropperUrl =
  "https://figma.com/design/Yj4O8p6Y9h2Sa9zJVoAiVY?node-id=2516-15104";

const imageCropperProps = {
  aspectRatio: figma.enum("Ratio", {
    Square: 1,
    // 16 / 9, written out: Code Connect keeps a literal, not an expression.
    Landscape: 1.7777777777777777,
  }),
};

// GAP-273: the ImageCropper set, built by the importer in the live file.
// Zoom Controls on is ImageCropper's default; off is showZoomControls={false},
// written out: Code Connect writes nothing for a prop mapped to false.
figma.connect(ImageCropper, imageCropperUrl, {
  variant: { "Zoom Controls": true },
  props: imageCropperProps,
  example: ({ aspectRatio }) => (
    <ImageCropper
      src="/logo.png"
      alt="Client logo"
      aspectRatio={aspectRatio}
      onCrop={(crop) => console.log(crop)}
    />
  ),
});

figma.connect(ImageCropper, imageCropperUrl, {
  variant: { "Zoom Controls": false },
  props: imageCropperProps,
  example: ({ aspectRatio }) => (
    <ImageCropper
      src="/logo.png"
      alt="Client logo"
      aspectRatio={aspectRatio}
      showZoomControls={false}
      onCrop={(crop) => console.log(crop)}
    />
  ),
});
