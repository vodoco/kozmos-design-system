import {
  Comment,
  defineComponent,
  Fragment,
  h,
  isVNode,
  normalizeClass,
  onBeforeUnmount,
  onMounted,
  ref,
  Text,
  watch,
  type PropType,
  type SlotsType,
  type StyleValue,
  type VNode,
} from "vue";
import {
  MAP_ATTRIBUTION_BRAND_ATTRIBUTE,
  MAP_ATTRIBUTION_BRAND_MEASURED_ONLY,
  MAP_ATTRIBUTION_ITEM_CLASS,
  MAP_ATTRIBUTION_LINK_CLASS,
  MAP_ATTRIBUTION_LIST_CLASS,
  MAP_ATTRIBUTION_LOGO,
  MAP_ATTRIBUTION_MEASURED_ONLY,
  MAP_ATTRIBUTION_SCROLL_CLASS,
  MAP_ATTRIBUTION_TEXT_CLASS,
  mapAttributionBrandClass,
  mapAttributionClass,
  mapAttributionOverflows,
  mapAttributionShowsCredits,
  pointrLogo,
  safeHref,
} from "#kozmos-recipes";
import { KozmosDensityScope } from "../DensityScope/DensityScope";
import { KozmosLink } from "../Link/Link";
import {
  injectMapShellAttributionCompact,
  injectMapShellPresentation,
} from "../shared/mapShell";
import type {
  KozmosMapAttributionAppearance,
  KozmosMapAttributionCredit,
} from "./types";

/** Whether a slot drew anything: React's `brand={null}` or `false` draws none. */
const drawsSomething = (nodes: VNode[] | undefined): boolean =>
  (nodes ?? []).some((node) =>
    !isVNode(node)
      ? node != null && (node as unknown) !== false
      : node.type === Comment
        ? false
        : node.type === Fragment
          ? drawsSomething(node.children as VNode[])
          : node.type === Text
            ? String(node.children) !== ""
            : true,
  );

/**
 * Vue's counterpart of React's MapAttribution: provider-neutral map credits
 * with independently optional branding, a labelled `<section>`. It draws
 * the elements React's draws from the same recipe
 * (`recipes/map-attribution.ts`), under a touch KozmosDensityScope
 * (decision 89): the brand (the bundled Pointr logo, or the `brand` slot)
 * above one line of credits, each linked only to a destination `safeHref`
 * allows, else plain text. No SDK detection, provider wording, dates or
 * persistence are owned here.
 *
 * On a phone, the map shell's bottom-sheet layout (`shared/mapShell.ts`'
 * presentation key, `bottom`), an attribution that draws its brand is the
 * Pointr logo alone unless `showCredits` turns the credits on; with no brand
 * drawn, or anywhere else, they show unless it turns them off (decision 246).
 *
 * In a map shell with no room for the whole attribution
 * (`shared/mapShell.ts`' attribution-compact key, GAP-135), the brand gives
 * way first: it stays laid out where it would be, unseen, out of flow and
 * out of reach, so the shell can tell when it fits again; with no credits
 * the whole region does, and on a phone too, where the logo never gives
 * way to the credits (decision 246). The credit line is a named tab stop
 * only while it overflows, so a keyboard can scroll it. With neither brand
 * nor credits it draws nothing. Attributes, `class` and `style` land on the
 * section.
 *
 * React's `brand` node is the `brand` slot; a slot that draws nothing is
 * React's `brand={null}`. React's `children` is never drawn, so the default
 * slot is declared and not drawn, as React's is.
 */
export const KozmosMapAttribution = defineComponent({
  name: "KozmosMapAttribution",
  inheritAttrs: false,
  props: {
    credits: {
      type: Array as PropType<readonly KozmosMapAttributionCredit[]>,
      required: true,
    },
    /** Controls branding only, never the supplied credits. */
    showBrand: { type: Boolean, default: true },
    /**
     * Whether the credits show (decision 246). Unset, they show everywhere
     * but on a phone, AdaptiveMapShell's bottom-sheet layout, where an
     * attribution that draws its brand is the Pointr logo alone. A product
     * whose map data's licence asks for a visible credit (OpenStreetMap's,
     * for one) turns them on there. With no brand drawn they show unless
     * turned off.
     */
    showCredits: { type: Boolean, default: undefined },
    /** Map uses transparent, haloed credits; surface uses an opaque themed background. */
    appearance: {
      type: String as PropType<KozmosMapAttributionAppearance>,
      default: "map",
    },
    /** Localized accessible name of the attribution region. */
    label: { type: String, default: "Map attribution" },
  },
  slots: Object as SlotsType<{
    /** Replaces the bundled Pointr logo. Custom content owns accessibility and sizing. */
    brand?: () => VNode[];
    default?: () => VNode[];
  }>,
  setup(props, { attrs, slots }) {
    const compact = injectMapShellAttributionCompact();
    const presentation = injectMapShellPresentation();
    // Whether the credit line is drawn: set by each render, which reads the
    // brand slot to know whether a brand draws (with none, the credits show
    // unless turned off), as React's reads its `brand` node.
    const creditsDrawn = ref(false);

    // The credits are one line that scrolls sideways when it is longer than
    // the space; only then is it a tab stop, as React's measures it.
    const scroller = ref<HTMLElement | null>(null);
    const overflows = ref(false);
    let sizes: ResizeObserver | undefined;
    const watchLine = () => {
      sizes?.disconnect();
      sizes = undefined;
      const node = scroller.value;
      if (!node) return;
      const measure = () => {
        overflows.value = mapAttributionOverflows(node);
      };
      measure();
      if (typeof ResizeObserver === "undefined") return;
      sizes = new ResizeObserver(measure);
      sizes.observe(node);
      if (node.firstElementChild) sizes.observe(node.firstElementChild);
    };
    onMounted(() => {
      watchLine();
      watch(creditsDrawn, watchLine, { flush: "post" });
    });
    onBeforeUnmount(() => sizes?.disconnect());

    const brandNodes = () =>
      slots.brand
        ? slots.brand()
        : [
            h("img", {
              src: pointrLogo,
              alt: MAP_ATTRIBUTION_LOGO.alt,
              width: MAP_ATTRIBUTION_LOGO.width,
              height: MAP_ATTRIBUTION_LOGO.height,
              class: MAP_ATTRIBUTION_LOGO.className,
            }),
          ];

    // Whether the compact style has been given: see `emptied` below.
    let shrunk = false;
    return () => {
      const brand = props.showBrand ? brandNodes() : [];
      const hasBrand = props.showBrand && drawsSomething(brand);
      const credited =
        mapAttributionShowsCredits(
          props.showCredits,
          presentation.value,
          hasBrand,
        ) && props.credits.length > 0;
      creditsDrawn.value = credited;
      if (!hasBrand && !credited) return null;
      const given = compact.value;
      // The brand's box, which the shell measures (GAP-135); with no credits
      // it is the whole attribution, and on a phone too: the logo and the
      // credits under it are whole or absent (decision 246).
      const whole = !credited || (hasBrand && presentation.value === "bottom");
      const brandBox = {
        [MAP_ATTRIBUTION_BRAND_ATTRIBUTE]: "",
        ...(given && { "aria-hidden": "true", inert: "" }),
      };
      const { class: className, style, ...rest } = attrs;
      // Vue writes `style=""` for an undefined style where React writes
      // none, so none is given until the compact style has been: once it is
      // taken away, React's DOM keeps an emptied `style`, as an empty one does.
      if (given) shrunk = true;
      const emptied = shrunk ? {} : undefined;
      const sectionStyle = (
        whole && given
          ? [style, MAP_ATTRIBUTION_MEASURED_ONLY]
          : (style ?? emptied)
      ) as StyleValue;
      return h(
        KozmosDensityScope,
        { density: "touch", asChild: true },
        {
          default: () => [
            h(
              "section",
              {
                "aria-label": props.label,
                "data-appearance": props.appearance,
                class: mapAttributionClass(
                  props.appearance,
                  normalizeClass(className),
                ),
                ...rest,
                ...(whole && brandBox),
                ...(sectionStyle != null && { style: sectionStyle }),
              },
              [
                hasBrand
                  ? h(
                      "div",
                      {
                        class: mapAttributionBrandClass(credited),
                        ...(!whole && brandBox),
                        ...((!whole && given) || emptied
                          ? {
                              style:
                                !whole && given
                                  ? MAP_ATTRIBUTION_BRAND_MEASURED_ONLY
                                  : emptied,
                            }
                          : null),
                      },
                      brand,
                    )
                  : null,
                credited
                  ? h(
                      "div",
                      {
                        ref: scroller,
                        class: MAP_ATTRIBUTION_SCROLL_CLASS,
                        ...(overflows.value
                          ? {
                              tabindex: 0,
                              role: "group",
                              "aria-label": props.label,
                            }
                          : { tabindex: -1 }),
                      },
                      [
                        h(
                          "ul",
                          { class: MAP_ATTRIBUTION_LIST_CLASS },
                          props.credits.map((credit) => {
                            const href = safeHref(credit.href);
                            return h(
                              "li",
                              {
                                key: credit.id,
                                class: MAP_ATTRIBUTION_ITEM_CLASS,
                              },
                              [
                                href
                                  ? h(
                                      KozmosLink,
                                      {
                                        href,
                                        class: MAP_ATTRIBUTION_LINK_CLASS,
                                      },
                                      {
                                        default: () => [h("bdi", credit.label)],
                                      },
                                    )
                                  : h(
                                      "span",
                                      { class: MAP_ATTRIBUTION_TEXT_CLASS },
                                      [h("bdi", credit.label)],
                                    ),
                              ],
                            );
                          }),
                        ),
                      ],
                    )
                  : null,
              ],
            ),
          ],
        },
      );
    };
  },
});
