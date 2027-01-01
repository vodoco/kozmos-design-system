import React from "react";
import { Tag } from "../src/components/Tag/Tag";
import { ThemeProvider } from "../src/components/ThemeProvider/ThemeProvider";
import {
  Tree,
  TreeItemRow,
  type TreeActionsVisibility,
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

/**
 * A checkable tree with a client whose check is off, open and shut by the
 * keyboard or a press (GAP-533), beside a row that is disabled whole.
 */
export function CheckDisabledTree({
  theme = "light",
  virtualized = false,
}: {
  theme?: "light" | "dark";
  virtualized?: boolean;
}) {
  const site = (id: string) => ({ id, name: `Site ${id}` });
  return (
    <ThemeProvider theme={theme}>
      <div style={{ width: 320 }}>
        <Tree
          ariaLabel="Access scope"
          checkable
          data={[
            { id: "on", name: "Northwind", children: [site("n1")] },
            {
              id: "off",
              name: "Acme",
              checkDisabled: true,
              children: [site("a1"), site("a2")],
            },
            { id: "off-checked", name: "Contoso", checkDisabled: true },
            { id: "disabled", name: "Globex", disabled: true },
          ]}
          defaultSelectedIds={["off-checked", "disabled"]}
          style={virtualized ? { height: 300 } : undefined}
          virtualized={virtualized}
        />
      </div>
    </ThemeProvider>
  );
}

/** A tree's rows with an action each (GAP-608), drawn from data and composed. */
export function RowActionsTree({
  actionsVisibility,
}: {
  actionsVisibility?: TreeActionsVisibility;
}) {
  const edit = <button type="button">Edit</button>;
  return (
    <ThemeProvider theme="light">
      <div style={{ width: 320 }}>
        <Tree
          actionsVisibility={actionsVisibility}
          ariaLabel="From data"
          data={[
            { id: "a", name: "Terminal A", actions: edit },
            { id: "b", name: "Terminal B", actions: edit },
          ]}
        />
        <Tree actionsVisibility={actionsVisibility} ariaLabel="Composed">
          <TreeItemRow name="Terminal C" actions={edit} />
        </Tree>
      </div>
    </ThemeProvider>
  );
}
