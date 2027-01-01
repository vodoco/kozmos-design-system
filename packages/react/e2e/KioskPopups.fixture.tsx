import * as React from "react";
import { Button } from "../src/components/Button";
import { Combobox } from "../src/components/Combobox";
import {
  Popover,
  PopoverArrow,
  PopoverContent,
  PopoverTrigger,
} from "../src/components/Popover";
import { ResizeHandle } from "../src/components/ResizeHandle";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "../src/components/Select";
import { Slider } from "../src/components/Slider";
import { ThemeProvider } from "../src/components/ThemeProvider";
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from "../src/components/Tooltip";

const DOORS = Array.from({ length: 30 }, (_, i) => ({
  value: `door-${i + 1}`,
  label: `Door ${i + 1}`,
}));

/** The parts that place something, or follow a finger, in page pixels. */
export function KioskPopups({
  density,
  dir = "ltr",
}: {
  density: "touch" | "kiosk";
  dir?: "ltr" | "rtl";
}) {
  const [width, setWidth] = React.useState(100);
  return (
    <ThemeProvider defaultTheme="light" density={density} dir={dir}>
      <div style={{ display: "grid", gap: 16, padding: 24, width: 480 }}>
        <div>
          <Select>
            <SelectTrigger aria-label="Floor" style={{ width: 200 }}>
              <SelectValue placeholder="Choose a floor" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="1">Level 1</SelectItem>
              <SelectItem value="2">Level 2</SelectItem>
            </SelectContent>
          </Select>
        </div>
        <div style={{ width: 200 }}>
          <Combobox label="Door" options={DOORS} />
        </div>
        <div style={{ paddingInlineStart: 120 }}>
          <Popover>
            <PopoverTrigger asChild>
              <Button>Hours</Button>
            </PopoverTrigger>
            <PopoverContent aria-label="Hours">
              Open until 20:00
              <PopoverArrow data-testid="arrow" />
            </PopoverContent>
          </Popover>
        </div>
        <div style={{ paddingInlineStart: 120 }}>
          <TooltipProvider delayDuration={0}>
            <Tooltip>
              <TooltipTrigger asChild>
                <Button variant="outline">About</Button>
              </TooltipTrigger>
              <TooltipContent side="bottom">
                The doors open at seven, every day of the week
              </TooltipContent>
            </Tooltip>
          </TooltipProvider>
        </div>
        <div style={{ width: 200 }}>
          <Slider label="Zoom" defaultValue={[20]} min={0} max={100} step={1} />
        </div>
        <div style={{ display: "flex", height: 48 }}>
          <div id="panel" data-testid="panel" style={{ width }} />
          <ResizeHandle
            label="Resize the panel"
            aria-controls="panel"
            min={60}
            max={240}
            value={width}
            onValueChange={setWidth}
          />
        </div>
      </div>
    </ThemeProvider>
  );
}
