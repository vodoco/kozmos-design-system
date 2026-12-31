import * as React from "react";
import { InfoCircle } from "@kozmos-ds/icons";
import { IconButton } from "../src/components/IconButton";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "../src/components/Popover";
import { ThemeProvider } from "../src/components/ThemeProvider";
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from "../src/components/Tooltip";

/** An info mark in an open popover, whose words open over the popover's rows. */
export function TooltipInPopover({
  themed = true,
  modal = false,
  ownPortal = false,
  scrolls = false,
}: {
  themed?: boolean;
  modal?: boolean;
  /** The popover alone is given a container of the page's. */
  ownPortal?: boolean;
  /** The rows scroll inside the popover. */
  scrolls?: boolean;
}) {
  const page = (
    <TooltipProvider delayDuration={0}>
      <main style={{ padding: 120 }}>
        <Popover modal={modal}>
          <PopoverTrigger>Client type</PopoverTrigger>
          <PopoverContent
            aria-label="Client types"
            align="start"
            portalContainer={ownPortal ? document.body : undefined}
            style={scrolls ? { maxHeight: 120, overflowY: "auto" } : undefined}
          >
            <p>Mobile</p>
            <div style={{ display: "flex", justifyContent: "flex-end" }}>
              <Tooltip>
                <TooltipTrigger asChild>
                  <IconButton aria-label="About kiosks" icon={<InfoCircle />} />
                </TooltipTrigger>
                <TooltipContent side="left" data-testid="words">
                  A screen that stands in the building
                </TooltipContent>
              </Tooltip>
            </div>
            <p>Desktop</p>
          </PopoverContent>
        </Popover>
      </main>
    </TooltipProvider>
  );
  return themed ? (
    <ThemeProvider defaultTheme="light">{page}</ThemeProvider>
  ) : (
    page
  );
}

/** A tooltip held open, drawn where the theme draws it or in the page's main. */
export function TooltipInLandmark({ inMain = false }: { inMain?: boolean }) {
  const [main, setMain] = React.useState<HTMLElement | null>(null);
  return (
    <ThemeProvider defaultTheme="light">
      <TooltipProvider>
        <main ref={setMain} style={{ padding: 120 }}>
          <h1>Map editor</h1>
          {main && (
            <Tooltip open>
              <TooltipTrigger>Adjust</TooltipTrigger>
              <TooltipContent
                tone="inverse"
                data-testid="words"
                portalContainer={inMain ? main : undefined}
              >
                Keep holding Shift for multi-selection
              </TooltipContent>
            </Tooltip>
          )}
        </main>
      </TooltipProvider>
    </ThemeProvider>
  );
}
