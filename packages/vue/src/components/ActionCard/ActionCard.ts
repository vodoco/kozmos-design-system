import {
  defineComponent,
  h,
  normalizeClass,
  type SlotsType,
  type VNode,
} from "vue";
import {
  ACTION_CARD_CLASS,
  ACTION_CARD_TITLE_CLASS,
  cn,
} from "#kozmos-recipes";
import { drawn } from "../drawn";

/**
 * Vue's counterpart of React's ActionCard: rich content inside an assistant
 * turn (a POIResultList, a POIResultCard, a hand-off), held and nothing
 * more, so results here open the same details and start the same
 * wayfinding as Agentic Search. The `<div>` React draws, from the shared
 * recipe (recipes/action-card.ts), with the `#title` slot drawn above the
 * content as React's `title`, when it draws something.
 */
export const KozmosActionCard = defineComponent({
  name: "KozmosActionCard",
  inheritAttrs: false,
  slots: Object as SlotsType<{
    /** An optional heading above the content, e.g. "2 results". */
    title?: () => VNode[];
    /** The content, as React's `children`. */
    default?: () => VNode[];
  }>,
  setup(_props, { attrs, slots }) {
    return () => {
      const { class: className, ...rest } = attrs;
      const title = drawn(slots.title?.());
      return h(
        "div",
        { class: cn(ACTION_CARD_CLASS, normalizeClass(className)), ...rest },
        [
          title ? h("p", { class: ACTION_CARD_TITLE_CLASS }, title) : null,
          slots.default?.(),
        ],
      );
    };
  },
});
