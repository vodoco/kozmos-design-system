import { test, expect } from "@playwright/experimental-ct-react";
import React from "react";
import { RoutingInputGroupFixture } from "./RoutingInputGroup.fixture";

// A phone: the iPhone 15's screen, and touch.
test.use({
  viewport: { width: 393, height: 659 },
  hasTouch: true,
  isMobile: true,
});

// A field is drawn 40, and its label holds the 44 a finger needs: 2 above it
// and 2 below, in the 12 between two fields, as WayfindingInputRow's does
// (GAP-585; React's and Vue's draw it from one recipe).
test("each field is 40 tall and takes a press in 44 (GAP-585)", async ({
  mount,
  page,
}) => {
  await mount(<RoutingInputGroupFixture />);
  await expect(page.getByRole("textbox")).toHaveCount(3);
  const read = await page.evaluate(() => {
    const fields = [...document.querySelectorAll("input")];
    return fields.map((field) => {
      const box = field.getBoundingClientRect();
      const takes = (y: number) => {
        const at = document.elementFromPoint(box.x + box.width / 4, y);
        return at === field || at?.closest("label")?.control === field;
      };
      return {
        name: field.getAttribute("aria-label"),
        height: box.height,
        above: takes(box.top - 1.5),
        below: takes(box.bottom + 1.5),
        past: takes(box.top - 3) || takes(box.bottom + 3),
      };
    });
  });
  expect(read).toEqual(
    ["Origin", "Stop 1", "Destination"].map((name) => ({
      name,
      height: 40,
      above: true,
      below: true,
      past: false,
    })),
  );
});

test("a tap just over a field's edge puts the caret in it (GAP-585)", async ({
  mount,
  page,
}) => {
  await mount(<RoutingInputGroupFixture />);
  for (const name of ["Origin", "Stop 1", "Destination"]) {
    const field = page.getByRole("textbox", { name, exact: true });
    const box = (await field.boundingBox())!;
    for (const y of [box.y - 1.5, box.y + box.height + 1.5]) {
      await field.evaluate(() =>
        (document.activeElement as HTMLElement | null)?.blur(),
      );
      await page.touchscreen.tap(box.x + box.width / 4, y);
      await expect(field, `${name} at ${y}`).toBeFocused();
    }
  }
});

// Its label is the field's row but for the remove button, so a stop's field
// ends where it did: 8 before the button.
test("the label leaves the fields and the buttons where they were (GAP-585)", async ({
  mount,
  page,
}) => {
  await mount(<RoutingInputGroupFixture />);
  const box = async (name: string, role: "textbox" | "button") =>
    (await page.getByRole(role, { name, exact: true }).boundingBox())!;
  const [origin, stop, destination, remove] = [
    await box("Origin", "textbox"),
    await box("Stop 1", "textbox"),
    await box("Destination", "textbox"),
    await box("Remove Add stop", "button"),
  ];
  expect(stop.x).toBe(origin.x);
  expect(remove.x - (stop.x + stop.width)).toBeCloseTo(8, 1);
  expect(remove.x + remove.width).toBeCloseTo(origin.x + origin.width, 1);
  // The stop's row is its button's 44, so its field stands 2 inside it.
  expect(stop.y - (origin.y + origin.height)).toBeCloseTo(14, 1);
  expect(destination.y - (stop.y + stop.height)).toBeCloseTo(14, 1);
});

// The wash is the root's --kozmos-field-wash, as FeedbackCard's comment's is
// (GAP-311): a theme that sets it moves the fields, in every engine, and a
// browser without @scope draws the same.
for (const theme of ["light", "dark"] as const)
  test(`the fields are on the field wash, ${theme} (GAP-311)`, async ({
    mount,
    page,
  }) => {
    await mount(<RoutingInputGroupFixture theme={theme} />);
    const field = page.getByRole("textbox", { name: "Origin" });
    await page.addStyleTag({
      content: "input { transition: none !important }",
    });
    const wash = (rest: string, focus: string) => async () => {
      await field.evaluate((el) => el.blur());
      await expect(field).toHaveCSS("background-color", rest);
      await field.focus();
      await expect(field).toHaveCSS("background-color", focus);
    };
    const drawn =
      theme === "dark"
        ? wash("rgba(255, 255, 255, 0.1)", "rgba(255, 255, 255, 0.2)")
        : wash("rgba(0, 0, 0, 0.05)", "rgba(0, 0, 0, 0.1)");
    await drawn();
    await page.evaluate(() => {
      const strip = (owner: CSSStyleSheet | CSSGroupingRule) => {
        for (let i = owner.cssRules.length - 1; i >= 0; i--) {
          const rule = owner.cssRules[i];
          if (rule.constructor.name === "CSSScopeRule") owner.deleteRule(i);
          else if ("cssRules" in rule) strip(rule as CSSGroupingRule);
        }
      };
      for (const sheet of document.styleSheets) strip(sheet);
    });
    await drawn();
  });

test("a theme that sets the field wash moves the fields (GAP-311)", async ({
  mount,
  page,
}) => {
  await mount(<RoutingInputGroupFixture />);
  await page.addStyleTag({
    content:
      "input { transition: none !important } [data-kozmos-root] { --kozmos-field-wash: rgb(1, 2, 3) !important; --kozmos-field-wash-focus: rgb(4, 5, 6) !important }",
  });
  const field = page.getByRole("textbox", { name: "Origin" });
  await expect(field).toHaveCSS("background-color", "rgb(1, 2, 3)");
  await field.focus();
  await expect(field).toHaveCSS("background-color", "rgb(4, 5, 6)");
});
