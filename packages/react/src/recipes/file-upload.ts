/**
 * FileUpload's recipe: the classes its drop area, button trigger, image
 * preview and file list are drawn with, its words, how it writes a size,
 * and how it checks a pick or a drop, for every framework that draws one.
 * React's `FileUpload` and Vue's `KozmosFileUpload` draw and check from it.
 * Framework-free (`recipes.framework-free.test.ts`).
 */
import { cn } from "../utils";

type Status = "default" | "error" | "warning" | "success";

/** React's refusal messages, each a label prop's default (GAP-258, GAP-280). */
export const defaultTooManyFilesLabel = (maxFiles: number) =>
  `Select up to ${maxFiles} ${maxFiles === 1 ? "file" : "files"}.`;
export const defaultTooLargeLabel = (fileName: string, maxSize: string) =>
  `${fileName} exceeds ${maxSize}.`;
export const defaultNotImageLabel = (fileName: string) =>
  `${fileName} is not an image.`;
/** The hint's size, given the limit as written ("2 MB"): "Max 2 MB". */
export const defaultMaxSizeLabel = (maxSize: string) => `Max ${maxSize}`;

/** React's words where a product gives none. */
export const FILE_UPLOAD_DEFAULTS = {
  /** The drop area's words lead into "or drag and drop". */
  browseDropzone: "Click to upload",
  /** A button says what it does on its own. */
  browseButton: "Choose file",
  /** `listLabel`'s default, written as a literal in each part's props. */
  listLabel: "Selected files",
} as const;

/** A size as FileUpload writes it: "0 B", "512 B", "1.5 KB", "12 MB". */
export function formatBytes(bytes: number) {
  if (bytes === 0) return "0 B";
  const units = ["B", "KB", "MB", "GB"];
  const exponent = Math.min(
    Math.floor(Math.log(bytes) / Math.log(1024)),
    units.length - 1,
  );
  const value = bytes / 1024 ** exponent;
  return `${value.toFixed(value >= 10 || exponent === 0 ? 0 : 1)} ${
    units[exponent]
  }`;
}

/** How many files one pick or drop may hold. */
export function fileUploadMaxFiles(
  isImagePreview: boolean,
  maxFiles: number | undefined,
  multiple: boolean | undefined,
) {
  return isImagePreview ? 1 : (maxFiles ?? (multiple ? Infinity : 1));
}

/**
 * The refusal of a pick or a drop, in the product's words, or null when it
 * is taken: too many, not an image in the image preview (a drop skips the
 * picker's `accept`), or one over `maxSize`.
 */
export function fileUploadRefusal(
  files: { name: string; size: number; type: string }[],
  options: {
    maxFiles: number;
    isImagePreview: boolean;
    maxSize: number | undefined;
    tooManyFilesLabel: (maxFiles: number) => string;
    notImageLabel: (fileName: string) => string;
    tooLargeLabel: (fileName: string, maxSize: string) => string;
  },
) {
  if (Number.isFinite(options.maxFiles) && files.length > options.maxFiles)
    return options.tooManyFilesLabel(options.maxFiles);
  if (options.isImagePreview) {
    const notImage = files.find((file) => !file.type.startsWith("image/"));
    if (notImage) return options.notImageLabel(notImage.name);
  }
  if (options.maxSize) {
    const maxSize = options.maxSize;
    const oversized = files.find((file) => file.size > maxSize);
    if (oversized)
      return options.tooLargeLabel(oversized.name, formatBytes(maxSize));
  }
  return null;
}

/** The status's edge and ring, on the drop area and the button. */
export function fileUploadStatusClasses(status: Status) {
  return [
    status === "error" && "border-destructive focus-visible:ring-destructive",
    status === "warning" && "border-warning focus-visible:ring-warning",
    status === "success" && "border-success focus-visible:ring-success",
  ];
}

/** While a file is dragged over it. */
export const FILE_UPLOAD_DRAG_CLASS = "border-primary bg-primary/5";

/** The drop area. */
export function fileUploadDropzoneClass(
  dragActive: boolean,
  disabled: boolean | undefined,
  status: Status,
) {
  return cn(
    "flex min-h-36 w-full cursor-pointer flex-col items-center justify-center rounded-container border border-dashed bg-background px-4 py-6 text-center ring-offset-background transition-colors",
    "border-input hover:bg-hover-fill/50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2",
    dragActive && FILE_UPLOAD_DRAG_CLASS,
    disabled &&
      "cursor-not-allowed bg-disabled text-disabled-foreground hover:bg-disabled",
    ...fileUploadStatusClasses(status),
  );
}

/** The button trigger's own classes on its outline Button. */
export function fileUploadButtonClass(dragActive: boolean, status: Status) {
  return cn(
    dragActive && FILE_UPLOAD_DRAG_CLASS,
    ...fileUploadStatusClasses(status),
  );
}

/** The drop area's upload mark and words. */
export const FILE_UPLOAD_DROPZONE_ICON_CLASS =
  "mb-3 h-7 w-7 text-muted-foreground [:disabled>&]:text-disabled-foreground";
export const FILE_UPLOAD_DROPZONE_TEXT_CLASS =
  "text-sm text-muted-foreground [:disabled>&]:text-disabled-foreground";
export const FILE_UPLOAD_DROPZONE_BROWSE_CLASS =
  "font-semibold text-foreground [:disabled_&]:text-disabled-foreground";
export const FILE_UPLOAD_DROPZONE_HINT_CLASS =
  "mt-1 text-xs leading-5 text-muted-foreground [:disabled>&]:text-disabled-foreground";
/** The button's upload mark. */
export const FILE_UPLOAD_BUTTON_ICON_CLASS = "h-4 w-4";

/**
 * The drop area's hint: the caller's, else what it takes and its limit.
 * Drawn while any of the three is truthy.
 */
export function fileUploadHint(
  emptyDescription: string | undefined,
  accept: string | undefined,
  maxSize: number | undefined,
  maxSizeLabel: (maxSize: string) => string = defaultMaxSizeLabel,
) {
  return (
    emptyDescription ||
    [accept, maxSize ? maxSizeLabel(formatBytes(maxSize)) : null]
      .filter(Boolean)
      .join(" · ")
  );
}

/** The image preview's row, edged by the status. */
export function fileUploadPreviewClass(status: Status) {
  return cn(
    "flex min-h-11 min-w-0 items-center gap-3 rounded-container border bg-card px-3 py-2",
    status === "error" && "border-destructive",
    status === "warning" && "border-warning",
    status === "success" && "border-success",
  );
}
export const FILE_UPLOAD_THUMBNAIL_CLASS =
  "relative flex h-10 w-10 shrink-0 overflow-hidden rounded-pill bg-muted";
export const FILE_UPLOAD_THUMBNAIL_IMAGE_CLASS =
  "aspect-square h-full w-full object-cover";

/** A file's name and size, in the preview and the list. */
export const FILE_UPLOAD_FILE_TEXT_CLASS = "min-w-0 flex-1";
export const FILE_UPLOAD_FILE_NAME_CLASS =
  "m-0 truncate text-sm font-medium text-foreground";
export const FILE_UPLOAD_FILE_SIZE_CLASS = "m-0 text-xs text-muted-foreground";
/** The remove button's cross. */
export const FILE_UPLOAD_REMOVE_ICON_CLASS = "h-4 w-4";

/** The list of the files chosen, and each file's row and mark. */
export const FILE_UPLOAD_LIST_CLASS =
  "m-0 mt-3 grid min-w-0 list-none grid-cols-1 gap-2 p-0";
export const FILE_UPLOAD_ITEM_CLASS =
  "flex min-h-11 min-w-0 items-center gap-3 rounded-container border bg-card px-3 py-2";
export const FILE_UPLOAD_ITEM_ICON_CLASS = "h-5 w-5 shrink-0 text-primary";

/** The box, before a caller's class. */
export const FILE_UPLOAD_CLASS = "w-full";
