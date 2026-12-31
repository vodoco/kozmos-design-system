import {
  computed,
  inject,
  provide,
  type InjectionKey,
  type MaybeRef,
  type MaybeRefOrGetter,
  type Ref,
  toValue,
  unref,
} from "vue";
import type { AdaptiveMapLayoutSnapshot } from "@kozmos-ds/product-contracts";

/**
 * The map shell's hidden contexts, as React's six (Vue SDK S0, finding 4 of
 * the SDK plan): what AdaptiveMapShell publishes to the parts it hosts, and
 * none of it a product prop. One module, so a native Vue part and the native
 * Vue shell meet on the same keys:
 *
 * | React (packages/react/src/components/AdaptiveMapShell/) | Vue key                         | outside a shell | read by                         |
 * | ------------------------------------------------------- | ------------------------------- | --------------- | ------------------------------- |
 * | `MapShellPresentationContext`                           | `MapShellPresentationKey`       | `null`          | FloorSelector, ManoeuvreCard, Combobox, MultiSelect, MapAttribution |
 * | `MapShellScreenContext`                                 | `MapShellScreenKey`             | `null`          | MapAttribution                  |
 * | `MapPopupRegionContext`                                 | `MapPopupRegionKey`             | `null`          | FloorSelector, LanguageSwitcher |
 * | `MapShellAttributionCompactContext`                     | `MapShellAttributionCompactKey` | `false`         | MapAttribution                  |
 * | `MapShellPanelContext`                                  | `MapShellPanelKey`              | `false`         | RouteSummary                    |
 * | `MapShellPanelFillContext`                              | `MapShellPanelFillKey`          | `null`          | AICompanionPanel                |
 *
 * Each key carries a read-only ref, so a part reading it follows the shell
 * as React's context consumers re-render with it: the shell provides with
 * `provideMapShell…(value)` (a value, a ref or a getter), and a part reads
 * with `injectMapShell…()`, which outside every shell is a ref to React's
 * default. Internal: the package exports none of it. KozmosAdaptiveMapShell
 * provides all six (`../AdaptiveMapShell/AdaptiveMapShell.ts`).
 */

/** How the shell presents its panel: `bottom` is a sheet on a phone-sized frame. */
export type MapShellPresentation = AdaptiveMapLayoutSnapshot["presentation"];

/** The kind of screen the shell is on, by its own box: a phone on its side is one. */
export type MapShellScreen = AdaptiveMapLayoutSnapshot["screen"];

/**
 * The popup boundary a control in a registered shell corner keeps its popup
 * inside, whether the corner has room for one, and where focus goes when the
 * popup's trigger is gone (React's `MapPopupRegionContext` value).
 */
export interface MapPopupRegion {
  boundary: HTMLElement | null;
  available: boolean;
  focusFallback: () => void;
}

/**
 * Claims the panel's full height for a part that fills its panel (GAP-124),
 * called with the part's root while it is mounted; returns the release.
 */
export type MapShellPanelFill = (root: HTMLElement) => () => void;

/**
 * How the map shell presents its panel (`bottom`, a sheet on a phone, or
 * beside or apart from the map). Null outside a shell. Parts that scroll read
 * it to draw their scrollbar the way the presentation does (decision 75,
 * GAP-138/139).
 */
export const MapShellPresentationKey: InjectionKey<
  Readonly<Ref<MapShellPresentation | null>>
> = Symbol("KozmosMapShellPresentation");

/**
 * The kind of screen the map shell is on, for its attribution, and null
 * elsewhere: a phone on its side has its panel beside the map, and
 * MapAttribution still draws the logo alone there.
 */
export const MapShellScreenKey: InjectionKey<
  Readonly<Ref<MapShellScreen | null>>
> = Symbol("KozmosMapShellScreen");

/** The popup region of the shell corner a control sits in; null elsewhere. */
export const MapPopupRegionKey: InjectionKey<
  Readonly<Ref<MapPopupRegion | null>>
> = Symbol("KozmosMapPopupRegion");

/**
 * True when the shell's credits slot has less room than the attribution's
 * full height: MapAttribution then leaves out its brand (GAP-135).
 */
export const MapShellAttributionCompactKey: InjectionKey<
  Readonly<Ref<boolean>>
> = Symbol("KozmosMapShellAttributionCompact");

/**
 * True for what the shell's panel holds, its header and its content: a part
 * with a hosted presentation takes it there unless its product chose one
 * (decision 43).
 */
export const MapShellPanelKey: InjectionKey<Readonly<Ref<boolean>>> = Symbol(
  "KozmosMapShellPanel",
);

/** Set for the panel's content: a part that fills its panel claims it (GAP-124). */
export const MapShellPanelFillKey: InjectionKey<
  Readonly<Ref<MapShellPanelFill | null>>
> = Symbol("KozmosMapShellPanelFill");

const read = <T>(value: MaybeRefOrGetter<T>): Readonly<Ref<T>> =>
  computed(() => toValue(value));

/** React's default, as a ref, for a part outside every shell. */
const fallback = <T>(value: T): Readonly<Ref<T>> => computed(() => value);

export function provideMapShellPresentation(
  value: MaybeRefOrGetter<MapShellPresentation | null>,
) {
  provide(MapShellPresentationKey, read(value));
}
export function injectMapShellPresentation(): Readonly<
  Ref<MapShellPresentation | null>
> {
  return inject(MapShellPresentationKey, null) ?? fallback(null);
}

export function provideMapShellScreen(
  value: MaybeRefOrGetter<MapShellScreen | null>,
) {
  provide(MapShellScreenKey, read(value));
}
export function injectMapShellScreen(): Readonly<Ref<MapShellScreen | null>> {
  return inject(MapShellScreenKey, null) ?? fallback(null);
}

export function provideMapPopupRegion(
  value: MaybeRefOrGetter<MapPopupRegion | null>,
) {
  provide(MapPopupRegionKey, read(value));
}
export function injectMapPopupRegion(): Readonly<Ref<MapPopupRegion | null>> {
  return inject(MapPopupRegionKey, null) ?? fallback(null);
}

export function provideMapShellAttributionCompact(
  value: MaybeRefOrGetter<boolean>,
) {
  provide(MapShellAttributionCompactKey, read(value));
}
export function injectMapShellAttributionCompact(): Readonly<Ref<boolean>> {
  return inject(MapShellAttributionCompactKey, null) ?? fallback(false);
}

export function provideMapShellPanel(value: MaybeRefOrGetter<boolean>) {
  provide(MapShellPanelKey, read(value));
}
export function injectMapShellPanel(): Readonly<Ref<boolean>> {
  return inject(MapShellPanelKey, null) ?? fallback(false);
}

/**
 * A value or a ref, never a getter: the claim is itself a function, which
 * `toValue` would call.
 */
export function provideMapShellPanelFill(
  value: MaybeRef<MapShellPanelFill | null>,
) {
  provide(
    MapShellPanelFillKey,
    computed(() => unref(value)),
  );
}
export function injectMapShellPanelFill(): Readonly<
  Ref<MapShellPanelFill | null>
> {
  return inject(MapShellPanelFillKey, null) ?? fallback(null);
}
