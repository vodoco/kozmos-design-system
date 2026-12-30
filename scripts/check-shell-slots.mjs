/**
 * AdaptiveMapShell's status slot and top corners (GAP-123, SDK-UI-002,
 * decision 119), measured in the built package.
 *
 * The status sits between the bottom corners, level with them, and is drawn
 * over the credits, which never move for it or for a control (decision 296).
 * The top corners sit under the top bar at the logical start and end, clear of the panel, and
 * the legacy `controls` column moves below a top corner in its way. Controls
 * may cover the credits, on top and taking the press. Nothing else the shell
 * places may overlap anything it places, in either direction,
 * at a phone (sheet) and a tablet (side panel) width, at the touch and the
 * compact density. The slots are reported in the layout snapshot; the status
 * never moves the camera, and the top corners pad it only with
 * `controlsPadCamera`.
 * A floor list opened in the bottom-end corner stays clear of the top corners
 * and the status. Tab walks the slots as they are drawn, top to bottom. A
 * status comes and goes, so it moves only what it reaches: a tall side panel
 * or controls column clear of it keeps its height. A keyboard's focus in the
 * credits moves the status off them and brings them in front of a control, so
 * it is never on a link nobody sees.
 *
 * Every read is soft: a failure is recorded and the next read runs, so a run
 * against a build without the slots names each read that fails, and the run
 * exits 1 if any did.
 *
 *   pnpm --filter "@kozmos-ds/react..." build
 *   node scripts/check-shell-slots.mjs                # Chromium
 *   ADAPTIVE_BROWSER=webkit node scripts/check-shell-slots.mjs
 *   ADAPTIVE_BROWSER=firefox node scripts/check-shell-slots.mjs
 */
import AxeBuilder from "@axe-core/playwright";
import {
  buildReactFixture,
  launchFixtureBrowser,
  settleLayout,
} from "./lib/built-react-fixture.mjs";

const STATUS = "Calculating step-free route";
// The top corners' region, found whether or not it is drawn.
const TOP_REGION = '[role="region"][aria-label="Map top corner controls"]';
const reads = new Map();
/** Records one read: its name, whether it held, and what was seen if not. */
function read(name, held, detail) {
  const entry = reads.get(name) ?? { pass: 0, fail: 0, first: undefined };
  if (typeof held === "function") {
    // What is absent reads as a failure, not as an exception.
    try {
      held = held();
    } catch {
      held = false;
    }
  }
  if (held) entry.pass++;
  else {
    entry.fail++;
    entry.first ??= detail;
  }
  reads.set(name, entry);
}
const near = (a, b, tolerance = 1) => Math.abs(a - b) <= tolerance;
const overlaps = (a, b) =>
  a.x < b.x + b.width - 0.5 &&
  b.x < a.x + a.width - 0.5 &&
  a.y < b.y + b.height - 0.5 &&
  b.y < a.y + a.height - 0.5;
/** Whether two boxes share a stretch of the inline axis, at whatever height. */
const across = (a, b) => a.x < b.x + b.width - 0.5 && b.x < a.x + a.width - 0.5;
const right = (r) => r.x + r.width;
const bottom = (r) => r.y + r.height;
const centre = (r) => r.x + r.width / 2;

/** Every box the shell places, in page pixels; null for what is absent or not drawn. */
function measure() {
  const visible = (node) => {
    if (!node) return false;
    for (let n = node; n; n = n.parentElement) {
      const style = getComputedStyle(n);
      if (style.display === "none" || style.visibility === "hidden")
        return false;
      // The status slot's way of keeping a status announced but not drawn.
      if (n.hasAttribute("data-kozmos-map-status") && style.clipPath !== "none")
        return false;
    }
    const r = node.getBoundingClientRect();
    return r.width > 0 && r.height > 0;
  };
  const box = (node) => {
    if (!visible(node)) return null;
    const r = node.getBoundingClientRect();
    return { x: r.x, y: r.y, width: r.width, height: r.height };
  };
  const button = (name) =>
    [...document.querySelectorAll("button")].find((b) =>
      (b.getAttribute("aria-label") ?? b.textContent ?? "").startsWith(name),
    );
  const region = (name) =>
    document.querySelector(
      `[role="region"][aria-label="${name}"], section[aria-label="${name}"]`,
    );
  const slot = document.querySelector("[data-kozmos-map-status]");
  // The pill is its own live region, drawn or not.
  const pill =
    slot?.querySelector('[role="status"]') ??
    document.querySelector(".kozmos-map-status-pill");
  const shell = document.querySelector('[data-testid="shell"]');
  return {
    shell: box(shell),
    map: box(document.querySelector('section[aria-label="Map"]')),
    search: box(button("Search")),
    exit: box(button("Exit Main Mall")),
    info: box(button("Info")),
    legacy: box(button("Legacy control")),
    column: box(region("Map controls")),
    stepFree: box(button("Step-free")),
    floors: box(
      document.querySelector('[role="group"][aria-label="Floor selector"]'),
    ),
    zoom: box(document.querySelector(".kozmos-map-controls-group")),
    status: box(pill),
    statusInTree: Boolean(
      pill?.getAttribute("role") === "status" &&
      pill.closest("[data-kozmos-map-status]") &&
      !pill.closest("[aria-hidden='true'], [hidden]") &&
      getComputedStyle(pill).visibility !== "hidden",
    ),
    statusSlot: slot ? { height: slot.getBoundingClientRect().height } : null,
    attribution: box(region("Map attribution")),
    panel: box(document.querySelector('[data-slot="map-shell-panel"]')),
    topRegion: box(region("Map top corner controls")),
    popup: box(document.querySelector('[role="dialog"]')),
    dir: shell ? getComputedStyle(shell).direction : null,
  };
}

const fixture = await buildReactFixture("shell-slots.fixture.tsx");
const browser = await launchFixtureBrowser();
try {
  const context = await browser.newContext({
    viewport: { width: 1200, height: 1000 },
    reducedMotion: "reduce",
  });
  const page = await context.newPage();
  const errors = [];
  page.on("pageerror", (error) => errors.push(error.message));
  await page.setContent('<!doctype html><div id="root"></div>');
  await page.addStyleTag({ content: fixture.css });
  await page.addScriptTag({ content: fixture.code });
  const render = async (config) => {
    await page.evaluate((c) => window.renderShellSlots(c), config);
    await page.getByRole("button", { name: "Map surface" }).waitFor();
    await settleLayout(page);
    await page.waitForFunction(
      () =>
        !document.querySelector('[data-slot="map-shell-panel"][data-settling]'),
    );
    await settleLayout(page);
    return {
      boxes: await page.evaluate(measure),
      layout: await page.evaluate(() => window.shellLayout),
    };
  };

  // ---------------------------------------------------------------- layouts
  const hosts = [
    { name: "phone sheet", width: 390, height: 844, panel: true },
    { name: "phone, no panel", width: 390, height: 844 },
    { name: "tablet side panel", width: 1024, height: 700, panel: true },
    {
      name: "tablet side panel at start",
      width: 1024,
      height: 700,
      panel: true,
      panelPlacement: "start",
    },
    {
      name: "phone sheet, legacy controls",
      width: 390,
      height: 844,
      panel: true,
      legacy: true,
    },
    {
      name: "tablet, legacy controls",
      width: 1024,
      height: 700,
      panel: true,
      legacy: true,
    },
    { name: "phone, no top bar", width: 390, height: 844, topBar: false },
    {
      name: "narrow phone, wrapped top corners",
      width: 340,
      height: 760,
      wideTopEnd: true,
    },
  ];
  const geometry = new Map();
  for (const host of hosts)
    for (const dir of ["ltr", "rtl"])
      for (const density of ["touch", "compact"]) {
        const config = { ...host, dir, density, status: STATUS };
        const label = `${host.name}, ${dir}, ${density}`;
        const rest = (await render({ ...config, status: undefined })).boxes;
        const { boxes: b, layout } = await render(config);
        const onTop = await page.evaluate(() => {
          const credits = document
            .querySelector('section[aria-label="Map attribution"]')
            .getBoundingClientRect();
          const pill = document.querySelector(
            '[data-kozmos-map-status] [role="status"]',
          );
          const over = pill.getBoundingClientRect();
          const top = Math.max(credits.top, over.top);
          const bottom = Math.min(credits.bottom, over.bottom);
          return (
            bottom > top &&
            pill.contains(
              document.elementFromPoint(
                over.left + over.width / 2,
                (top + bottom) / 2,
              ),
            )
          );
        });
        const side = Boolean(host.panel) && b.panel && host.width >= 720;
        const panelOnLeft =
          side &&
          ((host.panelPlacement ?? "end") === "end") === (dir === "rtl");
        const leftEdge =
          side && panelOnLeft ? right(b.panel) + 16 : b.map?.x + 16;
        const rightEdge =
          side && !panelOnLeft ? b.panel.x - 16 : right(b.map ?? b.shell) - 16;
        const rtl = dir === "rtl";

        read(
          "the top corners region holds Exit and Info",
          () => Boolean(b.topRegion && b.exit && b.info),
          { label, b },
        );
        const wrapped = Boolean(host.wideTopEnd);
        read(
          "the top-start corner sits at the inline start, 16 from the edge or the panel",
          () =>
            rtl ? near(right(b.exit), rightEdge) : near(b.exit.x, leftEdge),
          { label, exit: b.exit, leftEdge, rightEdge },
        );
        read(
          "the top-end corner sits at the inline end, or under the start corner when both do not fit",
          () =>
            (rtl ? near(b.info.x, leftEdge) : near(right(b.info), rightEdge)) &&
            (wrapped
              ? near(b.info.y, bottom(b.exit) + 16)
              : near(b.info.y, b.exit.y)),
          { label, info: b.info, exit: b.exit, leftEdge, rightEdge },
        );
        read(
          "the top corners sit 16 under the top bar, or 16 from the map's top",
          () => near(b.exit.y, b.search ? bottom(b.search) + 16 : b.map.y + 16),
          { label, exit: b.exit, search: b.search, map: b.map },
        );
        if (host.legacy)
          read(
            "legacy controls start 16 below the top corners",
            () =>
              near(b.legacy.y, Math.max(bottom(b.exit), bottom(b.info)) + 16),
            { label, legacy: b.legacy, exit: b.exit, info: b.info },
          );
        read(
          "the status is centred on the full map",
          () => near(centre(b.status), centre(b.map)),
          { label, status: b.status, map: b.map },
        );
        read(
          "the status sits level with the bottom corners",
          () =>
            near(bottom(b.status), bottom(b.stepFree)) &&
            near(bottom(b.status), bottom(b.zoom)),
          { label, status: b.status, stepFree: b.stepFree, zoom: b.zoom },
        );
        read(
          "the credits stay at the bottom of the map, centred, where they are without a status",
          () =>
            near(bottom(b.attribution), bottom(b.stepFree)) &&
            near(centre(b.attribution), centre(b.map)) &&
            ["x", "y", "width", "height"].every((key) =>
              near(b.attribution[key], rest.attribution[key], 0.1),
            ),
          { label, attribution: b.attribution, rest: rest.attribution },
        );
        read(
          "the status is drawn over the credits, and takes the press",
          onTop,
          {
            label,
            attribution: b.attribution,
            status: b.status,
          },
        );

        const placed = Object.entries({
          search: b.search,
          exit: b.exit,
          info: b.info,
          legacy: b.legacy,
          status: b.status,
          attribution: b.attribution,
          stepFree: b.stepFree,
          floors: b.floors,
          zoom: b.zoom,
          panel: b.panel,
        }).filter(([, r]) => r);
        // The credits lie under whatever a narrow map stands over them, but
        // the top bar and the panel leave them their row.
        const over = ["search", "panel"];
        const clashes = [];
        for (let i = 0; i < placed.length; i++)
          for (let j = i + 1; j < placed.length; j++) {
            const pair = [placed[i][0], placed[j][0]];
            if (
              overlaps(placed[i][1], placed[j][1]) &&
              (!pair.includes("attribution") ||
                pair.some((name) => over.includes(name)))
            )
              clashes.push(pair.join(" × "));
          }
        read(
          "nothing the shell places overlaps anything else, but what is over the credits",
          b.status && b.exit && b.info && clashes.length === 0,
          { label, clashes },
        );
        read(
          "the new slots stay inside the map",
          [b.status, b.exit, b.info].every(
            (r) =>
              r &&
              r.x >= b.map.x - 0.5 &&
              r.y >= b.map.y - 0.5 &&
              right(r) <= right(b.map) + 0.5 &&
              bottom(r) <= bottom(b.map) + 0.5,
          ),
          { label, b },
        );

        // The snapshot reports what was drawn, in shell-local pixels.
        const local = (r) =>
          r && {
            x: r.x - b.shell.x,
            y: r.y - b.shell.y,
            w: r.width,
            h: r.height,
          };
        const status = layout?.occlusions.find((o) => o.kind === "status");
        const pill = local(b.status);
        read(
          "the snapshot reports the status's slot, which holds the drawn pill",
          () =>
            near(status.bounds.y, pill.y) &&
            near(status.bounds.height, pill.h) &&
            status.bounds.x <= pill.x + 0.5 &&
            pill.x + pill.w <= status.bounds.x + status.bounds.width + 0.5,
          { label, status, drawn: pill },
        );
        const exit = local(b.exit);
        const info = local(b.info);
        read(
          "the snapshot reports the top corners' region, which holds both",
          () =>
            layout.occlusions.some(
              ({ kind, bounds: o }) =>
                kind === "controls" &&
                near(o.y, Math.min(exit.y, info.y)) &&
                near(
                  o.y + o.height,
                  Math.max(exit.y + exit.h, info.y + info.h),
                ) &&
                [exit, info].every(
                  (r) => o.x <= r.x + 0.5 && r.x + r.w <= o.x + o.width + 0.5,
                ),
            ),
          { label, controls: layout?.occlusions, exit, info },
        );
        geometry.set(`${host.name}, ${dir}, ${density}`, b);
      }

  // Decision 89: the shell's chrome keeps the touch geometry under compact.
  for (const host of hosts)
    for (const dir of ["ltr", "rtl"]) {
      const touch = geometry.get(`${host.name}, ${dir}, touch`);
      const compact = geometry.get(`${host.name}, ${dir}, compact`);
      read(
        "the new slots are placed the same at the touch and the compact density",
        touch.status &&
          ["status", "exit", "info", "attribution"].every(
            (key) =>
              touch[key] &&
              compact[key] &&
              near(touch[key].x, compact[key].x) &&
              near(touch[key].y, compact[key].y) &&
              near(touch[key].width, compact[key].width) &&
              near(touch[key].height, compact[key].height),
          ),
        {
          host: host.name,
          dir,
          differs: Object.keys(touch).filter(
            (key) =>
              JSON.stringify(touch[key]) !== JSON.stringify(compact[key]),
          ),
          touch: touch.status,
          compact: compact.status,
        },
      );
    }

  // ---------------------------------------------------------------- the camera
  for (const dir of ["ltr", "rtl"]) {
    const base = {
      dir,
      density: "touch",
      width: 390,
      height: 844,
      panel: true,
    };
    const without = (await render(base)).layout;
    const shown = await render({ ...base, status: STATUS });
    read(
      "a status shown leaves the camera's insets as they were",
      shown.layout.occlusions.some((o) => o.kind === "status") &&
        JSON.stringify(shown.layout.collisionInsets) ===
          JSON.stringify(without.collisionInsets),
      {
        dir,
        with: shown.layout.collisionInsets,
        without: without.collisionInsets,
      },
    );
    const empty = await render({ ...base, status: "" });
    read(
      "an empty status pill keeps its slot, takes no room and leaves the credits at the bottom",
      empty.boxes.statusSlot &&
        empty.boxes.statusSlot.height === 0 &&
        empty.boxes.statusInTree &&
        !empty.layout.occlusions.some((o) => o.kind === "status") &&
        near(bottom(empty.boxes.attribution), bottom(empty.boxes.stepFree)),
      { dir, empty: empty.boxes },
    );
    const unpadded = await render({ ...base, status: STATUS });
    const padded = await render({ ...base, status: STATUS, padCamera: true });
    const map = padded.layout.mapBounds;
    const cornerBottom = Math.max(
      ...padded.layout.occlusions
        .filter((o) => o.kind === "controls" && o.bounds.y < map.height / 2)
        .map((o) => o.bounds.y + o.bounds.height - map.y),
    );
    read(
      "the top corners pad the camera's top only with controlsPadCamera",
      padded.boxes.exit &&
        near(padded.layout.collisionInsets.top, cornerBottom) &&
        unpadded.layout.collisionInsets.top < cornerBottom - 1,
      {
        dir,
        padded: padded.layout.collisionInsets,
        unpadded: unpadded.layout.collisionInsets,
        cornerBottom,
      },
    );
  }

  // ------------------------------------------------- no middle slot, no room
  for (const dir of ["ltr", "rtl"]) {
    const { boxes: b, layout: l } = await render({
      dir,
      density: "touch",
      width: 360,
      height: 760,
      wideStart: true,
      status: STATUS,
    });
    // GAP-338 (decision 233, 1 Dec): the status never goes over the corners.
    // With no middle slot it is not drawn and still announces. The credits
    // and the corners both stay at the bottom (decision 296).
    read(
      "with no middle slot the status is not drawn over the corners, still announces, and the corners and the credits stay at the bottom",
      !b.status &&
        b.statusInTree &&
        !l.occlusions.some((o) => o.kind === "status") &&
        b.attribution &&
        near(bottom(b.attribution) + 16, bottom(b.map)) &&
        near(bottom(b.stepFree) + 16, bottom(b.map)) &&
        near(bottom(b.zoom) + 16, bottom(b.map)),
      {
        dir,
        status: b.status,
        inTree: b.statusInTree,
        stepFree: b.stepFree,
        zoom: b.zoom,
        attribution: b.attribution,
      },
    );
    // Under a tall sheet the band is shorter than the top corners.
    const full = await render({
      dir,
      density: "touch",
      width: 390,
      height: 600,
      panel: true,
      detent: { fraction: 0.8 },
      status: STATUS,
      brandless: true,
    });
    const f = full.boxes;
    read(
      "with no room above the sheet the status is not drawn, still announces, and pads nothing",
      f.statusSlot &&
        !f.status &&
        f.statusInTree &&
        !full.layout.occlusions.some((o) => o.kind === "status"),
      { dir, f },
    );
    read(
      "with no room above the sheet the top corners leave, and leave no empty landmark",
      (await page
        .getByRole("region", { name: "Map top corner controls", exact: true })
        .count()) === 0 &&
        (await page.locator(TOP_REGION).count()) === 1 &&
        !f.exit,
      { dir, f },
    );
  }

  // ------------------------------------------------------ the floor popup
  for (const dir of ["ltr", "rtl"]) {
    await render({
      dir,
      density: "touch",
      width: 390,
      height: 844,
      floors: 14,
      status: STATUS,
    });
    await page
      .getByRole("group", { name: "Floor selector" })
      .getByRole("button")
      .first()
      .click();
    await page.getByRole("dialog", { name: "Floor selector" }).waitFor();
    await settleLayout(page);
    const b = await page.evaluate(measure);
    read(
      "an opened floor list stays clear of the top corners and the status",
      b.popup &&
        b.exit &&
        b.info &&
        b.status &&
        !overlaps(b.popup, b.exit) &&
        !overlaps(b.popup, b.info) &&
        !overlaps(b.popup, b.status),
      { dir, popup: b.popup, exit: b.exit, info: b.info, status: b.status },
    );
    await page.keyboard.press("Escape");
  }

  // ------------------------------------------------------------- focus order
  // Tab from the top bar walks what is drawn under it, in the order it is
  // drawn: the top corners, then the controls column below them.
  for (const dir of ["ltr", "rtl"])
    for (const width of [390, 1024]) {
      await render({
        dir,
        density: "touch",
        width,
        height: 844,
        panel: true,
        legacy: true,
        status: STATUS,
      });
      await page.getByRole("button", { name: "Search" }).focus();
      const order = [];
      for (let tab = 0; tab < 4; tab++) {
        await page.keyboard.press("Tab");
        order.push(
          await page.evaluate(() => {
            const focused = document.activeElement;
            return (
              focused?.getAttribute("aria-label") ?? focused?.textContent ?? ""
            );
          }),
        );
      }
      read(
        "Tab reaches the top corners before the controls column drawn below them",
        order.join() === "Exit Main Mall,Info,Legacy control,Step-free",
        { dir, width, order },
      );
    }

  // ------------------------------------------- a credit's link under a status
  // A press there is the status's. A keyboard still reaches the link, and the
  // status moves off it for as long as it has the focus. With no room above
  // the credits it leaves the map, and stays announced. Option-Tab in WebKit
  // on a Mac, where Tab passes links by.
  const tabKey =
    browser.browserType().name() === "webkit" && process.platform === "darwin"
      ? "Alt+Tab"
      : "Tab";
  const linkUnderStatus = () => {
    const link = document.querySelector("[data-kozmos-attribution] a");
    const slot = document.querySelector("[data-kozmos-map-status]");
    const l = link.getBoundingClientRect();
    const pill = slot.querySelector('[role="status"]');
    const s = pill.getBoundingClientRect();
    const map = document
      .querySelector('section[aria-label="Map"]')
      .getBoundingClientRect();
    const at = document.elementFromPoint(l.x + l.width / 2, l.y + l.height / 2);
    return {
      focused: document.activeElement === link,
      press: link.contains(at) ? "link" : pill.contains(at) ? "status" : "",
      apart: s.bottom <= l.top + 0.5,
      onMap: s.top >= map.top - 0.5 && s.bottom <= map.bottom + 0.5,
      said: !slot.hidden && getComputedStyle(pill).visibility === "visible",
      link: { y: l.y, bottom: l.bottom },
      status: { y: s.y, bottom: s.bottom },
    };
  };
  for (const dir of ["ltr", "rtl"])
    for (const [room, host] of [
      ["with room above the credits", { width: 390, height: 844 }],
      [
        "with no room above the credits",
        { width: 390, height: 600, detent: { fraction: 0.8 } },
      ],
      ["beside a side panel", { width: 1024, height: 700 }],
    ]) {
      await render({
        dir,
        density: "touch",
        panel: true,
        topStart: false,
        topEnd: false,
        linkedCredits: true,
        status: STATUS,
        ...host,
      });
      const covered = await page.evaluate(linkUnderStatus);
      await page.getByRole("button", { name: "Search" }).focus();
      let focused;
      for (let tab = 0; tab < 12 && !focused?.focused; tab++) {
        await page.keyboard.press(tabKey);
        focused = await page.evaluate(linkUnderStatus);
      }
      await page.keyboard.press(`Shift+${tabKey}`);
      const after = await page.evaluate(linkUnderStatus);
      read(
        "a press on a credit's link under the status is the status's",
        covered.press === "status",
        { dir, room, covered },
      );
      read(
        `a keyboard reaches a credit's link under the status, which moves off it, ${room}`,
        focused.focused &&
          focused.press === "link" &&
          focused.apart &&
          focused.said &&
          focused.onMap === (room !== "with no room above the credits") &&
          focused.link.y === covered.link.y,
        { dir, covered, focused },
      );
      read(
        "the status comes back once the focus leaves the credits",
        !after.focused &&
          JSON.stringify(after.status) === JSON.stringify(covered.status),
        { dir, room, covered, after },
      );
    }

  // ------------------------------------------ a credit's link under a control
  // A corner wide enough to cover the link: a press there is the corner's. A
  // keyboard still reaches the link, drawn in front for as long as it has the
  // focus, and neither moves. What the row leaves empty still takes no press.
  const linkUnderCorner = () => {
    const link = document.querySelector("[data-kozmos-attribution] a");
    const corner = [...document.querySelectorAll("button")].find((button) =>
      button.textContent.includes("Step-free routes only"),
    );
    const l = link.getBoundingClientRect();
    const c = corner.getBoundingClientRect();
    const from = Math.max(l.left, c.left);
    const to = Math.min(l.right, c.right);
    const at = document.elementFromPoint(
      (from + to) / 2,
      (Math.max(l.top, c.top) + Math.min(l.bottom, c.bottom)) / 2,
    );
    const beside = document.elementFromPoint(
      // Over the corner, however wide the font draws the link.
      l.left < (c.left + c.right) / 2 ? to - 4 : c.left + 24,
      l.top - 12,
    );
    return {
      meet: to - from > 20,
      focused: document.activeElement === link,
      press: link.contains(at) ? "link" : corner.contains(at) ? "corner" : "",
      row: corner.contains(beside) ? "corner" : (beside?.tagName ?? ""),
      link: [l.x, l.y, l.width, l.height],
      corner: [c.x, c.y, c.width, c.height],
    };
  };
  for (const dir of ["ltr", "rtl"]) {
    await render({
      dir,
      density: "touch",
      width: 320,
      height: 700,
      topStart: false,
      topEnd: false,
      wideStart: true,
      brandless: true,
      linkedCredits: true,
    });
    const covered = await page.evaluate(linkUnderCorner);
    await page.getByRole("button", { name: "Search" }).focus();
    let focused;
    for (let tab = 0; tab < 12 && !focused?.focused; tab++) {
      await page.keyboard.press(tabKey);
      focused = await page.evaluate(linkUnderCorner);
    }
    read(
      "a press on a credit's link under a corner control is the control's",
      covered.meet && covered.press === "corner",
      { dir, covered },
    );
    read(
      "a keyboard reaches a credit's link under a corner control, drawn in front of it with neither moved",
      focused.focused &&
        focused.press === "link" &&
        focused.row === "corner" &&
        JSON.stringify([focused.link, focused.corner]) ===
          JSON.stringify([covered.link, covered.corner]),
      { dir, covered, focused },
    );
    await page.keyboard.press(`Shift+${tabKey}`);
    const after = await page.evaluate(linkUnderCorner);
    read(
      "the corner control is on top again once the focus leaves the credits",
      !after.focused && after.press === "corner",
      { dir, after },
    );
  }

  // ---------------------------------------- what a status comes and goes past
  for (const dir of ["ltr", "rtl"]) {
    // Wide enough that the status and the credits end short of the panel on
    // one side and of the column on the other.
    const clear = {
      dir,
      density: "touch",
      width: 1180,
      height: 700,
      panel: true,
      tallPanel: true,
      legacy: true,
      legacyCount: 12,
      bottomCorners: false,
    };
    const still = (await render(clear)).boxes;
    const passing = (await render({ ...clear, status: STATUS })).boxes;
    read(
      "a status clear of a tall side panel leaves its height as it was",
      passing.status &&
        still.panel &&
        passing.panel &&
        !across(passing.status, passing.panel) &&
        !across(passing.attribution, passing.panel) &&
        near(passing.panel.height, still.panel.height, 0.5),
      { dir, still: still.panel, passing: passing.panel },
    );
    read(
      "a status clear of a tall controls column leaves its height as it was",
      passing.status &&
        still.column &&
        passing.column &&
        !across(passing.status, passing.column) &&
        !across(passing.attribution, passing.column) &&
        near(passing.column.height, still.column.height, 0.5),
      { dir, still: still.column, passing: passing.column },
    );

    // Beside them, and no taller than the credits it is drawn over, it costs
    // even what it reaches nothing.
    const beside = {
      dir,
      density: "touch",
      width: 900,
      height: 700,
      panel: true,
      tallPanel: true,
      legacy: true,
      legacyCount: 12,
      bottomCorners: false,
    };
    const unmoved = (await render(beside)).boxes;
    const covered = (await render({ ...beside, status: STATUS })).boxes;
    read(
      "a status no taller than the credits leaves what it reaches as it was",
      covered.status &&
        unmoved.panel &&
        covered.panel &&
        across(covered.status, covered.panel) &&
        covered.status.height <= covered.attribution.height &&
        near(covered.panel.height, unmoved.panel.height, 0.5) &&
        near(covered.column.height, unmoved.column.height, 0.5),
      { dir, unmoved, covered },
    );

    // Near enough that they reach it: it still makes room. Credits with no
    // brand are short, so what clears them would not clear a status.
    const { boxes: reached } = await render({
      dir,
      density: "touch",
      width: 1024,
      height: 700,
      panel: true,
      tallPanel: true,
      bottomCorners: false,
      brandless: true,
      status: STATUS,
    });
    read(
      "a status that reaches a tall side panel still clears it",
      reached.status &&
        reached.panel &&
        reached.attribution &&
        across(reached.status, reached.panel) &&
        !overlaps(reached.status, reached.panel) &&
        !overlaps(reached.attribution, reached.panel),
      { dir, reached },
    );
    // The credits widen in place, clear of the panel before and reaching it
    // after, and nothing else resizes to say so.
    const shortStatus = {
      dir,
      density: "touch",
      width: 1100,
      height: 700,
      panel: true,
      tallPanel: true,
      bottomCorners: false,
      brandless: true,
      status: "Done",
    };
    const { boxes: narrow } = await render(shortStatus);
    const { boxes: credited } = await render({
      ...shortStatus,
      wideCredits: true,
    });
    read(
      "wide credits that reach a tall side panel clear it, under a short status",
      credited.status &&
        credited.panel &&
        credited.attribution &&
        !across(narrow.attribution, narrow.panel) &&
        !across(credited.status, credited.panel) &&
        across(credited.attribution, credited.panel) &&
        !overlaps(credited.attribution, credited.panel),
      { dir, narrow, credited },
    );
    const phone = {
      dir,
      density: "touch",
      width: 390,
      height: 844,
      legacy: true,
      legacyCount: 12,
      floors: 0,
    };
    const { boxes: column } = await render({
      ...phone,
      width: 360,
      brandless: true,
      status: "Calculating a step-free route to Gate 12",
    });
    read(
      "a status that reaches a tall controls column still clears it",
      column.status &&
        column.column &&
        column.attribution &&
        across(column.status, column.column) &&
        !overlaps(column.status, column.column) &&
        !overlaps(column.attribution, column.column),
      { dir, column },
    );
    // The column's band may narrow for a status; whether the corners below it
    // fit may not, or a status that wraps beside them could flip them for ever.
    const { boxes: unstatused } = await render(phone);
    const { boxes: statused } = await render({ ...phone, status: STATUS });
    read(
      "a status leaves the bottom corners under a tall controls column as they were",
      statused.status &&
        unstatused.column &&
        Boolean(statused.zoom) === Boolean(unstatused.zoom),
      { dir, unstatused: unstatused.zoom, statused: statused.zoom },
    );
  }

  // ---------------------------------------------- landmarks, state, presses
  await render({
    dir: "ltr",
    density: "touch",
    width: 390,
    height: 844,
    panel: true,
    legacy: true,
    status: STATUS,
  });
  const regions = await new AxeBuilder({ page })
    .withRules(["region"])
    .analyze();
  read(
    "axe's region rule passes with every map slot filled",
    (await page
      .getByRole("region", { name: "Map top corner controls", exact: true })
      .getByRole("button", { name: "Exit Main Mall" })
      .count()) === 1 && regions.violations.length === 0,
    regions.violations.map(({ id, nodes }) => ({
      id,
      targets: nodes.map(({ target }) => target),
    })),
  );
  const exits = await page.evaluate(() => window.exits);
  await page
    .getByRole("button", { name: "Exit Main Mall" })
    .click({
      timeout: 2000,
    })
    .catch(() => undefined);
  read(
    "a press on the top-start corner reaches its control, not the map",
    (await page.evaluate(() => window.exits)) === exits + 1,
    { exits },
  );
  const notifications = await page.evaluate(() => window.shellNotifications);
  await settleLayout(page);
  read(
    "a settled layout with every slot filled does not loop",
    (await page.evaluate(() => window.shellNotifications)) === notifications &&
      (await page.locator(TOP_REGION).count()) === 1,
    { notifications },
  );
  if (errors.length) {
    console.log(`FAIL page errors: ${JSON.stringify(errors)}`);
    process.exitCode = 1;
  }
} finally {
  await browser.close();
}

let failed = 0;
for (const [name, { pass, fail, first }] of reads) {
  if (fail) {
    failed++;
    console.log(`FAIL ${name} (${fail} failed, ${pass} passed)`);
    console.log(`     first: ${JSON.stringify(first)}`.slice(0, 1200));
  } else console.log(`PASS ${name} (${pass})`);
}
console.log(
  failed
    ? `\n${failed} of ${reads.size} shell slot reads failed`
    : `\nAll ${reads.size} shell slot reads passed`,
);
if (failed) process.exitCode = 1;
