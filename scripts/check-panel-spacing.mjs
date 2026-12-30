import assert from "node:assert/strict";
import {
  buildReactFixture,
  launchFixtureBrowser,
  settleLayout,
} from "./lib/built-react-fixture.mjs";
import { readingSettled } from "./lib/motion-waits.mjs";

const fixture = await buildReactFixture("panel-spacing.fixture.tsx");
const browser = await launchFixtureBrowser();
const near = (value, expected, name) =>
  assert.ok(
    Math.abs(value - expected) <= 1,
    `${name}: ${value}, expected ${expected}`,
  );
try {
  const page = await browser.newPage({
    viewport: { width: 1000, height: 900 },
  });
  const errors = [];
  page.on("pageerror", (e) => errors.push(e.message));
  await page.setContent('<div id="root"></div>');
  await page.addStyleTag({ content: fixture.css });
  await page.addScriptTag({ content: fixture.code });
  for (const side of [false, true])
    for (const header of [false, true])
      for (const grip of [false, true])
        for (const long of [false, true])
          for (const rtl of [false, true])
            for (const details of [false, true]) {
              if (details && long) continue;
              const config = { side, header, grip, long, rtl, details };
              await page.evaluate(
                (config) => window.renderPanelSpacing(config),
                config,
              );
              await page.getByRole("complementary").waitFor();
              await settleLayout(page);
              const boxes = await page.evaluate(() => {
                const panel = document.querySelector("aside");
                const scroller = panel.querySelector("[data-kozmos-scroller]");
                const header = panel.querySelector("[data-spacing-header]");
                const first =
                  panel.querySelector("[data-spacing-content]") ??
                  panel.querySelector('button[aria-label="Close details"]');
                if (!first) throw new Error("Missing first content target");
                const style = getComputedStyle(scroller);
                return {
                  scrollbar: scroller.getAttribute("data-kozmos-scrollbar"),
                  scrollbarWidth: style.scrollbarWidth,
                  endGap:
                    panel.getBoundingClientRect().bottom -
                    parseFloat(getComputedStyle(panel).borderBottomWidth) -
                    first.getBoundingClientRect().bottom,
                  first: first.getBoundingClientRect().top,
                  top: panel.getBoundingClientRect().top + panel.clientTop,
                  headerBottom: header?.getBoundingClientRect().bottom,
                  height: panel.getBoundingClientRect().height,
                  scrollHeight: scroller.scrollHeight,
                  clientHeight: scroller.clientHeight,
                };
              });
              // A details card's first is its close, in the panel's corner,
              // 8 from the top as from the side (decision 316). Under a
              // header the corner is not the card's.
              near(
                boxes.first - (boxes.headerBottom ?? boxes.top),
                details && !header ? 8 : 16,
                JSON.stringify(config),
              );
              // Decision 75 (GAP-138/139): a sheet draws no lasting
              // scrollbar; beside the map the thin Kozmos one.
              assert.equal(
                boxes.scrollbar,
                side ? "thin" : "hidden",
                `${JSON.stringify(config)}: the scroller's scrollbar`,
              );
              if (!side)
                assert.equal(
                  boxes.scrollbarWidth,
                  "none",
                  `${JSON.stringify(config)}: a sheet's scrollbar is drawn`,
                );
              if (!details && !long) {
                // GAP-085: the content ends 16 above the panel's edge, as it
                // starts 16 below its top.
                near(boxes.endGap, 16, `${JSON.stringify(config)}: end gap`);
                const top = 16;
                const bottom = 16;
                const headerHeight = header
                  ? 44 + 16 + (grip && !side ? 4 : 0)
                  : 0;
                near(
                  boxes.height,
                  300 + top + bottom + headerHeight + 2,
                  "content-fit includes shell spacing",
                );
                near(
                  boxes.scrollHeight,
                  boxes.clientHeight,
                  "fitted content is neither clipped nor padded twice",
                );
              }
              if (long) {
                assert.ok(
                  boxes.scrollHeight > boxes.clientHeight,
                  "long content remains scrollable",
                );
                await page
                  .locator("[data-kozmos-scroller]")
                  .evaluate((node) => {
                    node.scrollTop = 100;
                  });
                await settleLayout(page);
                assert.ok(
                  await page
                    .locator("[data-kozmos-scroller]")
                    .evaluate((node) => node.scrollTop > 0),
                );
                if (header)
                  near(
                    await page
                      .locator("[data-spacing-header]")
                      .evaluate((node) => node.getBoundingClientRect().bottom),
                    boxes.headerBottom,
                    "header remains fixed during content scrolling",
                  );
              }
              console.log("PASS P02 spacing", JSON.stringify(config));
            }
  // GAP-546: a details card ends 16 above the panel's edge, or its own,
  // whatever its last row is. With no actions and no body that is its level
  // line or its description, which stood on the edge, a quick action's empty
  // live regions after it or not. A sheet has a least height, so there it is
  // 16 or more.
  for (const ends of ["location", "favourite", "description", "actions"])
    for (const place of ["side", "sheet", "inline", "panel"])
      for (const rtl of [false, true]) {
        const card = place === "inline" || place === "panel";
        const config = {
          side: place === "side",
          header: false,
          grip: place === "sheet",
          long: false,
          rtl,
          details: true,
          ends,
          ...(card && { card: place }),
        };
        await page.evaluate(
          (config) => window.renderPanelSpacing(config),
          config,
        );
        await page.locator("article").waitFor();
        await settleLayout(page);
        const gap = await page.evaluate((card) => {
          const article = document.querySelector("article");
          const box = card ? article : document.querySelector("aside");
          const drawn = [
            ...article.querySelectorAll(
              ".kozmos-poi-location p, .kozmos-poi-intro, .kozmos-poi-action",
            ),
          ].map(
            // Its last line, not its box: the padding under it is what is read.
            (node) =>
              node.getBoundingClientRect().bottom -
              (node.matches("button")
                ? 0
                : parseFloat(getComputedStyle(node).paddingBottom)),
          );
          return (
            box.getBoundingClientRect().bottom -
            parseFloat(getComputedStyle(box).borderBottomWidth) -
            Math.max(...drawn)
          );
        }, card);
        near(
          place === "sheet" ? Math.min(gap, 16) : gap,
          16,
          `${JSON.stringify(config)}: the card's end gap`,
        );
        console.log("PASS GAP-546 details end", JSON.stringify(config));
      }
  // Keep the same shell mounted: changing content must shrink the fitted
  // panel again, not retain the previous scroller's allocated height.
  for (const header of [false, true]) {
    const config = {
      instance: `resize-${header}`,
      side: false,
      header,
      grip: true,
      long: true,
      rtl: false,
      details: false,
    };
    await page.evaluate((config) => window.renderPanelSpacing(config), config);
    await settleLayout(page);
    await page.evaluate(
      (config) => window.renderPanelSpacing({ ...config, long: false }),
      config,
    );
    await settleLayout(page);
    near(
      await page
        .locator("aside")
        .evaluate((node) => node.getBoundingClientRect().height),
      header ? 398 : 334,
      "mounted fitted panel shrinks when content changes",
    );
  }
  // GAP-085: a part that ends with padding of its own gives the shell's 16
  // back, so the category browser's last row ends 16 above the panel's edge,
  // as SwiftUI's and Compose's do, not 32.
  for (const side of [false, true]) {
    const config = {
      side,
      header: false,
      grip: false,
      long: false,
      rtl: false,
      details: false,
      browse: true,
    };
    await page.evaluate((config) => window.renderPanelSpacing(config), config);
    await page.getByRole("complementary").waitFor();
    await settleLayout(page);
    const end = await page.evaluate(() => {
      const panel = document.querySelector("aside");
      const tiles = panel.querySelectorAll(".kozmos-browse-categories li");
      const last = tiles[tiles.length - 1];
      return (
        panel.getBoundingClientRect().bottom -
        parseFloat(getComputedStyle(panel).borderBottomWidth) -
        last.getBoundingClientRect().bottom
      );
    });
    near(end, 16, `the category browser's end gap, ${side ? "side" : "sheet"}`);
  }
  console.log(
    "PASS GAP-085 the category browser ends 16 above the panel's edge",
  );
  // GAP-121: the assistant's header tops its own 12 up to what the shell
  // leaves, rather than adding to it, so its close button sits where a panel
  // header's search field does: under a grip (the grip's row and its 4px
  // clearance), in a gripless sheet and in a side panel. Outside a shell it
  // keeps its 12.
  //
  // Each is read once the panel has come to rest, not three frames on. The
  // shell lays its panel out again after it measures what it holds, and not
  // always on a frame: its root's style changing re-measures it too. In a
  // sheet fitted to the assistant, WebKit 26.0 read the content 16px taller
  // than its box at every measurement, so the sheet grew 16px at a time
  // until it reached its largest height, where its fitted and large detents
  // folded into one and the grip went. Three frames read it on the way up,
  // or at the top with no grip: 16 where the search field sat at 20 (CI run
  // 40122692499). The assistant fills its panel, so a fitted sheet has no
  // height to give it; these sheets rest at medium, whose height is the
  // shell's, and the grip each case assumes is checked too.
  const placed = async (config, box, target) => {
    const rest = await readingSettled(
      page.locator("#root"),
      (root, { box, target }) => {
        const frame = root.querySelector(box);
        const node = frame && root.querySelector(target);
        if (!node) return null;
        const rect = frame.getBoundingClientRect();
        return {
          top: node.getBoundingClientRect().top - (rect.top + frame.clientTop),
          height: rect.height,
          grip: Boolean(frame.querySelector(".kozmos-map-sheet-grip")),
        };
      },
      {
        arg: { box, target },
        act: () =>
          page.evaluate((config) => window.renderPanelSpacing(config), config),
        moves: true,
      },
    );
    assert.ok(
      rest.settled,
      `${JSON.stringify(config)}: ${target} ${rest.why}: ${rest.timeline}`,
    );
    return rest.to;
  };
  for (const [side, grip] of [
    [false, true],
    [false, false],
    [true, false],
  ]) {
    const base = {
      side,
      grip,
      medium: !side,
      long: false,
      rtl: false,
      details: false,
    };
    const search = await placed(
      { ...base, header: true },
      "aside",
      "[data-spacing-header]",
    );
    const close = await placed(
      { ...base, header: false, assistant: true },
      "aside",
      'button[aria-label="Close assistant"]',
    );
    for (const [name, at] of [
      ["search field", search],
      ["assistant", close],
    ])
      assert.equal(
        at.grip,
        grip,
        `${JSON.stringify(base)}: the ${name}'s panel ${grip ? "drew no grip" : "drew a grip"} once it came to rest`,
      );
    near(
      close.top,
      search.top,
      `the assistant's header sits where the search field does: ${JSON.stringify(base)}`,
    );
  }
  near(
    (
      await placed(
        {
          standalone: true,
          side: false,
          header: false,
          grip: false,
          long: false,
          rtl: false,
          details: false,
        },
        "[data-standalone]",
        '[data-standalone] button[aria-label="Close assistant"]',
      )
    ).top,
    12,
    "outside a shell the assistant's header keeps its 12",
  );
  console.log(
    "PASS GAP-121 assistant header: grip, gripless and side panels; standalone keeps 12",
  );
  assert.deepEqual(errors, []);
} finally {
  await browser.close();
}
