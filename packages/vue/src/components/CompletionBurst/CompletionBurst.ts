import { defineComponent, h, type SlotsType, type VNode } from "vue";
import { Check } from "@kozmos-ds/icons/vue";
import {
  COMPLETION_BURST_BOX,
  COMPLETION_BURST_DISC,
  COMPLETION_BURST_DISC_CLASS,
  COMPLETION_BURST_PATHS,
  COMPLETION_BURST_SPARKS,
  COMPLETION_BURST_SPARKS_CLASS,
  COMPLETION_BURST_VIEW_BOX,
} from "#kozmos-recipes";

/**
 * Vue's counterpart of React's CompletionBurst: a thing is done, a mark in the
 * success colours, and sparks that fly out from it once, in about half a
 * second, and stay where they land. It plays when it is drawn, never loops,
 * and plays again when its `key` changes. With motion reduced it is still from
 * the start. A screen reader never meets it: your own words say what is done.
 */
export const KozmosCompletionBurst = defineComponent({
  name: "KozmosCompletionBurst",
  inheritAttrs: false,
  slots: Object as SlotsType<{
    /** The mark's icon, drawn at 32. A tick when you give none. */
    icon?: () => VNode[];
  }>,
  setup(_, { attrs, slots }) {
    return () => {
      const { style, ...rest } = attrs;
      return h(
        "div",
        {
          "aria-hidden": "true",
          style: [COMPLETION_BURST_BOX, style],
          ...rest,
        },
        [
          h(
            "svg",
            {
              class: COMPLETION_BURST_SPARKS_CLASS,
              fill: "none",
              style: COMPLETION_BURST_SPARKS,
              viewBox: COMPLETION_BURST_VIEW_BOX,
            },
            COMPLETION_BURST_PATHS.map(([d, emotion, width]) =>
              h("path", {
                d,
                style: { stroke: `var(--semantics-emotion-${emotion}-text)` },
                "stroke-linecap": "round",
                "stroke-width": width,
              }),
            ),
          ),
          h(
            "span",
            {
              class: COMPLETION_BURST_DISC_CLASS,
              style: COMPLETION_BURST_DISC,
            },
            slots.icon?.() ?? h(Check),
          ),
        ],
      );
    };
  },
});
