import React from "react";
import { HelpCircle } from "@kozmos-ds/icons";
import { Button } from "../src/components/Button";
import { FloatingActionButton } from "../src/components/FloatingActionButton";
import { IconButton } from "../src/components/IconButton";
import { ThemeProvider } from "../src/components/ThemeProvider";

const SIZES = ["sm", "default", "icon", "lg"] as const;

/**
 * IconButton and FloatingActionButton at every size, each holding what a
 * product puts in one: an icon, a letter, a name read from its content, a
 * count over it, and the plus a FloatingActionButton draws of its own. Then
 * a Button of the size `icon`, which some products use as one (GAP-600).
 */
export function LoadingMarks({
  theme,
  dir = "ltr",
  loading = false,
  disabled = false,
}: {
  theme: "light" | "dark";
  dir?: "ltr" | "rtl";
  loading?: boolean;
  disabled?: boolean;
}) {
  const state = { isLoading: loading, disabled };
  const icon = <HelpCircle aria-hidden="true" className="h-5 w-5" />;
  return (
    <ThemeProvider theme={theme} density="touch" dir={dir}>
      <div
        style={{
          display: "grid",
          gridTemplateColumns: "repeat(6, 80px)",
          gap: 8,
          padding: 16,
          placeItems: "center",
          background: "var(--primitives-colors-background-0)",
        }}
      >
        {SIZES.map((size) => (
          <React.Fragment key={size}>
            <IconButton
              {...state}
              aria-label="Help"
              data-testid={`IconButton ${size}: an icon`}
              size={size}
              variant="outline"
            >
              {icon}
            </IconButton>
            <IconButton
              {...state}
              data-testid={`IconButton ${size}: named by its content`}
              size={size}
            >
              {icon}
              <span className="sr-only">Help</span>
            </IconButton>
            <IconButton
              {...state}
              aria-label="Help"
              counter={3}
              data-testid={`IconButton ${size}: a count`}
              size={size}
            >
              {icon}
            </IconButton>
            <FloatingActionButton
              {...state}
              aria-label="Help"
              data-testid={`FloatingActionButton ${size}: its plus`}
              size={size}
            />
            <FloatingActionButton
              {...state}
              aria-label="Help"
              data-testid={`FloatingActionButton ${size}: an icon`}
              size={size}
              variant="secondary"
            >
              {icon}
            </FloatingActionButton>
            <FloatingActionButton
              {...state}
              data-testid={`FloatingActionButton ${size}: a letter`}
              size={size}
            >
              i
            </FloatingActionButton>
          </React.Fragment>
        ))}
        <Button
          {...state}
          aria-label="Help"
          data-testid="Button icon: an icon"
          size="icon"
          variant="outline"
        >
          {icon}
        </Button>
        <Button
          {...state}
          data-testid="Button icon: its icon's name"
          size="icon"
        >
          <HelpCircle aria-label="Help" className="h-5 w-5" role="img" />
        </Button>
      </div>
    </ThemeProvider>
  );
}
