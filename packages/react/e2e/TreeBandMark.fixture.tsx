import React from "react";

import { ThemeProvider } from "../src/components/ThemeProvider";
import { Tree } from "../src/components/Tree/Tree";

/** A divided tree of band rows in a panel (GAP-329): Terminal B, open, is selected between open rows. */
export function BandTree({
  dir = "ltr",
  selected = "b",
  theme = "light",
}: {
  dir?: "ltr" | "rtl";
  selected?: string;
  theme?: "dark" | "light";
}) {
  return (
    <ThemeProvider defaultTheme={theme} theme={theme} dir={dir}>
      <div
        data-testid="panel"
        className="bg-background"
        style={{ width: 320, paddingInline: 16 }}
      >
        <Tree
          ariaLabel="Map content"
          bleed={16}
          data={["a", "b", "c"].map((id) => ({
            id,
            name: `Terminal ${id.toUpperCase()}`,
            children: [{ id: `${id}-1`, name: `Level ${id.toUpperCase()}1` }],
          }))}
          defaultExpandedIds={["a", "b", "c"]}
          defaultSelectedId={selected}
          divided
          rowFill="band"
        />
      </div>
    </ThemeProvider>
  );
}
