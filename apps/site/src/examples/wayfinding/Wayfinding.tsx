import "./Wayfinding.css";
import { useState } from "react";
import {
  AdaptiveMapShell,
  Box,
  Button,
  FeedbackCard,
  FloorSelector,
  Itinerary,
  LocationPin,
  ManoeuvreCard,
  MapAttribution,
  MapControlsGroup,
  MapInfo,
  MapView,
  NavigationAnnouncer,
  POIResultList,
  RoutePreviewPanel,
  RouteProgressRail,
  RouteSummary,
  RoutingInputGroup,
  Stack,
  Text,
  UserLocationMarker,
  type RoutePoint,
} from "@kozmos-ds/react";
import type { UserLocationState } from "@kozmos-ds/product-contracts";
import { useFocusOnChange } from "../focus";
import {
  locationStateLabel,
  mapCredits,
  mapInformation,
  nextLocationState,
  venueName,
} from "../venue-explorer/data";
import {
  arrivalTime,
  dotsOn,
  entrance,
  floorLabel,
  floors,
  headingBetween,
  places,
  routesTo,
  secondsFor,
  type Preference,
} from "./data";

type Stage = "plan" | "preview" | "navigating" | "arrived";

const ground = floors[floors.length - 1].id;

const panelLabels: Record<Stage, string> = {
  plan: "Where to",
  preview: "Route options",
  navigating: "Navigation",
  arrived: "Arrived",
};

function matches(name: string, query: string) {
  return name.toLowerCase().includes(query.trim().toLowerCase());
}

export default function Wayfinding() {
  const [stage, setStage] = useState<Stage>("plan");
  const [query, setQuery] = useState("");
  const [destinationId, setDestinationId] = useState<string>();
  const [routeId, setRouteId] = useState("quickest");
  const [stepIndex, setStepIndex] = useState(0);
  const [floorId, setFloorId] = useState(ground);
  const [expanded, setExpanded] = useState(false);
  // A desktop has no live position: no marker, no location control and no walk.
  // Its route is read, every step in the panel, and another destination is a
  // Change away (decisions 338 and 351).
  const [desktop, setDesktop] = useState(false);
  const [note, setNote] = useState<string>();
  const [locationState, setLocationState] = useState<UserLocationState>("off");
  const [informationOpen, setInformationOpen] = useState(false);

  const destination = places.find((place) => place.poi.id === destinationId);
  const routes = destination ? routesTo(destination) : [];
  const route =
    routes.find((entry) => entry.option.id === routeId) ?? routes[0];
  const steps = route?.steps ?? [];
  const preference: Preference =
    route?.option.preference === "step-free" ? "step-free" : "quickest";

  // Walking: the marker stands where the last step ended and faces the next.
  const navigating = stage === "navigating";
  const walking = navigating && !desktop;
  const arrived = stage === "arrived";
  const current = steps[Math.min(stepIndex, steps.length - 1)];
  const standing =
    stepIndex === 0 || !steps[stepIndex - 1]
      ? { point: entrance, floorId: ground }
      : steps[stepIndex - 1];
  const marker = arrived && current ? current : standing;
  const heading = current ? headingBetween(marker.point, current.point) : 0;
  const remaining = steps.slice(walking ? stepIndex : 0);
  const remainingMetres = remaining.reduce(
    (sum, step) => sum + step.distanceMetres,
    0,
  );
  const remainingSeconds = secondsFor(remaining, preference);

  function choose(poiId: string) {
    const place = places.find((entry) => entry.poi.id === poiId);
    if (!place) return;
    setDestinationId(poiId);
    setQuery(place.poi.name);
    setRouteId("quickest");
    setStage("preview");
    setFloorId(ground);
  }

  function reset() {
    setStage("plan");
    setDestinationId(undefined);
    setQuery("");
    setStepIndex(0);
    setExpanded(false);
    setNote(undefined);
    setFloorId(ground);
  }

  function start() {
    setStepIndex(0);
    setFloorId(ground);
    setStage("navigating");
  }

  function advance() {
    if (!current) return;
    if (stepIndex >= steps.length - 1) {
      setStage("arrived");
      setFloorId(current.floorId);
      return;
    }
    setStepIndex(stepIndex + 1);
    setFloorId(current.floorId);
  }

  const points: RoutePoint[] = [
    { id: "from", value: "Main entrance", placeholder: "From" },
    { id: "to", value: query, placeholder: "Where to?" },
  ];

  const itinerary = (
    <Itinerary
      origin="Main entrance"
      destination={destination?.poi.name ?? ""}
      onEditDestination={walking ? undefined : () => setStage("plan")}
      steps={steps.map((step, index) => ({
        id: step.id,
        type: step.type,
        instruction: step.instruction,
        current: walking && index === stepIndex,
      }))}
    />
  );

  // Over the map: guidance alone, while the visitor walks.
  const topBar =
    walking && current ? (
      <ManoeuvreCard
        type={current.type}
        instruction={current.instruction}
        detail={
          current.distanceMetres > 0
            ? `${current.distanceMetres} m`
            : `To the ${floorLabel(current.floorId).toLowerCase()}`
        }
        expanded={expanded}
        onToggle={() => setExpanded((value) => !value)}
      >
        {itinerary}
      </ManoeuvreCard>
    ) : undefined;

  // Where from and where to: the first thing in the panel, beside the map and
  // in a phone's sheet (decision 298). The route's options take the whole
  // panel, and their Back returns to these.
  const panelHeader =
    stage === "plan" ? (
      <Box className="ex-way-points">
        {/* The origin is where the visitor stands, so the points do not swap. */}
        <RoutingInputGroup
          points={points}
          onPointChange={(id, value) => {
            if (id !== "to") return;
            setQuery(value);
            setDestinationId(undefined);
          }}
        />
      </Box>
    ) : undefined;

  // Each stage replaces the panel's view; focus goes into the new one
  // (../focus.ts), where the control that was pressed has gone.
  const panelFocus = useFocusOnChange(stage);

  const panel =
    stage === "plan" ? (
      <Box className="ex-way-list">
        <POIResultList
          ref={panelFocus}
          tabIndex={-1}
          className="ex-way-panel-focus"
          label="Where to?"
          resultCountLabel={(() => {
            const count = places.filter((place) =>
              matches(place.poi.name, query),
            ).length;
            return count === 1 ? "1 place" : `${count} places`;
          })()}
          items={places
            .filter((place) => matches(place.poi.name, query))
            .map((place, index) => ({
              poi: place.poi,
              result: {
                poiId: place.poi.id,
                resultIndex: index + 1,
                selected: false,
                featured: false,
                floorId: place.poi.floorId,
                travelEstimate: place.details.travelEstimate,
              },
            }))}
          currentFloorId={floorId}
          onSelect={choose}
          emptyState="No place has that name. Try another word."
        />
      </Box>
    ) : stage === "preview" && destination ? (
      <RoutePreviewPanel
        ref={panelFocus}
        tabIndex={-1}
        className="ex-way-panel-focus"
        status="ready"
        destinationName={destination.poi.name}
        options={routes.map((entry) => ({
          ...entry.option,
          selected: entry.option.id === route?.option.id,
        }))}
        optionsCountLabel={`${routes.length} routes`}
        selectedRouteAnnouncement={`${route?.option.label ?? ""} selected`}
        backLabel="Back"
        continueLabel={desktop ? "Show route" : "Start"}
        onBack={() => setStage("plan")}
        onOptionSelect={setRouteId}
        onContinue={start}
      />
    ) : navigating && destination && current ? (
      <Box
        className="ex-way-stack ex-way-panel-focus"
        ref={panelFocus}
        tabIndex={-1}
      >
        <RouteSummary
          destination={destination.poi.name}
          durationText={`${Math.max(1, Math.round(remainingSeconds / 60))} min`}
          distanceText={`${remainingMetres} m`}
          {...(walking
            ? {
                arrivalText: `Arrive ${arrivalTime(remainingSeconds)}`,
                endLabel: "End",
                onEndRoute: reset,
              }
            : { onClose: reset })}
          progress={
            walking ? (
              <RouteProgressRail
                progress={stepIndex / steps.length}
                type={current.type}
                label={`Step ${stepIndex + 1} of ${steps.length}`}
              />
            ) : (
              <RouteProgressRail
                progress={0}
                type="walking"
                label="The route, not started"
              />
            )
          }
        />
        {walking ? (
          <Stack gap={2}>
            <Button variant="outline" onClick={advance}>
              Next step
            </Button>
            <Text size="sm" color="muted">
              Walks the visitor to the next manoeuvre; a product moves with the
              device’s position instead.
            </Text>
          </Stack>
        ) : (
          itinerary
        )}
      </Box>
    ) : arrived && destination ? (
      <Box
        className="ex-way-stack ex-way-panel-focus"
        ref={panelFocus}
        tabIndex={-1}
      >
        <FeedbackCard
          title="You have arrived"
          description={`How was the route to ${destination.poi.name}?`}
          onSubmitFeedback={(rating) =>
            setNote(`Thanks — ${rating} of 5 noted for this route.`)
          }
          successMessage="Thank you. Every rating tunes the routes."
        />
        {/* Always there, so a screen reader hears the thanks put in it;
            empty, it takes no room. */}
        <Text size="sm" color="muted" role="status" className="ex-way-live">
          {note}
        </Text>
        <Button variant="outline" onClick={reset}>
          Plan another route
        </Button>
      </Box>
    ) : null;

  const dots = dotsOn(steps, floorId);
  const shownPins =
    stage === "plan"
      ? places.filter((place) => place.poi.floorId === floorId)
      : destination && destination.poi.floorId === floorId
        ? [destination]
        : [];

  const map = (
    <MapView
      mapLabel={`${venueName}, ${floorLabel(floorId)}. Illustrative map`}
    >
      <Box className="ex-way-layer">
        {stage !== "plan"
          ? dots.map((dot, index) => (
              <Box
                key={index}
                className="ex-way-dot"
                aria-hidden="true"
                style={{ "--dot-x": `${dot.x}%`, "--dot-y": `${dot.y}%` }}
              />
            ))
          : null}
        {shownPins.map((place) => {
          return (
            <Box
              key={place.poi.id}
              className="ex-way-pin"
              style={{
                "--pin-x": `${place.position.x}%`,
                "--pin-y": `${place.position.y}%`,
              }}
            >
              <LocationPin
                label={`${place.poi.name}, ${place.poi.floorLabel}`}
                place={place.poi.id === destinationId}
                onClick={
                  stage === "plan" ? () => choose(place.poi.id) : undefined
                }
              />
            </Box>
          );
        })}
        {!desktop && marker.floorId === floorId ? (
          <Box
            className="ex-way-user"
            style={{
              "--pin-x": `${marker.point.x}%`,
              "--pin-y": `${marker.point.y}%`,
            }}
          >
            <UserLocationMarker
              aria-label={navigating ? "You, walking" : "You are here"}
              heading={heading}
              showHeading={navigating}
            />
          </Box>
        ) : null}
      </Box>
    </MapView>
  );

  // While a route is on the map — its options, then the walk — the step-free
  // control takes the location control's place, and says whether the route
  // shown is step-free; pressing it asks for the other one. The routes share
  // their legs, so a walk carries on at the same one with the new route's
  // instructions (a product reroutes from the device's position).
  const routeShown = (stage === "preview" || navigating) && Boolean(route);

  // The SDK's level switcher (decision 38), as in the phone search. The
  // visitor's level is where the marker stands, so the dot moves with them as
  // they walk the route between floors.
  const levels = (
    <FloorSelector
      label="Floor"
      variant="collapsible"
      floors={floors}
      selectedFloor={floorId}
      userFloor={desktop ? undefined : marker.floorId}
      userFloorLabel="your level"
      onFloorSelect={(id) => {
        setFloorId(id);
        // Another floor than the visitor's: the map stops following them.
        if (id !== marker.floorId) setLocationState("off");
      }}
    />
  );

  // The corner of decision 236: the location control while the visitor
  // browses, "Focus" over "On" or "Off" for a moment when the mode changes,
  // and step-free alone in its place during a route. A desktop has step-free
  // alone.
  const locationOrStepFree = (!desktop || routeShown) && (
    <MapControlsGroup
      label="Map controls"
      onMyLocation={() => {
        const next = nextLocationState(locationState);
        setLocationState(next);
        if (next !== "off") setFloorId(marker.floorId);
      }}
      locationState={locationState}
      locationLabel="Focus"
      locationStateLabel={locationStateLabel(locationState)}
      locationLabelPlacement="stacked"
      locationRevealOnChange
      onStepFreeChange={
        routeShown
          ? (stepFree) => setRouteId(stepFree ? "step-free" : "quickest")
          : undefined
      }
      stepFree={preference === "step-free"}
    />
  );

  return (
    <Box className="ex-way">
      <NavigationAnnouncer
        message={walking && current ? current.instruction : ""}
        isActive={walking}
      />
      {/* The map's information, at the map's top end. While the visitor walks,
          the guidance has the top of the map to itself. */}
      <MapInfo
        content={mapInformation}
        triggerLabel="Map information"
        available={!walking}
        open={informationOpen}
        onOpenChange={setInformationOpen}
      >
        <AdaptiveMapShell
          mapLabel="Route map"
          map={map}
          topBar={topBar}
          panelHeader={panelHeader}
          controlsBottomStart={locationOrStepFree}
          controlsBottomEnd={levels}
          bottomControlsPadCamera
          // The logo, and the credits under it but on a phone, where they are
          // in the information (decision 296).
          attribution={<MapAttribution credits={mapCredits} />}
          panel={panel}
          panelLabel={panelLabels[stage]}
          onLayoutChange={({ screen }) => setDesktop(screen === "desktop")}
        />
      </MapInfo>
    </Box>
  );
}
