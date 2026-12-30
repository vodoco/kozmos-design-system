import {
  computed,
  defineComponent,
  h,
  inject,
  normalizeClass,
  ref,
  shallowRef,
  watch,
  type PropType,
  type SlotsType,
  type VNode,
} from "vue";
import type { FloorPresentation } from "@kozmos-ds/product-contracts";
import { ChevronDown, ChevronUp } from "@kozmos-ds/icons/vue";
import {
  cn,
  defaultFloorResultCountLabel,
  FLOOR_COLUMN_CLASS,
  FLOOR_COLUMN_INSET,
  FLOOR_COLUMN_SCROLL_CLASS,
  FLOOR_LIST_SCROLLER_CLASS,
  FLOOR_STEPPER_BUTTONS_CLASS,
  FLOOR_STEPPER_CHEVRON_CLASS,
  FLOOR_STEPPER_CLASS,
  FLOOR_STEPPER_DOWN_CLASS,
  FLOOR_STEPPER_UP_CLASS,
  FLOOR_STEPPER_VALUE_CLASS,
  FLOOR_TILE_CLASS,
  FLOOR_TILE_DIRECTION_CLASS,
  FLOOR_TILE_MARK_CLASS,
  FLOOR_TILE_SHORT_LABEL_CLASS,
  floorColumnLevelClass,
  floorListClass,
  floorListLevelClass,
  floorNeighbours,
  floorOptions,
  floorResultMarkerClass,
  floorSpokenLabel,
  floorStepperLabel,
  markedResultCount,
  scrollbarFor,
  USER_LEVEL_DOT_CLASS,
} from "#kozmos-recipes";
import { useKozmosAnalytics } from "../AnalyticsProvider/AnalyticsProvider";
import { KozmosButton } from "../Button/Button";
import { KozmosDensityScope } from "../DensityScope/DensityScope";
import { KozmosIconButton } from "../IconButton/IconButton";
import { KozmosMapControlButton } from "../MapControlButton/MapControlButton";
import {
  KozmosPopover,
  KozmosPopoverAnchor,
  KozmosPopoverContent,
  KozmosPopoverTrigger,
} from "../Popover/Popover";
import {
  KozmosTooltip,
  KozmosTooltipContent,
  KozmosTooltipProvider,
  KozmosTooltipTrigger,
} from "../Tooltip/Tooltip";
import { ThemeKey } from "../../theme/injection";
import { KozmosWithoutGenericClick } from "../shared/layers";
import {
  injectMapPopupRegion,
  injectMapShellPresentation,
} from "../shared/mapShell";
import { useScrollsMark } from "../shared/useScrollsMark";
import type {
  KozmosFloorSelectorOption,
  KozmosFloorSelectorVariant,
} from "./types";

/**
 * The count, drawn once and said once: hidden from assistive technology,
 * because the level's own label already carries it
 * (`floorResultMarkerClass` says where and in which fill).
 */
const resultMarker = (
  count: number,
  corner: "top" | "bottom",
  onFill: boolean,
) =>
  h(
    "span",
    {
      "aria-hidden": "true",
      class: floorResultMarkerClass(corner, onFill),
      "data-floor-selector-result-count": "",
    },
    String(count),
  );

/** The visitor's level (decision 38), hidden: the level's name says it. */
const userLevelDot = () =>
  h("span", {
    "aria-hidden": "true",
    class: USER_LEVEL_DOT_CLASS,
    "data-floor-selector-user-level": "",
  });

/** The element a component instance draws, as React's ref reads it. */
const elementOf = (instance: unknown): HTMLElement | null => {
  const element = (instance as { $el?: unknown } | null)?.$el;
  return typeof HTMLElement !== "undefined" && element instanceof HTMLElement
    ? element
    : null;
};

/**
 * The `collapsible` variant (row 79, GAP-080), as React's
 * CollapsibleFloorSelector: the SDK's level switcher. At rest one
 * KozmosMapControlButton tile showing the current level's short label;
 * activated, a column of every level in a KozmosPopover, its bottom level
 * lying over the tile, turning downwards where there is no room above. A
 * choice, Escape or a tap outside closes it and focus goes back to the tile.
 * Internal: KozmosFloorSelector draws it.
 *
 * Reka's popper contexts are not scoped as Radix's are: a popover trigger
 * inside a tooltip would hand its anchor to the tooltip, and the column
 * would have none. So the column is placed on the tile by a
 * KozmosPopoverAnchor outside the tooltip, which names the tile. As on
 * React's tile, which is both anchors, no placement is written on it.
 */
const KozmosCollapsibleFloorSelector = defineComponent({
  name: "KozmosCollapsibleFloorSelector",
  inheritAttrs: false,
  props: {
    options: {
      type: Array as PropType<FloorPresentation[]>,
      required: true,
    },
    selectedFloor: { type: String, required: true },
    selectedOption: {
      type: Object as PropType<FloorPresentation>,
      default: undefined,
    },
    userFloor: { type: String, default: undefined },
    userFloorLabel: { type: String, required: true },
    label: { type: String, required: true },
    resultCountLabel: {
      type: Function as PropType<(count: number) => string>,
      required: true,
    },
    choose: {
      type: Function as PropType<(floor: string) => void>,
      required: true,
    },
  },
  setup(props, { attrs }) {
    const { trackEvent } = useKozmosAnalytics();
    const theme = inject(ThemeKey, undefined);
    const presentation = injectMapShellPresentation();
    const popupRegion = injectMapPopupRegion();
    const open = ref(false);
    const canExpand = computed(
      () => (popupRegion.value?.available ?? true) && props.options.length > 0,
    );
    const hintOpen = ref(false);
    // Each level's hint, by its id. React's are each its own Radix Tooltip,
    // mounted with the column: they start closed at each opening here.
    const hints = ref<Record<string, boolean>>({});
    // The full name is a visual hint for a short label, and every button
    // already says that name, so the hint is not wired as a description. Nor
    // does it open for focus this selector moves itself, to the current
    // level as the column opens or back to the tile as it closes. React
    // prevents the trigger's focus; Reka's trigger opens on focus whatever
    // was prevented, so the hints are held here and refuse to open then.
    let movingFocus = false;
    const moveFocus = (
      element: HTMLElement | null | undefined,
      options?: FocusOptions,
    ) => {
      movingFocus = true;
      try {
        element?.focus(options);
      } finally {
        movingFocus = false;
      }
    };
    const hinted = (set: (next: boolean) => void) => (next: boolean) => {
      if (next && movingFocus) return;
      set(next);
    };
    // With no level to show, or no room to show them, the column closes in
    // the change that says so, and stays closed when it can open again.
    watch(
      canExpand,
      (can) => {
        if (can) return;
        open.value = false;
        hintOpen.value = false;
      },
      { flush: "sync" },
    );
    // The map control's own size, read off the tile as the column opens.
    const tileSize = ref({ width: 44, height: 44 });
    const tile = shallowRef<HTMLElement | null>(null);
    const content = shallowRef<HTMLDivElement | null>(null);
    // The column's own element, the scroll box's parent, as React's ref on
    // PopoverContent reads it.
    const popup = shallowRef<HTMLElement | null>(null);
    const measured = shallowRef<{
      list: HTMLDivElement | null;
      scrollable: boolean;
    }>({ list: null, scrollable: false });
    const scrollable = computed(
      () =>
        content.value !== null &&
        measured.value.list === content.value &&
        measured.value.scrollable,
    );
    // How many times the popper has placed the column: the measure runs
    // again then (GAP-233).
    const placements = ref(0);
    const current = () =>
      content.value?.querySelector<HTMLButtonElement>(
        'button[aria-pressed="true"]',
      ) ?? null;
    const openingFocusTarget = () => {
      const now = current();
      return now && !now.disabled
        ? now
        : content.value?.querySelector<HTMLButtonElement>(
            "button:not(:disabled)",
          );
    };
    const returnFocus = () => {
      if (canExpand.value) moveFocus(tile.value);
      else popupRegion.value?.focusFallback();
    };
    // A closing column is inert through its exit animation, after focus
    // inside goes back; opened again before it is gone, it is not (GAP-233).
    watch(
      [open, popup],
      () => {
        const element = popup.value;
        if (!element) return;
        const active = element.ownerDocument.activeElement;
        const focusInside = active !== null && element.contains(active);
        if (!open.value) {
          if (element.hasAttribute("inert")) return;
          if (focusInside) returnFocus();
          element.setAttribute("inert", "");
        } else if (element.hasAttribute("inert")) {
          element.removeAttribute("inert");
          if (!focusInside) {
            const target = openingFocusTarget();
            if (target) moveFocus(target, { preventScroll: true });
          }
        }
      },
      { flush: "post" },
    );
    watch(
      () =>
        [
          open.value,
          content.value,
          placements.value,
          scrollable.value,
          props.selectedFloor,
          props.options.length,
        ] as const,
      (_now, _before, onCleanup) => {
        const list = content.value;
        if (!open.value || typeof ResizeObserver === "undefined" || !list)
          return;
        const revealCurrent = () => {
          const now = current();
          const overflows = list.scrollHeight > list.clientHeight;
          const previous = measured.value;
          if (previous.list !== list || previous.scrollable !== overflows)
            measured.value = { list, scrollable: overflows };
          if (!now || list.clientHeight <= 0 || !overflows) return;
          // Scroll this list only; never move the embedding page.
          const item = now.getBoundingClientRect();
          const viewport = list.getBoundingClientRect();
          if (item.top < viewport.top || item.bottom > viewport.bottom) {
            list.scrollTop +=
              item.top -
              viewport.top -
              (list.clientHeight - now.offsetHeight) / 2;
          }
        };
        const observer = new ResizeObserver(revealCurrent);
        observer.observe(list);
        revealCurrent();
        onCleanup(() => observer.disconnect());
      },
      { flush: "post", immediate: true },
    );
    const setOpenState = (next: boolean) => {
      if (next && !canExpand.value) return;
      if (next && !open.value) {
        trackEvent("FloorSelector", "floor_selector_expanded", {
          floor: props.selectedOption?.id ?? props.selectedFloor,
        });
        const element = tile.value;
        tileSize.value = {
          width: element?.offsetWidth || 44,
          height: element?.offsetHeight || 44,
        };
        // The column covers the tile, so a hover hint opened before it can
        // never see the pointer leave, and would reappear when it closes.
        hintOpen.value = false;
        hints.value = {};
      }
      open.value = next;
    };

    return () => {
      const { class: className, ...rest } = attrs as Record<string, unknown>;
      const dir = (rest.dir as string | undefined) ?? theme?.dir.value;
      const tooltipSide = dir === "rtl" ? "right" : "left";
      const { above, below } = floorNeighbours(
        props.options,
        props.selectedFloor,
      );
      // The closed tile marks the visitor's level only while it shows it.
      const tileIsUserLevel =
        props.userFloor !== undefined &&
        props.selectedFloor === props.userFloor;
      const tileLabel = props.selectedOption?.label ?? props.selectedFloor;
      const region = popupRegion.value;
      const isOpen = open.value;
      const level = (floor: FloorPresentation) => {
        const isCurrent = floor.id === props.selectedFloor;
        const isUserLevel =
          props.userFloor !== undefined && floor.id === props.userFloor;
        const count = markedResultCount(floor);
        return h(
          KozmosTooltip,
          {
            key: floor.id,
            open: hints.value[floor.id] === true,
            "onUpdate:open": hinted((next) => {
              hints.value = { ...hints.value, [floor.id]: next };
            }),
          },
          () => [
            h(
              KozmosTooltipTrigger,
              {
                asChild: true,
                disabled: floor.disabled,
                "aria-describedby": undefined,
              },
              () =>
                h(
                  KozmosButton,
                  {
                    "aria-label": floorSpokenLabel(
                      floor,
                      props.resultCountLabel,
                      isUserLevel ? props.userFloorLabel : undefined,
                    ),
                    "aria-pressed": isCurrent,
                    class: floorColumnLevelClass(isCurrent),
                    disabled: floor.disabled,
                    onClick: () => {
                      // Closing, the column chooses nothing (GAP-233).
                      if (!open.value) return;
                      props.choose(floor.id);
                      open.value = false;
                    },
                    size: "icon",
                    style: {
                      height: `${tileSize.value.height}px`,
                      flexShrink: 0,
                      minWidth: `${tileSize.value.width}px`,
                    },
                    type: "button",
                    variant: "ghost",
                  },
                  () => [
                    floor.shortLabel,
                    isUserLevel ? userLevelDot() : null,
                    count !== undefined
                      ? resultMarker(count, "bottom", false)
                      : null,
                  ],
                ),
            ),
            h(
              KozmosTooltipContent,
              {
                "aria-hidden": "true",
                side: tooltipSide,
                portalContainer: popup.value ?? undefined,
                onEscapeKeyDown: () => {
                  open.value = false;
                },
              },
              () => floor.label,
            ),
          ],
        );
      };
      return h(KozmosTooltipProvider, null, () =>
        // The SDK's touch geometry under any density (decision 89).
        h(KozmosDensityScope, { density: "touch", asChild: true }, () =>
          h(
            "div",
            {
              "aria-label": props.label,
              // As React's: a flex box, so the tile stands still at every level.
              class: cn("flex w-fit", normalizeClass(className)),
              role: "group",
              ...rest,
            },
            [
              h(
                KozmosPopover,
                { open: isOpen, "onUpdate:open": setOpenState },
                () => [
                  h(KozmosPopoverAnchor, { virtualRef: tile }),
                  h(
                    KozmosTooltip,
                    {
                      open: canExpand.value && !isOpen && hintOpen.value,
                      "onUpdate:open": hinted((next) => {
                        hintOpen.value = next;
                      }),
                    },
                    () => [
                      h(
                        KozmosTooltipTrigger,
                        { asChild: true, "aria-describedby": undefined },
                        () =>
                          h(KozmosPopoverTrigger, { asChild: true }, () =>
                            // The map's own control: nothing here restyles
                            // it. Named by the level it shows; it marks no
                            // result count.
                            h(
                              KozmosMapControlButton,
                              {
                                ref: (instance: unknown) => {
                                  tile.value = elementOf(instance);
                                },
                                disabled: !props.options.length,
                                class: FLOOR_TILE_CLASS,
                                label: tileIsUserLevel
                                  ? `${tileLabel}, ${props.userFloorLabel}`
                                  : tileLabel,
                              },
                              {
                                icon: () => [
                                  h("span", { class: FLOOR_TILE_MARK_CLASS }, [
                                    h(
                                      "span",
                                      { class: FLOOR_TILE_DIRECTION_CLASS },
                                      above
                                        ? h(ChevronUp, {
                                            "aria-hidden": "true",
                                            "data-floor-direction": "up",
                                          })
                                        : undefined,
                                    ),
                                    h(
                                      "span",
                                      { class: FLOOR_TILE_SHORT_LABEL_CLASS },
                                      props.selectedOption?.shortLabel ??
                                        props.selectedFloor,
                                    ),
                                    h(
                                      "span",
                                      { class: FLOOR_TILE_DIRECTION_CLASS },
                                      below
                                        ? h(ChevronDown, {
                                            "aria-hidden": "true",
                                            "data-floor-direction": "down",
                                          })
                                        : undefined,
                                    ),
                                  ]),
                                  tileIsUserLevel ? userLevelDot() : null,
                                ],
                              },
                            ),
                          ),
                      ),
                      h(
                        KozmosTooltipContent,
                        {
                          "aria-hidden": "true",
                          side: tooltipSide,
                          portalContainer:
                            tile.value?.parentElement ?? undefined,
                        },
                        () => tileLabel,
                      ),
                    ],
                  ),
                  h(
                    KozmosPopoverContent,
                    {
                      collisionBoundary: region?.boundary ?? undefined,
                      // Same-side panels can put the usable map region
                      // beside the trigger: not tethered back over it.
                      sticky: region ? "always" : "partial",
                      collisionPadding: 0,
                      updatePositionStrategy: "always",
                      onPlaced: () => {
                        placements.value += 1;
                      },
                      "data-scrollable": scrollable.value ? "true" : undefined,
                      // A closing column takes no pointer (GAP-233).
                      style: isOpen ? undefined : { pointerEvents: "none" },
                      align: "end",
                      alignOffset: -FLOOR_COLUMN_INSET,
                      "aria-label": props.label,
                      class: FLOOR_COLUMN_CLASS,
                      side: "top",
                      sideOffset: -(tileSize.value.height + FLOOR_COLUMN_INSET),
                      onCloseAutoFocus: (event: Event) => {
                        // Back to the tile after a choice, Escape, or a tap
                        // on the map that took focus nowhere; not after a
                        // tap that put it on another control.
                        event.preventDefault();
                        const active = tile.value?.ownerDocument.activeElement;
                        if (!active || active === active.ownerDocument.body)
                          returnFocus();
                      },
                      onOpenAutoFocus: (event: Event) => {
                        // Moved here, so that it opens no hint.
                        const target = openingFocusTarget();
                        if (target) {
                          event.preventDefault();
                          moveFocus(target, { preventScroll: true });
                        }
                      },
                    },
                    () =>
                      h(
                        "div",
                        {
                          ref: (element: unknown) => {
                            const box =
                              element instanceof HTMLDivElement
                                ? element
                                : null;
                            content.value = box;
                            popup.value = box?.parentElement ?? null;
                          },
                          class: FLOOR_COLUMN_SCROLL_CLASS,
                          // No lasting scrollbar on a phone, the thin one
                          // beside the map (decision 75), only while it
                          // scrolls.
                          "data-kozmos-scrollbar": scrollable.value
                            ? scrollbarFor(presentation.value)
                            : undefined,
                        },
                        h(KozmosWithoutGenericClick, null, () =>
                          props.options.map(level),
                        ),
                      ),
                  ),
                ],
              ),
            ],
          ),
        ),
      );
    };
  },
});

/**
 * The horizontal list's own scroll box (GAP-334), marked while its levels
 * overflow it; the vertical list draws its levels straight in the surface.
 */
const KozmosFloorListScroller = defineComponent({
  name: "KozmosFloorListScroller",
  props: { scrolls: { type: Boolean, required: true } },
  slots: Object as SlotsType<{ default?: () => VNode[] }>,
  setup(props, { slots }) {
    const mark = useScrollsMark();
    return () =>
      props.scrolls
        ? h(
            "div",
            { ref: mark, class: FLOOR_LIST_SCROLLER_CLASS },
            slots.default?.(),
          )
        : slots.default?.();
  },
});

/**
 * Vue's counterpart of React's FloorSelector: the levels of a building, from
 * the same recipe (`recipes/floor-selector.ts`), under a touch
 * KozmosDensityScope (decision 89). `vertical-list` and `horizontal-list`
 * show every level; `collapsible` is the SDK's level switcher, one map-control
 * tile that grows into a column of every level (row 79); `compact-stepper`,
 * the current level between a Floor up and a Floor down button, is deprecated
 * for it. The level shown is `v-model:selected-floor`; a choice tells
 * `update:selectedFloor` and then `floor-select`, React's onFloorSelect, with
 * the level's id.
 * `show-result-counts` marks each level's count of results; `user-floor`
 * the visitor's level, on the collapsible.
 */
export const KozmosFloorSelector = defineComponent({
  name: "KozmosFloorSelector",
  inheritAttrs: false,
  props: {
    floors: {
      type: Array as PropType<readonly KozmosFloorSelectorOption[]>,
      required: true,
    },
    selectedFloor: { type: String, required: true },
    label: { type: String, default: "Floor selector" },
    /** The stepper's up chevron's name.
     *  @deprecated With the stepper: use `variant="collapsible"`. */
    previousFloorLabel: { type: String, default: "Floor up" },
    /** The stepper's down chevron's name.
     *  @deprecated With the stepper: use `variant="collapsible"`. */
    nextFloorLabel: { type: String, default: "Floor down" },
    /** Opt in to per-floor result badges and their spoken counts. */
    showResultCounts: { type: Boolean, default: false },
    /** How a level's result count is said: English, singular for one. */
    resultCountLabel: {
      type: Function as PropType<(count: number) => string>,
      default: defaultFloorResultCountLabel,
    },
    /** The level the visitor is on, marked by the collapsible. */
    userFloor: { type: String, default: undefined },
    /** How the visitor's level is said, after its label. */
    userFloorLabel: { type: String, default: "your level" },
    /** How the levels are laid out; `compact-stepper` is deprecated for
     *  `collapsible`. */
    variant: {
      type: String as PropType<KozmosFloorSelectorVariant>,
      default: "vertical-list",
    },
  },
  emits: {
    /** `v-model:selected-floor`: the level chosen, before `floor-select`. */
    "update:selectedFloor": (_floor: string) => true,
    /** React's onFloorSelect: the level chosen. */
    floorSelect: (_floor: string) => true,
  },
  slots: Object as SlotsType<{
    default?: () => VNode[];
  }>,
  setup(props, { attrs, emit }) {
    const { trackEvent } = useKozmosAnalytics();
    const select = (floor: string) => {
      trackEvent("FloorSelector", "floor_selected", { floor });
      emit("update:selectedFloor", floor);
      emit("floorSelect", floor);
    };
    return () => {
      const { class: className, ...rest } = attrs as Record<string, unknown>;
      // Derived without mutating the host's search results.
      const options = floorOptions(props.floors, props.showResultCounts);
      const { selectedOption, previousOption, nextOption } = floorNeighbours(
        options,
        props.selectedFloor,
      );

      if (props.variant === "collapsible")
        return h(KozmosCollapsibleFloorSelector, {
          class: className,
          label: props.label,
          choose: select,
          options,
          resultCountLabel: props.resultCountLabel,
          selectedFloor: props.selectedFloor,
          selectedOption,
          userFloor: props.userFloor,
          userFloorLabel: props.userFloorLabel,
          ...rest,
        });

      if (props.variant === "compact-stepper")
        return h(KozmosDensityScope, { density: "touch", asChild: true }, () =>
          h(
            "div",
            {
              "aria-label": floorStepperLabel(props.label, selectedOption),
              class: cn(FLOOR_STEPPER_CLASS, normalizeClass(className)),
              role: "group",
              ...rest,
            },
            [
              h(
                "span",
                { "aria-live": "polite", class: FLOOR_STEPPER_VALUE_CLASS },
                selectedOption?.shortLabel ?? props.selectedFloor,
              ),
              h("span", { class: FLOOR_STEPPER_BUTTONS_CLASS }, [
                h(KozmosWithoutGenericClick, null, () =>
                  h(
                    KozmosIconButton,
                    {
                      "aria-label": props.previousFloorLabel,
                      class: FLOOR_STEPPER_UP_CLASS,
                      disabled: !previousOption,
                      onClick: () =>
                        previousOption && select(previousOption.id),
                      type: "button",
                      variant: "ghost",
                    },
                    () =>
                      h(ChevronUp, {
                        "aria-hidden": "true",
                        class: FLOOR_STEPPER_CHEVRON_CLASS,
                      }),
                  ),
                ),
                h(KozmosWithoutGenericClick, null, () =>
                  h(
                    KozmosIconButton,
                    {
                      "aria-label": props.nextFloorLabel,
                      class: FLOOR_STEPPER_DOWN_CLASS,
                      disabled: !nextOption,
                      onClick: () => nextOption && select(nextOption.id),
                      type: "button",
                      variant: "ghost",
                    },
                    () =>
                      h(ChevronDown, {
                        "aria-hidden": "true",
                        class: FLOOR_STEPPER_CHEVRON_CLASS,
                      }),
                  ),
                ),
              ]),
            ],
          ),
        );

      const horizontal = props.variant === "horizontal-list";
      return h(KozmosDensityScope, { density: "touch", asChild: true }, () =>
        h(
          "div",
          {
            "aria-label": props.label,
            class: cn(
              floorListClass(props.variant === "vertical-list"),
              normalizeClass(className),
            ),
            role: "group",
            ...rest,
          },
          h(KozmosFloorListScroller, { scrolls: horizontal }, () =>
            h(KozmosWithoutGenericClick, null, () =>
              options.map((floor) => {
                const count = markedResultCount(floor);
                const selected = props.selectedFloor === floor.id;
                return h(
                  KozmosButton,
                  {
                    key: floor.id,
                    variant: selected ? "default" : "ghost",
                    size: "sm",
                    "aria-label": floorSpokenLabel(
                      floor,
                      props.resultCountLabel,
                    ),
                    "aria-pressed": selected,
                    class: floorListLevelClass(horizontal, selected),
                    disabled: floor.disabled,
                    onClick: () => select(floor.id),
                    type: "button",
                  },
                  () => [
                    floor.shortLabel,
                    // Only a count above zero: absent is unknown.
                    count !== undefined
                      ? resultMarker(count, "top", selected)
                      : null,
                  ],
                );
              }),
            ),
          ),
        ),
      );
    };
  },
});
