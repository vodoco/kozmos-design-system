import React from "react";
import type {
  POIDetailsPresentation,
  POIServicePresentation,
} from "@kozmos-ds/product-contracts";
import {
  Accessibility,
  ChevronDown,
  ClockPlus,
  Feather,
  Star01 as Star,
  type KozmosIconComponent,
} from "@kozmos-ds/icons";
import { givenIcon } from "../../recipes/given-icon";
import {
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
} from "../../recipes/poi-detail-panel";
import { Button } from "../Button";
import { MetaStrip, MetaStripItem } from "../MetaStrip";

/** The panel's `icons`: the components the product gave, by `iconName`. */
type PanelIcons = Readonly<Partial<Record<string, KozmosIconComponent>>>;

const summaryIcons = {
  rating: Star,
  accessibility: Accessibility,
  dietary: Feather,
  crowd: ClockPlus,
  price: null,
  property: null,
};

/**
 * Images are decorative and never replace the readable label. Do not inline
 * remote SVG. An asset that is unsafe, or fails to load, draws `fallback`
 * instead: the glyph the item's `iconName` or kind draws, as on iOS and
 * Android (GAP-178, the owner's rule of 21 Oct). It drew nothing until then.
 */
export function POIDetailAssetIcon({
  src,
  size = POI_DETAIL_TAG_ICON_SIZE,
  monochrome = false,
  fallback = null,
}: {
  src: string;
  size?: number;
  monochrome?: boolean;
  fallback?: React.ReactNode;
}) {
  const [failed, setFailed] = React.useState<string>();
  if (!poiDetailAssetIsSafe(src) || failed === src) return <>{fallback}</>;
  const image = (
    <img
      className={POI_DETAIL_ASSET_CLASS}
      src={src}
      alt=""
      aria-hidden="true"
      width={size}
      height={size}
      referrerPolicy="no-referrer"
      crossOrigin={monochrome ? "anonymous" : undefined}
      onError={() => setFailed(src)}
    />
  );
  if (!monochrome) return image;
  const mask = poiDetailAssetMask(src);
  return (
    <span
      className={POI_DETAIL_ASSET_MASK_CLASS}
      aria-hidden="true"
      style={{
        width: size,
        height: size,
        maskImage: mask,
        WebkitMaskImage: mask,
      }}
    >
      {image}
    </span>
  );
}

export function POIDetailAttribute({
  item,
  icons,
}: {
  item: POIServicePresentation;
  icons: PanelIcons | undefined;
}) {
  // The icon the product gave for the name (decision 290), which an unsafe
  // or failed `iconUrl` falls back to (GAP-178), and which a tag with no
  // `iconUrl` draws. A name it gave none for draws none: the label stands
  // alone, never beside a stand-in.
  const TagIcon = givenIcon(icons, item.iconName);
  const glyph = TagIcon ? (
    <TagIcon
      aria-hidden="true"
      className={POI_DETAIL_TAG_ICON_CLASS}
      width={POI_DETAIL_TAG_ICON_SIZE}
      height={POI_DETAIL_TAG_ICON_SIZE}
    />
  ) : null;
  return (
    <>
      {item.iconUrl ? (
        <POIDetailAssetIcon
          src={item.iconUrl}
          monochrome={item.iconMonochrome}
          fallback={glyph}
        />
      ) : (
        glyph
      )}
      <span>{item.label}</span>
    </>
  );
}

export function POIDetailSummaryStrip({
  details,
}: {
  details: POIDetailsPresentation;
}) {
  if (!details.summary?.length) return null;
  return (
    <MetaStrip className={POI_DETAIL_SUMMARY_CLASS} tabIndex={undefined}>
      {details.summary.slice(0, POI_DETAIL_SUMMARY_LIMIT).map((item) => {
        const KindIcon = summaryIcons[item.kind];
        const kindIcon = KindIcon ? (
          <KindIcon size={POI_DETAIL_SUMMARY_ICON_SIZE} />
        ) : undefined;
        return (
          <MetaStripItem
            className={POI_DETAIL_SUMMARY_ITEM_CLASS}
            key={item.id}
            label={item.label}
            data-tone={item.tone}
            icon={
              item.iconUrl ? (
                <POIDetailAssetIcon
                  src={item.iconUrl}
                  size={POI_DETAIL_SUMMARY_ICON_SIZE}
                  monochrome={item.iconMonochrome}
                  fallback={kindIcon}
                />
              ) : (
                kindIcon
              )
            }
          >
            <span className={POI_DETAIL_SUMMARY_TEXT_CLASS}>
              <span className={POI_DETAIL_SUMMARY_VALUE_CLASS}>
                {item.priceLevel ? (
                  <>
                    <span className={POI_DETAIL_PRICE_CLASS} aria-hidden="true">
                      {poiDetailPriceSigns(item.priceLevel)[0]}
                      <span>{poiDetailPriceSigns(item.priceLevel)[1]}</span>
                    </span>
                    <span className={POI_DETAIL_PRICE_VALUE_CLASS}>
                      {item.value}
                    </span>
                  </>
                ) : (
                  item.value
                )}
              </span>
              {item.detail && <small>{item.detail}</small>}
            </span>
          </MetaStripItem>
        );
      })}
    </MetaStrip>
  );
}

export function POIDetailContent({
  details,
  icons,
  titleLevel,
  readMoreLabel,
  readLessLabel,
  tagsLabel,
}: {
  details: POIDetailsPresentation;
  icons: PanelIcons | undefined;
  titleLevel: 2 | 3;
  readMoreLabel: string;
  readLessLabel: string;
  tagsLabel: string;
}) {
  const [expanded, setExpanded] = React.useState(false);
  const descriptionId = React.useId();
  const Heading = poiDetailSectionTag(titleLevel);
  const description = details.description;
  const hasMore = poiDetailHasMore(description);
  if (!poiDetailHasSections(details)) return null;
  return (
    <div className={POI_DETAIL_SECTIONS_CLASS}>
      {details.groups
        ?.filter((group) => group.items.length > 0)
        .map((group) => (
          <section aria-label={group.heading} key={group.id}>
            <Heading className={POI_DETAIL_SECTION_HEADING_CLASS}>
              {group.heading}
            </Heading>
            <ul className={POI_DETAIL_CHIPS_CLASS}>
              {group.items.map((item) => (
                <li className={POI_DETAIL_CHIP_CLASS} key={item.id}>
                  <POIDetailAttribute item={item} icons={icons} />
                </li>
              ))}
            </ul>
          </section>
        ))}
      {details.openingHours && (
        <section aria-label={details.openingHours.label}>
          <Heading className={POI_DETAIL_SECTION_HEADING_CLASS}>
            {details.openingHours.label}
          </Heading>
          {details.openingHours.rows.length > 0 ? (
            <details className={POI_DETAIL_HOURS_CLASS}>
              <summary>
                <span>{details.openingHours.summary}</span>
                <ChevronDown
                  aria-hidden="true"
                  className={POI_DETAIL_HOURS_CHEVRON_CLASS}
                />
              </summary>
              <dl className={POI_DETAIL_HOURS_ROWS_CLASS}>
                {details.openingHours.rows.map((row) => (
                  <div key={row.id}>
                    <dt>{row.day}</dt>
                    <dd>{row.hours}</dd>
                  </div>
                ))}
              </dl>
              {details.openingHours.note && <p>{details.openingHours.note}</p>}
            </details>
          ) : (
            <p className={POI_DETAIL_HOURS_NOTE_CLASS}>
              {details.openingHours.summary}
              {details.openingHours.note && <> — {details.openingHours.note}</>}
            </p>
          )}
        </section>
      )}
      {description?.preview && (
        <div>
          <p className={POI_DETAIL_DESCRIPTION_CLASS} id={descriptionId}>
            {expanded && hasMore ? description.full : description.preview}
          </p>
          {hasMore && (
            <Button
              variant="link"
              className={POI_DETAIL_DESCRIPTION_MORE_CLASS}
              aria-controls={descriptionId}
              aria-expanded={expanded}
              onClick={() => setExpanded(!expanded)}
              type="button"
            >
              {expanded ? readLessLabel : readMoreLabel}
            </Button>
          )}
        </div>
      )}
      {Boolean(details.tags?.length) && (
        <ul className={POI_DETAIL_CHIPS_CLASS} aria-label={tagsLabel}>
          {details.tags!.map((tag) => (
            <li className={POI_DETAIL_CHIP_CLASS} key={tag.id}>
              <POIDetailAttribute item={tag} icons={icons} />
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
