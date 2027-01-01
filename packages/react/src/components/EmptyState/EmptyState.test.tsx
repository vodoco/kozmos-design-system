import {
  cleanup,
  isInaccessible,
  render,
  screen,
  within,
} from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import "@testing-library/jest-dom/vitest";
import { EmptyState } from "./EmptyState";

afterEach(cleanup);

describe("EmptyState", () => {
  it("renders the title and optional description", () => {
    render(
      <EmptyState
        title="No results found"
        description="Try adjusting your filters or search terms."
      />,
    );

    expect(screen.getByText("No results found")).toBeInTheDocument();
    expect(
      screen.getByText("Try adjusting your filters or search terms."),
    ).toBeInTheDocument();
  });

  it("renders optional icon and action content", () => {
    render(
      <EmptyState
        title="No results found"
        icon={<span aria-label="Search icon" />}
        action={<button type="button">Clear filters</button>}
      />,
    );

    expect(screen.getByLabelText("Search icon")).toBeInTheDocument();
    expect(
      screen.getByRole("button", { name: "Clear filters" }),
    ).toBeInTheDocument();
  });

  it("keeps the expected centered empty-state layout classes", () => {
    render(<EmptyState title="Nothing here" data-testid="empty-state" />);

    expect(screen.getByTestId("empty-state")).toHaveClass(
      "flex",
      "items-center",
      "justify-center",
      "p-8",
      "text-center",
    );
  });
});

// GAP-115: the assistant before its model is downloaded says how far the
// download has got where it says why. The bar is the empty state's own,
// between the description and the action, named by its label.
describe("EmptyState progress", () => {
  it("draws a named bar with its value, between the description and the action", () => {
    render(
      <EmptyState
        title="The assistant isn't downloaded yet"
        description="It works offline once it's on this device."
        progress={{
          value: 40,
          label: "Downloading the assistant",
          valueText: "12 of 30 MB",
        }}
        action={<button type="button">Back to search</button>}
      />,
    );
    const bar = screen.getByRole("progressbar", {
      name: "Downloading the assistant",
    });
    expect(bar).toHaveAttribute("aria-valuenow", "40");
    expect(bar).toHaveAttribute("aria-valuetext", "12 of 30 MB");
    expect(screen.getByText("12 of 30 MB")).toBeVisible();
    const description = screen.getByText(
      "It works offline once it's on this device.",
    );
    const action = screen.getByRole("button", { name: "Back to search" });
    expect(
      description.compareDocumentPosition(bar) &
        Node.DOCUMENT_POSITION_FOLLOWING,
    ).toBeTruthy();
    expect(
      bar.compareDocumentPosition(action) & Node.DOCUMENT_POSITION_FOLLOWING,
    ).toBeTruthy();
  });

  it("draws no bar without progress", () => {
    render(<EmptyState title="No results" />);
    expect(screen.queryByRole("progressbar")).toBeNull();
  });
});

// The natives clamp the value; Radix does not. A value past either end made
// it log an error, mark the bar indeterminate, draw it empty and drop
// aria-valuenow and aria-valuetext.
describe("EmptyState progress out of range", () => {
  it.each([
    [120, 100, "complete"],
    [100.0000001, 100, "complete"],
    [-1, 0, "loading"],
    [Number.NaN, 0, "loading"],
  ])("draws %s as %s", (value, expected, state) => {
    const error = vi.spyOn(console, "error").mockImplementation(() => {});
    try {
      render(
        <EmptyState
          title="Downloading"
          progress={{ value, label: "Downloading the assistant" }}
        />,
      );
      const bar = screen.getByRole("progressbar", {
        name: "Downloading the assistant",
      });
      expect(bar).toHaveAttribute("aria-valuenow", String(expected));
      expect(bar).toHaveAttribute("aria-valuetext", `${expected}%`);
      expect(bar).toHaveAttribute("data-state", state);
      expect(error).not.toHaveBeenCalled();
    } finally {
      error.mockRestore();
    }
  });
});

describe("EmptyState progress layout", () => {
  const block = () =>
    document.querySelector("[data-empty-state-progress]") as HTMLElement;

  // The natives leave their stack's gap above the bar, 16 or 8 compact, from
  // the description or, without one, from the title. The title's own bottom
  // margin is 4 (2 compact), so the bar tops it up.
  it.each([
    ["default", true, []],
    ["default", false, ["mt-3"]],
    ["compact", true, ["mt-2"]],
    ["compact", false, ["mt-1.5"]],
  ] as const)(
    "leaves the natives' gap above the bar (%s, description: %s)",
    (size, withDescription, classes) => {
      render(
        <EmptyState
          title="The assistant isn't downloaded yet"
          description={
            withDescription
              ? "It works offline once it's on this device."
              : undefined
          }
          size={size}
          progress={{ value: 40, label: "Downloading the assistant" }}
        />,
      );
      const margins = [...block().classList].filter((name) =>
        name.startsWith("mt-"),
      );
      expect(margins).toEqual(classes);
    },
  );

  // The natives align the label to the leading edge; the empty state centres
  // its text, and a label that wraps sat centred under the title.
  it("aligns the label to the leading edge", () => {
    render(
      <EmptyState
        title="Downloading"
        progress={{ value: 40, label: "Downloading the assistant" }}
      />,
    );
    expect(block()).toHaveClass("text-start");
  });

  // The natives expose one element. The label is the bar's name, so in
  // browse mode a screen reader read it twice: as text, then as the bar.
  it("reads the label once, as the bar's name", () => {
    render(
      <EmptyState
        title="Downloading"
        progress={{
          value: 40,
          label: "Downloading the assistant",
          valueText: "12 of 30 MB",
        }}
      />,
    );
    const bar = screen.getByRole("progressbar", {
      name: "Downloading the assistant",
    });
    expect(bar).toHaveAccessibleName("Downloading the assistant");
    const label = screen.getByText("Downloading the assistant");
    expect(label).toBeVisible();
    expect(isInaccessible(label)).toBe(true);
    expect(isInaccessible(screen.getByText("12 of 30 MB"))).toBe(true);
    expect(isInaccessible(bar)).toBe(false);
  });
});

describe("EmptyState list (GAP-165)", () => {
  it("draws a list under the description, its items in order", () => {
    render(
      <EmptyState
        title="No Map Content Found"
        description="Nothing on this level matches."
        list={["Check the level", "Clear the filters", "Try another name"]}
        listLabel="What to try"
        action={<button type="button">Add content</button>}
      />,
    );
    const list = screen.getByRole("list", { name: "What to try" });
    const items = within(list).getAllByRole("listitem");
    expect(items.map((item) => item.textContent)).toEqual([
      "Check the level",
      "Clear the filters",
      "Try another name",
    ]);
    // Read in order: title, description, list, action.
    const description = screen.getByText("Nothing on this level matches.");
    const action = screen.getByRole("button", { name: "Add content" });
    expect(
      description.compareDocumentPosition(list) &
        Node.DOCUMENT_POSITION_FOLLOWING,
    ).toBeTruthy();
    expect(
      list.compareDocumentPosition(action) & Node.DOCUMENT_POSITION_FOLLOWING,
    ).toBeTruthy();
  });

  it("takes inline content in an item", () => {
    render(
      <EmptyState
        title="No Map Content Found"
        list={[
          <a key="guide" href="#help">
            Read the guide
          </a>,
          "Clear the filters",
        ]}
      />,
    );
    expect(
      within(screen.getByRole("list")).getByRole("link", {
        name: "Read the guide",
      }),
    ).toBeInTheDocument();
  });

  it("draws nothing for an empty list", () => {
    const { rerender } = render(
      <EmptyState title="No Map Content Found" list={["Clear the filters"]} />,
    );
    expect(screen.getByRole("list")).toBeInTheDocument();
    rerender(<EmptyState title="No Map Content Found" list={[]} />);
    expect(screen.queryByRole("list")).toBeNull();
  });
});

// GAP-213, decision 194: a tone draws an emotion's surface and edge.
describe("EmptyState tone", () => {
  const EMOTIONS = [
    "themed",
    "neutral",
    "success",
    "danger",
    "informative",
    "alert",
  ] as const;

  it.each(EMOTIONS)(
    "%s: the card is the emotion's surface, edged in its text colour, its words in its ink",
    (tone) => {
      const { container } = render(
        <EmptyState
          tone={tone}
          icon={<svg data-testid="icon" />}
          title="No Map Content Found"
          description="Nothing on this level matches your search."
          list={["Check the building and level"]}
        />,
      );
      const root = container.firstElementChild as HTMLElement;
      expect(root).toHaveAttribute("data-tone", tone);
      expect(root.style.getPropertyValue("--kz-emotion-surface")).toBe(
        `var(--semantics-emotion-${tone}-surface)`,
      );
      expect(root.style.getPropertyValue("--kz-emotion-on-surface")).toBe(
        `var(--semantics-emotion-${tone}-on-surface)`,
      );
      expect(root.style.getPropertyValue("--kz-emotion-text")).toBe(
        `var(--semantics-emotion-${tone}-text)`,
      );
      expect(root).toHaveClass(
        "rounded-container",
        "border",
        "border-[var(--kz-emotion-text)]",
        "bg-[var(--kz-emotion-surface)]",
      );
      for (const words of [
        "No Map Content Found",
        "Nothing on this level matches your search.",
      ]) {
        expect(screen.getByText(words)).toHaveClass(
          "text-[var(--kz-emotion-on-surface)]",
        );
        expect(screen.getByText(words)).not.toHaveClass(
          "text-muted-foreground",
          "text-foreground",
        );
      }
      expect(screen.getByRole("list")).toHaveClass(
        "text-[var(--kz-emotion-on-surface)]",
      );
      const disc = screen.getByTestId("icon").parentElement!;
      expect(disc).toHaveClass(
        "bg-background",
        "text-[var(--kz-emotion-text)]",
      );
      expect(disc).not.toHaveClass("bg-muted", "text-muted-foreground");
    },
  );

  it("with no tone it is unchanged: on the page, no edge, no emotion", () => {
    const { container } = render(
      <EmptyState
        icon={<svg data-testid="icon" />}
        title="No results"
        description="Try another search."
      />,
    );
    const root = container.firstElementChild as HTMLElement;
    expect(root).not.toHaveAttribute("data-tone");
    expect(root).not.toHaveAttribute("style");
    expect(root.className).toBe(
      "flex flex-col items-center justify-center p-8 text-center h-full w-full",
    );
    expect(screen.getByTestId("icon").parentElement!.className).toBe(
      "mb-4 flex items-center justify-center text-muted-foreground w-16 h-16 rounded-pill bg-muted",
    );
  });

  it("keeps the caller's style over the tone's", () => {
    const { container } = render(
      <EmptyState
        tone="alert"
        title="No Map Content Found"
        style={{ maxWidth: 440 }}
      />,
    );
    const root = container.firstElementChild as HTMLElement;
    expect(root.style.maxWidth).toBe("440px");
    expect(root.style.getPropertyValue("--kz-emotion-surface")).toBe(
      "var(--semantics-emotion-alert-surface)",
    );
  });
});

// GAP-326: where the empty state is a page's main message, a reader going by
// headings finds it.
describe("EmptyState titleLevel", () => {
  it("draws the title as text, with no heading, when unset", () => {
    render(<EmptyState title="No client access" />);
    expect(screen.queryByRole("heading")).toBeNull();
    expect(screen.getByText("No client access").tagName).toBe("P");
  });

  it.each([2, 3, 4, 5, 6] as const)(
    "draws the title as an h%s, in the title's own type",
    (titleLevel) => {
      const { rerender } = render(<EmptyState title="No client access" />);
      const plain = screen.getByText("No client access").className;

      rerender(<EmptyState title="No client access" titleLevel={titleLevel} />);
      const heading = screen.getByRole("heading", {
        level: titleLevel,
        name: "No client access",
      });
      expect(heading.tagName).toBe(`H${titleLevel}`);
      expect(heading.className).toBe(plain);
    },
  );
});
