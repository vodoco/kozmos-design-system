import React from "react";
import { ZoomIn, ZoomOut } from "@kozmos-ds/icons";
import { cn } from "../../utils";
import { IconButton } from "../IconButton/IconButton";
import { Slider } from "../Slider/Slider";
import {
  defaultImageCropperStatus,
  IMAGE_CROPPER_CLASS,
  IMAGE_CROPPER_FRAME_CLASS,
  IMAGE_CROPPER_IMAGE_CLASS,
  IMAGE_CROPPER_SLIDER_CLASS,
  IMAGE_CROPPER_ZOOM_CLASS,
  IMAGE_CROPPER_ZOOM_STEP,
  imageCropperBaseFrame,
  imageCropperControlled,
  imageCropperDragged,
  imageCropperFramedStyle,
  imageCropperGesture,
  imageCropperKey,
  imageCropperMoved,
  imageCropperPlaceOf,
  imageCropperReframe,
  imageCropperSameFrame,
  imageCropperZoomAbout,
  imageCropperZoomOf,
} from "../../recipes/image-cropper";

// ImageCropper (GAP-273, MAP-32): an image framed to an aspect ratio. The
// frame is the box; the image moves and scales under it. A pointer drags
// the image (two pointers pinch it), the box is one tab stop whose arrow
// keys move the frame by a tenth of itself and whose plus and minus zoom,
// and a zoom row under it has Zoom out, a zoom Slider and Zoom in. Each
// change is said in a polite live region. The result, `onCrop`, is the frame
// as fractions of the image, never pixels: the product crops.

/**
 * Where an image is framed: a rectangle of the image, each side a fraction
 * of the image's own width or height (0 to 1), measured from its top-left
 * corner, whatever the page's direction. Data, not pixels: the product
 * crops (`x * naturalWidth` and so on), on its server or in a canvas.
 */
export interface ImageCropperCrop {
  x: number;
  y: number;
  width: number;
  height: number;
}

/** What `statusLabel` is given: every number a whole percentage. */
export interface ImageCropperStatus {
  /** The frame's left edge, from the image's left. */
  left: number;
  /** The frame's top edge, from the image's top. */
  top: number;
  /** The zoom: 100 shows the most of the image the ratio allows. */
  zoom: number;
}

export interface ImageCropperProps extends Omit<
  React.HTMLAttributes<HTMLDivElement>,
  "onChange" | "defaultValue"
> {
  /** The image to frame: a URL, or an object URL for a file just picked. */
  src: string;
  /** The image's text alternative. */
  alt: string;
  /**
   * The frame's width over its height: 1, the default, for a square logo;
   * 16 / 9 for a cover.
   */
  aspectRatio?: number;
  /** The frame. Pass with `onCrop` to control it; null is the middle at 100%. */
  value?: ImageCropperCrop | null;
  /** The frame an uncontrolled cropper starts with; unset, the middle at zoom 100%. */
  defaultValue?: ImageCropperCrop;
  /**
   * The frame, as fractions of the image, after every move or zoom, and
   * once after a new `aspectRatio` re-frames it (decision 287).
   */
  onCrop?: (crop: ImageCropperCrop) => void;
  /**
   * The image has loaded: the frame it is drawn in, the one given held to
   * the ratio and the image, or the middle at 100%. What to apply when the
   * person changes nothing.
   */
  onImageLoad?: (crop: ImageCropperCrop) => void;
  /** How far it zooms in: 4, the default, shows a quarter of the widest frame. */
  maxZoom?: number;
  /** Whether the zoom row (Zoom out, the zoom Slider, Zoom in) is drawn. Default true. */
  showZoomControls?: boolean;
  disabled?: boolean;
  /** The cropper's name. Default "Image frame". */
  label?: string;
  /** How to work it, read with it (not drawn). */
  instructions?: string;
  /** What is said after each move or zoom. */
  statusLabel?: (status: ImageCropperStatus) => string;
  zoomInLabel?: string;
  zoomOutLabel?: string;
  /** The zoom Slider's name. Default "Zoom". */
  zoomLabel?: string;
}

const ZOOM_STEP = IMAGE_CROPPER_ZOOM_STEP;
const defaultStatus = defaultImageCropperStatus;
const baseFrame = imageCropperBaseFrame;
const zoomOf = imageCropperZoomOf;
const sameCrop = imageCropperSameFrame;

interface Size {
  width: number;
  height: number;
}

/** The image drawn so that `crop` fills its box (recipes/image-cropper.ts). */
const framedStyle = (crop: ImageCropperCrop): React.CSSProperties =>
  imageCropperFramedStyle(crop);

const ImageCropper = React.forwardRef<HTMLDivElement, ImageCropperProps>(
  (
    {
      src,
      alt,
      aspectRatio = 1,
      value,
      defaultValue,
      onCrop,
      onImageLoad,
      maxZoom: givenMaxZoom = 4,
      showZoomControls = true,
      disabled = false,
      label = "Image frame",
      instructions = "Drag the image, or use the arrow keys to move the frame and plus and minus to zoom.",
      statusLabel = defaultStatus,
      zoomInLabel = "Zoom in",
      zoomOutLabel = "Zoom out",
      zoomLabel = "Zoom",
      className,
      ...props
    },
    ref,
  ) => {
    const maxZoom = Math.max(1, givenMaxZoom);
    const helpId = React.useId();
    const image = React.useRef<HTMLImageElement>(null);
    // The image's size, for the src it was read from: a new src frames anew.
    const [natural, setNatural] = React.useState<
      (Size & { src: string }) | null
    >(null);
    // An uncontrolled frame, with the ratio it was made for: a new
    // aspectRatio re-frames it (GAP-320).
    const [inner, setInner] = React.useState<{
      crop: ImageCropperCrop;
      ratio: number;
    } | null>(null);
    const [said, setSaid] = React.useState("");
    const pointers = React.useRef(
      new Map<number, { clientX: number; clientY: number }>(),
    );
    const gesture = React.useRef<{
      clientX: number;
      clientY: number;
      distance: number;
      crop: ImageCropperCrop;
    } | null>(null);
    const moved = React.useRef(false);

    const loaded = natural && natural.src === src ? natural : null;
    const base = loaded ? baseFrame(loaded, aspectRatio) : null;
    // A controlled value, or an uncontrolled frame, made for another ratio
    // is re-framed alike: the same zoom about the same middle (GAP-320).
    const crop =
      base && loaded
        ? value !== undefined
          ? imageCropperControlled(
              loaded,
              base,
              aspectRatio,
              value ?? undefined,
              maxZoom,
            )
          : inner
            ? inner.ratio === aspectRatio
              ? inner.crop
              : imageCropperReframe(
                  baseFrame(loaded, inner.ratio),
                  base,
                  inner.crop,
                  maxZoom,
                )
            : null
        : null;
    const zoom = base && crop ? zoomOf(base, crop) : 1;

    const latest = React.useRef({ onImageLoad, value, defaultValue });
    latest.current = { onImageLoad, value, defaultValue };
    // The image and ratio the frame was last reported for: a new ratio on
    // the same image reports its re-frame once (decision 287); a new image
    // reports by onImageLoad alone.
    const reported = React.useRef<{ src: string; ratio: number } | null>(null);
    const reframed = React.useRef({ crop, onCrop });
    reframed.current = { crop, onCrop };
    React.useEffect(() => {
      const was = reported.current;
      const { crop: now, onCrop: report } = reframed.current;
      if (!loaded || !now || !was || was.src !== src) return;
      if (was.ratio === aspectRatio) return;
      reported.current = { src, ratio: aspectRatio };
      report?.(now);
    }, [loaded, src, aspectRatio]);

    const read = React.useCallback(
      (element: HTMLImageElement) => {
        const size = {
          width: element.naturalWidth,
          height: element.naturalHeight,
        };
        if (!size.width || !size.height) return;
        if (
          natural &&
          natural.src === src &&
          natural.width === size.width &&
          natural.height === size.height
        )
          return;
        setNatural({ ...size, src });
        const start = imageCropperControlled(
          size,
          baseFrame(size, aspectRatio),
          aspectRatio,
          latest.current.value === undefined
            ? latest.current.defaultValue
            : (latest.current.value ?? undefined),
          maxZoom,
        );
        setInner({ crop: start, ratio: aspectRatio });
        reported.current = { src, ratio: aspectRatio };
        // Not a change, so not onCrop (a v-model reports no change on
        // mount): the frame drawn, for a product applying it untouched.
        latest.current.onImageLoad?.(start);
      },
      [natural, src, aspectRatio, maxZoom],
    );

    // An image already in the cache may have loaded before React listened.
    React.useEffect(() => {
      const element = image.current;
      if (element?.complete) read(element);
    }, [read]);

    const announce = (next: ImageCropperCrop) =>
      setSaid(statusLabel(imageCropperPlaceOf(base as Size, next)));

    /** Moves the frame; says where it is now unless `quiet`. */
    const commit = (next: ImageCropperCrop, quiet = false) => {
      if (!crop || sameCrop(next, crop)) {
        if (!quiet && crop) announce(crop);
        return;
      }
      if (value === undefined) setInner({ crop: next, ratio: aspectRatio });
      onCrop?.(next);
      if (!quiet) announce(next);
    };

    /** Zoom about the frame's middle, so what is centred stays centred. */
    const zoomTo = (to: number, quiet = false, from = crop) => {
      if (!from || !base) return;
      commit(imageCropperZoomAbout(base, from, to, maxZoom), quiet);
    };

    const onKeyDown = (event: React.KeyboardEvent<HTMLDivElement>) => {
      if (disabled || !crop || !base) return;
      const action = imageCropperKey(event.key);
      if (!action) return;
      if ("move" in action)
        commit(imageCropperMoved(base, crop, action.move, maxZoom));
      else if (action.zoom === "in") zoomTo(zoom * ZOOM_STEP);
      else zoomTo(zoom / ZOOM_STEP);
      event.preventDefault();
    };

    const startGesture = () => {
      gesture.current = imageCropperGesture(
        Array.from(pointers.current.values()),
        crop,
      );
    };

    const onPointerDown = (event: React.PointerEvent<HTMLDivElement>) => {
      if (disabled || !crop || event.button !== 0) return;
      if (pointers.current.size >= 2) return;
      pointers.current.set(event.pointerId, {
        clientX: event.clientX,
        clientY: event.clientY,
      });
      event.currentTarget.setPointerCapture?.(event.pointerId);
      startGesture();
    };

    const onPointerMove = (event: React.PointerEvent<HTMLDivElement>) => {
      if (!pointers.current.has(event.pointerId)) return;
      pointers.current.set(event.pointerId, {
        clientX: event.clientX,
        clientY: event.clientY,
      });
      const start = gesture.current;
      if (!start || !base) return;
      const box = event.currentTarget.getBoundingClientRect();
      if (!box.width || !box.height) return;
      moved.current = true;
      // Quiet while it moves: the place is said once the pointer lets go.
      commit(
        imageCropperDragged(
          base,
          start,
          Array.from(pointers.current.values()),
          box,
          maxZoom,
        ),
        true,
      );
    };

    const endPointer = (event: React.PointerEvent<HTMLDivElement>) => {
      if (!pointers.current.delete(event.pointerId)) return;
      startGesture();
      if (pointers.current.size === 0 && moved.current) {
        moved.current = false;
        if (crop) announce(crop);
      }
    };

    const atMin = !crop || zoom <= 1 + 1e-9;
    const atMax = !crop || zoom >= maxZoom - 1e-9;

    return (
      <div
        ref={ref}
        data-slot="image-cropper"
        data-disabled={disabled ? "" : undefined}
        className={cn(IMAGE_CROPPER_CLASS, className)}
        {...props}
      >
        <div
          role="application"
          aria-roledescription="cropper"
          aria-label={label}
          aria-describedby={helpId}
          aria-disabled={disabled || undefined}
          tabIndex={disabled ? -1 : 0}
          data-slot="image-cropper-frame"
          className={IMAGE_CROPPER_FRAME_CLASS}
          style={{ aspectRatio: String(aspectRatio) }}
          onKeyDown={onKeyDown}
          onPointerDown={onPointerDown}
          onPointerMove={onPointerMove}
          onPointerUp={endPointer}
          onPointerCancel={endPointer}
        >
          <img
            ref={image}
            src={src}
            alt={alt}
            draggable={false}
            onLoad={(event) => read(event.currentTarget)}
            className={IMAGE_CROPPER_IMAGE_CLASS}
            style={crop ? framedStyle(crop) : { visibility: "hidden" }}
          />
        </div>
        <span id={helpId} className="sr-only">
          {instructions}
        </span>
        <span role="status" aria-live="polite" className="sr-only">
          {said}
        </span>
        {showZoomControls ? (
          // At a limit a zoom button is unavailable, not disabled: a
          // disabled button that has focus drops it to the page.
          <div
            data-slot="image-cropper-zoom"
            className={IMAGE_CROPPER_ZOOM_CLASS}
          >
            <IconButton
              type="button"
              variant="outline"
              aria-label={zoomOutLabel}
              aria-disabled={atMin || undefined}
              disabled={disabled}
              onClick={() => {
                if (!atMin) zoomTo(zoom / ZOOM_STEP);
              }}
            >
              <ZoomOut aria-hidden="true" />
            </IconButton>
            <Slider
              aria-label={zoomLabel}
              min={100}
              max={Math.round(maxZoom * 100)}
              step={1}
              value={[Math.round(zoom * 100)]}
              disabled={disabled || !crop || maxZoom === 1}
              formatValue={(percent) => `${percent}%`}
              wrapperClassName={IMAGE_CROPPER_SLIDER_CLASS}
              // The Slider says its own value; the live region stays quiet.
              onValueChange={([percent]) => zoomTo(percent / 100, true)}
            />
            <IconButton
              type="button"
              variant="outline"
              aria-label={zoomInLabel}
              aria-disabled={atMax || undefined}
              disabled={disabled}
              onClick={() => {
                if (!atMax) zoomTo(zoom * ZOOM_STEP);
              }}
            >
              <ZoomIn aria-hidden="true" />
            </IconButton>
          </div>
        ) : null}
      </div>
    );
  },
);
ImageCropper.displayName = "ImageCropper";

export { ImageCropper };
