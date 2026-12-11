import {
  AlertCircle,
  AlertTriangle,
  Check,
  InfoCircle,
  Stars01,
} from "@kozmos-ds/icons";
import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { Notice } from "./Notice";

describe("Notice", () => {
  it("shows one line until asked for the rest", () => {
    // Story 14's full wording is four lines above results that are themselves
    // the answer. Collapsed, the summary must still say what the risk is.
    render(
      <Notice summary="AI results may be incomplete. Check allergens with the venue.">
        These results are AI-assisted and may be incomplete or out of date.
      </Notice>,
    );
    const toggle = screen.getByRole("button", { name: /More/ });
    expect(toggle).toHaveAttribute("aria-expanded", "false");
    expect(screen.getByText(/AI-assisted/)).not.toBeVisible();

    fireEvent.click(toggle);
    expect(toggle).toHaveAttribute("aria-expanded", "true");
    expect(screen.getByText(/AI-assisted/)).toBeVisible();
  });

  it("is announced politely, never assertively", () => {
    // It must be heard when results arrive without cutting across whatever
    // the visitor is already being told.
    render(<Notice summary="Check allergens with the venue." />);
    expect(screen.getByRole("status")).toBeVisible();
  });

  it.each([
    ["warning", AlertTriangle],
    ["info", InfoCircle],
    ["critical", AlertCircle],
    ["success", Check],
  ] as const)("draws the %s tone's own mark by default", (tone, Mark) => {
    // Every tone drew the warning triangle until 2 Nov 2026, so an info notice
    // read as a warning. The marks are Toast's, for the same three tones.
    const { container } = render(<Notice summary="Check." tone={tone} />);
    const { container: own } = render(<Mark />);
    const mark = container.querySelector('[aria-hidden="true"] > svg');
    expect(mark!.innerHTML).toBe(own.querySelector("svg")!.innerHTML);
  });

  it("keeps a caller's icon over the tone's mark, and none means none", () => {
    const { container, rerender } = render(
      <Notice
        icon={<Stars01 data-testid="own" />}
        summary="Check."
        tone="info"
      />,
    );
    expect(container.querySelectorAll("svg")).toHaveLength(1);
    expect(screen.getByTestId("own")).toBeInTheDocument();
    rerender(<Notice icon={null} summary="Check." tone="info" />);
    expect(container.querySelector("svg")).toBeNull();
  });

  it("offers no disclosure when there is nothing behind it", () => {
    render(<Notice summary="Results are AI-assisted." />);
    expect(screen.queryByRole("button")).not.toBeInTheDocument();
  });

  it("shows everything at once when it must not be discovered", () => {
    // "Emergency: help first, not a result list" — nobody in an emergency
    // should have to find a More link before they can act.
    render(
      <Notice
        action={<button type="button">Call 112</button>}
        collapsible={false}
        summary="If someone's life is in danger, call 112 now"
        tone="critical"
      >
        Airport staff can help too. The nearest help points are below.
      </Notice>,
    );
    expect(screen.getByText(/Airport staff can help too/)).toBeVisible();
    expect(screen.getByRole("button", { name: "Call 112" })).toBeVisible();
    expect(
      screen.queryByRole("button", { name: /More/ }),
    ).not.toBeInTheDocument();
  });

  it("lets a product own the expanded state, to remember it for the session", () => {
    const onExpandedChange = vi.fn();
    render(
      <Notice
        expanded={false}
        onExpandedChange={onExpandedChange}
        summary="Short"
      >
        Long
      </Notice>,
    );
    fireEvent.click(screen.getByRole("button", { name: /More/ }));
    expect(onExpandedChange).toHaveBeenCalledWith(true);
    // Controlled: it does not move on its own.
    expect(screen.getByText("Long")).not.toBeVisible();
  });

  it("can be urgent, and is polite unless told otherwise", () => {
    // Fixed at role="status" before row 54: the dietary notice needs to be
    // read when results arrive, and the emergency notice needs to interrupt.
    // One component, two jobs, and no way to say which.
    const { rerender, container } = render(
      <Notice summary="Check allergens." />,
    );
    expect(container.firstChild).toHaveAttribute("role", "status");

    rerender(<Notice live="assertive" summary="Evacuate by the north exit." />);
    expect(container.firstChild).toHaveAttribute("role", "alert");

    rerender(<Notice live="off" summary="Shown in English." />);
    expect(container.firstChild).not.toHaveAttribute("role");

    // A caller's own role still wins, as Alert's does.
    rerender(<Notice live="assertive" role="note" summary="Anything." />);
    expect(container.firstChild).toHaveAttribute("role", "note");
  });

  it("gives More a target the stylesheet owns", () => {
    // The drawn control is ~60x20 and should stay that size: the whole point
    // of Notice is that collapsed it is one line. The target is carried by an
    // owned rule instead, so it cannot vanish with the utility layer.
    render(<Notice summary="Short">Long</Notice>);
    expect(screen.getByRole("button", { name: /More/ })).toHaveClass(
      "kozmos-notice-more",
    );
  });
});

describe("Notice icon (GAP-118)", () => {
  it("draws no icon and leaves no column for icon={null} or {false}", () => {
    for (const icon of [null, false] as const) {
      const { container, unmount } = render(
        <Notice
          action={<button type="button">Call 112</button>}
          icon={icon}
          summary="Not finding it?"
        >
          The longer wording
        </Notice>,
      );
      expect(
        container.querySelector('span[aria-hidden="true"] svg'),
      ).toBeNull();
      expect(container.querySelector(".pl-6")).toBeNull();
      unmount();
    }
  });

  it("centres its icon on a one-line summary with iconAlign='center'", () => {
    const { container } = render(
      <Notice iconAlign="center" summary="Not finding it?" />,
    );
    const icon = container.querySelector('span[aria-hidden="true"]');
    expect(icon?.parentElement).toHaveClass("items-center");
    expect(icon).not.toHaveClass("mt-0.5");
  });

  it("keeps the icon on the first line by default", () => {
    const { container } = render(<Notice summary="A summary that wraps" />);
    const icon = container.querySelector('span[aria-hidden="true"]');
    expect(icon?.parentElement).toHaveClass("items-start");
    expect(icon).toHaveClass("mt-0.5");
  });

  // GAP-160: the success tone, and the progress and done states.
  describe("success, progress and done", () => {
    it("draws the success tone in the success colours", () => {
      render(<Notice summary="Geometry is set" tone="success" />);
      const notice = screen.getByRole("status");
      expect(notice).toHaveAttribute("data-tone", "success");
      expect(notice).toHaveClass(
        "border-success/50",
        "bg-success/5",
        "text-success-text",
      );
    });

    it("turns the loading arc where the mark is in progress, and its words are still said", () => {
      const { container } = render(
        <Notice
          icon={<Stars01 data-testid="own" />}
          status="progress"
          summary="Saving the geometry"
          tone="info"
        />,
      );
      const notice = screen.getByRole("status");
      // aria-busy on a live region holds its words back: "Saving the
      // geometry" must be said while it saves.
      expect(notice).not.toHaveAttribute("aria-busy");
      expect(notice).toHaveAttribute("data-status", "progress");
      expect(notice).toHaveTextContent("Saving the geometry");
      expect(container.querySelector(".kozmos-spinner-arc")).not.toBeNull();
      expect(screen.queryByTestId("own")).toBeNull();
      expect(container.querySelector("[data-kozmos-notice-done]")).toBeNull();
    });

    it("ends the summary in a check when done, with no mark at its start", () => {
      const { container } = render(
        <Notice status="done" summary="Geometry is set" tone="success" />,
      );
      const notice = screen.getByRole("status");
      expect(notice).not.toHaveAttribute("aria-busy");
      const svgs = container.querySelectorAll("svg");
      expect(svgs).toHaveLength(1);
      const check = svgs[0];
      expect(check).toHaveAttribute("data-kozmos-notice-done");
      expect(check).toHaveAttribute("aria-hidden", "true");
      // At the inline end: after the summary in the row.
      const summary = screen.getByText("Geometry is set");
      expect(summary.nextElementSibling).toBe(check);
      const { container: own } = render(<Check />);
      expect(check.innerHTML).toBe(own.querySelector("svg")!.innerHTML);
    });

    it("keeps a caller's icon at the start when done", () => {
      render(
        <Notice
          icon={<Stars01 data-testid="own" />}
          status="done"
          summary="Geometry is set"
          tone="success"
        />,
      );
      expect(screen.getByTestId("own")).toBeInTheDocument();
    });

    it("keeps its action under the text in every state", () => {
      for (const status of [undefined, "progress", "done"] as const) {
        const { unmount } = render(
          <Notice
            action={<button type="button">Set Building Boundary</button>}
            status={status}
            summary="Set Geometry"
            tone="warning"
          />,
        );
        expect(
          screen.getByRole("button", { name: "Set Building Boundary" }),
        ).toBeInTheDocument();
        unmount();
      }
    });
  });

  it("holds a framework's box in its summary and detail without breaking the markup", () => {
    // Vue's bridge draws a slot in a <div>; a <p> may not hold one.
    const { container } = render(
      <Notice
        defaultExpanded
        summary={<div data-testid="summary-box">Not finding it?</div>}
      >
        <div data-testid="detail-box">The full wording.</div>
      </Notice>,
    );
    for (const id of ["summary-box", "detail-box"])
      expect(screen.getByTestId(id).closest("p")).toBeNull();
    expect(container.querySelector("p")).toBeNull();
  });
});

// Decision 243 (GAP-356): a close inside the notice, never a swipe.
describe("Notice dismiss (decision 243)", () => {
  it("offers no close unless the product can dismiss it", () => {
    render(<Notice summary="This status is out of date." />);
    expect(
      screen.queryByRole("button", { name: /Dismiss/ }),
    ).not.toBeInTheDocument();
  });

  it("draws a named close that calls onDismiss", () => {
    const onDismiss = vi.fn();
    render(
      <Notice onDismiss={onDismiss} summary="This status is out of date." />,
    );
    const close = screen.getByRole("button", { name: "Dismiss notice" });
    expect(close).toHaveAttribute("type", "button");
    fireEvent.click(close);
    expect(onDismiss).toHaveBeenCalledTimes(1);
    // The notice does not hide itself: the product takes it away.
    expect(screen.getByRole("status")).toBeInTheDocument();
  });

  it("takes its name from dismissLabel", () => {
    render(
      <Notice
        dismissLabel="Hide the out-of-date warning"
        onDismiss={() => {}}
        summary="This status is out of date."
      />,
    );
    expect(
      screen.getByRole("button", { name: "Hide the out-of-date warning" }),
    ).toBeInTheDocument();
  });

  it("sits at the top end of the first row, after More, in the tone's text colour", () => {
    const { container } = render(
      <Notice
        action={<button type="button">Update</button>}
        onDismiss={() => {}}
        summary="This status is out of date."
        tone="critical"
      >
        The longer wording
      </Notice>,
    );
    const close = screen.getByRole("button", { name: "Dismiss notice" });
    const row = container.firstElementChild!.firstElementChild!;
    expect(close.parentElement).toBe(row);
    expect(row.lastElementChild).toBe(close);
    expect(close.previousElementSibling).toBe(
      screen.getByRole("button", { name: /More/ }),
    );
    // Its × draws in currentColor: the close names no colour of its own, so
    // it takes the tone's text colour from the notice.
    expect(close.className).not.toMatch(/(^|\s)text-/);
    expect(close.querySelector("svg")).toHaveAttribute("aria-hidden", "true");
    // Its 44 target is the owned stylesheet's.
    expect(close).toHaveClass("kozmos-notice-dismiss");
  });

  it("centres on the first line with the mark, or on the row when centred (GAP-118)", () => {
    const { container, rerender } = render(
      <Notice onDismiss={() => {}} summary="A summary that wraps" />,
    );
    const mark = () => container.querySelector('span[aria-hidden="true"]');
    const close = () => screen.getByRole("button", { name: "Dismiss notice" });
    expect(mark()).toHaveClass("mt-0.5");
    expect(mark()?.parentElement).toHaveClass("items-start");
    expect(close()).toHaveClass("-mb-1");
    rerender(
      <Notice
        iconAlign="center"
        onDismiss={() => {}}
        summary="Not finding it?"
      />,
    );
    expect(mark()).not.toHaveClass("mt-0.5");
    expect(mark()?.parentElement).toHaveClass("items-center");
    expect(close()).toHaveClass("-my-0.5");
    expect(close()).not.toHaveClass("-mb-1");
  });
});
