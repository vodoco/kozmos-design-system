import React from "react";
import { NavigationPointer01 } from "@kozmos-ds/icons";
import type { RouteOptionPresentation } from "@kozmos-ds/product-contracts";
import { AICompanionPanel } from "../src/components/AICompanionPanel/AICompanionPanel";
import {
  AIInputBar,
  type AIVoiceState,
} from "../src/components/AIInputBar/AIInputBar";
import { AIMessage } from "../src/components/AIMessage/AIMessage";
import { AIMessageList } from "../src/components/AIMessageList/AIMessageList";
import { AISearchButton } from "../src/components/AISearchButton/AISearchButton";
import { ArrivalPanel } from "../src/components/ArrivalPanel/ArrivalPanel";
import { DirectionStep } from "../src/components/DirectionStep/DirectionStep";
import { DynamicIsland } from "../src/components/DynamicIsland/DynamicIsland";
import { FeedbackCard } from "../src/components/FeedbackCard/FeedbackCard";
import { Itinerary } from "../src/components/Itinerary/Itinerary";
import { ManoeuvreCard } from "../src/components/ManoeuvreCard/ManoeuvreCard";
import { RouteLocationField } from "../src/components/RouteLocationField/RouteLocationField";
import { RouteOptionCard } from "../src/components/RouteOptionCard/RouteOptionCard";
import { RoutePreviewPanel } from "../src/components/RoutePreviewPanel/RoutePreviewPanel";
import { RouteProgressRail } from "../src/components/RouteProgressRail/RouteProgressRail";
import { RouteSetupPanel } from "../src/components/RouteSetupPanel/RouteSetupPanel";
import { RouteSummary } from "../src/components/RouteSummary/RouteSummary";
import { RoutingInputGroup } from "../src/components/RoutingInputGroup/RoutingInputGroup";
import { ThemeProvider } from "../src/components/ThemeProvider/ThemeProvider";
import { UserMessage } from "../src/components/UserMessage/UserMessage";
import {
  WayfindingCard,
  WayfindingInputRow,
} from "../src/components/WayfindingCard/WayfindingCard";

type Theme = "light" | "dark";
type Dir = "ltr" | "rtl";
type Tokens = Record<string, string>;

const nothing = () => {};

const summary = (state: string) => {
  if (state === "navigation")
    return (
      <RouteSummary
        destination="Gate 12"
        locationText="Level 1"
        durationText="6 min"
        distanceText="420 m"
        arrivalText="14:06"
        onEndRoute={nothing}
      />
    );
  return (
    <RouteSummary
      etaText="6 min"
      distanceText="420 m"
      // An app's own mark, at a size of its own: the card sizes it.
      transportModeIcon={
        state === "no symbol" ? undefined : (
          <NavigationPointer01 className="h-5 w-5" />
        )
      }
      state={state === "start" ? "preview" : "active"}
      onEndRoute={state === "end" ? nothing : undefined}
      onStartNavigation={state === "start" ? nothing : undefined}
      startNavigationLabel="Start"
    />
  );
};

const lift = { id: "l", type: "lift-up", label: "Lift" } as const;
const turn = { id: "t", position: 0.8, type: "right", label: "Turn" } as const;

const rail = (state: string) => (
  <RouteProgressRail
    progress={state === "no position" ? null : 0.3}
    type="right"
    label="Route"
    showCompletedTrack={state === "done"}
    waypoints={[{ ...lift, position: 0.75 }]}
  />
);

const track = (state: string) => (
  <RouteProgressRail
    progress={state === "still" ? null : 0.3}
    activeLeg={{ start: 0, end: 0.6 }}
    positionMode={state === "still" ? "static" : "live"}
    type="straight"
    label="Route"
    traveller={state === "wheelchair" ? "wheelchair" : "walking"}
    waypoints={[{ ...lift, position: 0.6 }, turn]}
  />
);

const itinerary = () => (
  <Itinerary
    origin="Entrance"
    destination="Gate 12"
    steps={[
      { id: "1", instruction: "Go on", type: "straight", distance: "40 m" },
      { id: "2", instruction: "Lift up", type: "lift-up", current: true },
    ]}
    onEditOrigin={nothing}
  />
);

const manoeuvre = (state: string) => (
  <div style={{ width: state.startsWith("compact") ? 336 : undefined }}>
    <ManoeuvreCard
      type="right"
      instruction="Turn right"
      detail="40 m"
      expanded={state.startsWith("open")}
      onToggle={nothing}
      appearance={state.endsWith("on the surface") ? "background" : undefined}
    >
      {itinerary()}
    </ManoeuvreCard>
  </div>
);

const step = (state: string) => (
  <DirectionStep
    type="left"
    instruction="Turn left"
    distance={state === "one line" ? undefined : "40 m"}
  />
);

const option: RouteOptionPresentation = {
  id: "quickest",
  preference: "quickest",
  label: "Quickest",
  durationSeconds: 240,
  durationLabel: "4 min",
  distanceMetres: 250,
  distanceLabel: "250 m",
  available: true,
  selected: false,
};

const optionCard = (state: string) => (
  <RouteOptionCard
    option={{
      ...option,
      selected: state.startsWith("chosen"),
      available: !state.endsWith("unavailable"),
      warning: state.startsWith("warning") ? "A lift is shut" : undefined,
    }}
    onSelect={nothing}
  />
);

const preview = (state: string) => {
  const status = (
    {
      waiting: "calculating",
      failed: "error",
      "no route": "no-route",
    } as const
  )[state];
  return (
    <RoutePreviewPanel
      destinationName="Gate 12"
      options={
        status
          ? []
          : [
              { ...option, selected: state !== "none chosen" },
              { ...option, id: "other", label: "Quiet" },
            ]
      }
      status={status ?? "ready"}
      statusContent={status && "One moment"}
      alert={status ? undefined : "A lift is shut"}
      optionsCountLabel="2 routes"
      onOptionSelect={nothing}
      onBack={nothing}
      onContinue={nothing}
      backLabel="Back"
      continueLabel="Go"
    />
  );
};

const place = { value: "gate", label: "Gate 12", description: "Level 1" };

const locationField = (state: string) => {
  const chosen = state.startsWith("chosen");
  const query = ["query", "query, cancel", "failed", "open"].includes(state)
    ? "ga"
    : "";
  return (
    <RouteLocationField
      label="From"
      location={chosen ? place : null}
      onEdit={state === "chosen, change" ? nothing : undefined}
      onCancelEdit={state === "query, cancel" ? nothing : undefined}
      disabled={state.endsWith("disabled")}
      query={query}
      options={[place]}
      status={state === "failed" ? "error" : "idle"}
      statusText={state === "failed" ? "Try again" : undefined}
      currentPosition={{ value: "me", label: "Here" }}
      onChooseMap={nothing}
      onQueryChange={nothing}
      onSelect={nothing}
      onClear={nothing}
    />
  );
};

const setup = (state: string) => (
  <RouteSetupPanel
    ready={state !== "not ready"}
    pending={state === "waiting"}
    presentation="standalone"
    title="Set up"
    description="Choose a start."
    continueLabel="Go"
    onContinue={nothing}
    onClose={nothing}
  >
    <div style={{ height: 40 }} />
  </RouteSetupPanel>
);

const arrival = (state: string) => (
  <ArrivalPanel
    presentation="standalone"
    destination="Gate 12"
    locationText="Level 1"
    message="Boarding soon."
    actualDurationText="6 min"
    actualDistanceText="420 m"
    durationLabel="Time"
    distanceLabel="Distance"
    pending={state === "waiting"}
    onDone={nothing}
  />
);

const wayfinding = (state: string) => (
  <WayfindingCard
    title="Route"
    onClose={state === "no close" ? undefined : nothing}
  >
    <WayfindingInputRow
      originValue="Entrance"
      destinationValue="Gate 12"
      onSwap={nothing}
    />
  </WayfindingCard>
);

const routing = (state: string) => (
  <RoutingInputGroup
    points={[
      { id: "a", value: "Entrance" },
      ...(state === "three points" ? [{ id: "b", value: "Café" }] : []),
      { id: "c", value: "Gate 12" },
    ]}
    onPointChange={nothing}
    onSwap={nothing}
    onAddPoint={nothing}
    onRemovePoint={nothing}
  />
);

const feedback = (state: string) => (
  <FeedbackCard
    title="How was it?"
    description="Tell us."
    submitLabel="Send"
    submittingLabel="Sending"
    successMessage="Thank you"
    isSubmitting={state === "waiting"}
  />
);

const island = (state: string, tokens?: Tokens) => (
  // The island is fixed to the window's top: this is its window.
  <div style={{ transform: "translateZ(0)", height: 180 }}>
    <DynamicIsland
      islandState={state as "compact" | "minimal" | "expanded"}
      compactLeading={<span>Gate 12</span>}
      compactTrailing={<span>6 min</span>}
      minimalContent={<span>6</span>}
      expandedContent={<div style={{ height: 100 }}>Turn right</div>}
      // Its own dark theme is inside the page's, so a role is set on it.
      style={tokens as React.CSSProperties}
    />
  </div>
);

const reply = (state: string) =>
  state === "waiting" ? (
    <AIMessage status="streaming" activity="On it" />
  ) : state === "failed" ? (
    <AIMessage status="timedOut" timedOutLabel="No reply" />
  ) : (
    <AIMessage>
      {state === "long"
        ? "The nearest one is on Level 1, beside the gate and the lifts, two minutes from here."
        : // No full stop: right to left it is a piece of its own, and WebKit
          // measures the line without the kerning it then loses.
          "Two minutes"}
    </AIMessage>
  );

const question = (state: string) => (
  <UserMessage>
    {state === "long"
      ? "And is there step-free access to it from the east entrance, near the lifts by the gate?"
      : "Where is it?"}
  </UserMessage>
);

const bar = (state: string) => (
  <AIInputBar
    value={state === "written" ? "Where is it?" : ""}
    onValueChange={nothing}
    onSubmit={nothing}
    disabled={state === "disabled"}
    onVoiceStart={nothing}
    onVoiceEnd={nothing}
    voiceState={
      (
        [
          "connecting",
          "listening",
          "speaking",
          "unavailable",
        ] as readonly string[]
      ).includes(state)
        ? (state as AIVoiceState)
        : state === "failed"
          ? "error"
          : "idle"
    }
  />
);

const assistant = () => (
  <div style={{ height: 300 }}>
    <AICompanionPanel
      open
      title="Assistant"
      onClose={nothing}
      banner={<div style={{ height: 40 }} />}
    >
      <div />
    </AICompanionPanel>
  </div>
);

/** A thread the reader has left the end of, and what then arrives below. */
function Thread({ news }: { news: boolean }) {
  const [turns, setTurns] = React.useState(6);
  React.useEffect(() => {
    if (!news) return;
    const arrives = window.setTimeout(() => setTurns(7), 100);
    return () => window.clearTimeout(arrives);
  }, [news]);
  return (
    <div style={{ display: "flex", height: 240 }}>
      <AIMessageList followLatest={false}>
        {Array.from({ length: turns }, (_, index) => (
          <AIMessage key={index}>Turn {index + 1}</AIMessage>
        ))}
      </AIMessageList>
    </div>
  );
}

const ask = (state: string) => (
  <AISearchButton disabled={state === "disabled"} />
);

/** Each part of the table, by the first words of its name there. */
const DRAW: Record<
  string,
  (state: string, tokens?: Tokens) => React.ReactNode
> = {
  RouteSummary: summary,
  RouteProgressRail: rail,
  "RouteProgressRail route": track,
  Itinerary: itinerary,
  ManoeuvreCard: manoeuvre,
  DirectionStep: step,
  RouteOptionCard: optionCard,
  RoutePreviewPanel: preview,
  // As wide as the phone: narrower, two ways share the row (GAP-653).
  "RoutePreviewPanel option": (state) => (
    <div style={{ width: "100vw", marginInline: "calc(50% - 50vw)" }}>
      {preview(state)}
    </div>
  ),
  RouteLocationField: locationField,
  RouteSetupPanel: setup,
  ArrivalPanel: arrival,
  WayfindingCard: wayfinding,
  RoutingInputGroup: routing,
  FeedbackCard: feedback,
  DynamicIsland: island,
  AIMessage: reply,
  UserMessage: question,
  AIInputBar: bar,
  AICompanionPanel: assistant,
  AIMessageList: (state) => <Thread news={state === "news"} />,
  AISearchButton: ask,
};

export function RouteLook({
  part,
  state,
  theme,
  tokens,
  dir,
}: {
  part: string;
  state: string;
  theme: Theme;
  tokens?: Tokens;
  dir?: Dir;
}) {
  // The longest name that starts the row's: "RouteProgressRail route end".
  const name = Object.keys(DRAW)
    .filter((one) => part === one || part.startsWith(`${one} `))
    .sort((a, b) => b.length - a.length)[0];
  return (
    <ThemeProvider theme={theme} tokens={tokens as never} dir={dir}>
      <div
        data-testid="look"
        style={{
          padding: 16,
          background: "var(--primitives-colors-background-0)",
        }}
      >
        {DRAW[name](state, tokens)}
      </div>
    </ThemeProvider>
  );
}
