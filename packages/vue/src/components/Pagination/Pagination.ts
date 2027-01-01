import {
  defineComponent,
  h,
  normalizeClass,
  type PropType,
  type SlotsType,
  type VNode,
} from "vue";
import {
  ChevronLeft,
  ChevronRight,
  DotsHorizontal as MoreHorizontal,
} from "@kozmos-ds/icons/vue";
import {
  buttonVariants,
  cn,
  PAGINATION_CHEVRON_CLASS,
  PAGINATION_CLASS,
  PAGINATION_CONTENT_CLASS,
  PAGINATION_ELLIPSIS_CLASS,
  PAGINATION_ELLIPSIS_ICON_CLASS,
  PAGINATION_ELLIPSIS_TEXT,
  PAGINATION_ITEM_CLASS,
  PAGINATION_NEXT_CLASS,
  PAGINATION_PREVIOUS_CLASS,
  PAGINATION_STEP_SIZE,
  paginationLinkClass,
  paginationLinkVariant,
} from "#kozmos-recipes";
import { useKozmosAnalytics } from "../AnalyticsProvider/AnalyticsProvider";
import { callAll } from "../shared/listeners";
import type { KozmosPaginationLinkSize } from "./types";

/**
 * Vue's counterpart of React's Pagination: a navigation landmark of page
 * links, drawn from the same recipe (`recipes/pagination.ts`), as React's
 * parts compose it: a KozmosPaginationContent list of KozmosPaginationItems,
 * each holding a KozmosPaginationLink, KozmosPaginationPrevious or Next, or
 * a KozmosPaginationEllipsis. The landmark is named "pagination" unless
 * `aria-label` says otherwise, in the product's language.
 */
export const KozmosPagination = defineComponent({
  name: "KozmosPagination",
  inheritAttrs: false,
  props: {
    /** The landmark's name: "pagination" by default. */
    ariaLabel: { type: String, default: "pagination" },
  },
  slots: Object as SlotsType<{
    default?: () => VNode[];
  }>,
  setup(props, { attrs, slots }) {
    return () => {
      const { class: className, ...rest } = attrs;
      return h(
        "nav",
        {
          role: "navigation",
          "aria-label": props.ariaLabel,
          class: cn(PAGINATION_CLASS, normalizeClass(className)),
          ...rest,
        },
        slots.default?.(),
      );
    };
  },
});

/** The pages' list, a `<ul>`: a row that wraps, centred. */
export const KozmosPaginationContent = defineComponent({
  name: "KozmosPaginationContent",
  inheritAttrs: false,
  slots: Object as SlotsType<{
    default?: () => VNode[];
  }>,
  setup(_props, { attrs, slots }) {
    return () => {
      const { class: className, ...rest } = attrs;
      return h(
        "ul",
        {
          class: cn(PAGINATION_CONTENT_CLASS, normalizeClass(className)),
          ...rest,
        },
        slots.default?.(),
      );
    };
  },
});

/** One place in the list, an `<li>`. */
export const KozmosPaginationItem = defineComponent({
  name: "KozmosPaginationItem",
  inheritAttrs: false,
  slots: Object as SlotsType<{
    default?: () => VNode[];
  }>,
  setup(_props, { attrs, slots }) {
    return () => {
      const { class: className, ...rest } = attrs;
      return h(
        "li",
        {
          // React's draws its class even when it is empty.
          class: cn(PAGINATION_ITEM_CLASS, normalizeClass(className)),
          ...rest,
        },
        slots.default?.(),
      );
    };
  },
});

/**
 * A page link, an `<a>` with a button's look: `is-active` marks the
 * current page (`aria-current="page"`, the outline look), and `size` is a
 * button's, `icon` by default. Each click is reported as `page_changed`,
 * as React's is, before the app's own listener hears it.
 */
export const KozmosPaginationLink = defineComponent({
  name: "KozmosPaginationLink",
  inheritAttrs: false,
  props: {
    isActive: { type: Boolean, default: undefined },
    size: {
      type: String as PropType<KozmosPaginationLinkSize>,
      default: "icon",
    },
  },
  slots: Object as SlotsType<{
    default?: () => VNode[];
  }>,
  setup(props, { attrs, slots }) {
    const { trackEvent } = useKozmosAnalytics();
    return () => {
      const { class: className, onClick, ...rest } = attrs;
      return h(
        "a",
        {
          "aria-current": props.isActive ? "page" : undefined,
          class: cn(
            buttonVariants({
              variant: paginationLinkVariant(props.isActive),
              size: props.size,
            }),
            paginationLinkClass(props.isActive),
            normalizeClass(className),
          ),
          onClick: (event: MouseEvent) => {
            trackEvent("Pagination", "page_changed");
            callAll(onClick, event);
          },
          ...rest,
        },
        slots.default?.(),
      );
    };
  },
});

/** What Previous and Next take beside a page link's own. */
const STEP_PROPS = {
  isActive: { type: Boolean, default: undefined },
} as const;

/**
 * The link to the page before: a chevron and `label` ("Previous"), named
 * by `aria-label` ("Go to previous page") in the product's words. As tall
 * as the page links at either density (decision 82).
 */
export const KozmosPaginationPrevious = defineComponent({
  name: "KozmosPaginationPrevious",
  inheritAttrs: false,
  props: {
    ...STEP_PROPS,
    ariaLabel: { type: String, default: "Go to previous page" },
    label: { type: String, default: "Previous" },
  },
  slots: Object as SlotsType<{
    default?: () => VNode[];
  }>,
  setup(props, { attrs }) {
    return () => {
      const { class: className, ...rest } = attrs;
      return h(
        KozmosPaginationLink,
        {
          "aria-label": props.ariaLabel,
          class: cn(PAGINATION_PREVIOUS_CLASS, normalizeClass(className)),
          ...(props.isActive === undefined ? {} : { isActive: props.isActive }),
          ...rest,
          // After the app's attributes: a step has the one size (GAP-488).
          size: PAGINATION_STEP_SIZE,
        },
        () => [
          h(ChevronLeft, { class: PAGINATION_CHEVRON_CLASS }),
          h("span", null, props.label),
        ],
      );
    };
  },
});

/**
 * The link to the page after: `label` ("Next") and a chevron, named by
 * `aria-label` ("Go to next page") in the product's words.
 */
export const KozmosPaginationNext = defineComponent({
  name: "KozmosPaginationNext",
  inheritAttrs: false,
  props: {
    ...STEP_PROPS,
    ariaLabel: { type: String, default: "Go to next page" },
    label: { type: String, default: "Next" },
  },
  slots: Object as SlotsType<{
    default?: () => VNode[];
  }>,
  setup(props, { attrs }) {
    return () => {
      const { class: className, ...rest } = attrs;
      return h(
        KozmosPaginationLink,
        {
          "aria-label": props.ariaLabel,
          class: cn(PAGINATION_NEXT_CLASS, normalizeClass(className)),
          ...(props.isActive === undefined ? {} : { isActive: props.isActive }),
          ...rest,
          // After the app's attributes: a step has the one size (GAP-488).
          size: PAGINATION_STEP_SIZE,
        },
        () => [
          h("span", null, props.label),
          h(ChevronRight, { class: PAGINATION_CHEVRON_CLASS }),
        ],
      );
    };
  },
});

/**
 * The pages left out, a mark hidden from assistive technology with "More
 * pages" in words for it, as React's draws them.
 */
export const KozmosPaginationEllipsis = defineComponent({
  name: "KozmosPaginationEllipsis",
  inheritAttrs: false,
  slots: Object as SlotsType<{
    default?: () => VNode[];
  }>,
  setup(_props, { attrs }) {
    return () => {
      const { class: className, ...rest } = attrs;
      return h(
        "span",
        {
          class: cn(PAGINATION_ELLIPSIS_CLASS, normalizeClass(className)),
          ...rest,
        },
        [
          // The mark is hidden and the words are not (GAP-305).
          h(MoreHorizontal, {
            "aria-hidden": "true",
            class: PAGINATION_ELLIPSIS_ICON_CLASS,
          }),
          h("span", { class: "sr-only" }, PAGINATION_ELLIPSIS_TEXT),
        ],
      );
    };
  },
});
