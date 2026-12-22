import { fireEvent, render, screen } from "@testing-library/react";
import type { POIPresentation } from "@kozmos-ds/product-contracts";
import { describe, expect, it, vi } from "vitest";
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

    const hide = screen.getByRole("button", { name: /Hide/ });
    expect(hide).toHaveAttribute("aria-expanded", "true");
    fireEvent.click(hide);
    expect(screen.getAllByRole("article")).toHaveLength(1);
  });

  it("turns Show into Hide, the same control, so focus stays on it (decision 293)", () => {
    render(<POIResultGroup items={nine} onSelect={vi.fn()} />);
    const control = screen.getByRole("button", { name: /Show 8 more/ });
    control.focus();
    fireEvent.click(control);
    expect(control).toHaveTextContent("Hide");
    expect(control).toHaveFocus();
    fireEvent.click(control);
    expect(control).toHaveTextContent("Show 8 more");
    expect(control).toHaveFocus();
  });

  it("folds what comes after it closed with nothing to fold (decision 293)", () => {
    const group = (count: number, expanded: boolean) => (
      <POIResultGroup
        expanded={expanded}
        items={nine.slice(0, count)}
        onSelect={vi.fn()}
      />
    );
    const { rerender } = render(group(1, true));
    rerender(group(1, false));
    rerender(group(9, false));
    expect(screen.getAllByRole("article")).toHaveLength(1);
    expect(screen.getByRole("button", { name: "Show 8 more" })).toBeVisible();
  });

  it("goes from a member to Hide on Escape, and folds nothing (decision 293)", () => {
    const heard = vi.fn();
    render(
      <div onKeyDown={(event) => heard(event.key, event.defaultPrevented)}>
        <POIResultGroup items={nine} onSelect={vi.fn()} />
      </div>,
    );
    const control = screen.getByRole("button", { name: /Show 8 more/ });
    const member = (at: number) =>
      screen.getAllByRole("article")[at].querySelector("button")!;

    // Closed, Escape is the product's.
    expect(control).not.toHaveAttribute("aria-keyshortcuts");
    member(0).focus();
    fireEvent.keyDown(member(0), { key: "Escape" });
    expect(member(0)).toHaveFocus();
    expect(heard).toHaveBeenLastCalledWith("Escape", false);

    fireEvent.click(control);
    expect(control).toHaveAttribute("aria-keyshortcuts", "Escape");
    member(6).focus();
    fireEvent.keyDown(member(6), { key: "ArrowDown" });
    expect(member(6)).toHaveFocus();
    fireEvent.keyDown(member(6), { key: "Escape" });
    expect(control).toHaveFocus();
    expect(heard).toHaveBeenLastCalledWith("Escape", true);
    expect(screen.getAllByRole("article")).toHaveLength(9);

    // On Hide it is the product's again.
    fireEvent.keyDown(control, { key: "Escape" });
    expect(heard).toHaveBeenLastCalledWith("Escape", false);
  });

  it("leaves an Escape that something inside a member has taken (decision 293)", () => {
    render(<POIResultGroup items={nine} onSelect={vi.fn()} defaultExpanded />);
    const member = screen.getAllByRole("article")[3].querySelector("button")!;
    member.addEventListener("keydown", (event) => event.preventDefault());
    member.focus();
    fireEvent.keyDown(member, { key: "Escape" });
    expect(member).toHaveFocus();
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
});
