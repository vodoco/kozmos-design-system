/**
 * Interactions that only a real browser can prove: focus, the keyboard and
 * scrolling, in the built package (packages/react/tests/integration/
 * interactions-host.tsx). Run with ADAPTIVE_BROWSER=firefox or webkit for the
 * other engines, as CI does.
 */
import assert from "node:assert/strict";
import {
  buildReactFixture,
  launchFixtureBrowser,
  settleLayout,
} from "./lib/built-react-fixture.mjs";
import { glideEnded } from "./lib/motion-waits.mjs";

const { code, css } = await buildReactFixture("interactions-host.tsx");
const browser = await launchFixtureBrowser();
const failures = [];

/** One scenario on a fresh page; any page error or React warning fails it. */
async function scenario(name, mount, run, { reducedMotion, viewport } = {}) {
  const page = await browser.newPage({
    viewport: viewport ?? { width: 800, height: 600 },
    reducedMotion: reducedMotion ? "reduce" : "no-preference",
  });
  const errors = [];
  page.on("pageerror", (error) => errors.push(error.message));
  page.on("console", (message) => {
    if (message.type() === "error" || message.type() === "warning")
      errors.push(message.text());
  });
  try {
    await page.setContent(
      `<!doctype html><html lang="en" data-theme="light"><head><title>Interactions</title><style>${css}</style></head><body data-kozmos-root data-theme="light"><div id="fixture"></div></body></html>`,
    );
    await page.addScriptTag({ content: code });
    await page.evaluate(
      (scenario) => window.interactions.mount(scenario),
      mount,
    );
    await settleLayout(page);
    await run(page);
    assert.deepEqual(errors, [], "no page errors or warnings");
    console.log(`PASS ${name}`);
  } catch (error) {
    failures.push(name);
    console.error(`FAIL ${name}\n${error.stack ?? error}`);
  } finally {
    await page.close();
  }
}

/** Where the selected card sits in its scroller, and how far it has moved. */
const selectedCardView = (page) =>
  page.getByTestId("scroller").evaluate((scroller) => {
    const card = scroller.querySelector('[data-poi-id="poi-9"]');
    const box = scroller.getBoundingClientRect();
    const rect = card?.getBoundingClientRect();
    return {
      scrollTop: Math.round(scroller.scrollTop),
      cards: scroller.querySelectorAll("[data-poi-id]").length,
      inView: rect
        ? rect.top >= box.top - 0.5 && rect.bottom <= box.bottom + 0.5
        : false,
    };
  });

/**
 * Runs `act` and waits for the box's glide to end (glideEnded, in
 * lib/motion-waits.mjs), failing with its scrollTop at every change if it has
 * not in 10 s. It waited for ten still frames or three seconds, then measured
 * whatever the box showed: a WebKit that renders nothing for three seconds on
 * a loaded runner would have been measured at its first frame after, mid-glide
 * or not. `moves: false` is for a box that must stay put.
 */
const settledCardView = async (page, act, { moves = true } = {}) => {
  const glide = await glideEnded(page.getByTestId("scroller"), act, {
    card: '[data-poi-id="poi-9"]',
    moves,
  });
  assert.ok(
    glide.settled,
    `10 s on, the result box ${glide.why}: ${glide.timeline}`,
  );
  return { ...(await selectedCardView(page)), timeline: glide.timeline };
};

const call = (page, handle, ...args) =>
  page.evaluate(
    ([handle, args]) => window.interactions[handle](...args),
    [handle, args],
  );

for (const width of [320, 800]) {
  await scenario(
    `GAP-056: result actions at least 44px (${width})`,
    "result-action-targets",
    async (page) => {
      for (const name of ["Go", "Details", "Order ahead"]) {
        const target = page.getByRole("button", { name, exact: true });
        const bounds = await target.boundingBox();
        assert.ok(
          bounds.height >= 44,
          `${name}: ${bounds.height}px, expected at least 44px`,
        );
        assert.ok(
          bounds.width >= 44,
          `${name}: ${bounds.width}px, expected at least 44px`,
        );
      }
      assert.equal(
        await page.getByRole("button", { name: "Order ahead" }).isDisabled(),
        true,
      );
      await page.getByRole("button", { name: "Go", exact: true }).focus();
      await page.keyboard.press("Enter");
      await page.waitForFunction(
        () =>
          document.querySelector('[data-testid="action-received"]')
            .textContent === "navigate",
      );
      await page.getByRole("button", { name: "Details", exact: true }).click();
      await page.waitForFunction(
        () =>
          document.querySelector('[data-testid="action-received"]')
            .textContent === "details",
      );
      await page.evaluate(() => {
        document.documentElement.style.fontSize = "200%";
      });
      for (const name of ["Go", "Details", "Order ahead"]) {
        const bounds = await page
          .getByRole("button", { name, exact: true })
          .boundingBox();
        assert.ok(
          bounds.height >= 88,
          `${name}: action must grow with 200% root text, got ${bounds.height}`,
        );
      }
    },
    { viewport: { width, height: 700 } },
  );
}

// F2: a selection that comes before its results is brought in when they do.
for (const reducedMotion of [true, false]) {
  await scenario(
    `F2: a selection that comes before its results is brought in when they arrive (${reducedMotion ? "reduced motion" : "smooth"})`,
    "late-results",
    async (page) => {
      assert.deepEqual(await selectedCardView(page), {
        scrollTop: 0,
        cards: 0,
        inView: false,
      });

      // A batch without the selected result: nothing to bring in yet.
      await call(page, "deliver", 5);
      await page.waitForFunction(
        () => document.querySelectorAll("[data-poi-id]").length === 5,
      );
      await settleLayout(page);
      assert.equal((await selectedCardView(page)).scrollTop, 0);

      // The batch with it: the list brings it into the box's view.
      const shown = await settledCardView(page, async () => {
        await call(page, "deliver");
        await page.waitForFunction(
          () => document.querySelectorAll("[data-poi-id]").length === 12,
        );
      });
      assert.equal(
        shown.inView,
        true,
        `the selected card is in view once the box's scroll ended: ${shown.timeline}`,
      );
      assert.ok(shown.scrollTop > 0, "the box scrolled to it");

      // The visitor scrolls back up; a new array of the same results must
      // not take them back down.
      await page
        .getByTestId("scroller")
        .evaluate((scroller) => scroller.scrollTo({ top: 0 }));
      await page.waitForFunction(
        () =>
          document.querySelector('[data-testid="scroller"]').scrollTop === 0,
      );
      const rebuilt = await settledCardView(page, () => call(page, "rebuild"), {
        moves: false,
      });
      assert.equal(
        rebuilt.scrollTop,
        0,
        `a new array of the same results moved the list: ${rebuilt.timeline}`,
      );
    },
    { reducedMotion },
  );
}

await scenario(
  "GAP-312: Tab reaches a virtualised tree's first row, with no stop on its scroller",
  "tree-virtual",
  async (page) => {
    await page.getByTestId("before").focus();
    await page.keyboard.press("Tab");
    await settleLayout(page);
    const focused = await page.evaluate(() => ({
      role: document.activeElement?.getAttribute("role"),
      scroller: document.activeElement?.hasAttribute("data-tree-scroller"),
      text: document.activeElement?.textContent?.trim(),
    }));
    assert.deepEqual(
      { role: focused.role, scroller: focused.scroller },
      { role: "treeitem", scroller: false },
      `Tab goes from the button to the first row (focus is on ${JSON.stringify(focused)})`,
    );
    assert.match(focused.text ?? "", /^Row 1\b/);
  },
);
await scenario(
  "F2: turned on later, the list brings in the selection it was told to leave",
  "reveal-later",
  async (page) => {
    await call(page, "deliver");
    await page.waitForFunction(
      () => document.querySelectorAll("[data-poi-id]").length === 12,
    );
    await settleLayout(page);
    assert.equal((await selectedCardView(page)).scrollTop, 0);

    const shown = await settledCardView(page, () => call(page, "reveal", true));
    assert.equal(
      shown.inView,
      true,
      `the selected card is in view once the box's scroll ended: ${shown.timeline}`,
    );
    assert.ok(shown.scrollTop > 0, "the box scrolled to it");
  },
  { reducedMotion: true },
);

// R1: a choice the product holds, from nothing chosen, taken and given back
// from the keyboard.
await scenario(
  "R1: a held choice with nothing chosen is taken and given back from the keyboard",
  "held-choice",
  async (page) => {
    const held = page.getByTestId("held");
    const segment = (name) => page.getByRole("radio", { name, exact: true });
    const checked = async () =>
      Promise.all(
        ["List", "Map"].map((name) =>
          segment(name).getAttribute("aria-checked"),
        ),
      );
    // A key, then the frames a change reported from an effect needs.
    const press = async (key) => {
      await page.keyboard.press(key);
      await settleLayout(page);
    };
    assert.deepEqual(await checked(), ["false", "false"]);

    await segment("List").focus();
    await press("Space");
    assert.equal(await held.textContent(), "list");
    assert.deepEqual(await checked(), ["true", "false"]);

    await press("Space");
    assert.equal(await held.textContent(), "nothing");
    assert.deepEqual(
      await checked(),
      ["false", "false"],
      "the segment stayed pressed after the choice was given back",
    );

    // Choosing again after giving it back.
    await press("ArrowRight");
    await press("Space");
    assert.equal(await held.textContent(), "map");
    assert.deepEqual(await checked(), ["false", "true"]);
    await press("Space");
    assert.equal(await held.textContent(), "nothing");
    assert.deepEqual(await checked(), ["false", "false"]);
  },
);

// 0.5.0's contract: a wrapper that forwards an undefined `value` leaves the
// choice to the control, and a press shows.
await scenario(
  "SegmentedControl: a wrapper forwarding an undefined value keeps its own choice, as in 0.5.0",
  "forwarded-toggle",
  async (page) => {
    const segment = (name) => page.getByRole("radio", { name, exact: true });
    const checked = async () =>
      Promise.all(
        ["List", "Map"].map((name) =>
          segment(name).getAttribute("aria-checked"),
        ),
      );
    await segment("Map").click();
    await settleLayout(page);
    assert.deepEqual(
      await checked(),
      ["false", "true"],
      "the press did nothing visible",
    );
    await segment("List").focus();
    await page.keyboard.press("Space");
    await settleLayout(page);
    assert.deepEqual(await checked(), ["true", "false"]);
  },
);

// R2: Escape with the product's own key handler, and a part inside that
// handles Escape itself.
await scenario(
  "R2: Escape runs the product's handler, respects a handled Escape, and closes",
  "assistant-escape",
  async (page) => {
    const panel = page.getByRole("region", { name: "Assistant" });
    const draft = page.getByRole("textbox", { name: "Draft" });
    const keys = page.getByTestId("keys");
    const press = async (key) => {
      await page.keyboard.press(key);
      await settleLayout(page);
    };
    await draft.focus();

    // The product keeps Escape for itself: the panel stays.
    await call(page, "keepEscape", true);
    await settleLayout(page);
    await press("Escape");
    assert.equal(await panel.count(), 1, "the product kept Escape");
    await call(page, "keepEscape", false);
    await settleLayout(page);

    // Other keys never close it.
    await press("x");
    await press("Enter");
    assert.equal(await panel.count(), 1);
    assert.equal(await draft.inputValue(), "x");

    // The draft clears itself on Escape and says so: the panel stays.
    await press("Escape");
    assert.equal(await draft.inputValue(), "");
    assert.equal(await panel.count(), 1, "the draft handled that Escape");

    // Nothing left to handle: Escape closes the panel, after the product's
    // handler has seen it.
    await press("Escape");
    assert.equal(
      await panel.count(),
      0,
      "Escape did not close the panel beside the product's handler",
    );
    assert.equal(
      await keys.textContent(),
      "Escape x Enter Escape Escape",
      "the product's handler saw every key",
    );
  },
);

// GAP-93: what the assistant covers is out of reach while it is open.

/** Where focus is: its name, and whether it is in the frame, in the panel. */
const focusIn = (page) =>
  page.evaluate(() => {
    const active = document.activeElement;
    const frame = document.querySelector('[data-testid="frame"]');
    const panel = document.querySelector('[role="region"]');
    const labelledBy = active?.getAttribute("aria-labelledby");
    const body = !active || active === document.body;
    return {
      // The page itself has no name: its text is not a control's.
      name: body
        ? null
        : (active.getAttribute("aria-label") ??
          (labelledBy
            ? document.getElementById(labelledBy)?.textContent?.trim()
            : active.textContent?.trim()) ??
          null),
      body,
      inFrame: Boolean(frame?.contains(active)),
      inPanel: Boolean(panel?.contains(active)),
    };
  });

/** Ask a control for focus directly, and say whether it took it. */
const takesFocus = (page, name) =>
  page.getByRole("button", { name, exact: true }).evaluate((button) => {
    button.focus();
    return document.activeElement === button;
  });

/** Open the assistant from its button, from the keyboard. */
async function openAssistant(page) {
  await page.getByRole("button", { name: "Ask the assistant" }).focus();
  await page.keyboard.press("Enter");
  await settleLayout(page);
  assert.equal(
    (await focusIn(page)).name,
    "Assistant",
    "the panel took focus as the visitor opened it (decision 16)",
  );
}

await scenario(
  "GAP-93: over its frame, the assistant keeps the keyboard out of what it covers, and gives it back",
  "assistant-cover",
  async (page) => {
    await openAssistant(page);

    // Stepping back out of the panel leaves the frame, for the toolbar
    // before it, instead of landing on a tile under the panel.
    await page.keyboard.press("Shift+Tab");
    const back = await focusIn(page);
    assert.equal(
      back.inFrame && !back.inPanel,
      false,
      `Shift+Tab landed under the panel, on "${back.name}"`,
    );
    assert.equal(back.name, "Toolbar");

    // Nothing under it takes focus, even asked directly; the page beyond the
    // frame is left alone.
    assert.equal(await takesFocus(page, "Shops"), false, "a covered tile");
    assert.equal(await takesFocus(page, "Ask the assistant"), false);
    assert.equal(await takesFocus(page, "After the frame"), true);
    assert.equal(await takesFocus(page, "Toolbar"), true);

    // Forward from the toolbar goes straight into the panel.
    await page.keyboard.press("Tab");
    assert.equal((await focusIn(page)).inPanel, true, "Tab into the panel");

    // Closed, it gives everything back and hands focus to its button.
    await page.keyboard.press("Escape");
    await settleLayout(page);
    assert.equal(await page.getByRole("region").count(), 0, "closed");
    assert.equal((await focusIn(page)).name, "Ask the assistant");
    assert.equal(
      await page.evaluate(() => document.querySelectorAll("[inert]").length),
      0,
      "inert left behind",
    );
    await page.keyboard.press("Tab");
    assert.equal((await focusIn(page)).name, "Shops", "the tiles are back");
  },
);

await scenario(
  "GAP-93: the product's onCloseAutoFocus can put focus on what the panel covered",
  "assistant-cover-focus-under",
  async (page) => {
    await openAssistant(page);
    await page.keyboard.press("Escape");
    await settleLayout(page);
    assert.equal((await focusIn(page)).name, "Shops");
  },
);

await scenario(
  "GAP-93: mounted open, it covers what is under it and takes no focus (decision 16)",
  "assistant-cover-mounted-open",
  async (page) => {
    assert.equal((await focusIn(page)).body, true, "focus stayed on the page");
    assert.equal(await takesFocus(page, "Shops"), false, "a covered tile");
    assert.equal(await takesFocus(page, "Toolbar"), true);
  },
);

for (const placement of ["side", "flow"]) {
  await scenario(
    `GAP-93: ${placement === "side" ? "over half its frame" : "in flow"}, it covers nothing, and nothing changes`,
    `assistant-${placement}`,
    async (page) => {
      await openAssistant(page);
      assert.equal(
        await page.evaluate(() => document.querySelectorAll("[inert]").length),
        0,
      );
      await page.keyboard.press("Shift+Tab");
      assert.equal((await focusIn(page)).name, "Offices");
      assert.equal(await takesFocus(page, "Shops"), true);
    },
  );
}

await scenario(
  "GAP-93: fixed over the whole page, it covers the page and keeps its own menu in reach",
  "assistant-fixed",
  async (page) => {
    await openAssistant(page);
    assert.equal(
      await takesFocus(page, "Toolbar"),
      false,
      "the page under a panel that covers it",
    );
    assert.equal(await takesFocus(page, "After the frame"), false);
    assert.equal(await takesFocus(page, "Shops"), false);

    // A menu opened from inside the panel draws in the page's portal.
    await page.getByRole("button", { name: "Suggestions" }).focus();
    await page.keyboard.press("Enter");
    const item = page.getByRole("menuitem", { name: "Nearest restroom" });
    await item.waitFor();
    await settleLayout(page);
    assert.equal(
      await item.evaluate((node) => node.closest("[inert]") === null),
      true,
      "the panel's own menu was made inert",
    );
    assert.equal(
      await item.evaluate((node) => {
        node.focus();
        return document.activeElement === node;
      }),
      true,
      "the panel's own menu takes focus",
    );
    await page.keyboard.press("Escape");
    await settleLayout(page);
  },
);

// B1: 0.5.0's contract, for a panel given no `open`: mounting it opens it.
await scenario(
  "B1: a panel mounted to open it, with no open, takes focus and hands it back as it unmounts",
  "assistant-mount-to-open",
  async (page) => {
    const ask = page.getByRole("button", { name: "Ask the assistant" });
    await ask.focus();
    await page.keyboard.press("Enter");
    await settleLayout(page);
    assert.equal(
      await page.evaluate(
        () => document.activeElement?.getAttribute("role") ?? null,
      ),
      "region",
      "the mounted panel did not take focus as it opened",
    );
    // Covered by the panel, the button is out of reach meanwhile (GAP-93).
    assert.equal(await takesFocus(page, "Ask the assistant"), false);

    await page.keyboard.press("Escape");
    await settleLayout(page);
    assert.equal(await page.getByRole("region").count(), 0, "unmounted");
    assert.equal((await focusIn(page)).name, "Ask the assistant");
  },
);

// Fix 3 of 0.6.0: a live region by its role alone, as MapStatusPill is,
// keeps speaking under the open assistant.
await scenario(
  "GAP-93: a map status under the open assistant stays in the accessibility tree",
  "assistant-cover",
  async (page) => {
    await openAssistant(page);
    assert.equal(await takesFocus(page, "Shops"), false, "a covered tile");
    const pill = page.getByRole("status").filter({ hasText: "Turn back" });
    assert.equal(await pill.count(), 1, "the pill is drawn");
    assert.equal(
      await pill.evaluate((node) => node.closest("[inert]") === null),
      true,
      "the pill's status was made inert",
    );
    // Chromium can show its own accessibility tree: the status is in it.
    if (browser.browserType().name() === "chromium") {
      const cdp = await page.context().newCDPSession(page);
      const { nodes } = await cdp.send("Accessibility.getFullAXTree");
      const statuses = nodes.filter((node) => node.role?.value === "status");
      assert.ok(statuses.length > 0, "no status in the accessibility tree");
      assert.deepEqual(
        statuses
          .filter((node) => node.ignored)
          .map((node) => (node.ignoredReasons ?? []).map((r) => r.name)),
        [],
        "the status is left out of the accessibility tree",
      );
    }
  },
);

// Fix 2 of 0.6.0: what the assistant covers follows the layout while it is
// open. A media query lays it over the frame below 700px, and beside the
// search from 700px.
await scenario(
  "GAP-93: covering, then beside the search as the layout changes, it gives the search back to the pointer and the keyboard",
  "assistant-responsive",
  async (page) => {
    await openAssistant(page);
    assert.equal(await takesFocus(page, "Shops"), false, "a covered tile");

    await page.setViewportSize({ width: 900, height: 800 });
    await settleLayout(page);
    assert.equal(
      await takesFocus(page, "Shops"),
      true,
      "the tile beside the panel stayed out of reach",
    );
    const tile = await page
      .getByRole("button", { name: "Shops", exact: true })
      .boundingBox();
    await page.mouse.click(tile.x + tile.width / 2, tile.y + tile.height / 2);
    await settleLayout(page);
    assert.equal(
      await page.getByTestId("presses").textContent(),
      "1",
      "a press on the tile beside the panel did nothing",
    );
  },
  { viewport: { width: 390, height: 800 } },
);

await scenario(
  "GAP-93: beside the search, then covering it as the layout changes, it keeps the keyboard out and takes focus from what it covered",
  "assistant-responsive",
  async (page) => {
    await openAssistant(page);
    // Beside the panel, the visitor goes back to a tile.
    assert.equal(await takesFocus(page, "Shops"), true);

    await page.setViewportSize({ width: 390, height: 800 });
    await settleLayout(page);
    assert.equal(
      (await focusIn(page)).name,
      "Assistant",
      "focus stayed on the tile the panel now covers",
    );
    assert.equal(await takesFocus(page, "Shops"), false, "a covered tile");
    await page.getByRole("textbox", { name: "Ask" }).focus();
    for (let step = 0; step < 3; step += 1) {
      await page.keyboard.press("Shift+Tab");
      const at = await focusIn(page);
      assert.equal(
        at.inFrame && !at.inPanel,
        false,
        `Shift+Tab landed under the panel, on "${at.name}"`,
      );
    }
  },
  { viewport: { width: 900, height: 800 } },
);

// The responsive cover must not take focus from its own input, or from
// controls the inert policy intentionally leaves reachable.
for (const [role, name] of [
  ["textbox", "Ask"],
  ["button", "Portal control"],
  ["button", "Live region control"],
  ["button", "Outside frame"],
]) {
  await scenario(
    `GAP-93: covering the frame preserves focus on ${name}`,
    "assistant-responsive-reachable",
    async (page) => {
      await openAssistant(page);
      const control = page.getByRole(role, { name, exact: true });
      await control.focus();
      await page.setViewportSize({ width: 390, height: 800 });
      await settleLayout(page);
      assert.equal(
        await control.evaluate((node) => document.activeElement === node),
        true,
        `the covering panel took focus from the still-reachable ${name}`,
      );
      assert.equal(
        await control.evaluate((node) => node.closest("[inert]") === null),
        true,
        `${name} became inert`,
      );
      assert.equal(await takesFocus(page, "Shops"), false, "a covered tile");
    },
    { viewport: { width: 900, height: 800 } },
  );
}

// Fix 4 of 0.6.0: the shell's panel no longer captures a product's own
// container queries; only the hosted details card is a size container.
await scenario(
  "Containers: in the shell's panel, a product's unnamed query and cqi read the product's own container; only the details card is one",
  "shell-product-container",
  async (page) => {
    const read = await page.evaluate(() => {
      const note = document.querySelector('[data-testid="product-note"]');
      const scroller = note.closest("[data-kozmos-scroller]");
      const hosted = document.querySelector('[data-testid="hosted-details"]');
      const alone = document.querySelector(
        '[data-testid="standalone-details"]',
      );
      const style = (node) => getComputedStyle(node);
      const contentWidth = (node) => {
        const s = style(node);
        return (
          node.clientWidth -
          parseFloat(s.paddingLeft) -
          parseFloat(s.paddingRight)
        );
      };
      return {
        noteColour: style(note).color,
        noteWidth: Math.round(note.getBoundingClientRect().width),
        scrollerContainer: style(scroller).containerType,
        scrollerWidth: Math.round(contentWidth(scroller)),
        hostedContainer: style(hosted).containerType,
        hostedWidth: Math.round(hosted.getBoundingClientRect().width),
        aloneContainer: style(alone).containerType,
        aloneWidth: Math.round(alone.getBoundingClientRect().width),
      };
    });
    assert.equal(
      read.noteColour,
      "rgb(255, 0, 0)",
      `a product's unnamed @container query read a ${read.scrollerWidth}px box, not its own 1000px container`,
    );
    assert.equal(
      read.noteWidth,
      500,
      "50cqi of the product's 1000px container",
    );
    assert.equal(read.scrollerContainer, "normal", "the panel is a container");
    // The hosted card is the container its header reads (decision 51), and
    // fills the panel's content box, which is what that header measured.
    assert.equal(read.hostedContainer, "inline-size");
    assert.equal(read.hostedWidth, read.scrollerWidth);
    // On its own, in a box that shrinks to fit, it is no container and does
    // not collapse.
    assert.equal(read.aloneContainer, "normal");
    assert.ok(
      read.aloneWidth > 200,
      `the lone card collapsed to ${read.aloneWidth}px`,
    );
    // A container of inline size only is no containing block: a fixed part
    // inside the card still places against the viewport.
    const fixed = await page.evaluate(() => {
      const part = document.createElement("div");
      part.style.cssText =
        "position: fixed; top: 0; left: 0; width: 10px; height: 10px;";
      document.querySelector('[data-testid="hosted-details"]').append(part);
      const { top, left } = part.getBoundingClientRect();
      part.remove();
      return { top: Math.round(top), left: Math.round(left) };
    });
    assert.deepEqual(
      fixed,
      { top: 0, left: 0 },
      "a fixed part placed against the card",
    );
  },
  { viewport: { width: 1000, height: 1400 } },
);

// R3: clearing every choice from the keyboard hands focus to the field.
for (const key of ["Enter", "Space"]) {
  await scenario(
    `R3: clearing every choice with ${key} hands focus to the field, its list closed`,
    "multi-select",
    async (page) => {
      const field = page.getByRole("combobox", { name: "Tools" });
      const press = async (keys) => {
        await page.keyboard.press(keys);
        await settleLayout(page);
      };
      // From the field, as a keyboard comes: Tab on to the clear button. The
      // list the field opened stays open past it, as before.
      await field.focus();
      await settleLayout(page);
      await press("Tab");
      assert.equal(
        await page.evaluate(() =>
          document.activeElement?.getAttribute("aria-label"),
        ),
        "Clear selected options",
      );

      await press(key);
      const after = await page.evaluate(() => ({
        role: document.activeElement?.getAttribute("role"),
        body: document.activeElement === document.body,
        chips: document.querySelectorAll('[aria-label^="Remove "]').length,
      }));
      assert.equal(after.chips, 0, "the choices were cleared");
      assert.equal(after.body, false, "focus fell to the page");
      assert.equal(after.role, "combobox", "focus is in the field");
      assert.equal(await field.getAttribute("aria-expanded"), "false");
      assert.equal(await page.getByRole("listbox").count(), 0);

      // Typing goes on at once, and a choice can be made again.
      await page.keyboard.type("lay");
      await settleLayout(page);
      assert.equal(await field.inputValue(), "lay");
      assert.equal(await page.getByRole("listbox").count(), 1);
      await press("Enter");
      assert.equal(
        await page.getByRole("button", { name: "Remove Layers" }).count(),
        1,
      );
    },
  );
}

await browser.close();
if (failures.length) {
  console.error(`\n${failures.length} interaction check(s) failed.`);
  process.exit(1);
}
