import {
  computed,
  defineComponent,
  h,
  normalizeClass,
  onMounted,
  ref,
  shallowRef,
  useId,
  watch,
  type PropType,
  type SlotsType,
  type VNode,
} from "vue";
import { ZoomIn, ZoomOut } from "@kozmos-ds/icons/vue";
import {
  cn,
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
  type ImageCropperGesture,
  type ImageCropperPoint,
} from "#kozmos-recipes";
import { KozmosIconButton } from "../IconButton/IconButton";
import { KozmosSlider } from "../Slider/Slider";
import type { KozmosImageCropperCrop, KozmosImageCropperStatus } from "./types";

type Crop = KozmosImageCropperCrop;
/** The recipe's words, typed here so the declarations name no recipe. */
const defaultStatus: (status: KozmosImageCropperStatus) => string =
  defaultImageCropperStatus;
type Size = { width: number; height: number };

/**
 * Vue's counterpart of React's ImageCropper (GAP-273, MAP-32): an image
 * framed to an aspect ratio. The frame is the box; the image moves and
 * scales under it. A pointer drags the image (two pointers pinch it), the
 * box is one tab stop whose arrow keys move the frame by a tenth of itself
 * and whose plus and minus zoom, and a zoom row under it has Zoom out, a
 * zoom KozmosSlider and Zoom in. Each change is said in a polite live
 * region. Drawn element for element as React's, from the same recipe
 * (recipes/image-cropper.ts).
 *
 * The frame is React's: `value` holds it when given (null is the middle at
 * 100%), and `v-model:value` binds it (React's `value` with `onCrop`);
 * `default-value` starts it otherwise. Every move or zoom emits
 * `update:value` and then `crop` with the frame, as fractions of the image,
 * never pixels: the product crops. Once the image has loaded, `imageLoad`
 * is emitted with the frame it is drawn in, which is no change.
 */
export const KozmosImageCropper = defineComponent({
  name: "KozmosImageCropper",
  inheritAttrs: false,
  props: {
    /** The image to frame: a URL, or an object URL for a file just picked. */
    src: { type: String, required: true },
    /** The image's text alternative. */
    alt: { type: String, required: true },
    /** The frame's width over its height: 1 for a square logo, 16 / 9 for a cover. */
    aspectRatio: { type: Number, default: 1 },
    /** The frame: `v-model:value`. Null is the middle at 100%. */
    value: {
      type: Object as PropType<KozmosImageCropperCrop | null>,
      default: undefined,
    },
    /** The frame an uncontrolled cropper starts with. */
    defaultValue: {
      type: Object as PropType<KozmosImageCropperCrop>,
      default: undefined,
    },
    /** How far it zooms in: 4 shows a quarter of the widest frame. */
    maxZoom: { type: Number, default: 4 },
    /** Whether the zoom row is drawn. */
    showZoomControls: { type: Boolean, default: true },
    disabled: { type: Boolean, default: false },
    /** The cropper's name. */
    label: { type: String, default: "Image frame" },
    /** How to work it, read with it (not drawn). */
    instructions: {
      type: String,
      default:
        "Drag the image, or use the arrow keys to move the frame and plus and minus to zoom.",
    },
    /** What is said after each move or zoom. */
    statusLabel: {
      type: Function as PropType<(status: KozmosImageCropperStatus) => string>,
      default: defaultStatus,
    },
    zoomInLabel: { type: String, default: "Zoom in" },
    zoomOutLabel: { type: String, default: "Zoom out" },
    /** The zoom Slider's name. */
    zoomLabel: { type: String, default: "Zoom" },
  },
  emits: {
    /**
     * `v-model:value`: React's `value` with `onCrop`, a controlled pair.
     * Emitted with the same frame, just before `crop`.
     */
    "update:value": (_crop: KozmosImageCropperCrop) => true,
    /**
     * React's onCrop: the frame, as fractions of the image, after every move
     * or zoom, and once after a new `aspectRatio` re-frames it (decision 287).
     */
    crop: (_crop: KozmosImageCropperCrop) => true,
    /** React's onImageLoad: the frame the loaded image is drawn in. */
    imageLoad: (_crop: KozmosImageCropperCrop) => true,
  },
  slots: Object as SlotsType<{
    /** React's `children`, which ImageCropper never draws: neither does this. */
    default?: () => VNode[];
  }>,
  setup(props, { attrs, emit }) {
    const helpId = useId();
    const image = shallowRef<HTMLImageElement | null>(null);
    // The image's size, for the src it was read from: a new src frames anew.
    const natural = ref<(Size & { src: string }) | null>(null);
    // An uncontrolled frame, with the ratio it was made for: a new
    // aspectRatio re-frames it (GAP-320).
    const inner = ref<{ crop: Crop; ratio: number } | null>(null);
    const said = ref("");
    const pointers = new Map<number, ImageCropperPoint>();
    let gesture: ImageCropperGesture | null = null;
    let moved = false;

    const maxZoom = () => Math.max(1, props.maxZoom);
    const loaded = () =>
      natural.value && natural.value.src === props.src ? natural.value : null;
    const base = computed(() => {
      const size = loaded();
      return size ? imageCropperBaseFrame(size, props.aspectRatio) : null;
    });
    const uncontrolled = (made: { crop: Crop; ratio: number } | null) => {
      const size = loaded();
      if (!made || !size || !base.value) return null;
      return made.ratio === props.aspectRatio
        ? made.crop
        : imageCropperReframe(
            imageCropperBaseFrame(size, made.ratio),
            base.value,
            made.crop,
            maxZoom(),
          );
    };
    // A controlled value, or an uncontrolled frame, made for another ratio
    // is re-framed alike, as React's: the same zoom about the same middle
    // (GAP-320).
    const crop = computed<Crop | null>(() => {
      const size = loaded();
      if (!size || !base.value) return null;
      return props.value !== undefined
        ? imageCropperControlled(
            size,
            base.value,
            props.aspectRatio,
            props.value ?? undefined,
            maxZoom(),
          )
        : uncontrolled(inner.value);
    });
    const zoom = () =>
      base.value && crop.value ? imageCropperZoomOf(base.value, crop.value) : 1;

    // The image and ratio the frame was last reported for, as React's: a new
    // ratio on the same image reports its re-frame once (decision 287); a new
    // image reports by imageLoad alone.
    let reported: { src: string; ratio: number } | null = null;
    watch([loaded, () => props.src, () => props.aspectRatio], () => {
      const was = reported;
      const now = crop.value;
      if (!loaded() || !now || !was || was.src !== props.src) return;
      if (was.ratio === props.aspectRatio) return;
      reported = { src: props.src, ratio: props.aspectRatio };
      emit("update:value", now);
      emit("crop", now);
    });

    const read = (element: HTMLImageElement) => {
      const size = {
        width: element.naturalWidth,
        height: element.naturalHeight,
      };
      if (!size.width || !size.height) return;
      const now = natural.value;
      if (
        now &&
        now.src === props.src &&
        now.width === size.width &&
        now.height === size.height
      )
        return;
      natural.value = { ...size, src: props.src };
      const start = imageCropperControlled(
        size,
        imageCropperBaseFrame(size, props.aspectRatio),
        props.aspectRatio,
        props.value === undefined
          ? props.defaultValue
          : (props.value ?? undefined),
        maxZoom(),
      );
      inner.value = { crop: start, ratio: props.aspectRatio };
      reported = { src: props.src, ratio: props.aspectRatio };
      // Not a change, so not crop (a v-model reports no change on mount):
      // the frame drawn, for a product applying it untouched.
      emit("imageLoad", start);
    };

    // An image already in the cache may have loaded before Vue listened, as
    // React's effect reads it again whenever what it reads with changes.
    const readIfComplete = () => {
      if (image.value?.complete) read(image.value);
    };
    onMounted(() => {
      readIfComplete();
      watch(
        () => [natural.value, props.src, props.aspectRatio, maxZoom()],
        readIfComplete,
        { flush: "post" },
      );
    });

    const announce = (next: Crop) =>
      (said.value = props.statusLabel(
        imageCropperPlaceOf(base.value as Size, next),
      ));

    /** Moves the frame; says where it is now unless `quiet`. */
    const commit = (next: Crop, quiet = false) => {
      const current = crop.value;
      if (!current || imageCropperSameFrame(next, current)) {
        if (!quiet && current) announce(current);
        return;
      }
      if (props.value === undefined)
        inner.value = { crop: next, ratio: props.aspectRatio };
      emit("update:value", next);
      emit("crop", next);
      if (!quiet) announce(next);
    };

    /** Zoom about the frame's middle, so what is centred stays centred. */
    const zoomTo = (to: number, quiet = false) => {
      const from = crop.value;
      if (!from || !base.value) return;
      commit(imageCropperZoomAbout(base.value, from, to, maxZoom()), quiet);
    };

    const onKeydown = (event: KeyboardEvent) => {
      const current = crop.value;
      if (props.disabled || !current || !base.value) return;
      const action = imageCropperKey(event.key);
      if (!action) return;
      if ("move" in action)
        commit(imageCropperMoved(base.value, current, action.move, maxZoom()));
      else if (action.zoom === "in") zoomTo(zoom() * IMAGE_CROPPER_ZOOM_STEP);
      else zoomTo(zoom() / IMAGE_CROPPER_ZOOM_STEP);
      event.preventDefault();
    };

    const startGesture = () => {
      gesture = imageCropperGesture(Array.from(pointers.values()), crop.value);
    };

    const onPointerdown = (event: PointerEvent) => {
      if (props.disabled || !crop.value || event.button !== 0) return;
      if (pointers.size >= 2) return;
      pointers.set(event.pointerId, {
        clientX: event.clientX,
        clientY: event.clientY,
      });
      (event.currentTarget as HTMLElement).setPointerCapture?.(event.pointerId);
      startGesture();
    };

    const onPointermove = (event: PointerEvent) => {
      if (!pointers.has(event.pointerId)) return;
      pointers.set(event.pointerId, {
        clientX: event.clientX,
        clientY: event.clientY,
      });
      const start = gesture;
      if (!start || !base.value) return;
      const box = (event.currentTarget as HTMLElement).getBoundingClientRect();
      if (!box.width || !box.height) return;
      moved = true;
      // Quiet while it moves: the place is said once the pointer lets go.
      commit(
        imageCropperDragged(
          base.value,
          start,
          Array.from(pointers.values()),
          box,
          maxZoom(),
        ),
        true,
      );
    };

    const endPointer = (event: PointerEvent) => {
      if (!pointers.delete(event.pointerId)) return;
      startGesture();
      if (pointers.size === 0 && moved) {
        moved = false;
        if (crop.value) announce(crop.value);
      }
    };

    return () => {
      const { class: className, ...rest } = attrs;
      const current = crop.value;
      const zoomNow = zoom();
      const atMin = !current || zoomNow <= 1 + 1e-9;
      const atMax = !current || zoomNow >= maxZoom() - 1e-9;
      return h(
        "div",
        {
          "data-slot": "image-cropper",
          "data-disabled": props.disabled ? "" : undefined,
          class: cn(IMAGE_CROPPER_CLASS, normalizeClass(className)),
          ...rest,
        },
        [
          h(
            "div",
            {
              role: "application",
              "aria-roledescription": "cropper",
              "aria-label": props.label,
              "aria-describedby": helpId,
              "aria-disabled": props.disabled ? "true" : undefined,
              tabindex: props.disabled ? -1 : 0,
              "data-slot": "image-cropper-frame",
              class: IMAGE_CROPPER_FRAME_CLASS,
              style: { aspectRatio: String(props.aspectRatio) },
              onKeydown,
              onPointerdown,
              onPointermove,
              onPointerup: endPointer,
              onPointercancel: endPointer,
            },
            [
              h("img", {
                ref: image,
                src: props.src,
                alt: props.alt,
                draggable: "false",
                onLoad: (event: Event) =>
                  read(event.currentTarget as HTMLImageElement),
                class: IMAGE_CROPPER_IMAGE_CLASS,
                style: current
                  ? imageCropperFramedStyle(current)
                  : { visibility: "hidden" },
              }),
            ],
          ),
          h("span", { id: helpId, class: "sr-only" }, props.instructions),
          h(
            "span",
            { role: "status", "aria-live": "polite", class: "sr-only" },
            said.value,
          ),
          props.showZoomControls
            ? // At a limit a zoom button is unavailable, not disabled: a
              // disabled button that has focus drops it to the page.
              h(
                "div",
                {
                  "data-slot": "image-cropper-zoom",
                  class: IMAGE_CROPPER_ZOOM_CLASS,
                },
                [
                  h(
                    KozmosIconButton,
                    {
                      type: "button",
                      variant: "outline",
                      "aria-label": props.zoomOutLabel,
                      "aria-disabled": atMin ? "true" : undefined,
                      disabled: props.disabled,
                      onClick: () => {
                        if (!atMin) zoomTo(zoomNow / IMAGE_CROPPER_ZOOM_STEP);
                      },
                    },
                    () => [h(ZoomOut, { "aria-hidden": "true" })],
                  ),
                  h(
                    KozmosSlider,
                    {
                      "aria-label": props.zoomLabel,
                      min: 100,
                      max: Math.round(maxZoom() * 100),
                      step: 1,
                      modelValue: [Math.round(zoomNow * 100)],
                      disabled: props.disabled || !current || maxZoom() === 1,
                      wrapperClassName: IMAGE_CROPPER_SLIDER_CLASS,
                      // The Slider says its own value; the live region stays quiet.
                      "onUpdate:modelValue": ([percent]: number[]) =>
                        zoomTo(percent / 100, true),
                    },
                    {
                      formatValue: ({ value }: { value: number }) => [
                        `${value}%`,
                      ],
                    },
                  ),
                  h(
                    KozmosIconButton,
                    {
                      type: "button",
                      variant: "outline",
                      "aria-label": props.zoomInLabel,
                      "aria-disabled": atMax ? "true" : undefined,
                      disabled: props.disabled,
                      onClick: () => {
                        if (!atMax) zoomTo(zoomNow * IMAGE_CROPPER_ZOOM_STEP);
                      },
                    },
                    () => [h(ZoomIn, { "aria-hidden": "true" })],
                  ),
                ],
              )
            : null,
        ],
      );
    };
  },
});
