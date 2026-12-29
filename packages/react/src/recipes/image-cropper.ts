/**
 * ImageCropper's recipe (GAP-273, MAP-32): the classes its box, frame,
 * image and zoom row are drawn with, its words, and the geometry of a frame
 * on an image — the largest frame of a ratio, a frame held inside the
 * image, a zoom about the frame's middle, a key's move, a drag's or a
 * pinch's — for every framework that draws one. React's `ImageCropper` and
 * Vue's `KozmosImageCropper` draw and compute from it. Framework-free
 * (`recipes.framework-free.test.ts`).
 */

/**
 * A frame on an image: each side a fraction of the image's own width or
 * height (0 to 1), from its top-left corner. React's `ImageCropperCrop`.
 */
export interface ImageCropperFrame {
  x: number;
  y: number;
  width: number;
  height: number;
}

/** What a status is said from: every number a whole percentage. */
export interface ImageCropperPlace {
  left: number;
  top: number;
  zoom: number;
}

export interface ImageCropperSize {
  width: number;
  height: number;
}

/** One zoom step, in or out, from a key or a button. */
export const IMAGE_CROPPER_ZOOM_STEP = 1.25;
/** One arrow key moves the frame by a tenth of itself. */
export const IMAGE_CROPPER_PAN_STEP = 0.1;

export const imageCropperClamp = (value: number, min: number, max: number) =>
  Math.min(Math.max(value, min), max);

/** What is said after a move or a zoom, unless the product says otherwise. */
export const defaultImageCropperStatus = ({
  left,
  top,
  zoom,
}: ImageCropperPlace) =>
  `Frame ${left}% from the left, ${top}% from the top, zoom ${zoom}%.`;

/** The image's frame at zoom 1: the largest of the ratio's shape it holds. */
export function imageCropperBaseFrame(
  natural: ImageCropperSize,
  ratio: number,
): ImageCropperSize {
  const width = Math.min(natural.width, natural.height * ratio);
  return {
    width: width / natural.width,
    height: width / ratio / natural.height,
  };
}

/** A frame at `zoom`, its top-left at x and y, held inside the image. */
export function imageCropperPlace(
  base: ImageCropperSize,
  x: number,
  y: number,
  zoom: number,
  maxZoom: number,
): ImageCropperFrame {
  const z = imageCropperClamp(zoom, 1, maxZoom);
  const width = base.width / z;
  const height = base.height / z;
  return {
    x: imageCropperClamp(x, 0, 1 - width),
    y: imageCropperClamp(y, 0, 1 - height),
    width,
    height,
  };
}

export const imageCropperZoomOf = (
  base: ImageCropperSize,
  crop: ImageCropperFrame,
) => base.width / crop.width;

/** A frame given in, made one this image and ratio can have. */
export function imageCropperNormalise(
  base: ImageCropperSize,
  crop: ImageCropperFrame | undefined,
  maxZoom: number,
): ImageCropperFrame {
  if (!crop) {
    const width = base.width;
    const height = base.height;
    return imageCropperPlace(
      base,
      (1 - width) / 2,
      (1 - height) / 2,
      1,
      maxZoom,
    );
  }
  return imageCropperPlace(
    base,
    crop.x,
    crop.y,
    imageCropperZoomOf(base, crop),
    maxZoom,
  );
}

/**
 * The image drawn so that `crop` fills its box: the box has the crop's
 * shape, and the image is scaled and moved under it. Physical left and top,
 * not logical sides: an image's pixels do not mirror right to left.
 */
export function imageCropperFramedStyle(crop: ImageCropperFrame) {
  // Four places of a percentage are far finer than a pixel.
  const percent = (value: number) => `${Number(value.toFixed(4))}%`;
  return {
    width: percent(100 / crop.width),
    height: percent(100 / crop.height),
    left: percent((-crop.x / crop.width) * 100),
    top: percent((-crop.y / crop.height) * 100),
  };
}

export const imageCropperSameFrame = (
  a: ImageCropperFrame,
  b: ImageCropperFrame,
) =>
  Math.abs(a.x - b.x) < 1e-9 &&
  Math.abs(a.y - b.y) < 1e-9 &&
  Math.abs(a.width - b.width) < 1e-9 &&
  Math.abs(a.height - b.height) < 1e-9;

/** The frame at zoom `to`, about `from`'s middle, so what is centred stays centred. */
export function imageCropperZoomAbout(
  base: ImageCropperSize,
  from: ImageCropperFrame,
  to: number,
  maxZoom: number,
) {
  const z = imageCropperClamp(to, 1, maxZoom);
  return imageCropperPlace(
    base,
    from.x + from.width / 2 - base.width / z / 2,
    from.y + from.height / 2 - base.height / z / 2,
    z,
    maxZoom,
  );
}

/**
 * A frame drawn for one ratio's largest frame (`from`), held to another's
 * (`to`) when the cropper's aspectRatio changes: the same zoom about the
 * same middle, so what was framed stays framed, unstretched (GAP-320).
 */
export function imageCropperReframe(
  from: ImageCropperSize,
  to: ImageCropperSize,
  crop: ImageCropperFrame,
  maxZoom: number,
) {
  return imageCropperZoomAbout(
    to,
    crop,
    imageCropperZoomOf(from, crop),
    maxZoom,
  );
}

/**
 * A controlled frame held to this ratio's largest frame (`base`). A value
 * in the ratio's shape (within 1%, as an owner may round it) is held as it
 * is, its corner and zoom kept. One in another shape, as a value set for
 * the ratio before, is re-framed as an uncontrolled frame is, the same zoom
 * about the same middle, so a controlled cropper and an uncontrolled one
 * frame alike (GAP-320).
 */
export function imageCropperControlled(
  natural: ImageCropperSize,
  base: ImageCropperSize,
  ratio: number,
  crop: ImageCropperFrame | undefined,
  maxZoom: number,
): ImageCropperFrame {
  if (!crop || !(crop.width > 0) || !(crop.height > 0))
    return imageCropperNormalise(base, crop, maxZoom);
  const shape = (crop.width * natural.width) / (crop.height * natural.height);
  if (Math.abs(shape / ratio - 1) <= 0.01)
    return imageCropperNormalise(base, crop, maxZoom);
  return imageCropperReframe(
    imageCropperBaseFrame(natural, shape),
    base,
    crop,
    maxZoom,
  );
}

/**
 * The arrow keys' moves, physical in right to left too: an image does not
 * mirror.
 */
export const IMAGE_CROPPER_ARROWS: Record<string, [number, number]> = {
  ArrowLeft: [-1, 0],
  ArrowRight: [1, 0],
  ArrowUp: [0, -1],
  ArrowDown: [0, 1],
};

/** What a key does: a move, a zoom in or out, or nothing. */
export function imageCropperKey(
  key: string,
): { move: [number, number] } | { zoom: "in" | "out" } | null {
  const move = IMAGE_CROPPER_ARROWS[key];
  if (move) return { move };
  if (key === "+" || key === "=") return { zoom: "in" };
  if (key === "-" || key === "_") return { zoom: "out" };
  return null;
}

/** The frame a key's move takes it to, by a tenth of itself. */
export function imageCropperMoved(
  base: ImageCropperSize,
  crop: ImageCropperFrame,
  step: [number, number],
  maxZoom: number,
) {
  return imageCropperPlace(
    base,
    crop.x + step[0] * crop.width * IMAGE_CROPPER_PAN_STEP,
    crop.y + step[1] * crop.height * IMAGE_CROPPER_PAN_STEP,
    imageCropperZoomOf(base, crop),
    maxZoom,
  );
}

export interface ImageCropperPoint {
  clientX: number;
  clientY: number;
}

/** Where a gesture starts: the pointers' middle, how far apart, the frame. */
export interface ImageCropperGesture extends ImageCropperPoint {
  distance: number;
  crop: ImageCropperFrame;
}

/** A gesture from the pointers held, one or two; null for none. */
export function imageCropperGesture(
  points: ImageCropperPoint[],
  crop: ImageCropperFrame | null,
): ImageCropperGesture | null {
  if (!crop || points.length === 0) return null;
  const [a, b] = points;
  return {
    clientX: b ? (a.clientX + b.clientX) / 2 : a.clientX,
    clientY: b ? (a.clientY + b.clientY) / 2 : a.clientY,
    distance: b ? Math.hypot(a.clientX - b.clientX, a.clientY - b.clientY) : 0,
    crop,
  };
}

/**
 * The frame a drag or a pinch takes it to, in a box of `box`'s size. The
 * frame keeps its middle under the pinch, then follows the drag: dragging
 * the image right shows more of its left, so it moves left.
 */
export function imageCropperDragged(
  base: ImageCropperSize,
  start: ImageCropperGesture,
  points: ImageCropperPoint[],
  box: ImageCropperSize,
  maxZoom: number,
) {
  const [a, b] = points;
  const clientX = b ? (a.clientX + b.clientX) / 2 : a.clientX;
  const clientY = b ? (a.clientY + b.clientY) / 2 : a.clientY;
  const scale =
    b && start.distance
      ? Math.hypot(a.clientX - b.clientX, a.clientY - b.clientY) /
        start.distance
      : 1;
  const z = imageCropperClamp(
    imageCropperZoomOf(base, start.crop) * scale,
    1,
    maxZoom,
  );
  const width = base.width / z;
  const height = base.height / z;
  const middleX =
    start.crop.x +
    start.crop.width / 2 -
    ((clientX - start.clientX) / box.width) * start.crop.width;
  const middleY =
    start.crop.y +
    start.crop.height / 2 -
    ((clientY - start.clientY) / box.height) * start.crop.height;
  return imageCropperPlace(
    base,
    middleX - width / 2,
    middleY - height / 2,
    z,
    maxZoom,
  );
}

/** Where a frame is, as its status is said from it. */
export const imageCropperPlaceOf = (
  base: ImageCropperSize,
  crop: ImageCropperFrame,
): ImageCropperPlace => ({
  left: Math.round(crop.x * 100),
  top: Math.round(crop.y * 100),
  zoom: Math.round(imageCropperZoomOf(base, crop) * 100),
});

export const IMAGE_CROPPER_CLASS = "kozmos-image-cropper";
/**
 * The frame draws the focus ring every Kozmos control draws, from its
 * utilities. kozmos-reset, or the provider's preflight takes the line its
 * `::after` draws round it.
 */
export const IMAGE_CROPPER_FRAME_CLASS =
  "kozmos-reset kozmos-image-cropper-frame ring-offset-background focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2";
export const IMAGE_CROPPER_IMAGE_CLASS = "kozmos-image-cropper-image";
export const IMAGE_CROPPER_ZOOM_CLASS = "kozmos-image-cropper-zoom";
export const IMAGE_CROPPER_SLIDER_CLASS = "kozmos-image-cropper-slider";
