import type React from "react";
import { render, screen } from "@testing-library/react";
import {
  Breadcrumb,
  BreadcrumbList,
  BreadcrumbItem,
  BreadcrumbLink,
  BreadcrumbPage,
  BreadcrumbSeparator,
} from "./Breadcrumb";
import { describe, it, expect } from "vitest";

describe("Breadcrumb", () => {
  it("renders correctly", () => {
    render(
      <Breadcrumb>
        <BreadcrumbList>
          <BreadcrumbItem>
            <BreadcrumbLink href="/">Home</BreadcrumbLink>
          </BreadcrumbItem>
          <BreadcrumbItem>
            <BreadcrumbPage>Current</BreadcrumbPage>
          </BreadcrumbItem>
        </BreadcrumbList>
      </Breadcrumb>,
    );
    expect(screen.getByText("Home")).toBeInTheDocument();
    expect(screen.getByText("Current")).toBeInTheDocument();
  });

  it("draws the separator it is given between the names, and nothing of it on the nav (GAP-596)", () => {
    const trail = (separator?: React.ReactNode) => (
      <Breadcrumb separator={separator}>
        <BreadcrumbList>
          <BreadcrumbItem>Home</BreadcrumbItem>
          <BreadcrumbSeparator />
          <BreadcrumbItem>Levels</BreadcrumbItem>
          <BreadcrumbSeparator>→</BreadcrumbSeparator>
          <BreadcrumbItem>Level 2</BreadcrumbItem>
        </BreadcrumbList>
      </Breadcrumb>
    );
    const { rerender } = render(trail("/"));
    const nav = screen.getByRole("navigation", { name: "breadcrumb" });
    const drawn = () =>
      [...nav.querySelectorAll("li")].map((li) => li.textContent);
    // A separator's own children win over the trail's.
    expect(drawn()).toEqual(["Home", "/", "Levels", "→", "Level 2"]);
    expect(nav.querySelector("svg")).toBeNull();
    expect(nav.getAttributeNames()).toEqual(["aria-label"]);
    // Read as names alone: a mark is decoration.
    expect(screen.getAllByRole("listitem")).toHaveLength(3);

    rerender(trail(<svg data-testid="dot" />));
    expect(screen.getByTestId("dot").parentElement).toHaveAttribute(
      "aria-hidden",
      "true",
    );
    expect(nav.getAttributeNames()).toEqual(["aria-label"]);

    // Given none, the chevron.
    rerender(trail());
    expect(drawn()).toEqual(["Home", "", "Levels", "→", "Level 2"]);
    expect(nav.querySelectorAll("svg.kozmos-rtl-mirror")).toHaveLength(1);
  });
});
