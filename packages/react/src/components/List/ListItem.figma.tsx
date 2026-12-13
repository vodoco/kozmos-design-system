import figma from "@figma/code-connect";
import { ListItem, ListItemStatus } from "./List";
import { Button } from "../Button";
import { Tag } from "../Tag";

// GAP-195, decision 135: the ListItem set, built by the plugin.
const listItemUrl =
  "https://figma.com/design/Yj4O8p6Y9h2Sa9zJVoAiVY?node-id=2446-23108";

// The leading ListItemStatus is drawn only by a mapping, which Code Connect
// does not collect imports from: they are listed here.
figma.connect(ListItem, listItemUrl, {
  imports: [
    "import { ListItem, ListItemStatus, Button, Tag } from '@kozmos-ds/react';",
  ],
  props: {
    selected: figma.enum("Selected", { False: undefined, True: true }),
    title: figma.string("Title Text"),
    // GAP-357, decision 244: Status is the leading mark's status.
    leading: figma.boolean("Show Leading", {
      true: figma.enum("Status", {
        Done: <ListItemStatus status="done" />,
        "Not Started": <ListItemStatus status="todo" />,
        "In Progress": <ListItemStatus status="inProgress" />,
        Running: <ListItemStatus status="running" />,
        Failed: <ListItemStatus status="failed" />,
        Skipped: <ListItemStatus status="skipped" />,
      }),
      false: undefined,
    }),
    titleAddon: figma.boolean("Show Title Addon", {
      true: figma.string("Addon Text"),
      false: undefined,
    }),
    description: figma.boolean("Show Description", {
      true: figma.string("Description Text"),
      false: undefined,
    }),
    meta: figma.boolean("Show Meta", {
      true: figma.string("Meta Text"),
      false: undefined,
    }),
    action: figma.boolean("Show Trailing", {
      true: figma.string("Action Text"),
      false: undefined,
    }),
  },
  example: (props) => (
    <ListItem
      selected={props.selected}
      leading={props.leading}
      title={props.title}
      titleAddon={<Tag variant="secondary">{props.titleAddon}</Tag>}
      description={props.description}
      meta={props.meta}
      trailing={
        <Button size="sm" variant="outline">
          {props.action}
        </Button>
      }
    />
  ),
});
