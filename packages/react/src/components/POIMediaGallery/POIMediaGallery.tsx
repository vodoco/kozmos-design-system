import React from "react";
import type { POIMediaPresentation } from "@kozmos-ds/product-contracts";
import { ChevronLeft, ChevronRight } from "@kozmos-ds/icons";
import { cn } from "../../utils";
import { IconButton } from "../IconButton";
import { DensityScope } from "../../theme/DensityScope";
import {
  alignPOIMediaImage as alignImage,
  nearestPOIMediaImage,
  POI_MEDIA_GALLERY_ARROW_CLASS,
  POI_MEDIA_GALLERY_CLASS,
  POI_MEDIA_GALLERY_CONTROLS_CLASS,
  POI_MEDIA_GALLERY_IMAGE_CLASS,
  POI_MEDIA_GALLERY_ITEM_CLASS,
  POI_MEDIA_GALLERY_LIST_CLASS,
  POI_MEDIA_GALLERY_POSITION_CLASS,
  POI_MEDIA_GALLERY_TOOLBAR_CLASS,
  POI_MEDIA_GALLERY_UNAVAILABLE_CLASS,
  poiMediaBoundedIndex as boundedIndex,
  poiMediaKeyIndex,
  poiMediaUnavailableName,
  watchPOIMediaStrip,
} from "../../recipes/poi-media-gallery";

export interface POIMediaGalleryProps extends Omit<
  React.HTMLAttributes<HTMLElement>,
  "onChange"
> {
  media: readonly POIMediaPresentation[];
  label: string;
  activeIndex?: number;
  defaultActiveIndex?: number;
  onActiveIndexChange?: (index: number) => void;
  previousLabel?: string;
  nextLabel?: string;
  controlsLabel?: string;
  unavailableLabel?: string;
  positionLabel: (current: number, total: number) => string;
}

const useLayoutEffect =
  typeof window === "undefined" ? React.useEffect : React.useLayoutEffect;
// The index's bounds, the strip's alignment, the photo a scroll lands on and
// what a key asks for are recipes/poi-media-gallery.ts, shared with
// @kozmos-ds/vue's POIMediaGallery.

function MediaImage({
  item,
  eager,
  unavailableLabel,
}: {
  item: POIMediaPresentation;
  eager: boolean;
  unavailableLabel: string;
}) {
  const [failed, setFailed] = React.useState(false);
  return failed ? (
    <div
      className={POI_MEDIA_GALLERY_UNAVAILABLE_CLASS}
      role="img"
      aria-label={poiMediaUnavailableName(item.alt, unavailableLabel)}
    >
      {unavailableLabel}
    </div>
  ) : (
    <img
      alt={item.alt}
      className={POI_MEDIA_GALLERY_IMAGE_CLASS}
      loading={eager ? "eager" : "lazy"}
      src={item.src}
      onError={() => setFailed(true)}
    />
  );
}

const POIMediaGallery = React.forwardRef<HTMLElement, POIMediaGalleryProps>(
  (
    {
      className,
      media,
      label,
      activeIndex,
      defaultActiveIndex = 0,
      onActiveIndexChange,
      previousLabel = "Previous image",
      nextLabel = "Next image",
      controlsLabel = `${label} controls`,
      unavailableLabel = "Image unavailable",
      positionLabel,
      ...props
    },
    ref,
  ) => {
    const [internalIndex, setInternalIndex] =
      React.useState(defaultActiveIndex);
    const [observation, setObservation] = React.useState({ index: 0 });
    const listRef = React.useRef<HTMLUListElement>(null);
    const controlled = activeIndex !== undefined;
    const currentIndex = boundedIndex(
      controlled ? activeIndex : internalIndex,
      media.length,
    );
    const latestIndex = React.useRef(currentIndex);
    const scrollSource = React.useRef<"native" | "command" | null>(null);
    const mediaKey = JSON.stringify(media.map((item) => item.id));
    const previousMedia = React.useRef("");
    const hasMedia = media.length > 0;
    const galleryId = React.useId();

    useLayoutEffect(() => {
      latestIndex.current = currentIndex;
      if (!controlled && internalIndex !== currentIndex)
        setInternalIndex(currentIndex);
      // Natural scrolling updates both indices together; do not fight the gesture.
      // Buttons, an external controlled value, or a rejected controlled request
      // leave them different and require alignment.
      if (
        scrollSource.current !== "native" ||
        currentIndex !== observation.index ||
        previousMedia.current !== mediaKey
      ) {
        alignImage(listRef.current, currentIndex);
      }
      scrollSource.current = null;
      previousMedia.current = mediaKey;
    }, [currentIndex, observation, mediaKey, controlled, internalIndex]);

    useLayoutEffect(() => {
      const list = listRef.current;
      if (!list || typeof ResizeObserver === "undefined") return;
      return watchPOIMediaStrip(list, () => latestIndex.current);
    }, [hasMedia]);

    const selectIndex = (
      index: number,
      source: "native" | "command" = "command",
    ) => {
      const next = boundedIndex(index, media.length);
      if (next === currentIndex) {
        if (source === "command") alignImage(listRef.current, currentIndex);
        return;
      }
      scrollSource.current = source;
      if (!controlled) setInternalIndex(next);
      onActiveIndexChange?.(next);
    };

    const onScroll = () => {
      const list = listRef.current;
      if (!list) return;
      const nearest = nearestPOIMediaImage(list);
      // An acknowledgement of our own alignment must not schedule another
      // alignment: its delayed render could undo the user's next native scroll.
      // A fresh observation also lets a controlled parent reject the same
      // requested index more than once without losing reconciliation.
      if (nearest !== currentIndex) {
        setObservation({ index: nearest });
        selectIndex(nearest, "native");
      }
    };

    if (!hasMedia) return null;
    return (
      // The SDK's touch geometry under any density (decision 89).
      <DensityScope density="touch" asChild>
        <section
          ref={ref}
          aria-label={label}
          className={cn(POI_MEDIA_GALLERY_CLASS, className)}
          {...props}
        >
          <div className={POI_MEDIA_GALLERY_TOOLBAR_CLASS}>
            <p
              aria-live="polite"
              aria-atomic="true"
              className={POI_MEDIA_GALLERY_POSITION_CLASS}
            >
              {positionLabel(currentIndex + 1, media.length)}
            </p>
            {media.length > 1 && (
              <div
                aria-label={controlsLabel}
                className={POI_MEDIA_GALLERY_CONTROLS_CLASS}
                role="group"
              >
                <IconButton
                  aria-controls={galleryId}
                  aria-label={previousLabel}
                  variant="outline"
                  emotion="neutral"
                  disabled={currentIndex === 0}
                  onClick={() => selectIndex(currentIndex - 1)}
                  type="button"
                >
                  <ChevronLeft
                    aria-hidden="true"
                    className={POI_MEDIA_GALLERY_ARROW_CLASS}
                    size={20}
                  />
                </IconButton>
                <IconButton
                  aria-controls={galleryId}
                  aria-label={nextLabel}
                  variant="outline"
                  emotion="neutral"
                  disabled={currentIndex === media.length - 1}
                  onClick={() => selectIndex(currentIndex + 1)}
                  type="button"
                >
                  <ChevronRight
                    aria-hidden="true"
                    className={POI_MEDIA_GALLERY_ARROW_CLASS}
                    size={20}
                  />
                </IconButton>
              </div>
            )}
          </div>
          <ul
            tabIndex={0}
            aria-label={label}
            ref={listRef}
            id={galleryId}
            className={POI_MEDIA_GALLERY_LIST_CLASS}
            onScroll={onScroll}
            onKeyDown={(event) => {
              const next = poiMediaKeyIndex(event, currentIndex, media.length);
              if (next !== null) {
                event.preventDefault();
                selectIndex(next);
              }
            }}
          >
            {media.map((item, index) => (
              <li
                className={POI_MEDIA_GALLERY_ITEM_CLASS}
                data-active={index === currentIndex || undefined}
                aria-current={index === currentIndex ? "true" : undefined}
                key={item.id}
              >
                <MediaImage
                  key={item.src}
                  item={item}
                  eager={index === currentIndex}
                  unavailableLabel={unavailableLabel}
                />
              </li>
            ))}
          </ul>
        </section>
      </DensityScope>
    );
  },
);
POIMediaGallery.displayName = "POIMediaGallery";
export { POIMediaGallery };
