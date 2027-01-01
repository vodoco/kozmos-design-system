import type { Meta, StoryObj } from "@storybook/vue3";
import {
  computed,
  defineComponent,
  h,
  ref,
  type PropType,
  type VNode,
} from "vue";
import type {
  AdaptiveMapLayoutSnapshot,
  PanelDetent,
} from "@kozmos-ds/product-contracts";
import { Accessibility } from "@kozmos-ds/icons/vue";
// The routes are one set of data, React's stories' own, which names no React:
// the two Storybooks walk the same way.
import {
  english,
  german,
  japanese,
  minutes,
  route,
  type PhoneRoute,
} from "../../../../react/src/components/ManoeuvreCard/NavigationExamples.fixtures";
import {
  KozmosAdaptiveMapShell,
  KozmosButton,
  KozmosFloorSelector,
  KozmosItinerary,
  KozmosManoeuvreCard,
  KozmosMapControlButton,
  KozmosMapStatusPill,
  KozmosRouteProgressRail,
  KozmosRouteSummary,
  KozmosSeparator,
} from "../../index";

/**
 * Vue's navigation screens: the stories React's "Examples/Navigation/Guidance"
 * has, with the same names. The manoeuvre card is in the shell's top slot and
 * the summary in its panel, whose surface is the shell's. test/parity/story-renders.parity.spec.ts draws each in both and
 * holds Vue's render to React's.
 */
const sum = (values: readonly number[]) =>
  values.reduce((total, value) => total + value, 0);
const total = sum(route.steps.map((step) => step.metres));
const LARGE_BUTTON = "h-auto min-h-11 max-w-full whitespace-normal";

/**
 * Where a product puts a route's steps, by the screen the shell is on. Upright
 * on a phone, and on a tablet, the turn opens into them over the map. On a
 * phone on its side (decision 336) and on a desktop (decision 338) they are in
 * the panel, under the summary: pulled up with the sheet on the phone, which
 * is what pressing the turn does there, and always in view on the desktop,
 * which draws no turn (decision 351). A route with no live position has no
 * turn to hold them, so its steps are in the panel on every screen.
 */
function useRouteSteps(initiallyOpen = false, hasTurn = true) {
  const open = ref(initiallyOpen);
  const inPanel = ref(!hasTurn);
  return {
    open,
    /** The turn's own props. */
    turn: () => ({
      expanded: open.value && !inPanel.value,
      onToggle: () => (open.value = !open.value),
    }),
    /** The shell's own props. */
    shell: () => ({
      onLayoutChange: ({
        screen: kind,
        mapBounds,
      }: AdaptiveMapLayoutSnapshot) =>
        (inPanel.value =
          !hasTurn ||
          kind === "desktop" ||
          (kind === "phone" && mapBounds.width > mapBounds.height)),
      ...(inPanel.value
        ? {
            panelDetents: ["collapsed", "large"] as const,
            panelDetent: open.value
              ? ("large" as const)
              : ("collapsed" as const),
            "onUpdate:panelDetent": (detent: PanelDetent) =>
              (open.value = detent === "large"),
          }
        : { panelSizing: "content" as const }),
    }),
    /** The shell's slots, from the summary and the steps. */
    slots: (summary: () => VNode, steps: () => VNode) =>
      inPanel.value
        ? {
            panelHeader: () => h("div", { class: "px-4" }, [summary()]),
            panel: () =>
              h("div", { class: "flex flex-col gap-2 px-4" }, [
                h(KozmosSeparator),
                steps(),
              ]),
          }
        : { panel: () => h("div", { class: "px-4" }, [summary()]) },
  };
}

/**
 * The navigation screen. The buttons below the map simulate the product's
 * updates and are explicitly not navigation UI. It is a walk, so it is a
 * tablet's width at most: a desktop has none (decision 351).
 */
const NavigationExample = defineComponent({
  name: "NavigationExample",
  setup() {
    const index = ref(0);
    const layout = useRouteSteps();
    const legFraction = ref(0);
    const live = ref(true);
    const animate = ref(true);
    const step = computed(() => route.steps[index.value]);
    const rest = computed(() => route.steps.slice(index.value));
    const metres = computed(() => sum(rest.value.map((each) => each.metres)));
    const seconds = computed(() => sum(rest.value.map((each) => each.seconds)));
    const last = computed(() => index.value === route.steps.length - 1);
    const waypoints = route.steps.map((each, i) => ({
      id: each.id,
      position: sum(route.steps.slice(0, i + 1).map((s) => s.metres)) / total,
      type: i === 0 ? ("lift-down" as const) : each.type,
      label: i === 0 ? "Elevator down to First Floor" : each.instruction,
    }));
    const go = (to: number) => {
      index.value = to;
      legFraction.value = 0;
    };

    const rail = () => {
      const start = (total - metres.value) / total;
      const end = start + step.value.metres / total;
      return h(KozmosRouteProgressRail, {
        progress: start + (end - start) * legFraction.value,
        positionMode: live.value ? "live" : "static",
        motion: animate.value ? "directional" : "none",
        valueText: live.value
          ? undefined
          : `Selected section: ${step.value.instruction}`,
        activeLeg: { start, end },
        activeWaypointId: step.value.id,
        appearance: "gradient",
        waypoints,
        type: step.value.type,
        label: `Step ${index.value + 1} of ${route.steps.length}`,
      });
    };
    const itinerary = () =>
      h(KozmosItinerary, {
        origin: route.origin,
        steps: route.steps.map((each, i) => ({
          id: each.id,
          instruction: each.instruction,
          type: each.type,
          current: i === index.value,
        })),
        destination: route.destination,
      });
    const card = () =>
      h(
        KozmosManoeuvreCard,
        {
          type: step.value.type,
          instruction: step.value.instruction,
          detail: `${step.value.metres} m · ${step.value.floor}`,
          ...layout.turn(),
        },
        () => [itinerary()],
      );
    const summary = () =>
      h(
        KozmosRouteSummary,
        {
          "data-navigation-summary": true,
          destination: route.destination,
          durationText: minutes(
            seconds.value - step.value.seconds * legFraction.value,
          ),
          distanceText: `${Math.round(metres.value - step.value.metres * legFraction.value)} m`,
          arrivalText: "Arrive 12:58",
          onEndRoute: () => go(0),
        },
        { progress: () => [rail()] },
      );

    return () => [
      h(
        KozmosAdaptiveMapShell,
        {
          class: "h-[720px]",
          style: { maxWidth: "834px" },
          mapLabel: "Example map",
          panelLabel: "Directions",
          panelSurface: "glass",
          ...layout.shell(),
        },
        {
          map: () => h("div", { class: "h-full w-full bg-muted/40" }),
          topBar: card,
          ...layout.slots(summary, itinerary),
        } as never,
      ),
      h(
        "div",
        {
          class: "flex flex-col gap-3 p-4",
          role: "group",
          "aria-label": "Fixture controls — not product navigation",
        },
        [
          h(
            "p",
            { class: "m-0 text-sm text-muted-foreground" },
            "Fixture controls — simulate distance along a leg and host-confirmed transitions, not live positioning.",
          ),
          h("div", { class: "flex flex-wrap items-center gap-3" }, [
            h(
              KozmosButton,
              {
                variant: "outline",
                "aria-pressed": live.value,
                onClick: () => (live.value = !live.value),
              },
              () => "Live position",
            ),
            h(
              KozmosButton,
              {
                variant: "outline",
                "aria-pressed": animate.value,
                onClick: () => (animate.value = !animate.value),
              },
              () => "Directional motion",
            ),
            h(
              KozmosButton,
              {
                type: "button",
                variant: "outline",
                class: LARGE_BUTTON,
                disabled: index.value === 0,
                onClick: () => go(Math.max(index.value - 1, 0)),
              },
              () => "Previous step",
            ),
            h(
              KozmosButton,
              {
                variant: "outline",
                disabled: legFraction.value === 1,
                onClick: () =>
                  (legFraction.value = Math.min(1, legFraction.value + 0.25)),
              },
              () => "Advance within leg",
            ),
            h(
              KozmosButton,
              {
                type: "button",
                class: "h-auto min-h-11 max-w-full flex-1 whitespace-normal",
                onClick: () => go(last.value ? 0 : index.value + 1),
              },
              () => (last.value ? "Finish" : "Next step"),
            ),
          ]),
        ],
      ),
    ];
  },
});

/**
 * The navigation screen, on a 390 phone unless told, in the visitor's
 * language: the card in the shell's top slot, grown to the whole instruction,
 * over the summary in the sheet at the map's foot. On a desktop there is no
 * live position and no card: the steps are in the panel, under the summary.
 */
const PhoneNavigation = defineComponent({
  name: "PhoneNavigation",
  props: {
    route: { type: Object as PropType<PhoneRoute>, required: true },
    initiallyExpanded: { type: Boolean, default: false },
    /** A route notice in the status slot, between the corners (GAP-338). */
    notice: { type: String, default: undefined },
    /** Whether the app knows where the visitor is, and so which turn is next. */
    located: { type: Boolean, default: true },
    /** The screen's size. */
    width: { type: Number, default: 390 },
    height: { type: Number, default: 844 },
  },
  setup(props) {
    const layout = useRouteSteps(props.initiallyExpanded, props.located);
    const phone = props.route;
    const { labels, legMetres, routeMetres } = phone;
    const step = phone.steps[phone.current];
    const itinerary = () =>
      h(KozmosItinerary, {
        origin: phone.origin,
        steps: phone.steps.map((each, i) => ({
          ...each,
          current: props.located && i === phone.current,
        })),
        destination: phone.destination,
        originLabel: labels.from,
        destinationLabel: labels.to,
        label: labels.itinerary,
        // A route that is read can be asked for again, from or to another place.
        ...(props.located
          ? {}
          : {
              onEditOrigin: () => undefined,
              onEditDestination: () => undefined,
            }),
      });
    const card = () =>
      h(
        KozmosManoeuvreCard,
        {
          type: step.type,
          instruction: step.instruction,
          detail: phone.detail,
          manoeuvreLabel: labels.manoeuvre,
          expandLabel: labels.showItinerary,
          collapseLabel: labels.hideItinerary,
          itineraryLabel: labels.itinerary,
          ...layout.turn(),
        },
        () => [itinerary()],
      );
    const rail = () =>
      h(KozmosRouteProgressRail, {
        // With no live position, a route nobody has started.
        ...(props.located
          ? {
              progress: phone.travelledMetres / routeMetres,
              activeLeg: {
                start: legMetres.start / routeMetres,
                end: legMetres.end / routeMetres,
              },
              activeWaypointId: step.id,
              motion: "directional" as const,
              appearance: "gradient" as const,
            }
          : { progress: 0 }),
        waypoints: [
          {
            id: step.id,
            position: legMetres.end / routeMetres,
            type: step.type,
            label: step.instruction,
          },
          {
            id: "destination",
            position: 1,
            type: "destination",
            label: phone.destination,
          },
        ],
        type: props.located ? step.type : "walking",
        label: props.located ? phone.progress : labels.panel,
      });
    const summary = () =>
      h(
        KozmosRouteSummary,
        {
          "data-navigation-summary": true,
          destination: phone.destination,
          durationText: phone.duration,
          distanceText: phone.distance,
          ...(props.located
            ? {
                arrivalText: phone.arrival,
                endLabel: labels.end,
                onEndRoute: () => (layout.open.value = false),
              }
            : { onClose: () => undefined }),
        },
        { progress: () => [rail()] },
      );
    const status = {
      status: () =>
        h(KozmosMapStatusPill, { tone: "info" }, () => props.notice),
    };
    // While a route is shown the bottom-start corner is step-free alone, and
    // the end the floors (decision 233's screen).
    const corners = {
      controlsBottomStart: () =>
        h(
          KozmosMapControlButton,
          { label: "Step-free" },
          { icon: () => h(Accessibility, { class: "h-5 w-5" }) },
        ),
      controlsBottomEnd: () =>
        h(KozmosFloorSelector, {
          floors: ["2", "1", "G"],
          selectedFloor: "G",
          variant: "collapsible",
        }),
    };
    return () =>
      h("div", { lang: phone.lang }, [
        h(
          KozmosAdaptiveMapShell,
          {
            style: {
              width: `${props.width}px`,
              height: `${props.height}px`,
              maxWidth: "100%",
            },
            mapLabel: labels.map,
            panelLabel: labels.panel,
            panelSurface: "glass",
            ...layout.shell(),
          },
          {
            ...(props.notice ? status : {}),
            ...(props.notice || !props.located ? corners : {}),
            map: () => h("div", { class: "h-full w-full bg-muted/40" }),
            ...(props.located ? { topBar: card } : {}),
            ...layout.slots(summary, itinerary),
          } as never,
        ),
      ]);
  },
});

const meta: Meta = {
  title: "Vue/Examples/Navigation/Guidance",
  component: NavigationExample,
  parameters: { layout: "fullscreen" },
  render: () => NavigationExample,
};

export default meta;
type Story = StoryObj;

const phone = (props: InstanceType<typeof PhoneNavigation>["$props"]) => ({
  setup: () => () => h(PhoneNavigation, props),
});

export const Directions: Story = {};

/** US1-Escalator on a 390 phone: the level, "Level 1", is on the card. */
export const PhoneEnglish: Story = {
  name: "Phone: the whole instruction, English",
  render: () => phone({ route: english }),
};

/**
 * US3-EC3 on a 390 phone: a route notice in the status slot, between
 * step-free and the floors, under the manoeuvre card (GAP-338).
 */
export const PhoneEnglishNotice: Story = {
  name: "Phone: a route notice, English",
  render: () =>
    phone({
      route: english,
      notice: "Phone Pod 2.14 might be unavailable now. You can keep going.",
    }),
};

const notice = "Phone Pod 2.14 might be unavailable now. You can keep going.";

/**
 * The same walk on a phone on its side, 874 by 402 (decision 336): the summary
 * in the sheet at the map's start, the turn over it, and the map beside both.
 */
export const OnAPhoneOnItsSide: Story = {
  name: "Phone on its side: a route notice",
  render: () => phone({ route: english, notice, width: 874, height: 402 }),
};

/** Every step, pulled up over the turn, which they stand for. */
export const OnAPhoneOnItsSideSteps: Story = {
  name: "Phone on its side: every step",
  render: () =>
    phone({
      route: english,
      notice,
      initiallyExpanded: true,
      width: 874,
      height: 402,
    }),
};

/**
 * And on an upright tablet, 834 by 1210 (decision 337): the turn and the
 * summary in the middle, each as wide as a phone's.
 */
export const OnATabletUpright: Story = {
  name: "Tablet, upright: a route notice",
  render: () => phone({ route: english, notice, width: 834, height: 1210 }),
};

/**
 * And on a desktop (decisions 338 and 351): no live position, so no turn to say
 * and no walk to end. The destination and its close stay, and the steps scroll
 * under them, with a Change for where the route starts and ends.
 */
export const OnADesktop: Story = {
  name: "Desktop: no live position",
  render: () =>
    phone({ route: english, located: false, width: 1280, height: 720 }),
};

/** US1-DE-Turn on a 390 phone: the turn, "rechts ab", is on the card. */
export const PhoneGerman: Story = {
  name: "Phone: the whole instruction, German",
  render: () => phone({ route: german }),
};

/** US1-JA-Turn on a 390 phone: three lines of Japanese, all of them shown. */
export const PhoneJapanese: Story = {
  name: "Phone: the whole instruction, Japanese",
  render: () => phone({ route: japanese }),
};

/**
 * US1-DE-List on a 390 phone: the German itinerary is taller than the open
 * card's cap, so it scrolls in a group the keyboard reaches (GAP-100).
 */
export const PhoneGermanItinerary: Story = {
  name: "Phone: the German itinerary, scrolling",
  render: () => phone({ route: german, initiallyExpanded: true }),
};
