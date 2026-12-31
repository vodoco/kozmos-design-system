import React from "react";
import { MarkerPin02 as Pin } from "@kozmos-ds/icons";
import { Avatar, AvatarFallback } from "../src/components/Avatar";
import { Badge } from "../src/components/Badge";
import { Button } from "../src/components/Button";
import { Chip, ChipGroup } from "../src/components/Chip";
import { ClientAppBanner } from "../src/components/ClientAppBanner";
import { Counter } from "../src/components/Counter";
import { FloatingActionButton } from "../src/components/FloatingActionButton";
import { IconButton } from "../src/components/IconButton";
import { Link } from "../src/components/Link";
import { MapAttribution } from "../src/components/MapAttribution";
import { Progress } from "../src/components/Progress";
import { SegmentedControl } from "../src/components/SegmentedControl";
import { Separator } from "../src/components/Separator";
import { Skeleton } from "../src/components/Skeleton";
import { SplitButton } from "../src/components/SplitButton";
import { Text } from "../src/components/Text";
import { ThemeProvider } from "../src/components/ThemeProvider";
import { ToggleButton } from "../src/components/ToggleButton";

type Theme = "light" | "dark";
type Size = "sm" | "default" | "lg";

const sizeOf = (state: string): Size =>
  state === "small" ? "sm" : state === "large" ? "lg" : "default";

const icon = <Pin width={16} height={16} aria-hidden />;

const splitButton = (state: string) => (
  <SplitButton
    disabled={state === "disabled"}
    menuItems={[{ label: "Save draft" }]}
  >
    Publish
  </SplitButton>
);

const segmented = (state: string) => (
  <SegmentedControl
    aria-label="View"
    size={sizeOf(state)}
    defaultValue="list"
    items={[
      { label: "List", value: "list" },
      { label: "Map", value: "map" },
    ]}
  />
);

const progress = () => <Progress value={40} aria-label="Uploading" />;

/** Each part of the table, in one of its states there. */
const DRAW: Record<string, (state: string) => React.ReactNode> = {
  Badge: (state) => (
    <Badge
      size={sizeOf(state)}
      variant={
        ["secondary", "destructive", "outline", "ghost", "link"].includes(state)
          ? (state as "secondary")
          : "default"
      }
    >
      Level 2
    </Badge>
  ),
  "Badge counter": (state) => (
    <Badge
      variant={state === "rest" ? "default" : (state as "secondary")}
      counter={2}
      showCounter
    >
      New
    </Badge>
  ),
  Counter: (state) => (
    <Counter
      size={state === "small" ? "sm" : "default"}
      tone={
        ["brand", "destructive", "inverse"].includes(state)
          ? (state as "brand")
          : "neutral"
      }
    >
      12
    </Counter>
  ),
  Link: (state) => (
    <Text>
      Read the{" "}
      <Link href="#hours" external={state === "external"}>
        opening hours
      </Link>{" "}
      first.
    </Text>
  ),
  Avatar: (state) => (
    <Avatar size={state === "small" ? "sm" : "default"}>
      <AvatarFallback>AA</AvatarFallback>
    </Avatar>
  ),
  Separator: (state) =>
    state === "vertical" ? (
      <div style={{ display: "flex", height: 40 }}>
        <Separator orientation="vertical" />
      </div>
    ) : (
      <Separator />
    ),
  ToggleButton: (state) => (
    <ToggleButton
      size={sizeOf(state)}
      variant={state.startsWith("outline") ? "outline" : "default"}
      pressed={state === "on" || state === "outline-on"}
      mixed={state === "mixed"}
    >
      {(state === "rest" || state === "on") && icon}
      Labels
    </ToggleButton>
  ),
  SplitButton: splitButton,
  "SplitButton menu half": splitButton,
  "SplitButton line": splitButton,
  Chip: (state) => (
    <Chip
      size={sizeOf(state)}
      variant={state === "brand" ? "brand" : "neutral"}
      selected={state === "on"}
      icon={state === "icon" ? <Pin /> : undefined}
      onClick={() => {}}
    >
      Cafes
    </Chip>
  ),
  ChipGroup: () => (
    <ChipGroup aria-label="Services">
      {["Wheelchairs", "Baby changing", "Cafes", "Lockers", "Taxis"].map(
        (name) => (
          <Chip key={name}>{name}</Chip>
        ),
      )}
    </ChipGroup>
  ),
  SegmentedControl: segmented,
  "SegmentedControl chosen": segmented,
  "Progress bar": progress,
  "Progress done": progress,
  Skeleton: (state) => (
    <Skeleton shape={state === "circle" ? "circle" : "line"} />
  ),
  FloatingActionButton: (state) => (
    <FloatingActionButton
      aria-label="Add"
      size={state === "rest" ? "icon" : sizeOf(state)}
    />
  ),
  // `rest`, `large`, or a variant's name, each alone or `-disabled`.
  IconButton: (state) => {
    const [look] = state.split("-");
    return (
      <IconButton
        aria-label="Directions"
        size={look === "large" ? "lg" : undefined}
        variant={
          ["rest", "large", "disabled"].includes(look)
            ? undefined
            : (look as "outline")
        }
        disabled={state.endsWith("disabled")}
      >
        {icon}
      </IconButton>
    );
  },
};

/** One part of `scripts/component-looks/small-parts.json` in one state. */
export function SmallPartLook({
  part,
  state,
  theme,
  tokens,
}: {
  part: string;
  state: string;
  theme: Theme;
  tokens?: Record<string, string>;
}) {
  return (
    <ThemeProvider theme={theme} tokens={tokens as never}>
      <div
        data-testid="look"
        style={{
          width: 360,
          padding: 16,
          background: "var(--primitives-colors-background-0)",
        }}
      >
        {DRAW[part]?.(state)}
      </div>
    </ThemeProvider>
  );
}

/** A Button and a ToggleButton of each size, in a density and a direction. */
export function ToggleSizes({
  density,
  dir = "ltr",
}: {
  density: "touch" | "compact";
  dir?: "ltr" | "rtl";
}) {
  return (
    <ThemeProvider theme="light" density={density} dir={dir}>
      {(["sm", "default", "lg"] as const).map((size) => (
        <div key={size} style={{ display: "flex", gap: 8, padding: 8 }}>
          <Button size={size} data-testid={`button-${size}`}>
            Go
          </Button>
          <ToggleButton size={size} data-testid={`toggle-${size}`}>
            Go
          </ToggleButton>
          <ToggleButton
            size={size}
            className="h-14"
            data-testid={`own-${size}`}
          >
            Go
          </ToggleButton>
        </div>
      ))}
    </ThemeProvider>
  );
}

/** A SplitButton of each variant, and one of each size. */
export function SplitLooks({
  theme,
  density = "touch",
  dir = "ltr",
  disabled,
}: {
  theme: Theme;
  density?: "touch" | "compact";
  dir?: "ltr" | "rtl";
  disabled?: boolean;
}) {
  return (
    <ThemeProvider theme={theme} density={density} dir={dir}>
      <div
        style={{
          display: "grid",
          gap: 8,
          padding: 16,
          justifyItems: "start",
          background: "var(--primitives-colors-background-0)",
        }}
      >
        {(
          [
            "default",
            "secondary",
            "subtle",
            "outline",
            "ghost",
            "link",
            "destructive",
          ] as const
        ).map((variant) => (
          <SplitButton
            key={variant}
            variant={variant}
            disabled={disabled}
            data-testid={variant}
            menuItems={[{ label: "Save draft" }]}
          >
            Publish
          </SplitButton>
        ))}
        {(["sm", "lg"] as const).map((size) => (
          <SplitButton
            key={size}
            size={size}
            data-testid={size}
            menuItems={[{ label: "Save draft" }]}
          >
            Publish
          </SplitButton>
        ))}
      </div>
    </ThemeProvider>
  );
}

/** The small parts a fill alone draws or marks as chosen, each by an id. */
export function FilledParts({ theme }: { theme: Theme }) {
  const chip = (id: string, props: object = {}) => (
    <Chip data-testid={id} onClick={() => {}} {...props}>
      Cafes
    </Chip>
  );
  const toggle = (id: string, props: object = {}) => (
    <ToggleButton data-testid={id} {...props}>
      Labels
    </ToggleButton>
  );
  return (
    <ThemeProvider theme={theme}>
      <div
        style={{
          display: "grid",
          gap: 8,
          padding: 16,
          width: 360,
          justifyItems: "start",
          background: "var(--primitives-colors-background-0)",
        }}
      >
        {toggle("toggle")}
        {toggle("toggle-on", { pressed: true })}
        {toggle("toggle-off", { disabled: true })}
        {toggle("toggle-off-on", { disabled: true, pressed: true })}
        {chip("chip")}
        {chip("chip-on", { selected: true })}
        {chip("chip-off", { disabled: true })}
        {chip("chip-off-on", { disabled: true, selected: true })}
        {segmented("rest")}
        <Skeleton shape="block" width={80} height={40} data-testid="skeleton" />
        <div data-testid="progress" style={{ width: 200 }}>
          {progress()}
        </div>
      </div>
    </ThemeProvider>
  );
}

/** Links under the pointer, and a map credit's, whose box clips what hangs under its words. */
export function LinkHovers() {
  return (
    <ThemeProvider theme="light">
      <div style={{ padding: 16, width: 360, display: "grid", gap: 16 }}>
        <Text>
          Read the{" "}
          <Link href="#a" data-testid="default">
            opening hours
          </Link>
          .
        </Text>
        <Text>
          Read the{" "}
          <Link href="#b" data-testid="subtle" variant="subtle">
            opening hours
          </Link>
          .
        </Text>
        <div data-testid="credits">
          <MapAttribution
            credits={[{ id: "c", label: "Map data", href: "https://a.test" }]}
          />
        </div>
      </div>
    </ThemeProvider>
  );
}

/** Links at two sizes, and one that opens a new tab, in words round them. */
export function LinkLines({
  theme,
  dir = "ltr",
}: {
  theme: Theme;
  dir?: "ltr" | "rtl";
}) {
  return (
    <ThemeProvider theme={theme} dir={dir}>
      <div
        style={{
          padding: 16,
          width: 360,
          background: "var(--primitives-colors-background-0)",
        }}
      >
        <Text size="sm">
          Read the{" "}
          <Link href="#a" data-testid="small">
            opening hours
          </Link>
          .
        </Text>
        <Text size="lg">
          Read the{" "}
          <Link href="#b" data-testid="large" variant="subtle">
            opening hours
          </Link>
          .
        </Text>
        <Text size="lg">
          Read the{" "}
          <Link href="#c" data-testid="external" external>
            opening hours
          </Link>
          .
        </Text>
      </div>
    </ThemeProvider>
  );
}

/** A Skeleton in one theme, or in one nested in the other. */
export function SkeletonBand({
  theme,
  inside,
}: {
  theme: Theme;
  inside?: Theme;
}) {
  const line = <Skeleton shape="block" height={40} data-testid="skeleton" />;
  return (
    <ThemeProvider theme={inside ?? theme}>
      <div style={{ width: 200 }}>
        {inside ? <ThemeProvider theme={theme}>{line}</ThemeProvider> : line}
      </div>
    </ThemeProvider>
  );
}

/** An app banner whose app has no icon: its initial stands in for it. */
export function BannerInitial({ theme }: { theme: Theme }) {
  return (
    <ThemeProvider theme={theme}>
      <ClientAppBanner
        appName="Northfield"
        actionLabel="Get the app"
        onAction={() => {}}
      />
    </ThemeProvider>
  );
}
