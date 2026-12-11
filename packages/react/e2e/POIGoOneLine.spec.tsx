import { test, expect } from "@playwright/experimental-ct-react";
import React from "react";
import type { POIAction } from "@kozmos-ds/product-contracts";
import { POIGoOneLineFixture } from "./POIGoOneLine.fixture";

// Decision 242, GAP-353, in a browser: jsdom lays nothing out. Go keeps its
// label and its estimate on one line, as tall as Share; an estimate that
// arrives grows Go on the standard motion, at once under reduced motion;
// and where the strip has no room for the pair, the estimate goes before
// the label wraps, still said in Go's name.

type Host = Awaited<
  ReturnType<Parameters<Parameters<typeof test>[1]>[0]["mount"]>
>;

const german: Record<POIAction, string> = {
  navigate: "Wegbeschreibung starten",
  favourite: "Zu Favoriten hinzufügen",
  bookmark: "Merken",
  share: "Mit Freunden teilen",
  order: "Online vorbestellen",
};

const walk = { durationLabel: "1 min", distanceLabel: "45 m" };

function read(host: Host) {
  return host.evaluate((root) => {
    const strip = root.querySelector(".kozmos-poi-actions") as HTMLElement;
    const [go, share] = Array.from(
      strip.querySelectorAll<HTMLElement>("button"),
    );
    // Before decision 242 the label and its estimate shared one span.
    const label = (go.querySelector(".kozmos-poi-go-label") ??
      go.querySelector("span")) as HTMLElement;
    const estimate = go.querySelector<HTMLElement>(".kozmos-poi-estimate");
    const words =
      go.querySelector<HTMLElement>(".kozmos-poi-estimate-text") ?? estimate;
    const style = getComputedStyle(strip);
    const room =
      strip.getBoundingClientRect().right - parseFloat(style.paddingRight);
    const line = parseFloat(getComputedStyle(label).lineHeight);
    return {
      state: go.querySelector<HTMLElement>(".kozmos-poi-go")?.dataset.estimate,
      go: go.getBoundingClientRect().height,
      share: share.getBoundingClientRect().height,
      width: go.getBoundingClientRect().width,
      goRight: go.getBoundingClientRect().right,
      room,
      labelLines: Math.round(label.getBoundingClientRect().height / line),
      estimateWidth: estimate?.getBoundingClientRect().width ?? null,
      estimateVisible: estimate
        ? getComputedStyle(estimate).visibility === "visible"
        : null,
      wordsWidth: words?.getBoundingClientRect().width ?? null,
      // The words' baseline is the label's: their bottoms differ only by
      // the two line boxes' descents, never by a line.
      apart: words
        ? Math.abs(
            words.getBoundingClientRect().bottom -
              label.getBoundingClientRect().bottom,
          )
        : null,
      name: go.getAttribute("aria-label") ?? go.textContent,
      arrives: estimate?.hasAttribute("data-arrives") ?? null,
    };
  });
}

/** Go's width on every frame for `ms`, from the frame after the call. */
function widths(host: Host, ms: number) {
  return host.evaluate(
    (root, ms) =>
      new Promise<number[]>((resolve) => {
        const go = root.querySelector(".kozmos-poi-actions button")!;
        const seen: number[] = [];
        const start = performance.now();
        const frame = () => {
          seen.push(go.getBoundingClientRect().width);
          if (performance.now() - start < ms) requestAnimationFrame(frame);
          else resolve(seen);
        };
        requestAnimationFrame(frame);
      }),
    ms,
  );
}

test("Go draws its estimate on its label's line, as tall as Share", async ({
  mount,
}) => {
  const host = await mount(<POIGoOneLineFixture width={360} estimate={walk} />);
  const go = await read(host);
  expect(Math.abs(go.go - go.share)).toBeLessThan(0.5);
  expect(go.go).toBe(44);
  expect(go.apart!).toBeLessThan(6);
  expect(go.state).toBe("shown");
  expect(go.estimateVisible).toBe(true);
  expect(go.labelLines).toBe(1);
  expect(go.name).toBe("Go, 1 min, 45 m");
  // Opened with its estimate known: drawn at once, nothing grows.
  expect(go.arrives).toBe(false);
});

test("at 320 wide in German the estimate gives way before Go wraps, and is still said", async ({
  mount,
}) => {
  const host = await mount(
    <POIGoOneLineFixture
      width={320}
      labels={german}
      estimate={{ durationLabel: "12 Min.", distanceLabel: "850 m" }}
    />,
  );
  const go = await read(host);
  expect(go.goRight).toBeLessThanOrEqual(go.room + 0.5);
  expect(Math.abs(go.go - go.share)).toBeLessThan(0.5);
  expect(go.go).toBe(44);
  expect(go.labelLines).toBe(1);
  expect(go.state).toBe("dropped");
  expect(go.estimateVisible).toBe(false);
  expect(go.estimateWidth).toBe(0);
  expect(go.name).toBe("Wegbeschreibung starten, 12 Min., 850 m");

  // Given the room, it comes back on Go's line.
  await host.update(
    <POIGoOneLineFixture
      width={600}
      labels={german}
      estimate={{ durationLabel: "12 Min.", distanceLabel: "850 m" }}
    />,
  );
  await expect.poll(async () => (await read(host)).state).toBe("shown");
  const wide = await read(host);
  expect(wide.labelLines).toBe(1);
  expect(wide.estimateVisible).toBe(true);
  expect(Math.abs(wide.go - wide.share)).toBeLessThan(0.5);
});

test("a label too long even alone wraps only once the estimate has gone, and Share keeps Go's height", async ({
  mount,
}) => {
  const host = await mount(
    <POIGoOneLineFixture
      width={320}
      labels={{
        ...german,
        navigate: "Wegbeschreibung zum Eingang Nord starten",
      }}
      estimate={{ durationLabel: "12 Min.", distanceLabel: "850 m" }}
    />,
  );
  const go = await read(host);
  expect(go.goRight).toBeLessThanOrEqual(go.room + 0.5);
  expect(go.go).toBeGreaterThan(44);
  expect(Math.abs(go.go - go.share)).toBeLessThan(0.5);
  expect(go.state).toBe("dropped");
  expect(go.labelLines).toBe(2);
});

test.describe("an estimate that arrives", () => {
  test("grows Go from its label's width on the standard motion", async ({
    mount,
    page,
  }) => {
    await page.emulateMedia({ reducedMotion: "no-preference" });
    const host = await mount(<POIGoOneLineFixture width={360} />);
    const bare = await read(host);
    expect(bare.state).toBeUndefined();
    await host.update(<POIGoOneLineFixture width={360} estimate={walk} />);
    const seen = await widths(host, 450);
    const end = (await read(host)).width;
    expect(end).toBeGreaterThan(bare.width + 40);
    // Some frame lies between, well clear of either end.
    expect(
      seen.some((w) => w > bare.width + 5 && w < end - 5),
      `${bare.width} → ${seen.join(", ")}`,
    ).toBe(true);
    const settled = await read(host);
    expect(settled.state).toBe("shown");
    expect(settled.arrives).toBe(true);
    expect(Math.abs(settled.go - settled.share)).toBeLessThan(0.5);
  });

  test("draws it at once under reduced motion", async ({ mount, page }) => {
    await page.emulateMedia({ reducedMotion: "reduce" });
    const host = await mount(<POIGoOneLineFixture width={360} />);
    const bare = await read(host);
    await host.update(<POIGoOneLineFixture width={360} estimate={walk} />);
    const seen = await widths(host, 200);
    const end = (await read(host)).width;
    expect(end).toBeGreaterThan(bare.width + 40);
    expect(
      seen.every((w) => Math.abs(w - end) < 0.5),
      seen.join(", "),
    ).toBe(true);
  });
});
