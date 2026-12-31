import React from "react";
import { clsx } from "clsx";
import { Crop01, Eye, Trash01 } from "@kozmos-ds/icons";
import { Button } from "../../components/Button/Button";
import { IconButton } from "../../components/IconButton/IconButton";
import { ImageCropper } from "../../components/ImageCropper/ImageCropper";
import { Input } from "../../components/Input/Input";
import { FileUpload } from "../../components/FileUpload/FileUpload";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "../../components/Dialog/Dialog";
import {
  IMAGE_FIELD_LABELS,
  imageFieldAction,
  imageFieldFramedStyle,
  imageFieldHint,
  imageFieldRefusal,
  imageFieldUrls,
  isWebAddress,
} from "../recipes/image-field";

/**
 * Where an image is framed: a rectangle of the image, each side a fraction
 * of the image's own width or height (0 to 1), measured from its top-left
 * corner, whatever the page's direction. Data, not pixels: the product crops
 * (`x * naturalWidth` and so on), on its server or in a canvas.
 */
export interface ImageFieldCrop {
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
export interface ImageFieldImage {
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
  crop?: ImageFieldCrop;
}

/** The field's words, in the product's language. Each has an English default. */
export interface ImageFieldLabels {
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

export interface ImageFieldProps extends Omit<
  React.HTMLAttributes<HTMLDivElement>,
  "onChange" | "defaultValue"
> {
  /** The field's name, drawn above it and naming its group: "Images", "Logo". */
  label: string;
  /** The images, in order. Pass with `onChange` to control the field. */
  value?: ImageFieldImage[];
  /** The images an uncontrolled field starts with. */
  defaultValue?: ImageFieldImage[];
  /**
   * Every change: an image added (with its `file`, when picked), removed,
   * framed or described. Kozmos sends nothing anywhere; the product uploads.
   */
  onChange?: (images: ImageFieldImage[]) => void;
  /** How many images the field takes (Pointr Cloud: Images 7, Logo 1). Default 1. */
  max?: number;
  /**
   * The file types a person may pick, as an input's `accept`: offered by the
   * picker, and checked again after a pick or a drop. Default JPG and PNG.
   */
  accept?: string;
  /** The largest file, in bytes. */
  maxSize?: number;
  /**
   * The frame's width over its height (16 / 9). Set, each image is drawn in
   * that frame and has a cropper, which opens when one image is added.
   */
  aspectRatio?: number;
  disabled?: boolean;
  labels?: Partial<ImageFieldLabels>;
}

const DEFAULT_ACCEPT = "image/jpeg,image/png";

interface CropperProps {
  image: ImageFieldImage;
  aspectRatio: number;
  labels: ImageFieldLabels;
  onApply: (crop: ImageFieldCrop) => void;
  onCancel: () => void;
}

/**
 * The crop dialog's body: Core's ImageCropper (GAP-273) in the field's
 * ratio, between the dialog's title and its Cancel and Apply. The field
 * hands it its words; Apply takes the frame the cropper reports, the one it
 * drew the image in when nothing was moved.
 */
function Cropper({
  image,
  aspectRatio,
  labels,
  onApply,
  onCancel,
}: CropperProps) {
  const [crop, setCrop] = React.useState<ImageFieldCrop | null>(null);
  return (
    <>
      <DialogHeader>
        <DialogTitle>{labels.cropTitle}</DialogTitle>
        <DialogDescription>{labels.cropHelp}</DialogDescription>
      </DialogHeader>
      <ImageCropper
        src={image.src}
        alt={image.alt}
        aspectRatio={aspectRatio}
        defaultValue={image.crop}
        onImageLoad={setCrop}
        onCrop={setCrop}
        label={labels.cropRegion}
        instructions={labels.cropHelp}
        statusLabel={labels.cropStatus}
        zoomInLabel={labels.zoomIn}
        zoomOutLabel={labels.zoomOut}
        zoomLabel={labels.zoom}
        className="kozmos-image-field-cropper"
      />
      <DialogFooter>
        <Button type="button" variant="outline" onClick={onCancel}>
          {labels.cancel}
        </Button>
        <Button
          type="button"
          disabled={!crop}
          onClick={() => crop && onApply(crop)}
        >
          {labels.apply}
        </Button>
      </DialogFooter>
    </>
  );
}

type Opened = { kind: "preview" | "crop"; id: string } | null;

/**
 * Pointr Cloud's image field (CLOUD-UI-004): up to `max` images, added by
 * upload or by URL, each a thumbnail with its alt text, a full-screen
 * preview, a cropper to `aspectRatio`, and Remove. Built on FileUpload,
 * Input, Dialog and IconButton. It never uploads: `onChange` hands the
 * product each picked File, each URL and each frame, and the product
 * uploads and crops.
 *
 * A Dashboard module (decision 183): import it from
 * `@kozmos-ds/react/dashboard`, with `@kozmos-ds/react/dashboard.css` after
 * the package's style.css.
 */
const ImageField = React.forwardRef<HTMLDivElement, ImageFieldProps>(
  (
    {
      label,
      value,
      defaultValue,
      onChange,
      max = 1,
      accept = DEFAULT_ACCEPT,
      maxSize,
      aspectRatio,
      disabled = false,
      labels: given,
      className,
      ...props
    },
    ref,
  ) => {
    const labels: ImageFieldLabels = { ...IMAGE_FIELD_LABELS, ...given };
    const baseId = React.useId();
    const legendId = `${baseId}-legend`;
    const countId = `${baseId}-count`;
    const made = React.useRef(0);
    const [urls] = React.useState(imageFieldUrls);
    const list = React.useRef<HTMLUListElement>(null);
    const urlInput = React.useRef<HTMLInputElement>(null);
    const returnFocus = React.useRef<HTMLElement | null>(null);
    /** The image Remove was pressed on, and the one beside it. */
    const removing = React.useRef<{ id: string; beside?: string } | null>(null);

    const [inner, setInner] = React.useState<ImageFieldImage[]>(
      defaultValue ?? [],
    );
    const images = value ?? inner;

    // An object URL the field made is revoked once it has been drawn and
    // left the images, and every one when the field goes. Not as Remove is
    // pressed: a product may refuse the removal, and keep the image drawn
    // (GAP-577).
    React.useEffect(() => urls.drew(images), [urls, images]);
    React.useEffect(() => () => urls.revokeAll(), [urls]);
    const left = Math.max(max - images.length, 0);
    const full = left === 0;
    const [uploadError, setUploadError] = React.useState<string | null>(null);
    const [url, setUrl] = React.useState("");
    const [urlError, setUrlError] = React.useState<string | null>(null);
    const [opened, setOpened] = React.useState<Opened>(null);

    const commit = (next: ImageFieldImage[]) => {
      if (value === undefined) setInner(next);
      onChange?.(next);
    };

    const nextId = () => {
      made.current += 1;
      return `${baseId}-image-${made.current}`;
    };

    /** Added: framed at once when there is a ratio and it is one image. */
    const add = (added: ImageFieldImage[]) => {
      commit([...images, ...added]);
      if (aspectRatio && added.length === 1) {
        returnFocus.current = null;
        setOpened({ kind: "crop", id: added[0].id });
      }
    };

    const onFiles = (files: File[]) => {
      // FileUpload empties its input after each pick, so the same file picked
      // again is a change.
      if (files.length === 0) return;
      const error = imageFieldRefusal(files, { left, accept, maxSize, labels });
      setUploadError(error);
      if (error) return;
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
      const text = url.trim();
      if (!isWebAddress(text)) {
        setUrlError(labels.invalidUrl);
        return;
      }
      setUrlError(null);
      setUrl("");
      add([{ id: nextId(), src: text, alt: "" }]);
    };

    const remove = (index: number) => {
      removing.current = {
        id: images[index].id,
        beside: (images[index + 1] ?? images[index - 1])?.id,
      };
      setUploadError(null);
      commit(images.filter((_, i) => i !== index));
    };

    const action = (id: string, job: "remove" | "crop") =>
      imageFieldAction(list.current, id, job);

    const update = (id: string, change: Partial<ImageFieldImage>) =>
      commit(
        images.map((image) =>
          image.id === id ? { ...image, ...change } : image,
        ),
      );

    // Focus does not fall to the page when a Remove goes: it moves to the
    // next image's Remove, or the one before, or the URL field. Only once the
    // image has left, which a product may refuse or take its time over, and
    // never from what the visitor has gone on to meanwhile (GAP-591).
    React.useEffect(() => {
      const gone = removing.current;
      if (!gone || images.some((image) => image.id === gone.id)) return;
      removing.current = null;
      const active = document.activeElement;
      if (active && active !== document.body) return;
      const button = gone.beside && action(gone.beside, "remove");
      (button || urlInput.current)?.focus();
    }, [images]);

    const openWith =
      (kind: "preview" | "crop", id: string) =>
      (event: React.MouseEvent<HTMLButtonElement>) => {
        returnFocus.current = event.currentTarget;
        setOpened({ kind, id });
      };

    const openedIndex = opened
      ? images.findIndex((image) => image.id === opened.id)
      : -1;
    const openedImage = openedIndex >= 0 ? images[openedIndex] : null;

    // Focus goes back to the button that opened the dialog, or, for the
    // cropper that opened on its own, to the new image's Frame button.
    const onCloseAutoFocus = (event: Event) => {
      event.preventDefault();
      const target = returnFocus.current?.isConnected
        ? returnFocus.current
        : opened && action(opened.id, "crop");
      target?.focus();
    };

    const hint = labels.hint ?? imageFieldHint(accept, maxSize, aspectRatio);

    return (
      <div
        ref={ref}
        role="group"
        aria-labelledby={legendId}
        aria-describedby={countId}
        aria-disabled={disabled || undefined}
        className={clsx("kozmos-image-field", className)}
        {...props}
      >
        <div className="kozmos-image-field-header">
          <span id={legendId} className="kozmos-field-label">
            {label}
          </span>
          <span
            id={countId}
            aria-live="polite"
            className="kozmos-image-field-count"
          >
            {labels.count(images.length, max)}
          </span>
        </div>

        {images.length > 0 ? (
          <ul ref={list} className="kozmos-image-field-list">
            {images.map((image, index) => {
              const position = index + 1;
              return (
                <li
                  key={image.id}
                  data-image-id={image.id}
                  className="kozmos-image-field-item"
                >
                  <div
                    className="kozmos-image-field-thumb"
                    style={
                      aspectRatio
                        ? { aspectRatio: String(aspectRatio) }
                        : undefined
                    }
                  >
                    <img
                      src={image.src}
                      alt={image.alt}
                      draggable={false}
                      className="kozmos-image-field-thumb-image"
                      data-framed={image.crop && aspectRatio ? "" : undefined}
                      style={
                        image.crop && aspectRatio
                          ? imageFieldFramedStyle(image.crop)
                          : undefined
                      }
                    />
                  </div>
                  <Input
                    label={labels.altText(position)}
                    // Alt text is in whatever language the product writes:
                    // its first strong letter sets its direction.
                    dir="auto"
                    value={image.alt}
                    disabled={disabled}
                    wrapperClassName="kozmos-image-field-alt"
                    onChange={(event) =>
                      update(image.id, { alt: event.target.value })
                    }
                  />
                  <div className="kozmos-image-field-actions">
                    <IconButton
                      type="button"
                      data-action="preview"
                      aria-label={labels.preview(position)}
                      onClick={openWith("preview", image.id)}
                    >
                      <Eye aria-hidden="true" />
                    </IconButton>
                    {aspectRatio ? (
                      <IconButton
                        type="button"
                        data-action="crop"
                        aria-label={labels.frame(position)}
                        disabled={disabled}
                        onClick={openWith("crop", image.id)}
                      >
                        <Crop01 aria-hidden="true" />
                      </IconButton>
                    ) : null}
                    <IconButton
                      type="button"
                      data-action="remove"
                      aria-label={labels.remove(position)}
                      disabled={disabled}
                      onClick={() => remove(index)}
                    >
                      <Trash01 aria-hidden="true" />
                    </IconButton>
                  </div>
                </li>
              );
            })}
          </ul>
        ) : null}

        <FileUpload
          aria-label={labels.upload}
          accept={accept}
          // The picker takes one file when one slot is left, and FileUpload
          // counts nothing of its own (GAP-258): the field's own tooMany
          // says it, in the product's words, for a drop of several.
          multiple={left > 1}
          maxFiles={Infinity}
          disabled={disabled || full}
          browseLabel={labels.browse}
          dropLabel={labels.drop}
          emptyDescription={hint}
          error={uploadError ?? undefined}
          value={[]}
          onFilesChange={onFiles}
        />

        <div className="kozmos-image-field-url">
          <Input
            ref={urlInput}
            type="url"
            inputMode="url"
            // A web address reads left to right on every page.
            dir="ltr"
            label={labels.urlLabel}
            placeholder={labels.urlPlaceholder}
            value={url}
            error={urlError ?? undefined}
            disabled={disabled || full}
            wrapperClassName="kozmos-image-field-url-input"
            onChange={(event) => {
              setUrl(event.target.value);
              if (urlError) setUrlError(null);
            }}
            onKeyDown={(event) => {
              if (event.key !== "Enter") return;
              event.preventDefault();
              addUrl();
            }}
          />
          <Button
            type="button"
            variant="outline"
            disabled={disabled || full}
            onClick={addUrl}
          >
            {labels.addUrl}
          </Button>
        </div>

        <Dialog
          open={!!openedImage}
          onOpenChange={(open) => {
            if (!open) setOpened(null);
          }}
        >
          {openedImage && opened?.kind === "preview" ? (
            <DialogContent
              closeLabel={labels.close}
              size="full"
              onCloseAutoFocus={onCloseAutoFocus}
            >
              <DialogHeader>
                <DialogTitle>
                  {labels.previewTitle(openedIndex + 1)}
                </DialogTitle>
                <DialogDescription>
                  {openedImage.alt || labels.noAlt}
                </DialogDescription>
              </DialogHeader>
              <img
                src={openedImage.src}
                alt={openedImage.alt}
                className="kozmos-image-field-preview-image"
              />
            </DialogContent>
          ) : null}
          {openedImage && opened?.kind === "crop" && aspectRatio ? (
            <DialogContent
              closeLabel={labels.close}
              className="kozmos-image-field-crop-dialog"
              onCloseAutoFocus={onCloseAutoFocus}
            >
              <Cropper
                image={openedImage}
                aspectRatio={aspectRatio}
                labels={labels}
                onCancel={() => setOpened(null)}
                onApply={(crop) => {
                  update(openedImage.id, { crop });
                  setOpened(null);
                }}
              />
            </DialogContent>
          ) : null}
        </Dialog>
      </div>
    );
  },
);
ImageField.displayName = "ImageField";

export { ImageField };
