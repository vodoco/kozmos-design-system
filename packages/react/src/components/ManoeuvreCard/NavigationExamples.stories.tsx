import React from "react";
import type { Meta, StoryObj } from "@storybook/react";
import { expect, waitFor } from "@storybook/test";
import { Accessibility } from "@kozmos-ds/icons";
import {
  AdaptiveMapShell,
  type AdaptiveMapLayoutSnapshot,
  type AdaptiveMapShellProps,
} from "../AdaptiveMapShell";
import { FloorSelector } from "../FloorSelector";
import { MapControlButton } from "../MapControlButton";
import { MapStatusPill } from "../MapStatusPill";
import { Button } from "../Button";
import { Itinerary, type ItineraryStep } from "../Itinerary";
import { Separator } from "../Separator";
import { ManoeuvreCard } from "./ManoeuvreCard";
import { RouteProgressRail } from "../RouteProgressRail";
import { RouteSummary } from "../RouteSummary";
import {
  english,
  german,
  japanese,
  minutes,
  route,
  type PhoneRoute,
} from "./NavigationExamples.fixtures";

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
  const [open, setOpen] = React.useState(initiallyOpen);
  const [inPanel, setInPanel] = React.useState(!hasTurn);
  return {
    setOpen,
    /** The turn's own props. */
    turn: {
      expanded: open && !inPanel,
      onToggle: () => setOpen((value) => !value),
    },
    /** The shell's, from the summary and the steps. */
    shell: (
      summary: React.ReactNode,
      steps: React.ReactNode,
    ): Partial<AdaptiveMapShellProps> => ({
      onLayoutChange: ({
        screen: kind,
        mapBounds,
      }: AdaptiveMapLayoutSnapshot) =>
        setInPanel(
          !hasTurn ||
            kind === "desktop" ||
            (kind === "phone" && mapBounds.width > mapBounds.height),
        ),
      ...(inPanel
        ? {
            panelHeader: <div className="px-4">{summary}</div>,
            panel: (
              <div className="flex flex-col gap-2 px-4">
                <Separator />
                {steps}
              </div>
            ),
            panelDetents: ["collapsed", "large"],
            panelDetent: open ? "large" : "collapsed",
            onPanelDetentChange: (detent) => setOpen(detent === "large"),
          }
        : {
            panel: <div className="px-4">{summary}</div>,
            panelSizing: "content",
          }),
    }),
  };
}

/**
 * The navigation screen: the manoeuvre card in the shell's top slot and the
 * summary in its panel, whose surface is the shell's. The buttons below the
 * map simulate host updates and are explicitly not navigation UI. It is a walk,
 * so it is a tablet's width at most: a desktop has none (decision 351).
 */
function NavigationExample() {
  const [index, setIndex] = React.useState(0);
  const layout = useRouteSteps();
  const [legFraction, setLegFraction] = React.useState(0);
  const [live, setLive] = React.useState(true);
  const [animate, setAnimate] = React.useState(true);
  const step = route.steps[index];
  const total = route.steps.reduce((sum, s) => sum + s.metres, 0);
  const rest = route.steps.slice(index);
  const remainingMetres = rest.reduce((sum, s) => sum + s.metres, 0);
  const remainingSeconds = rest.reduce((sum, s) => sum + s.seconds, 0);
  const legStart = (total - remainingMetres) / total;
  const legEnd = legStart + step.metres / total;
  const position = legStart + (legEnd - legStart) * legFraction;
  const transitions = route.steps.map((s, i) => ({
    id: s.id,
    position:
      route.steps.slice(0, i + 1).reduce((sum, part) => sum + part.metres, 0) /
      total,
    type: i === 0 ? ("lift-down" as const) : s.type,
    label: i === 0 ? "Elevator down to First Floor" : s.instruction,
  }));
  const steps: ItineraryStep[] = route.steps.map((s, i) => ({
    id: s.id,
    instruction: s.instruction,
    type: s.type,
    current: i === index,
  }));
  const last = index === route.steps.length - 1;
  const itinerary = (
    <Itinerary
      origin={route.origin}
      steps={steps}
      destination={route.destination}
    />
  );
  return (
    <>
      <AdaptiveMapShell
        className="h-[720px]"
        style={{ maxWidth: 834 }}
        mapLabel="Example map"
        map={<div className="h-full w-full bg-muted/40" />}
        panelLabel="Directions"
        panelSurface="glass"
        topBar={
          <ManoeuvreCard
            type={step.type}
            instruction={step.instruction}
            detail={`${step.metres} m · ${step.floor}`}
            {...layout.turn}
          >
            {itinerary}
          </ManoeuvreCard>
        }
        {...layout.shell(
          <RouteSummary
            data-navigation-summary
            destination={route.destination}
            durationText={minutes(
              remainingSeconds - step.seconds * legFraction,
            )}
            distanceText={`${Math.round(remainingMetres - step.metres * legFraction)} m`}
            arrivalText="Arrive 12:58"
            onEndRoute={() => {
              setIndex(0);
              setLegFraction(0);
            }}
            progress={
              <RouteProgressRail
                progress={position}
                positionMode={live ? "live" : "static"}
                motion={animate ? "directional" : "none"}
                valueText={
                  live ? undefined : `Selected section: ${step.instruction}`
                }
                activeLeg={{ start: legStart, end: legEnd }}
                activeWaypointId={step.id}
                appearance="gradient"
                waypoints={transitions}
                type={step.type}
                label={`Step ${index + 1} of ${route.steps.length}`}
              />
            }
          />,
          itinerary,
        )}
      />
      <div
        className="flex flex-col gap-3 p-4"
        role="group"
        aria-label="Fixture controls — not product navigation"
      >
        <p className="m-0 text-sm text-muted-foreground">
          Fixture controls — simulate distance along a leg and host-confirmed
          transitions, not live positioning.
        </p>
        <div className="flex flex-wrap items-center gap-3">
          <Button
            variant="outline"
            aria-pressed={live}
            onClick={() => setLive((value) => !value)}
          >
            Live position
          </Button>
          <Button
            variant="outline"
            aria-pressed={animate}
            onClick={() => setAnimate((value) => !value)}
          >
            Directional motion
          </Button>
          <Button
            type="button"
            variant="outline"
            className="h-auto min-h-11 max-w-full whitespace-normal"
            disabled={index === 0}
            onClick={() => {
              setIndex((i) => Math.max(i - 1, 0));
              setLegFraction(0);
            }}
          >
            Previous step
          </Button>
          <Button
            variant="outline"
            onClick={() => setLegFraction((value) => Math.min(1, value + 0.25))}
            disabled={legFraction === 1}
          >
            Advance within leg
          </Button>
          <Button
            type="button"
            className="h-auto min-h-11 max-w-full flex-1 whitespace-normal"
            onClick={() => {
              setIndex((i) => (last ? 0 : i + 1));
              setLegFraction(0);
            }}
          >
            {last ? "Finish" : "Next step"}
          </Button>
        </div>
      </div>
    </>
  );
}

/**
 * The navigation screen, on a 390 phone unless told, in the visitor's
 * language: the card in the shell's top slot, grown to the whole instruction,
 * over the summary in the sheet at the map's foot. On a desktop there is no
 * live position and no card: the steps are in the panel, under the summary.
 */
function PhoneNavigation({
  route: phone,
  initiallyExpanded = false,
  notice,
  located = true,
  width = 390,
  height = 844,
}: {
  route: PhoneRoute;
  initiallyExpanded?: boolean;
  /** A route notice in the status slot, between the corners (GAP-338). */
  notice?: string;
  /** Whether the app knows where the visitor is, and so which turn is next. */
  located?: boolean;
  /** The screen's size. */
  width?: number;
  height?: number;
}) {
  const layout = useRouteSteps(initiallyExpanded, located);
  const step = phone.steps[phone.current];
  const { labels } = phone;
  const itinerary = (
    <Itinerary
      origin={phone.origin}
      steps={phone.steps.map((s, i) => ({
        ...s,
        current: located && i === phone.current,
      }))}
      destination={phone.destination}
      originLabel={labels.from}
      destinationLabel={labels.to}
      label={labels.itinerary}
      // A route that is read can be asked for again, from or to another place.
      {...(located
        ? {}
        : {
            onEditOrigin: () => undefined,
            onEditDestination: () => undefined,
          })}
    />
  );
  return (
    <div lang={phone.lang}>
      <AdaptiveMapShell
        style={{ width, height, maxWidth: "100%" }}
        {...(notice && {
          status: <MapStatusPill tone="info">{notice}</MapStatusPill>,
        })}
        {...(notice || !located
          ? {
              // While a route is shown the bottom-start corner is step-free
              // alone, and the end the floors (decision 233's screen).
              controlsBottomStart: (
                <MapControlButton
                  icon={<Accessibility className="h-5 w-5" />}
                  label="Step-free"
                  onClick={() => undefined}
                />
              ),
              controlsBottomEnd: (
                <FloorSelector
                  floors={["2", "1", "G"]}
                  selectedFloor="G"
                  variant="collapsible"
                  onFloorSelect={() => undefined}
                />
              ),
            }
          : {})}
        mapLabel={labels.map}
        map={<div className="h-full w-full bg-muted/40" />}
        panelLabel={labels.panel}
        panelSurface="glass"
        topBar={
          located && (
            <ManoeuvreCard
              type={step.type}
              instruction={step.instruction}
              detail={phone.detail}
              manoeuvreLabel={labels.manoeuvre}
              expandLabel={labels.showItinerary}
              collapseLabel={labels.hideItinerary}
              itineraryLabel={labels.itinerary}
              {...layout.turn}
            >
              {itinerary}
            </ManoeuvreCard>
          )
        }
        {...layout.shell(
          <RouteSummary
            data-navigation-summary
            destination={phone.destination}
            durationText={phone.duration}
            distanceText={phone.distance}
            {...(located
              ? {
                  arrivalText: phone.arrival,
                  endLabel: labels.end,
                  onEndRoute: () => layout.setOpen(false),
                }
              : { onClose: () => undefined })}
            progress={
              <RouteProgressRail
                // With no live position, a route nobody has started.
                {...(located
                  ? {
                      progress: phone.travelledMetres / phone.routeMetres,
                      activeLeg: {
                        start: phone.legMetres.start / phone.routeMetres,
                        end: phone.legMetres.end / phone.routeMetres,
                      },
                      activeWaypointId: step.id,
                      motion: "directional",
                      appearance: "gradient",
                    }
                  : { progress: 0 })}
                waypoints={[
                  {
                    id: step.id,
                    position: phone.legMetres.end / phone.routeMetres,
                    type: step.type,
                    label: step.instruction,
                  },
                  {
                    id: "destination",
                    position: 1,
                    type: "destination",
                    label: phone.destination,
                  },
                ]}
                type={located ? step.type : "walking"}
                label={located ? phone.progress : labels.panel}
              />
            }
          />,
          itinerary,
        )}
      />
    </div>
  );
}

const meta = {
  id: "examples-navigation",
  title: "Examples/Navigation/Guidance",
  component: NavigationExample,
  parameters: { layout: "fullscreen" },
  play: async ({ canvasElement }) => {
    // The shell owns the first 16px. A consumer's former p-4 wrapper must not
    // double it; measure the real composition, not a class name.
    await waitFor(() => {
      const panel = canvasElement.querySelector("aside");
      const summary = canvasElement.querySelector("[data-navigation-summary]");
      expect(panel).not.toBeNull();
      expect(summary).not.toBeNull();
      const gap =
        summary!.getBoundingClientRect().top -
        panel!.getBoundingClientRect().top -
        panel!.clientTop;
      expect(Math.abs(gap - 16)).toBeLessThanOrEqual(1);
    });
  },
} satisfies Meta<typeof NavigationExample>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Directions: Story = {};

/** US1-Escalator on a 390 phone: the level, "Level 1", is on the card. */
export const PhoneEnglish: Story = {
  name: "Phone: the whole instruction, English",
  render: () => <PhoneNavigation route={english} />,
};

/**
 * US3-EC3 on a 390 phone: a route notice in the status slot, between
 * step-free and the floors, under the manoeuvre card (GAP-338).
 */
export const PhoneEnglishNotice: Story = {
  name: "Phone: a route notice, English",
  render: () => (
    <PhoneNavigation
      route={english}
      notice="Phone Pod 2.14 might be unavailable now. You can keep going."
    />
  ),
};

const notice = "Phone Pod 2.14 might be unavailable now. You can keep going.";

/**
 * The same walk on a phone on its side, 874 by 402 (decision 336): the summary
 * in the sheet at the map's start, the turn over it, and the map beside both.
 */
export const OnAPhoneOnItsSide: Story = {
  name: "Phone on its side: a route notice",
  render: () => (
    <PhoneNavigation route={english} notice={notice} width={874} height={402} />
  ),
};

/** Every step, pulled up over the turn, which they stand for. */
export const OnAPhoneOnItsSideSteps: Story = {
  name: "Phone on its side: every step",
  render: () => (
    <PhoneNavigation
      route={english}
      notice={notice}
      initiallyExpanded
      width={874}
      height={402}
    />
  ),
};

/**
 * And on an upright tablet, 834 by 1210 (decision 337): the turn and the
 * summary in the middle, each as wide as a phone's.
 */
export const OnATabletUpright: Story = {
  name: "Tablet, upright: a route notice",
  render: () => (
    <PhoneNavigation
      route={english}
      notice={notice}
      width={834}
      height={1210}
    />
  ),
};

/**
 * And on a desktop (decisions 338 and 351): no live position, so no turn to say
 * and no walk to end. The destination and its close stay, and the steps scroll
 * under them, with a Change for where the route starts and ends.
 */
export const OnADesktop: Story = {
  name: "Desktop: no live position",
  render: () => (
    <PhoneNavigation
      route={english}
      located={false}
      width={1280}
      height={720}
    />
  ),
};

/** US1-DE-Turn on a 390 phone: the turn, "rechts ab", is on the card. */
export const PhoneGerman: Story = {
  name: "Phone: the whole instruction, German",
  render: () => <PhoneNavigation route={german} />,
};

/** US1-JA-Turn on a 390 phone: three lines of Japanese, all of them shown. */
export const PhoneJapanese: Story = {
  name: "Phone: the whole instruction, Japanese",
  render: () => <PhoneNavigation route={japanese} />,
};

/**
 * US1-DE-List on a 390 phone: the German itinerary is taller than the open
 * card's cap, so it scrolls in a group the keyboard reaches (GAP-100).
 */
export const PhoneGermanItinerary: Story = {
  name: "Phone: the German itinerary, scrolling",
  render: () => <PhoneNavigation route={german} initiallyExpanded />,
};
