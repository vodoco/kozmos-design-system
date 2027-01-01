import type { ReactNode } from "react";
import { render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { MapAttribution } from "./MapAttribution";
import { MapShellAttributionCompactContext } from "../AdaptiveMapShell/map-shell-attribution";
import {
  MapShellPresentationContext,
  MapShellScreenContext,
} from "../AdaptiveMapShell/map-shell-presentation";

const credits = [
  { id: "owner", label: "© Example indoor data" },
  {
    id: "provider",
    label: "Outdoor contributors",
    href: "https://example.com/credits",
  },
];
describe("MapAttribution", () => {
  it("defaults to map text with an optional opaque surface without duplicating labels", () => {
    const { rerender } = render(<MapAttribution credits={credits} />);
    expect(screen.getByRole("region")).toHaveAttribute(
      "data-appearance",
      "map",
    );
    expect(screen.getAllByText("Outdoor contributors")).toHaveLength(1);
    expect(screen.getAllByRole("link")).toHaveLength(1);
    rerender(<MapAttribution credits={credits} appearance="surface" />);
    expect(screen.getByRole("region")).toHaveAttribute(
      "data-appearance",
      "surface",
    );
    expect(screen.getAllByRole("link")).toHaveLength(1);
  });
  it("shows bundled Pointr branding by default and allows replacement", () => {
    const { rerender } = render(<MapAttribution credits={credits} />);
    expect(screen.getByRole("img", { name: "Pointr" })).toBeInTheDocument();
    rerender(
      <MapAttribution credits={credits} brand={<img alt="Custom venue" />} />,
    );
    expect(
      screen.queryByRole("img", { name: "Pointr" }),
    ).not.toBeInTheDocument();
    expect(screen.getByAltText("Custom venue")).toBeInTheDocument();
    rerender(<MapAttribution credits={credits} showBrand={false} />);
    expect(screen.queryByRole("img")).not.toBeInTheDocument();
    expect(screen.getByText("© Example indoor data")).toBeInTheDocument();
  });
  it("keeps credits when optional branding is hidden", () => {
    const { rerender } = render(
      <MapAttribution credits={credits} brand={<img alt="Approved brand" />} />,
    );
    expect(screen.getByAltText("Approved brand")).toBeInTheDocument();
    rerender(
      <MapAttribution
        credits={credits}
        brand={<img alt="Approved brand" />}
        showBrand={false}
      />,
    );
    expect(screen.queryByAltText("Approved brand")).not.toBeInTheDocument();
    expect(screen.getByText("© Example indoor data")).toBeInTheDocument();
    expect(
      screen.getByRole("link", { name: "Outdoor contributors" }),
    ).toHaveAttribute("href", credits[1].href);
  });
  it("updates supplied copy without guessing a provider or a year", () => {
    const { rerender } = render(<MapAttribution credits={credits} />);
    rerender(
      <MapAttribution
        credits={[{ id: "new", label: "Replacement credit" }]}
        label="Map credits"
      />,
    );
    expect(screen.queryByText("Outdoor contributors")).not.toBeInTheDocument();
    expect(
      screen.getByRole("region", { name: "Map credits" }),
    ).toHaveTextContent("Replacement credit");
  });
  it("renders unsafe URLs and HTML-like labels as plain text", () => {
    render(
      <MapAttribution
        credits={[
          { id: "bad", label: "<b>Credit</b>", href: "javascript:alert(1)" },
        ]}
      />,
    );
    expect(screen.queryByRole("link")).not.toBeInTheDocument();
    expect(screen.getByText("<b>Credit</b>")).toBeInTheDocument();
  });
  it("links no credit that hides a host behind credentials or whitespace", () => {
    // A credit is a provider's link, as an entry in MapInfoPanel is: the
    // same rule refuses `https://maps.example@evil.example`, which reads as
    // one host and goes to another (audit H4, 2026-10-04).
    render(
      <MapAttribution
        showBrand={false}
        credits={[
          {
            id: "credentials",
            label: "Credentials credit",
            href: "https://maps.example@evil.example",
          },
          {
            id: "space",
            label: "Spaced credit",
            href: "https://example.com/credits page",
          },
        ]}
      />,
    );
    expect(screen.queryByRole("link")).not.toBeInTheDocument();
    expect(screen.getByText("Credentials credit")).toBeInTheDocument();
    expect(screen.getByText("Spaced credit")).toBeInTheDocument();
  });
  it("does not invent content for an empty input", () => {
    const { container } = render(
      <MapAttribution credits={[]} showBrand={false} />,
    );
    expect(container).toBeEmptyDOMElement();
  });
  // GAP-135 (decision 58): in a map shell with too little room the brand gives way. It stays laid
  // out, unseen and out of reach, so the shell can measure it and bring it back once it fits.
  describe("with its brand given way", () => {
    const compact = (children: ReactNode) => (
      <MapShellAttributionCompactContext.Provider value={true}>
        {children}
      </MapShellAttributionCompactContext.Provider>
    );
    it("keeps the brand measurable but unseen, out of flow and out of reach", () => {
      const { container } = render(
        compact(<MapAttribution credits={credits} />),
      );
      expect(
        screen.queryByRole("img", { name: "Pointr" }),
      ).not.toBeInTheDocument();
      const brand = container.querySelector<HTMLElement>(
        "[data-kozmos-attribution-brand]",
      )!;
      expect(brand).toContainElement(container.querySelector("img"));
      expect(brand).toHaveAttribute("aria-hidden", "true");
      expect(brand).toHaveAttribute("inert");
      expect(brand.style.position).toBe("absolute");
      expect(brand.style.visibility).toBe("hidden");
      // The credits keep their place and their link.
      expect(screen.getByRole("region")).not.toBe(brand);
      expect(
        screen.getByRole("link", { name: "Outdoor contributors" }),
      ).toBeInTheDocument();
    });
    it("gives way whole when it has no credits, leaving no empty region", () => {
      const { container } = render(compact(<MapAttribution credits={[]} />));
      expect(screen.queryByRole("region")).not.toBeInTheDocument();
      const section = container.querySelector("section")!;
      expect(section).toHaveAttribute("data-kozmos-attribution-brand");
      expect(section).toHaveAttribute("inert");
      expect(section.style.position).toBe("absolute");
    });
    it("draws the brand in flow again once it fits", () => {
      const { container, rerender } = render(
        compact(<MapAttribution credits={credits} />),
      );
      rerender(<MapAttribution credits={credits} />);
      const brand = container.querySelector<HTMLElement>(
        "[data-kozmos-attribution-brand]",
      )!;
      expect(screen.getByRole("img", { name: "Pointr" })).toBeInTheDocument();
      expect(brand).not.toHaveAttribute("inert");
      expect(brand).not.toHaveAttribute("aria-hidden");
      expect(brand.style.position).toBe("");
    });
    it("marks no brand it does not draw", () => {
      const { container } = render(
        compact(<MapAttribution credits={credits} showBrand={false} />),
      );
      expect(
        container.querySelector("[data-kozmos-attribution-brand]"),
      ).toBeNull();
    });
  });
  // Decision 246: on a phone, and wherever AdaptiveMapShell's panel is a sheet, the attribution is the
  // Pointr logo alone; the credits are an option the product turns on, and the logo never gives
  // way to them. Anywhere else the credits show unless the product turns them off.
  describe("on a phone", () => {
    const shell = (
      presentation: "bottom" | "side" | "separated",
      children: ReactNode,
      compact = false,
      screen: "phone" | "tablet" | "desktop" = presentation === "bottom"
        ? "phone"
        : "desktop",
    ) => (
      <MapShellScreenContext.Provider value={screen}>
        <MapShellPresentationContext.Provider value={presentation}>
          <MapShellAttributionCompactContext.Provider value={compact}>
            {children}
          </MapShellAttributionCompactContext.Provider>
        </MapShellPresentationContext.Provider>
      </MapShellScreenContext.Provider>
    );
    it("draws the logo alone on a phone whose panel an app asked to stand beside the map", () => {
      const { rerender } = render(
        shell("side", <MapAttribution credits={credits} />, false, "phone"),
      );
      expect(screen.getByRole("img", { name: "Pointr" })).toBeInTheDocument();
      expect(
        screen.queryByText("© Example indoor data"),
      ).not.toBeInTheDocument();
      rerender(
        shell("side", <MapAttribution credits={credits} />, false, "tablet"),
      );
      expect(screen.getByText("© Example indoor data")).toBeInTheDocument();
    });
    it("draws the Pointr logo alone unless the product turns the credits on", () => {
      const { rerender } = render(
        shell("bottom", <MapAttribution credits={credits} />),
      );
      expect(screen.getByRole("img", { name: "Pointr" })).toBeInTheDocument();
      expect(
        screen.queryByText("© Example indoor data"),
      ).not.toBeInTheDocument();
      expect(screen.queryByRole("link")).not.toBeInTheDocument();
      rerender(
        shell("bottom", <MapAttribution credits={credits} showCredits />),
      );
      expect(screen.getByRole("img", { name: "Pointr" })).toBeInTheDocument();
      expect(screen.getByText("© Example indoor data")).toBeInTheDocument();
      expect(
        screen.getByRole("link", { name: "Outdoor contributors" }),
      ).toHaveAttribute("href", credits[1].href);
    });
    it("draws the credits beside a panel and outside a shell unless turned off", () => {
      for (const presentation of ["side", "separated"] as const) {
        const { unmount } = render(
          shell(presentation, <MapAttribution credits={credits} />),
        );
        expect(screen.getByText("© Example indoor data")).toBeInTheDocument();
        unmount();
      }
      const { rerender } = render(<MapAttribution credits={credits} />);
      expect(screen.getByText("© Example indoor data")).toBeInTheDocument();
      rerender(<MapAttribution credits={credits} showCredits={false} />);
      expect(
        screen.queryByText("© Example indoor data"),
      ).not.toBeInTheDocument();
      expect(screen.getByRole("img", { name: "Pointr" })).toBeInTheDocument();
    });
    // White label: with no brand drawn, an unset showCredits draws the credits on a phone too.
    // Hiding the brand never hides the credits; only showCredits={false} does.
    it("draws the credits with no brand drawn unless the product turns them off", () => {
      for (const part of [
        <MapAttribution key="hidden" credits={credits} showBrand={false} />,
        <MapAttribution key="none" credits={credits} brand={null} />,
      ]) {
        const { unmount } = render(shell("bottom", part));
        expect(screen.getByText("© Example indoor data")).toBeInTheDocument();
        expect(
          screen.getByRole("link", { name: "Outdoor contributors" }),
        ).toBeInTheDocument();
        expect(screen.queryByRole("img")).not.toBeInTheDocument();
        unmount();
      }
    });
    it("draws nothing with the brand hidden and the credits turned off", () => {
      const { container } = render(
        shell(
          "bottom",
          <MapAttribution
            credits={credits}
            showBrand={false}
            showCredits={false}
          />,
        ),
      );
      expect(container).toBeEmptyDOMElement();
    });
    it("keeps white-label credits drawn alone, with an unset showCredits, whatever the room (decision 58)", () => {
      const { container } = render(
        shell(
          "bottom",
          <MapAttribution credits={credits} showBrand={false} />,
          true,
        ),
      );
      expect(
        container.querySelector("[data-kozmos-attribution-brand]"),
      ).toBeNull();
      expect(
        screen.getByRole("link", { name: "Outdoor contributors" }),
      ).toBeInTheDocument();
    });
    it("never gives the logo way to the credits: with no room they give way together", () => {
      const { container } = render(
        shell("bottom", <MapAttribution credits={credits} showCredits />, true),
      );
      const section = container.querySelector("section")!;
      // The whole attribution is the brand's box: unseen, out of flow and out of reach, and the
      // shell measures all of it, so it comes back whole once it fits.
      expect(section).toHaveAttribute("data-kozmos-attribution-brand");
      expect(section).toHaveAttribute("inert");
      expect(section.style.visibility).toBe("hidden");
      expect(
        container.querySelectorAll("[data-kozmos-attribution-brand]"),
      ).toHaveLength(1);
      expect(screen.queryByRole("region")).not.toBeInTheDocument();
      expect(screen.queryByRole("link")).not.toBeInTheDocument();
    });
    it("draws the logo and the credits whole, the logo unmarked, once they fit", () => {
      const { container } = render(
        shell("bottom", <MapAttribution credits={credits} showCredits />),
      );
      const section = container.querySelector("section")!;
      expect(section).toHaveAttribute("data-kozmos-attribution-brand");
      expect(section).not.toHaveAttribute("inert");
      expect(section.style.position).toBe("");
      expect(
        container.querySelectorAll("[data-kozmos-attribution-brand]"),
      ).toHaveLength(1);
      expect(screen.getByRole("img", { name: "Pointr" })).toBeInTheDocument();
      expect(
        screen.getByRole("link", { name: "Outdoor contributors" }),
      ).toBeInTheDocument();
    });
    it("keeps credits drawn alone, with the brand hidden, whatever the room (decision 58)", () => {
      const { container } = render(
        shell(
          "bottom",
          <MapAttribution credits={credits} showBrand={false} showCredits />,
          true,
        ),
      );
      expect(
        container.querySelector("[data-kozmos-attribution-brand]"),
      ).toBeNull();
      expect(
        screen.getByRole("link", { name: "Outdoor contributors" }),
      ).toBeInTheDocument();
    });
    it("still gives the brand way first beside a panel (decision 58)", () => {
      const { container } = render(
        shell("side", <MapAttribution credits={credits} />, true),
      );
      const brand = container.querySelector<HTMLElement>(
        "[data-kozmos-attribution-brand]",
      )!;
      expect(brand.tagName).toBe("DIV");
      expect(brand).toHaveAttribute("inert");
      expect(
        screen.getByRole("link", { name: "Outdoor contributors" }),
      ).toBeInTheDocument();
    });
  });
  describe("the credit line", () => {
    afterEach(() => {
      vi.restoreAllMocks();
    });
    const scroller = (container: HTMLElement) =>
      container.querySelector<HTMLElement>(".kozmos-map-attribution-scroll")!;

    it("adds no tab stop while it fits", () => {
      const { container } = render(<MapAttribution credits={credits} />);
      expect(scroller(container)).toHaveAttribute("tabindex", "-1");
      expect(scroller(container)).not.toHaveAttribute("role");
    });

    it("is a named tab stop when it overflows, so a keyboard can scroll it", () => {
      vi.spyOn(HTMLElement.prototype, "scrollWidth", "get").mockReturnValue(
        400,
      );
      vi.spyOn(HTMLElement.prototype, "clientWidth", "get").mockReturnValue(
        200,
      );
      const { container } = render(
        <MapAttribution credits={credits} label="Credits" />,
      );
      expect(scroller(container)).toHaveAttribute("tabindex", "0");
      expect(screen.getByRole("group", { name: "Credits" })).toBe(
        scroller(container),
      );
    });
  });
});
