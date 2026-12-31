import "@kozmos-ds/styles/dashboard.css";
import { Divider, Ruler, Transform, XSquare } from "@kozmos-ds/icons";
import React from "react";

import { ThemeProvider } from "../src/components/ThemeProvider";
import { TourStep } from "../src/components/TourStep/TourStep";
import {
  MapEditToolbar,
  mapEditToolbarItem,
  type MapEditToolbarItem,
} from "../src/dashboard/MapEditToolbar/MapEditToolbar";

const items: MapEditToolbarItem[] = [
  { type: "tool", id: "adjust", label: "Adjust", icon: Transform },
  { type: "action", id: "straighten", label: "Straighten", icon: Ruler },
  { type: "action", id: "clear", label: "Clear", icon: XSquare },
  {
    type: "action",
    id: "merge",
    label: "Merge",
    icon: Divider,
    disabled: true,
    disabledReason: "Select two areas to merge them",
  },
];

/** A tour step on Merge, and Merge's reason held open (GAP-328), `width` wide. */
export function ToolbarTour({
  dir = "ltr",
  explainLater = false,
  width = 480,
}: {
  dir?: "ltr" | "rtl";
  /** The reason is shown by a press, after the step is open. */
  explainLater?: boolean;
  width?: number;
}) {
  const toolbar = React.useRef<HTMLDivElement>(null);
  const [open, setOpen] = React.useState(true);
  const [explained, setExplained] = React.useState(!explainLater);
  return (
    <ThemeProvider defaultTheme="light" dir={dir}>
      <div style={{ width, paddingBlock: 80, marginInline: 140 }}>
        <MapEditToolbar
          ref={toolbar}
          label="Geometry tools"
          items={items}
          openTooltip={explained ? "merge" : null}
        />
        <TourStep
          open={open}
          target={mapEditToolbarItem(toolbar, "merge")}
          title="Merge two areas"
          onNext={() => setExplained(true)}
          nextLabel="Why not now?"
          onClose={() => setOpen(false)}
        />
      </div>
    </ThemeProvider>
  );
}
