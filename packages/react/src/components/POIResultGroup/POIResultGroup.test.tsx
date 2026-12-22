import { act, fireEvent, render, screen } from "@testing-library/react";
import type { POIPresentation } from "@kozmos-ds/product-contracts";
import { afterEach, describe, expect, it, vi } from "vitest";
import { defaultPOIResultGroupShowMoreLabel } from "../../recipes/poi-result-group";
import { POIResultGroup, type POIResultGroupItem } from "./POIResultGroup";

const branch = (id: string, floorLabel: string): POIResultGroupItem => {
  const poi: POIPresentation = {
    id,
    name: "Starbucks",
    floorId: id,
    floorLabel,
    media: [],
    actions: ["navigate"],
  };
  return {
    poi,
    result: {
      poiId: id,
      resultIndex: 0,
      selected: false,
      featured: false,
      floorId: id,
    },
  };
};

const nine = [
  branch("a", "Current floor"),
  ...Array.from({ length: 8 }, (_, i) => branch(`b${i}`, `Floor ${i + 2}`)),
];

describe("POIResultGroup", () => {
  it("shows one branch and counts what it is hiding, not what it holds", () => {
    // Nine Starbucks, one shown: the bar says "Show 8 more", not "Show 9".
    render(<POIResultGroup items={nine} onSelect={vi.fn()} />);
    expect(screen.getAllByRole("article")).toHaveLength(1);
    expect(screen.getByRole("button", { name: /Show 8 more/ })).toBeVisible();
  });

  it("says what it hides in its default words, given no words or undefined", () => {
    // The default is the shared recipe's named function now, as Vue's is:
    // the words it draws are the inline default's, "Show N more".
    for (const showMoreLabel of [{}, { showMoreLabel: undefined }])
      for (const collapsedCount of [0, 1, 8]) {
        const { unmount } = render(
          <POIResultGroup
            items={nine}
            collapsedCount={collapsedCount}
            onSelect={vi.fn()}
            {...showMoreLabel}
          />,
        );
        const hidden = 9 - collapsedCount;
        expect(defaultPOIResultGroupShowMoreLabel(hidden)).toBe(
          `Show ${hidden} more`,
        );
        expect(
          screen.getByRole("button", { name: `Show ${hidden} more` }),
        ).toBeVisible();
        unmount();
      }
  });

  it("opens to every branch and closes again", () => {
    render(<POIResultGroup items={nine} onSelect={vi.fn()} />);
    fireEvent.click(screen.getByRole("button", { name: /Show 8 more/ }));
    expect(screen.getAllByRole("article")).toHaveLength(9);

    const hide = screen.getByRole("button", { name: "Hide" });
    expect(hide).toHaveAttribute("aria-expanded", "true");
    fireEvent.click(hide);
    expect(screen.getAllByRole("article")).toHaveLength(1);
  });

  it("keeps each branch's summary in its own language, shown or unfolded (GAP-125)", () => {
    const [first, second] = nine;
    render(
      <POIResultGroup
        items={[
          {
            ...first,
            result: {
              ...first.result,
              summary: "La sucursal más cercana.",
              summaryLanguage: "es",
            },
          },
          {
            ...second,
            result: { ...second.result, summary: "The quietest branch." },
          },
        ]}
        onSelect={vi.fn()}
      />,
    );
    expect(screen.getByText("La sucursal más cercana.")).toHaveAttribute(
      "lang",
      "es",
    );
    fireEvent.click(screen.getByRole("button", { name: /Show 1 more/ }));
    expect(screen.getByText("The quietest branch.")).not.toHaveAttribute(
      "lang",
    );
  });

  it("offers no control when there is nothing folded away", () => {
    render(
      <POIResultGroup
        items={[branch("only", "Current floor")]}
        onSelect={vi.fn()}
      />,
    );
    expect(
      screen.queryByRole("button", { name: /Show|Hide/ }),
    ).not.toBeInTheDocument();
  });

  it("draws its members as rows, so nine borders do not sit inside one", () => {
    const { container } = render(
      <POIResultGroup defaultExpanded items={nine} onSelect={vi.fn()} />,
    );
    const rows = container.querySelectorAll("[data-appearance='row']");
    expect(rows).toHaveLength(9);
    for (const row of rows) expect(row.className).not.toMatch(/\bborder\b/);
  });

  it("numbers each member before its name when told to, and only then", () => {
    const numbered = [0, 1, 2].map((index) => {
      const item = branch(`n${index}`, `Floor ${index + 1}`);
      return { ...item, result: { ...item.result, resultIndex: index + 4 } };
    });
    const { container, rerender } = render(
      <POIResultGroup defaultExpanded items={numbered} onSelect={vi.fn()} />,
    );
    expect(container.querySelectorAll("[data-tab='number']")).toHaveLength(0);

    rerender(
      <POIResultGroup
        defaultExpanded
        items={numbered}
        numbered
        onSelect={vi.fn()}
      />,
    );
    expect(
      Array.from(container.querySelectorAll("[data-tab='number']")).map(
        (node) => node.textContent,
      ),
    ).toEqual(["4", "5", "6"]);
    expect(
      screen.getAllByRole("button", { name: /^\d, Starbucks/ }),
    ).toHaveLength(3);
    expect(container.querySelector("section")).not.toHaveAttribute("numbered");
  });

  it("keeps a grouped result as capable as an ungrouped one", () => {
    // Story 5 AC3 and Story 4 AC6 must hold inside a group too.
    const onSelect = vi.fn();
    const onAction = vi.fn();
    const item = branch("a", "Current floor");
    render(
      <POIResultGroup
        items={[
          {
            ...item,
            result: {
              ...item.result,
              selected: true,
              actions: [{ action: "navigate" as const, label: "Go" }],
            },
          },
        ]}
        onAction={onAction}
        onSelect={onSelect}
      />,
    );
    fireEvent.click(screen.getByRole("button", { name: "Go" }));
    expect(onAction).toHaveBeenCalledWith("navigate", "a");
  });

  it("lets a product own the expanded state", () => {
    const onExpandedChange = vi.fn();
    render(
      <POIResultGroup
        expanded={false}
        items={nine}
        onExpandedChange={onExpandedChange}
        onSelect={vi.fn()}
      />,
    );
    fireEvent.click(screen.getByRole("button", { name: /Show 8 more/ }));
    expect(onExpandedChange).toHaveBeenCalledWith(true);
    expect(screen.getAllByRole("article")).toHaveLength(1);
  });

  describe("the header of an open group (decision 293)", () => {
    const header = () =>
      document.querySelector<HTMLElement>(".kozmos-poi-result-group-header");

    it("says the group's name and how many it holds, and folds it", () => {
      render(<POIResultGroup items={nine} label="Coffee" onSelect={vi.fn()} />);
      expect(header()).toBeNull();
      fireEvent.click(screen.getByRole("button", { name: "Show 8 more" }));
      // The members it holds, not the ones it hid.
      expect(header()).toHaveTextContent(/^Starbucks9Hide$/);
      // Before the members, so it is read and reached first.
      expect(header()!.nextElementSibling).toBe(screen.getByRole("list"));
      expect(screen.getByRole("region", { name: "Coffee" })).toBeVisible();

      const hide = screen.getByRole("button", { name: "Hide Starbucks" });
      expect(hide).toHaveAttribute("aria-expanded", "true");
      expect(hide).toHaveAttribute(
        "aria-controls",
        screen.getByRole("list").id,
      );
      // The end's Hide stays, in its own words.
      expect(screen.getByRole("button", { name: "Hide" })).toBeVisible();
      fireEvent.click(hide);
      expect(screen.getAllByRole("article")).toHaveLength(1);
      expect(header()).toBeNull();
    });

    it("draws none for a group with nothing to fold", () => {
      for (const items of [nine.slice(0, 1), nine.slice(0, 3)]) {
        const { unmount } = render(
          <POIResultGroup
            collapsedCount={3}
            defaultExpanded
            items={items}
            onSelect={vi.fn()}
          />,
        );
        expect(header()).toBeNull();
        unmount();
      }
    });

    it("takes the product's words for the name, the count and Hide", () => {
      const [first, ...rest] = nine;
      const named = {
        poi: first.poi,
        result: { ...first.result, nameLanguage: "en-US" },
      };
      const { rerender } = render(
        <POIResultGroup
          defaultExpanded
          items={[named, ...rest]}
          onSelect={vi.fn()}
        />,
      );
      // The first member's name is in its own language, as its card's is.
      const name = () => header()!.querySelector("[id]")!;
      expect(name()).toHaveTextContent("Starbucks");
      expect(name()).toHaveAttribute("lang", "en-US");
      rerender(
        <POIResultGroup
          defaultExpanded
          hideLabel="Weniger"
          items={[named, ...rest]}
          name="Kaffeehäuser"
          onSelect={vi.fn()}
          resultCountLabel="9 Ergebnisse"
        />,
      );
      expect(header()).toHaveTextContent(/^Kaffeehäuser9 ErgebnisseWeniger$/);
      expect(name()).not.toHaveAttribute("lang");
      expect(
        screen.getByRole("button", { name: "Weniger Kaffeehäuser" }),
      ).toBeVisible();
      expect(document.querySelector("section")).not.toHaveAttribute("name");
    });
  });

  describe("Hide goes back to the group (decision 293)", () => {
    // jsdom lays nothing out, so the geometry is stated: a 200px tall view
    // at y=100, a header 48 tall, and the group where `at` says.
    const rect = (top: number, height: number) =>
      new DOMRect(0, top, 320, height);
    let undo = () => {};
    afterEach(() => undo());
    function layOut(at: { open: number; folded: number; member?: number }) {
      const calls: [string, ScrollToOptions | undefined][] = [];
      const original = HTMLElement.prototype.scrollBy;
      HTMLElement.prototype.scrollBy = function (
        this: HTMLElement,
        options?: ScrollToOptions,
      ) {
        calls.push([this.dataset.testid ?? this.tagName, options]);
      } as typeof original;
      const scrolls = (node: HTMLElement) =>
        ["scroller", "outer"].includes(node.dataset.testid ?? "");
      const spies = [
        vi
          .spyOn(HTMLElement.prototype, "getBoundingClientRect")
          .mockImplementation(function (this: HTMLElement) {
            if (scrolls(this)) return rect(100, 200);
            if (this.tagName === "SECTION")
              return this.dataset.expanded
                ? rect(at.open, 2000)
                : rect(at.folded, 150);
            if (this.tagName === "BUTTON") return rect(at.member ?? 0, 80);
            return rect(0, 0);
          }),
        vi
          .spyOn(HTMLElement.prototype, "offsetHeight", "get")
          .mockReturnValue(48),
        vi
          .spyOn(HTMLElement.prototype, "clientHeight", "get")
          .mockImplementation(function (this: HTMLElement) {
            return scrolls(this) ? 200 : 0;
          }),
        vi
          .spyOn(HTMLElement.prototype, "scrollHeight", "get")
          .mockImplementation(function (this: HTMLElement) {
            return scrolls(this) ? 1000 : 0;
          }),
        vi.spyOn(window, "scrollBy").mockImplementation((() => {
          calls.push(["page", undefined]);
        }) as typeof window.scrollBy),
      ];
      undo = () => {
        HTMLElement.prototype.scrollBy = original;
        for (const spy of spies) spy.mockRestore();
        undo = () => {};
      };
      return calls;
    }
    const inScrollers = (group: React.ReactElement, reduced = false) => (
      <div
        data-kozmos-motion={reduced ? "reduced" : undefined}
        data-testid="outer"
        style={{ overflowY: "auto" }}
      >
        <div data-testid="scroller" style={{ overflowY: "auto" }}>
          {group}
        </div>
      </div>
    );

    it("from either place, to the top of the list's own scroller, with focus on Show more", () => {
      for (const name of ["Hide Starbucks", "Hide"]) {
        const calls = layOut({ open: -900, folded: -900 });
        const { unmount } = render(
          inScrollers(
            <POIResultGroup defaultExpanded items={nine} onSelect={vi.fn()} />,
          ),
        );
        fireEvent.click(screen.getByRole("button", { name }));
        expect(
          screen.getByRole("button", { name: "Show 8 more" }),
        ).toHaveFocus();
        // The group's top (-900) to the view's (100), and 12px above it.
        expect(calls).toEqual([
          ["scroller", { top: -1012, behavior: "smooth" }],
        ]);
        unmount();
        undo();
      }
    });

    it("jumps when motion is reduced, and stays where a group is in view already", () => {
      let calls = layOut({ open: -900, folded: -900 });
      const group = (
        <POIResultGroup defaultExpanded items={nine} onSelect={vi.fn()} />
      );
      const { unmount } = render(inScrollers(group, true));
      fireEvent.click(screen.getByRole("button", { name: "Hide" }));
      expect(calls).toEqual([["scroller", { top: -1012, behavior: "auto" }]]);
      unmount();
      undo();

      calls = layOut({ open: 130, folded: 130 });
      render(inScrollers(group));
      fireEvent.click(screen.getByRole("button", { name: "Hide" }));
      expect(screen.getByRole("button", { name: "Show 8 more" })).toHaveFocus();
      expect(calls).toEqual([]);
    });

    it("waits for a product that holds it, and does nothing when it refuses or the reader moves on", () => {
      const calls = layOut({ open: -900, folded: -900 });
      const onExpandedChange = vi.fn();
      const group = (expanded: boolean) =>
        inScrollers(
          <POIResultGroup
            expanded={expanded}
            items={nine}
            onExpandedChange={onExpandedChange}
            onSelect={vi.fn()}
          />,
        );
      const { rerender } = render(group(true));
      const press = () => {
        const hide = screen.getByRole("button", { name: "Hide Starbucks" });
        act(() => hide.focus());
        fireEvent.click(hide);
      };
      press();
      // Refused, or not yet: nothing moves.
      rerender(group(true));
      expect(onExpandedChange).toHaveBeenCalledExactlyOnceWith(false);
      expect(calls).toEqual([]);
      expect(
        screen.getByRole("button", { name: "Hide Starbucks" }),
      ).toHaveFocus();
      // Then it answers.
      rerender(group(false));
      expect(screen.getByRole("button", { name: "Show 8 more" })).toHaveFocus();
      expect(calls).toHaveLength(1);

      // Folded by the product alone, or after the reader's next press: the
      // reader's place and focus are their own.
      rerender(group(true));
      rerender(group(false));
      expect(calls).toHaveLength(1);
      rerender(group(true));
      press();
      fireEvent.pointerDown(document.body);
      rerender(group(false));
      expect(calls).toHaveLength(1);
    });

    it("brings a control the keyboard reaches out from under the header", () => {
      // The view's top is 100 and the header 48 tall: 120 is under it.
      const calls = layOut({ open: 0, folded: 0, member: 120 });
      const onFocus = vi.fn();
      render(
        inScrollers(
          <POIResultGroup
            defaultExpanded
            items={nine}
            onFocus={onFocus}
            onSelect={vi.fn()}
          />,
        ),
      );
      const [header, member] = screen.getAllByRole("button");
      const matches = vi
        .spyOn(HTMLElement.prototype, "matches")
        .mockReturnValue(true);
      act(() => header.focus());
      expect(calls).toEqual([]);
      act(() => member.focus());
      expect(calls).toEqual([["scroller", { top: -40, behavior: "instant" }]]);
      // A press has it where it is.
      matches.mockReturnValue(false);
      act(() => member.blur());
      act(() => member.focus());
      expect(calls).toHaveLength(1);
      expect(onFocus).toHaveBeenCalledTimes(3);
      matches.mockRestore();
    });
  });
});
