import { expect, test } from "@playwright/test";
import {
  drawn,
  editor,
  FRAMEWORKS,
  isLinuxWebKit,
  open,
  putCaret,
} from "./open";

for (const framework of FRAMEWORKS)
  test.describe(framework, () => {
    test("Tab goes through Format, Copy and the field, and on", async ({
      page,
    }) => {
      await open(page, framework, { only: "plain,wrong" });
      const one = editor(page, "plain");
      const next = editor(page, "wrong");
      await one.format.focus();
      await page.keyboard.press("Tab");
      await expect(one.copy).toBeFocused();
      await page.keyboard.press("Tab");
      await expect(one.field).toBeFocused();
      const text = await one.field.inputValue();
      await page.keyboard.press("Tab");
      await expect(next.format).toBeFocused();
      await page.keyboard.press("Shift+Tab");
      await expect(one.field).toBeFocused();
      await page.keyboard.press("Shift+Tab");
      await expect(one.copy).toBeFocused();
      await expect(one.field).toHaveValue(text);
    });

    test("read only, it has no Format, and the keys reach all of the text", async ({
      page,
      browserName,
    }) => {
      await open(page, framework, { only: "read" });
      const { card, copy, field, room } = editor(page, "read");
      await expect(card.getByRole("button")).toHaveCount(1);
      await copy.focus();
      await page.keyboard.press("Tab");
      await expect(field).toBeFocused();
      const top = () => room.evaluate((one) => one.scrollTop);
      await putCaret(field, 0);
      for (let times = 0; times < 20; times += 1)
        await page.keyboard.press("PageDown");
      await expect
        .poll(() =>
          room.evaluate(
            (one) => one.scrollHeight - one.clientHeight - one.scrollTop,
          ),
        )
        .toBeLessThan(1);
      await page.keyboard.press("PageUp");
      expect(await top()).toBeGreaterThan(0);
      await page.keyboard.press("ControlOrMeta+a");
      if (!isLinuxWebKit(browserName))
        expect(
          await field.evaluate((one) => {
            const field = one as HTMLTextAreaElement;
            return (
              field.selectionEnd - field.selectionStart === field.value.length
            );
          }),
        ).toBe(true);
      const before = await field.inputValue();
      await page.keyboard.type("x");
      await page.keyboard.press("Enter");
      await expect(field).toHaveValue(before);
    });

    test("disabled, it is no stop, and neither are its buttons", async ({
      page,
    }) => {
      await open(page, framework, { only: "disabled,tight" });
      const { field, format, copy } = editor(page, "disabled");
      await expect(field).toBeDisabled();
      await expect(format).toBeDisabled();
      await expect(copy).toBeDisabled();
      await page.keyboard.press("Tab");
      await expect(editor(page, "tight").format).toBeFocused();
    });

    test("the caret stays in view along a long line, clear of the numbers", async ({
      page,
    }) => {
      await open(page, framework, { only: "plain", text: "wide" });
      const { field, room } = editor(page, "plain");
      const left = () => room.evaluate((one) => one.scrollLeft);
      const end = await field.evaluate((one) =>
        (one as HTMLTextAreaElement).value.lastIndexOf("\n"),
      );
      await putCaret(field, end - 1);
      await page.keyboard.press("ArrowRight");
      await expect
        .poll(() =>
          room.evaluate(
            (one) => one.scrollWidth - one.clientWidth - one.scrollLeft,
          ),
        )
        // The end has 4 more than the start, and the line's width is rounded.
        .toBeLessThan(6);
      // Back by a room's width, and the room has come along.
      const far = await left();
      for (let times = 0; times < 80; times += 1)
        await page.keyboard.press("ArrowLeft");
      await drawn(page);
      expect(await left()).toBeLessThan(far);
      expect(await left()).toBeGreaterThan(0);
      await putCaret(field, 3);
      await page.keyboard.press("ArrowLeft");
      await expect.poll(left).toBe(0);
    });

    test("in a kiosk's zoom the caret stays in view too", async ({ page }) => {
      await open(page, framework, {
        only: "plain",
        text: `{"a":"${"letters ".repeat(40)}"}`,
        zoom: "1.8",
      });
      const { field, room } = editor(page, "plain");
      for (const at of [60, 121, 200, 30]) {
        await putCaret(field, at);
        await page.keyboard.press("ArrowRight");
        await drawn(page);
        // Where the letter is drawn, in a room that has the numbers over its start.
        const place = await room.evaluate((one, at) => {
          const line = one.querySelector(".kozmos-code-editor-sheet")!
            .lastElementChild!.firstElementChild!;
          const walker = document.createTreeWalker(line, NodeFilter.SHOW_TEXT);
          let left = at;
          let node = walker.nextNode() as Text;
          while (left > node.length) {
            left -= node.length;
            node = walker.nextNode() as Text;
          }
          const range = document.createRange();
          range.setStart(node, left);
          const numbers = one.querySelector(".kozmos-code-editor-numbers")!;
          return {
            x: range.getBoundingClientRect().left,
            from: numbers.getBoundingClientRect().right,
            to: one.getBoundingClientRect().right,
          };
        }, at + 1);
        expect(place.x, `letter ${at}`).toBeGreaterThanOrEqual(place.from - 1);
        expect(place.x, `letter ${at}`).toBeLessThanOrEqual(place.to);
      }
    });

    test("Page Down goes on by a room, and Shift selects as it goes", async ({
      page,
    }) => {
      await open(page, framework, { only: "plain", text: "long" });
      const { field, room } = editor(page, "plain");
      await putCaret(field, 0);
      const at = () =>
        field.evaluate((one) => {
          const field = one as HTMLTextAreaElement;
          const lines = (to: number) =>
            field.value.slice(0, to).split("\n").length;
          return [lines(field.selectionStart), lines(field.selectionEnd)];
        });
      await page.keyboard.press("PageDown");
      expect(await at()).toEqual([16, 16]);
      await page.keyboard.press("Shift+PageDown");
      expect(await at()).toEqual([16, 31]);
      await page.keyboard.press("Shift+PageUp");
      await page.keyboard.press("Shift+PageUp");
      expect(await at()).toEqual([1, 16]);
      await expect.poll(() => room.evaluate((one) => one.scrollTop)).toBe(0);
      expect(await page.evaluate(() => scrollY)).toBe(0);
    });
  });
