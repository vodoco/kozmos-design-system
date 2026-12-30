import { readFileSync } from "node:fs";
import { dirname, resolve as resolvePath } from "node:path";
import { fileURLToPath } from "node:url";
import { render, screen } from "@testing-library/react";
import type {
  POIAction,
  POIDetailsPresentation,
  POIPresentation,
} from "@kozmos-ds/product-contracts";
import * as kozmosIcons from "@kozmos-ds/icons";
import {
  ElevatorUp,
  SecurityControl,
  Shuttle,
  Wifi,
  type KozmosIconComponent,
} from "@kozmos-ds/icons";
import { describe, expect, it, vi } from "vitest";
import { Icon } from "../Icon";
import { POIDetailPanel } from "./POIDetailPanel";

/**
 * A tag draws the icon the product gives for its `iconName`, in `icons`
 * (decision 290), and no name is looked up: the panel drew every name of
 * Kozmos's registry by itself until then, and an app that showed a place
 * bundled all of them. `Icon`'s `name` still draws every one
 * (Icon/Icon.nativeNames.test.tsx), and SwiftUI's and Compose's tags draw
 * them by name.
 */

// Paths from this file, not `new URL(literal, import.meta.url)`: Vite rewrites
// that form into a served asset URL, which `readFileSync` cannot open.
const here = dirname(fileURLToPath(import.meta.url));

/**
 * The Pointr Maps - Express wayfinding artwork, as its one source lists it.
 * `@kozmos-ds/icons` exports each glyph under `name`, and a place's data
 * names it by the kebab case of that name, as SwiftUI and Compose draw it:
 * ElevatorUpAndDown as elevator-up-and-down.
 */
const glyphs = (
  JSON.parse(
    readFileSync(
      resolvePath(
        here,
        "../../../../..",
        "packages/icons/src/owned/navigation-glyphs.json",
      ),
      "utf8",
    ),
  ) as { glyphs: { name: string; paths: string[]; byName?: boolean }[] }
).glyphs
  // Decision 237's walk cycle and wheelchair are drawn only by the route
  // rail: no name draws them.
  .filter((glyph) => glyph.byName !== false)
  .map((glyph) => ({
    ...glyph,
    iconName: glyph.name.replace(/(?<=[a-z0-9])([A-Z])/g, "-$1").toLowerCase(),
    Component: (kozmosIcons as unknown as Record<string, KozmosIconComponent>)[
      glyph.name
    ],
  }));

const labels: Record<POIAction, string> = {
  navigate: "Go",
  favourite: "Favourite",
  bookmark: "Bookmark",
  share: "Share",
  order: "Order",
};

const poi: POIPresentation = {
  id: "gate-b",
  name: "Gate B",
  floorId: "1",
  floorLabel: "First floor",
  media: [],
  availability: "open",
  availabilityLabel: "Open",
  actions: ["navigate"],
};

const labelFor = (iconName: string) => `Tag for ${iconName}`;

/** One panel with a tag per name; each name's tag's icon, or null. */
function renderTags(
  names: readonly string[],
  icons?: Readonly<Partial<Record<string, KozmosIconComponent>>>,
) {
  render(
    <POIDetailPanel
      poi={poi}
      actionLabels={labels}
      onAction={vi.fn()}
      icons={icons}
      details={{
        tags: names.map((iconName) => ({
          id: `tag-${iconName}`,
          label: labelFor(iconName),
          iconName,
        })),
      }}
    />,
  );
  return (iconName: string) => {
    const tag = screen.getByText(labelFor(iconName)).closest("li");
    if (!tag) throw new Error(`no tag for ${iconName}`);
    return tag.querySelector("svg");
  };
}

/** The markup `Icon` draws at a tag's size, as a tag drew it by name. */
function drawn(Component: KozmosIconComponent): string {
  const { container, unmount } = render(
    <Icon icon={Component} size="sm" width={16} height={16} />,
  );
  const markup = container.querySelector("svg")!.outerHTML;
  unmount();
  return markup;
}

describe("POIDetailPanel tag icons", () => {
  it("draws the component given for the name, as Icon draws it at 16, hidden from screen readers", () => {
    const iconOf = renderTags(["wifi", "elevator-up"], {
      wifi: Wifi,
      "elevator-up": ElevatorUp,
    });
    expect(iconOf("wifi")?.outerHTML).toBe(drawn(Wifi));
    expect(iconOf("elevator-up")?.outerHTML).toBe(drawn(ElevatorUp));
    expect(iconOf("wifi")).toHaveAttribute("width", "16");
    expect(iconOf("wifi")).toHaveAttribute("aria-hidden", "true");
  });

  it("draws no icon, only the label, for a name the product gave none for", () => {
    // A registry name, a wayfinding glyph's, an alias, an unknown one, and
    // names an object inherits.
    const names = [
      "calendar",
      "elevator-up",
      "atm",
      "not-a-registered-icon",
      "constructor",
      "toString",
      "hasOwnProperty",
      "__proto__",
    ];
    const iconOf = renderTags(["wifi", ...names], { wifi: Wifi });
    expect(iconOf("wifi")).not.toBeNull();
    for (const name of names) {
      expect(screen.getByText(labelFor(name))).toBeVisible();
      expect(iconOf(name), name).toBeNull();
    }
  });

  it("draws no icon at all without `icons`", () => {
    const iconOf = renderTags(["wifi", "calendar"]);
    expect(iconOf("wifi")).toBeNull();
    expect(iconOf("calendar")).toBeNull();
  });

  it("draws each wayfinding glyph given by its kebab-case name, filled at 16", () => {
    expect(glyphs).toHaveLength(23);
    const iconOf = renderTags(
      glyphs.map((glyph) => glyph.iconName),
      Object.fromEntries(
        glyphs.map((glyph) => [glyph.iconName, glyph.Component]),
      ),
    );
    for (const glyph of glyphs) {
      const svg = iconOf(glyph.iconName);
      expect(svg, glyph.iconName).not.toBeNull();
      expect(
        Array.from(svg!.querySelectorAll("path"), (path) =>
          path.getAttribute("d"),
        ),
        `${glyph.iconName} is not ${glyph.name}'s artwork`,
      ).toEqual(glyph.paths);
      expect(svg).toHaveAttribute("fill", "currentColor");
      expect(svg).toHaveAttribute("width", "16");
      expect(svg).toHaveAttribute("aria-hidden", "true");
    }
  });

  it("draws an icon in a service, a group's item and a tag alike", () => {
    const details: POIDetailsPresentation = {
      groups: [
        {
          id: "access",
          heading: "Access",
          items: [{ id: "lift", label: "Lift", iconName: "elevator-up" }],
        },
      ],
      tags: [{ id: "shuttle", label: "Shuttle stop", iconName: "shuttle" }],
    };
    render(
      <POIDetailPanel
        poi={{
          ...poi,
          services: [
            { id: "security", label: "Security", iconName: "security-control" },
          ],
        }}
        actionLabels={labels}
        onAction={vi.fn()}
        details={details}
        icons={{
          "security-control": SecurityControl,
          "elevator-up": ElevatorUp,
          shuttle: Shuttle,
        }}
      />,
    );
    for (const [label, glyph] of [
      ["Security", "SecurityControl"],
      ["Lift", "ElevatorUp"],
      ["Shuttle stop", "Shuttle"],
    ] as const) {
      const svg = screen.getByText(label).closest("li")?.querySelector("svg");
      expect(svg, label).not.toBeNull();
      expect(
        Array.from(svg!.querySelectorAll("path"), (path) =>
          path.getAttribute("d"),
        ),
        label,
      ).toEqual(glyphs.find((entry) => entry.name === glyph)!.paths);
    }
  });
});
