/** Where an image is framed: a rectangle of it, each side a fraction of it. */
export interface ImageFieldFrame {
  x: number;
  y: number;
  width: number;
  height: number;
}

/** The field's words, in English: what a product leaves out of `labels`. */
export const IMAGE_FIELD_LABELS = {
  count: (count: number, max: number) =>
    `${count} of ${max} ${max === 1 ? "image" : "images"}`,
  upload: "Upload an image",
  browse: "Browse",
  drop: "or drag an image here",
  urlLabel: "Image URL",
  urlPlaceholder: "https://",
  addUrl: "Add",
  invalidUrl: "Enter a web address that starts with https:// or http://.",
  wrongType: (name: string, allowed: string) =>
    `${name} is not one of ${allowed}.`,
  tooLarge: (name: string, limit: string) => `${name} is larger than ${limit}.`,
  tooMany: (left: number) =>
    left === 1
      ? "Add one more image at most."
      : `Add ${left} more images at most.`,
  altText: (n: number) => `Alt text, image ${n}`,
  preview: (n: number) => `Preview image ${n}`,
  frame: (n: number) => `Frame image ${n}`,
  remove: (n: number) => `Remove image ${n}`,
  previewTitle: (n: number) => `Image ${n}`,
  noAlt: "No alt text yet.",
  cropTitle: "Frame the image",
  cropHelp:
    "Drag the image, or use the arrow keys to move the frame and plus and minus to zoom.",
  cropRegion: "Image frame",
  cropStatus: ({
    left,
    top,
    zoom,
  }: {
    left: number;
    top: number;
    zoom: number;
  }) => `Frame ${left}% from the left, ${top}% from the top, zoom ${zoom}%.`,
  zoomIn: "Zoom in",
  zoomOut: "Zoom out",
  zoom: "Zoom",
  apply: "Apply",
  cancel: "Cancel",
  close: "Close",
};

function formatBytes(bytes: number) {
  const units = ["B", "KB", "MB", "GB"];
  let value = bytes;
  let unit = 0;
  while (value >= 1024 && unit < units.length - 1) {
    value /= 1024;
    unit += 1;
  }
  return `${Number.isInteger(value) ? value : value.toFixed(1)} ${units[unit]}`;
}

function acceptTokens(accept: string) {
  return accept
    .split(",")
    .map((token) => token.trim().toLowerCase())
    .filter(Boolean);
}

/** What a person reads for the allowed types: "JPG, PNG". */
function typeNames(accept: string) {
  const names = acceptTokens(accept).map((token) => {
    if (token === "image/jpeg" || token === ".jpg" || token === ".jpeg")
      return "JPG";
    if (token.endsWith("/*")) return token.slice(0, -2);
    return token.replace(/^.*[/.]/, "").toUpperCase();
  });
  return Array.from(new Set(names)).join(", ");
}

/** Whether a file is one `accept` allows, as the picker reads it. */
function accepts(accept: string, file: File) {
  const tokens = acceptTokens(accept);
  if (tokens.length === 0) return true;
  const name = file.name.toLowerCase();
  const type = file.type.toLowerCase();
  return tokens.some((token) =>
    token.startsWith(".")
      ? name.endsWith(token)
      : token.endsWith("/*")
        ? type.startsWith(token.slice(0, -1))
        : type === token,
  );
}

/** 16 / 9 as "16:9". */
function ratioName(ratio: number) {
  for (let height = 1; height <= 32; height += 1) {
    const width = ratio * height;
    if (Math.abs(width - Math.round(width)) < 1e-6)
      return `${Math.round(width)}:${height}`;
  }
  return ratio.toFixed(2);
}

/** The line under the drop zone: the types, the size limit and the ratio. */
export const imageFieldHint = (
  accept: string,
  maxSize: number | undefined,
  aspectRatio: number | undefined,
) =>
  [
    typeNames(accept),
    maxSize ? `Max ${formatBytes(maxSize)}` : null,
    aspectRatio ? ratioName(aspectRatio) : null,
  ]
    .filter(Boolean)
    .join(" · ");

/**
 * Why a pick or a drop is refused, in the field's words, or null: more files
 * than there is room for, then a type `accept` leaves out, then one too large.
 */
export function imageFieldRefusal(
  files: File[],
  {
    left,
    accept,
    maxSize,
    labels,
  }: {
    left: number;
    accept: string;
    maxSize: number | undefined;
    labels: Pick<
      typeof IMAGE_FIELD_LABELS,
      "tooMany" | "wrongType" | "tooLarge"
    >;
  },
) {
  if (files.length > left) return labels.tooMany(left);
  const wrong = files.find((file) => !accepts(accept, file));
  if (wrong) return labels.wrongType(wrong.name, typeNames(accept));
  const large = maxSize ? files.find((file) => file.size > maxSize) : undefined;
  return large && maxSize
    ? labels.tooLarge(large.name, formatBytes(maxSize))
    : null;
}

/** Whether what was typed is an http or https address. */
export function isWebAddress(text: string) {
  try {
    const url = new URL(text);
    return (
      (url.protocol === "https:" || url.protocol === "http:") && !!url.host
    );
  } catch {
    return false;
  }
}

/**
 * The image drawn so that `crop` fills its box: the box has the crop's
 * shape, and the image is scaled and moved under it. Physical left and top,
 * not logical sides: an image's pixels do not mirror right to left.
 */
export const imageFieldFramedStyle = (crop: ImageFieldFrame) => ({
  width: `${100 / crop.width}%`,
  height: `${100 / crop.height}%`,
  left: `${(-crop.x / crop.width) * 100}%`,
  top: `${(-crop.y / crop.height) * 100}%`,
});

/**
 * The object URLs a field makes for the files picked. One is revoked once it
 * has been drawn and has left the images (removed, or the product swapped in
 * its uploaded URL), and every one when the field goes. Not before it is
 * drawn: a product may commit the new image a render later. Nor as Remove is
 * pressed: a product may refuse the removal, and keep the image drawn.
 */
export function imageFieldUrls() {
  const made = new Set<string>();
  const drawn = new Set<string>();
  const revoke = (src: string) => {
    if (!made.delete(src)) return;
    drawn.delete(src);
    URL.revokeObjectURL(src);
  };
  return {
    make(file: File) {
      const src = URL.createObjectURL(file);
      made.add(src);
      return src;
    },
    /** After each draw, with the images drawn. */
    drew(images: Array<{ src: string }>) {
      const now = new Set(images.map((image) => image.src));
      for (const src of [...made])
        if (now.has(src)) drawn.add(src);
        else if (drawn.has(src)) revoke(src);
    },
    revoke,
    revokeAll() {
      for (const src of [...made]) revoke(src);
    },
  };
}

/** An image's button, found by the image's id and the button's job. */
export const imageFieldAction = (
  list: Element | null,
  id: string,
  job: "remove" | "crop",
) =>
  Array.from(list?.querySelectorAll<HTMLElement>("[data-image-id]") ?? [])
    .find((element) => element.dataset.imageId === id)
    ?.querySelector<HTMLElement>(`[data-action="${job}"]`) ?? null;
