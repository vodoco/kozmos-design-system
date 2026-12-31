import { render, screen } from "@testing-library/react";
import { List, ListItem } from "./List";
import { describe, it, expect } from "vitest";

describe("List", () => {
  it("renders correctly", () => {
    render(
      <List>
        <ListItem>Item 1</ListItem>
        <ListItem>Item 2</ListItem>
      </List>,
    );
    expect(screen.getByText("Item 1")).toBeInTheDocument();
    expect(screen.getByText("Item 2")).toBeInTheDocument();
    expect(screen.getAllByRole("listitem")).toHaveLength(2);
  });

  it("supports compact density", () => {
    render(
      <List density="compact" data-testid="list">
        <ListItem>Item 1</ListItem>
      </List>,
    );
    expect(screen.getByTestId("list")).toHaveAttribute(
      "data-density",
      "compact",
    );
  });
});

// GAP-502: a list was always a `<ul>` of rows in a frame, so the steps of an
// answer were lines with their numbers typed in.
describe("List of words", () => {
  const steps = (
    <>
      <ListItem>Open the app</ListItem>
      <ListItem>Choose a desk</ListItem>
    </>
  );

  it("is an ordered list with its numbers the browser's own", () => {
    render(<List marker="number">{steps}</List>);
    const list = screen.getByRole("list");
    expect(list.tagName).toBe("OL");
    expect(list).not.toHaveAttribute("start");
    expect(list).toHaveClass("kozmos-text-list");
    // No frame, no rows' height, and no marker class that would take the
    // numbers away.
    expect(list).not.toHaveClass("border");
    expect(list).not.toHaveClass("list-none");
    expect(list).not.toHaveAttribute("data-density");
    expect(screen.getAllByRole("listitem")).toHaveLength(2);
    expect(list).toHaveTextContent("Open the appChoose a desk");
  });

  it("keeps the number it starts from", () => {
    render(
      <List marker="number" start={4}>
        {steps}
      </List>,
    );
    const list = screen.getByRole("list");
    expect(list.tagName).toBe("OL");
    expect(list).toHaveAttribute("start", "4");
  });

  it("is a bulleted list, and one stands inside another", () => {
    render(
      <List marker="number">
        <ListItem>
          Choose a desk
          <List marker="bullet" start={4}>
            <ListItem>by a window</ListItem>
          </List>
        </ListItem>
      </List>,
    );
    const [outer, inner] = screen.getAllByRole("list");
    expect(outer.tagName).toBe("OL");
    expect(inner.tagName).toBe("UL");
    expect(inner).not.toHaveAttribute("start");
    expect(outer.firstElementChild).toContainElement(inner);
  });

  it("leaves a list of rows as it was", () => {
    render(<List start={4}>{steps}</List>);
    const list = screen.getByRole("list");
    expect(list.tagName).toBe("UL");
    expect(list).not.toHaveAttribute("start");
    expect(list).toHaveAttribute("data-density", "default");
    expect(list).toHaveClass("list-none", "border");
  });
});
