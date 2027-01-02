import { createRef } from "react";
import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { QRCode } from "../QRCode";
import { ScanCard, type ScanCardProps } from "./ScanCard";

// Decision 354. Where its words stand, and at which size they wrap, is
// e2e/ScanCard.spec.tsx's.
const card = (props: Partial<ScanCardProps> = {}) => (
  <ScanCard
    data-testid="card"
    description="Scan to open the route on your phone."
    title="Take it with you"
    {...props}
  >
    <QRCode
      label="Opens the route on your phone"
      size={96}
      value="https://example.com/r/4x9k2"
    />
  </ScanCard>
);
const drawn = () => screen.getByTestId("card");

describe("ScanCard", () => {
  it("holds the code, then its title and description", () => {
    render(card());
    expect(drawn().firstElementChild).toBe(
      screen.getByRole("img", { name: "Opens the route on your phone" }),
    );
    expect(drawn()).toHaveTextContent(
      "Take it with youScan to open the route on your phone.",
    );
    expect(screen.queryByRole("heading")).toBeNull();
  });

  it("makes its title a heading where it is given a level", () => {
    render(card({ titleLevel: 3 }));
    expect(
      screen.getByRole("heading", { level: 3, name: "Take it with you" }),
    ).toBeInTheDocument();
  });

  it("draws a title alone", () => {
    render(card({ description: undefined }));
    expect(drawn().lastElementChild!.children).toHaveLength(1);
  });

  it("keeps the title off the card, where a browser would show it on hover", () => {
    render(card());
    expect(drawn()).not.toHaveAttribute("title");
  });

  it("puts the words beside the code, or under it", () => {
    const { rerender } = render(card());
    expect(drawn()).toHaveClass("flex-wrap");
    expect(drawn()).not.toHaveClass("flex-col");
    rerender(card({ orientation: "vertical" }));
    expect(drawn()).toHaveClass("flex-col", "text-center");
    expect(drawn()).not.toHaveClass("flex-wrap");
  });

  it("takes an app's class, attributes and ref", () => {
    const ref = createRef<HTMLDivElement>();
    render(card({ className: "mine p-2", ref } as Partial<ScanCardProps>));
    expect(ref.current).toBe(drawn());
    expect(drawn()).toHaveClass("mine", "p-2");
    expect(drawn()).not.toHaveClass("p-4");
  });
});
