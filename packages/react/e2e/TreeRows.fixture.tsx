import React from "react";
import { Tag } from "../src/components/Tag/Tag";
import { ThemeProvider } from "../src/components/ThemeProvider/ThemeProvider";
import {
  Tree,
  type TreeDensity,
  type TreeItem,
} from "../src/components/Tree/Tree";

const buildings: TreeItem[] = [
  { id: "tag", name: "Terminal A", meta: <Tag>Draft</Tag> },
  { id: "words", name: "Terminal B", meta: "Edited two days ago" },
  { id: "none", name: "Car park" },
];

/** A tree with its meta below each name (GAP-505), in 320 of width. */
export function MetaBelowTree({
  density,
  virtualized = false,
}: {
  density: TreeDensity;
  virtualized?: boolean;
}) {
  return (
    <ThemeProvider theme="light">
      <div style={{ width: 320 }}>
        <Tree
          ariaLabel="Buildings"
          data={buildings}
          density={density}
          metaPlacement="below"
          virtualized={virtualized}
          style={virtualized ? { height: 300 } : undefined}
        />
      </div>
    </ThemeProvider>
  );
}
