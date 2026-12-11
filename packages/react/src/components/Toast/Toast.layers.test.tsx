import { act, fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { Popover, PopoverContent, PopoverTrigger } from "../Popover/Popover";
import { Toast, ToastProvider, ToastTitle, ToastViewport } from "./Toast";

// Radix registers the toast viewport as a layer "branch": a press inside it
// is not a press outside an open Popover. That only holds while Toast and
// Popover share one copy of @radix-ui/react-dismissable-layer; with two
// copies, each keeps its own branches and a press on a toast closed the
// Popover. Every Radix package Kozmos pins comes from one release train.
async function press(element: HTMLElement) {
  await act(async () => {
    fireEvent.pointerDown(element);
    fireEvent.pointerUp(element);
    fireEvent.click(element);
    await new Promise((resolve) => setTimeout(resolve, 50));
  });
}

describe("Toast and other layers", () => {
  it("a press on a toast leaves an open Popover open, and a press elsewhere closes it", async () => {
    render(
      <ToastProvider>
        <Popover defaultOpen>
          <PopoverTrigger>Open</PopoverTrigger>
          <PopoverContent>Popover body</PopoverContent>
        </Popover>
        <Toast open>
          <ToastTitle>Saved</ToastTitle>
        </Toast>
        <ToastViewport />
        <button type="button">Elsewhere</button>
      </ToastProvider>,
    );
    expect(screen.getByText("Popover body")).toBeTruthy();
    // DismissableLayer listens for outside presses only after a tick.
    await act(async () => {
      await new Promise((resolve) => setTimeout(resolve, 100));
    });

    await press(screen.getByText("Saved"));
    expect(screen.queryByText("Popover body")).toBeTruthy();

    await press(screen.getByText("Elsewhere"));
    expect(screen.queryByText("Popover body")).toBeNull();
  });
});
