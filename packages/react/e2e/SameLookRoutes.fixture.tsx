import React from "react";
import type { RouteOptionPresentation } from "@kozmos-ds/product-contracts";
import { ThemeProvider } from "../src/components/ThemeProvider/ThemeProvider";
import { AISearchButton } from "../src/components/AISearchButton/AISearchButton";
import { DirectionStep } from "../src/components/DirectionStep/DirectionStep";
import { RouteOptionCard } from "../src/components/RouteOptionCard/RouteOptionCard";
import { RoutingInputGroup } from "../src/components/RoutingInputGroup/RoutingInputGroup";
import {
  WayfindingCard,
  WayfindingInputRow,
} from "../src/components/WayfindingCard/WayfindingCard";

export function Step() {
  return (
    <ThemeProvider theme="light">
      <div style={{ width: 360, padding: 16 }}>
        <DirectionStep
          type="left"
          instruction="Turn left at the pharmacy"
          distance="120 m"
          duration="2 min"
        />
      </div>
    </ThemeProvider>
  );
}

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

export function RouteOptions() {
  return (
    <ThemeProvider theme="light">
      <div style={{ width: 300, padding: 16, display: "grid", gap: 16 }}>
        {[false, true].map((selected) => (
          <div
            key={String(selected)}
            data-testid={selected ? "chosen" : "other"}
            style={{ padding: 8, background: "white" }}
          >
            <RouteOptionCard
              option={{ ...option, selected }}
              onSelect={() => {}}
            />
          </div>
        ))}
      </div>
    </ThemeProvider>
  );
}

export function Wayfinding({ theme }: { theme: "light" | "dark" }) {
  return (
    <ThemeProvider theme={theme}>
      <div style={{ width: 400, padding: 16 }}>
        <WayfindingCard data-testid="card" onClose={() => {}}>
          <WayfindingInputRow originValue="Lobby" destinationValue="Gate 4" />
        </WayfindingCard>
        <RoutingInputGroup
          points={[
            { id: "a", value: "Lobby" },
            { id: "b", value: "Gate 4" },
          ]}
          onPointChange={() => {}}
          onSwap={() => {}}
        />
      </div>
    </ThemeProvider>
  );
}

export function RouteDots() {
  return (
    <ThemeProvider theme="light">
      <div style={{ width: 400, padding: 16 }}>
        <RoutingInputGroup
          points={[
            { id: "a", value: "Lobby" },
            { id: "b", value: "Café" },
            { id: "c", value: "Gate 4" },
          ]}
          onPointChange={() => {}}
        />
      </div>
    </ThemeProvider>
  );
}

export function AskButton() {
  return (
    <ThemeProvider theme="light">
      <div style={{ padding: 16 }}>
        <AISearchButton />
      </div>
    </ThemeProvider>
  );
}
