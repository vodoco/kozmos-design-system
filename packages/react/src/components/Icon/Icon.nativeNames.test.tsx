import { readFileSync } from "node:fs";
import { dirname, resolve as resolvePath } from "node:path";
import { fileURLToPath } from "node:url";
import { render } from "@testing-library/react";
import {
  kozmosIconAliases,
  kozmosIconNames,
  kozmosIconNamesBeyondTheLibrary,
  type KozmosIconKey,
} from "@kozmos-ds/icons";
import { describe, expect, it } from "vitest";
import { Icon } from "./Icon";

/**
 * The names `Icon` draws are the names SwiftUI's and Compose's `KozmosIcon`
 * draw (GAP-179, GAP-181): one `iconName` in a product's data draws the same
 * artwork on all three. POIDetailPanel's tags held this until decision 290
 * took the lookup by name out of the panel: there the product gives the
 * component for each name.
 */

// Paths from this file, not `new URL(literal, import.meta.url)`: Vite rewrites
// that form into a served asset URL, which `readFileSync` cannot open.
const here = dirname(fileURLToPath(import.meta.url));
const read = (fromRepo: string) =>
  readFileSync(resolvePath(here, "../../../../..", fromRepo), "utf8");

/** The text between the first `start` and the next `end` after it. */
function between(source: string, start: string, end: string): string {
  const from = source.indexOf(start);
  if (from < 0) throw new Error(`no ${JSON.stringify(start)}`);
  const to = source.indexOf(end, from + start.length);
  if (to < 0) throw new Error(`no ${JSON.stringify(end)} after ${start}`);
  return source.slice(from + start.length, to);
}
const captures = (source: string, pattern: RegExp) =>
  Array.from(source.matchAll(pattern), (match) => match[1]);
const quoted = (source: string) => captures(source, /"([^"]+)"/g);

/**
 * Every name SwiftUI's `KozmosIcon` draws artwork for, which its POI detail
 * tag asks before drawing one (`KozmosIcon.drawsArtwork(for:)`): the
 * generated outlines, solid marks and wayfinding artwork, and each alias of a
 * name it draws (decision 299: no SF Symbol). Read from the source as text,
 * never compiled.
 */
function namesSwiftUIDraws(): Set<string> {
  const generated = read(
    "packages/ios/Sources/Components/Icon/PointrIcons.generated.swift",
  );
  const drawn = new Set([
    ...captures(
      between(generated, "static func data", "default:"),
      /case "([^"]+)": return \[/g,
    ),
    // The solid marks `KozmosPointrGlyph.named` fits to the grid.
    ...captures(
      between(generated, "static func symbol", "default:"),
      /case "([^"]+)": return \(/g,
    ),
    // Pointr's wayfinding artwork, by the kind that draws each name.
    ...captures(
      between(generated, "static func wayfinding", "default:"),
      /case "([^"]+)": return "/g,
    ),
  ]);
  const aliases = between(
    generated,
    "enum KozmosIconAliases",
    "default: return name",
  );
  for (const [, names, target] of aliases.matchAll(
    /case ([^:\n]+): return "([^"]+)"/g,
  )) {
    for (const alias of quoted(names)) if (drawn.has(target)) drawn.add(alias);
  }
  return drawn;
}

/**
 * Every name Compose's `knownIconVector` draws, which its POI detail chip
 * draws and a name it does not know leaves bare: the generated outlines,
 * solid marks and wayfinding artwork, and each alias of a name it draws.
 */
function namesComposeDraws(): Set<string> {
  const generated = read(
    "packages/android/src/main/java/com/kozmos/components/Icon/PointrIcons.generated.kt",
  );
  const drawn = new Set([
    ...captures(
      between(generated, "fun named", "else ->"),
      /^\s*"([^"]+)" ->/gm,
    ),
  ]);
  const aliases = between(
    generated,
    "object KozmosIconAliases",
    "else -> name",
  );
  for (const [, names, target] of aliases.matchAll(
    /^\s*([^\n]+?) -> "([^"]+)"/gm,
  )) {
    for (const alias of quoted(names)) if (drawn.has(target)) drawn.add(alias);
  }
  return drawn;
}

/** Names no platform draws: unknown, inherited, an export name, a direction kind. */
const notIconNames = [
  "not-a-registered-icon",
  "constructor",
  "toString",
  "hasOwnProperty",
  "__proto__",
  "ElevatorUp",
  "Elevator-Up",
  "lift-up",
  "wf-shuttle",
];

/** Whether `Icon` draws anything for the name, whatever its type says. */
function draws(name: string): boolean {
  const { container, unmount } = render(<Icon name={name as KozmosIconKey} />);
  const drawn = container.querySelector("svg") !== null;
  unmount();
  return drawn;
}

describe("Icon's names, against the natives'", () => {
  it("draws exactly the names SwiftUI's and Compose's KozmosIcon draw", () => {
    const swiftUI = namesSwiftUIDraws();
    const compose = namesComposeDraws();
    // At least the names each platform's own tests hold it to; fewer means
    // the sources above were not read.
    const floor =
      kozmosIconNames.length +
      Object.keys(kozmosIconAliases).length +
      kozmosIconNamesBeyondTheLibrary.length;
    expect(floor).toBe(73 + 55 + 29);
    expect(swiftUI.size).toBeGreaterThanOrEqual(floor);
    expect(compose.size).toBeGreaterThanOrEqual(floor);
    const candidates = Array.from(
      new Set([
        ...kozmosIconNames,
        ...Object.keys(kozmosIconAliases),
        ...kozmosIconNamesBeyondTheLibrary,
        ...swiftUI,
        ...compose,
        ...notIconNames,
      ]),
    );
    const web = candidates.filter(draws).sort();
    expect(web, "the web's names against SwiftUI's").toEqual(
      Array.from(swiftUI).sort(),
    );
    expect(web, "the web's names against Compose's").toEqual(
      Array.from(compose).sort(),
    );
  });

  it("draws nothing for a name Kozmos does not know", () => {
    expect(notIconNames.filter(draws)).toEqual([]);
  });
});
