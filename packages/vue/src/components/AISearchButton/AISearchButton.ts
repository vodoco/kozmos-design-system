import {
  defineComponent,
  h,
  normalizeClass,
  type SlotsType,
  type VNode,
} from "vue";
// The one icon by itself: the icon registry would carry every icon.
import { Stars01 } from "@kozmos-ds/icons/vue";
import {
  AI_SEARCH_BUTTON_CLASS,
  AI_SEARCH_DISC_CLASS,
  AI_SEARCH_MARK_CLASS,
  AI_SEARCH_RING_CLASS,
  cn,
} from "#kozmos-recipes";
import { KozmosDensityScope } from "../DensityScope/DensityScope";

/**
 * Vue's counterpart of React's AISearchButton: the assistant's entry, a 48
 * circle with the AI's gradient ring round a disc and the stars mark on it,
 * drawn from the same recipe (`recipes/ai-search-button.ts`) under a touch
 * KozmosDensityScope (decision 89). It is a native `<button>` named by
 * `label`, its disc, ring and mark never announced; the ring is owned CSS,
 * still where the visitor asks for less motion. Every attribute and
 * listener reaches the button. It reports no event of its own, as React's.
 *
 * React's `children` is never drawn, so the default slot is declared and
 * not drawn, as React's is.
 */
export const KozmosAISearchButton = defineComponent({
  name: "KozmosAISearchButton",
  inheritAttrs: false,
  props: {
    /** What assistive technology hears; the button shows an icon alone. */
    label: { type: String, default: "AI search" },
  },
  slots: Object as SlotsType<{
    /** React's `children`, which its button never draws. */
    default?: () => VNode[];
  }>,
  setup(props, { attrs }) {
    return () => {
      const { class: className, type = "button", ...rest } = attrs;
      return h(KozmosDensityScope, { density: "touch", asChild: true }, () => [
        h(
          "button",
          {
            type,
            "aria-label": props.label,
            class: cn(AI_SEARCH_BUTTON_CLASS, normalizeClass(className)),
            ...rest,
          },
          [
            h("span", { "aria-hidden": "true", class: AI_SEARCH_DISC_CLASS }),
            h("span", { "aria-hidden": "true", class: AI_SEARCH_RING_CLASS }),
            h(Stars01, { "aria-hidden": "true", class: AI_SEARCH_MARK_CLASS }),
          ],
        ),
      ]);
    };
  },
});
