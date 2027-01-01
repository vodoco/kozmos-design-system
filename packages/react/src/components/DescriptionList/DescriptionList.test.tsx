import "@testing-library/jest-dom/vitest";
import { fireEvent, render, screen, within } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { DescriptionList, DescriptionListItem } from "./DescriptionList";
import { Badge } from "../Badge";
import { IconButton } from "../IconButton";

// GAP-221, decision 199: a value under each label, with no field chrome,
// announced as label and value.
describe("DescriptionList (GAP-221)", () => {
  it("is a <dl> whose items are each a <dt> and its <dd>, a term and its definition", () => {
    render(
      <DescriptionList aria-label="Unit">
        <DescriptionListItem label="Name" value="Gate A12" />
        <DescriptionListItem label="Featured" value={true} />
        <DescriptionListItem label="Hidden from visitors" value={false} />
      </DescriptionList>,
    );
    const list = screen.getByLabelText("Unit");
    expect(list.tagName).toBe("DL");
    expect(list).toHaveAttribute("data-layout", "stack");
    const terms = within(list).getAllByRole("term");
    const definitions = within(list).getAllByRole("definition");
    expect(terms.map((term) => term.textContent)).toEqual([
      "Name",
      "Featured",
      "Hidden from visitors",
    ]);
    // A yes or a no is said in words.
    expect(definitions.map((value) => value.textContent)).toEqual([
      "Gate A12",
      "Yes",
      "No",
    ]);
    // Each term is followed by its own definition.
    expect(terms[0].nextElementSibling).toBe(definitions[0]);
  });

  it("takes tags, children as the value, words for yes and no, and an action after the value", () => {
    render(
      <DescriptionList layout="row" aria-label="Unit">
        <DescriptionListItem label="Personas">
          <Badge>Visitor</Badge>
          <Badge>Staff</Badge>
        </DescriptionListItem>
        <DescriptionListItem
          label="Accessible"
          value={true}
          yesLabel="Evet"
          noLabel="Hayır"
        />
        <DescriptionListItem
          label="FID"
          value="f-1209"
          action={<IconButton aria-label="Copy FID" size="sm" />}
        />
      </DescriptionList>,
    );
    expect(screen.getByLabelText("Unit")).toHaveAttribute("data-layout", "row");
    const definitions = screen.getAllByRole("definition");
    expect(within(definitions[0]).getByText("Staff")).toBeInTheDocument();
    expect(definitions[1]).toHaveTextContent("Evet");
    const copy = within(definitions[2]).getByRole("button", {
      name: "Copy FID",
    });
    expect(copy.closest(".kozmos-description-list-action")).not.toBeNull();
    expect(definitions[2]).toHaveTextContent("f-1209");
  });

  it("draws no field: no input, no textbox, nothing disabled", () => {
    render(
      <DescriptionList>
        <DescriptionListItem label="Name" value="Gate A12" />
      </DescriptionList>,
    );
    expect(screen.queryByRole("textbox")).toBeNull();
    expect(document.querySelector("[disabled],[aria-disabled]")).toBeNull();
  });
});

// GAP-331: a long value shows its first lines and a link that shows the rest.
// Whether it runs past them is a browser's to say (e2e/DescriptionListLines);
// here its box says so.
describe("DescriptionListItem maxLines (GAP-331)", () => {
  const sized = (scrollHeight: number) => {
    vi.spyOn(HTMLElement.prototype, "scrollHeight", "get").mockReturnValue(
      scrollHeight,
    );
    vi.spyOn(HTMLElement.prototype, "clientHeight", "get").mockReturnValue(60);
  };
  afterEach(() => vi.restoreAllMocks());

  it("shows the rest and folds it again, in the app's words", async () => {
    sized(120);
    render(
      <DescriptionList>
        <DescriptionListItem
          label="Notes"
          value="A long value"
          maxLines={3}
          readMoreLabel="Devamı"
          readLessLabel="Daha az"
        />
      </DescriptionList>,
    );
    const value = screen.getByText("A long value");
    const link = screen.getByRole("button", { name: "Devamı" });
    expect(value).toHaveAttribute("data-clamped");
    expect(value.style.getPropertyValue("--kz-lines")).toBe("3");
    expect(link).toHaveAttribute("aria-expanded", "false");
    expect(link).toHaveAttribute("aria-controls", value.id);
    // Part of the definition, read after the value.
    expect(screen.getByRole("definition")).toContainElement(link);

    fireEvent.click(link);
    expect(value).not.toHaveAttribute("data-clamped");
    expect(link).toHaveAttribute("aria-expanded", "true");
    expect(link).toHaveAccessibleName("Daha az");

    fireEvent.click(link);
    expect(value).toHaveAttribute("data-clamped");
    expect(link).toHaveAccessibleName("Devamı");
  });

  it("says Read more and Read less when no words are given", () => {
    sized(120);
    render(<DescriptionListItem label="Notes" value="Long" maxLines={3} />);
    fireEvent.click(screen.getByRole("button", { name: "Read more" }));
    expect(screen.getByRole("button", { name: "Read less" })).toBeVisible();
  });

  it("draws no link where the value fits, and reads a new value again", () => {
    sized(60);
    const { rerender } = render(
      <DescriptionListItem label="Notes" value="Short" maxLines={3} />,
    );
    expect(screen.queryByRole("button")).toBeNull();
    expect(screen.getByText("Short")).not.toHaveAttribute("data-clamped");

    sized(120);
    rerender(<DescriptionListItem label="Notes" value="Long" maxLines={3} />);
    expect(screen.getByRole("button", { name: "Read more" })).toBeVisible();
  });

  it("draws an item as it was when it is not given", () => {
    sized(120);
    render(<DescriptionListItem label="Notes" value="Long" />);
    expect(screen.queryByRole("button")).toBeNull();
    const value = screen.getByText("Long");
    expect(value.parentElement!.tagName).toBe("DD");
    expect(value).not.toHaveAttribute("id");
  });
});
