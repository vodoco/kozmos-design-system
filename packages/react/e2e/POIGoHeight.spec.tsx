import { test, expect } from "@playwright/experimental-ct-react";
import React from "react";
import { POIGoHeightFixture } from "./POIGoHeight.fixture";

// Decision 249: Go is 56 tall on every platform, with or without a line
// under its label. With nothing under it, its label sits centred in the 56;
// it never jumps from 44 to 56 when the wait's words appear (decision 248),
// nor back when they go, and it is never Share's 44 (decision 247).
test("Go with no estimate keeps 56 as the wait's words come and go, its label centred", async ({
  mount,
}) => {
  const component = await mount(<POIGoHeightFixture />);
  const go = component.locator(".kozmos-poi-action-primary");
  const share = component.getByRole("button", { name: "Share" });
  const read = () =>
    go.evaluate((button) => {
      const box = button.getBoundingClientRect();
      const label = button.querySelector("span")!.getBoundingClientRect();
      return {
        height: box.height,
        // How far the label's middle is from Go's.
        offCentre: Math.abs(
          label.top + label.height / 2 - (box.top + box.height / 2),
        ),
      };
    });

  const ready = await read();
  expect(ready.height).toBe(56);
  expect(ready.offCentre).toBeLessThanOrEqual(0.5);
  expect((await share.boundingBox())!.height).toBe(44);

  await component.update(<POIGoHeightFixture wait="Finding your location…" />);
  await expect(go).toHaveAccessibleName("Go Finding your location…");
  expect((await read()).height).toBe(56);

  await component.update(<POIGoHeightFixture wait="Finding your route…" />);
  await expect(go).toHaveAccessibleName("Go Finding your route…");
  expect((await read()).height).toBe(56);

  await component.update(<POIGoHeightFixture />);
  await expect(go).toHaveAccessibleName("Go");
  const after = await read();
  expect(after.height).toBe(56);
  expect(after.offCentre).toBeLessThanOrEqual(0.5);

  // With its estimate, Go is the same 56.
  await component.update(<POIGoHeightFixture estimate />);
  await expect(go).toHaveAccessibleName("Go 4 min 300 m");
  expect((await read()).height).toBe(56);
});

// The wait's words take the estimate's line, so long ones follow the
// estimate's rule: Go widens to hold the line and, once it is as wide as
// the strip, wraps it, as it wraps a long estimate.
test("long wait words wrap as a long estimate does, once Go is as wide as the strip", async ({
  mount,
}) => {
  const words =
    "Finding your location inside the building, which can take a moment…";
  const read = async (fixture: React.JSX.Element) => {
    const component = await mount(fixture);
    const measured = await component
      .locator(".kozmos-poi-action-primary")
      .evaluate((button) => {
        const strip = button.parentElement!;
        const style = getComputedStyle(strip);
        const line = button.querySelector("small")!;
        return {
          width: button.getBoundingClientRect().width,
          room:
            strip.clientWidth -
            parseFloat(style.paddingLeft) -
            parseFloat(style.paddingRight),
          lines: Math.round(
            line.getBoundingClientRect().height /
              parseFloat(getComputedStyle(line).lineHeight),
          ),
        };
      });
    await component.unmount();
    return measured;
  };
  const waiting = await read(<POIGoHeightFixture wait={words} />);
  const estimate = await read(<POIGoHeightFixture estimate={words} />);
  expect(waiting.width).toBeLessThanOrEqual(waiting.room + 0.5);
  expect(waiting.lines).toBeGreaterThan(1);
  expect(waiting).toEqual(estimate);
});
