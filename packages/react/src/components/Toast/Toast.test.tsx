import { render, screen, waitFor } from "@testing-library/react";
import {
  Toast,
  ToastAction,
  ToastClose,
  ToastProvider,
  ToastViewport,
  ToastTitle,
} from "./Toast";
import { ThemeProvider } from "../ThemeProvider/ThemeProvider";
import { TOAST_ICON_CLASS, TOAST_WITH_ICON_CLASS } from "../../recipes/toast";
import { describe, it, expect } from "vitest";

describe("Toast", () => {
  it.each([
    ["ltr", undefined, "right"],
    ["rtl", undefined, "left"],
    ["rtl", "right", "right"],
  ] as const)(
    "a hand-made toast in %s, with swipeDirection %s, swipes and leaves to the %s",
    (dir, swipeDirection, expected) => {
      // The viewport sits at the inline end, so right to left it moved left
      // while a provider the Toaster did not make still swiped right, across
      // the page. The exit keys on this attribute too.
      render(
        <ThemeProvider dir={dir} theme="light">
          <ToastProvider swipeDirection={swipeDirection}>
            <Toast open={true}>
              <ToastTitle>Saved</ToastTitle>
            </Toast>
            <ToastViewport />
          </ToastProvider>
        </ThemeProvider>,
      );
      expect(
        screen.getByText("Saved").closest("[data-swipe-direction]"),
      ).toHaveAttribute("data-swipe-direction", expected);
    },
  );

  // GAP-302: Radix portals a toast's announcement into the body unless its
  // provider is told where; under a ThemeProvider it is the theme's portal.
  // A provider with no ThemeProvider keeps Radix's body, and a product's own
  // container wins.
  describe("its announcement", () => {
    const announcement = () =>
      waitFor(() => {
        const found = Array.from(
          document.querySelectorAll('[role="status"][aria-live]'),
        ).filter((node) => !node.closest("li") && node.textContent);
        expect(found).toHaveLength(1);
        return found[0];
      });

    it("is drawn in the theme's portal under a ThemeProvider", async () => {
      render(
        <ThemeProvider theme="dark">
          <ToastProvider>
            <Toast open={true}>
              <ToastTitle>Saved</ToastTitle>
            </Toast>
            <ToastViewport />
          </ToastProvider>
        </ThemeProvider>,
      );
      const said = await announcement();
      expect(said).toHaveTextContent("Notification Saved");
      expect(said.closest("[data-kozmos-portal]")).toHaveAttribute(
        "data-theme",
        "dark",
      );
    });

    it("stays in the body with no ThemeProvider, and goes where a product says", async () => {
      const own = document.createElement("section");
      document.body.append(own);
      const { unmount } = render(
        <ToastProvider>
          <Toast open={true}>
            <ToastTitle>Plain</ToastTitle>
          </Toast>
          <ToastViewport />
        </ToastProvider>,
      );
      const plain = await announcement();
      expect(plain.parentElement).toBe(document.body);
      unmount();
      render(
        <ThemeProvider theme="light">
          <ToastProvider announcerContainer={own}>
            <Toast open={true}>
              <ToastTitle>Placed</ToastTitle>
            </Toast>
            <ToastViewport />
          </ToastProvider>
        </ThemeProvider>,
      );
      const placed = await announcement();
      expect(placed.parentElement).toBe(own);
      own.remove();
    });
  });

  it("renders correctly", () => {
    render(
      <ToastProvider>
        <Toast open={true}>
          <ToastTitle>Test Toast</ToastTitle>
        </Toast>
        <ToastViewport />
      </ToastProvider>,
    );
    expect(screen.getByText("Test Toast")).toBeInTheDocument();
  });

  it("draws on the background, as SwiftUI and Compose do, not on whatever is behind it", () => {
    render(
      <ToastProvider>
        <Toast open={true}>
          <ToastTitle>Saved</ToastTitle>
        </Toast>
        <ToastViewport />
      </ToastProvider>,
    );
    const toast = screen.getByText("Saved").closest("li");
    expect(toast).toHaveClass("bg-background", "text-foreground");
  });

  // GAP-182: the close shows only a cross. SwiftUI and Compose name theirs
  // "Dismiss notification" and take a product's own words; React's had no
  // name of its own unless the caller passed one.
  it("names the close Dismiss notification when a product passes no name", () => {
    render(
      <ToastProvider>
        <Toast open={true}>
          <ToastTitle>Saved</ToastTitle>
          <ToastClose />
        </Toast>
        <ToastViewport />
      </ToastProvider>,
    );
    expect(
      screen.getByRole("button", { name: "Dismiss notification" }),
    ).toBeInTheDocument();
  });

  it("names the close in a product's own words", () => {
    render(
      <ToastProvider>
        <Toast open={true}>
          <ToastTitle>Gespeichert</ToastTitle>
          <ToastClose aria-label="Mitteilung schließen" />
        </Toast>
        <ToastViewport />
      </ToastProvider>,
    );
    expect(
      screen.getByRole("button", { name: "Mitteilung schließen" }),
    ).toBeInTheDocument();
    expect(
      screen.queryByRole("button", { name: "Dismiss notification" }),
    ).not.toBeInTheDocument();
  });

  // GAP-268: the close was opacity-0 until the toast was hovered or the
  // button focused, so a visitor who never hovered never saw how to close it.
  it("shows the close only on hover or focus by default, and all the time when asked", () => {
    render(
      <ToastProvider>
        <Toast open={true}>
          <ToastTitle>Saved</ToastTitle>
          <ToastClose aria-label="Close on hover" />
        </Toast>
        <Toast open={true}>
          <ToastTitle>Units merged</ToastTitle>
          <ToastClose aria-label="Close always" visible="always" />
        </Toast>
        <ToastViewport />
      </ToastProvider>,
    );
    const hover = screen.getByRole("button", { name: "Close on hover" });
    expect(hover).toHaveClass(
      "[@media(hover:hover)_and_(pointer:fine)]:opacity-0",
      "group-hover:opacity-100",
      "focus:opacity-100",
    );
    const always = screen.getByRole("button", { name: "Close always" });
    expect(always.className).not.toMatch(/opacity-0|opacity-100/);
    expect(always).not.toHaveAttribute("visible");
  });

  // GAP-167: toast()'s tones, on the part as well. A tone draws its icon in
  // the start padding, in the tone's text colour; no tone changes nothing.
  it("draws a tone's icon in the tone's colour, and nothing without one", () => {
    render(
      <ToastProvider>
        <Toast open={true} tone="warning">
          <ToastTitle>Location is approximate</ToastTitle>
        </Toast>
        <Toast open={true}>
          <ToastTitle>Saved</ToastTitle>
        </Toast>
        <ToastViewport />
      </ToastProvider>,
    );
    const toned = screen.getByText("Location is approximate").closest("li")!;
    expect(toned).toHaveAttribute("data-tone", "warning");
    expect(toned).toHaveClass(TOAST_WITH_ICON_CLASS);
    const icon = toned.querySelector("svg");
    expect(icon).toHaveAttribute("aria-hidden", "true");
    expect(icon).toHaveClass(
      "text-warning-text",
      ...TOAST_ICON_CLASS.split(" "),
    );
    const plain = screen.getByText("Saved").closest("li")!;
    expect(plain).not.toHaveAttribute("data-tone");
    expect(plain).not.toHaveClass(TOAST_WITH_ICON_CLASS);
    expect(plain.querySelector("svg")).toBeNull();
  });

  it("draws a destructive toast's controls in Kozmos roles, not Tailwind's red", () => {
    render(
      <ToastProvider>
        <Toast open={true} className="destructive">
          <ToastTitle>Route failed</ToastTitle>
          <ToastAction altText="Try again">Try again</ToastAction>
          <ToastClose aria-label="Dismiss notification" />
        </Toast>
        <ToastViewport />
      </ToastProvider>,
    );
    // A raw palette step, at any variant: `group-[.destructive]:text-red-300`
    // is a fixed rgb(252 165 165) a re-themed product never reaches.
    const raw =
      /(?:^|[\s:])(?:bg|text|ring|ring-offset|border)-(?:red|rose|slate|gray|zinc|neutral|white|black)(?:-\d{2,3})?(?:\/\d{1,3})?(?=\s|$)/;
    for (const control of [
      screen.getByRole("button", { name: "Dismiss notification" }),
      screen.getByRole("button", { name: "Try again" }),
    ])
      expect(control.className).not.toMatch(raw);
  });
});
