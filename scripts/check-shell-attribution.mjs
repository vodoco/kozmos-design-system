import assert from "node:assert/strict";
import {
  buildReactFixture,
  launchFixtureBrowser,
  settleLayout,
} from "./lib/built-react-fixture.mjs";
import { assertCreditsRest, controlBoxes } from "./lib/map-credits.mjs";
const fixture = await buildReactFixture("shell-attribution.fixture.tsx");
const browser = await launchFixtureBrowser();
async function settled(page) {
  await settleLayout(page);
  await page.waitForFunction(
    () =>
      !document.querySelector('[data-slot="map-shell-panel"][data-settling]'),
  );
  await settleLayout(page);
}
try {
  const page = await browser.newPage({
    viewport: { width: 1400, height: 1000 },
    reducedMotion: "reduce",
  });
  await page.setContent('<div id="root"></div>');
  await page.addStyleTag({ content: fixture.css });
  await page.addScriptTag({ content: fixture.code });
  // Decision 296: at every width and detent the logo and the credits have one box, the same with
  // and without controls and messages, and every control has one box, the same with and without
  // the logo. Where they meet, the control is on top and takes the press. A phone reads them on a
  // coarse pointer, where the grip's target and the credits' links are raised.
  let placed = 0;
  let covered = 0;
  const holdPlaces = async (page, widths) => {
    const read = async (config) => {
      await page.evaluate(
        (config) => window.renderAttributionShell(config),
        config,
      );
      await settled(page);
      return assertCreditsRest(page, JSON.stringify(config));
    };
    for (const dir of ["ltr", "rtl"])
      for (const width of widths)
        for (const detent of [undefined, "collapsed", "large"]) {
          const map = {
            dir,
            width,
            detent,
            panel: !!detent,
            showCredits: true,
          };
          const alone = await read({ ...map, corners: false, info: false });
          for (const beside of [
            { corners: "start", info: false },
            { corners: "end", info: false },
            { corners: "small", info: true },
            { corners: true, info: false },
            { corners: "wide", info: false },
            { corners: false, info: "tall" },
            { corners: false, info: false, status: true },
            { corners: "small", info: false, status: true },
            { corners: "wide", info: true, status: true },
          ]) {
            const where = JSON.stringify({ ...map, ...beside });
            const with_ = await read({ ...map, ...beside });
            for (const part of ["logo", "line"])
              assert.deepEqual(
                with_[part],
                alone[part],
                `the ${part === "logo" ? "logo" : "credits"} where they are with no control and no message: ${where}`,
              );
            if (with_.logo && with_.line) placed++;
            covered += with_.covered;
            // The largest sheet leaves the logo its row, so it is shorter with one: the controls
            // above it are compared where the sheet is the same.
            if (detent === "large") continue;
            await page.evaluate(
              (config) => window.renderAttributionShell(config),
              { ...map, ...beside, credits: false },
            );
            await settled(page);
            assert.deepEqual(
              with_.controls,
              await page.evaluate(controlBoxes),
              `the controls where they are with no logo: ${where}`,
            );
          }
        }
  };
  await holdPlaces(page, [320, 390, 600, 1200]);

  // Decision 236: the start corner holds the location control, and step-free in its place on a
  // route. As either changes its words show beside its mark: they open towards the map, from the
  // edge the control keeps, and the logo and the credits stay where they are.
  let opened = 0;
  for (const dir of ["ltr", "rtl"])
    for (const width of [320, 390, 1200])
      for (const panel of [false, true])
        for (const tracking of ["location", "step-free"]) {
          const config = {
            dir,
            width,
            panel,
            panelPlacement: "start",
            tracking,
            corners: "end",
            info: false,
            showCredits: true,
          };
          const where = JSON.stringify(config);
          await page.evaluate(
            (config) => window.renderAttributionShell(config),
            config,
          );
          await settled(page);
          const control = page.getByRole("button", {
            name: tracking === "location" ? /^Focus/ : /^Step-free/,
          });
          const box = () =>
            control.evaluate((node) => {
              const own = node.getBoundingClientRect();
              const shell = node
                .closest('[data-testid="shell"]')
                .getBoundingClientRect();
              const rtl = getComputedStyle(node).direction === "rtl";
              return {
                start: rtl ? shell.right - own.right : own.left - shell.left,
                end: rtl ? own.left - shell.left : shell.right - own.right,
                width: own.width,
                words: node.getAttribute("data-presentation") === "labelled",
              };
            });
          const rest = await box();
          const before = await assertCreditsRest(page, where);
          assert.ok(
            !rest.words && Math.abs(rest.start - 16) < 1,
            `the control rests at the map's start edge, its mark alone: ${where} ${JSON.stringify(rest)}`,
          );
          await control.click();
          await settled(page);
          const open = await box();
          const during = await assertCreditsRest(page, `${where}, words open`);
          assert.ok(
            open.words && open.width > rest.width + 24,
            `the words show: ${where} ${JSON.stringify(open)}`,
          );
          assert.ok(
            Math.abs(open.start - rest.start) < 1 && open.end >= 16,
            `the words open towards the map: ${where} ${JSON.stringify({ rest, open })}`,
          );
          for (const part of ["logo", "line"])
            assert.deepEqual(
              during[part],
              before[part],
              `the ${part === "logo" ? "logo" : "credits"} stay while the words show: ${where}`,
            );
          opened++;
        }
  const phone = await browser.newPage({
    viewport: { width: 430, height: 800 },
    reducedMotion: "reduce",
    hasTouch: true,
    ...(browser.browserType().name() !== "firefox" && { isMobile: true }),
  });
  await phone.setContent(
    '<!doctype html><meta name="viewport" content="width=device-width"><div id="root"></div>',
  );
  await phone.addStyleTag({ content: fixture.css });
  await phone.addScriptTag({ content: fixture.code });
  await holdPlaces(phone, [320, 390]);
  await phone.close();
  assert.ok(
    placed > 0 && covered > 0,
    `the layouts drew the logo and credits, and controls over them: ${placed}, ${covered}`,
  );

  // Decision 246: on a phone the attribution is the Pointr logo alone unless the product turns the
  // credits on; on a tablet and a desktop they show unless turned off. With no brand drawn (white
  // label) they show unless turned off, on a phone too. A phone is the screen, not the layout: one
  // on its side (844 by 390) is still a phone, and an upright tablet (768 by 1024) is not: its map
  // with no panel has the credits, and with one has a sheet over its foot.
  let defaults = 0;
  for (const dir of ["ltr", "rtl"])
    for (const [width, height] of [
      [390, 720],
      [844, 390],
      [768, 1024],
      [1200, 720],
    ])
      for (const panel of [false, true])
        for (const showBrand of [true, false])
          for (const showCredits of [undefined, true, false]) {
            await page.evaluate(
              (config) => window.renderAttributionShell(config),
              { dir, width, height, panel, showBrand, showCredits },
            );
            await settled(page);
            const phone = width === 390 || height === 390;
            const state = await page.evaluate(() => {
              const shell = document.querySelector('[data-testid="shell"]');
              const section = document.querySelector(
                "[data-kozmos-attribution] section",
              );
              const logo = section?.querySelector("img");
              return {
                screen: shell.getAttribute("data-map-screen"),
                presentation: shell.getAttribute("data-panel-presentation"),
                logo:
                  !!logo &&
                  getComputedStyle(logo).visibility === "visible" &&
                  logo.getBoundingClientRect().height > 0,
                credits: !!section?.querySelector("ul"),
                brands: section
                  ? [
                      section,
                      ...section.querySelectorAll(
                        "[data-kozmos-attribution-brand]",
                      ),
                    ].filter((node) =>
                      node.hasAttribute("data-kozmos-attribution-brand"),
                    ).length
                  : 0,
                wholeMarked: !!section?.hasAttribute(
                  "data-kozmos-attribution-brand",
                ),
              };
            });
            const where = JSON.stringify({
              dir,
              width,
              height,
              panel,
              showBrand,
              showCredits,
              state,
            });
            const sheet = phone || (width === 768 && panel);
            assert.equal(
              state.presentation,
              sheet ? "bottom" : "side",
              `a desktop's panel is beside the map, any other's a sheet: ${where}`,
            );
            assert.equal(
              state.screen,
              phone ? "phone" : width === 768 ? "tablet" : "desktop",
              `the shell says what screen it is on: ${where}`,
            );
            assert.equal(state.logo, showBrand, `the logo shows: ${where}`);
            assert.equal(
              state.credits,
              showCredits ?? (!showBrand || !sheet),
              `the credits show ${sheet && showBrand ? "only when turned on" : "unless turned off"}: ${where}`,
            );
            // On a phone the logo and the credits under it are one box the shell measures: the
            // logo never gives way to them. Beside a panel the brand is its own (decision 58), and
            // credits drawn alone have none: they never give way.
            assert.equal(
              state.brands,
              showBrand ? 1 : 0,
              `one box for the shell with a brand: ${where}`,
            );
            assert.equal(
              state.wholeMarked,
              showBrand && (sheet || !state.credits),
              `the whole attribution is the box with the logo alone, and over a sheet: ${where}`,
            );
            defaults++;
          }
  // The layouts that follow draw the credits, as a product whose map data's licence asks for a
  // visible credit does on a phone (decision 246).
  for (const dir of ["ltr", "rtl"])
    for (const width of [390, 1200])
      for (const panel of [false, true])
        for (const large of [false, true]) {
          await page.evaluate(
            (config) => window.renderAttributionShell(config),
            { dir, width, panel, large, showCredits: true },
          );
          await settled(page);
          const attribution = page.getByRole("region", {
            name: "Map attribution",
          });
          assert.equal(
            await attribution.count(),
            1,
            "shell owns a visible attribution slot",
          );
          const box = await attribution.boundingBox();
          assert.ok(box && box.height > 0);
          if (width === 390 && !panel) {
            const logo = await attribution.locator("img").boundingBox();
            assert.ok(
              logo.width >= 97,
              "centering does not squash the default logo between unequal corners",
            );
          }
          const mapBox = await page.getByTestId("shell").boundingBox();
          assert.ok(
            Math.abs(box.x + box.width / 2 - mapBox.x - mapBox.width / 2) < 1,
            `attribution stays centered on the full map: ${JSON.stringify({ box, mapBox, width, panel, dir })}`,
          );
          const textRow = await attribution.locator("ul").boundingBox();
          assert.ok(
            Math.abs(box.y + box.height - textRow.y - textRow.height) < 1,
            "map credit text ends at the attribution slot edge, without extra bottom padding",
          );
          if (!panel && !large) {
            // Decision 296: the credits and the corners each stay at the bottom, level with each
            // other, whatever room there is beside them.
            const end = await page.getByTestId("end").boundingBox();
            const shell = await page.getByTestId("shell").boundingBox();
            const under = (node) =>
              shell.y + shell.height - node.y - node.height;
            assert.ok(
              Math.abs(under(box) - 16) < 1,
              `the credits stay 16 above the map's bottom: ${under(box)}`,
            );
            assert.ok(
              Math.abs(under(end) - 16) < 1,
              `the corners stand level with the credits: ${JSON.stringify({ end, box, width, dir })}`,
            );
          }
          for (const selector of ['[data-slot="map-shell-panel"]']) {
            const other = page.locator(selector);
            if (!(await other.count()) || !(await other.isVisible())) continue;
            const b = await other.boundingBox();
            assert.ok(
              !(
                box.x < b.x + b.width &&
                b.x < box.x + box.width &&
                box.y < b.y + b.height &&
                b.y < box.y + box.height
              ),
              `attribution overlaps ${selector}: ${JSON.stringify({ box, b, width, panel, large, dir })}`,
            );
          }
          assert.ok(
            await attribution.getByRole("link").evaluate((node) => {
              const r = node.getBoundingClientRect();
              const viewport = node
                .closest(".kozmos-map-attribution-scroll")
                .getBoundingClientRect();
              const hit = document.elementFromPoint(
                (Math.max(r.left, viewport.left) +
                  Math.min(r.right, viewport.right)) /
                  2,
                r.y + r.height / 2,
              );
              return node === hit || node.contains(hit);
            }),
            "credit link remains reachable",
          );
        }
  for (const dir of ["ltr", "rtl"])
    for (const panelPlacement of ["start", "end"]) {
      await page.evaluate((config) => window.renderAttributionShell(config), {
        width: 1200,
        panel: true,
        corners: false,
        dir,
        panelPlacement,
      });
      await settled(page);
      const footer = await page
        .getByRole("region", { name: "Map attribution" })
        .boundingBox();
      const shell = await page.getByTestId("shell").boundingBox();
      const panel = await page
        .locator('[data-slot="map-shell-panel"]')
        .boundingBox();
      assert.ok(
        Math.abs(footer.x + footer.width / 2 - shell.x - shell.width / 2) < 1,
      );
      assert.ok(
        panel.y + panel.height + 15 <= footer.y,
        "a tall side panel leaves the centered footer clear without corner controls",
      );
    }
  await page.evaluate(() =>
    window.renderAttributionShell({
      panel: true,
      detent: "medium",
      height: 390,
      long: true,
      tallBrand: true,
      showCredits: true,
    }),
  );
  await settled(page);
  assert.equal(
    await page
      .locator("[data-kozmos-scroller]")
      .evaluate((node) => getComputedStyle(node).overflowY),
    "auto",
    "a sheet capped by attribution must still allow scrolling",
  );
  for (const scale of [1, 2])
    for (const keyboard of [0, 240])
      for (const dir of ["ltr", "rtl"]) {
        await page.evaluate(
          ({ scale, keyboard, dir }) => {
            document.documentElement.style.fontSize = `${16 * scale}px`;
            // Credits drawn alone, which never give way (decision 58).
            window.renderAttributionShell({
              width: 390,
              height: 720,
              keyboard,
              dir,
              long: true,
              panel: true,
              showCredits: true,
              showBrand: false,
            });
          },
          { scale, keyboard, dir },
        );
        await settled(page);
        const footer = await page
          .locator("[data-kozmos-attribution]")
          .boundingBox();
        const panel = await page
          .locator('[data-slot="map-shell-panel"]')
          .boundingBox();
        assert.ok(footer && footer.height > 0 && footer.y >= 0);
        assert.ok(
          footer.y + footer.height <= panel.y + 1,
          `long credits stay above the panel: ${JSON.stringify({ footer, panel, scale, keyboard, dir, layout: await page.evaluate(() => window.attributionLayout) })}`,
        );
        const layout = await page.evaluate(() => window.attributionLayout);
        assert.equal(
          layout.occlusions.filter((item) => item.kind === "attribution")
            .length,
          1,
        );
        assert.ok(
          layout.collisionInsets.bottom > 0,
          "attribution reserves camera padding",
        );
        const corners = page.locator("[data-kozmos-bottom-controls]");
        if (await corners.isVisible()) {
          const box = await corners.boundingBox();
          assert.ok(
            Math.abs(box.y + box.height - panel.y + 16) < 1,
            "the bottom controls stand 16 above the sheet, over the credits",
          );
        }
        assert.ok(
          Math.abs(footer.y + footer.height - panel.y + 16) < 1,
          "the credits stand 16 above the sheet",
        );
      }
  await page.evaluate(() => {
    document.documentElement.style.fontSize = "";
  });
  await page.emulateMedia({ reducedMotion: "no-preference" });
  await page.evaluate(() =>
    window.renderAttributionShell({ panel: true, showCredits: true }),
  );
  await settled(page);
  for (const large of [true, false]) {
    const collisions = await page.evaluate(async (large) => {
      window.renderAttributionShell({ panel: true, large, showCredits: true });
      const failures = [];
      const start = performance.now();
      while (performance.now() - start < 500) {
        await new Promise(requestAnimationFrame);
        const footer = document
          .querySelector("[data-kozmos-attribution]")
          .getBoundingClientRect();
        const panel = document
          .querySelector('[data-slot="map-shell-panel"]')
          .getBoundingClientRect();
        if (footer.bottom > panel.top + 1)
          failures.push({ footer: footer.toJSON(), panel: panel.toJSON() });
      }
      return failures;
    }, large);
    assert.deepEqual(
      collisions,
      [],
      "credits track the moving sheet without overlap",
    );
    await settled(page);
  }
  // GAP-135: an opened direction card and the sheet can leave the attribution less room than it
  // needs. It is never clipped into a scroll region. Beside a side panel the Pointr logo goes
  // first, and the credits keep their full height (decision 58). On a phone the logo never gives
  // way to the credits (decision 246): the logo, with the credits under it when the product turns
  // them on, is whole or absent; credits drawn alone, with the brand hidden, keep their full
  // height. A logo is whole or absent.
  const squeezeStates = new Set();
  const squeezes = [
    // [mode, width, config]
    ["side", 1200, {}],
    ["phone", 390, { showCredits: true }],
    ["credits alone", 390, { showCredits: true, showBrand: false }],
    // White label: with no brand drawn an unset showCredits draws the credits on a phone.
    ["white label", 390, { showBrand: false }],
    ["logo alone", 390, {}],
    ["brand-only", 390, { brandOnly: true }],
  ];
  for (const [mode, width, extra] of squeezes)
    for (let barHeight = 200; barHeight <= 660; barHeight += 20) {
      await page.evaluate((config) => window.renderAttributionShell(config), {
        panel: true,
        barHeight,
        width,
        height: 720,
        ...extra,
      });
      await settled(page);
      const state = await page.evaluate(() => {
        const slot = document.querySelector("[data-kozmos-attribution]");
        if (!slot || slot.hidden || !slot.getBoundingClientRect().height)
          return { empty: true };
        const box = slot.getBoundingClientRect();
        const style = getComputedStyle(slot);
        const inside = (node) => {
          const r = node.getBoundingClientRect();
          return r.top >= box.top - 1 && r.bottom <= box.bottom + 1;
        };
        const logo = slot.querySelector("img");
        const link = [...slot.querySelectorAll("a")].find(
          (node) => getComputedStyle(node).visibility === "visible",
        );
        const unreachable = [...slot.querySelectorAll("*"), slot].filter(
          (node) => {
            const s = getComputedStyle(node);
            const scrolls =
              (/(auto|scroll)/.test(s.overflowY) &&
                node.scrollHeight > node.clientHeight + 1) ||
              (/(auto|scroll)/.test(s.overflowX) &&
                node.scrollWidth > node.clientWidth + 1);
            return scrolls && node.tabIndex < 0;
          },
        );
        return {
          empty: false,
          clipped:
            /(auto|scroll|hidden|clip)/.test(style.overflowY) &&
            slot.scrollHeight > slot.clientHeight + 1,
          // A logo that has given way stays laid out, unseen, for the shell to measure.
          logo:
            logo && getComputedStyle(logo).visibility === "visible"
              ? logo.getBoundingClientRect().height > 0 && inside(logo)
                ? "whole"
                : "cut"
              : "absent",
          link: link ? (inside(link) ? "whole" : "cut") : "none",
          unreachable: unreachable.length,
        };
      });
      const where = JSON.stringify({ mode, barHeight, state });
      // A logo alone, or on a phone the logo with its credits, gives way whole; credits drawn
      // alone, or beside a panel, never disappear.
      const givesWayWhole = !["side", "credits alone", "white label"].includes(
        mode,
      );
      if (state.empty) {
        squeezeStates.add(`${mode} gone`);
        assert.ok(givesWayWhole, `credits never disappear: ${where}`);
        continue;
      }
      assert.equal(state.clipped, false, `credits are never clipped: ${where}`);
      assert.equal(
        state.unreachable,
        0,
        `no scroll region a keyboard can't reach: ${where}`,
      );
      assert.notEqual(state.logo, "cut", `a logo is whole or absent: ${where}`);
      if (
        mode === "side" ||
        mode === "phone" ||
        mode === "credits alone" ||
        mode === "white label"
      )
        assert.equal(
          state.link,
          "whole",
          `credits keep their full height: ${where}`,
        );
      if (mode === "logo alone")
        assert.equal(state.link, "none", `no credits on a phone: ${where}`);
      if (mode === "phone")
        assert.equal(
          state.logo,
          "whole",
          `on a phone the logo never gives way to the credits: ${where}`,
        );
      squeezeStates.add(`${mode} logo ${state.logo}`);
    }
  for (const expected of [
    "side logo whole",
    "side logo absent",
    "phone logo whole",
    "phone gone",
    "credits alone logo absent",
    "white label logo absent",
    "logo alone logo whole",
    "logo alone gone",
    "brand-only logo whole",
    "brand-only gone",
  ])
    assert.ok(
      squeezeStates.has(expected),
      `the squeeze reached "${expected}": ${[...squeezeStates]}`,
    );
  await page.evaluate(() =>
    window.renderAttributionShell({
      panel: true,
      barHeight: 200,
      width: 390,
      height: 720,
      showCredits: true,
    }),
  );
  await settled(page);
  assert.equal(
    await page.locator("[data-kozmos-attribution] img").count(),
    1,
    "the logo comes back when there is room again",
  );
  // GAP-135's follow-up (decision 58, extended): two 44-tall corners on a phone, over the ends of
  // the credits' row (decision 296). However tall an opened card grows, neither the attribution nor
  // a corner reaches into it: with no room under the card the corners leave, and credits drawn
  // alone, with the brand hidden, stay and never clip. The logo with the credits under it never
  // drops the logo for them (decision 246): they give way together, whole. A layout that has
  // settled stays settled: nothing in the shell changes over the next frames.
  const cardStates = new Set();
  let swept = 0;
  for (const mode of ["credits alone", "phone"])
    for (const dir of ["ltr", "rtl"])
      for (const panel of [false, true])
        for (const info of mode === "phone" ? [true] : [true, false])
          for (
            let barHeight = 100;
            barHeight <= 640;
            barHeight += mode === "phone" ? 16 : 8
          ) {
            await page.evaluate(
              (config) => window.renderAttributionShell(config),
              {
                dir,
                panel,
                info,
                barHeight,
                corners: "small",
                width: 390,
                height: 720,
                showCredits: true,
                showBrand: mode === "phone",
              },
            );
            await settled(page);
            const state = await page.evaluate(async () => {
              const shell = document.querySelector('[data-testid="shell"]');
              let changes = 0;
              const watch = new MutationObserver((list) => {
                changes += list.length;
              });
              watch.observe(shell, {
                attributes: true,
                childList: true,
                subtree: true,
              });
              for (let frame = 0; frame < 6; frame++)
                await new Promise(requestAnimationFrame);
              watch.disconnect();
              const rect = (node) => node.getBoundingClientRect();
              const meets = (a, b) =>
                a.left < b.right &&
                b.left < a.right &&
                a.top < b.bottom &&
                b.top < a.bottom;
              const hits = (node, x, y) => {
                const hit = document.elementFromPoint(x, y);
                return node === hit || node.contains(hit);
              };
              const section = document.querySelector(
                "[data-kozmos-attribution] section",
              );
              const bar = document.querySelector(
                '[data-testid="bar"]',
              ).parentElement;
              const credits = section.querySelector("a");
              const logo = section.querySelector("img");
              // Given way whole, the attribution stays laid out, unseen and out of reach.
              if (getComputedStyle(section).visibility === "hidden")
                return {
                  changes,
                  gone: true,
                  creditsShown:
                    getComputedStyle(credits).visibility === "visible",
                  logo:
                    !!logo && getComputedStyle(logo).visibility === "visible",
                  corners:
                    getComputedStyle(
                      document.querySelector("[data-kozmos-bottom-controls]"),
                    ).visibility !== "hidden",
                };
              const logoShown =
                !!logo && getComputedStyle(logo).visibility === "visible";
              const corners = document.querySelector(
                "[data-kozmos-bottom-controls]",
              );
              const cornersShown =
                getComputedStyle(corners).visibility !== "hidden";
              const box = rect(section);
              const barBox = rect(bar);
              const link = rect(credits);
              const scroller = rect(
                section.querySelector(".kozmos-map-attribution-scroll"),
              );
              return {
                changes,
                logo: logoShown,
                corners: cornersShown,
                level: Math.abs(rect(corners).bottom - box.bottom),
                // Over the map's bottom, or the sheet's top edge.
                rests: Math.abs(
                  Math.min(
                    rect(shell).bottom,
                    rect(
                      document.querySelector(
                        '[data-slot="map-shell-panel"]:not([hidden])',
                      ) ?? document.createElement("i"),
                    ).top || Infinity,
                  ) -
                    16 -
                    box.bottom,
                ),
                cornersIntoBar: cornersShown && meets(rect(corners), barBox),
                box: box.toJSON(),
                bar: barBox.toJSON(),
                intoBar: meets(box, barBox),
                // What a finger finds just above the bar's bottom edge, and on the credits.
                barOnTop: hits(
                  bar,
                  barBox.left + barBox.width / 2,
                  barBox.bottom - 1,
                ),
                creditsReachable: hits(
                  credits,
                  (Math.max(link.left, scroller.left) +
                    Math.min(link.right, scroller.right)) /
                    2,
                  link.top + link.height / 2,
                ),
                logoReachable:
                  !logoShown ||
                  hits(
                    logo,
                    rect(logo).left + rect(logo).width / 2,
                    rect(logo).top + rect(logo).height / 2,
                  ),
                clipped: box.height < section.scrollHeight - 1,
              };
            });
            const where = JSON.stringify({
              mode,
              dir,
              panel,
              info,
              barHeight,
              state,
            });
            assert.equal(state.changes, 0, `the layout settles: ${where}`);
            if (state.gone) {
              assert.equal(mode, "phone", `credits alone never go: ${where}`);
              assert.ok(
                !state.creditsShown && !state.logo,
                `given way whole: ${where}`,
              );
              cardStates.add(
                `${mode} gone ${state.corners ? "with corners" : "without corners"}`,
              );
              swept++;
              continue;
            }
            if (mode === "phone")
              assert.ok(
                state.logo,
                `on a phone the credits never show without the logo: ${where}`,
              );
            assert.equal(
              state.intoBar,
              false,
              `the attribution never reaches into the top bar: ${where}`,
            );
            assert.ok(
              state.barOnTop,
              `the top bar is what a finger finds: ${where}`,
            );
            assert.ok(
              state.rests < 1,
              `the attribution stays at the bottom: ${where}`,
            );
            assert.equal(
              state.cornersIntoBar,
              false,
              `the corners stay out of the top bar: ${where}`,
            );
            if (state.corners)
              assert.ok(
                state.level < 1,
                `the corners stay level with the credits: ${where}`,
              );
            assert.ok(
              state.creditsReachable,
              `the credits stay reachable: ${where}`,
            );
            assert.ok(
              state.logoReachable,
              `a shown logo is reachable: ${where}`,
            );
            assert.equal(state.clipped, false, `nothing is clipped: ${where}`);
            cardStates.add(
              `${mode} ${state.corners ? "with corners" : "without corners"}`,
            );
            swept++;
          }
  for (const expected of [
    "credits alone with corners",
    "credits alone without corners",
    "phone with corners",
    "phone gone without corners",
  ])
    assert.ok(
      cardStates.has(expected),
      `the sweep reached "${expected}": ${[...cardStates]}`,
    );
  // The logo comes back when it fits again, after the text grows and shrinks back, and after the
  // shell narrows and widens back (a brand of words wraps onto a second line in between), and the
  // sheet takes back the height it gave the brand.
  const logoShown = () =>
    page.evaluate(() => {
      const brand = [
        ...document.querySelectorAll(
          "[data-kozmos-attribution] img, [data-kozmos-attribution] div",
        ),
      ].find(
        (node) =>
          node.alt === "Pointr" ||
          node.textContent === "Pointr indoor maps partner",
      );
      return (
        !!brand &&
        getComputedStyle(brand).visibility === "visible" &&
        brand.getBoundingClientRect().height > 0
      );
    });
  const sheetHeight = () =>
    page.evaluate(
      () =>
        document
          .querySelector('[data-slot="map-shell-panel"]')
          ?.getBoundingClientRect().height ?? 0,
    );
  for (const [trip, showCredits] of [
    ["text", true],
    ["width", true],
    ["text", undefined],
  ]) {
    // With the credits on, as a product whose licence asks for them: on a phone the logo gives
    // way with them, whole (decision 246). With them unset, a phone's default, the logo alone
    // gives way, drawing nothing, and still comes back. A logo alone grows only by its padding with
    // the text, 42 to 54, so a taller card leaves it 48 under it.
    const config =
      trip === "text"
        ? {
            panel: true,
            barHeight: showCredits ? 480 : 560,
            height: 720,
            showCredits,
          }
        : {
            barHeight: 540,
            wordBrand: true,
            corners: false,
            height: 720,
            showCredits,
          };
    // The text by the root's font size, as a browser's zoom of text alone does; the width by
    // the shell's own size, as a rotated or resized host gives it.
    const go = (scale, width) =>
      page.evaluate(
        ({ config, scale, width }) => {
          document.documentElement.style.fontSize = scale
            ? `${16 * scale}px`
            : "";
          window.renderAttributionShell({ ...config, width });
        },
        { config, scale, width },
      );
    const name = `${trip}, credits ${showCredits ? "on" : "unset"}`;
    await go(0, 390);
    await settled(page);
    assert.ok(await logoShown(), `${name}: the logo shows at first`);
    const sheet = await sheetHeight();
    await go(trip === "text" ? 2.5 : 0, trip === "text" ? 390 : 200);
    await settled(page);
    await settled(page);
    assert.equal(await logoShown(), false, `${name}: the logo gives way`);
    await go(0, 390);
    await settled(page);
    await settled(page);
    assert.ok(
      await logoShown(),
      `${name}: the logo comes back when it fits again`,
    );
    assert.ok(
      Math.abs((await sheetHeight()) - sheet) < 1,
      `${name}: the sheet takes back its height: ${sheet} → ${await sheetHeight()}`,
    );
  }
  await page.evaluate(() => window.renderAttributionShell({ credits: false }));
  await settled(page);
  assert.equal(
    await page.getByRole("region", { name: "Map attribution" }).count(),
    0,
  );
  assert.equal(
    await page.evaluate(() =>
      window.attributionLayout.occlusions.some(
        (item) => item.kind === "attribution",
      ),
    ),
    false,
  );
  console.log(
    `PASS shell attribution: the logo and credits in one box with and without controls and messages, and every control in one box with and without the logo, in ${placed} layouts by width, controls and detent, ${covered} times with a control over them that takes the press, on a fine and a coarse pointer (decision 296), ${opened} with the location or step-free control's words opening from the start corner towards the map (decision 236), ${defaults} layouts by showBrand and showCredits (decision 246: a phone, the bottom-sheet layout and not a landscape phone or a tablet, draws the logo alone unless the credits are on, and marks the whole attribution; with no brand the credits unless turned off), 29 more, 144 squeezed (never clipped; beside a panel the logo first, on a phone the logo and its credits whole or absent, credits alone and white-label credits kept), ${swept} with two phone corners under a card of every height (all level at the bottom; nothing into the top bar: the corners leave, credits alone stay, a phone's logo and credits give way whole; settled), the logo back after a text and a width round trip with the credits on and a text round trip with them unset, full-map centering, animated detents, RTL, side panels with/without corners, large/capped sheets, keyboard insets, 200% text, long credits, link hit testing and removal`,
  );
} finally {
  await browser.close();
}
