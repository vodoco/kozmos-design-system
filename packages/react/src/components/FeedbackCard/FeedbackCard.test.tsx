import { fireEvent, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import { FeedbackCard } from "./FeedbackCard";

describe("FeedbackCard", () => {
  it("submits the rating and the comment", () => {
    const onSubmitFeedback = vi.fn();
    render(<FeedbackCard onSubmitFeedback={onSubmitFeedback} />);
    fireEvent.click(screen.getAllByRole("radio")[3]);
    fireEvent.change(screen.getByRole("textbox"), {
      target: { value: "Clear signage." },
    });
    fireEvent.click(screen.getByRole("button", { name: "Submit Feedback" }));
    expect(onSubmitFeedback).toHaveBeenCalledWith(4, "Clear signage.");
  });

  it("cannot be submitted before it is answered", () => {
    render(<FeedbackCard />);
    expect(
      screen.getByRole("button", { name: "Submit Feedback" }),
    ).toBeDisabled();
  });

  it("asks with two thumbs when that is the question", () => {
    // "Are you enjoying Express Maps?" is a yes or a no, not a mark out of
    // five. Thumbs-up submits as 2, the top of the same scale.
    const onSubmitFeedback = vi.fn();
    render(
      <FeedbackCard onSubmitFeedback={onSubmitFeedback} variant="thumbs" />,
    );
    const options = screen.getAllByRole("radio");
    expect(options).toHaveLength(2);
    fireEvent.click(screen.getByRole("radio", { name: "Good" }));
    fireEvent.click(screen.getByRole("button", { name: "Submit Feedback" }));
    expect(onSubmitFeedback).toHaveBeenCalledWith(2, "");
  });

  it("counts the comment when the product sets a limit", () => {
    render(<FeedbackCard count={{ limit: 512, minimum: 50 }} />);
    expect(screen.getByText("0/512")).toBeVisible();
    fireEvent.input(screen.getByRole("textbox"), {
      target: { value: "I got lost while navigating." },
    });
    expect(screen.getByRole("alert")).toHaveTextContent("28/512");
    expect(screen.getByRole("alert")).toHaveTextContent(
      "Please enter at least 50 characters.",
    );
  });

  it("takes every word from the caller", () => {
    // "Submit Feedback", "Submitting..." and the comment placeholder were
    // fixed English inside the component.
    render(
      <FeedbackCard
        commentPlaceholder="Cuéntanos más"
        submitLabel="Enviar"
        title="Valora tu experiencia"
      />,
    );
    expect(screen.getByRole("button", { name: "Enviar" })).toBeVisible();
    expect(screen.getByPlaceholderText("Cuéntanos más")).toBeVisible();
  });

  it("thanks with a token colour and a real mark, not an emoji", () => {
    // It was bg-green-100, which compiles to a fixed rgb(220 252 231): a
    // re-themed product got Tailwind green here and nowhere else. The mark
    // was 🎉, which a screen reader reads out as "party popper".
    const { container } = render(<FeedbackCard />);
    fireEvent.click(screen.getAllByRole("radio")[4]);
    fireEvent.click(screen.getByRole("button", { name: "Submit Feedback" }));
    expect(screen.getByText("Thank you for the feedback!")).toBeVisible();
    expect(container.innerHTML).not.toContain("🎉");
    expect(container.innerHTML).not.toMatch(/bg-green-\d/);
    expect(container.querySelector(".bg-success\\/10")).not.toBeNull();
  });

  it("takes the heading level of wherever it sits", () => {
    render(<FeedbackCard titleLevel={2} />);
    expect(screen.getByRole("heading", { level: 2 })).toBeVisible();
  });

  it("draws its description muted through the class a glass surface turns to ink", () => {
    // Decision 48, on every glass surface: text that is muted elsewhere
    // takes the foreground colour on glass (measured over a saturated map
    // in check-adaptive-edge-cases.mjs). A `text-muted-foreground` beside
    // the class would outrank it.
    render(
      <FeedbackCard
        title="How was your route?"
        description="Tell us how it went."
        surface="glass"
      />,
    );
    const description = screen.getByText("Tell us how it went.");
    expect(description.classList.contains("kozmos-muted-text")).toBe(true);
    expect(description.className).not.toMatch(/\btext-muted-foreground\b/);
  });
});

describe("FeedbackCard after submit (GAP-309)", () => {
  it("moves focus from Submit to the thanks, which is read on focus", async () => {
    const user = userEvent.setup();
    render(<FeedbackCard />);
    await user.click(screen.getAllByRole("radio")[3]);
    const submit = screen.getByRole("button", { name: "Submit Feedback" });
    submit.focus();
    await user.keyboard("{Enter}");
    const thanks = screen.getByRole("heading", {
      name: "Thank you for the feedback!",
    });
    expect(document.activeElement).toBe(thanks);
  });

  it("takes no focus that was elsewhere", () => {
    render(
      <>
        <input aria-label="Elsewhere" />
        <FeedbackCard />
      </>,
    );
    fireEvent.click(screen.getAllByRole("radio")[3]);
    const elsewhere = screen.getByRole("textbox", { name: "Elsewhere" });
    elsewhere.focus();
    fireEvent.click(screen.getByRole("button", { name: "Submit Feedback" }));
    expect(document.activeElement).toBe(elsewhere);
  });
});

describe("FeedbackCard's children (GAP-310)", () => {
  it("takes none: it draws its own content, so the types refuse them", () => {
    render(
      // @ts-expect-error FeedbackCard takes no children (GAP-310).
      <FeedbackCard>
        <span>Never drawn</span>
      </FeedbackCard>,
    );
    expect(screen.queryByText("Never drawn")).toBeNull();
  });
});

describe("FeedbackCard's comment box (GAP-311)", () => {
  it("is on the field wash, as the owned washed-field rule draws it, with no raw colour of its own", () => {
    render(<FeedbackCard />);
    const comment = screen.getByRole("textbox");
    expect(comment).toHaveClass("kozmos-washed-field");
    const raw = [...comment.classList].filter((name) =>
      /(^|:)bg-(black|white)\//.test(name),
    );
    expect(raw).toEqual([]);
  });
});
