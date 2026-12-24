import React from "react";
import { Plus } from "@kozmos-ds/icons";
import { ThemeProvider } from "../src/components/ThemeProvider/ThemeProvider";
import { Avatar, AvatarImage } from "../src/components/Avatar/Avatar";
import { Badge } from "../src/components/Badge/Badge";
import { Button } from "../src/components/Button/Button";
import { Counter } from "../src/components/Counter/Counter";
import { IconButton } from "../src/components/IconButton/IconButton";
import { Progress } from "../src/components/Progress/Progress";
import { SegmentedControl } from "../src/components/SegmentedControl/SegmentedControl";

const LONG = "Show every meeting room on this floor that is free now";

/** A label longer than its button's room, at every size, and short ones. */
export function ButtonWidths({ density }: { density?: "default" | "compact" }) {
  return (
    <ThemeProvider theme="light" density={density}>
      <div data-testid="column" style={{ width: 200, padding: 24 }}>
        {(["default", "sm", "lg"] as const).map((size) => (
          <p key={size} style={{ margin: 0 }}>
            <Button size={size} data-testid={`long-${size}`}>
              {LONG}
            </Button>
          </p>
        ))}
        {(["default", "sm", "lg"] as const).map((size) => (
          <p key={size} style={{ margin: 0 }}>
            <Button size={size} data-testid={`short-${size}`}>
              Go
            </Button>
          </p>
        ))}
      </div>
      {/* A row with less room than it asks for: the words beside the button
          give way, as they did when its label could not wrap. */}
      <div style={{ display: "flex", gap: 8, width: 320 }}>
        <span style={{ flex: 1 }}>
          The rooms this floor has, and which of them are free this afternoon
        </span>
        <Button data-testid="beside-words">Save as preset</Button>
      </div>
      {/* A row taller than a button does not stretch it. */}
      <div style={{ display: "flex", gap: 8 }}>
        <div style={{ height: 120, width: 40 }} />
        <Button data-testid="beside-tall">Go</Button>
      </div>
      {/* Two share a row that has room for both on one line. */}
      <div style={{ display: "flex", gap: 12, width: 360 }}>
        <Button data-testid="share-long" className="flex-1">
          <Plus /> Remove this saved place
        </Button>
        <Button data-testid="share-short" className="flex-1">
          Go
        </Button>
      </div>
      <div style={{ width: 160 }}>
        <Button data-testid="icon-long">
          <Plus /> {LONG}
        </Button>
      </div>
      {(["sm", "default", "lg"] as const).map((size) => (
        <IconButton
          key={size}
          size={size}
          aria-label={`Add, ${size}`}
          data-testid={`square-${size}`}
        >
          <Plus />
        </IconButton>
      ))}
      {/* Its caller lets it shrink, and cuts its words itself. */}
      <div style={{ display: "flex", width: 120 }}>
        <Button data-testid="cut" className="min-w-0">
          <span className="truncate">{LONG}</span>
        </Button>
      </div>
    </ThemeProvider>
  );
}

export function SegmentedLooks({ theme }: { theme: "light" | "dark" }) {
  return (
    <ThemeProvider theme={theme}>
      <div style={{ padding: 16, width: 400 }}>
        {(["sm", "default", "lg"] as const).map((size) => (
          <SegmentedControl
            key={size}
            aria-label={size}
            size={size}
            defaultValue="floor"
            items={[
              { value: "floor", label: "Floor" },
              { value: "site", label: "Site" },
            ]}
          />
        ))}
      </div>
    </ThemeProvider>
  );
}

export function CounterLooks({ theme }: { theme: "light" | "dark" }) {
  return (
    <ThemeProvider theme={theme}>
      <div style={{ padding: 16 }}>
        <Counter data-testid="counter">12</Counter>{" "}
        <Badge variant="secondary" data-testid="badge">
          Rooms <Counter data-testid="in-badge">12</Counter>
        </Badge>
      </div>
    </ThemeProvider>
  );
}

// Three equal bands: a photo three times as wide as it is tall. Cropped to a
// square, only the middle one shows; squashed, all three do.
const WIDE_PHOTO = `data:image/svg+xml,${encodeURIComponent(
  '<svg xmlns="http://www.w3.org/2000/svg" width="120" height="40"><rect width="40" height="40" fill="red"/><rect x="40" width="40" height="40" fill="lime"/><rect x="80" width="40" height="40" fill="blue"/></svg>',
)}`;

export function AvatarPhoto() {
  return (
    <ThemeProvider theme="light">
      <div style={{ padding: 16 }}>
        <Avatar data-testid="avatar">
          <AvatarImage src={WIDE_PHOTO} alt="A visitor" />
        </Avatar>
      </div>
    </ThemeProvider>
  );
}

export function ProgressEnds() {
  return (
    <ThemeProvider theme="light">
      <div style={{ padding: 16, width: 232 }}>
        <Progress value={50} aria-label="Uploading" data-testid="inline" />
        <Progress
          value={50}
          placement="top"
          aria-label="Loading"
          data-testid="top"
        />
      </div>
    </ThemeProvider>
  );
}
