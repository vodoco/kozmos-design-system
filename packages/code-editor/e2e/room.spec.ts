import { expect, test, type Page } from "@playwright/test";
import { editor, FRAMEWORKS, open, textSize } from "./open";

/** What stands out of its editor, and what makes the page scroll sideways. */
const faults = (page: Page) =>
  page.evaluate(() => {
    const found: string[] = [];
    const { scrollWidth, clientWidth } = document.documentElement;
    if (scrollWidth > clientWidth)
      found.push(`the page is ${scrollWidth} in ${clientWidth}`);
    for (const card of document.querySelectorAll<HTMLElement>("section")) {
      const { left, right } = card.getBoundingClientRect();
      const name = card.dataset.testid;
      for (const part of card.querySelectorAll(
        "label, p, button, .kozmos-code-editor-box, .kozmos-code-editor-bar > *, .kozmos-code-editor-room",
      )) {
        const box = part.getBoundingClientRect();
        if (box.width > 1 && (box.left < left - 0.5 || box.right > right + 0.5))
          found.push(`${name}: ${part.className} stands out`);
      }
      // The buttons and the code each have their own place.
      const code = card
        .querySelector(".kozmos-code-editor-room")!
        .getBoundingClientRect();
      for (const button of card.querySelectorAll("button"))
        if (button.getBoundingClientRect().bottom > code.top + 0.5)
          found.push(`${name}: ${button.textContent} over the code`);
    }
    return found;
  });

for (const framework of FRAMEWORKS)
  test.describe(framework, () => {
    for (const dir of ["ltr", "rtl"])
      for (const size of ["100%", "200%"])
        test(`320 wide at ${size}, ${dir}, all of it stays in its place`, async ({
          page,
        }) => {
          await page.setViewportSize({ width: 320, height: 800 });
          await textSize(page, size);
          await open(page, framework, { dir, width: "320" });
          expect(await faults(page)).toEqual([]);
        });

    test("a long line doesn't widen what the editor stands in", async ({
      page,
    }) => {
      await open(page, framework, {
        width: "320",
        only: "plain",
        text: "wide",
      });
      // An item of a grid is as wide as what it can't shrink.
      const { card } = editor(page, "plain");
      await card.evaluate((one) => (one.style.display = "grid"));
      expect(await faults(page)).toEqual([]);
    });

    test("in a right-to-left page the code still runs left to right", async ({
      page,
    }) => {
      await open(page, framework, { dir: "rtl", only: "plain" });
      const { card, box, room, field, copy, format } = editor(page, "plain");
      await expect(field).toHaveCSS("direction", "ltr");
      const x = async (one: typeof box) => (await one.boundingBox())!.x;
      const numbers = card.locator(".kozmos-code-editor-numbers");
      expect(await x(numbers)).toBeCloseTo(await x(room), 0);
      // The words and the buttons follow the page.
      await expect(box).toHaveCSS("direction", "rtl");
      expect(await x(copy)).toBeLessThan(await x(format));
      expect(await x(format)).toBeLessThan(await x(card.getByText("Saved")));
    });

    test("it has room for its rows, grows with its text, and then scrolls", async ({
      page,
    }) => {
      await open(page, framework, { only: "plain,read,empty", text: "1" });
      const tall = (id: string) =>
        editor(page, id).room.evaluate((one) => one.clientHeight);
      // Four lines at least, two where the app says so; 8 over and under.
      expect(await tall("plain")).toBe(4 * 20 + 16);
      expect(await tall("empty")).toBe(2 * 20 + 16);
      expect(await tall("read")).toBe(6 * 20 + 16);
      const { field } = editor(page, "plain");
      await field.fill("[\n1,\n2,\n3,\n4,\n5\n]");
      await expect.poll(() => tall("plain")).toBe(7 * 20 + 16);
      await field.fill("\n".repeat(40));
      await expect.poll(() => tall("plain")).toBe(16 * 20 + 16);
    });

    test("a click anywhere in the room is a click in the field", async ({
      page,
    }) => {
      await open(page, framework, { only: "plain", text: "1" });
      const { field, room } = editor(page, "plain");
      const box = (await room.boundingBox())!;
      await page.mouse.click(box.x + box.width - 12, box.y + box.height - 6);
      await expect(field).toBeFocused();
    });

    test("the numbers are never part of what is selected", async ({ page }) => {
      await open(page, framework, { only: "read" });
      const { card } = editor(page, "read");
      await expect(card.locator(".kozmos-code-editor-numbers")).toHaveCSS(
        /webkit/.test(test.info().project.name)
          ? "-webkit-user-select"
          : "user-select",
        "none",
      );
      expect(
        await page.evaluate(() => {
          getSelection()!.selectAllChildren(document.body);
          return getSelection()!.toString();
        }),
      ).not.toMatch(/^1\n2\n3/m);
    });

    for (const [density, least] of [
      ["compact", 24],
      ["touch", 44],
    ] as const)
      test(`its buttons are ${least} tall at least in ${density}`, async ({
        page,
      }) => {
        await open(page, framework, { density, only: "plain" });
        const { copy, format } = editor(page, "plain");
        for (const button of [copy, format])
          expect((await button.boundingBox())!.height).toBeGreaterThanOrEqual(
            least,
          );
        expect(await faults(page)).toEqual([]);
      });
  });
