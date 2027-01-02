import { defineComponent, h, normalizeClass, type SlotsType } from "vue";
import { cn, MAP_HEADER_SCRIM_CLASS } from "#kozmos-recipes";
import { KozmosDensityScope } from "../DensityScope/DensityScope";
import { styleAttribute } from "../style";

/**
 * Vue's counterpart of React's MapHeaderScrim: a blur of the map under the
 * words at its top, 180 tall, whole for its top half and fading out below,
 * with no colour and no edge of its own. Put it over the map and under the
 * words, in a box that is positioned, such as KozmosAdaptiveMapShell's `map`
 * slot. It takes no press and a screen reader never meets it. With
 * transparency reduced it is a plain fade of the surface.
 */
export const KozmosMapHeaderScrim = defineComponent({
  name: "KozmosMapHeaderScrim",
  inheritAttrs: false,
  props: {
    /** How far down it reaches, in pixels: whole for 55% of that, then fading
     *  out. Your header's words belong in the whole part. */
    height: { type: Number, default: 180 },
  },
  slots: Object as SlotsType<Record<never, never>>,
  setup(props, { attrs }) {
    return () => {
      const { class: className, style, ...rest } = attrs;
      return h(KozmosDensityScope, { density: "touch", asChild: true }, () =>
        h("div", {
          "aria-hidden": "true",
          class: cn(MAP_HEADER_SCRIM_CLASS, normalizeClass(className)),
          ...styleAttribute({ height: `${props.height}px` }, style),
          ...rest,
        }),
      );
    };
  },
});
