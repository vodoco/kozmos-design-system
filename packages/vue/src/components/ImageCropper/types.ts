/**
 * ImageCropper's public types, written out so the package's declarations
 * name nothing outside it (`types.check.ts` holds them to the recipe's).
 */

/**
 * Where an image is framed: a rectangle of the image, each side a fraction
 * of the image's own width or height (0 to 1), measured from its top-left
 * corner, whatever the page's direction. Data, not pixels: the product
 * crops (`x * naturalWidth` and so on), on its server or in a canvas.
 */
export interface KozmosImageCropperCrop {
  x: number;
  y: number;
  width: number;
  height: number;
}

/** What `status-label` is given: every number a whole percentage. */
export interface KozmosImageCropperStatus {
  /** The frame's left edge, from the image's left. */
  left: number;
  /** The frame's top edge, from the image's top. */
  top: number;
  /** The zoom: 100 shows the most of the image the ratio allows. */
  zoom: number;
}
