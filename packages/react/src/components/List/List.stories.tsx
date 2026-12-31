import React from "react";
import type { Meta, StoryObj } from "@storybook/react";
import { HelpCircle } from "@kozmos-ds/icons";
import { List, ListItem, ListItemStatus } from "./List";
import { Button } from "../Button/Button";
import { Checkbox } from "../Checkbox/Checkbox";
import { Icon } from "../Icon/Icon";
import { IconButton } from "../IconButton/IconButton";
import { Tag } from "../Tag/Tag";
import { Text } from "../Text/Text";

const meta: Meta<typeof List> = {
  id: "data-display-list",
  title: "Core/Data display/List",
  component: List,
};

export default meta;
type Story = StoryObj<typeof List>;

export const Default: Story = {
  render: () => (
    <List>
      <ListItem>First item</ListItem>
      <ListItem>Second item</ListItem>
      <ListItem>Third item</ListItem>
    </List>
  ),
};

export const Compact: Story = {
  render: () => (
    <List density="compact">
      <ListItem>First item</ListItem>
      <ListItem>Second item</ListItem>
      <ListItem>Third item</ListItem>
    </List>
  ),
};

/**
 * The Get started checklist (GAP-195, decision 135): each tour is a ListItem
 * filled in. A status mark at the start, read before the name; the title
 * with its role tag; a description; a meta line; one action at the end.
 */
export const Checklist: Story = {
  render: () => (
    <List className="w-mobile">
      <ListItem
        leading={<ListItemStatus status="done" />}
        title="Explore the map"
        titleAddon={<Tag variant="secondary">Viewer</Tag>}
        description="Pan, zoom and change levels."
        meta="2 min"
        trailing={
          <Button size="sm" variant="outline">
            Replay
          </Button>
        }
      />
      <ListItem
        leading={<ListItemStatus status="inProgress" />}
        title="Add a point of interest"
        titleAddon={<Tag variant="secondary">Editor</Tag>}
        description="Place it, name it and choose its type."
        meta="Step 2 of 4 · 3 min"
        trailing={<Button size="sm">Resume</Button>}
      />
      <ListItem
        leading={<ListItemStatus status="todo" />}
        title="Publish your changes"
        titleAddon={<Tag variant="secondary">Admin</Tag>}
        description="Review what changed and make it live."
        meta="4 min"
        trailing={<Button size="sm">Start</Button>}
      />
    </List>
  ),
};

/**
 * One step status for Pointr Cloud's publish steps and MapScale's processing
 * (GAP-357, decision 244): done a check; running the turning arc, work the
 * system is doing, its name semibold (the arc rests under reduced motion);
 * not started an empty ring; failed the danger alert circle; skipped a muted
 * ring with a dash. Only the mark is coloured; each name stays in ink. A
 * status word may trail the row: it is drawn only (`aria-hidden`), because
 * the mark already says it first.
 */
export const StepStatus: Story = {
  render: () => (
    <List density="compact" className="w-mobile">
      <ListItem
        leading={<ListItemStatus status="done" />}
        title="Check the connection"
      />
      <ListItem
        leading={<ListItemStatus status="running" />}
        title="Match the records"
        trailing={
          <Text as="span" size="sm" color="muted" aria-hidden="true">
            Running
          </Text>
        }
      />
      <ListItem
        leading={<ListItemStatus status="todo" />}
        title="Save the source"
      />
    </List>
  ),
};

/**
 * A step that failed, and the steps after it skipped: Pointr Cloud's
 * publish steps once a lookup fails (GAP-357). The failed step's word
 * trails it.
 */
export const StepStatusFailed: Story = {
  render: () => (
    <List density="compact" className="w-mobile">
      <ListItem
        leading={<ListItemStatus status="done" />}
        title="Check the connection"
      />
      <ListItem
        leading={<ListItemStatus status="failed" />}
        title="Match the records"
        trailing={
          <Text as="span" size="sm" color="muted" aria-hidden="true">
            Failed
          </Text>
        }
      />
      <ListItem
        leading={<ListItemStatus status="skipped" />}
        title="Save the source"
      />
      <ListItem leading={<ListItemStatus status="skipped" />} title="Publish" />
    </List>
  ),
};

/** Every status, one row each, in its default words. */
export const AllStatuses: Story = {
  render: () => (
    <List density="compact" className="w-mobile">
      <ListItem
        leading={<ListItemStatus status="todo" />}
        title="Not started"
      />
      <ListItem
        leading={<ListItemStatus status="inProgress" />}
        title="In progress"
      />
      <ListItem leading={<ListItemStatus status="running" />} title="Running" />
      <ListItem leading={<ListItemStatus status="done" />} title="Done" />
      <ListItem leading={<ListItemStatus status="failed" />} title="Failed" />
      <ListItem leading={<ListItemStatus status="skipped" />} title="Skipped" />
    </List>
  ),
};

/**
 * Pointr Cloud's Map Persona Visibility list: a persona's mark (here a
 * stand-in; the mark is GAP-106's), its name, an info button and a checkbox
 * at the end, the row tinted while it is ticked.
 */
export const PersonaVisibility: Story = {
  render: function PersonaVisibilityStory() {
    const [shown, setShown] = React.useState<Record<string, boolean>>({
      Visitor: true,
      Staff: false,
      Contractor: true,
    });
    return (
      <List density="compact" className="w-mobile">
        {Object.keys(shown).map((persona) => (
          <ListItem
            key={persona}
            selected={shown[persona]}
            leading={<Icon name="user" size="sm" color="muted" />}
            title={persona}
            titleAddon={
              <IconButton
                aria-label={`About ${persona}`}
                size="sm"
                variant="ghost"
              >
                <HelpCircle aria-hidden="true" className="h-4 w-4" />
              </IconButton>
            }
            trailing={
              <Checkbox
                aria-label={`Show to ${persona}`}
                checked={shown[persona]}
                onCheckedChange={(checked) =>
                  setShown((current) => ({
                    ...current,
                    [persona]: checked === true,
                  }))
                }
              />
            }
          />
        ))}
      </List>
    );
  },
};

/**
 * Steps in order (GAP-502): a list of words, not of rows. The numbers are the
 * list's own, so they stand dot under dot, a wrapped line hangs under its
 * words, and a screen reader hears a list of so many. A step may hold a list
 * of its own.
 */
export const Numbered: Story = {
  render: () => (
    <div className="max-w-mobile text-foreground">
      <List marker="number">
        <ListItem>Open the app on the day you need a desk.</ListItem>
        <ListItem>
          Choose a desk on the map:
          <List marker="bullet">
            <ListItem>green is free all day;</ListItem>
            <ListItem>
              striped is free for a part of it, and its card says which.
            </ListItem>
          </List>
        </ListItem>
        <ListItem>
          Press Book. Your desk is held for fifteen minutes after its start.
        </ListItem>
      </List>
    </div>
  ),
};

/** A list that goes on from another: `start` is its first number (GAP-502). */
export const NumberedFrom: Story = {
  render: () => (
    <div className="max-w-mobile text-foreground">
      <List marker="number" start={9}>
        <ListItem>Leave the lift on the second floor.</ListItem>
        <ListItem>Turn left at the reception.</ListItem>
        <ListItem>The room is the last door on the right.</ListItem>
      </List>
    </div>
  ),
};

/** Things in no order (GAP-502). */
export const Bulleted: Story = {
  render: () => (
    <div className="max-w-mobile text-foreground">
      <List marker="bullet">
        <ListItem>A window seat</ListItem>
        <ListItem>
          Two screens, one of them on an arm that turns to stand upright
        </ListItem>
        <ListItem>A socket at the desk</ListItem>
      </List>
    </div>
  ),
};
