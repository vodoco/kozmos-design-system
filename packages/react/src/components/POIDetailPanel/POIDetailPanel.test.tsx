import * as React from "react";
import { fireEvent, render, screen } from "@testing-library/react";
import { NavigationPointer01, Wifi } from "@kozmos-ds/icons";
import type { POIAction, POIPresentation } from "@kozmos-ds/product-contracts";
import { describe, expect, it, vi } from "vitest";
import { POIDetailPanel } from "./POIDetailPanel";
import { POIDetailAssetIcon } from "./POIDetailContent";
import {
  restaurantDetails,
  restaurantPOI,
  entranceDetails,
  entrancePOI,
} from "./POIDetailPanel.fixtures";

// Every action keeps its live regions mounted, empty until it has a message
// (GAP-226): the one region of a role that holds words.
const saying = (role: "alert" | "status") => {
  const held = screen.getAllByRole(role).filter((node) => node.textContent);
  expect(held).toHaveLength(1);
  return held[0];
};

const labels: Record<POIAction, string> = {
  navigate: "Go",
  favourite: "Favourite",
  bookmark: "Bookmark",
  share: "Share",
  order: "Order",
};

const poi: POIPresentation = {
  id: "burger-king",
  name: "Burger King",
  floorId: "1",
  floorLabel: "First floor",
  buildingLabel: "Building A",
  media: [],
  availability: "open",
  availabilityLabel: "Open",
  description: "Flame-grilled burgers, fries and shakes.",
  services: [{ id: "dine-in", label: "Dine-in" }],
  actions: ["navigate", "share", "order"],
};

describe("POIDetailPanel", () => {
  it("reserves the decorative pointer for Go and keeps other labelled actions text-only", () => {
    render(
      <POIDetailPanel
        poi={{ ...poi, actions: [...poi.actions, "favourite", "bookmark"] }}
        actionLabels={labels}
        onAction={vi.fn()}
        onClose={vi.fn()}
        onSupplementaryAction={vi.fn()}
        details={{
          supplementaryActions: [
            { action: "book", label: "Book" },
            { action: "call", label: "Call" },
          ],
        }}
      />,
    );
    const go = screen.getByRole("button", { name: "Go" });
    expect(go.querySelector("svg")).toHaveAttribute("fill", "none");
    // NavigationPointer01, read from the icons package itself rather than a
    // copy of its path: a regenerated library traces the same shape from
    // another point (19 Nov).
    const { container: pointer } = render(<NavigationPointer01 />);
    expect(go.querySelector("path")?.getAttribute("d")).toBe(
      pointer.querySelector("path")!.getAttribute("d"),
    );
    for (const name of ["Share", "Order", "Book", "Call"])
      expect(
        screen.getByRole("button", { name }).querySelector("svg"),
      ).toBeNull();
    for (const name of ["Favourite", "Bookmark", "Close details"])
      expect(
        screen.getByRole("button", { name }).querySelector("svg"),
      ).not.toBeNull();
  });
  it("reveals focused buttons by scrolling only their action strip", () => {
    render(
      <POIDetailPanel poi={poi} actionLabels={labels} onAction={vi.fn()} />,
    );
    const strip = screen.getByRole("group", { name: "Place actions" });
    const share = screen.getByRole("button", { name: "Share" });
    const scrollBy = vi.fn();
    strip.scrollBy = scrollBy;
    vi.spyOn(strip, "getBoundingClientRect").mockReturnValue({
      left: 0,
      right: 100,
    } as DOMRect);
    vi.spyOn(share, "getBoundingClientRect").mockReturnValue({
      left: 80,
      right: 140,
    } as DOMRect);
    fireEvent.focus(share);
    expect(scrollBy).toHaveBeenLastCalledWith({ left: 44, behavior: "auto" });
    vi.mocked(share.getBoundingClientRect).mockReturnValue({
      left: -20,
      right: 40,
    } as DOMRect);
    fireEvent.focus(share);
    expect(scrollBy).toHaveBeenLastCalledWith({ left: -24, behavior: "auto" });
  });
  it("names the scrollable action group and handles viewport keys without stealing button keys", () => {
    render(
      <POIDetailPanel
        poi={poi}
        actionLabels={labels}
        actionsLabel="Venue actions"
        onAction={vi.fn()}
      />,
    );
    const strip = screen.getByRole("group", { name: "Venue actions" });
    expect(strip).toHaveAttribute("tabindex", "0");
    Object.defineProperties(strip, {
      scrollWidth: { value: 600 },
      clientWidth: { value: 300 },
    });
    const scrollTo = vi.fn();
    strip.scrollTo = scrollTo;
    fireEvent.keyDown(strip, { key: "End" });
    expect(scrollTo).toHaveBeenCalledWith({ left: 300, behavior: "auto" });
    scrollTo.mockClear();
    fireEvent.keyDown(screen.getByRole("button", { name: "Go" }), {
      key: "End",
    });
    expect(scrollTo).not.toHaveBeenCalled();
  });
  it("resets action scrolling on a different POI but preserves it on refresh", () => {
    const props = { actionLabels: labels, onAction: vi.fn() };
    const { rerender } = render(<POIDetailPanel {...props} poi={poi} />);
    const strip = screen.getByRole("group", { name: "Place actions" });
    strip.scrollLeft = 90;
    rerender(<POIDetailPanel {...props} poi={{ ...poi, name: "Updated" }} />);
    expect(screen.getByRole("group", { name: "Place actions" })).toBe(strip);
    expect(strip.scrollLeft).toBe(90);
    rerender(<POIDetailPanel {...props} poi={{ ...poi, id: "different" }} />);
    expect(screen.getByRole("group", { name: "Place actions" })).not.toBe(
      strip,
    );
    expect(
      screen.getByRole("group", { name: "Place actions" }).scrollLeft,
    ).toBe(0);
  });
  it.each([0, 1, 2, 3, 4])(
    "renders at most three metadata items from %i supplied",
    (count) => {
      const { container } = render(
        <POIDetailPanel
          poi={poi}
          actionLabels={labels}
          onAction={vi.fn()}
          details={{
            summary: Array.from({ length: count }, (_, i) => ({
              id: String(i),
              kind: "property",
              label: `Label ${i}`,
              value: `Value ${i}`,
            })),
          }}
        />,
      );
      expect(
        container.querySelectorAll("[data-slot=meta-strip-item]"),
      ).toHaveLength(Math.min(count, 3));
      expect(
        container
          .querySelector(".kozmos-poi-summary")
          ?.getAttribute("tabindex"),
      ).toBeFalsy();
      expect(screen.queryByText("Value 3")).not.toBeInTheDocument();
    },
  );
  it("keeps external icons decorative, rejects unsafe URLs and retries changed assets", () => {
    const { container, rerender } = render(
      <POIDetailAssetIcon src="https://example.test/icon.png" />,
    );
    const image = container.querySelector("img")!;
    expect(image).toHaveAttribute("alt", "");
    expect(image).toHaveAttribute("aria-hidden", "true");
    fireEvent.error(image);
    expect(container.querySelector("img")).toBeNull();
    rerender(<POIDetailAssetIcon src="/new-icon.png" />);
    expect(container.querySelector("img")).not.toBeNull();
    for (const src of [
      "javascript:alert(1)",
      "data:image/svg+xml,hi",
      "//evil.test/icon",
      "/\\evil.test/icon",
    ]) {
      rerender(<POIDetailAssetIcon src={src} />);
      expect(container.querySelector("img")).toBeNull();
    }
  });
  it("preserves tag text when the decorative asset fails", () => {
    const { container } = render(
      <POIDetailPanel
        poi={poi}
        actionLabels={labels}
        onAction={vi.fn()}
        details={{
          tags: [
            {
              id: "pay",
              label: "Apple Pay",
              iconUrl: "https://example.test/apple.png",
            },
          ],
        }}
      />,
    );
    fireEvent.error(container.querySelector(".kozmos-poi-property-icon")!);
    expect(screen.getByText("Apple Pay")).toBeVisible();
    expect(container.querySelector(".kozmos-poi-property-icon")).toBeNull();
  });
  it("masks only explicitly monochrome assets and removes a failed mask", () => {
    const { container, rerender } = render(
      <POIDetailAssetIcon src="https://example.test/icon.png" monochrome />,
    );
    expect(container.querySelector(".kozmos-poi-property-mask")).not.toBeNull();
    expect(container.querySelector("img")).toHaveAttribute(
      "crossorigin",
      "anonymous",
    );
    fireEvent.error(container.querySelector("img")!);
    expect(container.querySelector(".kozmos-poi-property-mask")).toBeNull();
    rerender(<POIDetailAssetIcon src="https://example.test/color.png" />);
    expect(container.querySelector("img")).not.toBeNull();
    expect(container.querySelector(".kozmos-poi-property-mask")).toBeNull();
  });
  it("renders optional decorative attribute icons and preserves unknown-icon text", () => {
    render(
      <POIDetailPanel
        poi={poi}
        actionLabels={labels}
        onAction={vi.fn()}
        icons={{ wifi: Wifi }}
        details={{
          groups: [
            {
              id: "amenities",
              heading: "Amenities",
              items: [
                { id: "wifi", label: "Wireless network", iconName: "wifi" },
                {
                  id: "future",
                  label: "Future amenity",
                  iconName: "not-a-registered-icon",
                },
                {
                  id: "inherited",
                  label: "Inherited property",
                  iconName: "constructor",
                },
              ],
            },
          ],
        }}
      />,
    );
    const wifi = screen.getByText("Wireless network").closest("li");
    expect(wifi?.querySelector("svg")).toHaveAttribute("aria-hidden", "true");
    expect(wifi?.querySelector("svg")).toHaveAttribute("width", "16");
    expect(
      screen.getByText("Future amenity").closest("li")?.querySelector("svg"),
    ).toBeNull();
    expect(
      screen
        .getByText("Inherited property")
        .closest("li")
        ?.querySelector("svg"),
    ).toBeNull();
  });
  it("keeps inactive save controls outlined", () => {
    render(
      <POIDetailPanel
        poi={restaurantPOI}
        actionLabels={labels}
        onAction={vi.fn()}
      />,
    );
    expect(screen.getByRole("button", { name: "Favourite" })).toHaveClass(
      "kozmos-button-outline",
    );
  });
  it("retains shared metadata semantics without a redundant scroll tab stop", () => {
    const { container } = render(
      <POIDetailPanel
        poi={poi}
        actionLabels={labels}
        onAction={vi.fn()}
        details={{
          summary: [
            { id: "rating", kind: "rating", label: "Rating", value: "4.7 / 5" },
          ],
        }}
      />,
    );
    expect(container.querySelector(".kozmos-poi-summary")).toHaveAttribute(
      "data-slot",
      "meta-strip",
    );
    expect(container.querySelector(".kozmos-poi-summary")).not.toHaveAttribute(
      "tabindex",
    );
    expect(screen.getByText("Rating").tagName).toBe("DT");
  });
  it("resets scroll only when selecting a different place and forwards its ref", () => {
    let node: HTMLElement | null = null;
    const props = {
      actionLabels: labels,
      onAction: vi.fn(),
      ref: (element: HTMLElement | null) => {
        node = element;
      },
    };
    const { rerender } = render(<POIDetailPanel {...props} poi={poi} />);
    const article = screen.getByRole("article");
    expect(node).toBe(article);
    article.scrollTop = 300;
    rerender(
      <POIDetailPanel {...props} poi={{ ...poi, name: "Updated name" }} />,
    );
    expect(article.scrollTop).toBe(300);
    rerender(<POIDetailPanel {...props} poi={{ ...poi, id: "another" }} />);
    expect(article.scrollTop).toBe(0);
  });

  it("omits a broken logo and retries when its source changes", () => {
    const props = { actionLabels: labels, onAction: vi.fn() };
    const { rerender } = render(
      <POIDetailPanel
        {...props}
        poi={{ ...poi, logo: { src: "/bad-logo.png", alt: "Venue logo" } }}
      />,
    );
    fireEvent.error(screen.getByAltText("Venue logo"));
    expect(screen.queryByRole("img")).not.toBeInTheDocument();
    expect(screen.getByRole("heading", { name: poi.name })).toBeVisible();
    rerender(
      <POIDetailPanel
        {...props}
        poi={{ ...poi, logo: { src: "/replacement.png", alt: "Venue logo" } }}
      />,
    );
    expect(screen.getByAltText("Venue logo")).toHaveAttribute(
      "src",
      "/replacement.png",
    );
  });
  it("renders the restaurant's optional anatomy as semantic information", () => {
    render(
      <POIDetailPanel
        poi={restaurantPOI}
        details={restaurantDetails}
        actionLabels={labels}
        onAction={vi.fn()}
      />,
    );
    expect(screen.getByText("4.7 / 5")).toBeVisible();
    expect(screen.getByText("32 reviews")).toBeVisible();
    expect(screen.getByRole("region", { name: "Cuisines" })).toHaveTextContent(
      "Mediterranean",
    );
    expect(
      screen.queryByRole("button", { name: "Vegetarian" }),
    ).not.toBeInTheDocument();
    expect(screen.getByRole("button", { name: /Go 2 min/ })).toBeVisible();
    // No handler means no capability; never pretend that booking succeeded.
    expect(screen.getByRole("button", { name: "Book" })).toBeDisabled();
  });

  it("keeps the exact minutes when the estimate also carries its band", () => {
    // Decision 50: the result list shows the band, the details card the
    // exact time. One estimate serves both, so the band must not leak here.
    render(
      <POIDetailPanel
        poi={restaurantPOI}
        details={{
          ...restaurantDetails,
          travelEstimate: {
            durationSeconds: 45,
            durationLabel: "1 min",
            distanceLabel: "40 m",
            band: "nearby",
          },
        }}
        actionLabels={labels}
        onAction={vi.fn()}
      />,
    );
    expect(screen.getByRole("button", { name: "Go 1 min 40 m" })).toBeVisible();
    expect(screen.queryByText(/Nearby/)).not.toBeInTheDocument();
  });

  it("draws what Navigate's estimate includes under the strip and says it with Go (GAP-047)", () => {
    const details = {
      ...restaurantDetails,
      travelEstimate: {
        durationSeconds: 720,
        durationLabel: "12 min",
        distanceLabel: "400 m",
        breakdown: [
          {
            kind: "securityQueue" as const,
            durationSeconds: 480,
            label: "Includes security (about 8 min)",
          },
        ],
      },
    };
    const { container, rerender } = render(
      <POIDetailPanel
        poi={restaurantPOI}
        details={details}
        actionLabels={labels}
        onAction={vi.fn()}
      />,
    );
    expect(
      screen.getByRole("button", {
        name: "Go 12 min 400 m Includes security (about 8 min)",
      }),
    ).toBeVisible();
    const line = container.querySelector(".kozmos-poi-estimate-breakdown");
    expect(line).toHaveTextContent("Includes security (about 8 min)");
    // Said once, with Go's time, not again as a line of its own.
    expect(line).toHaveAttribute("aria-hidden", "true");

    // Without Navigate there is no estimate to qualify, so no line.
    rerender(
      <POIDetailPanel
        poi={{ ...restaurantPOI, actions: ["share"] }}
        details={details}
        actionLabels={labels}
        onAction={vi.fn()}
      />,
    );
    expect(
      container.querySelector(".kozmos-poi-estimate-breakdown"),
    ).toBeNull();

    // Without a breakdown, Go and the strip are as before.
    rerender(
      <POIDetailPanel
        poi={restaurantPOI}
        details={{
          ...details,
          travelEstimate: { ...details.travelEstimate, breakdown: [] },
        }}
        actionLabels={labels}
        onAction={vi.fn()}
      />,
    );
    expect(
      screen.getByRole("button", { name: "Go 12 min 400 m" }),
    ).toBeVisible();
    expect(
      container.querySelector(".kozmos-poi-estimate-breakdown"),
    ).toBeNull();
  });

  it("emits supplementary capabilities independently of legacy actions", () => {
    const onSupplementaryAction = vi.fn();
    render(
      <POIDetailPanel
        poi={restaurantPOI}
        details={restaurantDetails}
        actionLabels={labels}
        onAction={vi.fn()}
        onSupplementaryAction={onSupplementaryAction}
      />,
    );
    fireEvent.click(screen.getByRole("button", { name: "Book" }));
    expect(onSupplementaryAction).toHaveBeenCalledWith("book", "il-forno");
  });

  it("keeps favourite state controlled and labelled", () => {
    const onAction = vi.fn();
    render(
      <POIDetailPanel
        poi={restaurantPOI}
        actionLabels={labels}
        onAction={onAction}
        actionStates={{ favourite: { pressed: true } }}
      />,
    );
    const favourite = screen.getByRole("button", { name: "Favourite" });
    expect(favourite).toHaveAttribute("aria-pressed", "true");
    expect(favourite).toHaveClass(
      "kozmos-button-default",
      "kozmos-button-emotion-filled",
    );
    expect(favourite.querySelector("svg")).toHaveAttribute("fill", "none");
    fireEvent.click(favourite);
    expect(onAction).toHaveBeenCalledWith("favourite", "il-forno");
    expect(favourite).toHaveAttribute("aria-pressed", "true");
  });

  it("expands plain-text description and resets expansion on POI selection", () => {
    const props = {
      actionLabels: labels,
      onAction: vi.fn(),
      details: restaurantDetails,
    };
    const { rerender } = render(
      <POIDetailPanel {...props} poi={restaurantPOI} />,
    );
    const expand = screen.getByRole("button", { name: "Read more" });
    expect(expand).toHaveAttribute("aria-expanded", "false");
    fireEvent.click(expand);
    expect(screen.getByRole("button", { name: "Read less" })).toHaveAttribute(
      "aria-expanded",
      "true",
    );
    expect(
      screen.getByText(restaurantDetails.description!.full!),
    ).toBeVisible();
    rerender(
      <POIDetailPanel {...props} poi={{ ...restaurantPOI, id: "other" }} />,
    );
    expect(screen.getByRole("button", { name: "Read more" })).toHaveAttribute(
      "aria-expanded",
      "false",
    );
  });

  it("omits unavailable media, logos, ratings and irrelevant sections for an entrance", () => {
    render(
      <POIDetailPanel
        poi={entrancePOI}
        details={entranceDetails}
        actionLabels={labels}
        onAction={vi.fn()}
      />,
    );
    expect(screen.queryByRole("img")).not.toBeInTheDocument();
    expect(screen.queryByText("Rating")).not.toBeInTheDocument();
    expect(
      screen.queryByRole("region", { name: "Cuisines" }),
    ).not.toBeInTheDocument();
    expect(
      screen.queryByRole("button", { name: "Read more" }),
    ).not.toBeInTheDocument();
    expect(
      screen.getByRole("region", { name: "Access Programs" }),
    ).toHaveTextContent("TSA PreCheck");
  });

  it("does not infer availability or render empty groups or a false hours disclosure", () => {
    const { container } = render(
      <POIDetailPanel
        poi={{
          ...entrancePOI,
          availability: "unknown",
          availabilityLabel: "Hours unavailable",
        }}
        details={{
          groups: [{ id: "empty", heading: "Amenities", items: [] }],
          openingHours: {
            label: "Opening hours",
            summary: "Ask at reception",
            rows: [],
          },
        }}
        actionLabels={labels}
        onAction={vi.fn()}
      />,
    );
    expect(screen.queryByText("Open")).not.toBeInTheDocument();
    expect(
      screen.queryByRole("region", { name: "Amenities" }),
    ).not.toBeInTheDocument();
    expect(container.querySelector("summary")).toBeNull();
    expect(screen.getByText("Ask at reception")).toBeVisible();
  });

  it("renders a native labelled hours disclosure and respects heading level", () => {
    const { container } = render(
      <POIDetailPanel
        poi={restaurantPOI}
        details={restaurantDetails}
        titleLevel={3}
        actionLabels={labels}
        onAction={vi.fn()}
      />,
    );
    expect(
      screen.getByRole("heading", { name: "Il Forno", level: 3 }),
    ).toBeVisible();
    expect(
      screen.getByRole("heading", { name: "Cuisines", level: 4 }),
    ).toBeVisible();
    expect(container.querySelector("details > summary")).toHaveTextContent(
      "Closes 12:30 pm",
    );
  });

  it("announces supplementary failures and disables in-progress actions", () => {
    render(
      <POIDetailPanel
        poi={restaurantPOI}
        details={restaurantDetails}
        actionLabels={labels}
        onAction={vi.fn()}
        onSupplementaryAction={vi.fn()}
        supplementaryActionStates={{
          book: {
            loading: true,
            message: "Could not book.",
            messageTone: "error",
          },
        }}
      />,
    );
    expect(screen.getByRole("button", { name: "Book" })).toBeDisabled();
    expect(saying("alert")).toHaveTextContent("Could not book.");
  });
  it("renders optional regions and emits typed actions", () => {
    const onAction = vi.fn();
    const onClose = vi.fn();
    render(
      <POIDetailPanel
        actionLabels={labels}
        onAction={onAction}
        onClose={onClose}
        poi={poi}
      />,
    );

    expect(screen.getByRole("heading", { name: "Burger King" })).toBeVisible();
    expect(screen.getByText("Open")).toBeVisible();
    expect(screen.getByText("Dine-in")).toBeVisible();
    fireEvent.click(screen.getByRole("button", { name: "Order" }));
    expect(onAction).toHaveBeenCalledWith("order", poi.id);
    fireEvent.click(screen.getByRole("button", { name: "Close details" }));
    expect(onClose).toHaveBeenCalledTimes(1);
  });

  it("exposes loading, pressed, and action error states", () => {
    render(
      <POIDetailPanel
        actionLabels={labels}
        actionStates={{
          share: { loading: true },
          order: { message: "Ordering is unavailable.", messageTone: "error" },
        }}
        onAction={() => undefined}
        poi={poi}
      />,
    );

    expect(screen.getByRole("button", { name: "Share" })).toBeDisabled();
    expect(saying("alert")).toHaveTextContent("Ordering is unavailable.");
  });

  // Decision 248 (GAP-370): after a tap on Go the SDK waits for a position,
  // then plans the route. Go says which on its second line, in the product's
  // words, its spinner in its arrow's place.
  describe("Go's wait", () => {
    const walk = {
      travelEstimate: {
        durationSeconds: 240,
        durationLabel: "4 min",
        distanceLabel: "300 m",
      },
    };
    const panel = (navigate?: {
      loading?: boolean;
      loadingLabel?: string;
      message?: string;
      messageTone?: "status" | "error";
    }) => (
      <POIDetailPanel
        poi={poi}
        details={walk}
        actionLabels={labels}
        actionStates={navigate ? { navigate } : {}}
        onAction={vi.fn()}
      />
    );

    it("draws the words in the estimate's place and the spinner in the arrow's, busy", () => {
      render(panel({ loading: true, loadingLabel: "Finding your location…" }));
      const go = screen.getByRole("button", {
        name: "Go Finding your location…",
      });
      expect(go.querySelector(".kozmos-poi-estimate")).toHaveTextContent(
        "Finding your location…",
      );
      expect(go).not.toHaveTextContent("4 min");
      // Busy, not unavailable (decision 197): it keeps its colours and
      // takes no press.
      expect(go).toHaveAttribute("data-loading", "");
      expect(go).toBeDisabled();
      // One mark: the spinner, where the arrow was.
      expect(go.querySelectorAll("svg")).toHaveLength(1);
      expect(go.querySelector("svg")).toHaveClass("kozmos-button-loader");
    });

    it("says each phase politely in the region it keeps mounted, and the estimate again after", () => {
      const { rerender } = render(
        panel({ loading: true, loadingLabel: "Finding your location…" }),
      );
      const region = saying("status");
      expect(region).toHaveTextContent("Finding your location…");

      rerender(panel({ loading: true, loadingLabel: "Finding your route…" }));
      expect(saying("status")).toBe(region);
      expect(region).toHaveTextContent("Finding your route…");
      expect(
        screen.getByRole("button", { name: "Go Finding your route…" }),
      ).toBeDisabled();

      rerender(panel());
      expect(region).toBeEmptyDOMElement();
      const go = screen.getByRole("button", { name: "Go 4 min 300 m" });
      expect(go).toBeEnabled();
      expect(go.querySelector("svg")).not.toHaveClass("kozmos-button-loader");
    });

    it("draws the estimate as before while loading without words", () => {
      render(panel({ loading: true }));
      const go = screen.getByRole("button", { name: "Go 4 min 300 m" });
      expect(go.querySelector(".kozmos-poi-estimate")).toHaveTextContent(
        "4 min · 300 m",
      );
      expect(go.querySelectorAll("svg")).toHaveLength(1);
      expect(go.querySelector("svg")).toHaveClass("kozmos-button-loader");
      expect(
        screen.getAllByRole("status").every((node) => !node.textContent),
      ).toBe(true);
    });

    // With no estimate, the words alone make Go's second line (decision
    // 249 keeps Go 56 tall either way: the e2e POIGoHeight spec measures).
    it("draws the words alone under Go's label when it has no estimate", () => {
      render(
        <POIDetailPanel
          poi={poi}
          actionLabels={labels}
          actionStates={{
            navigate: { loading: true, loadingLabel: "Finding your location…" },
          }}
          onAction={vi.fn()}
        />,
      );
      const go = screen.getByRole("button", {
        name: "Go Finding your location…",
      });
      expect(go.querySelector(".kozmos-poi-estimate")).toHaveTextContent(
        "Finding your location…",
      );
      expect(go.querySelectorAll("svg")).toHaveLength(1);
      expect(go.querySelector("svg")).toHaveClass("kozmos-button-loader");
      expect(saying("status")).toHaveTextContent("Finding your location…");
    });

    // The words are Go's name after its label, in the estimate's place,
    // and nothing else: not the estimate, not what the estimate includes
    // (GAP-047), and no description.
    it("names a waiting Go by its label and words alone, with no description", () => {
      render(
        <POIDetailPanel
          poi={poi}
          details={{
            travelEstimate: {
              ...walk.travelEstimate,
              breakdown: [
                {
                  kind: "securityQueue",
                  durationSeconds: 120,
                  label: "Includes security (about 2 min)",
                },
              ],
            },
          }}
          actionLabels={labels}
          actionStates={{
            navigate: { loading: true, loadingLabel: "Finding your route…" },
          }}
          onAction={vi.fn()}
        />,
      );
      const go = screen.getByRole("button", { name: /^Go/ });
      expect(go).toHaveAccessibleName("Go Finding your route…");
      expect(go).toHaveAccessibleDescription("");
    });

    // Blank words are no words, on every platform: Go keeps its estimate
    // and its name, and nothing is said.
    it("takes blank words for none", () => {
      for (const blank of ["", "   "]) {
        const { unmount } = render(
          panel({ loading: true, loadingLabel: blank }),
        );
        const go = screen.getByRole("button", { name: "Go 4 min 300 m" });
        expect(go.querySelector(".kozmos-poi-estimate")).toHaveTextContent(
          "4 min · 300 m",
        );
        expect(
          screen.getAllByRole("status").every((node) => !node.textContent),
        ).toBe(true);
        unmount();
      }
    });

    // The header's toggles wait as every action does: the spinner in the
    // icon's place, never beside it, and the words said with the name.
    it("draws a waiting header toggle's spinner in its icon's place and says what it waits for", () => {
      render(
        <POIDetailPanel
          poi={{ ...poi, actions: ["navigate", "favourite", "bookmark"] }}
          actionLabels={labels}
          actionStates={{
            bookmark: { loading: true, loadingLabel: "Saving…" },
            favourite: { loading: true },
          }}
          onAction={vi.fn()}
        />,
      );
      const bookmark = screen.getByRole("button", {
        name: "Bookmark Saving…",
      });
      expect(bookmark).toHaveAttribute("aria-pressed", "false");
      expect(bookmark).toBeDisabled();
      expect(bookmark.querySelectorAll("svg")).toHaveLength(1);
      expect(bookmark.querySelector("svg")).toHaveClass("kozmos-button-loader");
      expect(saying("status")).toHaveTextContent("Saving…");
      // Without words, its name alone, and still one mark.
      const favourite = screen.getByRole("button", { name: "Favourite" });
      expect(favourite.querySelectorAll("svg")).toHaveLength(1);
      expect(favourite.querySelector("svg")).toHaveClass(
        "kozmos-button-loader",
      );
    });

    it("draws no words while Go is not loading", () => {
      render(panel({ loadingLabel: "Finding your location…" }));
      expect(
        screen.getByRole("button", { name: "Go 4 min 300 m" }),
      ).toBeEnabled();
      expect(screen.queryByText("Finding your location…")).toBeNull();
    });

    it("says a hybrid failure in the action's alert, under the strip, with Go ready again", () => {
      render(
        panel({
          message: "We couldn't find your location indoors. Try again.",
          messageTone: "error",
        }),
      );
      expect(saying("alert")).toHaveTextContent(
        "We couldn't find your location indoors. Try again.",
      );
      expect(
        screen.getByRole("button", { name: "Go 4 min 300 m" }),
      ).toBeEnabled();
    });
  });

  it("draws no box of sections when its details hold none", () => {
    const { container, rerender } = render(
      <POIDetailPanel
        poi={poi}
        details={{ groups: [{ id: "none", heading: "None", items: [] }] }}
        actionLabels={labels}
        onAction={vi.fn()}
      />,
    );
    expect(container.querySelector(".kozmos-poi-body")).not.toBeNull();
    expect(container.querySelector(".kozmos-poi-sections")).toBeNull();
    rerender(
      <POIDetailPanel
        poi={poi}
        details={{ description: { preview: "Family-run since 1998." } }}
        actionLabels={labels}
        onAction={vi.fn()}
      />,
    );
    expect(container.querySelector(".kozmos-poi-sections")).toHaveTextContent(
      "Family-run since 1998.",
    );
  });

  // GAP-131: the product's own content, a place's QR code on desktop and
  // kiosk, is drawn last in the body, inside its padding and the card's
  // scroll. It was dropped.
  describe("children", () => {
    it("draws the product's content last in the body", () => {
      render(
        <POIDetailPanel
          poi={poi}
          details={restaurantDetails}
          actionLabels={labels}
          onAction={vi.fn()}
        >
          <figure data-testid="qr">Scan for directions</figure>
        </POIDetailPanel>,
      );
      const qr = screen.getByTestId("qr");
      const body = qr.parentElement!;
      expect(body).toHaveClass("kozmos-poi-body");
      expect(body.lastElementChild).toBe(qr);
      expect(body.closest("article")).toHaveClass("kozmos-poi-detail");
    });

    it("draws the body for the content alone", () => {
      render(
        <POIDetailPanel
          poi={{ ...poi, services: [], media: [] }}
          actionLabels={labels}
          onAction={vi.fn()}
        >
          <figure data-testid="qr">Scan for directions</figure>
        </POIDetailPanel>,
      );
      expect(screen.getByTestId("qr").parentElement).toHaveClass(
        "kozmos-poi-body",
      );
    });

    // What `condition && <Code />` leaves: an empty body kept its padding,
    // so the panel stood taller than one given no child.
    it.each([
      ["false", false],
      ["null", null],
      ["an empty string", ""],
      ["several that draw nothing", [false, null, ""]],
      [
        "a fragment of nothing",
        <React.Fragment key="none">{false}</React.Fragment>,
      ],
    ])("draws what no child draws for %s (GAP-572)", (_name, child) => {
      const html = (children?: React.ReactNode) => {
        const { container, unmount } = render(
          <POIDetailPanel
            poi={{ ...poi, services: [], media: [] }}
            actionLabels={labels}
            onAction={vi.fn()}
          >
            {children}
          </POIDetailPanel>,
        );
        const drawn = container.innerHTML.replace(/[«_:]r[^"]*"/g, '"');
        unmount();
        return drawn;
      };
      expect(html(child)).not.toContain("kozmos-poi-body");
      expect(html(child)).toBe(html());
    });

    it("draws a body for 0, which is drawn", () => {
      const { container } = render(
        <POIDetailPanel
          poi={{ ...poi, services: [], media: [] }}
          actionLabels={labels}
          onAction={vi.fn()}
        >
          {0}
        </POIDetailPanel>,
      );
      expect(container.querySelector(".kozmos-poi-body")).toHaveTextContent(
        "0",
      );
    });

    it("draws no body for no content, as before", () => {
      const { container } = render(
        <POIDetailPanel
          poi={{ ...poi, services: [], media: [] }}
          actionLabels={labels}
          onAction={vi.fn()}
        />,
      );
      expect(container.querySelector(".kozmos-poi-body")).toBeNull();
    });
  });
});
