/**
 * FileUpload's public prop types, written out so the package's declarations
 * name nothing outside it.
 */

/** `"image"`: one image, shown once chosen as an avatar-sized thumbnail. */
export type KozmosFileUploadPreview = "image";

/** What the visitor picks with: the dashed drop area, or a Button. */
export type KozmosFileUploadVariant = "dropzone" | "button";

/**
 * Where FileUpload hands its hidden file input: a function called with it
 * (and null as it goes), a Vue ref, or React's `{ current }` object.
 */
export type KozmosFileUploadInputRef =
  | ((input: HTMLInputElement | null) => void)
  | { value: HTMLInputElement | null }
  | { current: HTMLInputElement | null };
