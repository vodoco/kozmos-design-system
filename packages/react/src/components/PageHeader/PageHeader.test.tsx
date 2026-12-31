import { render, screen, within } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import {
  Breadcrumb,
  BreadcrumbItem,
  BreadcrumbLink,
  BreadcrumbList,
  BreadcrumbPage,
  BreadcrumbSeparator,
} from "../Breadcrumb/Breadcrumb";
import { PageHeader } from "./PageHeader";

const crumbs = (
  <Breadcrumb>
    <BreadcrumbList>
      <BreadcrumbItem>
        <BreadcrumbLink href="/sites">Sites</BreadcrumbLink>
      </BreadcrumbItem>
      <BreadcrumbSeparator />
      <BreadcrumbItem>
        <BreadcrumbPage>Settings</BreadcrumbPage>
      </BreadcrumbItem>
    </BreadcrumbList>
  </Breadcrumb>
);

describe("PageHeader (GAP-036, decision 135)", () => {
  it("titles the page with its one h1", () => {
    render(<PageHeader title="Settings" />);
    const title = screen.getByRole("heading", { level: 1, name: "Settings" });
    expect(title.tagName).toBe("H1");
    expect(screen.getAllByRole("heading")).toHaveLength(1);
  });

  it("draws the title at Heading 3's size by default and Heading 2's at lg", () => {
    const { rerender } = render(<PageHeader title="Settings" />);
    expect(screen.getByRole("heading")).toHaveClass("kozmos-text-2xl");
    rerender(<PageHeader title="Home" size="lg" />);
    expect(screen.getByRole("heading")).toHaveClass("kozmos-text-3xl");
    expect(screen.getByRole("heading").tagName).toBe("H1");
  });

  it("paints the tinted band by default, and none with tone='default'", () => {
    const { container, rerender } = render(<PageHeader title="Home" />);
    const root = container.firstElementChild as HTMLElement;
    expect(root).toHaveAttribute("data-slot", "page-header");
    expect(root).toHaveClass("kozmos-page-header", "kozmos-page-header-subtle");
    expect(root).toHaveAttribute("data-tone", "subtle");
    rerender(<PageHeader title="Home" tone="default" />);
    expect(root).not.toHaveClass("kozmos-page-header-subtle");
    expect(root).toHaveAttribute("data-tone", "default");
  });

  it("sets its content in a Container with the block inset, 32 above and 24 below (GAP-116)", () => {
    const { container } = render(<PageHeader title="Home" />);
    const inner = (container.firstElementChild as HTMLElement)
      .firstElementChild as HTMLElement;
    expect(inner).toHaveClass("pt-8", "pb-6", "mx-auto", "max-w-7xl");
    expect(inner).toHaveClass("px-4", "sm:px-6", "lg:px-8");
  });

  it("passes inset and centered to its Container", () => {
    const { container } = render(
      <PageHeader title="Floor plan" inset="panel" centered={false} />,
    );
    const inner = (container.firstElementChild as HTMLElement)
      .firstElementChild as HTMLElement;
    expect(inner).toHaveClass("px-4", "pt-8", "pb-6");
    expect(inner).not.toHaveClass("sm:px-6", "max-w-7xl");
  });

  it("puts the breadcrumb above the title, the description under it, and the actions after both", () => {
    render(
      <PageHeader
        breadcrumb={crumbs}
        title="Settings"
        description="Manage the site's map and its people."
        actions={<button type="button">Save</button>}
      />,
    );
    const nav = screen.getByRole("navigation", { name: "breadcrumb" });
    const title = screen.getByRole("heading", { name: "Settings" });
    const description = screen.getByText(
      "Manage the site's map and its people.",
    );
    const save = screen.getByRole("button", { name: "Save" });
    const follows = (a: Element, b: Element) =>
      Boolean(a.compareDocumentPosition(b) & Node.DOCUMENT_POSITION_FOLLOWING);
    expect(follows(nav, title)).toBe(true);
    expect(follows(title, description)).toBe(true);
    expect(follows(description, save)).toBe(true);
    expect(nav.parentElement).toHaveAttribute(
      "data-slot",
      "page-header-breadcrumb",
    );
    expect(description.tagName).toBe("P");
    expect(description).toHaveAttribute("data-slot", "page-header-description");
    expect(description).toHaveClass("kozmos-text-sm", "kozmos-text-muted");
    expect(save.parentElement).toHaveAttribute(
      "data-slot",
      "page-header-actions",
    );
    expect(save.parentElement).toHaveClass("kozmos-page-header-actions");
  });

  it("puts the info button on the title's line, after the title", () => {
    render(
      <PageHeader
        title="Map content"
        info={<button type="button" aria-label="About map content" />}
      />,
    );
    const title = screen.getByRole("heading", { name: "Map content" });
    const info = screen.getByRole("button", { name: "About map content" });
    const line = title.parentElement!;
    expect(line).toHaveClass("kozmos-page-header-title");
    expect(within(line).getByRole("button")).toBe(info);
    expect(info.parentElement).toHaveAttribute("data-slot", "page-header-info");
    // The info button names itself: it is not inside the heading.
    expect(title).not.toContainElement(info);
  });

  it("draws no empty slot for what it is not given", () => {
    const { container } = render(<PageHeader title="Home" />);
    for (const slot of [
      "page-header-breadcrumb",
      "page-header-info",
      "page-header-description",
      "page-header-actions",
    ])
      expect(container.querySelector(`[data-slot="${slot}"]`)).toBeNull();
  });

  it("keeps the caller's class and attributes and forwards its ref", () => {
    let node: HTMLDivElement | null = null;
    const { container } = render(
      <PageHeader
        ref={(el) => {
          node = el;
        }}
        title="Home"
        className="custom"
        id="top"
        aria-label="Page header"
      />,
    );
    const root = container.firstElementChild as HTMLElement;
    expect(root).toHaveClass("custom", "kozmos-page-header");
    expect(root).toHaveAttribute("id", "top");
    expect(node).toBe(root);
  });
});

// Decision 210 (owner, 17 Nov): a node beside the title, outside the h1.
describe("PageHeader titleAddon", () => {
  it("draws the addon after the title and before the info button, outside the heading", () => {
    render(
      <PageHeader
        title="Map Content"
        titleAddon={<span>Changes Awaiting Publish</span>}
        info={<button type="button">About this page</button>}
      />,
    );
    const heading = screen.getByRole("heading", { level: 1 });
    expect(heading).toHaveTextContent(/^Map Content$/);
    const addon = screen.getByText("Changes Awaiting Publish");
    expect(heading).not.toContainElement(addon);
    const slot = addon.closest('[data-slot="page-header-title-addon"]')!;
    expect(slot).toHaveClass("kozmos-page-header-title-addon");
    const line = slot.parentElement!;
    expect(line).toHaveClass("kozmos-page-header-title");
    expect(line).toHaveAttribute("data-addon", "");
    const order = Array.from(line.children).map(
      (child) => child.getAttribute("data-slot") ?? child.tagName,
    );
    expect(order).toEqual([
      "H1",
      "page-header-title-addon",
      "page-header-info",
    ]);
  });

  it("with no addon, the title's line is unchanged", () => {
    render(<PageHeader title="Settings" />);
    const line = screen.getByRole("heading", { level: 1 }).parentElement!;
    expect(line).not.toHaveAttribute("data-addon");
    expect(line.children).toHaveLength(1);
    expect(
      document.querySelector('[data-slot="page-header-title-addon"]'),
    ).toBeNull();
  });
});

describe("PageHeader leading (GAP-327)", () => {
  it("puts it before the title, on its line, outside the h1", () => {
    render(
      <PageHeader
        title="Northgate Health"
        leading={<img alt="" src="logo.svg" data-testid="logo" />}
        titleAddon={<span>Live</span>}
      />,
    );
    const title = screen.getByRole("heading", { name: "Northgate Health" });
    const slot = screen.getByTestId("logo").parentElement!;
    expect(slot).toHaveAttribute("data-slot", "page-header-leading");
    expect(title).not.toContainElement(slot);
    // Read first, and beside the title's line, which it holds whole.
    expect(slot.nextElementSibling).toBe(title.parentElement);
    expect(title.parentElement).toContainElement(screen.getByText("Live"));
  });

  it("draws the header as it was when it is not given", () => {
    const { container } = render(
      <PageHeader title="Home" leading={null} actions={<button>Go</button>} />,
    );
    expect(
      container.querySelector('[data-slot="page-header-leading"]'),
    ).toBeNull();
    expect(container.querySelector("[data-leading]")).toBeNull();
    expect(
      screen.getByRole("heading").parentElement!.parentElement,
    ).toHaveClass("kozmos-page-header-text");
  });
});
