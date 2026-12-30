import { test, expect } from "@playwright/experimental-ct-react";
import React from "react";
import {
  FeedbackCardFixture,
  NumberInputFixture,
  RoutingInputGroupFixture,
} from "./FieldFocus.fixture";
import { coloursAt } from "./drawn";

// A route point's field keeps the control radius and draws the standard focus
// ring — 2px of the page, then 2px of theme/600 — as every other field does.
// Until 2026-09-22 it was rounded-panel (24px) with ring-0: the one field in
// the system that showed no focus.
test("a route field has the control radius and the standard focus ring", async ({
  mount,
}) => {
  const component = await mount(<RoutingInputGroupFixture />);
  const field = component.getByPlaceholder("Choose Destination");
  await expect(field).toHaveCSS("border-top-left-radius", "16px");
  await field.focus();
  // The field transitions its shadow over 300ms; toHaveCSS waits for it.
  await expect(field).toHaveCSS(
    "box-shadow",
    /rgb\(16, 81, 232\) 0px 0px 0px 4px/,
  );
});

// The feedback card's comment box had the same two overrides and loses them
// for the same reason.
test("the feedback comment box has the control radius and the standard focus ring", async ({
  mount,
}) => {
  const component = await mount(<FeedbackCardFixture />);
  const box = component.getByPlaceholder(
    "Tell us more about your experience...",
  );
  await expect(box).toHaveCSS("border-top-left-radius", "16px");
  await box.focus();
  await expect(box).toHaveCSS(
    "box-shadow",
    /rgb\(16, 81, 232\) 0px 0px 0px 4px/,
  );
});

// NumberInput is three controls in a row, each on its own fill, and a ring is
// drawn 2 to 4 outside its control, over the ones beside it. The number's ran
// under both steppers and was cut at both its sides, and Decrease's under the
// number (GAP-592). Read from the picture: the computed shadow was whole.
for (const { unit, dir } of [
  { unit: undefined, dir: "ltr" },
  { unit: "m", dir: "ltr" },
  { unit: "m", dir: "rtl" },
] as const)
  test(`NumberInput's ring is whole round the number and each stepper, ${unit ? "with a unit" : "without a unit"}, ${dir} (GAP-592)`, async ({
    mount,
    page,
  }) => {
    await mount(<NumberInputFixture unit={unit} dir={dir} />);
    const room = page.getByTestId("number");
    const from = (await room.boundingBox())!;
    await page.keyboard.press("Tab");
    const drawn: Record<string, string[]> = {};
    for (const [name, control] of [
      ["the number", page.getByLabel("Floors")],
      ["Decrease", page.getByRole("button", { name: "Decrease value" })],
      ["Increase", page.getByRole("button", { name: "Increase value" })],
    ] as const) {
      await control.focus();
      await expect(control).toHaveCSS(
        "box-shadow",
        /rgb\(16, 81, 232\) 0px 0px 0px 4px/,
      );
      const box = (await control.boundingBox())!;
      const [x, y] = [box.x - from.x, box.y - from.y];
      // The middle of the ring, 3 out from each side. The steppers' outer
      // corners are round, so theirs is read halfway along.
      const along = name === "the number" ? [0.1, 0.5, 0.9] : [0.5];
      const points = along.flatMap((at) => [
        ["left", x - 3, y + box.height * at],
        ["right", x + box.width + 2.5, y + box.height * at],
        ["top", x + box.width * at, y - 3],
        ["bottom", x + box.width * at, y + box.height + 2.5],
      ]) as [string, number, number][];
      const colours = await coloursAt(
        room,
        points.map(([, x, y]) => [x, y] as const),
      );
      drawn[name] = [
        ...new Set(
          points
            .filter((_, i) => String(colours[i]) !== "16,81,232")
            .map(([side]) => side),
        ),
      ];
    }
    expect(drawn, "the sides where a ring is not drawn").toEqual({
      "the number": [],
      Decrease: [],
      Increase: [],
    });
    // The unit is still drawn over the focused number.
    if (unit) {
      await page.getByLabel("Floors").focus();
      const at = (await page.locator(".kozmos-number-unit").boundingBox())!;
      const line = Array.from(
        { length: Math.floor(at.width * 2) },
        (_, i) =>
          [at.x - from.x + i / 2, at.y - from.y + at.height / 2 + 2] as const,
      );
      const words = await coloursAt(room, line);
      expect(
        words.filter(([r, g, b]) => r + g + b < 600).length,
        "the unit's ink is drawn",
      ).toBeGreaterThan(0);
    }
  });
