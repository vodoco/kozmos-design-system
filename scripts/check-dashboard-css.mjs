/**
 * The Dashboard modules' sheet in a browser (decision 183): what
 * @kozmos-ds/react/dashboard draws with dashboard.css loaded after style.css,
 * from the built package, as an app loads them. Run twice, as
 * check-owned-css.mjs runs, the second time with every @scope rule removed
 * from style.css: a module's promises live in owned rules, so they hold in a
 * browser that drops the utility layer. ADAPTIVE_BROWSER picks the engine.
 * DASHBOARD_FRAMEWORK=vue reads the same over what @kozmos-ds/vue/dashboard
 * draws, with @kozmos-ds/styles' two sheets.
 *
 * BrandLoader (CLOUD-UI-008): a 120 box; two rings in theme 500 (decision
 * 176), 6 and 4 thick, rippling; a 32 pin; the label heard, never seen. Under
 * reduced motion, still: one ring at rest, 108 round, the pin upright. As an
 * overlay, the window covered and the page under it inert.
 *
 * MapEditToolbar (CLOUD-UI-005): on maps 640, 700 and 760 wide its items,
 * the dividers' inline margins counted, stay inside the card, and on one 420
 * wide as its field appears, grows and goes (GAP-576); its items
 * draw Cloud's four states (decision 226) in light and dark. PropertyPicker
 * (CLOUD-UI-003): its status region is in the page before it has words.
 * KeyValueList (CLOUD-UI-004): a row lays out the same inside a <form>,
 * where a Select adds a hidden native select to it, as outside one.
 * OpeningHoursEditor (CLOUD-UI-004): a time field's arrows step its 5
 * minutes, carrying into the hour, not the browser's one part by one; 640
 * wide a day's choice is beside its name, in a 296 column (a 320 window's
 * story) under it, and nothing runs past the column, in English or German.
 * PropertyField (CLOUD-UI-004): its remove button is as wide as it is tall
 * in a narrow panel too, 44 on touch, and stays inside it.
 */
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { createRequire } from "node:module";
import {
  buildReactFixture,
  buildVueFixture,
  launchFixtureBrowser,
  settleLayout,
} from "./lib/built-react-fixture.mjs";

// React's drawing, or Vue's: the sheet is one, and each framework's modules
// are held to it from their own built package.
const FRAMEWORKS = {
  react: {
    build: () => buildReactFixture("dashboard-host.tsx"),
    sheet: "packages/react/dist/dashboard.css",
  },
  vue: {
    build: () => buildVueFixture("dashboard-host.ts"),
    sheet: "packages/styles/dist/dashboard.css",
  },
};
const framework = process.env.DASHBOARD_FRAMEWORK ?? "react";
if (!Object.hasOwn(FRAMEWORKS, framework))
  throw new Error(`Unsupported DASHBOARD_FRAMEWORK: ${framework}`);
const { code, css } = await FRAMEWORKS[framework].build();
const dashboardCss = fs.readFileSync(
  path.join(process.cwd(), FRAMEWORKS[framework].sheet),
  "utf8",
);
const require = createRequire(`${process.cwd()}/packages/react/package.json`);
const postcss = require("postcss");
const unscoped = postcss.parse(css);
unscoped.walkAtRules("scope", (rule) => rule.remove());

const browser = await launchFixtureBrowser();
const passed = [];
try {
  for (const [mode, stylesheet] of [
    ["full", css],
    ["without-scope", unscoped.toString()],
  ])
    for (const motion of ["no-preference", "reduce"]) {
      const page = await browser.newPage({
        viewport: { width: 800, height: 600 },
        reducedMotion: motion,
      });
      const errors = [];
      page.on("pageerror", (error) => errors.push(error.message));
      await page.setContent(
        '<!doctype html><html><head></head><body><div id="fixture"></div></body></html>',
      );
      await page.addStyleTag({ content: stylesheet });
      await page.addStyleTag({ content: dashboardCss });
      await page.addScriptTag({ content: code });
      await page.getByTestId("light").waitFor();
      await settleLayout(page);
      const read = (id) =>
        page.getByTestId(id).evaluate((root) => {
          const box = (node) => {
            const r = node.getBoundingClientRect();
            return { width: r.width, height: r.height };
          };
          const style = (node) => getComputedStyle(node);
          const theme500 = (() => {
            const probe = document.createElement("span");
            probe.style.color = "var(--primitives-colors-theme-500)";
            root.append(probe);
            const colour = style(probe).color;
            probe.remove();
            return colour;
          })();
          const [first, second] = root.querySelectorAll(
            ".kozmos-brand-loader-ring",
          );
          const pin = root.querySelector(".kozmos-brand-loader-pin");
          const label = root.querySelector(".kozmos-brand-loader-label");
          return {
            box: box(root),
            theme500,
            ring: {
              colour: style(first).borderTopColor,
              width: style(first).borderTopWidth,
              animation: style(first).animationName,
              opacity: style(first).opacity,
              box: box(first),
            },
            second: {
              width: style(second).borderTopWidth,
              display: style(second).display,
              delay: style(second).animationDelay,
            },
            // Its laid-out size: a wobbling pin's bounding box is turned.
            pin: {
              box: {
                width: parseFloat(style(pin).width),
                height: parseFloat(style(pin).height),
              },
              animation: style(pin).animationName,
            },
            label: { box: box(label), text: label.textContent },
          };
        });
      const where = `${mode}, ${motion}`;
      for (const id of ["light", "dark"]) {
        const drawn = await read(id);
        assert.deepEqual(
          drawn.box,
          { width: 120, height: 120 },
          `${where} ${id}: the box`,
        );
        assert.equal(
          drawn.ring.colour,
          drawn.theme500,
          `${where} ${id}: the ring is theme 500`,
        );
        assert.equal(drawn.ring.width, "6px", `${where} ${id}: the first ring`);
        assert.deepEqual(
          drawn.pin.box,
          { width: 32, height: 32 },
          `${where} ${id}: the pin`,
        );
        assert.equal(
          drawn.label.text,
          "Loading Pointr Cloud",
          `${where} ${id}: the label`,
        );
        assert.ok(
          drawn.label.box.width <= 1 && drawn.label.box.height <= 1,
          `${where} ${id}: the label is not seen`,
        );
        if (motion === "reduce") {
          assert.equal(
            drawn.ring.animation,
            "none",
            `${where} ${id}: the ring stands still`,
          );
          assert.equal(
            drawn.pin.animation,
            "none",
            `${where} ${id}: the pin stands still`,
          );
          assert.equal(
            drawn.ring.opacity,
            "1",
            `${where} ${id}: the still ring is seen`,
          );
          assert.deepEqual(
            drawn.ring.box,
            { width: 108, height: 108 },
            `${where} ${id}: the still ring at rest`,
          );
          assert.equal(
            drawn.second.display,
            "none",
            `${where} ${id}: one ring when still`,
          );
        } else {
          assert.equal(
            drawn.ring.animation,
            "kozmos-brand-loader-ripple",
            `${where} ${id}: the ring ripples`,
          );
          assert.equal(
            drawn.pin.animation,
            "kozmos-brand-loader-wobble",
            `${where} ${id}: the pin wobbles`,
          );
          assert.equal(
            drawn.second.width,
            "4px",
            `${where} ${id}: the second ring`,
          );
          assert.equal(
            drawn.second.delay,
            "-0.5s",
            `${where} ${id}: the second ring half a second ahead`,
          );
        }
      }
      // The overlay covers the window, the loader in its middle, and the
      // page under it is inert.
      const overlay = await page
        .locator(".kozmos-brand-loader-overlay")
        .evaluate((scrim) => {
          const r = scrim.getBoundingClientRect();
          const loader = scrim
            .querySelector(".kozmos-brand-loader")
            .getBoundingClientRect();
          return {
            covers: {
              left: r.left,
              top: r.top,
              width: r.width,
              height: r.height,
            },
            centre: [
              loader.left + loader.width / 2,
              loader.top + loader.height / 2,
            ],
            hit:
              document
                .elementFromPoint(5, 5)
                ?.closest(".kozmos-brand-loader-overlay") === scrim,
            cursor: getComputedStyle(scrim).cursor,
          };
        });
      assert.deepEqual(
        overlay.covers,
        { left: 0, top: 0, width: 800, height: 600 },
        `${where}: the overlay covers the window`,
      );
      assert.deepEqual(
        overlay.centre,
        [400, 300],
        `${where}: the loader in the middle`,
      );
      assert.ok(overlay.hit, `${where}: the overlay takes the pointer`);
      assert.equal(overlay.cursor, "wait", `${where}: the overlay's pointer`);
      assert.ok(
        await page
          .getByTestId("under")
          .evaluate((node) => node.closest("[inert]") !== null),
        `${where}: the page under the overlay is inert`,
      );
      assert.deepEqual(errors, [], `${where}: page errors`);
      passed.push(where);
      await page.close();
    }

  for (const [mode, stylesheet] of [
    ["full", css],
    ["without-scope", unscoped.toString()],
  ]) {
    const page = await browser.newPage({
      viewport: { width: 1000, height: 900 },
    });
    const errors = [];
    page.on("pageerror", (error) => errors.push(error.message));
    await page.setContent(
      '<!doctype html><html><head></head><body><div id="fixture"></div></body></html>',
    );
    await page.addStyleTag({ content: stylesheet });
    await page.addStyleTag({ content: dashboardCss });
    await page.evaluate(() => {
      window.__dashboardModules = true;
    });
    await page.addScriptTag({ content: code });
    await page.getByTestId("list-inside").waitFor();
    await settleLayout(page);

    // The toolbar: nothing runs past the card, at any of the three widths.
    for (const width of [640, 700, 760]) {
      const drawn = await page
        .getByTestId(`toolbar-${width}`)
        .evaluate((box) => {
          const card = box.querySelector(".kozmos-map-edit-toolbar");
          const row = card.querySelector(".kozmos-map-edit-toolbar-items");
          const last = row.lastElementChild.getBoundingClientRect();
          const inner = card.getBoundingClientRect();
          const style = getComputedStyle(card);
          return {
            scrollWidth: card.scrollWidth,
            clientWidth: card.clientWidth,
            past:
              Math.round(
                (last.right -
                  (inner.right -
                    parseFloat(style.paddingRight) -
                    parseFloat(style.borderRightWidth))) *
                  100,
              ) / 100,
            more: card.querySelector('[aria-haspopup="menu"]') !== null,
          };
        });
      assert.ok(
        drawn.scrollWidth <= drawn.clientWidth,
        `${mode} toolbar ${width}: scrollWidth ${drawn.scrollWidth} <= clientWidth ${drawn.clientWidth}`,
      );
      assert.ok(
        drawn.past <= 0,
        `${mode} toolbar ${width}: the last item ends ${drawn.past}px past the card's content box`,
      );
      assert.ok(
        drawn.more,
        `${mode} toolbar ${width}: the rest is behind More`,
      );
    }

    // GAP-576: the items and the map are the same, and the field alone
    // appears, grows and goes: the row is fitted again each time, by the
    // next frame, and inside the map's 420.
    for (const [field, more] of [
      [0, false],
      [120, true],
      [240, true],
      [0, false],
    ]) {
      const drawn = await page.evaluate(async (field) => {
        window.setToolbarField(field);
        const frame = () => new Promise(requestAnimationFrame);
        await frame();
        await frame();
        await frame();
        const box = document.querySelector('[data-testid="toolbar-field"]');
        const card = box.querySelector(".kozmos-map-edit-toolbar");
        const row = card.querySelector(".kozmos-map-edit-toolbar-items");
        const inner = card.getBoundingClientRect();
        return {
          card: inner.width,
          room: box.getBoundingClientRect().width,
          past: Math.round(
            row.lastElementChild.getBoundingClientRect().right - inner.right,
          ),
          field: card.querySelector("input")?.getBoundingClientRect().width,
          items: card.querySelectorAll("[data-item]").length,
          more: card.querySelector('[aria-haspopup="menu"]') !== null,
        };
      }, field);
      const said = `${mode} toolbar with a field ${field} wide: ${JSON.stringify(drawn)}`;
      assert.ok(
        drawn.card <= drawn.room && drawn.past <= 0,
        `${said}: inside the map`,
      );
      assert.equal(drawn.more, more, `${said}: More`);
      if (!more) assert.equal(drawn.items, 6, `${said}: every item is back`);
    }

    // Decision 226: the four states as Pointr Cloud's live toolbar draws
    // them, in light and in dark. Enabled (a tool not chosen, an action):
    // no fill, the label in foreground 0, the icon in foreground 400.
    // Chosen: no fill, label and icon in the theme's ink (the themed
    // emotion's text). Hovered, enabled or chosen: the hover fill, the inks
    // kept. Disabled, `disabled` or decision 217's `aria-disabled` with a
    // reason: no fill, label and icon in foreground 500, full strength (3:1
    // kept: 4.24:1 on the white card, 5.65:1 on the black one).
    for (const theme of ["light", "dark"]) {
      const box = page.getByTestId(`toolbar-states-${theme}`);
      const read = (hovered) =>
        box.evaluate((root, hovered) => {
          const colour = (value, property) => {
            const probe = document.createElement("span");
            probe.style[property] = value;
            root.append(probe);
            const resolved = getComputedStyle(probe)[property];
            probe.remove();
            return resolved;
          };
          const item = (id) => {
            const node = root.querySelector(`[data-item="${id}"]`);
            const style = getComputedStyle(node);
            const icon = getComputedStyle(
              node.querySelector(".kozmos-map-edit-toolbar-icon"),
            );
            return {
              fill: style.backgroundColor,
              label: style.color,
              icon: icon.color,
              opacity: style.opacity,
              disabled: node.disabled,
              aria: node.getAttribute("aria-disabled"),
              hovered: node.matches(":hover"),
            };
          };
          return {
            items: Object.fromEntries(
              [
                "adjust",
                "point",
                "redo",
                "merge",
                "clear",
                "split",
                "undo",
              ].map((id) => [id, item(id)]),
            ),
            none: "rgba(0, 0, 0, 0)",
            hoverFill: colour("var(--semantics-hover-fill)", "backgroundColor"),
            ink: colour("var(--primitives-colors-foreground-0)", "color"),
            grey: colour("var(--primitives-colors-foreground-400)", "color"),
            theme: colour("var(--semantics-emotion-themed-text)", "color"),
            off: colour("var(--primitives-colors-foreground-500)", "color"),
            hovered,
          };
        }, hovered);
      const expect = (drawn, id, want, state) => {
        for (const field of ["fill", "label", "icon"])
          assert.equal(
            drawn.items[id][field],
            want[field],
            `${mode} ${theme} toolbar ${id} ${state}: ${field} ${drawn.items[id][field]}, expected ${want[field]}`,
          );
      };
      const atRest = await read(null);
      const enabled = {
        fill: atRest.none,
        label: atRest.ink,
        icon: atRest.grey,
      };
      const chosen = {
        fill: atRest.none,
        label: atRest.theme,
        icon: atRest.theme,
      };
      const off = { fill: atRest.none, label: atRest.off, icon: atRest.off };
      expect(atRest, "adjust", chosen, "chosen");
      expect(atRest, "point", enabled, "enabled tool");
      expect(atRest, "redo", enabled, "enabled action");
      for (const id of ["merge", "clear", "split", "undo"]) {
        expect(atRest, id, off, "disabled");
        assert.equal(
          atRest.items[id].opacity,
          "1",
          `${mode} ${theme} toolbar ${id}: full strength`,
        );
        const reasoned = id === "merge" || id === "clear";
        assert.equal(
          atRest.items[id].disabled,
          !reasoned,
          `${mode} ${theme} toolbar ${id}: ${reasoned ? "focusable" : "disabled"}`,
        );
        assert.equal(
          atRest.items[id].aria,
          reasoned ? "true" : null,
          `${mode} ${theme} toolbar ${id}: aria-disabled`,
        );
      }
      for (const [id, want] of [
        ["point", { ...enabled, fill: atRest.hoverFill }],
        ["redo", { ...enabled, fill: atRest.hoverFill }],
        ["adjust", { ...chosen, fill: atRest.hoverFill }],
        ["merge", off],
      ]) {
        const target = box.locator(`[data-item="${id}"]`);
        await target.hover();
        // The item eases its colours (transition-colors): read them settled.
        await target.evaluate((node) =>
          Promise.all(
            node
              .getAnimations({ subtree: true })
              .map((animation) => animation.finished),
          ),
        );
        const hovered = await read(id);
        assert.ok(
          hovered.items[id].hovered,
          `${mode} ${theme} toolbar ${id} is under the pointer`,
        );
        expect(hovered, id, want, "hovered");
      }
      await page.mouse.move(0, 0);
    }
    passed.push(
      `${mode} toolbar: enabled, chosen, hovered and disabled (with and without a reason) as Cloud draws them, light and dark`,
    );

    // The picker: its status region is rendered (not display: none) before
    // anything is typed, and draws the empty state once nothing matches.
    await page.locator(".kozmos-property-picker-trigger").click();
    await page.locator(".kozmos-property-picker-status").waitFor({
      state: "attached",
    });
    const status = () =>
      page.locator(".kozmos-property-picker-status").evaluate((region) => {
        const r = region.getBoundingClientRect();
        return {
          display: getComputedStyle(region).display,
          box: { width: r.width, height: r.height },
          text: region.textContent,
        };
      });
    const before = await status();
    assert.notEqual(
      before.display,
      "none",
      `${mode} picker: the status region is rendered before it has words`,
    );
    assert.ok(
      before.box.width <= 1 && before.box.height <= 1,
      `${mode} picker: the empty status region takes no room`,
    );
    await page.keyboard.type("zzz");
    await settleLayout(page);
    const after = await status();
    assert.match(
      after.text,
      /No properties match/,
      `${mode} picker: the words`,
    );
    assert.ok(
      after.box.width > 100 && after.box.height > 20,
      `${mode} picker: the empty state is seen`,
    );
    await page.keyboard.press("Escape");
    await settleLayout(page);

    // The list: a row's value under its name and type, the delete button at
    // the end of the first line, inside a <form> as outside it.
    const rows = (id) =>
      page.getByTestId(id).evaluate((root) =>
        [...root.querySelectorAll(".kozmos-key-value-row")].map((row) => {
          const at = (node) => {
            const r = node.getBoundingClientRect();
            const origin = row.getBoundingClientRect();
            return [
              Math.round(r.left - origin.left),
              Math.round(r.top - origin.top),
              Math.round(r.width),
              Math.round(r.height),
            ];
          };
          return {
            hiddenSelect: row.querySelector("select") !== null,
            name: at(row.querySelector("input")),
            // Found by name, not by class, so the check reads any markup.
            value: at(
              [...row.children].find((child) =>
                child.matches(
                  '[aria-label$=" value"], :has([aria-label$=" value"])',
                ),
              ),
            ),
            remove: at(row.querySelector('button[aria-label^="Remove"]')),
            row: at(row),
          };
        }),
      );
    const outside = await rows("list-outside");
    const inside = await rows("list-inside");
    assert.ok(
      inside.every((row) => row.hiddenSelect),
      `${mode} list: a Select inside the form adds its native select`,
    );
    for (const [index, row] of inside.entries()) {
      const { hiddenSelect: _, ...boxes } = row;
      const { hiddenSelect: __, ...expected } = outside[index];
      assert.deepEqual(
        boxes,
        expected,
        `${mode} list row ${index + 1}: inside a form as outside one`,
      );
      assert.ok(
        row.value[1] >= row.name[1] + row.name[3],
        `${mode} list row ${index + 1}: the value under the name`,
      );
      assert.ok(
        row.remove[1] < row.name[1] + row.name[3] &&
          row.remove[0] + row.remove[2] === row.row[2],
        `${mode} list row ${index + 1}: delete at the end of the first line`,
      );
    }
    // A mixed Boolean says so beside its switch, on the track's line, not
    // pushed to the row's far side (the switch's own box is full width).
    const mixed = await page.getByTestId("list-mixed").evaluate((root) => {
      const track = root
        .querySelector('[role="switch"]')
        .getBoundingClientRect();
      const words = [...root.querySelectorAll("*")].find(
        (node) =>
          node.childElementCount === 0 &&
          node.textContent.trim() === "Multiple values",
      );
      const box = words.getBoundingClientRect();
      return {
        gap: Math.round(box.left - track.right),
        sameLine:
          box.top < track.bottom && box.bottom > track.top && box.height <= 24,
      };
    });
    assert.ok(
      mixed.gap >= 0 && mixed.gap <= 16 && mixed.sameLine,
      `${mode} list: a mixed Boolean's words beside its switch (gap ${mixed.gap}, same line ${mixed.sameLine})`,
    );
    // The hours: a time field's own Down Arrow steps the editor's 5
    // minutes, carrying into the hour, whichever part of the time has focus
    // (the browser's would make 07:00 or 08:59).
    const opening = page
      .getByTestId("hours")
      .getByLabel("Monday opening time", { exact: true });
    await opening.focus();
    await page.keyboard.press("ArrowDown");
    assert.equal(
      await opening.inputValue(),
      "07:55",
      `${mode} hours: Down Arrow from 08:00`,
    );
    await page.keyboard.press("ArrowUp");
    await page.keyboard.press("ArrowUp");
    assert.equal(
      await opening.inputValue(),
      "08:05",
      `${mode} hours: Up Arrow twice from 07:55`,
    );
    // The hours' layout: wide, a day's name and its choice share a line;
    // in a 296 column (a 320 window's story) the choice goes under the name
    // and nothing runs past the column, times included. A choice wider than
    // the column shrinks its options to their words (GAP-267, decision 201),
    // and scrolls inside its own box only when the words alone are wider:
    // English's three fit the 296 column; German's need 334.
    for (const id of ["hours", "hours-narrow", "hours-narrow-de"]) {
      const drawn = await page.getByTestId(id).evaluate((root) => {
        const edge = root.getBoundingClientRect();
        const days = [...root.querySelectorAll(".kozmos-opening-hours-day")];
        // A day's choice: the toggle group its name labels.
        const choiceOf = (day) =>
          day.querySelector(
            `[aria-labelledby="${day.querySelector("[id]").id}"]`,
          );
        const choices = days.map(choiceOf);
        const past = [];
        for (const node of root.querySelectorAll("*")) {
          // What a scroller holds is the scroller's to show.
          if (choices.some((c) => c !== node && c.contains(node))) continue;
          const r = node.getBoundingClientRect();
          if (r.width === 0) continue;
          if (r.right > edge.right + 0.5 || r.left < edge.left - 0.5)
            past.push(
              `${node.tagName}.${String(node.className).slice(0, 40)} ${Math.round(r.left - edge.left)}..${Math.round(r.right - edge.left)}`,
            );
        }
        const lines = days.map((day) => {
          const name = day.querySelector("[id]").getBoundingClientRect();
          const choice = choiceOf(day).getBoundingClientRect();
          return choice.top < name.bottom && choice.bottom > name.top
            ? "beside"
            : choice.top >= name.bottom
              ? "under"
              : "above";
        });
        return {
          days: days.length,
          // Choices that scroll their options inside their own box.
          scrolling: choices.filter(
            (choice) => choice.scrollWidth > choice.clientWidth + 0.5,
          ).length,
          scrollWidth: root.scrollWidth,
          clientWidth: root.clientWidth,
          past: past.slice(0, 6),
          lines: [...new Set(lines)],
        };
      });
      assert.equal(drawn.days, 7, `${mode} ${id}: seven days`);
      if (id !== "hours-narrow-de")
        assert.equal(
          drawn.scrolling,
          0,
          `${mode} ${id}: every day's Hours, Closed and Always open fit the column, none scrolling (GAP-267)`,
        );
      assert.ok(
        drawn.scrollWidth <= drawn.clientWidth && drawn.past.length === 0,
        `${mode} ${id}: nothing past the column (scrollWidth ${drawn.scrollWidth} of ${drawn.clientWidth}; ${drawn.past.join(", ")})`,
      );
      // Without @scope the choice's options lose their utility widths and
      // fit beside the name even in the column: only the wide line is a
      // promise there.
      if (id !== "hours" && mode !== "full") continue;
      assert.deepEqual(
        drawn.lines,
        [id === "hours" ? "beside" : "under"],
        `${mode} ${id}: each day's choice ${id === "hours" ? "beside" : "under"} its name`,
      );
    }
    // The remove button gave its width to a wide editor: 24 of its 44, in a
    // panel of 280. Its size is Button's own, so only the full sheet has it.
    if (mode === "full")
      for (const width of [480, 280]) {
        const { button, past } = await page
          .getByTestId(`property-${width}`)
          .evaluate((root) => {
            const drawn = root.querySelector(
              ".kozmos-property-field > .kozmos-button",
            );
            const { width, height, right } = drawn.getBoundingClientRect();
            return {
              button: [width, height],
              past: right - root.getBoundingClientRect().right,
            };
          });
        assert.deepEqual(
          button,
          [button[1], button[1]],
          `property-${width}: the remove button is as wide as it is tall`,
        );
        assert.ok(
          button[1] >= 40 && past <= 0.5,
          `property-${width}: the remove button is whole and inside the panel (${button}, ${past} past it)`,
        );
      }
    assert.deepEqual(errors, [], `${mode} modules: page errors`);
    passed.push(`${mode} modules`);
    await page.close();
  }
} finally {
  await browser.close();
}
console.log(
  `PASS dashboard.css under ${framework === "vue" ? "Vue's" : "React's"} modules in ${process.env.ADAPTIVE_BROWSER ?? "chromium"}: BrandLoader's box, rings, pin, label, stillness and overlay; MapEditToolbar inside its card at 640, 700 and 760, and at 420 as its field appears, grows and goes, its chosen tool in the theme fill; PropertyPicker's status region rendered before its words; KeyValueList's rows inside a form as outside; OpeningHoursEditor's arrows, and its day rows 640 wide and in a 296 column, English and German; PropertyField's remove button whole in a panel of 280 (${passed.join("; ")})`,
);
