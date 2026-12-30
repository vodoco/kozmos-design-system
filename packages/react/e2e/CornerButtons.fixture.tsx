import React from "react";
import { ThemeProvider } from "../src/components/ThemeProvider/ThemeProvider";
import { Button } from "../src/components/Button/Button";
import {
  BottomSheet,
  BottomSheetContent,
  BottomSheetDescription,
  BottomSheetHeader,
  BottomSheetTitle,
} from "../src/components/BottomSheet/BottomSheet";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "../src/components/Dialog/Dialog";
import {
  Drawer,
  DrawerContent,
  DrawerDescription,
  DrawerFooter,
  DrawerHeader,
  DrawerTitle,
} from "../src/components/Drawer/Drawer";
import { POIDetailPanel } from "../src/components/POIDetailPanel/POIDetailPanel";
import { RouteSetupPanel } from "../src/components/RouteSetupPanel/RouteSetupPanel";
import { RouteSummary } from "../src/components/RouteSummary/RouteSummary";
import { SaveLocationCard } from "../src/components/SaveLocationCard/SaveLocationCard";
import { TourStep } from "../src/components/TourStep/TourStep";
import { WayfindingCard } from "../src/components/WayfindingCard/WayfindingCard";
import { poi } from "./SameLookPlaces.fixture";

const nothing = () => {};

/** Every part whose button is in its own card's corner. */
export type CornerPart =
  | "place"
  | "place-panel"
  | "setup"
  | "wayfinding"
  | "saved-place"
  | "summary"
  | "dialog"
  | "drawer-top"
  | "drawer-right"
  | "drawer-bottom"
  | "drawer-left"
  | "drawer-inline"
  | "sheet"
  | "sheet-title-alone"
  | "tour"
  | "tour-title-alone";

function Part({
  part,
  title,
  close,
}: {
  part: CornerPart;
  title: string;
  close: boolean;
}) {
  const card = { "data-testid": "card" };
  switch (part) {
    case "place":
    case "place-panel":
      return (
        <POIDetailPanel
          {...card}
          actionLabels={{
            navigate: "Go",
            favourite: "Favourite",
            bookmark: "Bookmark",
            share: "Share",
            order: "Order",
          }}
          onAction={nothing}
          onClose={nothing}
          presentation={part === "place" ? "inline" : "panel"}
          poi={{ ...poi, name: title }}
        />
      );
    case "setup":
      return (
        <RouteSetupPanel
          {...card}
          presentation="standalone"
          title={title}
          ready
          onContinue={nothing}
          onClose={nothing}
        >
          <p className="m-0">From the main entrance</p>
        </RouteSetupPanel>
      );
    case "wayfinding":
      return (
        <WayfindingCard {...card} title={title} onClose={nothing}>
          <Button className="w-full">Start</Button>
        </WayfindingCard>
      );
    case "saved-place":
      return (
        <SaveLocationCard
          {...card}
          title={title}
          description="Level 2, Row C"
          isSaved
          onSaveToggle={nothing}
          onRouteToLocation={nothing}
          onEditNote={nothing}
        />
      );
    case "summary":
      return (
        <RouteSummary
          {...card}
          destination={title}
          locationText="Terminal 2, Level 1"
          durationText="6 min"
          onEndRoute={nothing}
          actions={<Button>Next</Button>}
        />
      );
    case "dialog":
      return (
        <Dialog open>
          <DialogContent {...card} showClose={close}>
            <DialogHeader>
              <DialogTitle>{title}</DialogTitle>
              <DialogDescription>
                Its places and routes go with it.
              </DialogDescription>
            </DialogHeader>
            <DialogFooter>
              <Button>Delete</Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      );
    case "sheet":
    case "sheet-title-alone":
      return (
        <BottomSheet open>
          <BottomSheetContent {...card} showClose={close}>
            {part === "sheet" ? (
              <BottomSheetHeader>
                <BottomSheetTitle>{title}</BottomSheetTitle>
                <BottomSheetDescription>
                  Reception is on the ground floor.
                </BottomSheetDescription>
              </BottomSheetHeader>
            ) : (
              <BottomSheetTitle>{title}</BottomSheetTitle>
            )}
            <Button className="w-full">Go</Button>
          </BottomSheetContent>
        </BottomSheet>
      );
    case "tour":
    case "tour-title-alone":
      return (
        <TourStep
          {...card}
          open
          title={part === "tour" ? "Open a site" : title}
          tourLabel={part === "tour" ? title : undefined}
          body="Each site in this client is listed here."
          onNext={nothing}
          onClose={nothing}
        />
      );
    default: {
      const side = part.replace("drawer-", "");
      return (
        <Drawer open placement={side === "inline" ? "inline" : undefined}>
          <DrawerContent
            {...card}
            side={
              side === "inline"
                ? "left"
                : (side as "top" | "right" | "bottom" | "left")
            }
            showClose={close}
          >
            <DrawerHeader>
              <DrawerTitle>{title}</DrawerTitle>
              <DrawerDescription>Nine layers are drawn.</DrawerDescription>
            </DrawerHeader>
            <DrawerFooter>
              <Button>Done</Button>
            </DrawerFooter>
          </DrawerContent>
        </Drawer>
      );
    }
  }
}

/** One part on its own, as a phone shows it. */
export function Corner({
  dir,
  part,
  title,
  close = true,
  density = "touch",
}: {
  dir: "ltr" | "rtl";
  part: CornerPart;
  title: string;
  close?: boolean;
  density?: "touch" | "compact";
}) {
  return (
    <ThemeProvider theme="light" dir={dir} density={density}>
      <div style={{ position: "relative", minHeight: 700, padding: 16 }}>
        <Part part={part} title={title} close={close} />
      </div>
    </ThemeProvider>
  );
}

/** Two of one card, one straight after the other, as a product lists them. */
export function Cards({ part }: { part: CornerPart | "estimate" }) {
  const card = (name: string) =>
    part === "estimate" ? (
      <RouteSummary data-testid="card" etaText={name} distanceText="420 m" />
    ) : (
      <Part part={part} title={name} close />
    );
  return (
    <ThemeProvider theme="light">
      <div style={{ padding: 16 }}>
        {card("First")}
        {card("Second")}
      </div>
    </ThemeProvider>
  );
}

/** A route's estimate, whose button is in the middle of its card's height. */
export function Estimate({
  dir = "ltr",
  mark = false,
  end = true,
  state = "active",
}: {
  dir?: "ltr" | "rtl";
  mark?: boolean;
  end?: boolean;
  state?: "active" | "preview";
}) {
  return (
    <ThemeProvider theme="light" dir={dir}>
      <div style={{ padding: 16 }}>
        <RouteSummary
          data-testid="card"
          etaText="6 min"
          distanceText="420 m"
          state={state}
          transportModeIcon={mark ? <span data-testid="mark">A</span> : null}
          onEndRoute={end ? nothing : undefined}
        />
      </div>
    </ThemeProvider>
  );
}
