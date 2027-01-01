import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "@playwright/test";
import { editor, FRAMEWORKS, open, pixels } from "./open";

for (const framework of FRAMEWORKS)
  test.describe(framework, () => {
    for (const theme of ["light", "dark"])
      test(`axe finds nothing in ${theme}`, async ({ page }) => {
        await open(page, framework, { theme });
        const { violations } = await new AxeBuilder({ page })
          .include("#root")
          .analyze();
        expect(
          violations.map(({ id, nodes }) => [
            id,
            nodes.map(({ html }) => html.slice(0, 160)),
          ]),
        ).toEqual([]);
      });

    test("a field has its name and its words, and the text drawn over it is hidden", async ({
      page,
    }) => {
      await open(page, framework);
      const plain = editor(page, "plain");
      await expect(plain.field).toHaveAccessibleName("Zone rules");
      await expect(plain.field).toHaveAccessibleDescription(
        "What the zone shows, as JSON.",
      );
      await expect(plain.field).toHaveAttribute("aria-invalid", "false");
      await expect(plain.card.getByText("Saved")).toHaveRole("status");
      await expect(editor(page, "wrong").field).toHaveAccessibleDescription(
        "Line 3: a comma is missing.",
      );
      const empty = editor(page, "empty").field;
      await expect(empty).toHaveAccessibleName(/^Empty/);
      await expect(empty).toHaveAttribute("required", "");
      await expect(
        page.locator(
          ".kozmos-code-editor-lines:not(:is([aria-hidden], [aria-hidden] *)), .kozmos-code-editor-mark:not(:is([aria-hidden], [aria-hidden] *))",
        ),
      ).toHaveCount(0);
    });

    test("nothing corrects, completes or wraps the code", async ({ page }) => {
      await open(page, framework, { only: "plain" });
      const { field } = editor(page, "plain");
      for (const [name, value] of [
        ["spellcheck", "false"],
        ["autocorrect", "off"],
        ["autocapitalize", "none"],
        ["autocomplete", "off"],
        ["wrap", "off"],
      ])
        await expect(field).toHaveAttribute(name, value);
    });

    for (const theme of ["light", "dark"])
      test.describe(theme, () => {
        test.use({ deviceScaleFactor: 4 });
        test("each kind is drawn in its own colour", async ({ page }) => {
          await open(page, framework, { theme, only: "plain" });
          const { room } = editor(page, "plain");
          const { data } = await pixels(page, (await room.boundingBox())!);
          const seen = new Map<string, number>();
          for (let at = 0; at < data.length; at += 4) {
            const colour = `rgb(${data[at]}, ${data[at + 1]}, ${data[at + 2]})`;
            seen.set(colour, (seen.get(colour) ?? 0) + 1);
          }
          const inks = await page.evaluate(() => {
            const one = document.createElement("span");
            document.getElementById("root")!.append(one);
            const inks = [
              "emotional-info-800",
              "emotional-success-900",
              "emotional-alert-900",
              "theme-variant-2-700",
              "foreground-400",
            ].map((name) => {
              one.style.color = `var(--primitives-colors-${name})`;
              return [name, getComputedStyle(one).color] as const;
            });
            one.remove();
            return inks;
          });
          for (const [name, colour] of inks)
            expect(seen.get(colour) ?? 0, name).toBeGreaterThan(20);
        });
      });
  });

test("in forced colours the field shows its own text", async ({
  page,
  browserName,
}) => {
  test.skip(browserName !== "chromium", "only Chromium emulates them");
  await page.emulateMedia({ forcedColors: "active" });
  for (const framework of FRAMEWORKS) {
    await open(page, framework, { only: "wrong" });
    const { card, field, marks } = editor(page, "wrong");
    const ink = await field.evaluate((one) => {
      const { webkitTextFillColor, color } = getComputedStyle(one);
      return [webkitTextFillColor, color];
    });
    expect(ink[0]).toBe(ink[1]);
    expect(ink[0]).not.toContain("rgba(0, 0, 0, 0)");
    await expect(
      card.locator(".kozmos-code-editor-sheet > .kozmos-code-editor-lines"),
    ).toBeHidden();
    await expect(marks.first()).toBeVisible();
  }
});
