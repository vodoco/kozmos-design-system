import { expect, test, type Page } from "@playwright/test";
import { MISTAKES, TIGHT, WRONG, ZONE } from "../fixtures/samples";
import { formatJson } from "../src/core";
import {
  editor,
  FRAMEWORKS,
  isLinuxWebKit,
  open,
  putCaret,
  told,
  toEdge,
} from "./open";

const undo = (page: Page) => page.keyboard.press("ControlOrMeta+z");

/** What Copy puts on the clipboard, or a clipboard that turns it down. */
const clipboard = (page: Page, takes: boolean) =>
  page.evaluate((takes) => {
    const copied: string[] = [];
    Object.assign(window, { copied });
    Object.defineProperty(navigator, "clipboard", {
      configurable: true,
      value: {
        writeText: async (text: string) => {
          if (!takes) throw new DOMException("no", "NotAllowedError");
          copied.push(text);
        },
      },
    });
  }, takes);

for (const framework of FRAMEWORKS)
  test.describe(framework, () => {
    test("an error shows once typing rests, and is gone as it is put right", async ({
      page,
    }) => {
      await open(page, framework, { only: "plain", text: '{\n  "a": 1\n}' });
      const { field, wrong, marks, box } = editor(page, "plain");
      await putCaret(field, 10);
      await page.keyboard.type(' "b"');
      expect(await told(page, "plain", "check")).toContainEqual({
        line: 2,
        column: 9,
        kind: "missing-comma",
      });
      await expect(wrong).toBeEmpty();
      await expect(wrong).toHaveText("Line 2: a comma is missing.");
      await expect(field).toHaveAttribute("aria-invalid", "true");
      await expect(box).toHaveAttribute("data-invalid", "");
      await expect(marks.first()).toHaveText("2");

      // The line in red is the one that is wrong.
      const line = (await marks.last().boundingBox())!;
      const top = (await box
        .locator(".kozmos-code-editor-page")
        .boundingBox())!;
      expect(line.y - top.y - 8).toBeCloseTo(20, 0);
      expect(line.height).toBeCloseTo(20, 0);

      await putCaret(field, 10);
      await page.keyboard.type(",");
      // Another is found, and waits for typing to rest in its turn.
      await expect(wrong).toBeEmpty({ timeout: 300 });
      await expect(wrong).toHaveText("Line 2: a colon is missing.");
      await expect(marks).toHaveCount(2);
    });

    test("an error shows at once as the field is left", async ({ page }) => {
      await open(page, framework, { only: "plain,tight", text: "[1]" });
      const { field, wrong } = editor(page, "plain");
      await putCaret(field, 2);
      await page.keyboard.type(" 2");
      await page.keyboard.press("Tab");
      await expect(wrong).toHaveText("Line 1: a comma is missing.", {
        timeout: 300,
      });
    });

    test("each mistake is said in its own words", async ({ page }) => {
      const said: string[] = [];
      for (const [, text] of MISTAKES) {
        await open(page, framework, { only: "plain", text });
        const { wrong } = editor(page, "plain");
        said.push(await wrong.innerText());
      }
      expect(said).toEqual([
        "Line 3: a comma is missing.",
        "Line 1: there is a comma too many.",
        "Line 1: a colon is missing.",
        "Line 1: a value is missing.",
        "Line 2: a quote is not closed.",
        "Line 2: a bracket is not closed.",
        "Line 2: there is something after the end.",
        "Line 1: this is not JSON.",
      ]);
    });

    test("the app's own error takes the place of the editor's", async ({
      page,
    }) => {
      await open(page, framework, { only: "told" });
      const { card, field, wrong, marks } = editor(page, "told");
      await expect(wrong).toBeEmpty();
      await expect(marks).toHaveCount(0);
      await expect(card).toContainText("The server turned this down.");
      await expect(field).toHaveAccessibleDescription(
        "The server turned this down.",
      );
      await expect(field).toHaveAttribute("aria-invalid", "true");
    });

    test("Enter keeps the depth, and undo takes it back in one", async ({
      page,
      browserName,
    }) => {
      await open(page, framework, { only: "plain", text: '{"a":1}' });
      const { field } = editor(page, "plain");
      await putCaret(field, 1);
      await page.keyboard.press("Enter");
      await expect(field).toHaveValue('{\n  "a":1}');
      await page.keyboard.type('"b": 2,');
      await page.keyboard.press("Enter");
      await expect(field).toHaveValue('{\n  "b": 2,\n  "a":1}');
      await undo(page);
      // Under Playwright, Safari's undo takes all its steps at once.
      if (browserName !== "webkit")
        await expect(field).toHaveValue('{\n  "b": 2,"a":1}');
      for (let step = 0; step < 9; step += 1) await undo(page);
      await expect(field).toHaveValue('{"a":1}');
      expect((await told(page, "plain", "change")).at(-1)).toBe('{"a":1}');
    });

    test("Format sets the text out, and undo takes it back in one", async ({
      page,
      browserName,
    }) => {
      await open(page, framework, { only: "tight" });
      const { field, format, card } = editor(page, "tight");
      await putCaret(field, 9);
      await page.keyboard.type("X");
      await format.click();
      const typed = TIGHT.replace("Gate", "XGate");
      const set = JSON.stringify(JSON.parse(typed), null, 2);
      await expect(field).toHaveValue(set);
      expect(await told(page, "tight", "change")).toEqual([typed, set]);
      expect(await told(page, "tight", "format")).toEqual([set]);
      await expect(card.getByText("Formatted")).toHaveRole("status");
      // The mouse leaves the focus where it was, and the caret at its letter.
      await expect(field).toBeFocused();
      const caret = await field.evaluate((one) => {
        const field = one as HTMLTextAreaElement;
        return field.value.slice(0, field.selectionStart);
      });
      expect(caret.endsWith("X")).toBe(true);
      await undo(page);
      // Safari takes the letter typed just before back with it.
      await expect(field).toHaveValue(
        browserName === "webkit" && !isLinuxWebKit(browserName) ? TIGHT : typed,
      );
    });

    test("Format keeps every letter as it was written, and none becomes HTML", async ({
      page,
    }) => {
      const parts = [
        "<b>a</b> &amp; &nbsp; &lt; <!-- -->",
        "<img src=x onerror=window.ran=1></textarea><script>window.ran=1</script>",
        "a  b   c \u00a0\u2003\u200b\u200d\ufeff\u2028\u2029\u0085|",
        "é e\u0301 😀 👩‍🚀 שלום مرحبا",
      ];
      const text = JSON.stringify({ "": parts, "a b": {} });
      await open(page, framework, { only: "plain", text });
      const { field, format } = editor(page, "plain");
      await format.click();
      const set = JSON.stringify({ "": parts, "a b": {} }, null, 2);
      expect(await field.inputValue()).toBe(set);
      expect(await told(page, "plain", "change")).toEqual([set]);
      expect(await page.evaluate(() => "ran" in window)).toBe(false);
    });

    test("Format sets out thousands of lines at once", async ({ page }) => {
      await open(page, framework, { only: "plain", text: "tight" });
      const { field, format } = editor(page, "plain");
      const took = await format.evaluate(async (one) => {
        const from = performance.now();
        (one as HTMLElement).click();
        await new Promise((done) => requestAnimationFrame(done));
        return performance.now() - from;
      });
      expect((await field.inputValue()).split("\n")).toHaveLength(10_503);
      // A fifth of a second here; typed in line by line it was a minute.
      expect(took).toBeLessThan(3000);
    });

    test("Format by the keyboard keeps the focus on its button", async ({
      page,
    }) => {
      await open(page, framework, { only: "tight" });
      const { field, format } = editor(page, "tight");
      await format.focus();
      await page.keyboard.press("Enter");
      await expect(field).toHaveValue(
        JSON.stringify(JSON.parse(TIGHT), null, 2),
      );
      await expect(format).toBeFocused();
      await field.focus();
      await undo(page);
      await expect(field).toHaveValue(TIGHT);
    });

    test("a limit on the length cuts no text short", async ({ page }) => {
      await open(page, framework, { only: "limit" });
      const { field, format } = editor(page, "limit");
      await format.click();
      const set = formatJson(TIGHT);
      expect(set.length).toBeGreaterThan(TIGHT.length);
      await expect(field).toHaveValue(set);
      expect(await told(page, "limit", "format")).toEqual([set]);
      await expect(field).not.toHaveAttribute("maxlength");
    });

    test("it draws in a page that lets no HTML in as text", async ({
      page,
    }) => {
      const faults: string[] = [];
      page.on("pageerror", (error) => faults.push(error.message));
      // The editor's own work, and not the page's: the policy comes as the page does.
      await page.addInitScript(() => {
        const property = Object.getOwnPropertyDescriptor(
          Element.prototype,
          "innerHTML",
        )!;
        Object.defineProperty(Element.prototype, "innerHTML", {
          ...property,
          set() {
            throw new TypeError("This document requires 'TrustedHTML'.");
          },
        });
      });
      await open(page, framework, { only: "plain" });
      await expect(editor(page, "plain").field).toHaveValue(ZONE);
      expect(faults).toEqual([]);
    });

    test("Format leaves a text with an error alone, and says it again", async ({
      page,
    }) => {
      await open(page, framework, { only: "wrong" });
      const { card, field, format } = editor(page, "wrong");
      await format.click();
      await expect(field).toHaveValue(WRONG);
      await expect(card.locator(".kozmos-code-editor-said")).toHaveText(
        "Line 3: a comma is missing.",
      );
      expect(await told(page, "wrong", "format")).toEqual([]);
    });

    test("Copy copies the text, and says so for a while", async ({ page }) => {
      await open(page, framework, { only: "plain" });
      await clipboard(page, true);
      const { card, copy } = editor(page, "plain");
      const before = await copy.boundingBox();
      await copy.click();
      await expect(copy).toHaveAccessibleName("Copied");
      await expect(card.locator(".kozmos-code-editor-said")).toHaveText(
        "Copied",
      );
      expect(await copy.boundingBox()).toEqual(before);
      expect(
        await page.evaluate(
          () => (window as unknown as { copied: string[] }).copied,
        ),
      ).toEqual([ZONE]);
      await expect(copy).toHaveAccessibleName("Copy");
      await expect(card.locator(".kozmos-code-editor-said")).toBeEmpty();
    });

    test("Copy says nothing where the browser turns it down", async ({
      page,
    }) => {
      const faults: string[] = [];
      page.on("pageerror", ({ message }) => faults.push(message));
      await open(page, framework, { only: "plain" });
      await clipboard(page, false);
      const { card, copy } = editor(page, "plain");
      await copy.click();
      await page.waitForTimeout(100);
      await expect(copy).toHaveAccessibleName("Copy");
      await expect(card.locator(".kozmos-code-editor-said")).toBeEmpty();
      expect(faults).toEqual([]);
    });

    test("a form sends the text, and puts it back to how it began", async ({
      page,
    }) => {
      await open(page, framework, { only: "plain", text: "[1]" });
      const { card, field, wrong } = editor(page, "plain");
      await putCaret(field, 2);
      await page.keyboard.type(" 2");
      const form = card.locator("form");
      const sent = () =>
        form.evaluate((one) =>
          new FormData(one as HTMLFormElement).get("rules"),
        );
      expect(await sent()).toBe("[1 2]");
      await form.evaluate((one) => (one as HTMLFormElement).reset());
      await expect(field).toHaveValue("[1]");
      await expect(
        card.locator(".kozmos-code-editor-sheet > .kozmos-code-editor-lines"),
      ).toHaveText("[1]");
      await expect(wrong).toBeEmpty();
      expect((await told(page, "plain", "change")).at(-1)).toBe("[1]");
    });

    test("a letter in a long text takes little time", async ({ page }) => {
      for (const text of ["long", "wide"]) {
        await open(page, framework, { only: "plain", text });
        const { field } = editor(page, "plain");
        const times = await field.evaluate(async (one) => {
          const field = one as HTMLTextAreaElement;
          field.focus();
          const middle = field.value.length >> 1;
          field.setSelectionRange(middle, middle);
          const times: number[] = [];
          for (let letter = 0; letter < 9; letter += 1) {
            const from = performance.now();
            document.execCommand("insertText", false, "x");
            // With the page laid out and drawn: the next frame has begun.
            await new Promise((done) => requestAnimationFrame(done));
            await new Promise((done) => setTimeout(done));
            times.push(performance.now() - from);
          }
          return times.sort((a, b) => a - b);
        });
        // A frame or so here, and three in WebKit's one long line. Colouring
        // all of it again at each letter takes WebKit 330 ms; a CI machine is
        // two or three times slower than this.
        expect(times[4], text).toBeLessThan(250);
      }
    });

    test("the last line and the first are typed in view", async ({ page }) => {
      await open(page, framework, { only: "plain", text: "long" });
      const { field, room } = editor(page, "plain");
      await putCaret(field, 0);
      await toEdge(page, "end");
      await expect
        .poll(() =>
          room.evaluate(
            (one) => one.scrollHeight - one.clientHeight - one.scrollTop,
          ),
        )
        .toBeLessThan(1);
      await page.keyboard.type(" ");
      await toEdge(page, "start");
      await expect.poll(() => room.evaluate((one) => one.scrollTop)).toBe(0);
    });
  });
