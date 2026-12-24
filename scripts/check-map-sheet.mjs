/**
 * The map shell's bottom sheet, driven in a real browser against the
 * Storybook build, as the prototype was driven (scripts/measure-prototype-sheet.cjs):
 * the three detents' heights, a drag anywhere on the sheet snapping to the
 * nearest detent, the handle's tap and keys, the content's scroll locked
 * below the largest detent, and the collapsed detent resting on a peek anchor;
 * and what scrolls inside its content (decision 293): a drag down scrolls it
 * back, then the list, before it pulls the sheet, and an open result group
 * keeps Hide in view, and its members' place, at every detent.
 *
 *   STORYBOOK_URL=http://127.0.0.1:6012 node scripts/check-map-sheet.mjs
 *   ADAPTIVE_BROWSER=firefox|webkit for the other engines.
 */
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { launchFixtureBrowser } from "./lib/built-react-fixture.mjs";
import { holdMapCredits } from "./lib/map-credits.mjs";
import { readingSettled } from "./lib/motion-waits.mjs";

const base = process.env.STORYBOOK_URL ?? "http://127.0.0.1:6006";
const engine = process.env.ADAPTIVE_BROWSER ?? "chromium";
const output = path.resolve("test-results/map-sheet", engine);
fs.mkdirSync(output, { recursive: true });

const results = [];
const browser = await launchFixtureBrowser();
const near = (actual, expected, tolerance, message) =>
  assert.ok(Math.abs(actual - expected) <= tolerance, `${message}: ${actual} is not within ${tolerance} of ${expected}`);

/**
 * Collects what a page throws. Not a font stylesheet that Google refused,
 * which WebKit throws as a page error of its own ("… due to access control
 * checks"): that is the network's, and it failed main's run of 24 Dec.
 */
const holdErrors = (page, errors) =>
  page.on("pageerror", ({ message }) => {
    if (!/^\S*\/fonts\.googleapis\.com\/\S* due to access control checks\.$/.test(message)) errors.push(message);
  });

try {
  const open = async (id) => {
    const context = await browser.newContext({ viewport: { width: 402, height: 874 } });
    const page = await context.newPage();
    const errors = [];
    holdErrors(page, errors);
    await page.goto(`${base}/iframe.html?id=${id}&viewMode=story&globals=theme:light`);
    await page.locator("aside").first().waitFor();
    // The sheet takes its first detent at once: an eased first placement
    // flew in from the shell's top.
    const moving = await page
      .locator("aside")
      .first()
      .evaluate((node) =>
        node
          .getAnimations()
          .filter((animation) => ["top", "height"].includes(animation.transitionProperty)).length,
      );
    if (moving > 0) errors.push("the sheet's first placement eased");
    await page.waitForTimeout(600);
    return { context, page, errors };
  };
  const finish = async ({ context, page, errors }, name, checks) => {
    const record = { name, status: "pending" };
    try {
      await checks(page);
      assert.deepEqual(errors, [], `${name}: page errors`);
      record.status = "ok";
    } catch (error) {
      record.status = `FAIL ${error.message}`;
    } finally {
      await page.screenshot({ path: path.join(output, `${name}.png`) });
      await context.close();
    }
    results.push(record);
    console.log(`${record.status === "ok" ? "ok  " : "FAIL"} ${name}${record.status === "ok" ? "" : ` — ${record.status}`}`);
  };
  const sheetBox = (page) =>
    page.locator("aside").first().evaluate((node) => {
      const r = node.getBoundingClientRect();
      const shell = node.parentElement.getBoundingClientRect();
      return { top: r.top, height: r.height, shellHeight: shell.height, shellTop: shell.top, x: r.left + r.width / 2 };
    });
  // Run `act`, then wait for the sheet to come to rest, not for a fixed 400ms.
  //
  // CI run 36030288431 read 462.875 where it wanted 362.88 on webkit — a
  // difference of 100, which is exactly the drag that had just been made. The
  // sheet had not snapped back to its detent yet: the spring outlived a fixed
  // waitForTimeout(400) on a cold runner that had just downloaded the browser.
  //
  // "At rest" here means BOTH of the sheet's moving parts have stopped: its
  // height, which a drag or a key changes, and its scroller's scrollTop, which
  // a wheel changes while the height stands still. Watching only the height
  // was not enough — run 36046003995 then failed on "the list is not back at
  // its top", because settle returned the instant a wheel began and the scroll
  // was still running when scrollTop was read.
  //
  // The sheet moves only as the page renders, and Linux WebKit 26.0 can render
  // nothing for over a second while its timers run (#394). So the wait is
  // readingSettled's (issue #399): it watches from before `act`; it holds for
  // three still frames and 150 ms counted from the last change, never from
  // the call; it keeps its limit on a timer, and names a page that drew no
  // frames rather than blaming the sheet; and it fails with the height and
  // the scrollTop at every change. `moves: true` where `act` must move the
  // sheet or its list, a drag that springs back included; `moves: false`
  // where both must stay put, held for 13 frames so a late start is seen.
  // And the sheet's own transitions must have ended: eased over a minute, the
  // spring back moved less than 0.05px a frame, and read as still.
  //
  // It reads between frames too. WebKit reports a running transition's value
  // as of the read, so two reads a frame apart can differ while the sheet
  // moves: a change restarts the hold, and only still frames end it.
  const settle = async (page, act, { moves }) => {
    const rest = await readingSettled(
      page.locator("aside").first(),
      (node) => {
        const scroller = node.querySelector(":scope > div:last-of-type");
        return [
          node.getBoundingClientRect().height,
          scroller ? scroller.scrollTop : 0,
          // What scrolls inside the list: a group, or the check's own.
          ...[...node.querySelectorAll(".kozmos-poi-result-group > ul, [data-check-scroller]")].map((inner) => inner.scrollTop + inner.scrollLeft),
        ];
      },
      { act, moves, animations: true },
    );
    assert.ok(
      rest.settled,
      `the sheet ${rest.why}: [height, scrollTop] ${rest.timeline}`,
    );
  };
  // A finger, by Chromium's own touch input: the browser decides whether to
  // pan, by touch-action, as on a phone. `dx` for one that goes sideways.
  const touchDrag = async (cdp, page, x, y, dy, { dx = 0, moves = true } = {}) => {
    const touch = (type, touchPoints) => cdp.send("Input.dispatchTouchEvent", { type, touchPoints });
    const far = Math.max(Math.abs(dx), Math.abs(dy));
    const at = (distance) => [{ x: x + dx * (distance / far), y: y + dy * (distance / far) }];
    await settle(
      page,
      async () => {
        await touch("touchStart", [{ x, y }]);
        for (const step of [3, 8]) await touch("touchMove", at(step));
        for (let step = 1; step <= 10; step += 1) {
          await touch("touchMove", at(8 + (far - 8) * (step / 10)));
          await page.waitForTimeout(16);
        }
        await page.waitForTimeout(150);
        await touch("touchEnd", []);
      },
      { moves },
    );
  };

  // A drag that starts with two small moves, so the sheet decides and takes
  // the pointer before it leaves the sheet — a finger's first move is small.
  const drag = (page, x, y, dy, moves) =>
    settle(
      page,
      async () => {
        await page.mouse.move(x, y);
        await page.mouse.down();
        const sign = Math.sign(dy);
        await page.mouse.move(x, y + sign * 3);
        await page.mouse.move(x, y + sign * 8);
        for (let step = 1; step <= 10; step += 1) {
          await page.mouse.move(x, y + sign * 8 + (dy - sign * 8) * (step / 10));
          await page.waitForTimeout(16);
        }
        await page.waitForTimeout(150); // the flick is spent: distance alone decides
        await page.mouse.up();
      },
      { moves },
    );
  // A wheel over the sheet, where the pointer already is.
  const wheel = (page, dy, moves) =>
    settle(page, () => page.mouse.wheel(0, dy), { moves });

  await finish(await open("product-sdk-adaptivemapshell--sheet"), "detents-and-drag", async (page) => {
    let box = await sheetBox(page);
    const H = box.shellHeight;
    near(box.height, H * 0.54, 1.5, "the sheet does not rest at medium");
    const x = box.x;
    const onSheet = () => box.shellTop + H - box.height + 40; // 40 under the sheet's top: the header row
    // +100 stays at medium; +200 reaches large.
    await drag(page, x, onSheet(), -100, true); box = await sheetBox(page);
    near(box.height, H * 0.54, 1.5, "a short drag left medium");
    await drag(page, x, onSheet(), -200, true); box = await sheetBox(page);
    near(box.height, H * 0.94, 1.5, "+200 from medium is not large");
    // At large the content is free: an upward drag on a row is the list's
    // (a mouse drag selects rather than scrolls, so the sheet simply stays),
    // and the wheel scrolls it.
    const rows = page.getByTestId("sheet-row");
    const firstRow = await rows.first().boundingBox();
    await drag(page, x, firstRow.y + firstRow.height + 20, -150, false); box = await sheetBox(page);
    near(box.height, H * 0.94, 1.5, "an upward drag at large moved the sheet instead of leaving it to the list");
    const scroller = page.locator("aside > div").last();
    await page.mouse.move(x, onSheet() + 200); await wheel(page, 300, true);
    const scrolledTop = await scroller.evaluate((node) => node.scrollTop);
    assert.ok(scrolledTop > 100, `the list did not scroll at large: ${scrolledTop}`);
    // A downward drag on a scrolled list is the list's: the sheet stays.
    await drag(page, x, onSheet() + 200, 120, false); box = await sheetBox(page);
    near(box.height, H * 0.94, 1.5, "a downward drag on a scrolled list moved the sheet");
    // Back at its top, the same drag moves the sheet.
    await page.mouse.move(x, onSheet() + 200); await wheel(page, -3000, true);
    assert.equal(await scroller.evaluate((node) => node.scrollTop), 0, "the list is not back at its top");
    await drag(page, x, onSheet() + 200, 200, true); box = await sheetBox(page);
    near(box.height, H * 0.54, 1.5, "−200 from large is not medium");
    // Below large the list is locked: a wheel moves nothing, and an upward drag on a row grows the sheet.
    await page.mouse.move(x, onSheet() + 200); await wheel(page, 300, false);
    assert.equal(await scroller.evaluate((node) => node.scrollTop), 0, "the list scrolled at medium");
    await drag(page, x, onSheet() + 200, -160, true); box = await sheetBox(page);
    near(box.height, H * 0.94, 1.5, "a drag on a row did not grow the sheet");
    await drag(page, x, onSheet(), 200, true); box = await sheetBox(page);
    near(box.height, H * 0.54, 1.5, "−200 from large is not medium (second time)");
    await drag(page, x, onSheet(), 200, true); box = await sheetBox(page);
    near(box.height, Math.max(H * 0.2, 112), 1.5, "−200 from medium does not reach collapsed");
    // The handle: a tap cycles, the keys step.
    const handle = page.getByRole("slider", { name: "Panel height" });
    await settle(
      page,
      async () => {
        await handle.click();
        // A new detent eases, where the first placement and a host resize do not.
        assert.ok(
          await page
            .locator("aside")
            .first()
            .evaluate((node) => node.getAnimations().some((animation) => animation.transitionProperty === "top")),
          "a new detent did not ease",
        );
      },
      { moves: true },
    );
    box = await sheetBox(page);
    near(box.height, H * 0.54, 1.5, "a handle tap from collapsed is not medium");
    await handle.focus(); await settle(page, () => page.keyboard.press("ArrowUp"), { moves: true }); box = await sheetBox(page);
    near(box.height, H * 0.94, 1.5, "ArrowUp from medium is not large");
    assert.equal(await handle.getAttribute("aria-valuetext"), "Expanded");
    await settle(page, () => page.keyboard.press("Home"), { moves: true }); box = await sheetBox(page);
    near(box.height, Math.max(H * 0.2, 112), 1.5, "Home is not collapsed");
  });

  // Decision 296: over the stories that draw them, at every width and detent,
  // the logo and credits keep one place, under whatever covers them, on a
  // coarse pointer too.
  for (const story of [
    "registered-attribution",
    "attribution-with-sheet",
    "attribution-beside-panel",
    "status-and-top-corners",
    "route-notice-on-a-phone",
    "status-and-top-corners-beside-panel",
  ])
    for (const pointer of ["fine", "coarse"]) {
      const touch = pointer === "coarse";
      const context = await browser.newContext({
        viewport: { width: 1300, height: 900 },
        hasTouch: touch,
        ...(engine !== "firefox" && { isMobile: touch }),
      });
      const page = await context.newPage();
      const errors = [];
      holdErrors(page, errors);
      await page.goto(`${base}/iframe.html?id=product-sdk-adaptivemapshell--${story}&viewMode=story&globals=theme:light`);
      await page.locator("[data-kozmos-attribution]").first().waitFor({ state: "attached" });
      await finish({ context, page, errors }, `credits-${story}-${pointer}`, async (page) => {
        const { read, drawn } = await holdMapCredits(page);
        assert.ok(read >= 8 && drawn >= read * 0.75, `${drawn} of ${read} layouts drew the logo and credits`);
      });
    }

  // Decision 298: no story draws a search, a chosen category or an exit over
  // the map in a phone's layout, a wide story opened on a phone included.
  {
    const { entries } = await (await fetch(`${base}/index.json`)).json();
    const stories = Object.values(entries).filter(
      ({ id, type }) => type === "story" && /^(product-sdk-|examples-)/.test(id) && /map|shell|navigation|journey|language|poi-detail|client-app|route|attribution|assistant/.test(id),
    );
    const context = await browser.newContext({ viewport: { width: 390, height: 844 } });
    const page = await context.newPage();
    const errors = [];
    holdErrors(page, errors);
    await finish({ context, page, errors }, "phone-map-holds-no-search-or-exit", async (page) => {
      const phones = [];
      for (const { id } of stories) {
        await page.goto(`${base}/iframe.html?id=${id}&viewMode=story&globals=theme:light`);
        await page.waitForFunction(() => document.body.classList.contains("sb-show-main") && !document.body.classList.contains("sb-show-preparing-story"));
        await page.evaluate(() => new Promise((done) => requestAnimationFrame(() => requestAnimationFrame(done))));
        const { shells, over } = await page.evaluate(() => {
          const shells = [...document.querySelectorAll('[data-panel-presentation="bottom"]')];
          const seen = (node) => node.checkVisibility({ visibilityProperty: true });
          return {
            shells: shells.length,
            over: shells.flatMap((shell) =>
              [...shell.querySelectorAll('[role="search"], .kozmos-category-field, .kozmos-routing-input, button')]
                .filter((node) => seen(node) && !node.closest("aside") && (node.tagName !== "BUTTON" || /^Exit/.test(node.getAttribute("aria-label") ?? node.textContent.trim())))
                .map((node) => node.getAttribute("aria-label") ?? node.className),
            ),
          };
        });
        if (shells) phones.push(id);
        assert.deepEqual(over, [], `${id} draws these over a phone's map`);
      }
      for (const id of ["status-and-top-corners", "exit-building", "route-notice-on-a-phone"])
        assert.ok(phones.includes(`product-sdk-adaptivemapshell--${id}`), `${id} drew a phone's layout: ${phones.length} did`);
    });
  }

  if (engine === "chromium") {
    // A finger, through Chromium's touch events: below large the sheet takes
    // the touch (touch-action none); at large the list scrolls natively
    // (pan-up, then pan-y) and hands a downward touch back only at its top.
    await finish(await open("product-sdk-adaptivemapshell--sheet"), "touch-handoff", async (page) => {
      const cdp = await page.context().newCDPSession(page);
      // Each touch here moves the sheet or scrolls its list.
      const finger = (x, y, dy) => touchDrag(cdp, page, x, y, dy);
      let box = await sheetBox(page);
      const H = box.shellHeight;
      const x = box.x;
      const rowY = () => box.shellTop + H - box.height + 120; // on the second row
      await finger(x, rowY(), -200); box = await sheetBox(page);
      near(box.height, H * 0.94, 1.5, "a touch on a row at medium did not grow the sheet to large");
      const scroller = page.locator("aside > div").last();
      await finger(x, rowY(), -200); box = await sheetBox(page);
      near(box.height, H * 0.94, 1.5, "a touch at large moved the sheet");
      const scrolledTop = await scroller.evaluate((node) => node.scrollTop);
      assert.ok(scrolledTop > 60, `a touch at large did not scroll the list: ${scrolledTop}`);
      await finger(x, rowY(), 400); box = await sheetBox(page);
      near(box.height, H * 0.94, 1.5, "a downward touch on a scrolled list moved the sheet");
      assert.equal(await scroller.evaluate((node) => node.scrollTop), 0, "the list did not scroll back to its top");
      await finger(x, rowY(), 200); box = await sheetBox(page);
      near(box.height, H * 0.54, 1.5, "a downward touch at the list's top did not lower the sheet to medium");
    });
  }

  await finish(await open("product-sdk-adaptivemapshell--sheet-peek-anchor"), "peek-anchor", async (page) => {
    const box = await sheetBox(page);
    const H = box.shellHeight;
    const go = await page.getByTestId("card-go").boundingBox();
    const goBottomFromSheetTop = go.y + go.height - box.top;
    const expected = Math.min(Math.max(goBottomFromSheetTop + 16, H * 0.24), H * 0.72);
    near(box.height, expected, 1.5, "collapsed does not rest on the Go row");
    assert.ok(box.height > Math.max(H * 0.2, 112) + 20, `the peek is no taller than a fifth: ${box.height}`);
    const body = await page.getByTestId("card-body").boundingBox();
    assert.ok(body.y > box.top + box.height - 40, "the card's body shows under the peek");
  });
  const MEMBERS = ".kozmos-poi-result-group > ul";
  const LIST = "aside [data-kozmos-scroller]";
  // By a finger the list scrolls at the tallest detent alone, in every
  // browser: one that does not know a value keeps the one before it, and
  // Safari and Firefox do not know pan-down, so there the list stayed held.
  await finish(await open("product-sdk-adaptivemapshell--sheet"), "list-pans", async (page) => {
    const pans = () => page.locator(LIST).first().evaluate((node) => getComputedStyle(node).touchAction);
    const key = (name) => settle(page, () => page.keyboard.press(name), { moves: true });
    assert.equal(await pans(), "none", "at medium");
    await page.getByRole("slider", { name: "Panel height" }).focus();
    await key("End");
    assert.equal(await pans(), "pan-y", "at the tallest");
    await key("ArrowDown");
    assert.equal(await pans(), "none", "at medium again");
  });

  /** The open group, its Hide and what its list shows, in the window's pixels. */
  const groupAt = (page) =>
    page.locator("aside").first().evaluate((sheet) => {
      const box = (node) => { const { top, bottom, height } = node.getBoundingClientRect(); return { top, bottom, height }; };
      const content = sheet.querySelector("[data-kozmos-scroller]");
      const members = sheet.querySelector(".kozmos-poi-result-group > ul");
      return {
        sheet: box(sheet),
        list: content.scrollTop,
        content: box(content),
        members: { ...box(members), scrolled: members.scrollTop },
        hide: box(members.nextElementSibling),
        // The first member that is wholly in view.
        first: [...members.children].findIndex((row) => row.getBoundingClientRect().top >= members.getBoundingClientRect().top - 1),
      };
    });
  /** Hide is wholly in what the sheet's content shows. */
  const hideShows = ({ hide, content }, when) => {
    assert.ok(hide.height > 40, `${when}, Hide is ${hide.height} tall`);
    assert.ok(
      hide.top >= content.top - 1 && hide.bottom <= content.bottom + 1,
      `${when}, Hide is out of view: ${hide.top} to ${hide.bottom} in ${content.top} to ${content.bottom}`,
    );
  };
  // The drags down are longer than the 134 px after which a pulled sheet no
  // longer springs back, so one it should not have taken is seen.
  const scrollTo = async (page, selector, top) => {
    await settle(page, () => page.locator(selector).first().evaluate((node, to) => { node.scrollTop = to; }, top), { moves: true });
    // Scrolled by script, the content's touch-action changes a render later,
    // and the browser reads it off a drawn frame when a finger lands.
    await page.evaluate(() => new Promise((done) => requestAnimationFrame(() => requestAnimationFrame(() => setTimeout(done)))));
  };

  await finish(await open("product-sdk-adaptivemapshell--sheet-with-open-group"), "open-group-drag", async (page) => {
    const { shellHeight: H, x } = await sheetBox(page);
    const cdp = engine === "chromium" ? await page.context().newCDPSession(page) : null;
    const by = [["the mouse", (y, dy, moves) => drag(page, x, y, dy, moves)]];
    if (cdp) by.push(["a finger", (y, dy, moves) => touchDrag(cdp, page, x, y, dy, { moves })]);
    // On a member, wherever the sheet is: under its number.
    const member = async () => (await groupAt(page)).members.top + 80;
    const rests = async (share, when) => {
      const { height } = await sheetBox(page);
      near(height, H * share, 1.5, when);
    };
    for (const [who, pull] of by) {
      const finger = who === "a finger";
      await rests(0.54, `the sheet is not at medium before ${who}`);
      // Below the tallest detent the sheet has every drag, the group none.
      await pull(await member(), -200, true);
      await rests(0.94, `${who} on a member at medium did not grow the sheet`);
      let group = await groupAt(page);
      assert.equal(group.members.scrolled, 0, `${who} at medium scrolled the group`);
      // Scrolled by the gap under the grip, the list would take the next drag.
      assert.equal(group.list, 0, `${who} growing the sheet scrolled the list`);
      hideShows(group, `at the tallest, by ${who}`);
      // At the tallest a drag up is the group's.
      await pull(await member(), -60, finger);
      await rests(0.94, `${who} up a member at the tallest moved the sheet`);
      if (finger) assert.ok((await groupAt(page)).members.scrolled > 20, "a finger up did not scroll the group");
      // A drag down scrolls the group back, then the list, and only then pulls
      // the sheet. Both are scrolled once and the rest is by fingers, as a
      // person does it: Chromium carries no pan on from a group that a script
      // has moved since a finger did.
      if (finger) {
        await scrollTo(page, MEMBERS, 150);
        await scrollTo(page, LIST, 60);
        const places = [];
        for (const moved of ["its group", "its list"]) {
          await pull(await member(), 220, true);
          await rests(0.94, `a finger down moved the sheet, not ${moved}`);
          const { members, list } = await groupAt(page);
          places.push([members.scrolled, list]);
        }
        assert.deepEqual(places, [[0, 60], [0, 0]], "a finger down scrolled other than the group, then the list");
      } else {
        for (const scrolled of [MEMBERS, LIST]) {
          await scrollTo(page, scrolled, 60);
          await pull(await member(), 220, false);
          await rests(0.94, `the mouse moved the sheet with ${scrolled} scrolled`);
          await scrollTo(page, scrolled, 0);
        }
      }
      await pull(await member(), 220, true);
      await rests(0.54, `${who} down a group and a list at their tops did not pull the sheet`);
    }
  });

  await finish(await open("product-sdk-adaptivemapshell--sheet-with-open-group"), "open-group-fold", async (page) => {
    const handle = page.getByRole("slider", { name: "Panel height" });
    const key = (name) => settle(page, () => page.keyboard.press(name), { moves: true });
    hideShows(await groupAt(page), "at medium");
    // Hidden and shown again, the first group is at the top with its list at
    // its start: the gap under the grip is no scroll of the list's.
    const control = page.locator(".kozmos-poi-result-group > button").first();
    await page.emulateMedia({ reducedMotion: "reduce" });
    for (const when of ["hidden", "shown again"]) {
      await settle(page, () => control.press("Enter"), {});
      const now = await groupAt(page);
      assert.equal(now.list, 0, `${when}, the list is scrolled`);
      hideShows(now, when);
    }
    await page.emulateMedia({ reducedMotion: "no-preference" });
    await handle.focus();
    await key("End");
    await scrollTo(page, MEMBERS, 1000);
    const tall = await groupAt(page);
    hideShows(tall, "at the tallest");
    assert.ok(tall.first > 3, `the group is not scrolled: ${tall.first}`);
    const same = (now, when) => {
      assert.equal(now.members.scrolled, tall.members.scrolled, `${when}, the members' place is lost`);
      assert.equal(now.first, tall.first, `${when}, another member is at the top`);
      assert.equal(now.list, tall.list, `${when}, the list moved`);
      hideShows(now, when);
    };
    await key("ArrowDown"); same(await groupAt(page), "at medium again");
    await key("Home"); same(await groupAt(page), "folded to its peek");
    await key("ArrowUp"); same(await groupAt(page), "at medium from the peek");
    await key("Home");
    await key("End");
    const back = await groupAt(page);
    same(back, "at the tallest from the peek");
    near(back.members.height, tall.members.height, 1, "the group is another height at the tallest");
    // Folded by the mouse, a pixel at a time, it is the same.
    const { x } = await sheetBox(page);
    await drag(page, x, (await sheetBox(page)).top + 8, 700, true);
    near((await sheetBox(page)).height, Math.max((await sheetBox(page)).shellHeight * 0.2, 112), 1.5, "a drag did not fold the sheet");
    same(await groupAt(page), "folded by a drag");
  });

  // Whatever scrolls in the sheet's content, not only a group: a product's own
  // box, and a strip that goes sideways.
  await finish(await open("product-sdk-adaptivemapshell--sheet"), "inner-scrollers", async (page) => {
    await page.locator(LIST).first().evaluate((content) => {
      const box = (id, style, inner) => {
        const node = document.createElement("div");
        node.dataset.checkScroller = id;
        node.setAttribute("style", style);
        const held = document.createElement("div");
        held.setAttribute("style", inner);
        node.append(held);
        return node;
      };
      content.firstElementChild.prepend(
        box("down", "height:120px;overflow-y:auto", "height:900px;background:linear-gradient(#ddd,#777)"),
        box("across", "height:80px;overflow-x:auto", "height:60px;width:1200px;background:linear-gradient(90deg,#ddd,#777)"),
      );
    });
    const { shellHeight: H, x } = await sheetBox(page);
    const at = (id) => page.locator(`[data-check-scroller=${id}]`).evaluate((node) => {
      const { top, height } = node.getBoundingClientRect();
      return { y: top + height / 2, down: node.scrollTop, across: node.scrollLeft };
    });
    const rests = async (share, when) => near((await sheetBox(page)).height, H * share, 1.5, when);
    const DOWN = "[data-check-scroller=down]";
    // A drag the sheet leaves alone selects the words it passes, and on Linux a
    // press on selected words drags them off at once: the next drag is not the
    // sheet's. A person clicks first; here the selection is let go.
    const mouse = async (id, dy, moves) => {
      await page.evaluate(() => getSelection().removeAllRanges());
      await drag(page, x, (await at(id)).y, dy, moves);
    };
    await mouse("down", -200, true);
    await rests(0.94, "the mouse on a box at medium did not grow the sheet");
    await scrollTo(page, DOWN, 200);
    await mouse("down", 220, false);
    await rests(0.94, "the mouse down a scrolled box moved the sheet");
    await scrollTo(page, DOWN, 0);
    await mouse("down", 200, true);
    await rests(0.54, "the mouse down a box at its top did not pull the sheet");
    if (engine !== "chromium") return;
    const cdp = await page.context().newCDPSession(page);
    const finger = async (id, dy, options) => touchDrag(cdp, page, x, (await at(id)).y, dy, options);
    await finger("across", 0, { dx: -150 });
    assert.ok((await at("across")).across > 60, "a finger along a strip at medium did not scroll it");
    await rests(0.54, "a finger along a strip moved the sheet");
    await finger("across", -200);
    await rests(0.94, "a finger up a strip at medium did not grow the sheet");
    await finger("across", 200);
    await rests(0.54, "a finger down a strip at the tallest did not pull the sheet");
    await finger("down", -200);
    await rests(0.94, "a finger on a box at medium did not grow the sheet");
    assert.equal((await at("down")).down, 0, "a finger at medium scrolled the box");
    await finger("down", -100);
    await rests(0.94, "a finger up a box at the tallest moved the sheet");
    assert.ok((await at("down")).down > 40, "a finger up did not scroll the box");
    await finger("down", 300);
    await rests(0.94, "a finger down a scrolled box moved the sheet");
    assert.equal((await at("down")).down, 0, "a finger down did not bring the box to its top");
    await finger("down", 200);
    await rests(0.54, "a finger down a box at its top did not pull the sheet");
  });
} finally {
  await browser.close();
}
fs.writeFileSync(path.join(output, "results.json"), JSON.stringify(results, null, 2));
const failed = results.filter((r) => r.status !== "ok");
console.log(`${results.length - failed.length}/${results.length} map-sheet checks passed on ${engine}`);
if (failed.length) process.exit(1);
