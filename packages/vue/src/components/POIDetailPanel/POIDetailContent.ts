import {
  defineComponent,
  h,
  ref,
  useId,
  type PropType,
  type SlotsType,
  type VNode,
} from "vue";
import type {
  POIDetailsPresentation,
  POIDetailSummary,
  POIServicePresentation,
} from "@kozmos-ds/product-contracts";
import {
  Accessibility,
  ChevronDown,
  ClockPlus,
  Feather,
  Star01 as Star,
  type KozmosIconComponent,
} from "@kozmos-ds/icons/vue";
import {
  givenIcon,
  POI_DETAIL_ASSET_CLASS,
  POI_DETAIL_ASSET_MASK_CLASS,
  POI_DETAIL_CHIP_CLASS,
  POI_DETAIL_CHIPS_CLASS,
  POI_DETAIL_DESCRIPTION_CLASS,
  POI_DETAIL_DESCRIPTION_MORE_CLASS,
  POI_DETAIL_HOURS_CHEVRON_CLASS,
  POI_DETAIL_HOURS_CLASS,
  POI_DETAIL_HOURS_NOTE_CLASS,
  POI_DETAIL_HOURS_ROWS_CLASS,
  POI_DETAIL_PRICE_CLASS,
  POI_DETAIL_PRICE_VALUE_CLASS,
  POI_DETAIL_SECTION_HEADING_CLASS,
  POI_DETAIL_SECTIONS_CLASS,
  POI_DETAIL_SUMMARY_CLASS,
  POI_DETAIL_SUMMARY_ICON_SIZE,
  POI_DETAIL_SUMMARY_ITEM_CLASS,
  POI_DETAIL_SUMMARY_LIMIT,
  POI_DETAIL_SUMMARY_TEXT_CLASS,
  POI_DETAIL_SUMMARY_VALUE_CLASS,
  POI_DETAIL_TAG_ICON_CLASS,
  POI_DETAIL_TAG_ICON_SIZE,
  poiDetailAssetIsSafe,
  poiDetailAssetMask,
  poiDetailHasMore,
  poiDetailHasSections,
  poiDetailPriceSigns,
  poiDetailSectionTag,
} from "#kozmos-recipes";
import { KozmosButton } from "../Button/Button";
import { KozmosMetaStrip, KozmosMetaStripItem } from "../MetaStrip/MetaStrip";
import type { KozmosPOIDetailIcons } from "./types";

/**
 * What POIDetailPanel draws of a place's details, as React's
 * `POIDetailContent.tsx` draws it. Internal: the package exports none of it.
 */

const SUMMARY_ICONS: Record<
  POIDetailSummary["kind"],
  KozmosIconComponent | null
> = {
  rating: Star,
  accessibility: Accessibility,
  dietary: Feather,
  crowd: ClockPlus,
  price: null,
  property: null,
};

/**
 * An item's own picture: decorative, never in place of the readable label,
 * and never inlined SVG. One that is unsafe, or fails to load, draws its
 * default slot instead, the icon the item's `iconName` or kind draws
 * (GAP-178). A new picture is tried afresh.
 */
export const KozmosPOIDetailAssetIcon = defineComponent({
  name: "KozmosPOIDetailAssetIcon",
  props: {
    src: { type: String, required: true },
    size: { type: Number, default: POI_DETAIL_TAG_ICON_SIZE },
    /** Drawn in the text's colour, through the picture as a mask. */
    monochrome: { type: Boolean, default: false },
  },
  slots: Object as SlotsType<{
    /** React's `fallback`. */
    default?: () => VNode[];
  }>,
  setup(props, { slots }) {
    const failed = ref<string>();
    return () => {
      const { src, size, monochrome } = props;
      if (!poiDetailAssetIsSafe(src) || failed.value === src)
        return slots.default?.();
      const image = h("img", {
        class: POI_DETAIL_ASSET_CLASS,
        alt: "",
        "aria-hidden": "true",
        width: size,
        height: size,
        referrerpolicy: "no-referrer",
        crossorigin: monochrome ? "anonymous" : undefined,
        src,
        onError: () => {
          failed.value = src;
        },
      });
      if (!monochrome) return image;
      const mask = poiDetailAssetMask(src);
      return h(
        "span",
        {
          class: POI_DETAIL_ASSET_MASK_CLASS,
          "aria-hidden": "true",
          style: {
            width: `${size}px`,
            height: `${size}px`,
            maskImage: mask,
            // Hyphenated: Vue's server writes `WebkitMaskImage` without its
            // leading dash.
            "-webkit-mask-image": mask,
          },
        },
        [image],
      );
    };
  },
});

/**
 * A service, a group's item or a tag: its icon, then its words. The icon is
 * the one the product gave for the name (decision 290), which an unsafe or
 * failed `iconUrl` falls back to; a name it gave none for draws none, so the
 * label stands alone.
 */
export function poiDetailAttribute(
  item: POIServicePresentation,
  icons: KozmosPOIDetailIcons | undefined,
) {
  const TagIcon = givenIcon(icons, item.iconName);
  const glyph = () =>
    TagIcon
      ? [
          h(TagIcon, {
            "aria-hidden": "true",
            class: POI_DETAIL_TAG_ICON_CLASS,
            width: POI_DETAIL_TAG_ICON_SIZE,
            height: POI_DETAIL_TAG_ICON_SIZE,
          }),
        ]
      : [];
  return [
    ...(item.iconUrl
      ? [
          h(
            KozmosPOIDetailAssetIcon,
            { src: item.iconUrl, monochrome: item.iconMonochrome },
            glyph,
          ),
        ]
      : glyph()),
    h("span", null, item.label),
  ];
}

/** A set of attributes, a list named by `label` when it has no heading. */
export const poiDetailChips = (
  items: readonly POIServicePresentation[],
  icons: KozmosPOIDetailIcons | undefined,
  label?: string,
) =>
  h(
    "ul",
    { class: POI_DETAIL_CHIPS_CLASS, "aria-label": label },
    items.map((item) =>
      h(
        "li",
        { class: POI_DETAIL_CHIP_CLASS, key: item.id },
        poiDetailAttribute(item, icons),
      ),
    ),
  );

/** The place's first facts, at most three, in a strip that takes no focus. */
export function poiDetailSummaryStrip(
  details: POIDetailsPresentation | undefined,
) {
  if (!details?.summary?.length) return null;
  return h(
    KozmosMetaStrip,
    { class: POI_DETAIL_SUMMARY_CLASS, tabindex: undefined },
    () =>
      details.summary!.slice(0, POI_DETAIL_SUMMARY_LIMIT).map((item) => {
        const KindIcon = SUMMARY_ICONS[item.kind];
        const glyph = () =>
          KindIcon ? [h(KindIcon, { size: POI_DETAIL_SUMMARY_ICON_SIZE })] : [];
        return h(
          KozmosMetaStripItem,
          {
            class: POI_DETAIL_SUMMARY_ITEM_CLASS,
            key: item.id,
            label: item.label,
            "data-tone": item.tone,
          },
          {
            ...(item.iconUrl || KindIcon
              ? {
                  icon: () =>
                    item.iconUrl
                      ? [
                          h(
                            KozmosPOIDetailAssetIcon,
                            {
                              src: item.iconUrl,
                              size: POI_DETAIL_SUMMARY_ICON_SIZE,
                              monochrome: item.iconMonochrome,
                            },
                            glyph,
                          ),
                        ]
                      : glyph(),
                }
              : {}),
            default: () => [
              h("span", { class: POI_DETAIL_SUMMARY_TEXT_CLASS }, [
                h(
                  "span",
                  { class: POI_DETAIL_SUMMARY_VALUE_CLASS },
                  item.priceLevel
                    ? [
                        h(
                          "span",
                          {
                            class: POI_DETAIL_PRICE_CLASS,
                            "aria-hidden": "true",
                          },
                          [
                            poiDetailPriceSigns(item.priceLevel)[0],
                            h(
                              "span",
                              null,
                              poiDetailPriceSigns(item.priceLevel)[1],
                            ),
                          ],
                        ),
                        h(
                          "span",
                          { class: POI_DETAIL_PRICE_VALUE_CLASS },
                          item.value,
                        ),
                      ]
                    : item.value,
                ),
                item.detail ? h("small", null, item.detail) : null,
              ]),
            ],
          },
        );
      }),
  );
}

/**
 * The place's groups, hours, description and tags. Keyed by the place, so
 * another place's description starts as its preview.
 */
export const KozmosPOIDetailContent = defineComponent({
  name: "KozmosPOIDetailContent",
  props: {
    details: {
      type: Object as PropType<POIDetailsPresentation>,
      required: true,
    },
    icons: {
      type: Object as PropType<KozmosPOIDetailIcons>,
      default: undefined,
    },
    titleLevel: { type: Number as PropType<2 | 3>, required: true },
    readMoreLabel: { type: String, required: true },
    readLessLabel: { type: String, required: true },
    tagsLabel: { type: String, required: true },
  },
  setup(props) {
    const expanded = ref(false);
    const descriptionId = useId();
    return () => {
      const { details, icons } = props;
      if (!poiDetailHasSections(details)) return null;
      const { description, openingHours, tags } = details;
      const heading = (words: string) =>
        h(
          poiDetailSectionTag(props.titleLevel),
          { class: POI_DETAIL_SECTION_HEADING_CLASS },
          words,
        );
      const hasMore = poiDetailHasMore(description);
      return h("div", { class: POI_DETAIL_SECTIONS_CLASS }, [
        details.groups
          ?.filter((group) => group.items.length > 0)
          .map((group) =>
            h("section", { "aria-label": group.heading, key: group.id }, [
              heading(group.heading),
              poiDetailChips(group.items, icons),
            ]),
          ),
        openingHours
          ? h("section", { "aria-label": openingHours.label }, [
              heading(openingHours.label),
              openingHours.rows.length > 0
                ? h("details", { class: POI_DETAIL_HOURS_CLASS }, [
                    h("summary", null, [
                      h("span", null, openingHours.summary),
                      h(ChevronDown, {
                        "aria-hidden": "true",
                        class: POI_DETAIL_HOURS_CHEVRON_CLASS,
                      }),
                    ]),
                    h(
                      "dl",
                      { class: POI_DETAIL_HOURS_ROWS_CLASS },
                      openingHours.rows.map((row) =>
                        h("div", { key: row.id }, [
                          h("dt", null, row.day),
                          h("dd", null, row.hours),
                        ]),
                      ),
                    ),
                    openingHours.note ? h("p", null, openingHours.note) : null,
                  ])
                : // Text nodes as React's lays them out.
                  h("p", { class: POI_DETAIL_HOURS_NOTE_CLASS }, [
                    openingHours.summary,
                    ...(openingHours.note ? [" — ", openingHours.note] : []),
                  ]),
            ])
          : null,
        description?.preview
          ? h("div", null, [
              h(
                "p",
                { class: POI_DETAIL_DESCRIPTION_CLASS, id: descriptionId },
                expanded.value && hasMore
                  ? description.full
                  : description.preview,
              ),
              hasMore
                ? h(
                    KozmosButton,
                    {
                      variant: "link",
                      class: POI_DETAIL_DESCRIPTION_MORE_CLASS,
                      "aria-controls": descriptionId,
                      "aria-expanded": expanded.value,
                      onClick: () => {
                        expanded.value = !expanded.value;
                      },
                      type: "button",
                    },
                    () =>
                      expanded.value
                        ? props.readLessLabel
                        : props.readMoreLabel,
                  )
                : null,
            ])
          : null,
        tags?.length ? poiDetailChips(tags, icons, props.tagsLabel) : null,
      ]);
    };
  },
});
