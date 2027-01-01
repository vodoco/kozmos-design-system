import {
  computed,
  defineComponent,
  getCurrentInstance,
  h,
  normalizeClass,
  onBeforeUnmount,
  onBeforeUpdate,
  onMounted,
  ref,
  shallowRef,
  watch,
  type PropType,
  type SlotsType,
  type VNode,
} from "vue";
import type {
  AdaptiveMapLayoutSnapshot,
  MapCollisionInsets,
  MapLayoutRect,
  MapPanelPresentation,
  MapReadiness,
  PanelDetent,
} from "@kozmos-ds/product-contracts";
import {
  cn,
  createPanelDrag,
  keepMapShellMeasures,
  leaveCoveredTurn,
  MAP_SHELL_ATTRIBUTION_CONTENT,
  MAP_SHELL_BOTTOM_ROW_CLASS,
  MAP_SHELL_CLASS,
  MAP_SHELL_CORNER_END,
  MAP_SHELL_CORNER_START,
  MAP_SHELL_GRIP_CLASS,
  MAP_SHELL_SAFE_AREA,
  MAP_SHELL_STATUS_CONTENT,
  MAP_SHELL_TOP_END_STACK_CLASS,
  MAP_SHELL_TOP_ROW_CLASS,
  observeMapShell,
  observeMapShellKeyboard,
  panelDetentEquals,
  reportMapShell,
  resolveMapShell,
  UNMEASURED_MAP_SHELL,
  waitForPanelToSettle,
} from "#kozmos-recipes";
import { KozmosDensityScope } from "../DensityScope/DensityScope";
import { drawsSomething } from "../drawn";
import {
  injectMapInfoTrigger,
  provideMapPopupRegion,
  provideMapShellAttributionCompact,
  provideMapShellPanel,
  provideMapShellPanelFill,
  provideMapShellPresentation,
  provideMapShellScreen,
} from "../shared/mapShell";
import { useScrollsMark } from "../shared/useScrollsMark";
import { styleAttribute } from "../style";
import type { KozmosSurfaceVariant } from "../Surface/types";

type Insets = Partial<MapCollisionInsets>;

/** A style's numbers as React writes them, in pixels; what is unset is left out. */
const pixels = (style: object) =>
  Object.fromEntries(
    Object.entries(style)
      .filter(([, value]) => value !== undefined)
      .map(([name, value]) => [
        name,
        typeof value === "number" && value !== 0 ? `${value}px` : value,
      ]),
  );

/** A box as the recipe gives it, in React's names, as Vue's attributes. */
const attributes = ({
  className,
  tabIndex,
  style,
  ...rest
}: {
  className?: string;
  tabIndex?: number;
  style?: object;
}) => ({
  ...rest,
  ...(tabIndex !== undefined && { tabindex: tabIndex }),
  ...(className !== undefined && { class: className }),
  ...(style && { style: pixels(style) }),
});

/**
 * Draws one of the shell's slots in a component of its own, which gives what
 * the slot hosts the shell's keys (`provides`), as React's context providers
 * around each do. The shell drawing itself again, at every step of a drag,
 * does not draw its slots again, as React's children do not. Internal.
 */
const MapShellSlot = defineComponent({
  name: "KozmosMapShellSlot",
  props: {
    draw: {
      type: Function as PropType<() => VNode[] | undefined>,
      required: true,
    },
    provides: { type: Function as PropType<() => void>, default: undefined },
  },
  setup(props) {
    props.provides?.();
    return () => props.draw();
  },
});

/**
 * Vue's counterpart of React's AdaptiveMapShell: the map, and everything
 * over it, placed from what each measures. Under 600 wide the panel is a
 * sheet at the bottom that a finger drags between its detents, from anywhere
 * on it, and its handle's keys step it; wider, the panel stands beside the
 * map. The top bar, the corners, the status, the credits and the controls
 * keep clear of it and of each other, but the status and the controls are drawn
 * over the credits where they meet (decision 296), and the camera is told what
 * they cover.
 * Every rule is the shared recipe's (`recipes/adaptive-map-shell.ts`), so it
 * draws the elements React's draws where React's draws them, under a touch
 * KozmosDensityScope (decision 89).
 *
 * Every node React's takes is a slot of the same name (`map`, `topBar`,
 * `panel`, `panelHeader`, `status`, `attribution` and the rest). A slot that
 * draws nothing, as one whose only part is behind a false `v-if`, is React's
 * `null`: its box goes, and what stood clear of it takes the room. React's
 * `children` is never drawn, so the default slot is declared and not drawn.
 *
 * `v-model:panelDetent` is React's `panelDetent` with `onPanelDetentChange`:
 * bound with a listener the sheet only asks for a detent, resting while the
 * model is unset where the shell itself would rest it (`defaultPanelDetent`,
 * else medium, else the middle one offered); unbound it keeps its own.
 * `collisionInsets` is not a model, though React names its callback
 * `onCollisionInsetsChange`: the prop is the least the camera is padded by,
 * and `collisionInsetsChange` tells the padding measured from everything on
 * the map. Handing one back as the other would let it only ever grow.
 * `layoutChange` tells the whole layout. Both are told once as the shell
 * mounts, before it has measured itself, as React's are.
 *
 * It provides the six keys of `shared/mapShell.ts` to what it hosts: how it
 * presents its panel, where a corner's popup may open, that the attribution
 * must give way, that a part is in its panel, and the claim of a part that
 * fills it.
 *
 * On a server, and in the first render, nothing is measured: every box is
 * drawn unplaced and the panel transparent, and the shell places them once
 * it is mounted, before anything is painted. Attributes, `class` and `style`
 * land on the shell's `<div>`.
 */
export const KozmosAdaptiveMapShell = defineComponent({
  name: "KozmosAdaptiveMapShell",
  inheritAttrs: false,
  props: {
    mapLabel: { type: String, default: "Map" },
    mapStatus: { type: String as PropType<MapReadiness>, default: "ready" },
    /** Accessible name of the `controls` landmark. Supply translated words. */
    controlsLabel: { type: String, default: "Map controls" },
    /** Accessible name shared by both bottom corners, distinct from controlsLabel. */
    bottomControlsLabel: { type: String, default: "Map corner controls" },
    /** Opt in to conservative bottom camera padding for the bottom corners. */
    bottomControlsPadCamera: { type: Boolean, default: false },
    /** Accessible name shared by both top corners, distinct from the other two. */
    topControlsLabel: { type: String, default: "Map top corner controls" },
    panelLabel: { type: String, default: "Map details" },
    /** The sheet handle's accessible name: it is a slider. Supply translated words. */
    panelHandleLabel: { type: String, default: "Panel height" },
    /**
     * The side a side panel stands at: the start, where Pointr's web SDK opens
     * its search, results and place details — the left in English, the right in
     * a right-to-left page — or the end. A bottom sheet spans the map either
     * way.
     */
    panelPlacement: {
      type: String as PropType<"start" | "end">,
      default: "start",
    },
    panelPresentation: {
      type: String as PropType<MapPanelPresentation>,
      default: "auto",
    },
    /**
     * Where a bottom sheet may rest: collapsed (a fifth of the shell, or the
     * content's peek anchor), medium (54 %), large (94 %), fitted to its
     * content, a fraction or a height. Dragged anywhere on the sheet, it
     * snaps to the nearest of these; its content scrolls only at the
     * largest. Unset, the sheet offers collapsed, medium and large and rests
     * at medium.
     */
    panelDetents: {
      type: Array as PropType<readonly PanelDetent[]>,
      default: undefined,
    },
    /** The detent the sheet rests at: `v-model:panelDetent`. */
    panelDetent: {
      type: [String, Object] as PropType<PanelDetent>,
      default: undefined,
    },
    /** The detent an uncontrolled sheet starts at. */
    defaultPanelDetent: {
      type: [String, Object] as PropType<PanelDetent>,
      default: undefined,
    },
    /** A single-detent shorthand: the sheet rests at this fraction (0.12–0.94) and offers no other. */
    panelFraction: { type: Number, default: undefined },
    /**
     * A single-detent shorthand: `content` fits the sheet to what it holds, between collapsed and large.
     * On a phone on its side and on a tablet it goes down to collapsed by its grip too.
     */
    panelSizing: {
      type: String as PropType<"fraction" | "content">,
      default: "fraction",
    },
    /** What the panel sits on: solid by default, glass where the product asks for it. */
    panelSurface: {
      type: String as PropType<KozmosSurfaceVariant>,
      default: "solid",
    },
    /** Minimum renderer padding. Combined with measured chrome using max, not addition. */
    collisionInsets: { type: Object as PropType<Insets>, default: undefined },
    /**
     * Shell-local exclusions the map and the panel both keep out of, e.g. a
     * keyboard. The device's own safe areas (CSS env()) are not these.
     */
    safeAreaInsets: { type: Object as PropType<Insets>, default: undefined },
    /**
     * Whether the shell keeps its sheet and its controls above the on-screen
     * keyboard on the web (GAP-084), as `window.visualViewport` shows it. A
     * pinch zoom is not taken for a keyboard.
     */
    followsKeyboard: { type: Boolean, default: true },
    /**
     * The device's own safe areas, which the chrome keeps out of and the map
     * runs under. CSS `env(safe-area-inset-*)` is the least they are, so
     * passing them can only add room (GAP-077).
     */
    deviceSafeAreaInsets: {
      type: Object as PropType<Insets>,
      default: undefined,
    },
    /** Whether the floating controls pad the camera (GAP-079). Off by default. */
    controlsPadCamera: { type: Boolean, default: false },
    /** Hinge-free physical rectangles in shell-local CSS pixels. Omit for a continuous host. */
    usableRegions: {
      type: Array as PropType<readonly MapLayoutRect[]>,
      default: undefined,
    },
  },
  emits: {
    /** React's onPanelDetentChange: `v-model:panelDetent`. */
    "update:panelDetent": (_detent: PanelDetent) => true,
    /** The camera's padding, measured: never `collisionInsets`' next value. */
    collisionInsetsChange: (_insets: MapCollisionInsets) => true,
    /** The whole layout, whenever anything in it moves. */
    layoutChange: (_layout: AdaptiveMapLayoutSnapshot) => true,
  },
  slots: Object as SlotsType<{
    /** The map itself: KozmosMapView, or the product's own. */
    map: () => VNode[];
    /** What the map says while it is not ready, over it, in a live region. */
    mapStatusContent?: () => VNode[];
    controls?: () => VNode[];
    /** Logical bottom corners above the panel. */
    controlsBottomStart?: () => VNode[];
    controlsBottomEnd?: () => VNode[];
    /** KozmosMapAttribution, centred across the map, above a sheet. */
    attribution?: () => VNode[];
    /** The map's status, between the bottom corners: KozmosMapStatusPill. */
    status?: () => VNode[];
    /**
     * Logical top corners under the top bar, clear of the panel: the map's
     * information at the end, with Exit building above it on a wide map. A
     * phone's map shows no Exit building (decision 298).
     */
    controlsTopStart?: () => VNode[];
    controlsTopEnd?: () => VNode[];
    /**
     * Across the top of the map, for guidance or the app banner. A desktop
     * draws no ManoeuvreCard: give its panel the route's steps (decision 351).
     * Not for a search or a chosen category: those are the first thing in the panel, its
     * `panelHeader`, beside the map and in a phone's sheet (decision 298).
     */
    topBar?: () => VNode[];
    panel?: () => VNode[];
    /** Under the sheet's grip and above the panel's content, never scrolled with it. */
    panelHeader?: () => VNode[];
    /** React's `children`, which its shell never draws. */
    default?: () => VNode[];
  }>,
  setup(props, { attrs, emit, slots }) {
    const instance = getCurrentInstance();
    const [
      root,
      safeArea,
      panelElement,
      handle,
      panelContent,
      panelHeaderElement,
      bottomControls,
      bottomStart,
      bottomEnd,
      topControls,
      statusContent,
      attributionContent,
      mapRegion,
      popups,
      belowPanel,
    ] = Array.from({ length: 15 }, () => shallowRef<HTMLElement | null>(null));
    // The top bar's box and the column's scroll only while what they hold
    // overflows them (GAP-334, .kozmos-map-shell-room).
    const room = () => {
      const element = shallowRef<HTMLElement | null>(null);
      const mark = useScrollsMark();
      return {
        element,
        set: (node: unknown) => {
          element.value = node as HTMLElement | null;
          mark(node);
        },
      };
    };
    const bar = room();
    const buttons = room();

    // A slot is read once for each change in what it reads, or in the slot
    // itself: for whether it draws, which places the boxes, and for its nodes,
    // which only its own box draws.
    const hosted = (name: keyof typeof slots, provides?: () => void) => {
      const slot = shallowRef(slots[name]);
      const nodes = computed(() => slot.value?.());
      const draw = () => nodes.value;
      onBeforeUpdate(() => {
        slot.value = slots[name];
      });
      return {
        draws: computed(() => drawsSomething(nodes.value)),
        box: () => h(MapShellSlot, { draw, provides }),
      };
    };

    const measured = shallowRef(UNMEASURED_MAP_SHELL);
    // What the on-screen keyboard covers of the shell (GAP-084).
    const keyboardInset = ref(0);
    const ownDetent = shallowRef(props.defaultPanelDetent);
    /** The sheet's height while a finger holds it; null when settled. */
    const dragHeight = ref<number | null>(null);
    // True while the sheet eases to a new detent. Only a detent change or a
    // drag's release animates; the sheet's first placement and a change of
    // the host's size are immediate, so it never flies in from the top.
    const settling = ref(false);
    // The parts that fill the panel (AICompanionPanel, GAP-124): how many,
    // and their roots, which a sheet fitted to its content measures
    // unstretched.
    const fillRoots = new Set<HTMLElement>();
    const fillClaims = ref(0);

    const popupRegion = (placement: "start" | "end") => () => {
      const boundary = computed(() =>
        // Beside a panel on this side, a popup uses the clear map below it.
        shell.value.popupsBelow === placement ? belowPanel.value : popups.value,
      );
      const available = computed(() => shell.value.popupsFit);
      provideMapPopupRegion(() => ({
        boundary: boundary.value,
        available: available.value,
        focusFallback: () => mapRegion.value?.focus({ preventScroll: true }),
      }));
    };
    const map = hosted("map");
    const mapStatusContent = hosted("mapStatusContent");
    const topBar = hosted("topBar");
    const controls = hosted("controls");
    const controlsBottomStart = hosted(
      "controlsBottomStart",
      popupRegion("start"),
    );
    const controlsBottomEnd = hosted("controlsBottomEnd", popupRegion("end"));
    const controlsTopStart = hosted("controlsTopStart");
    const controlsTopEnd = hosted("controlsTopEnd");
    // MapInfo's button, when it hands it to the shell inside it.
    const informationTrigger = injectMapInfoTrigger();
    const hasTopEnd = () =>
      controlsTopEnd.draws.value || informationTrigger.value !== null;
    const status = hosted("status");
    const attribution = hosted("attribution", () => {
      provideMapShellAttributionCompact(() => shell.value.attributionCompact);
      provideMapShellScreen(() => shell.value.screen);
    });
    const panel = hosted("panel", () => {
      provideMapShellPanel(true);
      provideMapShellPanelFill((fillRoot) => {
        fillRoots.add(fillRoot);
        fillClaims.value++;
        return () => {
          fillRoots.delete(fillRoot);
          fillClaims.value--;
        };
      });
    });
    // Hosted, as the content is: a part with a hosted presentation takes it
    // in the header too, as SwiftUI and Compose host either slot.
    const panelHeader = hosted("panelHeader", () => provideMapShellPanel(true));

    let attributionCompact = false;
    const shell = computed(() => {
      const next = resolveMapShell({
        ...props,
        measured: measured.value,
        keyboardInset: keyboardInset.value,
        detent: props.panelDetent ?? ownDetent.value,
        dragHeight: dragHeight.value,
        settling: settling.value,
        panelFills: fillClaims.value > 0,
        attributionCompact,
        topBar: topBar.draws.value,
        controls: controls.draws.value,
        controlsBottomStart: controlsBottomStart.draws.value,
        controlsBottomEnd: controlsBottomEnd.draws.value,
        controlsTopStart: controlsTopStart.draws.value,
        controlsTopEnd: hasTopEnd(),
        status: status.draws.value,
        attribution: attribution.draws.value,
        panel: panel.draws.value,
        panelHeader: panelHeader.draws.value,
      });
      attributionCompact = next.attributionCompact;
      return next;
    });
    provideMapShellPresentation(() => shell.value.presentation);

    // Bound with a listener, the model is the parent's even while it is
    // unset, which then rests where the shell itself would rest it.
    const controlled = () => {
      const given = instance?.vnode.props ?? {};
      return (
        props.panelDetent != null ||
        (("panelDetent" in given || "panel-detent" in given) &&
          !!(given["onUpdate:panelDetent"] ?? given["onUpdate:panel-detent"]))
      );
    };
    const setDetent = (detent: PanelDetent | undefined) => {
      if (!detent) return;
      const { activeDetent } = shell.value;
      if (!controlled()) ownDetent.value = detent;
      if (!panelDetentEquals(detent, activeDetent))
        emit("update:panelDetent", detent);
    };
    // A newly requested detent, from a drag, the handle, the keyboard or the
    // host, marks the sheet settling in the same render as its new height, so
    // the transition is in place when the height changes. The request, not
    // the detent it resolves to: the default resolves again once the shell is
    // measured, and that first placement must not ease.
    watch(
      () => JSON.stringify(props.panelDetent ?? ownDetent.value ?? null),
      () => {
        if (shell.value.isSheet && panelElement.value) settling.value = true;
      },
    );
    watch(
      settling,
      (eases, _, onCleanup) => {
        if (eases)
          onCleanup(
            waitForPanelToSettle(
              () => panelElement.value,
              () => {
                settling.value = false;
              },
            ),
          );
      },
      { flush: "post" },
    );

    let unobserve: (() => void) | undefined;
    let reread = () => {};
    // What an observer reads is drawn in a task of its own, where React draws
    // it. Vue's own draw would come before the browser has told every
    // observer its sizes, and one that moves an observed box there is a
    // ResizeObserver loop, which WebKit reports: a stylesheet that arrives
    // or goes after the shell has mounted moves them all at once. A reading
    // the shell takes itself, as it mounts, as a slot comes or goes or as
    // it draws the content in another frame (`reread`), and
    // the window's own resize are drawn at once, as React's are.
    let atOnce = false;
    let waiting: typeof measured.value | undefined;
    let task: MessageChannel | undefined;
    const take = (next: typeof measured.value) => {
      waiting = undefined;
      measured.value = keepMapShellMeasures(measured.value, next);
    };
    const takeWaiting = () => {
      if (waiting) take(waiting);
    };
    const observe = () => {
      unobserve?.();
      atOnce = true;
      const observing = observeMapShell(
        () => [
          root.value,
          safeArea.value,
          panelElement.value,
          handle.value,
          panelContent.value,
          panelHeaderElement.value,
          bar.element.value,
          buttons.element.value,
          bottomControls.value,
          bottomStart.value,
          bottomEnd.value,
          topControls.value,
          statusContent.value,
          attributionContent.value,
        ],
        fillRoots,
        (next) => {
          if (atOnce) return take(next);
          if (!waiting) task?.port2.postMessage(null);
          waiting = next;
        },
      );
      atOnce = false;
      reread = () => {
        atOnce = true;
        observing.reread();
        atOnce = false;
      };
      // After the observing's own listener, which has just read the window.
      window.addEventListener("resize", takeWaiting);
      unobserve = () => {
        observing.stop();
        window.removeEventListener("resize", takeWaiting);
      };
    };
    let told = "";
    const report = (snapshot: string) => {
      told = reportMapShell(
        snapshot,
        told,
        (layout) => emit("layoutChange", layout),
        (insets) => emit("collisionInsetsChange", insets),
      );
    };
    // Once it is mounted, each after the draw that moved it, as React's
    // effects: before the first draw there is nothing to measure, and a slot
    // is read only by a draw.
    onMounted(() => {
      const post = { flush: "post" } as const;
      report(shell.value.snapshot);
      watch(() => shell.value.snapshot, report, post);
      watch(
        () => [
          ...[
            topBar,
            controls,
            controlsBottomStart,
            controlsBottomEnd,
            controlsTopStart,
            status,
            attribution,
            panel,
            panelHeader,
          ].map((slot) => slot.draws.value),
          hasTopEnd(),
        ],
        observe,
        post,
      );
      // The handle is drawn, and the content's padding known, only once the
      // shell knows it is a sheet and what fills it, a draw after its first
      // measurement, so both are measured then, before the paint, rather
      // than whenever something else happens to resize. A reading still
      // waiting was taken before that draw, and `take` drops it.
      watch(
        () => shell.value.contentFrame,
        () => reread(),
        post,
      );
      watch(
        () => shell.value.turnCovered,
        (covered) => {
          if (covered) leaveCoveredTurn(bar.element.value, handle.value);
        },
        post,
      );
      watch(
        () => props.followsKeyboard,
        (follows, _, onCleanup) =>
          onCleanup(
            observeMapShellKeyboard(
              () => root.value,
              follows,
              (inset) => {
                keyboardInset.value = inset;
              },
            ),
          ),
        { ...post, immediate: true },
      );
      task = new MessageChannel();
      task.port1.onmessage = takeWaiting;
      observe();
    });
    onBeforeUnmount(() => {
      unobserve?.();
      waiting = undefined;
      task?.port1.close();
    });

    const drag = createPanelDrag();
    const onPointerup = (event: PointerEvent) => {
      const height = drag.up(event);
      if (height === undefined) return;
      const nearest = shell.value.nearest(height);
      // The release eases to the detent, even back to the one it left.
      settling.value = true;
      dragHeight.value = null;
      setDetent(nearest);
    };
    /** The whole sheet drags, not only its handle; a side panel does not. */
    const sheetListeners = {
      onPointerdown: (event: PointerEvent) =>
        drag.down(event, shell.value.settledHeight),
      onPointermove: (event: PointerEvent) => {
        const height = drag.move(event, shell.value.atLargestDetent);
        if (height !== undefined) dragHeight.value = height;
      },
      onPointerup,
      onPointercancel: onPointerup,
      // Not passive, as Vue adds every listener.
      onTouchmove: drag.hold,
      onClickCapture: drag.click,
    };

    return () => {
      const layout = shell.value;
      const { class: className, style, ...rest } = attrs;
      const showsMapStatus =
        props.mapStatus !== "ready" && mapStatusContent.draws.value;
      const mapStatus = () =>
        h("div", attributes(layout.mapStatus), [mapStatusContent.box()]);
      const corner = (
        slot: ReturnType<typeof hosted>,
        style: object,
        element?: typeof root,
      ) =>
        slot.draws.value
          ? h("div", { ref: element, style }, [slot.box()])
          : null;
      const hasBottomControls =
        controlsBottomStart.draws.value || controlsBottomEnd.draws.value;
      const shellBox = () =>
        h(
          "div",
          {
            ref: root,
            class: cn(MAP_SHELL_CLASS, normalizeClass(className)),
            "data-map-status": props.mapStatus,
            ...layout.root,
            ...styleAttribute(layout.root.style, style),
            ...rest,
          },
          [
            h("div", { ref: safeArea, ...MAP_SHELL_SAFE_AREA }),
            h(
              "section",
              {
                ref: mapRegion,
                "aria-label": props.mapLabel,
                ...attributes(layout.map),
              },
              [map.box()],
            ),
            // The map's status goes into a live region mounted, empty, before
            // it (GAP-226): one inserted with its words may not be said. A
            // status and an error each have their own, so an error after
            // loading is inserted into the alert region. Said as well as
            // implied: an open popup hides every box not marked aria-live,
            // with its Retry still focusable (GAP-193).
            h("div", { role: "status", "aria-live": "polite" }, [
              showsMapStatus && props.mapStatus !== "error"
                ? mapStatus()
                : null,
            ]),
            h("div", { role: "alert", "aria-live": "assertive" }, [
              showsMapStatus && props.mapStatus === "error"
                ? mapStatus()
                : null,
            ]),
            topBar.draws.value
              ? h("div", { ref: bar.set, ...attributes(layout.topBar) }, [
                  topBar.box(),
                ])
              : null,
            controlsTopStart.draws.value || hasTopEnd()
              ? h(
                  "div",
                  {
                    ref: topControls,
                    "aria-label": props.topControlsLabel,
                    ...attributes(layout.topControls),
                  },
                  [
                    h("div", { class: MAP_SHELL_TOP_ROW_CLASS }, [
                      corner(controlsTopStart, MAP_SHELL_CORNER_START),
                      informationTrigger.value
                        ? h(
                            "div",
                            {
                              class: MAP_SHELL_TOP_END_STACK_CLASS,
                              style: MAP_SHELL_CORNER_END,
                            },
                            [
                              controlsTopEnd.draws.value
                                ? controlsTopEnd.box()
                                : null,
                              h(MapShellSlot, {
                                draw: informationTrigger.value,
                              }),
                            ],
                          )
                        : corner(controlsTopEnd, MAP_SHELL_CORNER_END),
                    ]),
                  ],
                )
              : null,
            controls.draws.value
              ? h(
                  "div",
                  {
                    ref: buttons.set,
                    "aria-label": props.controlsLabel,
                    ...attributes(layout.controls),
                  },
                  [controls.box()],
                )
              : null,
            hasBottomControls
              ? h("div", { ref: popups, ...attributes(layout.popups) })
              : null,
            hasBottomControls && layout.belowPanel
              ? h("div", { ref: belowPanel, ...attributes(layout.belowPanel) })
              : null,
            hasBottomControls
              ? h(
                  "div",
                  {
                    ref: bottomControls,
                    "aria-label": props.bottomControlsLabel,
                    ...attributes(layout.bottomControls),
                  },
                  [
                    h("div", { class: MAP_SHELL_BOTTOM_ROW_CLASS }, [
                      corner(
                        controlsBottomStart,
                        MAP_SHELL_CORNER_START,
                        bottomStart,
                      ),
                      corner(
                        controlsBottomEnd,
                        MAP_SHELL_CORNER_END,
                        bottomEnd,
                      ),
                    ]),
                  ],
                )
              : null,
            attribution.draws.value
              ? h("div", attributes(layout.attribution), [
                  h(
                    "div",
                    {
                      ref: attributionContent,
                      style: MAP_SHELL_ATTRIBUTION_CONTENT,
                    },
                    [attribution.box()],
                  ),
                ])
              : null,
            status.draws.value
              ? h("div", attributes(layout.status), [
                  h(
                    "div",
                    { ref: statusContent, style: MAP_SHELL_STATUS_CONTENT },
                    [status.box()],
                  ),
                ])
              : null,
            panel.draws.value
              ? h(
                  "aside",
                  {
                    ref: panelElement,
                    "aria-label": props.panelLabel,
                    ...attributes(layout.panel),
                    ...(layout.isSheet && sheetListeners),
                  },
                  [
                    layout.handle
                      ? h(
                          "div",
                          {
                            ref: handle,
                            "aria-label": props.panelHandleLabel,
                            ...attributes(layout.handle),
                            onClick: () => setDetent(shell.value.step()),
                            onKeydown: (event: KeyboardEvent) => {
                              const next = shell.value.step(event.key);
                              if (next) event.preventDefault();
                              setDetent(next);
                            },
                          },
                          [
                            h("span", {
                              "aria-hidden": "true",
                              class: MAP_SHELL_GRIP_CLASS,
                            }),
                          ],
                        )
                      : null,
                    panelHeader.draws.value
                      ? h(
                          "div",
                          {
                            ref: panelHeaderElement,
                            ...attributes(layout.panelHeader),
                          },
                          [panelHeader.box()],
                        )
                      : null,
                    h(
                      "div",
                      {
                        ref: panelContent,
                        ...attributes(layout.panelContent),
                        "aria-label":
                          layout.panelContent.role && props.panelLabel,
                      },
                      [panel.box()],
                    ),
                  ],
                )
              : null,
          ],
        );
      return h(
        KozmosDensityScope,
        { density: "touch", asChild: true },
        { default: () => [shellBox()] },
      );
    };
  },
});
