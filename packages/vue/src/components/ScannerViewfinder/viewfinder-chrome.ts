import { h, type PropType, type VNode, type VNodeChild } from "vue";
import { Check, XClose } from "@kozmos-ds/icons/vue";
import {
  VIEWFINDER_CARD,
  VIEWFINDER_CARD_ROWS,
  VIEWFINDER_CLOSE,
  VIEWFINDER_FEED,
  VIEWFINDER_FEED_CLASS,
  VIEWFINDER_FOOT,
  VIEWFINDER_HINT,
  VIEWFINDER_MARK,
  VIEWFINDER_ROOT,
  VIEWFINDER_WORDS,
  viewfinderFrame,
  viewfinderHeader,
  viewfinderMiddle,
  viewfinderSquare,
} from "#kozmos-recipes";
import { KozmosCard, KozmosCardContent } from "../Card/Card";
import { KozmosHeading } from "../Heading/Heading";
import { KozmosIconButton } from "../IconButton/IconButton";
import { styleAttribute } from "../style";
import { KozmosText } from "../Text/Text";

/** The props both viewfinders take, as React's ViewfinderChromeProps. */
export const viewfinderProps = {
  /** What the camera is for, in white over the picture. */
  title: { type: String, required: true },
  /** The title's rank: 1 when the viewfinder is a page of its own, 2 in a
   *  dialog or under a page's own title. */
  titleLevel: { type: Number as PropType<1 | 2>, default: 1 },
  /** The close button's name. */
  closeLabel: { type: String, required: true },
  /** What a screen reader hears for the clear square. Left out, it is not
   *  read, and the hint alone says what to do. */
  frameLabel: { type: String, default: undefined },
  /** What to do, on the card at the foot. A new hint is read out. */
  hint: { type: String, required: true },
} as const;

/** The frame the two viewfinders share, as React's ViewfinderChrome draws it. */
export function viewfinderChrome(
  props: {
    title: string;
    titleLevel: 1 | 2;
    closeLabel: string;
    frameLabel?: string;
    hint: string;
  },
  attrs: Record<string, unknown>,
  own: {
    size: number;
    onClose: () => void;
    feed?: VNode[];
    detected?: boolean;
    action?: VNode[];
    /** What stands under the card. */
    shutter?: VNodeChild;
  },
) {
  const { style, ...rest } = attrs;
  return h(
    "div",
    {
      "data-detected": own.detected ? "" : undefined,
      ...styleAttribute(VIEWFINDER_ROOT, style),
      ...rest,
    },
    [
      h(
        "div",
        { class: VIEWFINDER_FEED_CLASS, style: VIEWFINDER_FEED },
        own.feed,
      ),
      h("div", { style: viewfinderFrame(own.size) }, [
        h("div", { style: viewfinderHeader(own.size) }, [
          h(
            KozmosIconButton,
            {
              type: "button",
              variant: "glass",
              "aria-label": props.closeLabel,
              onClick: own.onClose,
              style: VIEWFINDER_CLOSE,
            },
            () => h(XClose, { "aria-hidden": "true" }),
          ),
          h(
            KozmosHeading,
            {
              level: 4,
              as: props.titleLevel === 1 ? "h1" : "h2",
              style: VIEWFINDER_WORDS,
            },
            () => props.title,
          ),
        ]),
        h("div", { style: viewfinderMiddle(own.size) }, [
          h(
            "div",
            {
              role: props.frameLabel ? "img" : undefined,
              "aria-label": props.frameLabel,
              style: viewfinderSquare(own.size, own.detected),
            },
            own.detected
              ? h("span", { style: VIEWFINDER_MARK }, [
                  h(Check, { "aria-hidden": "true", size: 32 }),
                ])
              : undefined,
          ),
        ]),
        h("div", { style: VIEWFINDER_FOOT }, [
          h(KozmosCard, { padding: "compact", style: VIEWFINDER_CARD }, () =>
            h(KozmosCardContent, { style: VIEWFINDER_CARD_ROWS }, () => [
              h(
                KozmosText,
                { size: "sm", role: "status", style: VIEWFINDER_HINT },
                () => props.hint,
              ),
              own.action,
            ]),
          ),
          own.shutter,
        ]),
      ]),
    ],
  );
}
