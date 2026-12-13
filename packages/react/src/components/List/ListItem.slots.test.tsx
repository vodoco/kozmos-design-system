import { cleanup, render, screen, within } from "@testing-library/react";
import "@testing-library/jest-dom/vitest";
import { afterEach, describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { List, ListItem, ListItemStatus } from "./List";
import { Button } from "../Button";
import { Checkbox } from "../Checkbox";
import { Tag } from "../Tag";

afterEach(cleanup);

const OWNED = readFileSync(
  resolve(__dirname, "../../../../styles/src/styles/owned-components.css"),
  "utf8",
);

// GAP-195, decision 135: the checklist row is ListItem's slots.
describe("ListItem slots", () => {
  it("draws the Get started checklist row: status, title and tag, description, meta, one action", () => {
    render(
      <List>
        <ListItem
          leading={<ListItemStatus status="done" />}
          title="Explore the map"
          titleAddon={<Tag variant="secondary">Editor</Tag>}
          description="Pan, zoom and change levels."
          meta="2 min"
          trailing={<Button size="sm">Replay</Button>}
        />
      </List>,
    );
    const row = screen.getByRole("listitem");
    expect(row).toHaveClass("kozmos-list-item-slotted");
    const slots = [...row.querySelectorAll("[data-slot]")].map((node) =>
      node.getAttribute("data-slot"),
    );
    expect(slots).toEqual([
      "leading",
      "title",
      "title-addon",
      "description",
      "meta",
      "trailing",
    ]);
    // The status is read first, then the name: one row, its status heard
    // with its title.
    expect(row.textContent).toBe(
      "DoneExplore the mapEditorPan, zoom and change levels.2 minReplay",
    );
    expect(
      within(row).getByRole("button", { name: "Replay" }),
    ).toBeInTheDocument();
  });

  it("speaks each status in English by default, and a product's own words", () => {
    render(
      <>
        <ListItemStatus status="todo" data-testid="todo" />
        <ListItemStatus status="inProgress" data-testid="progress" />
        <ListItemStatus status="done" data-testid="done" />
        <ListItemStatus status="done" label="Terminé" data-testid="fr" />
      </>,
    );
    expect(screen.getByTestId("todo")).toHaveTextContent("Not started");
    expect(screen.getByTestId("progress")).toHaveTextContent("In progress");
    expect(screen.getByTestId("done")).toHaveTextContent("Done");
    expect(screen.getByTestId("fr")).toHaveTextContent("Terminé");
    expect(screen.getByTestId("done")).toHaveAttribute("data-status", "done");
    // The drawn mark is never read.
    expect(screen.getByTestId("done").querySelector("svg")).toHaveAttribute(
      "aria-hidden",
      "true",
    );
    expect(screen.getByTestId("todo").querySelector("svg")).toBeNull();
  });

  // GAP-357, decision 244: one step status for Pointr Cloud's publish steps
  // and MapScale's processing.
  it("speaks running, failed and skipped in English by default, and a product's own words", () => {
    render(
      <>
        <ListItemStatus status="running" data-testid="running" />
        <ListItemStatus status="failed" data-testid="failed" />
        <ListItemStatus status="skipped" data-testid="skipped" />
        <ListItemStatus status="failed" label="Échec" data-testid="fr" />
      </>,
    );
    expect(screen.getByTestId("running")).toHaveTextContent(/^Running$/);
    expect(screen.getByTestId("failed")).toHaveTextContent(/^Failed$/);
    expect(screen.getByTestId("skipped")).toHaveTextContent(/^Skipped$/);
    expect(screen.getByTestId("fr")).toHaveTextContent(/^Échec$/);
    for (const id of ["running", "failed", "skipped"])
      expect(screen.getByTestId(id)).toHaveAttribute("data-status", id);
  });

  it("draws running as Spinner's arc, failed as the alert circle, skipped as a dash, never read", () => {
    render(
      <>
        <ListItemStatus status="running" data-testid="running" />
        <ListItemStatus status="failed" data-testid="failed" />
        <ListItemStatus status="skipped" data-testid="skipped" />
      </>,
    );
    const arc = screen.getByTestId("running").querySelector("svg");
    expect(arc).toHaveClass(
      "kozmos-spinner-arc",
      "kozmos-list-item-status-arc",
    );
    expect(arc).toHaveAttribute("aria-hidden", "true");
    expect(arc).toHaveAttribute("width", "20");
    // One status role per wait: the row says its words, not a live region.
    expect(screen.queryByRole("status")).toBeNull();
    const alert = screen.getByTestId("failed").querySelector("svg");
    expect(alert).toHaveClass("kozmos-list-item-status-alert");
    expect(alert).toHaveAttribute("aria-hidden", "true");
    const dash = screen
      .getByTestId("skipped")
      .querySelector(".kozmos-list-item-status-dash");
    expect(dash).toHaveAttribute("aria-hidden", "true");
    expect(screen.getByTestId("skipped").querySelector("svg")).toBeNull();
  });

  it("keeps todo an empty ring: no hourglass, no queued mark", () => {
    render(<ListItemStatus status="todo" data-testid="todo" />);
    const todo = screen.getByTestId("todo");
    expect(todo.querySelectorAll("[aria-hidden]")).toHaveLength(0);
    expect(todo.children).toHaveLength(1);
  });

  it("owns the new marks, the running title's weight and the arc's rest in the stylesheet", () => {
    for (const rule of [
      '.kozmos-list-item-status[data-status="running"] {\n    @apply text-primary;\n    border-width: 0;',
      '.kozmos-list-item-status[data-status="failed"] {\n    color: var(--semantics-emotion-danger-text);\n    border-width: 0;',
      '.kozmos-list-item-status[data-status="skipped"] {\n    color: var(--primitives-colors-foreground-500);',
      '.kozmos-list-item-status[data-status="running"]\n    )\n    > .kozmos-list-item-body\n    > .kozmos-list-item-heading\n    > .kozmos-list-item-title {\n    @apply font-semibold;',
      ".kozmos-list-item-status-dash {",
    ]) {
      expect(OWNED).toContain(rule);
    }
    // The arc is Spinner's, so the one rule that rests every loop rests it.
    expect(OWNED).toMatch(
      /@media \(prefers-reduced-motion: reduce\) \{\s*\.kozmos-ai-search-ring,\s*\.kozmos-spinner-arc,/,
    );
  });

  it("draws Map Persona Visibility's row: a mark, a name, an info button, a checkbox, tinted when ticked", () => {
    render(
      <List>
        <ListItem
          selected
          leading={<span data-testid="mark" />}
          title="Visitor"
          titleAddon={<button type="button" aria-label="About Visitor" />}
          trailing={<Checkbox aria-label="Show to Visitor" checked />}
        />
        <ListItem
          leading={<span />}
          title="Staff"
          trailing={<Checkbox aria-label="Show to Staff" />}
        />
      </List>,
    );
    const [ticked, plain] = screen.getAllByRole("listitem");
    expect(ticked).toHaveAttribute("data-selected");
    expect(ticked).toHaveClass("kozmos-list-item-selected");
    expect(plain).not.toHaveAttribute("data-selected");
    expect(plain).not.toHaveClass("kozmos-list-item-selected");
    expect(
      within(ticked).getByRole("checkbox", { name: "Show to Visitor" }),
    ).toBeChecked();
  });

  it("keeps a row with no slots its children, as it was", () => {
    render(
      <List>
        <ListItem>Reception</ListItem>
      </List>,
    );
    const row = screen.getByRole("listitem");
    expect(row).not.toHaveClass("kozmos-list-item-slotted");
    expect(row.querySelector("[data-slot]")).toBeNull();
    expect(row).toHaveTextContent("Reception");
  });

  it("owns the slots' layout and the tint in the stylesheet", () => {
    for (const rule of [
      ".kozmos-list-item-slotted",
      ".kozmos-list-item-selected {\n    background-color: var(--primitives-colors-theme-0);",
      ".kozmos-list-item-leading",
      ".kozmos-list-item-trailing",
      '.kozmos-list-item-status[data-status="done"]',
    ]) {
      expect(OWNED).toContain(rule);
    }
  });
});
