import { createRef } from "react";
import { fireEvent, render, screen } from "@testing-library/react";
import {
  Check,
  CloudOff,
  Flag01,
  SkipForward,
  SlashCircle01,
} from "@kozmos-ds/icons";
import { AnalyticsProvider } from "../../utils/analytics";
import {
  LocationPin,
  LocationPinMove,
  type LocationPinProps,
} from "./LocationPin";
import { describe, expect, it, vi } from "vitest";

// The SDK's map result markers (decision 71, GAP-120). Their shape, colours
// and anchors are owned CSS, read in a real browser by
// scripts/check-location-pin.mjs; these read what assistive technology meets
// and what a press does.

// A click with its own count and time, as a browser stamps them.
const pressAt = (detail: number, timeStamp: number) => {
  const event = new MouseEvent("click", {
    bubbles: true,
    cancelable: true,
    detail,
  });
  Object.defineProperty(event, "timeStamp", { value: timeStamp });
  return event;
};

describe("LocationPin", () => {
  it("renders a labelled non-interactive marker", () => {
    render(<LocationPin label="Baskin-Robbins" />);
    expect(
      screen.getByRole("img", { name: "Baskin-Robbins" }),
    ).toBeInTheDocument();
  });

  it("supports keyboard activation when interactive", () => {
    const onClick = vi.fn();
    render(<LocationPin label="Open Burger King" onClick={onClick} />);

    const pin = screen.getByRole("button", { name: "Open Burger King" });
    fireEvent.keyDown(pin, { key: "Enter" });

    expect(onClick).toHaveBeenCalledTimes(1);
  });

  it("links a numbered selected result to its card", () => {
    render(
      <LocationPin
        label="Result 3, Burger King, selected"
        number={3}
        resultId="poi-result-burger-king"
        selected
      />,
    );

    const pin = screen.getByRole("img", {
      name: "Result 3, Burger King, selected",
    });
    expect(pin).toHaveAttribute("aria-controls", "poi-result-burger-king");
    expect(pin).toHaveAttribute("aria-current", "location");
    expect(pin).toHaveTextContent("3");
  });

  it("keeps disabled interactive pins out of the tab order", () => {
    const onClick = vi.fn();
    render(
      <LocationPin disabled label="Unavailable result" onClick={onClick} />,
    );

    const pin = screen.getByRole("button", { name: "Unavailable result" });
    expect(pin).toHaveAttribute("aria-disabled", "true");
    expect(pin).not.toHaveAttribute("tabindex");
    fireEvent.click(pin);
    expect(onClick).not.toHaveBeenCalled();
  });

  it("draws a result as a pill with its number, or a dot without one", () => {
    const { container, rerender } = render(
      <LocationPin label="Result 12" number={12} />,
    );
    const pin = container.firstElementChild as HTMLElement;
    expect(pin).toHaveAttribute("data-kind", "result");
    expect(pin.querySelector(".kozmos-location-pin-pill")).toHaveTextContent(
      "12",
    );
    expect(pin.querySelector(".kozmos-location-pin-pointer")).not.toBeNull();
    expect(pin.querySelector(".kozmos-location-pin-pill-dot")).toBeNull();

    rerender(<LocationPin label="A result" />);
    expect(pin.querySelector(".kozmos-location-pin-pill-dot")).not.toBeNull();
    expect(pin.querySelector(".kozmos-location-pin-pill")).toHaveTextContent(
      "",
    );
  });

  it("draws a featured place as its logo in a tile, never its number, and says so (decision 81)", () => {
    const { container } = render(
      <LocationPin
        featured
        featuredLabel="Öne çıkan"
        label="Burger King"
        markerContent={
          <img alt="" src="data:image/gif;base64,R0lGODlhAQABAAAAACw=" />
        }
        number={2}
      />,
    );
    const pin = screen.getByRole("img", { name: "Burger King, Öne çıkan" });
    expect(pin).toHaveAttribute("data-kind", "featured");
    expect(pin.querySelector(".kozmos-location-pin-tile img")).not.toBeNull();
    expect(pin.querySelector(".kozmos-location-pin-dot")).not.toBeNull();
    expect(container).not.toHaveTextContent("2");
  });

  it("draws a place on its own as the green pin, over featured and a number", () => {
    const { container } = render(
      <LocationPin featured label="Harbour Coffee Co." number={4} place />,
    );
    const pin = screen.getByRole("img", { name: "Harbour Coffee Co." });
    expect(pin).toHaveAttribute("data-kind", "place");
    expect(pin).toHaveAttribute("aria-current", "location");
    expect(pin.querySelector(".kozmos-location-pin-teardrop")).not.toBeNull();
    expect(pin.querySelector(".kozmos-location-pin-tile")).toBeNull();
    expect(container).not.toHaveTextContent("4");
  });

  it("takes no variant, size, tint or offFloor any more (decisions 79, 80)", () => {
    // The types refuse them: each line below fails the typecheck
    // (`pnpm --filter @kozmos-ds/react typecheck`) if LocationPin takes it.
    const removed = (
      <>
        {/* @ts-expect-error variant was removed (decision 79) */}
        <LocationPin label="Result 1" variant="accent" />
        {/* @ts-expect-error size was removed (decision 79) */}
        <LocationPin label="Result 1" size="lg" />
        {/* @ts-expect-error tint was removed (decision 79) */}
        <LocationPin label="Result 1" tint={{ fill: "#000", onFill: "#fff" }} />
        {/* @ts-expect-error offFloor was removed (decision 80) */}
        <LocationPin label="Result 1" offFloor />
      </>
    );
    expect(removed).toBeTruthy();
    render(<LocationPin label="Result 1" number={1} />);
    expect(screen.getByRole("img")).toHaveAttribute("data-kind", "result");
  });

  it("opens on a double tap: one press, then one open (decision 71)", () => {
    const onClick = vi.fn();
    const onOpen = vi.fn();
    render(
      <LocationPin
        label="Result 1"
        number={1}
        onClick={onClick}
        onOpen={onOpen}
      />,
    );
    const pin = screen.getByRole("button", { name: "Result 1" });
    fireEvent(pin, pressAt(1, 1_000));
    fireEvent(pin, pressAt(2, 1_200));
    expect(onClick).toHaveBeenCalledTimes(1);
    expect(onOpen).toHaveBeenCalledTimes(1);
    // A quick third tap does nothing, as on SwiftUI and Compose.
    fireEvent(pin, pressAt(1, 1_300));
    expect(onClick).toHaveBeenCalledTimes(1);
    expect(onOpen).toHaveBeenCalledTimes(1);
  });

  // Olcay, 16 Oct: on the web, Enter on a pin that is already the current one
  // (selected, or a place on its own) opens its details, as the natives'
  // "Open details" action does; the first Enter selects it. Space is always
  // the ordinary press. A pin with onOpen alone has no ordinary press, so
  // Enter opens it.
  it("opens with Enter once it's the current pin, and Space still presses", () => {
    const onClick = vi.fn();
    const onOpen = vi.fn();
    render(
      <LocationPin
        label="Result 2"
        number={2}
        selected
        onClick={onClick}
        onOpen={onOpen}
      />,
    );
    const pin = screen.getByRole("button", { name: "Result 2" });
    fireEvent.keyDown(pin, { key: "Enter" });
    expect(onOpen).toHaveBeenCalledTimes(1);
    expect(onClick).not.toHaveBeenCalled();
    fireEvent.keyDown(pin, { key: " " });
    expect(onClick).toHaveBeenCalledTimes(1);
    expect(onOpen).toHaveBeenCalledTimes(1);
  });

  it("presses with Enter before it's selected, and opens a place or an onOpen-only pin", () => {
    const onClick = vi.fn();
    const onOpen = vi.fn();
    const { rerender } = render(
      <LocationPin
        label="Result 3"
        number={3}
        onClick={onClick}
        onOpen={onOpen}
      />,
    );
    const pin = () => screen.getByRole("button");
    fireEvent.keyDown(pin(), { key: "Enter" });
    expect(onClick).toHaveBeenCalledTimes(1);
    expect(onOpen).not.toHaveBeenCalled();
    rerender(
      <LocationPin label="Cafe" place onClick={onClick} onOpen={onOpen} />,
    );
    fireEvent.keyDown(pin(), { key: "Enter" });
    expect(onOpen).toHaveBeenCalledTimes(1);
    rerender(<LocationPin label="Result 4" number={4} onOpen={onOpen} />);
    fireEvent.keyDown(pin(), { key: "Enter" });
    expect(onOpen).toHaveBeenCalledTimes(2);
    expect(onClick).toHaveBeenCalledTimes(1);
  });

  it("opens once on a held Enter, and never when disabled", () => {
    const onOpen = vi.fn();
    const { rerender } = render(
      <LocationPin label="Result 2" number={2} selected onOpen={onOpen} />,
    );
    const pin = screen.getByRole("button");
    fireEvent.keyDown(pin, { key: "Enter" });
    fireEvent.keyDown(pin, { key: "Enter", repeat: true });
    expect(onOpen).toHaveBeenCalledTimes(1);
    rerender(
      <LocationPin
        label="Result 2"
        number={2}
        selected
        disabled
        onOpen={onOpen}
      />,
    );
    fireEvent.keyDown(screen.getByRole("button"), { key: "Enter" });
    expect(onOpen).toHaveBeenCalledTimes(1);
  });

  it("says how to open it only while Enter opens, beside the caller's description", () => {
    const { rerender } = render(
      <LocationPin
        label="Result 2"
        number={2}
        selected
        onClick={() => {}}
        onOpen={() => {}}
        aria-describedby="caller-note"
      />,
    );
    const pin = () => screen.getByRole("button");
    const ids = () => (pin().getAttribute("aria-describedby") ?? "").split(" ");
    expect(ids()).toContain("caller-note");
    expect(pin()).toHaveAccessibleDescription("Press Enter to open details");
    rerender(
      <LocationPin
        label="Result 2"
        number={2}
        onClick={() => {}}
        onOpen={() => {}}
        openHint="Appuyez sur Entrée pour ouvrir"
      />,
    );
    expect(pin()).not.toHaveAttribute("aria-describedby");
    rerender(
      <LocationPin
        label="Result 2"
        number={2}
        selected
        onClick={() => {}}
        onOpen={() => {}}
        openHint="Appuyez sur Entrée pour ouvrir"
      />,
    );
    expect(pin()).toHaveAccessibleDescription("Appuyez sur Entrée pour ouvrir");
    rerender(
      <LocationPin
        label="Result 2"
        number={2}
        selected
        disabled
        onOpen={() => {}}
      />,
    );
    expect(pin()).not.toHaveAttribute("aria-describedby");
  });

  // Review, 16 Oct: the second tap opened the details and still reached the
  // map, so a MapLibre container zoomed too. Decision 71 says it opens
  // "rather than zooming the map".
  it("keeps the double tap from the map when it opens, and only then", () => {
    const onMapDoubleClick = vi.fn();
    const { rerender } = render(
      <div onDoubleClick={onMapDoubleClick}>
        <LocationPin label="Result 4" number={4} onOpen={vi.fn()} />
      </div>,
    );
    fireEvent.doubleClick(screen.getByRole("button", { name: "Result 4" }));
    expect(onMapDoubleClick).not.toHaveBeenCalled();
    // Without onOpen a double tap is the map's, as before.
    rerender(
      <div onDoubleClick={onMapDoubleClick}>
        <LocationPin label="Result 4" number={4} onClick={vi.fn()} />
      </div>,
    );
    fireEvent.doubleClick(screen.getByRole("button", { name: "Result 4" }));
    expect(onMapDoubleClick).toHaveBeenCalledTimes(1);
  });

  // Review, 16 Oct: a disabled pin with an action kept catching pointers and
  // its 44 target, where SwiftUI passes them through to the map. It stays a
  // button, disabled, for assistive technology.
  it("lets pointers through when disabled, and is still a disabled button", () => {
    render(
      <LocationPin disabled label="Unavailable" number={5} onOpen={vi.fn()} />,
    );
    const pin = screen.getByRole("button", { name: "Unavailable" });
    expect(pin).toHaveAttribute("aria-disabled", "true");
    // Owned CSS gives pointers and the target only to data-interactive.
    expect(pin).not.toHaveAttribute("data-interactive");
  });

  it("presses on every tap without onOpen, as before", () => {
    const onClick = vi.fn();
    render(<LocationPin label="Result 3" number={3} onClick={onClick} />);
    const pin = screen.getByRole("button", { name: "Result 3" });
    fireEvent(pin, pressAt(1, 1_000));
    fireEvent(pin, pressAt(2, 1_100));
    expect(onClick).toHaveBeenCalledTimes(2);
  });

  // A marker that isn't a search result (GAP-240): its state in a tone, a
  // glyph and its name.
  const glyphs = (element: Element) =>
    [...element.querySelectorAll("svg path")].map((path) =>
      path.getAttribute("d"),
    );

  it("status: draws its tone's glyph and never its number, and its label is its whole name", () => {
    for (const [status, Icon] of [
      ["neutral", SkipForward],
      ["success", Check],
      ["alert", CloudOff],
      ["danger", SlashCircle01],
    ] as const) {
      const { container, unmount } = render(
        <LocationPin
          label={`Beacon 12, ${status}`}
          number={12}
          status={status}
        />,
      );
      const pin = screen.getByRole("img", { name: `Beacon 12, ${status}` });
      expect(pin).toHaveAttribute("data-kind", "status");
      expect(pin).not.toHaveTextContent("12");
      expect(pin).not.toHaveAttribute("aria-current");
      const icon = render(<Icon />);
      expect(glyphs(container)).toEqual(glyphs(icon.container));
      expect(glyphs(container)).not.toEqual([]);
      icon.unmount();
      unmount();
    }
  });

  it("status: `icon` stands in for its tone's glyph, and only there", () => {
    const flag = render(<Flag01 />);
    const { container, rerender } = render(
      <LocationPin
        icon={<Flag01 />}
        label="Beacon 12, left for later"
        status="neutral"
      />,
    );
    expect(glyphs(container)).toEqual(glyphs(flag.container));
    rerender(
      <LocationPin
        icon={<Flag01 />}
        label="Beacon 12, left for later"
        selected
        status="neutral"
      />,
    );
    expect(glyphs(container)).not.toEqual(glyphs(flag.container));
  });

  it("status: chosen, it is the numbered pin and keeps its number", () => {
    const { rerender } = render(
      <LocationPin label="Beacon 12, installed" selected status="success" />,
    );
    const pin = () => screen.getByRole("img", { name: "Beacon 12, installed" });
    expect(pin()).toHaveAttribute("data-kind", "result");
    expect(pin()).toHaveAttribute("aria-current", "location");
    expect(pin().querySelector(".kozmos-location-pin-pill-dot")).not.toBeNull();
    rerender(
      <LocationPin
        label="Beacon 12, installed"
        number={12}
        selected
        status="success"
      />,
    );
    expect(pin()).toHaveTextContent("12");
    // Its state's colours are the marker's, not the chosen pin's.
    expect(
      pin().querySelector(".kozmos-location-pin-pill"),
    ).not.toHaveAttribute("style");
  });

  it("status: wins over featured, and a place on its own over both", () => {
    const { rerender } = render(
      <LocationPin featured label="Beacon 12, installed" status="success" />,
    );
    const pin = () => screen.getByRole("img", { name: "Beacon 12, installed" });
    expect(pin()).toHaveAttribute("data-kind", "status");
    rerender(
      <LocationPin
        featured
        label="Beacon 12, installed"
        place
        status="success"
      />,
    );
    expect(pin()).toHaveAttribute("data-kind", "place");
  });

  it("status: presses and opens as every pin does, and reports its kind", () => {
    const onDispatch = vi.fn();
    const onClick = vi.fn();
    const onOpen = vi.fn();
    const { unmount } = render(
      <AnalyticsProvider onDispatch={onDispatch}>
        <LocationPin
          label="Beacon 12, not heard"
          onClick={onClick}
          onOpen={onOpen}
          status="danger"
        />
      </AnalyticsProvider>,
    );
    const pin = screen.getByRole("button", { name: "Beacon 12, not heard" });
    fireEvent(pin, pressAt(1, 1000));
    fireEvent(pin, pressAt(2, 1200));
    expect(onClick).toHaveBeenCalledTimes(1);
    expect(onOpen).toHaveBeenCalledTimes(1);
    unmount();
    const events = onDispatch.mock.calls.flatMap(([batch]) => batch);
    expect(
      events.map(({ eventName, properties }) => [eventName, properties.kind]),
    ).toEqual([
      ["location_pin_clicked", "status"],
      ["location_pin_opened", "status"],
    ]);
  });

  it("status: disabled, it keeps no colour of its state", () => {
    render(
      <LocationPin disabled label="Beacon 12, installed" status="success" />,
    );
    const pin = screen.getByRole("img", { name: "Beacon 12, installed" });
    expect(pin).toHaveAttribute("data-disabled");
    expect(pin).toHaveAttribute("data-kind", "status");
    expect(pin.querySelector(".kozmos-location-pin-pill")).not.toHaveAttribute(
      "style",
    );
  });

  // A point of a route (decision 350), in the marks its list of points has.
  const ROUTE_POINTS = [
    ["start", "Start, Door 6"],
    ["stop", "Stop 1, Florist"],
    ["end", "End, Dining Hall"],
  ] as const;

  it("route: draws a mark of its own for each point, with no letter or number, and its label is its whole name", () => {
    const drawn = ROUTE_POINTS.map(([route, label]) => {
      const { container, unmount } = render(
        <LocationPin label={label} number={3} route={route} />,
      );
      const pin = screen.getByRole("img", { name: label });
      expect(pin).toHaveAttribute("data-kind", "route");
      expect(pin).toHaveTextContent("");
      expect(pin).not.toHaveAttribute("aria-current");
      const [shape] = glyphs(container);
      unmount();
      return shape;
    });
    expect(drawn.every(Boolean)).toBe(true);
    expect(new Set(drawn).size).toBe(3);
  });

  it("route: a ring's centre is on the point and a pin's tip is, whatever style the app adds", () => {
    const transforms = ROUTE_POINTS.map(([route, label]) => {
      const { unmount } = render(
        <LocationPin label={label} route={route} style={{ zIndex: 3 }} />,
      );
      const { transform, zIndex } = screen.getByRole("img").style;
      unmount();
      return [transform, zIndex];
    });
    expect(transforms).toEqual([
      ["translate(-50%, -50%)", "3"],
      ["translate(-50%, -50%)", "3"],
      ["translate(-50%, calc(-100% + 2.37px))", "3"],
    ]);
  });

  it("route: both ends are the theme's colour and a stop is grey; disabled, none keeps it", () => {
    const fill = (route: "start" | "stop" | "end", disabled: boolean) => {
      const { container, unmount } = render(
        <LocationPin disabled={disabled} label="A point" route={route} />,
      );
      const style = container.querySelector("path")?.getAttribute("style");
      unmount();
      return /fill: var\((--[\w-]+)\)/.exec(style ?? "")?.[1];
    };
    expect(ROUTE_POINTS.map(([route]) => fill(route, false))).toEqual([
      "--primitives-colors-theme-500",
      "--primitives-colors-foreground-400",
      "--primitives-colors-theme-500",
    ]);
    expect(ROUTE_POINTS.map(([route]) => fill(route, true))).toEqual(
      Array(3).fill("--semantics-border-subtle"),
    );
  });

  it("route: wins over a state and featured; chosen it is the map's chosen pin, and a place on its own wins over it", () => {
    const { rerender } = render(
      <LocationPin
        featured
        label="Start, Door 6"
        route="start"
        status="success"
      />,
    );
    const pin = () => screen.getByRole("img", { name: "Start, Door 6" });
    expect(pin()).toHaveAttribute("data-kind", "route");
    rerender(<LocationPin label="Start, Door 6" route="start" selected />);
    expect(pin()).toHaveAttribute("data-kind", "result");
    expect(pin()).toHaveAttribute("aria-current", "location");
    // The numbered pin stands on its pointer's tip, as owned CSS puts it.
    expect(pin().style.transform).toBe("");
    rerender(<LocationPin label="Start, Door 6" place route="start" />);
    expect(pin()).toHaveAttribute("data-kind", "place");
  });

  it("route: presses and opens as every pin does, and reports its kind", () => {
    const onDispatch = vi.fn();
    const onOpen = vi.fn();
    const { unmount } = render(
      <AnalyticsProvider onDispatch={onDispatch}>
        <LocationPin
          label="Stop 1, Florist"
          onClick={() => {}}
          onOpen={onOpen}
          route="stop"
        />
      </AnalyticsProvider>,
    );
    const pin = screen.getByRole("button", { name: "Stop 1, Florist" });
    fireEvent(pin, pressAt(1, 1000));
    fireEvent(pin, pressAt(2, 1200));
    expect(onOpen).toHaveBeenCalledTimes(1);
    unmount();
    const events = onDispatch.mock.calls.flatMap(([batch]) => batch);
    expect(
      events.map(({ eventName, properties }) => [eventName, properties.kind]),
    ).toEqual([
      ["location_pin_clicked", "route"],
      ["location_pin_opened", "route"],
    ]);
  });

  it("route: the type refuses one without a label", () => {
    // @ts-expect-error which point it is is said in the marker's name
    const pin = <LocationPin route="start" />;
    expect(pin).toBeTruthy();
  });

  it("status: the type refuses one without a label, and an icon without one", () => {
    const pins = [
      // @ts-expect-error a state is said in the marker's name, so it needs one
      <LocationPin key="unnamed" status="success" />,
      // @ts-expect-error an icon is a state's
      <LocationPin icon={<Flag01 />} key="icon" label="Gate B12" />,
    ];
    expect(pins).toHaveLength(2);
    // An app's own pin around it still takes what it took.
    interface GatePinProps extends LocationPinProps {
      gate: string;
    }
    const GatePin = ({ gate, ...props }: GatePinProps) => (
      <LocationPin {...props} label={gate} />
    );
    render(<GatePin gate="Gate B12" />);
    expect(screen.getByRole("img", { name: "Gate B12" })).toBeInTheDocument();
  });
});

// Where a thing stood before it was moved (GAP-249): a dashed ring there and
// a dashed line to its pin. scripts/check-location-pin.mjs measures both.
describe("LocationPinMove", () => {
  const line = (ring: HTMLElement) => {
    const drawn = ring.querySelector("line");
    return (
      drawn &&
      ["x1", "y1", "x2", "y2"].map((name) => Number(drawn.getAttribute(name)))
    );
  };

  it("draws a ring on the old point, named, and nothing to press", () => {
    render(
      <LocationPinMove
        from={{ x: 40, y: 60 }}
        label="Beacon 7, its old place"
        to={{ x: 140, y: 60 }}
      />,
    );
    const ring = screen.getByRole("img", { name: "Beacon 7, its old place" });
    expect(ring).toHaveStyle({
      left: "27px",
      top: "47px",
      width: "26px",
      height: "26px",
      pointerEvents: "none",
    });
    expect(ring).not.toHaveAttribute("tabindex");
  });

  it("joins the ring's edge to the new point with a line no one hears", () => {
    render(
      <LocationPinMove
        from={{ x: 0, y: 0 }}
        label="Beacon 7, its old place"
        to={{ x: 60, y: -80 }}
      />,
    );
    const ring = screen.getByRole("img");
    // 13 out along the way to a point 100 off, then all the way to it.
    const [x1, y1, x2, y2] = line(ring)!;
    expect(x1).toBeCloseTo(7.8);
    expect(y1).toBeCloseTo(-10.4);
    expect([x2, y2]).toEqual([60, -80]);
    expect(ring.querySelector("svg")).toHaveAttribute("aria-hidden", "true");
  });

  it("draws no line to a point its ring already covers", () => {
    const { rerender } = render(
      <LocationPinMove
        from={{ x: 20, y: 20 }}
        label="Old place"
        to={{ x: 20, y: 20 }}
      />,
    );
    expect(line(screen.getByRole("img"))).toBeNull();
    rerender(
      <LocationPinMove
        from={{ x: 20, y: 20 }}
        label="Old place"
        to={{ x: 28, y: 26 }}
      />,
    );
    expect(line(screen.getByRole("img"))).toBeNull();
    rerender(
      <LocationPinMove
        from={{ x: 20, y: 20 }}
        label="Old place"
        to={{ x: 20, y: 40 }}
      />,
    );
    expect(line(screen.getByRole("img"))).toEqual([0, 13, 0, 20]);
  });

  it("keeps an app's own style, class and attributes", () => {
    const ref = createRef<HTMLDivElement>();
    render(
      <LocationPinMove
        className="old"
        data-beacon="7"
        from={{ x: 13, y: 13 }}
        label="Old place"
        ref={ref}
        style={{ zIndex: 2 }}
        to={{ x: 80, y: 13 }}
      />,
    );
    expect(ref.current).toHaveClass("old");
    expect(ref.current).toHaveAttribute("data-beacon", "7");
    expect(ref.current).toHaveStyle({ zIndex: "2", left: "0px" });
  });
});
