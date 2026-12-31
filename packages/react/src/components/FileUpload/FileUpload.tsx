import React from "react";
import {
  File01 as FileIcon,
  Upload01 as Upload,
  XClose,
} from "@kozmos-ds/icons";
import { cn, mergeAriaIds } from "../../utils";
import { useKozmosAnalytics } from "../../utils/analytics";
import { Button } from "../Button";
import { FieldWrapper, type FieldStatus } from "../FieldWrapper";
import { WithoutGenericClick } from "../../utils/generic-click";
import {
  defaultMaxSizeLabel,
  defaultNotImageLabel,
  defaultTooLargeLabel,
  defaultTooManyFilesLabel,
  FILE_UPLOAD_BUTTON_ICON_CLASS,
  FILE_UPLOAD_CLASS,
  FILE_UPLOAD_DEFAULTS,
  FILE_UPLOAD_DROPZONE_BROWSE_CLASS,
  FILE_UPLOAD_DROPZONE_HINT_CLASS,
  FILE_UPLOAD_DROPZONE_ICON_CLASS,
  FILE_UPLOAD_DROPZONE_TEXT_CLASS,
  FILE_UPLOAD_FILE_NAME_CLASS,
  FILE_UPLOAD_FILE_SIZE_CLASS,
  FILE_UPLOAD_FILE_TEXT_CLASS,
  FILE_UPLOAD_ITEM_CLASS,
  FILE_UPLOAD_ITEM_ICON_CLASS,
  FILE_UPLOAD_LIST_CLASS,
  FILE_UPLOAD_REMOVE_ICON_CLASS,
  FILE_UPLOAD_THUMBNAIL_CLASS,
  FILE_UPLOAD_THUMBNAIL_IMAGE_CLASS,
  fileUploadButtonClass,
  fileUploadDropzoneClass,
  fileUploadHint,
  fileUploadMaxFiles,
  fileUploadPreviewClass,
  fileUploadRefusal,
  formatBytes,
} from "../../recipes/file-upload";

/**
 * FileUpload draws its own content, so it takes no `children`: they were
 * taken and never drawn (GAP-310).
 */
export interface FileUploadProps extends Omit<
  React.HTMLAttributes<HTMLDivElement>,
  "onChange" | "children"
> {
  accept?: string;
  /**
   * The words that open the picker: "Click to upload" on the drop area,
   * "Choose file" on `variant="button"`, where a product passes its own,
   * such as "Add logo".
   */
  browseLabel?: string;
  /**
   * The Change button's words in `preview="image"`, "Change" by default; its
   * spoken name adds the file's name, as the remove button's does.
   */
  changeLabel?: string;
  description?: React.ReactNode;
  disabled?: boolean;
  dropLabel?: string;
  emptyDescription?: string;
  error?: boolean | string;
  helperText?: string;
  label?: string;
  /**
   * The name of the list of chosen files, in the product's language:
   * "Selected files" by default (GAP-307).
   */
  listLabel?: string;
  /**
   * How many files one pick or drop may hold: more, and FileUpload refuses
   * them with `tooManyFilesLabel`. One by default, none with `multiple`.
   */
  maxFiles?: number;
  /** The largest file, in bytes: a larger one is refused with `tooLargeLabel`. */
  maxSize?: number;
  /**
   * The drop area's hint for `maxSize`, given the limit as written ("2 MB"),
   * in the product's language: "Max 2 MB" by default (GAP-307).
   */
  maxSizeLabel?: (maxSize: string) => string;
  /**
   * Whether the picker takes several files. Unset, it does when `maxFiles` is
   * over 1; `false` keeps it to one file whatever `maxFiles` says, so a
   * product with its own count check can pass `maxFiles={Infinity}` and
   * still open a one-file picker (GAP-258).
   */
  multiple?: boolean;
  /**
   * The refusal of a pick or drop past `maxFiles`, in the product's words
   * (GAP-258): "Select up to 3 files." by default.
   */
  tooManyFilesLabel?: (maxFiles: number) => string;
  /**
   * The refusal of a file over `maxSize`, given its name and the limit as
   * written ("2 MB"): "plan.pdf exceeds 2 MB." by default.
   */
  tooLargeLabel?: (fileName: string, maxSize: string) => string;
  /**
   * The refusal of a file that is not an image, in `preview="image"`:
   * "plan.pdf is not an image." by default.
   */
  notImageLabel?: (fileName: string) => string;
  /**
   * The hidden file input itself, for a product that has to reach it (a
   * test's `setInputFiles`, a form library). The component's own ref stays
   * its box: moving it would break every caller holding one (GAP-258).
   */
  inputRef?: React.Ref<HTMLInputElement>;
  onFileSelect?: (file: File) => void;
  onFilesChange?: (files: File[]) => void;
  /**
   * `"image"`: one image, shown once chosen as an avatar-sized thumbnail with
   * Change and Remove in place of the drop area (GAP-270). It holds one file,
   * takes `image/*` unless `accept` says otherwise, and turns away a file
   * that is not an image, as it turns away one over `maxSize`.
   */
  preview?: "image";
  /**
   * What the visitor picks with (GAP-274). `dropzone`, the default, is the
   * dashed drop area. `button` is a Button-sized trigger, an outline Button
   * with the upload icon and `browseLabel` as its words ("Add logo"), for a
   * field with no room for a drop area, such as a logo beside a client's
   * name. It picks and validates as the drop area does, takes a file
   * dropped on it, and lists what was chosen, or shows `preview="image"`'s
   * thumbnail, in the same way.
   */
  variant?: "dropzone" | "button";
  /** The thumbnail's alt text in `preview="image"`; the file's name by default. */
  previewAlt?: string;
  removeLabel?: string;
  status?: FieldStatus;
  value?: File[];
  defaultFiles?: File[];
  wrapperClassName?: string;
}

function filesFromList(files: FileList | File[]) {
  return Array.from(files);
}

/**
 * An object URL for `file` while it is shown, revoked when the file changes
 * or the part goes. Made in an effect, so a server render makes none.
 */
function useObjectUrl(file: File | undefined) {
  const [url, setUrl] = React.useState<string>();
  React.useEffect(() => {
    if (!file || typeof URL.createObjectURL !== "function") {
      setUrl(undefined);
      return;
    }
    const next = URL.createObjectURL(file);
    setUrl(next);
    return () => URL.revokeObjectURL(next);
  }, [file]);
  return url;
}

const FileUpload = React.forwardRef<HTMLDivElement, FileUploadProps>(
  (
    {
      accept,
      browseLabel: browseLabelProp,
      changeLabel = "Change",
      className,
      defaultFiles,
      description,
      disabled,
      dropLabel = "or drag and drop",
      emptyDescription,
      error,
      helperText,
      id,
      label,
      listLabel = "Selected files",
      maxFiles,
      maxSize,
      maxSizeLabel = defaultMaxSizeLabel,
      multiple,
      tooManyFilesLabel = defaultTooManyFilesLabel,
      tooLargeLabel = defaultTooLargeLabel,
      notImageLabel = defaultNotImageLabel,
      inputRef: inputRefProp,
      onFileSelect,
      onFilesChange,
      preview,
      previewAlt,
      removeLabel = "Remove file",
      status = "default",
      value,
      variant = "dropzone",
      wrapperClassName,
      "aria-label": ariaLabel,
      "aria-labelledby": ariaLabelledBy,
      "aria-describedby": callerDescribedBy,
      ...props
    },
    ref,
  ) => {
    const inputRef = React.useRef<HTMLInputElement | null>(null);
    const setInputRef = React.useCallback(
      (node: HTMLInputElement | null) => {
        inputRef.current = node;
        if (typeof inputRefProp === "function") inputRefProp(node);
        else if (inputRefProp)
          (
            inputRefProp as React.MutableRefObject<HTMLInputElement | null>
          ).current = node;
      },
      [inputRefProp],
    );
    const dropzoneRef = React.useRef<HTMLButtonElement>(null);
    const changeRef = React.useRef<HTMLButtonElement>(null);
    // Where focus goes once a pick or a removal has redrawn the part: the
    // control it was on is gone (the drop area gives way to the preview,
    // and the preview to the drop area). A number is a removed file's place
    // in the list: the file that took it has focus now, or the last one, or
    // the drop area when none is left (GAP-629).
    const pendingFocus = React.useRef<"change" | "dropzone" | number | null>(
      null,
    );
    const listRef = React.useRef<HTMLUListElement>(null);
    const isImagePreview = preview === "image";
    const isButton = variant === "button";
    // The drop area's words lead into "or drag and drop"; a button says
    // what it does on its own.
    const browseLabel =
      browseLabelProp ??
      (isButton
        ? FILE_UPLOAD_DEFAULTS.browseButton
        : FILE_UPLOAD_DEFAULTS.browseDropzone);
    const { trackEvent } = useKozmosAnalytics();
    const defaultInputId = React.useId();
    const descriptionId = React.useId();
    const hintId = React.useId();
    const errorId = React.useId();
    const helperId = React.useId();
    const inputId = id || defaultInputId;
    const isControlled = Array.isArray(value);
    const [dragActive, setDragActive] = React.useState(false);
    const [internalError, setInternalError] = React.useState<string | null>(
      null,
    );
    const [uncontrolledFiles, setUncontrolledFiles] = React.useState<File[]>(
      defaultFiles || [],
    );
    const files = value ?? uncontrolledFiles;
    const previewFile = isImagePreview ? files[0] : undefined;
    const previewUrl = useObjectUrl(previewFile);
    const resolvedError = internalError || error;
    const resolvedStatus: FieldStatus = resolvedError ? "error" : status;
    const resolvedMaxFiles = fileUploadMaxFiles(
      isImagePreview,
      maxFiles,
      multiple,
    );
    const resolvedAccept = accept ?? (isImagePreview ? "image/*" : undefined);
    const hint = fileUploadHint(
      emptyDescription,
      accept,
      maxSize,
      maxSizeLabel,
    );
    const statusId =
      resolvedError && typeof resolvedError === "string"
        ? errorId
        : helperText
          ? helperId
          : undefined;
    const describedBy = mergeAriaIds(
      description ? descriptionId : undefined,
      statusId,
    );
    // `multiple`, when given, is the picker's own; unset, the picker takes
    // as many as `maxFiles` allows.
    const canSelectMultiple =
      !isImagePreview && (multiple ?? resolvedMaxFiles > 1);

    const updateFiles = React.useCallback(
      (nextFiles: File[]) => {
        if (!isControlled) {
          setUncontrolledFiles(nextFiles);
        }
        onFilesChange?.(nextFiles);
        if (nextFiles[0]) {
          onFileSelect?.(nextFiles[0]);
        }
      },
      [isControlled, onFileSelect, onFilesChange],
    );

    const validateFiles = React.useCallback(
      (nextFiles: File[]) =>
        fileUploadRefusal(nextFiles, {
          maxFiles: resolvedMaxFiles,
          isImagePreview,
          maxSize,
          tooManyFilesLabel,
          notImageLabel,
          tooLargeLabel,
        }),
      [
        isImagePreview,
        maxSize,
        notImageLabel,
        resolvedMaxFiles,
        tooLargeLabel,
        tooManyFilesLabel,
      ],
    );

    const handleFiles = React.useCallback(
      (selected: FileList | File[] | null) => {
        if (!selected || disabled) return;

        const selectedFiles = filesFromList(selected);
        const validationError = validateFiles(selectedFiles);
        setInternalError(validationError);

        if (validationError) return;

        const nextFiles = Number.isFinite(resolvedMaxFiles)
          ? selectedFiles.slice(0, resolvedMaxFiles)
          : selectedFiles;

        if (isImagePreview && nextFiles.length > 0) {
          pendingFocus.current = "change";
        }
        updateFiles(nextFiles);
        trackEvent("FileUpload", "files_selected", {
          count: nextFiles.length,
          names: nextFiles.map((file) => file.name),
        });
      },
      [
        disabled,
        isImagePreview,
        resolvedMaxFiles,
        trackEvent,
        updateFiles,
        validateFiles,
      ],
    );

    // The picker keeps no selection of its own: once FileUpload has copied
    // the chosen files out, the input is emptied, so choosing the same file
    // again fires `change` again (a browser fires none for an unchanged
    // selection). A drop never fills the input, so it has nothing to empty.
    // The input has no `name` and submits nothing with a form: the files
    // live in FileUpload's state and reach the host by its callbacks.
    const clearInput = () => {
      if (inputRef.current) inputRef.current.value = "";
    };

    const removeFile = (fileToRemove: File) => {
      const nextFiles = files.filter((file) => file !== fileToRemove);
      setInternalError(null);
      pendingFocus.current = isImagePreview
        ? "dropzone"
        : files.indexOf(fileToRemove);
      updateFiles(nextFiles);
      trackEvent("FileUpload", "file_removed", { name: fileToRemove.name });
      clearInput();
    };

    const openPicker = () => {
      if (!disabled) inputRef.current?.click();
    };

    // Runs after every render, so a flag a pick left (one a controlled
    // `value` never took up) lasts one render only. Focus is moved only when
    // it was lost with the control it was on, never taken from elsewhere.
    React.useEffect(() => {
      const target = pendingFocus.current;
      pendingFocus.current = null;
      if (target === null || typeof document === "undefined") return;
      const active = document.activeElement;
      if (active && active !== document.body) return;
      const removes =
        typeof target === "number"
          ? listRef.current?.querySelectorAll("button")
          : undefined;
      (removes?.length
        ? removes[Math.min(target as number, removes.length - 1)]
        : (target === "change" ? changeRef : dropzoneRef).current
      )?.focus();
    });

    const handleDrag = (event: React.DragEvent<HTMLButtonElement>) => {
      event.preventDefault();
      event.stopPropagation();
      if (disabled) return;

      setDragActive(event.type === "dragenter" || event.type === "dragover");
    };

    const handleDrop = (event: React.DragEvent<HTMLButtonElement>) => {
      event.preventDefault();
      event.stopPropagation();
      setDragActive(false);
      handleFiles(event.dataTransfer.files);
    };

    return (
      <FieldWrapper
        className={wrapperClassName}
        description={description}
        descriptionId={descriptionId}
        error={resolvedError}
        errorId={errorId}
        helperId={helperId}
        helperText={helperText}
        inputId={inputId}
        label={label}
        status={resolvedStatus}
      >
        <div ref={ref} className={cn(FILE_UPLOAD_CLASS, className)} {...props}>
          <input
            ref={setInputRef}
            id={`${inputId}-file`}
            type="file"
            hidden
            accept={resolvedAccept}
            multiple={canSelectMultiple}
            disabled={disabled}
            aria-describedby={describedBy}
            aria-invalid={resolvedStatus === "error" || undefined}
            onChange={(event) => {
              handleFiles(event.target.files);
              clearInput();
            }}
          />
          {previewFile ? (
            <div
              className={fileUploadPreviewClass(resolvedStatus)}
              data-kozmos-file-preview="image"
            >
              <span className={FILE_UPLOAD_THUMBNAIL_CLASS}>
                {previewUrl && (
                  <img
                    src={previewUrl}
                    alt={previewAlt ?? previewFile.name}
                    className={FILE_UPLOAD_THUMBNAIL_IMAGE_CLASS}
                  />
                )}
              </span>
              <div className={FILE_UPLOAD_FILE_TEXT_CLASS}>
                <p className={FILE_UPLOAD_FILE_NAME_CLASS}>
                  {previewFile.name}
                </p>
                <p className={FILE_UPLOAD_FILE_SIZE_CLASS}>
                  {formatBytes(previewFile.size)}
                </p>
              </div>
              <WithoutGenericClick>
                <Button
                  ref={changeRef}
                  type="button"
                  variant="outline"
                  size="sm"
                  id={inputId}
                  aria-label={`${changeLabel}: ${previewFile.name}`}
                  aria-describedby={mergeAriaIds(
                    callerDescribedBy,
                    describedBy,
                  )}
                  aria-invalid={resolvedStatus === "error" || undefined}
                  disabled={disabled}
                  onClick={openPicker}
                >
                  {changeLabel}
                </Button>
              </WithoutGenericClick>
              <WithoutGenericClick>
                <Button
                  type="button"
                  variant="ghost"
                  size="icon"
                  aria-label={`${removeLabel}: ${previewFile.name}`}
                  disabled={disabled}
                  onClick={() => removeFile(previewFile)}
                >
                  <XClose
                    className={FILE_UPLOAD_REMOVE_ICON_CLASS}
                    aria-hidden="true"
                  />
                </Button>
              </WithoutGenericClick>
            </div>
          ) : isButton ? (
            <WithoutGenericClick>
              <Button
                ref={dropzoneRef}
                type="button"
                variant="outline"
                id={inputId}
                data-kozmos-file-trigger="button"
                disabled={disabled}
                aria-label={
                  ariaLabel ?? (label ? `${browseLabel}: ${label}` : undefined)
                }
                aria-labelledby={ariaLabelledBy}
                aria-describedby={mergeAriaIds(callerDescribedBy, describedBy)}
                aria-invalid={resolvedStatus === "error" || undefined}
                className={fileUploadButtonClass(dragActive, resolvedStatus)}
                onClick={openPicker}
                onDragEnter={handleDrag}
                onDragLeave={handleDrag}
                onDragOver={handleDrag}
                onDrop={handleDrop}
              >
                <Upload
                  aria-hidden="true"
                  className={FILE_UPLOAD_BUTTON_ICON_CLASS}
                />
                {browseLabel}
              </Button>
            </WithoutGenericClick>
          ) : (
            <button
              ref={dropzoneRef}
              type="button"
              id={inputId}
              disabled={disabled}
              aria-label={
                ariaLabel ?? (label ? `${browseLabel}: ${label}` : browseLabel)
              }
              aria-labelledby={ariaLabelledBy}
              // Its hint is inside it, where its name hides it: said as its
              // description, in the order the lines are drawn (GAP-579).
              aria-describedby={mergeAriaIds(
                callerDescribedBy,
                description ? descriptionId : undefined,
                hint ? hintId : undefined,
                statusId,
              )}
              aria-invalid={resolvedStatus === "error" || undefined}
              className={fileUploadDropzoneClass(
                dragActive,
                disabled,
                resolvedStatus,
              )}
              onClick={openPicker}
              onDragEnter={handleDrag}
              onDragLeave={handleDrag}
              onDragOver={handleDrag}
              onDrop={handleDrop}
            >
              <Upload
                aria-hidden="true"
                className={FILE_UPLOAD_DROPZONE_ICON_CLASS}
              />
              <span className={FILE_UPLOAD_DROPZONE_TEXT_CLASS}>
                <span className={FILE_UPLOAD_DROPZONE_BROWSE_CLASS}>
                  {browseLabel}
                </span>{" "}
                {dropLabel}
              </span>
              {/* Drawn only when it has words: a max size of 0 drew a
                  bare "0" (GAP-306). */}
              {hint && (
                <span id={hintId} className={FILE_UPLOAD_DROPZONE_HINT_CLASS}>
                  {hint}
                </span>
              )}
            </button>
          )}
          {!isImagePreview && files.length > 0 && (
            <ul
              ref={listRef}
              className={FILE_UPLOAD_LIST_CLASS}
              aria-label={listLabel}
            >
              {files.map((file) => (
                <li
                  key={`${file.name}-${file.size}-${file.lastModified}`}
                  className={FILE_UPLOAD_ITEM_CLASS}
                >
                  <FileIcon
                    aria-hidden="true"
                    className={FILE_UPLOAD_ITEM_ICON_CLASS}
                  />
                  <div className={FILE_UPLOAD_FILE_TEXT_CLASS}>
                    <p className={FILE_UPLOAD_FILE_NAME_CLASS}>{file.name}</p>
                    <p className={FILE_UPLOAD_FILE_SIZE_CLASS}>
                      {formatBytes(file.size)}
                    </p>
                  </div>
                  <WithoutGenericClick>
                    <Button
                      type="button"
                      variant="ghost"
                      size="icon"
                      aria-label={`${removeLabel}: ${file.name}`}
                      disabled={disabled}
                      onClick={() => removeFile(file)}
                    >
                      <XClose
                        className={FILE_UPLOAD_REMOVE_ICON_CLASS}
                        aria-hidden="true"
                      />
                    </Button>
                  </WithoutGenericClick>
                </li>
              ))}
            </ul>
          )}
        </div>
      </FieldWrapper>
    );
  },
);
FileUpload.displayName = "FileUpload";

const DropZone = FileUpload;

export { DropZone, FileUpload };
