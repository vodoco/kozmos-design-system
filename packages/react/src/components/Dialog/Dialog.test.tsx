import { render, screen } from "@testing-library/react";
import {
  Dialog,
  DialogClose,
  DialogTrigger,
  DialogContent,
  DialogTitle,
  DialogDescription,
  DialogFooter,
  DialogHeader,
} from "./Dialog";
import { Button } from "../Button";
import userEvent from "@testing-library/user-event";
import { describe, it, expect } from "vitest";

describe("Dialog", () => {
  it("localizes the recovery close action", () => {
    render(
      <Dialog open>
        <DialogContent closeLabel="Schließen">
          <DialogTitle>Route</DialogTitle>
          <DialogDescription>Keine Route</DialogDescription>
        </DialogContent>
      </Dialog>,
    );
    expect(
      screen.getByRole("button", { name: "Schließen" }),
    ).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Schließen" })).toHaveAttribute(
      "type",
      "button",
    );
  });
  it("draws Drawer's borderless grey close, not an outline button (decision 245)", () => {
    render(
      <Dialog open>
        <DialogContent>
          <DialogTitle>Route</DialogTitle>
        </DialogContent>
      </Dialog>,
    );
    // Named as Drawer's is, "Close" and the part it closes (decision 245):
    // "Close dialog" on every platform.
    const close = screen.getByRole("button", { name: "Close dialog" });
    expect(close).toHaveClass(
      "kozmos-dialog-close",
      "text-muted-foreground",
      "hover:bg-hover-fill",
      "h-icon-control",
      "w-icon-control",
    );
    expect(close).not.toHaveClass("kozmos-button", "kozmos-button-outline");
    expect(close).not.toHaveClass("border");
    // Named as Drawer's is: words a screen reader reads, never drawn.
    expect(close.querySelector(".kozmos-modal-close-name")).toHaveTextContent(
      /^Close dialog$/,
    );
    expect(close.querySelector("svg")).toHaveClass("h-4", "w-4");
  });
  it("draws no close with showClose={false}; Escape and the footer still close it (decision 245, GAP-360)", async () => {
    const user = userEvent.setup();
    render(
      <Dialog>
        <DialogTrigger asChild>
          <Button>Delete source</Button>
        </DialogTrigger>
        <DialogContent showClose={false}>
          <DialogTitle>Delete this source?</DialogTitle>
          <DialogDescription>Its data goes with it.</DialogDescription>
          <DialogFooter>
            <DialogClose asChild>
              <Button variant="outline">Keep it</Button>
            </DialogClose>
          </DialogFooter>
        </DialogContent>
      </Dialog>,
    );
    const trigger = screen.getByRole("button", { name: "Delete source" });
    await user.click(trigger);
    const dialog = screen.getByRole("dialog");
    expect(
      screen.queryByRole("button", { name: "Close dialog" }),
    ).not.toBeInTheDocument();
    expect(dialog.querySelector(".kozmos-dialog-close")).toBeNull();
    await user.keyboard("{Escape}");
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
    expect(trigger).toHaveFocus();

    await user.click(trigger);
    await user.click(screen.getByRole("button", { name: "Keep it" }));
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
    expect(trigger).toHaveFocus();
  });
  it("gives the title the full width with showClose={false}, and room for the close only when it is drawn (decision 245)", () => {
    const room = "kozmos-corner-room";
    const { unmount } = render(
      <Dialog open>
        <DialogContent>
          <DialogTitle>Route unavailable</DialogTitle>
        </DialogContent>
      </Dialog>,
    );
    expect(
      screen.getByRole("heading", { name: "Route unavailable" }),
    ).toHaveClass(room);
    unmount();
    render(
      <Dialog open>
        <DialogContent showClose={false}>
          <DialogTitle>Delete this source?</DialogTitle>
        </DialogContent>
      </Dialog>,
    );
    const title = screen.getByRole("heading", { name: "Delete this source?" });
    // As SwiftUI, Compose and Figma draw it: no close, so no room kept for it.
    expect(title).not.toHaveClass(room);
    expect(title.className).not.toMatch(/(^|\s)pe-/);
    expect(title).toHaveClass(
      "kozmos-corner-title",
      "min-w-0",
      "text-lg",
      "font-semibold",
    );
  });
  it("offers a stacked action layout without reversing reading or keyboard order", () => {
    render(
      <DialogFooter layout="stacked" data-testid="actions">
        <Button>Choose another starting point</Button>
        <Button variant="ghost">Explore map</Button>
      </DialogFooter>,
    );
    const footer = screen.getByTestId("actions");
    expect(footer).toHaveAttribute("data-layout", "stacked");
    expect(footer).toHaveClass("flex-col");
    expect(footer).not.toHaveClass("flex-wrap-reverse");
    expect(
      screen.getAllByRole("button").map((button) => button.textContent),
    ).toEqual(["Choose another starting point", "Explore map"]);
  });
  it("renders correctly", () => {
    render(
      <Dialog>
        <DialogTrigger>Open</DialogTrigger>
        <DialogContent>Content</DialogContent>
      </Dialog>,
    );
    expect(screen.getByText("Open")).toBeInTheDocument();
  });
  it("puts its actions in a row at its end by default, the last on top when they wrap", () => {
    render(<DialogFooter data-testid="footer" />);
    expect(screen.getByTestId("footer")).toHaveClass(
      "flex-wrap-reverse",
      "justify-end",
    );
  });
  it("dismisses through its close and restores trigger focus", async () => {
    const user = userEvent.setup();
    render(
      <Dialog>
        <DialogTrigger asChild>
          <Button>Open recovery</Button>
        </DialogTrigger>
        <DialogContent>
          <DialogTitle>Starting position unavailable</DialogTitle>
          <DialogDescription>Choose a known starting point.</DialogDescription>
        </DialogContent>
      </Dialog>,
    );
    await user.click(screen.getByRole("button", { name: "Open recovery" }));
    await user.click(screen.getByRole("button", { name: "Close dialog" }));
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Open recovery" })).toHaveFocus();
  });

  it("takes size full: the window less 16 each side, the header then the rest (decision 202)", () => {
    render(
      <Dialog open>
        <DialogContent size="full">
          <DialogHeader>
            <DialogTitle>Image 1</DialogTitle>
          </DialogHeader>
          <img src="https://cdn.example/a.jpg" alt="Main entrance" />
        </DialogContent>
      </Dialog>,
    );
    const dialog = screen.getByRole("dialog", { name: "Image 1" });
    expect(dialog).toHaveAttribute("data-size", "full");
    expect(dialog).toHaveClass(
      "kozmos-dialog-content",
      "w-[calc(100%-2rem)]",
      "h-[calc(100dvh/var(--kozmos-zoom,1)-2rem)]",
      "max-w-none",
      "grid-rows-[auto_minmax(0,1fr)]",
    );
    expect(dialog).not.toHaveClass("max-w-lg");
    // Its close and focus are any Dialog's.
    expect(
      screen.getByRole("button", { name: "Close dialog" }),
    ).toBeInTheDocument();
  });
  it("keeps the default size at most 512 wide", () => {
    render(
      <Dialog open>
        <DialogContent>
          <DialogTitle>Route</DialogTitle>
        </DialogContent>
      </Dialog>,
    );
    const dialog = screen.getByRole("dialog", { name: "Route" });
    expect(dialog).toHaveAttribute("data-size", "default");
    expect(dialog).toHaveClass("max-w-lg");
    expect(dialog).not.toHaveClass(
      "max-w-none",
      "h-[calc(100dvh/var(--kozmos-zoom,1)-2rem)]",
    );
  });
  it("draws DialogHeader's media above the title, decorative unless named (decision 195)", () => {
    render(
      <Dialog open>
        <DialogContent>
          <DialogHeader
            data-testid="header"
            media={<img src="https://cdn.example/hero.svg" alt="" />}
          >
            <DialogTitle>Interested in Analytics?</DialogTitle>
          </DialogHeader>
        </DialogContent>
      </Dialog>,
    );
    const header = screen.getByTestId("header");
    const media = header.firstElementChild as HTMLElement;
    expect(media).toHaveClass("kozmos-dialog-media");
    expect(media).toHaveAttribute("aria-hidden", "true");
    expect(media).not.toHaveAttribute("data-bleed");
    // Above the title, in order.
    expect(media.nextElementSibling).toBe(
      screen.getByRole("heading", { name: "Interested in Analytics?" }),
    );
    expect(screen.queryByRole("img")).not.toBeInTheDocument();
  });
  it("reads named media as one image, and marks media that bleeds", () => {
    render(
      <Dialog open>
        <DialogContent>
          <DialogHeader
            media={<img src="https://cdn.example/hero.svg" alt="" />}
            mediaLabel="Charts rising over a floor plan"
            mediaBleed
          >
            <DialogTitle>Interested in Analytics?</DialogTitle>
          </DialogHeader>
        </DialogContent>
      </Dialog>,
    );
    const media = screen.getByRole("img", {
      name: "Charts rising over a floor plan",
    });
    expect(media).toHaveClass("kozmos-dialog-media");
    expect(media).toHaveAttribute("data-bleed", "");
    expect(media).not.toHaveAttribute("aria-hidden");
    // The close keeps its place, the dialog's last child, after the header.
    expect(screen.getByRole("button", { name: "Close dialog" })).toHaveClass(
      "kozmos-dialog-close",
    );
  });
  it("draws no media box without media", () => {
    render(
      <DialogHeader data-testid="header">
        <span>Title</span>
      </DialogHeader>,
    );
    expect(
      screen.getByTestId("header").querySelector(".kozmos-dialog-media"),
    ).toBeNull();
  });
  it.each([
    ["warning", "Warning"],
    ["critical", "Critical"],
    ["success", "Success"],
    ["info", "Information"],
  ] as const)(
    "says a %s before its title, in the dialog's name, with its mark (GAP-531)",
    (tone, word) => {
      render(
        <Dialog open>
          <DialogContent>
            <DialogHeader tone={tone} data-testid="header">
              <DialogTitle>Leave without saving?</DialogTitle>
            </DialogHeader>
            <DialogDescription>Your changes will be lost.</DialogDescription>
          </DialogContent>
        </Dialog>,
      );
      expect(screen.getByTestId("header")).toHaveClass(
        "kozmos-dialog-tone",
        `kozmos-dialog-tone-${tone}`,
      );
      const title = screen.getByRole("heading");
      expect(title.querySelector("svg")).toHaveAttribute("aria-hidden", "true");
      expect(screen.getByRole("dialog")).toHaveAccessibleName(
        new RegExp(`^${word}, ?Leave without saving\\?$`),
      );
    },
  );
  it("localizes the warning, and draws it inside an asChild title (GAP-531)", () => {
    render(
      <Dialog open>
        <DialogContent>
          <DialogHeader tone="warning" toneLabel="Achtung">
            <DialogTitle asChild>
              <h3>Ohne Speichern verlassen?</h3>
            </DialogTitle>
          </DialogHeader>
          <DialogDescription>Ihre Änderungen gehen verloren.</DialogDescription>
        </DialogContent>
      </Dialog>,
    );
    const title = screen.getByRole("heading", { level: 3 });
    expect(title).toHaveClass("kozmos-corner-title");
    expect(title.querySelector("svg")).toHaveClass("kozmos-dialog-mark");
    expect(screen.getByRole("dialog")).toHaveAccessibleName(
      /^Achtung, ?Ohne Speichern verlassen\?$/,
    );
  });
  it("draws the plain header by default: no tint, no mark, the title's words alone (GAP-531)", () => {
    render(
      <Dialog open>
        <DialogContent>
          <DialogHeader data-testid="header">
            <DialogTitle>Edit profile</DialogTitle>
          </DialogHeader>
          <DialogDescription>Your name and picture.</DialogDescription>
        </DialogContent>
      </Dialog>,
    );
    expect(screen.getByTestId("header")).not.toHaveClass("kozmos-dialog-tone");
    expect(screen.getByRole("heading").innerHTML).toBe("Edit profile");
  });
});
