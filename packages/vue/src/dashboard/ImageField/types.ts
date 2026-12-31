/**
 * Where an image is framed: a rectangle of the image, each side a fraction
 * of the image's own width or height (0 to 1), measured from its top-left
 * corner, whatever the page's direction. Data, not pixels: the product crops
 * (`x * naturalWidth` and so on), on its server or in a canvas.
 */
export interface KozmosImageFieldCrop {
  x: number;
  y: number;
  width: number;
  height: number;
}

/**
 * One image of the field. `id`, `src` and `alt` are POIMediaPresentation's
 * shape (@kozmos-ds/product-contracts), so a place's media list passes in
 * as it is.
 */
export interface KozmosImageFieldImage {
  /** The product's key for the image; the field makes one for an image it adds. */
  id: string;
  /**
   * Where it is drawn from: the URL a person pasted, the product's URL once
   * it has uploaded a file, or, for a file just picked, an object URL the
   * field made (and revokes once the image leaves the field, removed or
   * given the product's own URL, or the field unmounts).
   */
  src: string;
  /** Its text alternative, which the field edits. */
  alt: string;
  /** The file a person picked, until the product uploads it and drops it. */
  file?: File;
  /** Its frame, with `aspectRatio`; unset, the image is framed in its middle. */
  crop?: KozmosImageFieldCrop;
}

/** The field's words, in the product's language. Each has an English default. */
export interface KozmosImageFieldLabels {
  /** The live count beside the label: "2 of 7 images". */
  count: (count: number, max: number) => string;
  /** The upload button's name. */
  upload: string;
  /** The drop zone's first words, and what follows them. */
  browse: string;
  drop: string;
  /** The line under the drop zone; by default the types, the size limit and the ratio. */
  hint?: string;
  urlLabel: string;
  urlPlaceholder: string;
  addUrl: string;
  invalidUrl: string;
  wrongType: (fileName: string, allowed: string) => string;
  tooLarge: (fileName: string, limit: string) => string;
  tooMany: (left: number) => string;
  altText: (position: number) => string;
  preview: (position: number) => string;
  frame: (position: number) => string;
  remove: (position: number) => string;
  /** The preview's title; its description is the image's alt text. */
  previewTitle: (position: number) => string;
  /** Said in the preview when the image has no alt text yet. */
  noAlt: string;
  cropTitle: string;
  /** How to work the cropper, read with it. */
  cropHelp: string;
  /** The cropper's name. */
  cropRegion: string;
  /** Said after each move or zoom; every number is a whole percentage. */
  cropStatus: (frame: { left: number; top: number; zoom: number }) => string;
  zoomIn: string;
  zoomOut: string;
  /** The zoom Slider's name, between Zoom out and Zoom in. */
  zoom: string;
  apply: string;
  cancel: string;
  close: string;
}
