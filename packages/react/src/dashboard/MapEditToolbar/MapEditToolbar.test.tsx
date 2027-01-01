import * as React from "react";
import { act, fireEvent, render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, describe, expect, it, vi } from "vitest";
import "@testing-library/jest-dom/vitest";
import {
  Circle,
  Code02,
  Divider,
  FlipBackward,
  FlipForward,
  Hexagon01,
  MarkerPin01,
  ScissorsCut01,
  Transform,
  XSquare,
} from "@kozmos-ds/icons";
import {
  MapEditToolbar,
  mapEditToolbarItem,
  type MapEditToolbarItem,
} from "./MapEditToolbar";
import { fitMapEditToolbarItems } from "./fit";
import * as dashboard from "../index";

// Cloud's create mode: [Polygon, Point, Circle] | [JSON] | [Undo, Redo, Clear].
const CREATE: MapEditToolbarItem[] = [
  { type: "tool", id: "polygon", label: "Polygon", icon: Hexagon01 },
  { type: "tool", id: "point", label: "Point", icon: MarkerPin01 },
  { type: "tool", id: "circle", label: "Circle", icon: Circle },
  { type: "divider" },
  { type: "tool", id: "json", label: "JSON", icon: Code02 },
  { type: "divider" },
  { type: "action", id: "undo", label: "Undo", icon: FlipBackward },
  {
    type: "action",
    id: "redo",
    label: "Redo",
    icon: FlipForward,
    disabled: true,
  },
  { type: "action", id: "clear", label: "Clear", icon: XSquare },
];

// Cloud's geometry-set mode, with Adjust chosen.
const GEOMETRY: MapEditToolbarItem[] = [
  { type: "tool", id: "adjust", label: "Adjust", icon: Transform },
  { type: "divider" },
  { type: "tool", id: "cut-out", label: "Cut-out", icon: ScissorsCut01 },
  { type: "tool", id: "split", label: "Split", icon: Divider },
  { type: "divider" },
  { type: "action", id: "undo", label: "Undo", icon: FlipBackward },
  { type: "action", id: "clear", label: "Clear", icon: XSquare },
];

const toolbar = () => screen.getByRole("toolbar");
const item = (name: string) => within(toolbar()).getByRole("button", { name });

afterEach(() => {
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
});

describe("MapEditToolbar (CLOUD-UI-005)", () => {
  it("is exported from the dashboard entry", () => {
    expect(dashboard.MapEditToolbar).toBe(MapEditToolbar);
  });

  it("is a labelled, horizontal toolbar on a card", () => {
    render(<MapEditToolbar label="Geometry tools" items={CREATE} />);
    expect(toolbar()).toHaveAccessibleName("Geometry tools");
    expect(toolbar()).toHaveAttribute("aria-orientation", "horizontal");
    expect(toolbar()).toHaveClass(
      "kozmos-map-edit-toolbar",
      "kozmos-surface-solid",
    );
    expect(toolbar().parentElement).toHaveClass(
      "kozmos-map-edit-toolbar-frame",
    );
  });

  it("names every item by its label, and draws its icon hidden", () => {
    render(<MapEditToolbar label="Geometry tools" items={CREATE} />);
    const buttons = within(toolbar()).getAllByRole("button");
    expect(buttons.map((button) => button.textContent)).toEqual([
      "Polygon",
      "Point",
      "Circle",
      "JSON",
      "Undo",
      "Redo",
      "Clear",
    ]);
    for (const button of buttons) {
      expect(button).toHaveAccessibleName(button.textContent!);
      const icon = button.querySelector("svg")!;
      expect(icon).toHaveAttribute("aria-hidden", "true");
      expect(icon).toHaveClass("kozmos-map-edit-toolbar-icon");
    }
  });

  it("draws tools as ToggleButtons with aria-pressed, and actions as plain buttons", () => {
    render(
      <MapEditToolbar
        label="Geometry tools"
        items={CREATE}
        defaultValue="point"
      />,
    );
    expect(item("Polygon")).toHaveAttribute("aria-pressed", "false");
    expect(item("Point")).toHaveAttribute("aria-pressed", "true");
    expect(item("Point")).toHaveAttribute("data-state", "on");
    expect(item("Undo")).not.toHaveAttribute("aria-pressed");
    expect(item("Undo")).toHaveClass("kozmos-button-ghost");
  });

  it("draws dividers between the groups, hidden from assistive technology", () => {
    render(<MapEditToolbar label="Geometry tools" items={CREATE} />);
    const dividers = toolbar().querySelectorAll(
      ".kozmos-map-edit-toolbar-divider",
    );
    expect(dividers).toHaveLength(2);
    for (const divider of dividers) {
      expect(divider).toHaveAttribute("data-orientation", "vertical");
      expect(divider).toHaveAttribute("role", "none");
    }
  });

  describe("one active tool", () => {
    it("chooses the tool pressed, and only that one", async () => {
      const user = userEvent.setup();
      const onValueChange = vi.fn();
      render(
        <MapEditToolbar
          label="Geometry tools"
          items={CREATE}
          onValueChange={onValueChange}
        />,
      );
      await user.click(item("Polygon"));
      expect(onValueChange).toHaveBeenLastCalledWith("polygon");
      expect(item("Polygon")).toHaveAttribute("aria-pressed", "true");
      await user.click(item("Circle"));
      expect(onValueChange).toHaveBeenLastCalledWith("circle");
      expect(
        within(toolbar())
          .getAllByRole("button")
          .filter((button) => button.getAttribute("aria-pressed") === "true"),
      ).toEqual([item("Circle")]);
    });

    it("lets the chosen tool go when it is pressed again", async () => {
      const user = userEvent.setup();
      const onValueChange = vi.fn();
      render(
        <MapEditToolbar
          label="Geometry tools"
          items={CREATE}
          defaultValue="json"
          onValueChange={onValueChange}
        />,
      );
      await user.click(item("JSON"));
      expect(onValueChange).toHaveBeenLastCalledWith(null);
      expect(item("JSON")).toHaveAttribute("aria-pressed", "false");
    });

    it("follows a controlled value, whatever is pressed", async () => {
      const user = userEvent.setup();
      const onValueChange = vi.fn();
      const { rerender } = render(
        <MapEditToolbar
          label="Geometry tools"
          items={GEOMETRY}
          value="adjust"
          onValueChange={onValueChange}
        />,
      );
      await user.click(item("Split"));
      expect(onValueChange).toHaveBeenLastCalledWith("split");
      expect(item("Adjust")).toHaveAttribute("aria-pressed", "true");
      expect(item("Split")).toHaveAttribute("aria-pressed", "false");
      rerender(
        <MapEditToolbar
          label="Geometry tools"
          items={GEOMETRY}
          value="split"
        />,
      );
      expect(item("Split")).toHaveAttribute("aria-pressed", "true");
      expect(item("Adjust")).toHaveAttribute("aria-pressed", "false");
    });
  });

  it("reports an action by its id, and never a disabled one", async () => {
    const user = userEvent.setup();
    const onAction = vi.fn();
    const onValueChange = vi.fn();
    render(
      <MapEditToolbar
        label="Geometry tools"
        items={CREATE}
        onAction={onAction}
        onValueChange={onValueChange}
      />,
    );
    await user.click(item("Undo"));
    expect(onAction).toHaveBeenCalledWith("undo");
    expect(item("Redo")).toBeDisabled();
    await user.click(item("Redo"));
    expect(onAction).toHaveBeenCalledTimes(1);
    expect(onValueChange).not.toHaveBeenCalled();
  });

  // Decision 217 (GAP-284): MAP-619's Merge says why it is unavailable.
  describe("a disabled item with a reason", () => {
    const REASONED: MapEditToolbarItem[] = [
      { type: "tool", id: "adjust", label: "Adjust", icon: Transform },
      {
        type: "tool",
        id: "merge",
        label: "Merge",
        icon: Divider,
        disabled: true,
        disabledReason: "Select two areas to merge them",
      },
      {
        type: "action",
        id: "clear",
        label: "Clear",
        icon: XSquare,
        disabled: true,
        disabledReason: "Nothing to clear",
        tooltip: "Remove every shape",
      },
    ];

    it("stays focusable, says it is unavailable, and is described by its reason", () => {
      render(<MapEditToolbar label="Geometry tools" items={REASONED} />);
      for (const [name, reason] of [
        ["Merge", "Select two areas to merge them"],
        ["Clear", "Nothing to clear"],
      ]) {
        expect(item(name)).not.toBeDisabled();
        expect(item(name)).toHaveAttribute("aria-disabled", "true");
        expect(item(name)).toHaveAccessibleName(name);
        expect(item(name)).toHaveAccessibleDescription(reason);
      }
    });

    it("is reached by the arrow keys", async () => {
      const user = userEvent.setup();
      render(<MapEditToolbar label="Geometry tools" items={REASONED} />);
      await user.tab();
      expect(item("Adjust")).toHaveFocus();
      await user.keyboard("{ArrowRight}");
      expect(item("Merge")).toHaveFocus();
      await user.keyboard("{ArrowRight}");
      expect(item("Clear")).toHaveFocus();
    });

    it("does nothing when clicked, or pressed with Enter or Space", async () => {
      const user = userEvent.setup();
      const onAction = vi.fn();
      const onValueChange = vi.fn();
      render(
        <MapEditToolbar
          label="Geometry tools"
          items={REASONED}
          onAction={onAction}
          onValueChange={onValueChange}
        />,
      );
      await user.click(item("Merge"));
      await user.click(item("Clear"));
      item("Merge").focus();
      await user.keyboard("{Enter}");
      await user.keyboard(" ");
      item("Clear").focus();
      await user.keyboard("{Enter}");
      await user.keyboard(" ");
      expect(onAction).not.toHaveBeenCalled();
      expect(onValueChange).not.toHaveBeenCalled();
      expect(item("Merge")).toHaveAttribute("aria-pressed", "false");
    });

    it("shows its reason as its tooltip, not its tooltip", async () => {
      const user = userEvent.setup();
      render(<MapEditToolbar label="Geometry tools" items={REASONED} />);
      await user.hover(item("Clear"));
      expect(await screen.findByRole("tooltip")).toHaveTextContent(
        "Nothing to clear",
      );
    });

    it("without a reason, a disabled item is unchanged: disabled, skipped, with no tooltip", async () => {
      const user = userEvent.setup();
      const plain = REASONED.map((entry) =>
        entry.type === "divider"
          ? entry
          : { ...entry, disabledReason: undefined },
      );
      render(<MapEditToolbar label="Geometry tools" items={plain} />);
      expect(item("Merge")).toBeDisabled();
      expect(item("Merge")).not.toHaveAttribute("aria-disabled");
      expect(item("Merge")).not.toHaveAccessibleDescription();
      expect(item("Clear")).not.toHaveAccessibleDescription();
      await user.tab();
      await user.keyboard("{ArrowRight}");
      expect(item("Adjust")).toHaveFocus();
    });
  });

  describe("roving focus", () => {
    const tabStops = () =>
      within(toolbar())
        .getAllByRole("button")
        .filter((button) => button.tabIndex === 0);

    it("is one tab stop: the chosen tool, else the first item", () => {
      const { rerender } = render(
        <MapEditToolbar label="Geometry tools" items={CREATE} />,
      );
      expect(tabStops()).toEqual([item("Polygon")]);
      rerender(
        <MapEditToolbar label="Geometry tools" items={CREATE} value="json" />,
      );
      expect(tabStops()).toEqual([item("JSON")]);
    });

    it("moves with the arrows, wraps, skips disabled items, and goes to the ends with Home and End", async () => {
      const user = userEvent.setup();
      render(
        <>
          <button type="button">Before</button>
          <MapEditToolbar label="Geometry tools" items={CREATE} />
          <button type="button">After</button>
        </>,
      );
      await user.click(screen.getByRole("button", { name: "Before" }));
      await user.tab();
      expect(item("Polygon")).toHaveFocus();
      await user.keyboard("{ArrowRight}");
      expect(item("Point")).toHaveFocus();
      await user.keyboard("{ArrowRight}{ArrowRight}{ArrowRight}");
      expect(item("Undo")).toHaveFocus();
      // Redo is disabled: skipped.
      await user.keyboard("{ArrowRight}");
      expect(item("Clear")).toHaveFocus();
      await user.keyboard("{ArrowRight}");
      expect(item("Polygon")).toHaveFocus();
      await user.keyboard("{ArrowLeft}");
      expect(item("Clear")).toHaveFocus();
      await user.keyboard("{Home}");
      expect(item("Polygon")).toHaveFocus();
      await user.keyboard("{End}");
      expect(item("Clear")).toHaveFocus();
      expect(tabStops()).toEqual([item("Clear")]);
      // One tab stop: Tab leaves the toolbar, Shift+Tab comes back to Clear.
      await user.tab();
      expect(screen.getByRole("button", { name: "After" })).toHaveFocus();
      await user.tab({ shift: true });
      expect(item("Clear")).toHaveFocus();
    });

    it("moves in the writing direction: ArrowLeft goes forward right to left", () => {
      render(
        <div dir="rtl" style={{ direction: "rtl" }}>
          <MapEditToolbar label="Geometry tools" items={GEOMETRY} />
        </div>,
      );
      act(() => item("Adjust").focus());
      fireEvent.keyDown(item("Adjust"), { key: "ArrowLeft" });
      expect(item("Cut-out")).toHaveFocus();
      fireEvent.keyDown(item("Cut-out"), { key: "ArrowRight" });
      expect(item("Adjust")).toHaveFocus();
    });

    it("leaves a field in the card out of the arrows' order", () => {
      render(
        <MapEditToolbar
          label="Geometry tools"
          items={GEOMETRY.slice(5)}
          field={<input aria-label="GeoJSON" />}
        />,
      );
      const field = screen.getByRole("textbox", { name: "GeoJSON" });
      expect(field.closest(".kozmos-map-edit-toolbar-field")).not.toBeNull();
      act(() => field.focus());
      fireEvent.keyDown(field, { key: "ArrowRight" });
      expect(field).toHaveFocus();
    });
  });

  describe("tooltips", () => {
    it("describes an item by its tooltip, and keeps a pressed tool's look", async () => {
      const user = userEvent.setup();
      render(
        <MapEditToolbar
          label="Geometry tools"
          items={[
            {
              type: "tool",
              id: "polygon",
              label: "Polygon",
              icon: Hexagon01,
              tooltip: "Double click to finish drawing",
            },
            {
              type: "action",
              id: "undo",
              label: "Undo",
              icon: FlipBackward,
              tooltip: "Ctrl+Z",
            },
          ]}
          value="polygon"
        />,
      );
      expect(item("Polygon")).toHaveAccessibleDescription(
        "Double click to finish drawing",
      );
      expect(item("Undo")).toHaveAccessibleDescription("Ctrl+Z");
      expect(item("Polygon")).toHaveAttribute("aria-pressed", "true");
      await user.hover(item("Undo"));
      expect(await screen.findByRole("tooltip")).toHaveTextContent("Ctrl+Z");
    });

    it("makes the tool itself the trigger, still pressed with its tooltip open", async () => {
      const user = userEvent.setup();
      render(
        <MapEditToolbar
          label="Geometry tools"
          items={[
            {
              type: "tool",
              id: "polygon",
              label: "Polygon",
              icon: Hexagon01,
              tooltip: "Double click to finish drawing",
            },
          ]}
          value="polygon"
        />,
      );
      // No box round it: the trigger is the item in the row.
      expect(item("Polygon").parentElement).toHaveClass(
        "kozmos-map-edit-toolbar-items",
      );
      await user.hover(item("Polygon"));
      expect(await screen.findByRole("tooltip")).toHaveTextContent(
        "Double click to finish drawing",
      );
      // The trigger writes its data-state over the ToggleButton's "on"; the
      // pressed look reads aria-pressed (GAP-261), which it leaves alone.
      expect(item("Polygon")).toHaveAttribute("data-state", "delayed-open");
      expect(item("Polygon")).toHaveAttribute("aria-pressed", "true");
      expect(item("Polygon")).toHaveAccessibleName("Polygon");
      expect(item("Polygon")).toHaveAccessibleDescription(
        "Double click to finish drawing",
      );
    });

    it("gives a disabled item none", () => {
      render(
        <MapEditToolbar
          label="Geometry tools"
          items={[
            {
              type: "action",
              id: "redo",
              label: "Redo",
              icon: FlipForward,
              disabled: true,
              tooltip: "Ctrl+Shift+Z",
            },
          ]}
        />,
      );
      expect(item("Redo")).not.toHaveAccessibleDescription();
      expect(item("Redo")).not.toHaveAttribute("aria-describedby");
      expect(item("Redo").querySelector("[hidden]")).toBeNull();
    });
  });

  describe("a tooltip held open, and an item pointed at (GAP-328)", () => {
    const REASON = "Select two areas to merge them";
    const items: MapEditToolbarItem[] = [
      {
        type: "tool",
        id: "adjust",
        label: "Adjust",
        icon: Transform,
        tooltip: "Drag a corner to move it",
      },
      {
        type: "action",
        id: "merge",
        label: "Merge",
        icon: Divider,
        disabled: true,
        disabledReason: REASON,
      },
      { type: "action", id: "clear", label: "Clear", icon: XSquare },
    ];
    const tips = () =>
      screen.queryAllByRole("tooltip").map((tip) => tip.textContent);
    const bar = (openTooltip?: string | null) => (
      <MapEditToolbar
        label="Geometry tools"
        items={items}
        openTooltip={openTooltip}
      />
    );

    it("shows one item's tooltip with no pointer or focus, and follows the id", () => {
      const { rerender } = render(bar("merge"));
      expect(tips()).toEqual([REASON]);
      expect(document.body).toHaveFocus();
      rerender(bar("adjust"));
      expect(tips()).toEqual(["Drag a corner to move it"]);
      // An item with nothing to say, and one that is not there.
      rerender(bar("clear"));
      expect(tips()).toEqual([]);
      rerender(bar("split"));
      expect(tips()).toEqual([]);
      rerender(bar(null));
      expect(tips()).toEqual([]);
    });

    it("stays as the pointer and focus come and go, and Escape puts it away until it is asked for again", async () => {
      const user = userEvent.setup();
      const { rerender } = render(bar("merge"));
      await user.tab();
      expect(item("Adjust")).toHaveFocus();
      expect(tips()).toContain(REASON);
      await user.click(item("Clear"));
      expect(tips()).toEqual([REASON]);
      await user.keyboard("{Escape}");
      expect(tips()).toEqual([]);
      rerender(bar(null));
      rerender(bar("merge"));
      expect(tips()).toEqual([REASON]);
    });

    it("gives a tour step the item, or nothing where there is none", () => {
      const toolbarRef = React.createRef<HTMLDivElement>();
      const merge = mapEditToolbarItem(toolbarRef, "merge");
      expect(merge.current).toBeNull();
      const { unmount } = render(
        <MapEditToolbar
          ref={toolbarRef}
          label="Geometry tools"
          items={items}
        />,
      );
      expect(merge.current).toBe(item("Merge"));
      expect(mapEditToolbarItem(toolbarRef, "split").current).toBeNull();
      unmount();
      expect(merge.current).toBeNull();
    });
  });

  describe("overflow on a narrow map", () => {
    // jsdom lays nothing out: every item is 56 wide, a divider 1 with the
    // stylesheet's 4 + 4 inline margins, and the frame as wide as the map
    // gives it.
    function emulateMap(width: { current: number }) {
      const isDivider = (node: Element) =>
        node.classList.contains("kozmos-map-edit-toolbar-divider");
      vi.spyOn(
        HTMLElement.prototype,
        "getBoundingClientRect",
      ).mockImplementation(function (this: HTMLElement) {
        return new DOMRect(0, 0, isDivider(this) ? 1 : 56, 48);
      });
      const computed = window.getComputedStyle.bind(window);
      vi.spyOn(window, "getComputedStyle").mockImplementation(
        (node: Element, pseudo?: string | null) => {
          const style = computed(node, pseudo);
          if (!isDivider(node)) return style;
          return new Proxy(style, {
            get(target, key) {
              if (key === "marginLeft" || key === "marginRight") return "4px";
              const value = Reflect.get(target, key);
              return typeof value === "function" ? value.bind(target) : value;
            },
          });
        },
      );
      vi.spyOn(HTMLElement.prototype, "clientWidth", "get").mockImplementation(
        function (this: HTMLElement) {
          return this.classList.contains("kozmos-map-edit-toolbar-frame")
            ? width.current
            : 0;
        },
      );
      const observers: Array<() => void> = [];
      vi.stubGlobal(
        "ResizeObserver",
        class {
          constructor(callback: () => void) {
            observers.push(callback);
          }
          observe() {}
          unobserve() {}
          disconnect() {}
        },
      );
      return {
        resize(next: number) {
          width.current = next;
          act(() => observers.forEach((callback) => callback()));
        },
      };
    }

    it("shows every item when they fit, and no More", () => {
      emulateMap({ current: 1000 });
      render(<MapEditToolbar label="Geometry tools" items={CREATE} />);
      expect(within(toolbar()).getAllByRole("button")).toHaveLength(7);
      expect(
        within(toolbar()).queryByRole("button", { name: "More" }),
      ).toBeNull();
    });

    it("puts what does not fit, from the end, behind More", async () => {
      // Polygon, Point, Circle and More: 56 × 4 = 224. The divider after
      // Circle, 1 + 4 + 4, would make 233.
      emulateMap({ current: 230 });
      const user = userEvent.setup();
      const onAction = vi.fn();
      const onValueChange = vi.fn();
      render(
        <MapEditToolbar
          label="Geometry tools"
          items={CREATE}
          onAction={onAction}
          onValueChange={onValueChange}
        />,
      );
      const names = within(toolbar())
        .getAllByRole("button")
        .map((button) => button.textContent);
      expect(names).toEqual(["Polygon", "Point", "Circle", "More"]);
      // No divider is left at the end, before More.
      expect(
        toolbar().querySelectorAll(".kozmos-map-edit-toolbar-divider"),
      ).toHaveLength(0);
      const more = item("More");
      expect(more).toHaveAttribute("aria-haspopup", "menu");
      await user.click(more);
      const menu = await screen.findByRole("menu");
      expect(
        within(menu).getByRole("menuitemcheckbox", { name: "JSON" }),
      ).toHaveAttribute("aria-checked", "false");
      expect(
        within(menu)
          .getAllByRole("menuitem")
          .map((m) => m.textContent),
      ).toEqual(["Undo", "Redo", "Clear"]);
      expect(
        within(menu).getByRole("menuitem", { name: "Redo" }),
      ).toHaveAttribute("aria-disabled", "true");
      // One separator, between the groups: none leads the menu.
      expect(within(menu).getAllByRole("separator")).toHaveLength(1);
      await user.click(within(menu).getByRole("menuitem", { name: "Clear" }));
      expect(onAction).toHaveBeenCalledWith("clear");
      await user.click(item("More"));
      await user.click(
        within(await screen.findByRole("menu")).getByRole("menuitemcheckbox", {
          name: "JSON",
        }),
      );
      expect(onValueChange).toHaveBeenLastCalledWith("json");
    });

    it("gives a tour step the More button for an item in its menu, and shows no tooltip for it (GAP-328)", () => {
      emulateMap({ current: 230 });
      const toolbarRef = React.createRef<HTMLDivElement>();
      render(
        <MapEditToolbar
          ref={toolbarRef}
          label="Geometry tools"
          items={GEOMETRY.map((each) =>
            each.type === "divider" ? each : { ...each, tooltip: each.label },
          )}
          openTooltip="clear"
        />,
      );
      expect(mapEditToolbarItem(toolbarRef, "clear").current).toBe(
        item("More"),
      );
      expect(mapEditToolbarItem(toolbarRef, "adjust").current).toBe(
        item("Adjust"),
      );
      // The toolbar has no such item, in the row or the menu.
      expect(mapEditToolbarItem(toolbarRef, "merge").current).toBeNull();
      expect(screen.queryByRole("tooltip")).toBeNull();
    });

    it("counts an item's inline margins", () => {
      // Seven items and two dividers: 56 × 7 + 1 × 2 = 394 by their boxes,
      // 410 with the dividers' margins, so 400 cannot hold them all.
      const map = emulateMap({ current: 400 });
      render(<MapEditToolbar label="Geometry tools" items={CREATE} />);
      expect(
        within(toolbar()).getByRole("button", { name: "More" }),
      ).toBeInTheDocument();
      map.resize(410);
      expect(within(toolbar()).getAllByRole("button")).toHaveLength(7);
    });

    it("keeps More in the arrows' order", () => {
      emulateMap({ current: 230 });
      render(<MapEditToolbar label="Geometry tools" items={CREATE} />);
      act(() => item("Circle").focus());
      fireEvent.keyDown(item("Circle"), { key: "ArrowRight" });
      expect(item("More")).toHaveFocus();
      fireEvent.keyDown(item("More"), { key: "End" });
      expect(item("More")).toHaveFocus();
    });

    it("refits when its field appears, and gives the items back when it goes (GAP-576)", () => {
      // Seven items of 56 and two dividers of 9: 410. The field takes 56.
      emulateMap({ current: 420 });
      const draw = (field?: React.ReactNode) => (
        <MapEditToolbar label="Geometry tools" items={CREATE} field={field} />
      );
      const more = () =>
        within(toolbar()).queryByRole("button", { name: "More" });
      const { rerender } = render(draw());
      expect(within(toolbar()).getAllByRole("button")).toHaveLength(7);
      expect(more()).toBeNull();
      rerender(draw(<input aria-label="GeoJSON" />));
      expect(more()).toBeInTheDocument();
      expect(within(toolbar()).queryByRole("button", { name: "Clear" })).toBe(
        null,
      );
      rerender(draw());
      expect(within(toolbar()).getAllByRole("button")).toHaveLength(7);
      expect(more()).toBeNull();
    });

    it("refits as the map is resized", () => {
      const map = emulateMap({ current: 1000 });
      render(<MapEditToolbar label="Geometry tools" items={CREATE} />);
      expect(within(toolbar()).getAllByRole("button")).toHaveLength(7);
      map.resize(230);
      expect(within(toolbar()).getAllByRole("button")).toHaveLength(4);
      map.resize(1000);
      expect(within(toolbar()).getAllByRole("button")).toHaveLength(7);
    });
  });

  describe("fitMapEditToolbarItems", () => {
    it("fits everything that fits", () => {
      expect(fitMapEditToolbarItems([56, 56, 1, 56], 169, 56, 0)).toBe(4);
    });
    it("leaves room for More after the items it keeps", () => {
      expect(fitMapEditToolbarItems([56, 56, 1, 56], 168, 56, 0)).toBe(2);
      expect(fitMapEditToolbarItems([56, 56, 1, 56], 120, 56, 4)).toBe(1);
    });
    it("counts the gaps", () => {
      expect(fitMapEditToolbarItems([56, 56], 112, 56, 4)).toBe(0);
      expect(fitMapEditToolbarItems([56, 56], 116, 56, 4)).toBe(2);
    });
  });
});
