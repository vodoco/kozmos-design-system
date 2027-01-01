import type {
  AdaptiveMapLayout,
  MapCollisionInsets,
  MapLayoutRect,
  MapPanelPresentation,
  MapScreen,
} from "@kozmos-ds/product-contracts";
type LayoutRect = MapLayoutRect;
type LayoutInsets = MapCollisionInsets;
export interface AdaptiveMapLayoutInput {
  width: number;
  height: number;
  /** Whether the screen's main pointer is a finger (`TOUCH_SCREEN`). */
  finger?: boolean;
  /** Whether the map is a kiosk's: its density says so. */
  kiosk?: boolean;
  /** How wide the wider of the two bottom corners is, beside a kiosk's card. */
  cornerWidth?: number;
  hasPanel: boolean;
  direction?: "ltr" | "rtl";
  /** The side a side panel stands at: the start when unset (decision 297). */
  panelPlacement?: "start" | "end";
  panelPresentation?: MapPanelPresentation;
  panelFraction?: number;
  /**
   * Space required by measured map chrome before allocating bottom-panel
   * height: a number, or one for each way a sheet stands.
   */
  minimumMapHeight?: number | ((stand: MapSheetStand) => number);
  /** Exclusions the map and the panel both keep out of, e.g. a keyboard. */
  safeAreaInsets?: Partial<LayoutInsets>;
  /**
   * The device's safe areas — the status bar, a notch, the home indicator —
   * which the map runs under and the chrome keeps: a floating panel sits
   * inside them; a bottom sheet's surface reaches the edge and its content
   * keeps them.
   */
  chromeInsets?: Partial<LayoutInsets>;
  /** Host supplies hinge-free regions, already converted to shell-local units. */
  usableRegions?: readonly LayoutRect[];
}

export const emptyInsets: LayoutInsets = {
  top: 0,
  right: 0,
  bottom: 0,
  left: 0,
};
export const positive = (value: number | undefined) =>
  Number.isFinite(value) ? Math.max(0, value!) : 0;

export function intersectRect(a: LayoutRect, b: LayoutRect): LayoutRect {
  const x = Math.max(a.x, b.x),
    y = Math.max(a.y, b.y);
  return {
    x,
    y,
    width: Math.max(0, Math.min(a.x + a.width, b.x + b.width) - x),
    height: Math.max(0, Math.min(a.y + a.height, b.y + b.height) - y),
  };
}

/** What a browser says of a screen whose main pointer is a finger. */
export const TOUCH_SCREEN = "(hover: none) and (pointer: coarse)";

/**
 * The kind of screen a shell's box is, by the rule `MapScreen` writes down.
 * A box under 480 tall is a phone on its side only while it is narrower than
 * a desktop: a short map across a wide page keeps its credits. A tablet on its
 * side is as wide as a small desktop, and its main pointer is a finger. A
 * kiosk is one of any size: its density says so, and nothing it measures can.
 * Unmeasured it is a phone, as its panel is a sheet.
 */
export const resolveMapScreen = (
  width: number,
  height: number,
  finger = false,
  kiosk = false,
): MapScreen =>
  kiosk
    ? "kiosk"
    : width < 600 || (height < 480 && width < 1024)
      ? "phone"
      : width < (finger ? 1600 : 1024)
        ? "tablet"
        : "desktop";

/**
 * How a sheet stands across the map. On an upright phone it is as wide as the
 * map (`edge`). On a phone on its side it stands at its side of the map, 48 in
 * and 353 wide, and the map keeps the rest (`column`, decision 336); on a
 * tablet it is a phone's own width, in the middle (`centre`, decision 337). A
 * map under 560 wide gives the sheet all of its width. On a kiosk it is a card
 * clear of the map's edges (`card`, `resolveMapCard`).
 */
export type MapSheetStand = "edge" | "column" | "centre" | "card";
const SHEET_COLUMN_INSET = 48;
const SHEET_COLUMN_WIDTH = 353;
/** A phone's width: the sheet's on a tablet, and the turn's over it. */
export const MAP_PHONE_WIDTH = 402;
export const resolveSheetStand = (
  screen: MapScreen,
  height: number,
  mapWidth: number,
): MapSheetStand =>
  screen === "kiosk"
    ? "card"
    : mapWidth < 560 || screen === "desktop"
      ? "edge"
      : screen === "tablet"
        ? "centre"
        : height < 480
          ? "column"
          : "edge";

/** Where such a sheet is across the map, and the turn over it. */
export const resolveSheetAcross = (
  stand: MapSheetStand,
  map: LayoutRect,
  onRight: boolean,
) => {
  const width =
    stand === "edge"
      ? map.width
      : stand === "column"
        ? SHEET_COLUMN_WIDTH
        : MAP_PHONE_WIDTH;
  const beside = map.width - width;
  return {
    width,
    x:
      map.x +
      (stand !== "column"
        ? beside / 2
        : onRight
          ? beside - SHEET_COLUMN_INSET
          : SHEET_COLUMN_INSET),
  };
};

const CARD_WIDTH = 760;
/**
 * Where a kiosk's card is across the map: in its middle. On an upright screen
 * it is a phone's width, above the bottom corners. On a wide one it is low and
 * wide (decision 353): at the map's foot between the corners (`low`), 8 clear
 * of the wider one, or over them as wide as the map lets it be where that
 * leaves it under 560.
 */
export const resolveMapCard = (map: LayoutRect, cornerWidth = 0) => {
  const wide = map.width > map.height;
  const between = Math.min(CARD_WIDTH, map.width - 2 * (16 + cornerWidth + 8));
  const low = wide && between >= 560;
  const width = low
    ? between
    : Math.max(
        0,
        Math.min(wide ? CARD_WIDTH : MAP_PHONE_WIDTH, map.width - 32),
      );
  return { low, width, x: map.x + (map.width - width) / 2 };
};

/**
 * The tallest a kiosk's card is: three fifths of the map, whose rest is where
 * its places and its route are seen, or the 376 that a search, a row of matches
 * and the keyboard under them take.
 */
export const resolveMapCardCap = (mapHeight: number) =>
  Math.max(376, mapHeight * 0.6);

/** React policy for the shared contract; geometry never owns product state. */
export function resolveAdaptiveMapLayout(
  input: AdaptiveMapLayoutInput,
): AdaptiveMapLayout {
  const width = positive(input.width),
    height = positive(input.height);
  const safe = input.safeAreaInsets ?? emptyInsets;
  const x = Math.min(width, positive(safe.left)),
    y = Math.min(height, positive(safe.top));
  const bounds = {
    x,
    y,
    width: Math.max(0, width - x - positive(safe.right)),
    height: Math.max(0, height - y - positive(safe.bottom)),
  };
  const regions = (input.usableRegions ?? [bounds])
    .filter(
      (region) =>
        Object.values(region).every(Number.isFinite) &&
        region.width > 0 &&
        region.height > 0,
    )
    .map((region) => intersectRect(region, bounds))
    .filter((region) => region.width > 0 && region.height > 0)
    .sort(
      (a, b) =>
        b.width * b.height - a.width * a.height || a.y - b.y || a.x - b.x,
    );
  const mapBounds = regions[0] ?? { ...bounds, width: 0, height: 0 };
  const onRight =
    (input.panelPlacement === "end") === (input.direction !== "rtl");
  const other = regions
    .slice(1)
    .find(
      (region) =>
        region.width >= 240 &&
        region.height >= 120 &&
        intersectRect(region, mapBounds).width *
          intersectRect(region, mapBounds).height ===
          0,
    );
  if (
    input.hasPanel &&
    input.panelPresentation !== "bottom" &&
    input.panelPresentation !== "side" &&
    other &&
    mapBounds.width >= 240 &&
    mapBounds.height >= 120
  ) {
    // Keep map above the panel for tabletop; otherwise respect logical placement.
    const vertical =
      Math.min(mapBounds.y + mapBounds.height, other.y + other.height) <=
      Math.max(mapBounds.y, other.y);
    const panelFirst = vertical
      ? mapBounds.y > other.y
      : onRight
        ? mapBounds.x > other.x
        : mapBounds.x < other.x;
    return {
      mapBounds: panelFirst ? other : mapBounds,
      panelBounds: panelFirst ? mapBounds : other,
      presentation: "separated",
    };
  }
  // Beside the map on a desktop (decision 338), with at least 128px of panel
  // height left after the two 16px gutters. Anywhere smaller it is a sheet. A
  // tablet's map with no panel has none over its foot, and says so.
  const screen = resolveMapScreen(width, height, input.finger, input.kiosk);
  const side =
    input.panelPresentation === "side" ||
    (input.panelPresentation !== "bottom" &&
      (screen === "desktop" || (screen === "tablet" && !input.hasPanel)) &&
      mapBounds.width >= 720 &&
      mapBounds.height >= 160);
  const presentation = side ? "side" : "bottom";
  if (!input.hasPanel || !mapBounds.width || !mapBounds.height)
    return { mapBounds, panelBounds: null, presentation };
  const chrome = input.chromeInsets ?? emptyInsets;
  const stand = resolveSheetStand(screen, height, mapBounds.width);
  if (side || stand === "card") {
    // The floating panel keeps the device's safe areas around it.
    const safeMap = intersectRect(mapBounds, {
      x: mapBounds.x + positive(chrome.left),
      y: mapBounds.y + positive(chrome.top),
      width: Math.max(
        0,
        mapBounds.width - positive(chrome.left) - positive(chrome.right),
      ),
      height: Math.max(
        0,
        mapBounds.height - positive(chrome.top) - positive(chrome.bottom),
      ),
    });
    const gap = Math.min(16, safeMap.width / 4, safeMap.height / 4);
    const inner = {
      y: safeMap.y + gap,
      height: Math.max(0, safeMap.height - 2 * gap),
    };
    if (!side) {
      const { x, width } = resolveMapCard(safeMap, input.cornerWidth);
      return { mapBounds, presentation, panelBounds: { x, width, ...inner } };
    }
    const panelWidth = Math.min(
      416,
      safeMap.width * 0.42,
      Math.max(0, safeMap.width - 2 * gap),
    );
    return {
      mapBounds,
      presentation,
      panelBounds: {
        x: onRight
          ? safeMap.x + safeMap.width - gap - panelWidth
          : safeMap.x + gap,
        width: panelWidth,
        ...inner,
      },
    };
  }
  // The bottom sheet's usable range and resting share: the detents'
  // (recipes/panel-detents.ts — medium, 0.12–0.94).
  const fraction = Number.isFinite(input.panelFraction)
    ? Math.min(0.94, Math.max(0.12, input.panelFraction!))
    : 0.54;
  const { minimumMapHeight } = input;
  const panelHeight = Math.min(
    mapBounds.height * fraction,
    Math.max(
      0,
      mapBounds.height -
        positive(
          typeof minimumMapHeight === "function"
            ? minimumMapHeight(stand)
            : minimumMapHeight,
        ),
    ),
  );
  if (!panelHeight) return { mapBounds, presentation, panelBounds: null };
  return {
    mapBounds,
    presentation,
    panelBounds: {
      ...resolveSheetAcross(stand, mapBounds, onRight),
      y: mapBounds.y + mapBounds.height - panelHeight,
      height: panelHeight,
    },
  };
}

/** Conservative edge padding relative to mapBounds; internal exclusions remain rectangles. */
export function resolveMapInsets(
  map: LayoutRect,
  chrome: readonly { bounds: LayoutRect; edge: keyof LayoutInsets }[],
  supplied: Partial<LayoutInsets> = {},
): LayoutInsets {
  const result = {
    top: positive(supplied.top),
    right: positive(supplied.right),
    bottom: positive(supplied.bottom),
    left: positive(supplied.left),
  };
  for (const { bounds, edge } of chrome) {
    const overlap = intersectRect(map, bounds);
    if (!overlap.width || !overlap.height) continue;
    const value =
      edge === "top"
        ? overlap.y + overlap.height - map.y
        : edge === "bottom"
          ? map.y + map.height - overlap.y
          : edge === "left"
            ? overlap.x + overlap.width - map.x
            : map.x + map.width - overlap.x;
    result[edge] = Math.max(result[edge], value);
  }
  // An entirely obscured map has zero usable space, never negative dimensions.
  result.left = Math.min(result.left, map.width);
  result.right = Math.min(result.right, map.width - result.left);
  result.top = Math.min(result.top, map.height);
  result.bottom = Math.min(result.bottom, map.height - result.top);
  return result;
}
