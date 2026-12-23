import assert from "node:assert/strict";
import {
  buildReactFixture,
  launchFixtureBrowser,
  settleLayout,
} from "./lib/built-react-fixture.mjs";
const fixture = await buildReactFixture("map-browse-flow.fixture.tsx");
const browser = await launchFixtureBrowser();
try {
  const page = await browser.newPage({
    viewport: { width: 1280, height: 800 },
    reducedMotion: "reduce",
  });
  await page.setContent('<div id="root"></div>');
  await page.addStyleTag({ content: fixture.css });
  await page.addScriptTag({ content: fixture.code });
  for (const width of [390, 1200])
    for (const dir of ["ltr", "rtl"]) {
      await page.evaluate(({ width, dir }) => window.renderBrowse(width, dir), {
        width,
        dir,
      });
      await settleLayout(page);
      const panel = page.locator('[data-slot="map-shell-panel"]');
      const search = panel.getByRole("searchbox", {
        name: "Search this building",
      });
      await search.waitFor();
      assert.equal(
        await page.getByRole("searchbox").count(),
        1,
        "search is only inside the panel",
      );
      const focused = (locator) =>
        locator.evaluate((node) => node === document.activeElement);
      const wide = width === 1200;
      // The language is the product's to offer: beside the map, not over a
      // phone's sheet, where the phone's own language holds.
      const language = page.getByRole("combobox", { name: /^Language/ });
      assert.equal(
        await language.count(),
        wide ? 1 : 0,
        `the language switcher at ${width} wide`,
      );
      // The location control has the bottom start corner (decision 236), over
      // the languages where the map offers them. Its words open over the map,
      // off no edge, and cover neither the languages nor the credits; the
      // logo and the credits stay where they are (decision 296).
      const place = (testId) =>
        page.getByTestId(testId).evaluate((node) => {
          const own = node.getBoundingClientRect();
          const shell = document
            .querySelector('[data-testid="shell"]')
            .getBoundingClientRect();
          const rtl = getComputedStyle(node).direction === "rtl";
          return {
            start: rtl ? shell.right - own.right : own.left - shell.left,
            end: rtl ? own.left - shell.left : shell.right - own.right,
            top: own.top - shell.top,
            bottom: own.bottom - shell.top,
            size: [own.width, own.height],
            floor: shell.height,
          };
        });
      const corner = async (state) => {
        const where = `${dir} at ${width}, ${state}`;
        const at = await place("location");
        const credits = await place("attribution");
        const sheet = await panel.evaluate(
          (aside) =>
            aside.getBoundingClientRect().top -
            aside.closest('[data-testid="shell"]').getBoundingClientRect().top,
        );
        const near = (actual, expected, what) =>
          assert.ok(
            Math.abs(actual - expected) <= 0.5,
            `${where}: ${what} is ${actual}, not ${expected}`,
          );
        near(at.start, 16, "from the start edge");
        assert.ok(at.end >= 16, `${where}: off the end edge`);
        if (wide) {
          const languages = await place("language");
          near(languages.start, 16, "the languages from the start edge");
          near(languages.top - at.bottom, 16, "between it and the languages");
          near(languages.floor - languages.bottom, 16, "under the languages");
          for (const [name, box] of Object.entries({ at, languages }))
            assert.ok(
              credits.start >= box.start + box.size[0] ||
                credits.top >= box.bottom,
              `${where}: ${name} covers the credits`,
            );
        } else near(sheet - at.bottom, 16, "over the sheet");
        return { at, credits };
      };
      const locate = page
        .getByTestId("location")
        .getByRole("button", { name: /^Focus/ });
      const rest = await corner("at rest");
      assert.equal(await locate.count(), 1, "one location control");
      await locate.click();
      await page.waitForFunction(
        (width) =>
          document
            .querySelector('[data-testid="location"]')
            .getBoundingClientRect().width >
          width + 24,
        rest.at.size[0],
      );
      const said = await corner("saying On");
      assert.deepEqual(said.credits, rest.credits, "the credits never move");
      assert.equal(
        await locate.getAttribute("aria-pressed"),
        "true",
        "it follows the visitor",
      );
      // The space the panel leaves round what it draws last: 16 below it, as
      // at its sides, on the sheet and beside the map alike. The sheet is
      // taller than a short list, so its own is the end of what scrolls.
      const under = () =>
        panel.evaluate((aside) => {
          const scroller = aside.querySelector("[data-kozmos-scroller]");
          const last = [...scroller.querySelectorAll("article, li")].at(-1);
          const end = last.getBoundingClientRect();
          const box = scroller.getBoundingClientRect();
          let below = parseFloat(getComputedStyle(scroller).paddingBottom);
          for (let node = last; node !== scroller; node = node.parentElement)
            below +=
              parseFloat(getComputedStyle(node).paddingBottom) *
                (node === last ? 0 : 1) +
              parseFloat(getComputedStyle(node).marginBottom);
          return {
            below,
            start: end.left - box.left,
            end: box.right - end.right,
          };
        });
      const tile = panel.getByRole("button", {
        name: "Food & drink",
        exact: true,
      });
      const field = await search.boundingBox();
      // A category takes the place of the search and the tiles.
      await search.fill("zzz");
      await tile.click();
      const bar = panel.getByRole("group", { name: "Food & drink, 1 place" });
      await bar.waitFor();
      await settleLayout(page);
      const clear = bar.getByRole("button", { name: "Clear category" });
      assert.equal(await search.count(), 0, "no search beside a category");
      assert.equal(await tile.count(), 0, "no tiles beside a category");
      assert.equal(
        await panel.getByRole("button", { name: "All categories" }).count(),
        0,
        "its clear button is the one way back",
      );
      assert.ok(await focused(clear), "focus goes to the category's clear");
      const drawn = await bar.boundingBox();
      assert.ok(
        Math.abs(drawn.y - field.y) <= 1,
        `the category stands where the search did: ${JSON.stringify({ drawn, field })}`,
      );
      const result = panel.getByRole("button", { name: /Harbour Coffee Co/ });
      assert.equal(
        await panel.getByRole("listitem").count(),
        1,
        "it lists its own places, whatever was typed before",
      );
      const space = await under();
      for (const side of ["below", "start", "end"])
        assert.ok(
          Math.abs(space[side] - 16) <= 1,
          `16 round the last result, not ${JSON.stringify(space)}`,
        );
      // A place opened from it comes back to it.
      const close = panel.getByRole("button", { name: "Close details" });
      await page.keyboard.press("Tab");
      assert.ok(await focused(result), "Tab goes on to the first result");
      await page.keyboard.press("Enter");
      await close.waitFor();
      assert.equal(await bar.count(), 0, "details replace the category");
      assert.ok(await focused(close), "focus enters details");
      await page.keyboard.press("Enter");
      await bar.waitFor();
      assert.ok(await focused(clear), "focus comes back to the category");
      // Clearing it brings the search, empty, and the tiles back.
      await page.keyboard.press("Enter");
      await search.waitFor();
      assert.equal(await bar.count(), 0, "cleared, the category goes");
      assert.equal(await search.inputValue(), "", "and the search is empty");
      assert.ok(await focused(tile), "focus goes back to the chosen tile");
      assert.equal(await panel.getByRole("list").count(), 1, "and no results");
      // Words typed into the search keep their results under it.
      await search.fill("Harbour");
      assert.ok(await tile.isVisible(), "the tiles stay beside a search");
      const typed = await under();
      assert.ok(
        Math.abs(typed.below - 16) <= 1,
        `16 under a search's last result, not ${typed.below}`,
      );
      await result.click();
      await close.waitFor();
      assert.equal(
        await page.getByRole("searchbox").count(),
        0,
        "details replace browse",
      );
      assert.equal(await panel.count(), 1, "one panel owns both modes");
      assert.ok(await focused(close), "focus enters details");
      await close.click();
      assert.equal(
        await search.inputValue(),
        "Harbour",
        "query survives closing details",
      );
      assert.ok(await focused(search), "focus returns to search");
      const p = await panel.boundingBox();
      const shell = await page.getByTestId("shell").boundingBox();
      if (wide) {
        assert.ok(p.y < shell.y + 32, "desktop panel starts at top");
        assert.ok(
          dir === "ltr"
            ? p.x < shell.x + 32
            : p.x + p.width > shell.x + shell.width - 32,
          "desktop panel uses logical start",
        );
      } else {
        assert.ok(p.y > shell.y + 100, "mobile uses bottom sheet");
      }
    }
  console.log(
    "PASS browse-to-details: desktop/mobile LTR/RTL, one panel, a category in the search's place and back, the query kept, keyboard focus each way, 16 round the results, the location control in the bottom start corner, over the languages beside the panel and alone on a phone",
  );
} finally {
  await browser.close();
}
