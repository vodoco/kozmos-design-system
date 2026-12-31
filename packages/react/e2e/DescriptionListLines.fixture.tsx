import React from "react";

import { Badge } from "../src/components/Badge";
import {
  DescriptionList,
  DescriptionListItem,
} from "../src/components/DescriptionList/DescriptionList";
import { ThemeProvider } from "../src/components/ThemeProvider/ThemeProvider";

const NOTES =
  "Merged on 12 March from units 104, 105 and 106 after the wall between them came down. Unit 104 keeps its name and its opening hours; the other two were closed. The sign over the north door still says 105, and the fire plan on the east wall is the old one until the next inspection.";

/** A record with a long value held to its first lines (GAP-331). */
export function LongValue({
  density,
  dir = "ltr",
  maxLines = 3,
  value = NOTES,
  width = 280,
}: {
  density?: "touch" | "compact";
  dir?: "ltr" | "rtl";
  maxLines?: number;
  value?: string;
  width?: number;
}) {
  const [wide, setWide] = React.useState(width);
  return (
    <ThemeProvider defaultTheme="light" dir={dir} density={density}>
      <div style={{ width: wide, padding: 16 }} data-testid="panel">
        <DescriptionList aria-label="Unit">
          <DescriptionListItem
            label="Notes"
            value={value}
            maxLines={maxLines}
          />
          <DescriptionListItem label="Personas" maxLines={3}>
            <Badge data-testid="first">Visitor</Badge>
            <Badge data-testid="second">Staff</Badge>
          </DescriptionListItem>
        </DescriptionList>
      </div>
      <button type="button" onClick={() => setWide(1200)}>
        Widen
      </button>
      <button type="button" onClick={() => setWide(280)}>
        Narrow
      </button>
    </ThemeProvider>
  );
}
