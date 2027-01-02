import { expect, type Page } from "@playwright/test";
import { readFileSync } from "node:fs";
import { storyIdProblems } from "../../scripts/vue/coverage.mjs";
import { prepareStillPage } from "./stillness";

// The visual review's drawing of one story in one theme, shared by React's
// Storybook (stories.visual.ts) and Vue's (vue-stories.visual.ts): each
// spec reads its own Storybook's index and serves it on its own port, and
// both draw and compare a story the same way, into the one baselines folder.
// A story opts out with the tag `no-visual`, and says why beside it.
export interface IndexEntry {
  id: string;
  type: string;
  tags?: string[];
}

/**
 * Every story a built Storybook indexes, less those tagged `no-visual`. The
 * two Storybooks' baselines share one folder, named by story id, so only
 * Vue's ids start `vue-` (scripts/vue/coverage.mjs): a story on the wrong
 * side stops the run before anything is drawn.
 */
export function storiesIn(indexFile: string, storybook: "react" | "vue") {
  const index = JSON.parse(readFileSync(indexFile, "utf8")) as {
    entries: Record<string, IndexEntry>;
  };
  const stories = Object.values(index.entries).filter(
    (entry) => entry.type === "story",
  );
  const clashes: string[] = storyIdProblems({
    [storybook]: stories.map((entry) => entry.id),
  });
  if (clashes.length) throw new Error(clashes.join("\n"));
  return stories.filter((entry) => !entry.tags?.includes("no-visual"));
}

// One grey pixel for any image from outside the Storybook.
const outsideImage = Buffer.from(
  "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mN4+P/ffwAJhgPdJDWOdgAAAABJRU5ErkJggg==",
  "base64",
);

// A filled circle on transparent, 48 px, for a taxonomy symbol from Pointr's
// CDN. Kozmos draws those symbols through a CSS mask in the text's colour, so
// the circle shows the slot's size, place and colour — what is Kozmos's — as
// an icon would, where an opaque pixel drew a black square that looked
// broken. The artwork itself is the taxonomy's, not the design system's.
const taxonomySymbol = Buffer.from(
  "iVBORw0KGgoAAAANSUhEUgAAADAAAAAwCAYAAABXAvmHAAAAiElEQVR42u2YwQGAMAgDIfvvjDNYtQR79zckiA8TAQAAAH3kR7q1a2ZuMv3ZfDWaf/Lcaxuo7muQifllPZmYX9ZVDEdG21/Sl5n523OOPKGxAWqzt+INEIAABPhXgAzDv0VOaFqAdCsbZNRkLOkf+w2kS08lo1IsO01U1yLU3PDl8d0oAADAaC6m4BE2HCrOxQAAAABJRU5ErkJggg==",
  "base64",
);

export async function drawStory(
  page: Page,
  baseURL: string | undefined,
  story: IndexEntry,
  theme: "light" | "dark",
) {
  // Full-screen mobile presentations must be captured in a phone viewport,
  // not only inside a narrow component box on a desktop canvas.
  if (story.tags?.includes("viewport-phone")) {
    await page.setViewportSize({ width: 390, height: 844 });
  }
  // Nothing from outside this Storybook. A remote photo becomes one grey
  // pixel, a taxonomy symbol a circle, and anything else is refused —
  // Google Fonts included, so text is drawn in the review's own committed
  // font (tests/visual/fonts), which never updates underneath a baseline.
  // A run then depends on no CDN and no map server.
  await page.route("**/*", (route) => {
    const request = route.request();
    if (baseURL && request.url().startsWith(baseURL)) {
      return route.continue();
    }
    if (request.resourceType() === "image") {
      const symbol = /\/taxonomy\/[^/]+\/symbols\//.test(request.url());
      return route.fulfill({
        contentType: "image/png",
        body: symbol ? taxonomySymbol : outsideImage,
      });
    }
    return route.abort();
  });
  // The clock stands still and chance repeats itself, so a date, a
  // relative time or a shuffled list draws the same every run.
  await page.clock.setFixedTime(new Date("2026-01-15T10:30:00Z"));
  await page.addInitScript(() => {
    let seed = 42;
    Math.random = () => {
      seed = (seed * 16807) % 2147483647;
      return (seed - 1) / 2147483646;
    };
  });

  await prepareStillPage(page);
  await page.goto(
    `/iframe.html?id=${story.id}&viewMode=story&globals=theme:${theme}`,
  );
  // Storybook's own signal that the story is on screen: `sb-show-main` on
  // the body. `#storybook-root` is in iframe.html from the first byte, so
  // waiting for it proved nothing, and network idle only happened to come
  // after the render on a fast machine: a local run under amd64 emulation
  // (12 workers) photographed 356 of 634 stories as Storybook's 52px
  // loading spinner. A story that throws shows the error display instead,
  // and fails here rather than being photographed.
  const shown = await page.waitForFunction(() => {
    const state = document.body.classList;
    if (state.contains("sb-show-errordisplay")) return "the error display";
    if (state.contains("sb-show-nopreview")) return "no preview";
    return state.contains("sb-show-main") &&
      !state.contains("sb-show-preparing-story")
      ? "the story"
      : false;
  });
  expect(await shown.jsonValue(), `${story.id} did not render`).toBe(
    "the story",
  );
  await page.waitForLoadState("networkidle");
  await page.evaluate(() => document.fonts.ready.then(() => undefined));
  // A kiosk's parts are zoomed, so they stand on fractions of a pixel, and
  // Chromium keeps what it painted of one on its way there. For a picture of
  // a page taller than the window it sometimes makes the page 1 by 1 for a
  // moment, which paints it all again: the same kiosk was two pictures, 202
  // pixels apart in a pull request's run (1 Jan 2027). So its window is as
  // large as its page, which no kiosk story's layout asks about, and it is
  // painted again once it stands still.
  const kiosk = await page.evaluate(() => {
    const { scrollWidth: width, scrollHeight: height } =
      document.documentElement;
    return document.querySelector('[data-kozmos-density="kiosk"]')
      ? { width, height }
      : null;
  });
  if (kiosk) {
    await page.setViewportSize(kiosk);
    await page.evaluate(async () => {
      const frames = () =>
        new Promise((done) =>
          requestAnimationFrame(() => requestAnimationFrame(done)),
        );
      const { style } = document.documentElement;
      await frames();
      style.setProperty("will-change", "opacity");
      await frames();
      style.removeProperty("will-change");
      await frames();
    });
  }

  // The drawing, not the page: the union of what paints — text, images,
  // SVG and form controls, boxes with a fill, a border, a shadow or an
  // outline, what a ::before or ::after of theirs paints, and a list's
  // markers — portals included, with a margin. Layout wrappers paint
  // nothing and do not count; a box as large as the viewport is the
  // canvas, not the drawing, though what paints inside it counts. A small
  // part then gets a small baseline, easy to read in a pull request.
  const clip = await page.evaluate(() => {
    const margin = 8;
    const box = {
      left: Infinity,
      top: Infinity,
      right: -Infinity,
      bottom: -Infinity,
    };
    const add = (rect: DOMRect) => {
      if (rect.width < 1 || rect.height < 1) return;
      box.left = Math.min(box.left, rect.left + scrollX);
      box.top = Math.min(box.top, rect.top + scrollY);
      box.right = Math.max(box.right, rect.right + scrollX);
      box.bottom = Math.max(box.bottom, rect.bottom + scrollY);
    };
    const clear = (colour: string) =>
      colour === "transparent" || /rgba\(.*,\s*0\)$/.test(colour);
    const paints = (
      element: Element,
      style: CSSStyleDeclaration,
      ofPseudo = false,
    ) =>
      (!ofPseudo &&
        /^(img|svg|canvas|video|input|textarea|select|iframe)$/i.test(
          element.tagName,
        )) ||
      !clear(style.backgroundColor) ||
      style.backgroundImage !== "none" ||
      style.boxShadow !== "none" ||
      (style.outlineStyle !== "none" && parseFloat(style.outlineWidth) > 0) ||
      ["Top", "Right", "Bottom", "Left"].some(
        (side) =>
          parseFloat(
            style.getPropertyValue(`border-${side.toLowerCase()}-width`),
          ) > 0 &&
          style.getPropertyValue(`border-${side.toLowerCase()}-style`) !==
            "none" &&
          !clear(style.getPropertyValue(`border-${side.toLowerCase()}-color`)),
      );
    // What a pseudo-element paints: the AI button's edge is its ::before,
    // and its picture began inside the button (31 Dec 2026). Placed
    // absolutely in its own element it says where it stands; any other is
    // left to its element.
    const pseudo = (element: Element, name: "::before" | "::after") => {
      const style = getComputedStyle(element, name);
      if (
        /^(none|normal)$/.test(style.content) ||
        style.display === "none" ||
        style.visibility === "hidden" ||
        style.opacity === "0" ||
        style.position !== "absolute" ||
        getComputedStyle(element).position === "static" ||
        !paints(element, style, true)
      )
        return;
      const rect = element.getBoundingClientRect();
      const [left, top, width, height] = [
        style.left,
        style.top,
        style.width,
        style.height,
      ].map(parseFloat);
      if ([left, top, width, height].some((value) => !Number.isFinite(value)))
        return;
      add(
        new DOMRect(
          rect.left + element.clientLeft + left,
          rect.top + element.clientTop + top,
          width,
          height,
        ),
      );
    };
    // Visually hidden: the accessible-only box (Tailwind's sr-only,
    // Radix's VisuallyHidden) is clipped away, and nothing in it is drawn,
    // though its text keeps a full layout box at the box's place. Radix
    // Toast portals such an announcement to the start of the body for a
    // second after a toast opens: counted, it stretched the clip to the
    // page's left edge when measured inside that second and not after,
    // so feedback-toast--open was 1272 or 404 wide by timing (16 Oct
    // 2026, a pull request's run).
    const hidden = new Map<Element, boolean>();
    const clippedAway = (element: Element | null): boolean => {
      if (!element) return false;
      const known = hidden.get(element);
      if (known !== undefined) return known;
      const style = getComputedStyle(element);
      const away =
        (/^(absolute|fixed)$/.test(style.position) &&
          /^rect\(0px,? 0px,? 0px,? 0px\)$/.test(style.clip)) ||
        style.clipPath === "inset(50%)" ||
        clippedAway(element.parentElement);
      hidden.set(element, away);
      return away;
    };
    for (const element of document.body.querySelectorAll("*")) {
      if (element.closest("script, style, noscript, template")) continue;
      if (clippedAway(element)) continue;
      const style = getComputedStyle(element);
      if (
        style.display === "none" ||
        style.visibility === "hidden" ||
        style.opacity === "0"
      )
        continue;
      const rect = element.getBoundingClientRect();
      const canvas = rect.width >= innerWidth && rect.height >= innerHeight;
      if (!canvas && paints(element, style)) add(rect);
      if (canvas) continue;
      pseudo(element, "::before");
      pseudo(element, "::after");
      // A marker outside its item has no box to ask for: it stands in the
      // room its list keeps for it, from the list's edge to the item's.
      if (
        style.display === "list-item" &&
        style.listStyleType !== "none" &&
        style.listStylePosition === "outside" &&
        element.parentElement
      ) {
        const list = element.parentElement.getBoundingClientRect();
        const [from, to] =
          style.direction === "rtl"
            ? [rect.right, list.right]
            : [list.left, rect.left];
        add(new DOMRect(from, rect.top, to - from, rect.height));
      }
    }
    const walker = document.createTreeWalker(
      document.body,
      NodeFilter.SHOW_TEXT,
    );
    const range = document.createRange();
    for (let text = walker.nextNode(); text; text = walker.nextNode()) {
      if (!text.textContent?.trim()) continue;
      const parent = text.parentElement;
      if (!parent || parent.closest("script, style, noscript, template"))
        continue;
      if (clippedAway(parent)) continue;
      range.selectNodeContents(text);
      for (const rect of range.getClientRects()) add(rect);
    }
    const width = document.documentElement.scrollWidth;
    const height = document.documentElement.scrollHeight;
    if (!Number.isFinite(box.left))
      return { x: 0, y: 0, width: 16, height: 16 };
    const x = Math.max(0, Math.floor(box.left) - margin);
    const y = Math.max(0, Math.floor(box.top) - margin);
    return {
      x,
      y,
      width: Math.max(16, Math.min(width, Math.ceil(box.right) + margin) - x),
      height: Math.max(
        16,
        Math.min(height, Math.ceil(box.bottom) + margin) - y,
      ),
    };
  });

  // A taxonomy symbol is Pointr's artwork, drawn through a CSS mask from
  // an outside image. Scaled into its slot it rasterised a pixel or two
  // differently from run to run (a different story and theme each time,
  // measured on 2026-09-27), so its slot is masked like a map: its size
  // and place are compared, its pixels are not.
  await page.evaluate((origin) => {
    for (const element of document.body.querySelectorAll("*")) {
      const style = getComputedStyle(element);
      const image = style.maskImage || style.webkitMaskImage;
      const outside = [...image.matchAll(/url\("?([^")]+)"?\)/g)].some(
        ([, url]) => !new URL(url, location.href).href.startsWith(origin),
      );
      if (outside) element.setAttribute("data-visual-outside-mask", "");
    }
  }, baseURL ?? "");

  await expect(page).toHaveScreenshot(`${story.id}--${theme}.png`, {
    clip,
    fullPage: true,
    // A map draws with WebGL from tiles this run refused; what it would
    // draw is not the design system's, and not reproducible. Nor is an
    // outside symbol's rasterising, above.
    mask: [page.locator("canvas"), page.locator("[data-visual-outside-mask]")],
  });
}
