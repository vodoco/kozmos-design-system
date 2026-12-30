import * as React from "react";
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import { axe } from "vitest-axe";
import { Combobox } from "../Combobox";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "../Select";
import {
  ContextMenu,
  ContextMenuContent,
  ContextMenuItem,
  ContextMenuTrigger,
} from "./ContextMenu";

// GAP-499: a header above the rows and outside their role="menu", where the
// picker of what the menu acts on may stand.

// jsdom scrolls nothing, and Select's list scrolls to its choice.
Element.prototype.scrollIntoView ??= () => {};

const FEATURES = ["Gate A12", "Gate A14", "Desk 3"].map((label) => ({
  label,
  value: label,
}));

function FeatureMenu({
  header,
  onCopy,
  onOpenChange,
  headed = true,
  modal,
}: {
  header?: "combobox" | "select";
  onCopy?: (feature: string) => void;
  onOpenChange?: (open: boolean) => void;
  headed?: boolean;
  modal?: boolean;
}) {
  const [feature, setFeature] = React.useState("Gate A12");
  const picker =
    header === "select" ? (
      <Select value={feature} onValueChange={setFeature}>
        <SelectTrigger aria-label="Map feature">
          <SelectValue />
        </SelectTrigger>
        <SelectContent>
          {FEATURES.map(({ value }) => (
            <SelectItem key={value} value={value}>
              {value}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
    ) : (
      <Combobox
        aria-label="Map feature"
        clearable={false}
        options={FEATURES}
        value={feature}
        onValueChange={setFeature}
      />
    );
  return (
    <ContextMenu modal={modal} onOpenChange={onOpenChange}>
      <ContextMenuTrigger>The map</ContextMenuTrigger>
      <ContextMenuContent
        aria-label={`Actions for ${feature}`}
        data-testid="panel"
        header={headed ? picker : undefined}
      >
        <ContextMenuItem disabled>Paste</ContextMenuItem>
        <ContextMenuItem onSelect={() => onCopy?.(feature)}>
          Copy
        </ContextMenuItem>
        <ContextMenuItem>Move</ContextMenuItem>
      </ContextMenuContent>
    </ContextMenu>
  );
}

const open = async (props: React.ComponentProps<typeof FeatureMenu> = {}) => {
  const user = userEvent.setup({ pointerEventsCheck: 0 });
  render(<FeatureMenu {...props} />);
  fireEvent.contextMenu(screen.getByText("The map"));
  await screen.findByRole("menu");
  return user;
};
const field = () => screen.getByRole("combobox", { name: "Map feature" });
const item = (name: string) => screen.getByRole("menuitem", { name });
const said = () =>
  [...screen.getByTestId("panel").children].find(
    (child) => child.getAttribute("role") === "status",
  )!.textContent!;

describe("ContextMenuContent's header (GAP-499)", () => {
  it("stands outside the menu, which is the rows and holds the name", async () => {
    await open();
    const menu = screen.getByRole("menu", { name: "Actions for Gate A12" });
    expect(menu).not.toContainElement(field());
    expect(menu).toContainElement(item("Copy"));
    const panel = screen.getByTestId("panel");
    expect(panel).toContainElement(field());
    expect(panel).not.toHaveAttribute("role");
    expect(panel).not.toHaveAttribute("aria-label");
    expect(panel).not.toHaveAttribute("aria-orientation");
    expect((await axe(panel)).violations).toEqual([]);
  });

  it("changes nothing in a menu that has none", async () => {
    await open({ headed: false });
    const panel = screen.getByTestId("panel");
    expect(panel).toBe(
      screen.getByRole("menu", { name: "Actions for Gate A12" }),
    );
    expect(panel).toHaveFocus();
    expect(panel).toHaveClass("p-3", "rounded-control", "min-w-32");
  });

  it("takes the focus as the menu opens, its text chosen and its list shut", async () => {
    await open();
    const input = field() as HTMLInputElement;
    expect(input).toHaveFocus();
    expect(input).toHaveAttribute("aria-expanded", "false");
    expect([input.selectionStart, input.selectionEnd]).toEqual([0, 8]);
  });

  it("keeps what is typed, and finds no item by it", async () => {
    const user = await open();
    await user.keyboard("m");
    expect(field()).toHaveValue("m");
    await new Promise((resolve) => setTimeout(resolve, 20));
    expect(field()).toHaveFocus();
    expect(field()).toHaveAttribute("aria-expanded", "false");
    await user.keyboard("{Backspace}desk");
    expect(field()).toHaveAttribute("aria-expanded", "true");
  });

  it("goes down to the first item and up from it, and only from it", async () => {
    const user = await open();
    await user.keyboard("{ArrowDown}");
    expect(item("Copy")).toHaveFocus();
    await user.keyboard("{ArrowDown}");
    await waitFor(() => expect(item("Move")).toHaveFocus());
    await user.keyboard("{ArrowUp}");
    await waitFor(() => expect(item("Copy")).toHaveFocus());
    await user.keyboard("{ArrowUp}");
    expect(field()).toHaveFocus();
    expect(field()).toHaveAttribute("aria-expanded", "false");
  });

  it("Tab goes through the header to the first item, Shift+Tab back", async () => {
    const user = await open();
    await user.tab();
    expect(screen.getByRole("button", { name: "Open options" })).toHaveFocus();
    await user.tab();
    expect(item("Copy")).toHaveFocus();
    await user.tab({ shift: true });
    expect(field()).toHaveFocus();
    await user.tab({ shift: true });
    expect(field()).toHaveFocus();
  });

  it("the arrows are the list's while it is open", async () => {
    const user = await open();
    await user.click(field());
    expect(field()).toHaveAttribute("aria-expanded", "true");
    await user.clear(field());
    await user.keyboard("{ArrowDown}{Enter}");
    expect(field()).toHaveValue("Gate A14");
    expect(screen.getByRole("menu")).toHaveAccessibleName(
      "Actions for Gate A14",
    );
  });

  it("choosing leaves the menu open, says the new one once, and the items act on it", async () => {
    const onCopy = vi.fn();
    const onOpenChange = vi.fn();
    const user = await open({ onCopy, onOpenChange });
    expect(said()).toBe("");
    await user.clear(field());
    await user.click(await screen.findByRole("option", { name: "Desk 3" }));
    expect(field()).toHaveValue("Desk 3");
    expect(field()).toHaveFocus();
    await waitFor(() => expect(said()).toBe("Actions for Desk 3"));
    expect(onOpenChange.mock.calls).toEqual([[true]]);
    await user.keyboard("{ArrowDown}{Enter}");
    expect(onCopy.mock.calls).toEqual([["Desk 3"]]);
    expect(onOpenChange.mock.calls).toEqual([[true], [false]]);
  });

  it("Escape shuts the open list, then the menu", async () => {
    const user = await open();
    await user.click(field());
    expect(field()).toHaveAttribute("aria-expanded", "true");
    await user.keyboard("{Escape}");
    expect(field()).toHaveAttribute("aria-expanded", "false");
    expect(field()).toHaveFocus();
    await user.keyboard("{Escape}");
    await waitFor(() => expect(screen.queryByRole("menu")).toBeNull());
  });

  it("a row the pointer leaves gives the header the focus", async () => {
    const user = await open();
    await user.hover(item("Move"));
    expect(item("Move")).toHaveFocus();
    await user.unhover(item("Move"));
    expect(field()).toHaveFocus();
    expect(field()).toHaveAttribute("aria-expanded", "false");
  });

  it("keeps a Combobox's list in reach over a modal menu", async () => {
    const user = await open();
    await user.clear(field());
    const option = await screen.findByRole("option", { name: "Desk 3" });
    await waitFor(() =>
      expect(document.querySelector("[inert]")).toBeInTheDocument(),
    );
    expect(option.closest("[inert]")).toBeNull();
    expect(option.closest('[aria-hidden="true"]')).toBeNull();
  });

  it("a Select chooses, is read with its new value, and says no more", async () => {
    const onOpenChange = vi.fn();
    const user = await open({ header: "select", onOpenChange });
    expect(field()).toHaveFocus();
    await user.keyboard("{ArrowDown}");
    expect(item("Copy")).toHaveFocus();
    await user.keyboard("{ArrowUp}");
    expect(field()).toHaveFocus();
    await user.keyboard("{Enter}");
    await screen.findByRole("option", { name: "Gate A14" });
    await user.keyboard("{ArrowDown}{Enter}");
    await waitFor(() => expect(field()).toHaveFocus());
    expect(field()).toHaveTextContent("Gate A14");
    expect(screen.getByRole("menu")).toHaveAccessibleName(
      "Actions for Gate A14",
    );
    expect(said()).toBe("");
    expect(onOpenChange.mock.calls).toEqual([[true]]);
  });

  it("a header with nothing to focus leaves the focus on the panel", async () => {
    render(
      <ContextMenu>
        <ContextMenuTrigger>The map</ContextMenuTrigger>
        <ContextMenuContent data-testid="panel" header={<p>Gate A12</p>}>
          <ContextMenuItem>Copy</ContextMenuItem>
        </ContextMenuContent>
      </ContextMenu>,
    );
    fireEvent.contextMenu(screen.getByText("The map"));
    await screen.findByRole("menu");
    expect(screen.getByTestId("panel")).toHaveFocus();
    fireEvent.keyDown(screen.getByTestId("panel"), { key: "ArrowDown" });
    expect(item("Copy")).toHaveFocus();
  });
});
