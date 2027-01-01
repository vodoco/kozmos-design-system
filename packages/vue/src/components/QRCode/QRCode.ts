import {
  computed,
  defineComponent,
  h,
  onBeforeUnmount,
  onMounted,
  ref,
  watch,
  type PropType,
  type SlotsType,
} from "vue";
import {
  QR_CODE_INK,
  qrDrawing,
  qrTile,
  screenPixelRatio,
} from "#kozmos-recipes";
import { styleAttribute } from "../style";
import type { KozmosQRErrorCorrection } from "./types";

/**
 * Vue's counterpart of React's QRCode (GAP-126): a text, usually a web
 * address, as a code to scan, from the encoder and the tile React draws
 * (`recipes/qr-code.ts`). Black squares on a white tile in every theme, never
 * mirrored, every square the same whole number of the screen's pixels. It is
 * one image, named by `label`, and not a control.
 *
 * No text draws nothing, and neither does one no code can hold, which
 * development warns about.
 */
export const KozmosQRCode = defineComponent({
  name: "KozmosQRCode",
  inheritAttrs: false,
  props: {
    /** What the code holds, usually a web address. */
    value: { type: String, required: true },
    /** What the code opens, in your words: the image's name. */
    label: { type: String, required: true },
    /** How wide and tall the white tile is, in pixels. */
    size: { type: Number, default: 132 },
    /** How much of the code can be covered or dirty and still be read. */
    errorCorrection: {
      type: String as PropType<KozmosQRErrorCorrection>,
      default: "medium",
    },
  },
  // React's part takes no node.
  slots: Object as SlotsType<Record<never, never>>,
  setup(props, { attrs }) {
    // A page's zoom changes its pixels' size, and is heard as a resize.
    const ratio = ref(1);
    const read = () => {
      ratio.value = screenPixelRatio();
    };
    onMounted(() => {
      read();
      window.addEventListener("resize", read);
    });
    onBeforeUnmount(() => window.removeEventListener("resize", read));

    const drawing = computed(() =>
      qrDrawing(props.value, props.errorCorrection),
    );
    const warn = (problem?: string) => {
      if (problem && process.env.NODE_ENV !== "production")
        console.warn(problem);
    };
    onMounted(() => warn(drawing.value.problem));
    watch(() => drawing.value.problem, warn);

    return () => {
      const { across, path } = drawing.value;
      if (!path) return null;
      const { style, ...rest } = attrs;
      const { label, size } = props;
      const tile = qrTile(across, size, ratio.value);
      return h(
        "svg",
        {
          "aria-label": label,
          height: size,
          role: "img",
          "shape-rendering": "crispEdges",
          ...styleAttribute(tile.style, style),
          viewBox: tile.viewBox,
          width: size,
          ...rest,
        },
        [h("path", { d: path, fill: QR_CODE_INK, transform: tile.transform })],
      );
    };
  },
});
