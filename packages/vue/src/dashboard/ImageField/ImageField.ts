import {
  defineComponent,
  h,
  onBeforeUnmount,
  onMounted,
  onUpdated,
  shallowRef,
  useId,
  type PropType,
  type SlotsType,
  type VNode,
} from "vue";
import { Crop01, Eye, Trash01 } from "@kozmos-ds/icons/vue";
import {
  IMAGE_FIELD_LABELS,
  imageFieldAction,
  imageFieldFramedStyle,
  imageFieldHint,
  imageFieldRefusal,
  imageFieldUrls,
  isWebAddress,
} from "#kozmos-dashboard-recipes";
import { KozmosButton } from "../../components/Button/Button";
import {
  KozmosDialog,
  KozmosDialogContent,
  KozmosDialogDescription,
  KozmosDialogFooter,
  KozmosDialogHeader,
  KozmosDialogTitle,
} from "../../components/Dialog/Dialog";
import { KozmosFileUpload } from "../../components/FileUpload/FileUpload";
import { KozmosIconButton } from "../../components/IconButton/IconButton";
import { KozmosImageCropper } from "../../components/ImageCropper/ImageCropper";
import { KozmosInput } from "../../components/Input/Input";
import type {
  KozmosImageFieldCrop,
  KozmosImageFieldImage,
  KozmosImageFieldLabels,
} from "./types";

type Opened = { kind: "preview" | "crop"; id: string };

/**
 * Vue's counterpart of React's ImageField, Pointr Cloud's image field
 * (CLOUD-UI-004): up to `max` images, added by upload or by URL, each a
 * thumbnail with its alt text, a full-screen preview, a cropper to
 * `aspect-ratio`, and Remove. It never uploads: `update:modelValue` hands the
 * product each picked File, each URL and each frame, and the product uploads
 * and crops.
 *
 * `v-model` is React's `value` and `onChange`; without it the field holds its
 * own images, from `default-value`.
 *
 * A Dashboard module (decision 183): import it from
 * `@kozmos-ds/vue/dashboard`, with `@kozmos-ds/styles/dashboard.css` after
 * the package's style.css.
 */
export const KozmosImageField = defineComponent({
  name: "KozmosImageField",
  inheritAttrs: false,
  props: {
    /** The field's name, drawn above it and naming its group: "Images", "Logo". */
    label: { type: String, required: true },
    /** The images, in order, `v-model`: React's `value`. */
    modelValue: {
      type: Array as PropType<KozmosImageFieldImage[]>,
      default: undefined,
    },
    /** The images a field that holds its own starts with. */
    defaultValue: {
      type: Array as PropType<KozmosImageFieldImage[]>,
      default: undefined,
    },
    /** How many images the field takes (Pointr Cloud: Images 7, Logo 1). */
    max: { type: Number, default: 1 },
    /**
     * The file types a person may pick, as an input's `accept`: offered by
     * the picker, and checked again after a pick or a drop.
     */
    accept: { type: String, default: "image/jpeg,image/png" },
    /** The largest file, in bytes. */
    maxSize: { type: Number, default: undefined },
    /**
     * The frame's width over its height (16 / 9). Set, each image is drawn in
     * that frame and has a cropper, which opens when one image is added.
     */
    aspectRatio: { type: Number, default: undefined },
    disabled: { type: Boolean, default: false },
    /** The field's words; each left out is the English one. */
    labels: {
      type: Object as PropType<Partial<KozmosImageFieldLabels>>,
      default: undefined,
    },
  },
  emits: {
    /**
     * Every change: an image added (with its `file`, when picked), removed,
     * framed or described. React's onChange.
     */
    "update:modelValue": (_images: KozmosImageFieldImage[]) => true,
  },
  slots: Object as SlotsType<{
    /** Taken and not drawn, as React's `children`. */
    default?: () => VNode[];
  }>,
  setup(props, { attrs, emit }) {
    const baseId = useId();
    const legendId = `${baseId}-legend`;
    const countId = `${baseId}-count`;
    const held = shallowRef<KozmosImageFieldImage[]>(props.defaultValue ?? []);
    const imagesNow = () => props.modelValue ?? held.value;
    const wordsNow = (): KozmosImageFieldLabels => ({
      ...IMAGE_FIELD_LABELS,
      ...props.labels,
    });
    const left = () => Math.max(props.max - imagesNow().length, 0);
    const uploadError = shallowRef<string | null>(null);
    const url = shallowRef("");
    const urlError = shallowRef<string | null>(null);
    const opened = shallowRef<Opened | null>(null);
    // The frame the open cropper reports: the one it drew the image in when
    // nothing was moved.
    const frame = shallowRef<KozmosImageFieldCrop | null>(null);
    const list = shallowRef<HTMLElement | null>(null);
    const urlInput = shallowRef<{ $el?: unknown } | null>(null);
    let made = 0;
    let returnFocus: HTMLElement | null = null;
    /** The image Remove was pressed on, and the one beside it. */
    let removing: { id: string; beside?: string } | null = null;

    // An object URL the field made is revoked once it has been drawn and
    // left the images, and every one when the field goes. Not as Remove is
    // pressed: a product may refuse the removal, and keep the image drawn
    // (GAP-577).
    const urls = imageFieldUrls();
    const drew = () => {
      const images = imagesNow();
      urls.drew(images);
      // Focus does not fall to the page when a Remove goes: it moves to the
      // next image's Remove, or the one before, or the URL field. Only once
      // the image has left, which a product may refuse or take its time over,
      // and never from what the visitor has gone on to meanwhile (GAP-591).
      const gone = removing;
      if (!gone || images.some((image) => image.id === gone.id)) return;
      removing = null;
      const active = document.activeElement;
      if (active && active !== document.body) return;
      const button =
        gone.beside && imageFieldAction(list.value, gone.beside, "remove");
      (
        button ||
        (urlInput.value?.$el as Element | undefined)?.querySelector("input")
      )?.focus();
    };
    onMounted(drew);
    onUpdated(drew);
    onBeforeUnmount(() => urls.revokeAll());

    const commit = (next: KozmosImageFieldImage[]) => {
      if (props.modelValue === undefined) held.value = next;
      emit("update:modelValue", next);
    };
    const update = (id: string, change: Partial<KozmosImageFieldImage>) =>
      commit(
        imagesNow().map((image) =>
          image.id === id ? { ...image, ...change } : image,
        ),
      );
    const nextId = () => `${baseId}-image-${(made += 1)}`;
    const openDialog = (
      kind: Opened["kind"],
      id: string,
      from: HTMLElement | null,
    ) => {
      returnFocus = from;
      frame.value = null;
      opened.value = { kind, id };
    };

    /** Added: framed at once when there is a ratio and it is one image. */
    const add = (added: KozmosImageFieldImage[]) => {
      commit([...imagesNow(), ...added]);
      if (props.aspectRatio && added.length === 1)
        openDialog("crop", added[0].id, null);
    };
    const onFiles = (files: File[]) => {
      if (files.length === 0) return;
      uploadError.value = imageFieldRefusal(files, {
        left: left(),
        accept: props.accept,
        maxSize: props.maxSize,
        labels: wordsNow(),
      });
      if (uploadError.value) return;
      add(
        files.map((file) => ({
          id: nextId(),
          src: urls.make(file),
          alt: "",
          file,
        })),
      );
    };
    const addUrl = () => {
      const src = url.value.trim();
      if (!isWebAddress(src)) {
        urlError.value = wordsNow().invalidUrl;
        return;
      }
      urlError.value = null;
      url.value = "";
      add([{ id: nextId(), src, alt: "" }]);
    };
    const remove = (index: number) => {
      const images = imagesNow();
      removing = {
        id: images[index].id,
        beside: (images[index + 1] ?? images[index - 1])?.id,
      };
      uploadError.value = null;
      commit(images.filter((_, at) => at !== index));
    };

    return () => {
      const { class: className, ...rest } = attrs;
      const { accept, aspectRatio, disabled, label, max, maxSize } = props;
      const labels = wordsNow();
      const images = imagesNow();
      const off = disabled || left() === 0;

      const drawImage = (image: KozmosImageFieldImage, index: number) => {
        const position = index + 1;
        const framed = !!(image.crop && aspectRatio);
        const action = (
          job: "preview" | "crop" | "remove",
          name: string,
          icon: typeof Eye,
          onClick: (event: MouseEvent) => void,
        ) =>
          h(
            KozmosIconButton,
            {
              type: "button",
              "data-action": job,
              "aria-label": name,
              // A field that takes no change still previews.
              disabled: job === "preview" ? undefined : disabled,
              onClick,
            },
            () => h(icon, { "aria-hidden": "true" }),
          );
        const opens = (kind: Opened["kind"]) => (event: MouseEvent) =>
          openDialog(kind, image.id, event.currentTarget as HTMLElement);
        return h(
          "li",
          {
            key: image.id,
            "data-image-id": image.id,
            class: "kozmos-image-field-item",
          },
          [
            h(
              "div",
              {
                class: "kozmos-image-field-thumb",
                // No style attribute without one, on a server either.
                ...(aspectRatio && {
                  style: { aspectRatio: String(aspectRatio) },
                }),
              },
              [
                h("img", {
                  src: image.src,
                  alt: image.alt,
                  draggable: false,
                  class: "kozmos-image-field-thumb-image",
                  "data-framed": framed ? "" : undefined,
                  ...(framed && { style: imageFieldFramedStyle(image.crop!) }),
                }),
              ],
            ),
            h(KozmosInput, {
              label: labels.altText(position),
              // Alt text is in whatever language the product writes: its
              // first strong letter sets its direction.
              dir: "auto",
              modelValue: image.alt,
              disabled,
              wrapperClassName: "kozmos-image-field-alt",
              "onUpdate:modelValue": (alt: string) => update(image.id, { alt }),
            }),
            h("div", { class: "kozmos-image-field-actions" }, [
              action(
                "preview",
                labels.preview(position),
                Eye,
                opens("preview"),
              ),
              aspectRatio
                ? action("crop", labels.frame(position), Crop01, opens("crop"))
                : null,
              action("remove", labels.remove(position), Trash01, () =>
                remove(index),
              ),
            ]),
          ],
        );
      };

      const drawPreview = (image: KozmosImageFieldImage, position: number) => [
        h(KozmosDialogHeader, null, () => [
          h(KozmosDialogTitle, null, () => labels.previewTitle(position)),
          h(KozmosDialogDescription, null, () => image.alt || labels.noAlt),
        ]),
        h("img", {
          src: image.src,
          alt: image.alt,
          class: "kozmos-image-field-preview-image",
        }),
      ];
      const reports = (crop: KozmosImageFieldCrop) => {
        frame.value = crop;
      };
      const close = () => {
        opened.value = null;
      };
      // Core's cropper in the field's ratio, and its Cancel and Apply.
      const drawCropper = (image: KozmosImageFieldImage) => [
        h(KozmosDialogHeader, null, () => [
          h(KozmosDialogTitle, null, () => labels.cropTitle),
          h(KozmosDialogDescription, null, () => labels.cropHelp),
        ]),
        h(KozmosImageCropper, {
          src: image.src,
          alt: image.alt,
          aspectRatio,
          defaultValue: image.crop,
          onImageLoad: reports,
          onCrop: reports,
          label: labels.cropRegion,
          instructions: labels.cropHelp,
          statusLabel: labels.cropStatus,
          zoomInLabel: labels.zoomIn,
          zoomOutLabel: labels.zoomOut,
          zoomLabel: labels.zoom,
          class: "kozmos-image-field-cropper",
        }),
        h(KozmosDialogFooter, null, () => [
          h(
            KozmosButton,
            { type: "button", variant: "outline", onClick: close },
            () => labels.cancel,
          ),
          h(
            KozmosButton,
            {
              type: "button",
              disabled: !frame.value,
              onClick: () => {
                if (!frame.value) return;
                update(image.id, { crop: frame.value });
                close();
              },
            },
            () => labels.apply,
          ),
        ]),
      ];
      const drawDialog = () => {
        const { kind, id } = opened.value ?? {};
        const at = images.findIndex((image) => image.id === id);
        const image = images[at];
        const crops = kind === "crop";
        const content =
          !image || (crops && !aspectRatio)
            ? null
            : h(
                KozmosDialogContent,
                {
                  key: kind,
                  closeLabel: labels.close,
                  size: crops ? undefined : "full",
                  class: crops ? "kozmos-image-field-crop-dialog" : undefined,
                  // Focus goes back to the button that opened the dialog, or,
                  // for the cropper that opened on its own, to the new
                  // image's Frame button.
                  onCloseAutoFocus: (event: Event) => {
                    event.preventDefault();
                    const target = returnFocus?.isConnected
                      ? returnFocus
                      : id && imageFieldAction(list.value, id, "crop");
                    if (target) target.focus();
                  },
                },
                () => (crops ? drawCropper(image) : drawPreview(image, at + 1)),
              );
        return h(
          KozmosDialog,
          {
            open: !!image,
            "onUpdate:open": (open: boolean) => {
              if (!open) close();
            },
          },
          () => content,
        );
      };

      return h(
        "div",
        {
          role: "group",
          "aria-labelledby": legendId,
          "aria-describedby": countId,
          "aria-disabled": disabled || undefined,
          class: ["kozmos-image-field", className],
          ...rest,
        },
        [
          h("div", { class: "kozmos-image-field-header" }, [
            h("span", { id: legendId, class: "kozmos-field-label" }, label),
            h(
              "span",
              {
                id: countId,
                "aria-live": "polite",
                class: "kozmos-image-field-count",
              },
              labels.count(images.length, max),
            ),
          ]),
          images.length > 0
            ? h(
                "ul",
                { ref: list, class: "kozmos-image-field-list" },
                images.map(drawImage),
              )
            : null,
          h(KozmosFileUpload, {
            "aria-label": labels.upload,
            accept,
            // The picker takes one file when one slot is left; the field's
            // own tooMany says it for a drop of several.
            multiple: left() > 1,
            maxFiles: Infinity,
            disabled: off,
            browseLabel: labels.browse,
            dropLabel: labels.drop,
            emptyDescription:
              labels.hint ?? imageFieldHint(accept, maxSize, aspectRatio),
            error: uploadError.value ?? undefined,
            value: [],
            onFilesChange: onFiles,
          }),
          h("div", { class: "kozmos-image-field-url" }, [
            h(KozmosInput, {
              ref: urlInput,
              type: "url",
              inputmode: "url",
              // A web address reads left to right on every page.
              dir: "ltr",
              label: labels.urlLabel,
              placeholder: labels.urlPlaceholder,
              modelValue: url.value,
              error: urlError.value ?? undefined,
              disabled: off,
              wrapperClassName: "kozmos-image-field-url-input",
              "onUpdate:modelValue": (typed: string) => {
                url.value = typed;
                urlError.value = null;
              },
              onKeydown: (event: KeyboardEvent) => {
                if (event.key !== "Enter") return;
                event.preventDefault();
                addUrl();
              },
            }),
            h(
              KozmosButton,
              {
                type: "button",
                variant: "outline",
                disabled: off,
                onClick: addUrl,
              },
              () => labels.addUrl,
            ),
          ]),
          drawDialog(),
        ],
      );
    };
  },
});
