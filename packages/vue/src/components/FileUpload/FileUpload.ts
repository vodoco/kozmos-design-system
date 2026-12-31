import {
  defineComponent,
  h,
  isRef,
  normalizeClass,
  onBeforeUnmount,
  onMounted,
  onUpdated,
  ref,
  useId,
  watch,
  type ComponentPublicInstance,
  type PropType,
  type SlotsType,
  type VNode,
} from "vue";
import {
  File01 as FileIcon,
  Upload01 as Upload,
  XClose,
} from "@kozmos-ds/icons/vue";
import {
  cn,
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
  mergeAriaIds,
} from "#kozmos-recipes";
import { useKozmosAnalytics } from "../AnalyticsProvider/AnalyticsProvider";
import { KozmosButton } from "../Button/Button";
import { drawn } from "../drawn";
import { KozmosFieldWrapper } from "../FieldWrapper/FieldWrapper";
import type { KozmosFieldStatus } from "../FieldWrapper/types";
import { KozmosWithoutGenericClick } from "../shared/layers";
import type {
  KozmosFileUploadInputRef,
  KozmosFileUploadPreview,
  KozmosFileUploadVariant,
} from "./types";

const elementOf = (instance: ComponentPublicInstance | null) =>
  (instance?.$el as HTMLElement | undefined) ?? null;

/**
 * Vue's counterpart of React's FileUpload: a field (KozmosFieldWrapper)
 * whose control opens a hidden file input, the dashed drop area by default
 * or, with `variant="button"`, an outline Button; it takes a file dropped on
 * it, lists what was chosen, each with its remove button, and with
 * `preview="image"` shows one chosen image as an avatar-sized thumbnail
 * with Change and Remove. Drawn from the shared recipe
 * (recipes/file-upload.ts), which checks each pick or drop as React's does:
 * past `max-files`, over `max-size`, or not an image in the preview, it is
 * refused in the product's words and said as the field's error.
 *
 * The files are React's: `value` holds them when given, and `v-model:value`
 * binds them (React's `value` with `onFilesChange`); `default-files` starts
 * them otherwise. Each pick or drop taken emits `update:value` and then
 * `filesChange` with the files, then `fileSelect` with the first, and
 * reports `files_selected`; a removal emits `update:value` and
 * `filesChange` and reports `file_removed`, as React's. `input-ref` is handed the hidden
 * input. Focus follows a pick or a removal that redrew the control it was
 * on, to Change or back to the drop area.
 */
export const KozmosFileUpload = defineComponent({
  name: "KozmosFileUpload",
  inheritAttrs: false,
  props: {
    accept: { type: String, default: undefined },
    /** The words that open the picker. */
    browseLabel: { type: String, default: undefined },
    changeLabel: { type: String, default: "Change" },
    disabled: { type: Boolean, default: undefined },
    dropLabel: { type: String, default: "or drag and drop" },
    emptyDescription: { type: String, default: undefined },
    // String first, as Vue reads a `[String, Boolean]` prop: "" is an
    // error with no words, as React's `error=""` is.
    error: {
      type: [String, Boolean] as PropType<boolean | string>,
      default: undefined,
    },
    helperText: { type: String, default: undefined },
    label: { type: String, default: undefined },
    /** The list of chosen files' name: "Selected files" by default. */
    listLabel: { type: String, default: "Selected files" },
    /** How many files one pick or drop may hold. */
    maxFiles: { type: Number, default: undefined },
    /** The largest file, in bytes. */
    maxSize: { type: Number, default: undefined },
    /** The hint's size, given the limit as written: "Max 2 MB" by default. */
    maxSizeLabel: {
      type: Function as PropType<(maxSize: string) => string>,
      default: defaultMaxSizeLabel,
    },
    /** Whether the picker takes several files. */
    multiple: { type: Boolean, default: undefined },
    tooManyFilesLabel: {
      type: Function as PropType<(maxFiles: number) => string>,
      default: defaultTooManyFilesLabel,
    },
    tooLargeLabel: {
      type: Function as PropType<(fileName: string, maxSize: string) => string>,
      default: defaultTooLargeLabel,
    },
    notImageLabel: {
      type: Function as PropType<(fileName: string) => string>,
      default: defaultNotImageLabel,
    },
    /** The hidden file input itself, for a product that has to reach it. */
    inputRef: {
      type: [Function, Object] as PropType<KozmosFileUploadInputRef>,
      default: undefined,
    },
    preview: {
      type: String as PropType<KozmosFileUploadPreview>,
      default: undefined,
    },
    variant: {
      type: String as PropType<KozmosFileUploadVariant>,
      default: "dropzone",
    },
    /** The thumbnail's alt text; the file's name by default. */
    previewAlt: { type: String, default: undefined },
    removeLabel: { type: String, default: "Remove file" },
    status: {
      type: String as PropType<KozmosFieldStatus>,
      default: "default",
    },
    /** The files, when the app holds them. */
    value: { type: Array as PropType<File[]>, default: undefined },
    defaultFiles: { type: Array as PropType<File[]>, default: undefined },
    wrapperClassName: { type: String, default: undefined },
  },
  emits: {
    /** React's onFileSelect: the first file of a pick or drop taken. */
    fileSelect: (_file: File) => true,
    /**
     * `v-model:value`: React's `value` with `onFilesChange`, a controlled
     * pair. Emitted with the same files, just before `filesChange`.
     */
    "update:value": (_files: File[]) => true,
    /** React's onFilesChange: the files held after a pick, drop or removal. */
    filesChange: (_files: File[]) => true,
  },
  slots: Object as SlotsType<{
    /** Supporting guidance under the label, as React's `description`. */
    description?: () => VNode[];
  }>,
  setup(props, { attrs, emit, slots }) {
    const { trackEvent } = useKozmosAnalytics();
    const defaultInputId = useId();
    const descriptionId = useId();
    const hintId = useId();
    const errorId = useId();
    const helperId = useId();
    const input = ref<HTMLInputElement | null>(null);
    const dropzone = ref<HTMLElement | ComponentPublicInstance | null>(null);
    const change = ref<ComponentPublicInstance | null>(null);
    // Where focus goes once a pick or a removal has redrawn the part. A
    // number is a removed file's place in the list, as React's (GAP-629).
    let pendingFocus: "change" | "dropzone" | number | null = null;
    const list = ref<HTMLElement | null>(null);
    const dragActive = ref(false);
    const internalError = ref<string | null>(null);
    const uncontrolled = ref<File[]>(props.defaultFiles ?? []);
    const files = () => props.value ?? uncontrolled.value;
    const isImagePreview = () => props.preview === "image";
    const maxFiles = () =>
      fileUploadMaxFiles(isImagePreview(), props.maxFiles, props.multiple);

    // An object URL for the previewed file while it is shown, made once
    // mounted, so a server render makes none, and revoked as it changes.
    const previewUrl = ref<string>();
    let madeUrl: string | undefined;
    const revoke = () => {
      if (madeUrl) URL.revokeObjectURL(madeUrl);
      madeUrl = undefined;
    };
    onMounted(() =>
      watch(
        () => (isImagePreview() ? files()[0] : undefined),
        (file) => {
          revoke();
          if (!file || typeof URL.createObjectURL !== "function") {
            previewUrl.value = undefined;
            return;
          }
          madeUrl = URL.createObjectURL(file);
          previewUrl.value = madeUrl;
        },
        { immediate: true },
      ),
    );
    onBeforeUnmount(revoke);

    const setInput = (element: Element | ComponentPublicInstance | null) => {
      const node = (element as HTMLInputElement | null) ?? null;
      input.value = node;
      const target = props.inputRef;
      if (typeof target === "function") target(node);
      else if (target && isRef(target))
        (target as { value: HTMLInputElement | null }).value = node;
      else if (target && "current" in target) target.current = node;
      else if (target && "value" in target) target.value = node;
    };

    const updateFiles = (next: File[]) => {
      if (!Array.isArray(props.value)) uncontrolled.value = next;
      emit("update:value", next);
      emit("filesChange", next);
      if (next[0]) emit("fileSelect", next[0]);
    };

    const handleFiles = (selected: FileList | File[] | null | undefined) => {
      if (!selected || props.disabled) return;
      const chosen = Array.from(selected);
      const refusal = fileUploadRefusal(chosen, {
        maxFiles: maxFiles(),
        isImagePreview: isImagePreview(),
        maxSize: props.maxSize,
        tooManyFilesLabel: props.tooManyFilesLabel,
        notImageLabel: props.notImageLabel,
        tooLargeLabel: props.tooLargeLabel,
      });
      internalError.value = refusal;
      if (refusal) return;
      const next = Number.isFinite(maxFiles())
        ? chosen.slice(0, maxFiles())
        : chosen;
      if (isImagePreview() && next.length > 0) pendingFocus = "change";
      updateFiles(next);
      trackEvent("FileUpload", "files_selected", {
        count: next.length,
        names: next.map((file) => file.name),
      });
    };

    // The picker keeps no selection of its own, so choosing the same file
    // again fires `change` again; a drop never fills it.
    const clearInput = () => {
      if (input.value) input.value.value = "";
    };

    const removeFile = (file: File) => {
      const next = files().filter((held) => held !== file);
      internalError.value = null;
      pendingFocus = isImagePreview() ? "dropzone" : files().indexOf(file);
      updateFiles(next);
      trackEvent("FileUpload", "file_removed", { name: file.name });
      clearInput();
    };

    const openPicker = () => {
      if (!props.disabled) input.value?.click();
    };

    // After every render, so a flag a pick left lasts one render only.
    // Focus moves only when it was lost with the control it was on.
    const moveFocus = () => {
      const target = pendingFocus;
      pendingFocus = null;
      if (target === null || typeof document === "undefined") return;
      const active = document.activeElement;
      if (active && active !== document.body) return;
      const removes =
        typeof target === "number"
          ? list.value?.querySelectorAll<HTMLElement>("button")
          : undefined;
      const element = removes?.length
        ? removes[Math.min(target as number, removes.length - 1)]
        : target === "change"
          ? elementOf(change.value)
          : dropzone.value instanceof HTMLElement
            ? dropzone.value
            : elementOf(dropzone.value as ComponentPublicInstance | null);
      element?.focus();
    };
    onMounted(moveFocus);
    onUpdated(moveFocus);

    const handleDrag = (event: DragEvent) => {
      event.preventDefault();
      event.stopPropagation();
      if (props.disabled) return;
      dragActive.value =
        event.type === "dragenter" || event.type === "dragover";
    };
    const handleDrop = (event: DragEvent) => {
      event.preventDefault();
      event.stopPropagation();
      dragActive.value = false;
      handleFiles(event.dataTransfer?.files);
    };
    const dragListeners = {
      onDragenter: handleDrag,
      onDragleave: handleDrag,
      onDragover: handleDrag,
      onDrop: handleDrop,
    };
    const withoutGenericClick = (node: VNode) =>
      h(KozmosWithoutGenericClick, null, { default: () => [node] });
    const removeButton = (file: File) =>
      withoutGenericClick(
        h(
          KozmosButton,
          {
            type: "button",
            variant: "ghost",
            size: "icon",
            "aria-label": `${props.removeLabel}: ${file.name}`,
            disabled: props.disabled,
            onClick: () => removeFile(file),
          },
          {
            default: () => [
              h(XClose, {
                class: FILE_UPLOAD_REMOVE_ICON_CLASS,
                "aria-hidden": "true",
              }),
            ],
          },
        ),
      );
    const fileText = (file: File) =>
      h("div", { class: FILE_UPLOAD_FILE_TEXT_CLASS }, [
        h("p", { class: FILE_UPLOAD_FILE_NAME_CLASS }, file.name),
        h("p", { class: FILE_UPLOAD_FILE_SIZE_CLASS }, formatBytes(file.size)),
      ]);

    return () => {
      const {
        class: className,
        id,
        "aria-label": ariaLabel,
        "aria-labelledby": ariaLabelledBy,
        "aria-describedby": callerDescribedBy,
        ...rest
      } = attrs as Record<string, unknown>;
      const imagePreview = isImagePreview();
      const isButton = props.variant === "button";
      const browseLabel =
        props.browseLabel ??
        (isButton
          ? FILE_UPLOAD_DEFAULTS.browseButton
          : FILE_UPLOAD_DEFAULTS.browseDropzone);
      const inputId = (id as string | undefined) || defaultInputId;
      const held = files();
      const previewFile = imagePreview ? held[0] : undefined;
      const description = drawn(slots.description?.());
      const hint = fileUploadHint(
        props.emptyDescription,
        props.accept,
        props.maxSize,
        props.maxSizeLabel,
      );
      const resolvedError = internalError.value || props.error;
      const status: KozmosFieldStatus = resolvedError ? "error" : props.status;
      const statusId =
        resolvedError && typeof resolvedError === "string"
          ? errorId
          : props.helperText
            ? helperId
            : undefined;
      const describedBy = mergeAriaIds(
        description ? descriptionId : undefined,
        statusId,
      );
      const canSelectMultiple =
        !imagePreview && (props.multiple ?? maxFiles() > 1);
      const invalid = status === "error" || undefined;
      const describedByControl = mergeAriaIds(
        callerDescribedBy as string | undefined,
        describedBy,
      );

      let control: VNode;
      if (previewFile)
        control = h(
          "div",
          {
            class: fileUploadPreviewClass(status),
            "data-kozmos-file-preview": "image",
          },
          [
            h("span", { class: FILE_UPLOAD_THUMBNAIL_CLASS }, [
              previewUrl.value
                ? h("img", {
                    src: previewUrl.value,
                    alt: props.previewAlt ?? previewFile.name,
                    class: FILE_UPLOAD_THUMBNAIL_IMAGE_CLASS,
                  })
                : null,
            ]),
            fileText(previewFile),
            withoutGenericClick(
              h(
                KozmosButton,
                {
                  ref: change,
                  type: "button",
                  variant: "outline",
                  size: "sm",
                  id: inputId,
                  "aria-label": `${props.changeLabel}: ${previewFile.name}`,
                  "aria-describedby": describedByControl,
                  "aria-invalid": invalid,
                  disabled: props.disabled,
                  onClick: openPicker,
                },
                { default: () => props.changeLabel },
              ),
            ),
            removeButton(previewFile),
          ],
        );
      else if (isButton)
        control = withoutGenericClick(
          h(
            KozmosButton,
            {
              ref: dropzone,
              type: "button",
              variant: "outline",
              id: inputId,
              "data-kozmos-file-trigger": "button",
              disabled: props.disabled,
              "aria-label":
                ariaLabel ??
                (props.label ? `${browseLabel}: ${props.label}` : undefined),
              "aria-labelledby": ariaLabelledBy,
              "aria-describedby": describedByControl,
              "aria-invalid": invalid,
              class: fileUploadButtonClass(dragActive.value, status),
              onClick: openPicker,
              ...dragListeners,
            },
            {
              default: () => [
                h(Upload, {
                  "aria-hidden": "true",
                  class: FILE_UPLOAD_BUTTON_ICON_CLASS,
                }),
                browseLabel,
              ],
            },
          ),
        );
      else
        control = h(
          "button",
          {
            ref: dropzone,
            type: "button",
            id: inputId,
            disabled: props.disabled,
            "aria-label":
              ariaLabel ??
              (props.label ? `${browseLabel}: ${props.label}` : browseLabel),
            "aria-labelledby": ariaLabelledBy,
            // Its hint is inside it, where its name hides it: said as its
            // description, in the order the lines are drawn (GAP-579).
            "aria-describedby": mergeAriaIds(
              callerDescribedBy as string | undefined,
              description ? descriptionId : undefined,
              hint ? hintId : undefined,
              statusId,
            ),
            "aria-invalid": invalid,
            class: fileUploadDropzoneClass(
              dragActive.value,
              props.disabled,
              status,
            ),
            onClick: openPicker,
            ...dragListeners,
          },
          [
            h(Upload, {
              "aria-hidden": "true",
              class: FILE_UPLOAD_DROPZONE_ICON_CLASS,
            }),
            h("span", { class: FILE_UPLOAD_DROPZONE_TEXT_CLASS }, [
              h(
                "span",
                { class: FILE_UPLOAD_DROPZONE_BROWSE_CLASS },
                browseLabel,
              ),
              " ",
              props.dropLabel,
            ]),
            // Drawn only when it has words, as React's (GAP-306).
            hint
              ? h(
                  "span",
                  { id: hintId, class: FILE_UPLOAD_DROPZONE_HINT_CLASS },
                  hint,
                )
              : null,
          ],
        );

      return h(
        KozmosFieldWrapper,
        {
          class: props.wrapperClassName,
          descriptionId,
          error: resolvedError,
          errorId,
          helperId,
          helperText: props.helperText,
          inputId,
          label: props.label,
          status,
        },
        {
          ...(description ? { description: () => description } : {}),
          default: () => [
            h(
              "div",
              {
                class: cn(FILE_UPLOAD_CLASS, normalizeClass(className)),
                ...rest,
              },
              [
                h("input", {
                  ref: setInput,
                  id: `${inputId}-file`,
                  type: "file",
                  hidden: true,
                  accept:
                    props.accept ?? (imagePreview ? "image/*" : undefined),
                  multiple: canSelectMultiple,
                  disabled: props.disabled,
                  "aria-describedby": describedBy,
                  "aria-invalid": invalid,
                  onChange: (event: Event) => {
                    handleFiles((event.target as HTMLInputElement).files);
                    clearInput();
                  },
                }),
                control,
                !imagePreview && held.length > 0
                  ? h(
                      "ul",
                      {
                        ref: list,
                        class: FILE_UPLOAD_LIST_CLASS,
                        "aria-label": props.listLabel,
                      },
                      held.map((file) =>
                        h(
                          "li",
                          {
                            key: `${file.name}-${file.size}-${file.lastModified}`,
                            class: FILE_UPLOAD_ITEM_CLASS,
                          },
                          [
                            h(FileIcon, {
                              "aria-hidden": "true",
                              class: FILE_UPLOAD_ITEM_ICON_CLASS,
                            }),
                            fileText(file),
                            removeButton(file),
                          ],
                        ),
                      ),
                    )
                  : null,
              ],
            ),
          ],
        },
      );
    };
  },
});
