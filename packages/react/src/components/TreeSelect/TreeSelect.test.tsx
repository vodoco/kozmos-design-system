import { act, fireEvent, render, screen, within } from "@testing-library/react";
import * as React from "react";
import { afterEach, beforeAll, describe, expect, it, vi } from "vitest";
import "@testing-library/jest-dom/vitest";
import { ThemeProvider } from "../ThemeProvider/ThemeProvider";
import { SELECT_ITEM_CHECK_SLOT_CLASS } from "../../recipes/select";
import type { TreeItem } from "../Tree/Tree";
import { TreeSelect, type TreeSelectProps } from "./TreeSelect";

// GAP-322: Select's field with a Tree for its list.
const DATA: TreeItem[] = [
  { id: "aviation", name: "Aviation" },
  {
    id: "healthcare",
    name: "Healthcare",
    children: [
      { id: "clinic", name: "Clinic" },
      {
        id: "hospital",
        name: "Hospital",
        children: [{ id: "ward", name: "Ward" }],
      },
      { id: "closed", name: "Closed", disabled: true },
    ],
  },
  { id: "retail", name: "Retail", children: [{ id: "mall", name: "Mall" }] },
];

beforeAll(() => {
  globalThis.ResizeObserver ??= class {
    observe() {}
    unobserve() {}
    disconnect() {}
  } as unknown as typeof ResizeObserver;
});
afterEach(() => vi.restoreAllMocks());

const draw = (props: Partial<TreeSelectProps> = {}) => {
  const heard: unknown[] = [];
  const element = (more: Partial<TreeSelectProps> = {}) => (
    <ThemeProvider>
      <TreeSelect
        label="Client type"
        placeholder="Choose a type"
        data={DATA}
        onValueChange={(...said) => heard.push(said)}
        {...props}
        {...more}
      />
    </ThemeProvider>
  );
  const { rerender, unmount } = render(element());
  return {
    heard,
    again: (more: Partial<TreeSelectProps>) => rerender(element(more)),
    unmount,
  };
};
// The page is hidden from readers while the list is open, as Select's is, and
// the form's own select is hidden always.
const field = () =>
  screen.getByRole<HTMLButtonElement>("combobox", {
    hidden: true,
    name: (_name, element) => element.tagName === "BUTTON",
  });
const tree = () => screen.queryByRole("tree");
const row = (name: string) =>
  screen.getByRole("treeitem", { name: new RegExp(`^${name}`) });
const rows = () =>
  within(tree()!)
    .getAllByRole("treeitem")
    .map((item) => item.textContent);
const open = () => fireEvent.click(field());
const key = (name: string) =>
  fireEvent.keyDown(document.activeElement!, { key: name });
/** Radix gives focus back a task after the panel leaves. */
const later = () =>
  act(() => new Promise<void>((resolve) => setTimeout(resolve, 0)));

describe("TreeSelect", () => {
  it("is a combobox named by its label, which opens a tree", () => {
    draw({ description: "What the client does", required: true });
    expect(field()).toHaveAccessibleName(/^Client type/);
    expect(field()).toHaveAccessibleDescription("What the client does");
    expect(field()).toHaveAttribute("aria-haspopup", "tree");
    expect(field()).toHaveAttribute("aria-expanded", "false");
    expect(field()).toHaveAttribute("aria-required", "true");
    expect(field()).not.toHaveAttribute("aria-controls");
    expect(field()).toHaveTextContent("Choose a type");
    expect(field()).toHaveAttribute("data-placeholder");
    open();
    expect(field()).toHaveAttribute("aria-expanded", "true");
    expect(field().getAttribute("aria-controls")).toBe(tree()!.id);
    expect(tree()).toHaveAccessibleName("Client type");
    // The panel is no dialog of its own.
    expect(screen.queryByRole("dialog")).toBeNull();
  });

  it("shows the path to the choice, its marks not read", () => {
    draw({ value: "ward" });
    expect(field()).toHaveTextContent("Healthcare › Hospital › Ward");
    expect(field()).not.toHaveAttribute("data-placeholder");
    expect(
      Array.from(field().querySelectorAll('[aria-hidden="true"]'))
        .map((mark) => mark.textContent)
        .filter(Boolean),
    ).toEqual(["›", "›"]);
  });

  it("cuts the path at its start: its box runs the other way, in both directions", () => {
    const { unmount } = draw({ value: "clinic" });
    const boxes = () =>
      Array.from(field().querySelectorAll("bdi[dir]")).map((box) =>
        box.getAttribute("dir"),
      );
    expect(boxes()).toEqual(["ltr", "rtl", "ltr"]);
    unmount();
    render(
      <ThemeProvider dir="rtl">
        <TreeSelect label="Client type" data={DATA} value="clinic" />
      </ThemeProvider>,
    );
    expect(boxes()).toEqual(["rtl", "ltr", "rtl"]);
    // Each name keeps its own letters' direction and its place in the path.
    expect(
      Array.from(field().querySelectorAll("bdi:not([dir])")).map(
        (name) => name.textContent,
      ),
    ).toEqual(["Healthcare", "Clinic"]);
  });

  it("opens at the choice, with its branch open and focus on it", () => {
    draw({ defaultValue: "ward" });
    open();
    expect(rows()).toEqual([
      "Aviation",
      "Healthcare",
      "Clinic",
      "Hospital",
      "Ward",
      "Closed",
      "Retail",
    ]);
    expect(row("Ward")).toHaveFocus();
    expect(row("Ward")).toHaveAttribute("aria-selected", "true");
  });

  it("opens at the first row with nothing chosen, by either arrow too", async () => {
    draw();
    for (const name of ["ArrowDown", "ArrowUp"]) {
      field().focus();
      key(name);
      expect(rows()).toEqual(["Aviation", "Healthcare", "Retail"]);
      expect(row("Aviation")).toHaveFocus();
      key("Escape");
      await later();
      expect(tree()).toBeNull();
      expect(field()).toHaveFocus();
    }
  });

  it("draws an item's own icon, and no folder or file", () => {
    draw({
      data: [
        { id: "a", name: "Aviation", icon: <i data-testid="plane" /> },
        { id: "b", name: "Healthcare", children: [{ id: "c", name: "C" }] },
      ],
    });
    open();
    expect(row("Aviation")).toContainElement(screen.getByTestId("plane"));
    // The disclosure alone.
    expect(row("Healthcare").querySelectorAll("svg")).toHaveLength(1);
    expect(row("Aviation").querySelectorAll("svg")).toHaveLength(0);
  });

  it("chooses a parent, which its arrow alone opens, and gives focus back", async () => {
    const { heard } = draw();
    open();
    fireEvent.click(row("Healthcare").querySelector("[data-tree-disclosure]")!);
    expect(rows()).toContain("Clinic");
    expect(heard).toEqual([]);
    fireEvent.click(row("Healthcare"));
    expect(heard).toEqual([["healthcare", DATA[1]]]);
    await later();
    expect(tree()).toBeNull();
    expect(field()).toHaveTextContent("Healthcare");
    expect(field()).toHaveFocus();
  });

  it("with leavesOnly, a press or Enter on a parent opens it", async () => {
    const { heard } = draw({ leavesOnly: true });
    open();
    fireEvent.click(row("Healthcare"));
    expect(rows()).toContain("Clinic");
    row("Retail").focus();
    key("Enter");
    expect(rows()).toContain("Mall");
    expect(heard).toEqual([]);
    expect(row("Healthcare")).toHaveAttribute("aria-selected", "false");
    row("Mall").focus();
    key("Enter");
    expect(heard).toEqual([["mall", DATA[2].children![0]]]);
    await later();
    expect(field()).toHaveTextContent("Retail › Mall");
  });

  it("moves by the arrows, Home, End and letters, and never chooses by them", () => {
    const { heard } = draw({ value: "clinic" });
    open();
    key("End");
    expect(row("Retail")).toHaveFocus();
    key("ArrowRight");
    expect(rows()).toContain("Mall");
    key("ArrowRight");
    expect(row("Mall")).toHaveFocus();
    key("ArrowLeft");
    key("ArrowLeft");
    expect(rows()).not.toContain("Mall");
    key("Home");
    expect(row("Aviation")).toHaveFocus();
    key("h");
    expect(row("Healthcare")).toHaveFocus();
    expect(heard).toEqual([]);
    fireEvent.click(row("Closed"));
    expect(heard).toEqual([]);
    expect(tree()).toBeInTheDocument();
  });

  it("shows the app's value, and asks to change it", async () => {
    const { heard, again } = draw({ value: "aviation" });
    open();
    fireEvent.click(row("Retail"));
    expect(heard).toHaveLength(1);
    expect(field()).toHaveTextContent("Aviation");
    again({ value: "retail" });
    expect(field()).toHaveTextContent("Retail");
    again({ value: "" });
    expect(field()).toHaveTextContent("Choose a type");
    again({ value: "gone" });
    expect(field()).toHaveTextContent("Choose a type");
  });

  it("keeps the page behind it out of reach while open, and gives it back", async () => {
    render(
      <>
        <button type="button">Save</button>
        <div role="status" aria-live="polite">
          Saved
        </div>
        <TreeSelect label="Client type" data={DATA} />
      </>,
    );
    const inert = (element: Element) => element.closest("[inert]") !== null;
    const save = screen.getByText("Save");
    open();
    expect(inert(save)).toBe(true);
    expect(inert(field())).toBe(true);
    expect(inert(screen.getByRole("status"))).toBe(false);
    expect(inert(tree()!)).toBe(false);
    key("Escape");
    await later();
    expect(document.querySelector("[inert]")).toBeNull();
    expect(field()).toHaveFocus();
  });

  it("closes on the choice it has already, and says nothing", () => {
    const { heard } = draw({ defaultValue: "clinic" });
    open();
    fireEvent.click(row("Clinic"));
    expect(tree()).toBeNull();
    expect(heard).toEqual([]);
  });

  it("takes open and onOpenChange", () => {
    const said: boolean[] = [];
    const { again } = draw({
      open: false,
      onOpenChange: (next) => said.push(next),
    });
    open();
    expect(said).toEqual([true]);
    expect(tree()).toBeNull();
    again({ open: true });
    expect(tree()).toBeInTheDocument();
  });

  for (const locked of ["disabled", "readOnly"] as const)
    it(`does not open while ${locked}, and closes as it becomes so`, () => {
      const { again, unmount } = draw({ defaultValue: "clinic" });
      open();
      again({ [locked]: true });
      expect(tree()).toBeNull();
      again({ [locked]: false });
      expect(tree()).toBeNull();
      unmount();
      draw({ defaultValue: "clinic", [locked]: true });
      open();
      fireEvent.keyDown(field(), { key: "ArrowDown" });
      expect(tree()).toBeNull();
      expect(field()).toHaveTextContent("Healthcare › Clinic");
      if (locked === "disabled") expect(field()).toBeDisabled();
      else {
        expect(field()).toBeEnabled();
        expect(field()).toHaveAttribute("aria-readonly", "true");
      }
    });

  it("read only, it has a read-only field's grey and its own edge; disabled, a disabled one's", () => {
    const { again } = draw({ readOnly: true, defaultValue: "clinic" });
    expect(field()).toHaveClass("bg-muted", "border-input");
    expect(field()).not.toHaveClass("bg-background");
    again({ disabled: true });
    expect(field()).not.toHaveClass("bg-muted");
    again({ readOnly: false });
    expect(field()).toHaveClass("bg-background");
  });

  it("checks the chosen row at its end, after its meta, for the eye only", () => {
    const { again } = draw({
      defaultOpen: true,
      value: "clinic",
      data: [
        { id: "aviation", name: "Aviation", meta: "12 sites" },
        {
          id: "healthcare",
          name: "Healthcare",
          children: [
            {
              id: "clinic",
              name: "Clinic",
              meta: ({ selected }) => (selected ? "Chosen" : "3 sites"),
            },
          ],
        },
      ],
    });
    const slots = () =>
      within(tree()!)
        .getAllByRole("treeitem")
        .map((item) => {
          const place = item.querySelector('[data-slot="tree-select-check"]')!;
          // The last thing in its row, and there on every row.
          expect(item.textContent!.endsWith(place.textContent!)).toBe(true);
          expect(place.nextElementSibling).toBeNull();
          expect(place).toHaveClass(...SELECT_ITEM_CHECK_SLOT_CLASS.split(" "));
          const check = place.querySelector("svg");
          if (check) {
            expect(check).toHaveClass("kozmos-option-check");
            expect(check).toHaveAttribute("aria-hidden", "true");
          }
          return [item.textContent, !!check];
        });
    expect(slots()).toEqual([
      ["Aviation12 sites", false],
      ["Healthcare", false],
      ["ClinicChosen", true],
    ]);
    again({ value: "aviation" });
    expect(slots()).toEqual([
      ["Aviation12 sites", true],
      ["Healthcare", false],
      ["Clinic3 sites", false],
    ]);
  });

  it("says its error, with Select's edge", () => {
    draw({ error: "Choose the client's type" });
    expect(field()).toBeInvalid();
    expect(field()).toHaveAccessibleDescription("Choose the client's type");
    expect(field()).toHaveClass("border-destructive");
    expect(screen.getByRole("alert")).toHaveTextContent(
      "Choose the client's type",
    );
  });

  it("is a form's field: its name and value, and required holds it back", () => {
    const { container } = render(
      <form>
        <TreeSelect label="Type" name="type" required data={DATA} />
      </form>,
    );
    const form = container.querySelector("form")!;
    expect(new FormData(form).get("type")).toBe("");
    expect(form.checkValidity()).toBe(false);
    form.querySelector("select")!.focus();
    expect(field()).toHaveFocus();
    open();
    fireEvent.click(row("Aviation"));
    expect(new FormData(form).get("type")).toBe("aviation");
    expect(form.checkValidity()).toBe(true);
  });

  it("sends nothing for a value that is not in the tree", () => {
    const { container } = render(
      <form>
        <TreeSelect
          label="Type"
          name="type"
          required
          data={DATA}
          value="gone"
        />
      </form>,
    );
    const form = container.querySelector("form")!;
    expect(new FormData(form).get("type")).toBe("");
    expect(form.checkValidity()).toBe(false);
  });

  it("gives its ref, class and attributes to the field", () => {
    const ref = React.createRef<HTMLButtonElement>();
    draw({
      ref,
      id: "type",
      className: "mine",
      wrapperClassName: "round",
      "data-testid": "field",
    } as Partial<TreeSelectProps>);
    expect(ref.current).toBe(field());
    expect(field()).toHaveClass("mine", "kozmos-select-trigger");
    expect(field()).toHaveAttribute("id", "type");
    expect(field()).toHaveAttribute("data-testid", "field");
    expect(document.querySelector(".round")).toContainElement(field());
  });
});
