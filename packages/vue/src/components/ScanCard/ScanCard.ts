import {
  defineComponent,
  h,
  normalizeClass,
  type PropType,
  type SlotsType,
  type VNode,
} from "vue";
import {
  SCAN_CARD_WORDS_CLASS,
  scanCardAlign,
  scanCardClass,
  scanCardWordsStyle,
} from "#kozmos-recipes";
import { styleAttribute } from "../style";
import { KozmosText } from "../Text/Text";
import type { KozmosScanCardOrientation } from "./types";

/**
 * Vue's counterpart of React's ScanCard (decision 354): a code to scan, the
 * KozmosQRCode in its slot, with the words that say what it opens, on a pale
 * grey card with no shadow, for a place inside another card or panel. Beside
 * the code, the words go under it where they have no room.
 */
export const KozmosScanCard = defineComponent({
  name: "KozmosScanCard",
  inheritAttrs: false,
  props: {
    /** What the code is for: "Take it with you". */
    title: { type: String, required: true },
    /** What scanning it does: "Scan to open the route on your phone." */
    description: { type: String, default: undefined },
    /** The heading level the title takes. Without one it is plain words. */
    titleLevel: {
      type: Number as PropType<2 | 3 | 4 | 5 | 6>,
      default: undefined,
    },
    /** The code beside its words, or over them, centred. */
    orientation: {
      type: String as PropType<KozmosScanCardOrientation>,
      default: "horizontal",
    },
  },
  slots: Object as SlotsType<{
    /** The code: a KozmosQRCode, 96 wide beside its words and 132 over them. */
    default: () => VNode[];
  }>,
  setup(props, { attrs, slots }) {
    return () => {
      const { class: className, ...rest } = attrs;
      const { description, orientation, title, titleLevel } = props;
      const align = scanCardAlign(orientation);
      return h(
        "div",
        {
          class: scanCardClass(orientation, normalizeClass(className)),
          ...rest,
        },
        [
          slots.default?.(),
          h(
            "div",
            {
              class: SCAN_CARD_WORDS_CLASS,
              ...styleAttribute(scanCardWordsStyle(orientation)),
            },
            [
              h(
                KozmosText,
                {
                  align,
                  as: titleLevel && (`h${titleLevel}` as const),
                  weight: "semibold",
                },
                () => title,
              ),
              description
                ? h(
                    KozmosText,
                    { align, color: "muted", size: "sm" },
                    () => description,
                  )
                : null,
            ],
          ),
        ],
      );
    };
  },
});
