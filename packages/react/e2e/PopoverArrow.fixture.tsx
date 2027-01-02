import React from "react";
import {
  Popover,
  PopoverArrow,
  PopoverContent,
  PopoverTrigger,
} from "../src/components/Popover";
import { ThemeProvider } from "../src/components/ThemeProvider";

/** An open popover with its pointer, as it comes or with an edge of the app's. */
export const PointedPopover = ({ edge }: { edge?: string }) => (
  <ThemeProvider defaultTheme="light">
    <Popover defaultOpen>
      <PopoverTrigger>Filters</PopoverTrigger>
      <PopoverContent
        data-testid="bubble"
        style={
          edge
            ? ({
                borderColor: edge,
                "--kozmos-arrow-edge": edge,
              } as React.CSSProperties)
            : undefined
        }
      >
        Two filters are on
        <PopoverArrow />
      </PopoverContent>
    </Popover>
  </ThemeProvider>
);
