// @vitest-environment jsdom
import path from "node:path";
import {
  afterAll,
  afterEach,
  beforeAll,
  describe,
  expect,
  it,
  vi,
} from "vitest";
import * as React from "react";
import { act } from "react";
import { createRoot } from "react-dom/client";
import { createApp, h, nextTick, type Component } from "vue";
import { ThemeProvider } from "../../../react/src/components/ThemeProvider/ThemeProvider";
import { KozmosThemeProvider } from "../../src/index";
import { PORTS } from "../ports";
import { normalizeHtml } from "./normalize-html";

/**
 * Each Vue story, as the Vue Storybook draws it, against React's story of
 * the same name, as React's Storybook draws it: the story's own render (or
 * its meta's, or the part drawn from its args), in each framework's theme
 * provider, mounted and normalised, text node by text node. The other parity specs draw
 * what a story shows in both from one description; this holds the stories
 * themselves to each other, so a Vue story set up apart from React's (a
 * template's stray whitespace, a missing parameter) is seen before its
 * Visual Review baseline is. Kbd's InAHint drew " Press … feature. " with
 * the template's spaces, where React's drew "Press … feature.", and its
 * baseline differed from React's at the sentence's end (PR #610).
 *
 * Stories this cannot draw in both are named in NOT_DRAWN, with why, and
 * so are stories Vue writes in a later step, which it lacks until then.
 */
const NOT_DRAWN: Record<string, string> = {
  // Its meta's decorator draws the TooltipProvider React's Tooltip needs,
  // and this check draws no decorator: tooltip.parity.spec.ts draws the
  // story in both, closed and open.
  "Tooltip/Default":
    "React's Tooltip throws outside its meta's TooltipProvider decorator",
  // React's shell hosts a route preview, which Vue draws natively from SDK
  // S6, and a native story never draws a bridged part: Vue's stories are
  // written with that part. adaptive-map-shell.parity.spec.ts draws the
  // glass sheet and hosted parts in both meanwhile.
  "AdaptiveMapShell/SheetWithRoutePreview":
    "React's story hosts RoutePreviewPanel, which Vue draws natively from SDK S6",
  "AdaptiveMapShell/GlassSheetWithRoutePreview":
    "React's story hosts RoutePreviewPanel, which Vue draws natively from SDK S6",
};

/**
 * What Storybook gives a story's render beside its args: the toolbar's
 * globals at their first values (apps/docs/.storybook/preview.tsx's
 * initialGlobals). Link's ExternalRightToLeft reads the theme from them.
 */
const context = (args: Record<string, unknown>) => ({
  args,
  globals: { theme: "light", density: "touch" },
});

type Story = {
  args?: Record<string, unknown>;
  render?: (args: Record<string, unknown>, context: object) => unknown;
  parameters?: { layout?: string };
};
type Meta = Story & { component?: unknown; title?: string };
type StoriesModule = Record<string, unknown> & { default: Meta };

// The core parts' stories, and the Dashboard modules'.
const reactStories = import.meta.glob<StoriesModule>([
  "../../../react/src/components/*/*.stories.tsx",
  "../../../react/src/dashboard/*/*.stories.tsx",
]);
const vueStories = import.meta.glob<StoriesModule>([
  "../../src/components/*/*.stories.ts",
  "../../src/dashboard/*/*.stories.ts",
]);

const storiesOf = (module: StoriesModule) =>
  Object.entries(module).filter(
    ([name, value]) =>
      name !== "default" && typeof value === "object" && value !== null,
  ) as [string, Story][];

/** The story's layout, as Storybook decides it: the story's, the meta's, or padded. */
const layoutOf = (meta: Meta, story: Story) =>
  story.parameters?.layout ?? meta.parameters?.layout ?? "padded";

(
  globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }
).IS_REACT_ACT_ENVIRONMENT = true;
afterEach(() => document.body.replaceChildren());

/**
 * Waits that start within 500 ms are one announcement (GAP-159), and both
 * frameworks' bars count them in the one shared recipe
 * (recipes/progress.ts): each drawing starts on a clock a minute past the
 * last, as Progress's own tests do, so React's waiting bar is not heard as
 * a second bar in the wait Vue's drawing opened.
 */
let clock = 0;
const nextDrawing = () => void (clock += 60_000);
beforeAll(() => vi.spyOn(Date, "now").mockImplementation(() => clock));
// What jsdom lacks, in both: Radix's Slider measures its thumbs with
// ResizeObserver (and KozmosSlider as it does), and an open Select (Select's
// "Option counts, open") scrolls its chosen row into view and watches its
// size. Stand-ins that never report.
beforeAll(() => {
  Element.prototype.scrollIntoView ??= function () {};
  Element.prototype.hasPointerCapture ??= () => false;
  Element.prototype.releasePointerCapture ??= () => {};
  globalThis.ResizeObserver ??= class {
    observe() {}
    unobserve() {}
    disconnect() {}
  } as unknown as typeof ResizeObserver;
});
// An object URL is a new random one each call, so FileUpload's
// ImagePreview would draw its thumbnail at another src in each framework:
// a stand-in names the blob by its file, the same in both.
beforeAll(() => {
  vi.spyOn(URL, "createObjectURL").mockImplementation(
    (blob) => `blob:kozmos/${(blob as File).name ?? "blob"}`,
  );
  vi.spyOn(URL, "revokeObjectURL").mockImplementation(() => {});
});
afterAll(() => vi.restoreAllMocks());

/**
 * What a story drew, mounted: its markup normalised, with each text node
 * kept as the browser lays it out, one node to one ⟦…⟧, and the anchors
 * each framework leaves (comments, Vue's empty text nodes) left out. A
 * server render joins adjacent text, so it cannot see a story that draws
 * React's words in other text nodes, which Chromium lays out differently.
 */
function drawn(mounted: HTMLElement) {
  // A copy: the frameworks' anchors stay in the page they unmount from.
  const host = mounted.cloneNode(true) as HTMLElement;
  const nodes = document.createTreeWalker(host, NodeFilter.SHOW_ALL);
  const text: Text[] = [];
  const gone: Node[] = [];
  for (let node = nodes.nextNode(); node; node = nodes.nextNode())
    if (node.nodeType === Node.COMMENT_NODE) gone.push(node);
    else if (node.nodeType === Node.TEXT_NODE)
      ((node as Text).data ? text : gone).push(node as Text);
  for (const node of gone) node.parentNode?.removeChild(node);
  for (const node of text) node.data = `⟦${node.data}⟧`;
  // SearchBar gives its field `value` whether or not it is given one
  // (AISearchButton's and BrowseCategoriesPanel's stories give it none), and
  // React 18 writes an undefined value as `value=""`, where React 19 and Vue
  // write nothing. A search field's empty default is the same either way.
  for (const field of host.querySelectorAll('input[type=search][value=""]'))
    field.removeAttribute("value");
  // So is a mixed field's (PropertyField's MultiSelection), which says in its
  // placeholder that it holds several: read alike on React 18 alone.
  if (React.version.startsWith("18."))
    for (const field of host.querySelectorAll('input[data-mixed][value=""]'))
      field.removeAttribute("value");
  // jsdom moves a margin's or a padding's longhand to the end of the style
  // whenever it is set, set before or not. Vue sets each declaration again
  // at every patch and React only those that changed, so a style patched
  // once (AdaptiveMapShell's, once it has measured itself) reads in another
  // order here, never in a browser: the longhands go last in both, by name.
  for (const styled of host.querySelectorAll("[style]")) {
    const all = styled.getAttribute("style")!.split(/;\s*/).filter(Boolean);
    const box = all.filter((each) => /^(margin|padding)-/.test(each)).sort();
    if (box.length && !all.some((each) => /^(margin|padding):/.test(each)))
      styled.setAttribute(
        "style",
        [...all.filter((each) => !box.includes(each)), ...box].join("; "),
      );
  }
  // Reka's tooltip trigger marks its element for its hoverable content
  // (`data-grace-area-trigger`), which Radix's does not and no app reads:
  // a story with a tooltip on a native part (ToggleButton's InTooltip)
  // draws alike without it, as overlays.ts's `alike` reads it.
  return normalizeHtml(host.innerHTML, { ignore: ["data-grace-area-trigger"] });
}

const host = () => document.body.appendChild(document.createElement("div"));

async function drawReact(meta: Meta, story: Story) {
  nextDrawing();
  const args = { ...meta.args, ...story.args };
  const render =
    story.render ??
    meta.render ??
    ((all: Record<string, unknown>) =>
      React.createElement(meta.component as React.ElementType, all));
  const Story = () => render(args, context(args)) as React.ReactElement;
  const element = host();
  const root = createRoot(element);
  await act(async () =>
    root.render(
      React.createElement(ThemeProvider, null, React.createElement(Story)),
    ),
  );
  const html = drawn(element);
  act(() => root.unmount());
  return html;
}

async function drawVue(meta: Meta, story: Story) {
  nextDrawing();
  const args = { ...meta.args, ...story.args };
  const render = story.render ?? meta.render!;
  const story_ = render(args, context(args)) as Component;
  const element = host();
  const app = createApp({
    render: () => h(KozmosThemeProvider, null, { default: () => h(story_) }),
  });
  app.mount(element);
  await nextTick();
  // React's passive effects run inside its act. A live region fills in
  // one (NavigationAnnouncer's, BrandLoader's), and Vue's in a timer from
  // onMounted, a task after the region is in the page, as a browser runs
  // React's: read once that task has run.
  await new Promise((resolve) => setTimeout(resolve, 0));
  const html = drawn(element);
  app.unmount();
  return html;
}

/**
 * What a port's stories file says differently from React's: a missing
 * file, a story React lacks or has and Vue does not, another layout, or
 * another drawing, each as `<Vue part>:<what>`.
 */
async function findings(
  port: { vue: string; stories: string },
  vueStoriesFile?: string,
) {
  const part = path.basename(path.dirname(port.stories));
  const reactFile = `../../../react/src/${port.stories}`;
  const vueFile = `../../src/${path.dirname(port.stories)}/${vueStoriesFile ?? `${part}.stories.ts`}`;
  const found: string[] = [];
  if (!reactStories[reactFile] || !vueStories[vueFile])
    return [`${port.vue}:stories file`];
  const react = await reactStories[reactFile]();
  const vue = await vueStories[vueFile]();
  const vueNames = storiesOf(vue).map(([name]) => name);
  const reactNames = storiesOf(react).map(([name]) => name);
  for (const name of vueNames)
    if (!reactNames.includes(name))
      found.push(`${port.vue}:${name} not React's`);
  for (const [name, story] of storiesOf(react)) {
    const own = vue[name] as Story | undefined;
    // A story named in NOT_DRAWN is accepted before it is counted as
    // missing: one this cannot draw in both, or one Vue writes in a later
    // step (AdaptiveMapShell's with a route preview, from SDK S6).
    const notDrawn = `${part}/${name}` in NOT_DRAWN;
    if (!own) {
      if (!notDrawn) found.push(`${port.vue}:${name} missing`);
      continue;
    }
    if (layoutOf(vue.default, own) !== layoutOf(react.default, story))
      found.push(`${port.vue}:${name} layout`);
    if (notDrawn) continue;
    if (
      (await drawVue(vue.default, own)) !==
      (await drawReact(react.default, story))
    )
      found.push(`${port.vue}:${name} drawing`);
  }
  return found;
}

/**
 * Differences in ports made before this check (PR #610), each with what
 * it is. Each is the port's to settle, and an entry that no longer occurs
 * fails, so the list only shrinks. A port made since has none.
 */
const EARLIER: Record<string, string> = {};

/**
 * React's stories files that show a part at work rather than document it
 * ("Examples/…"), beside the part's own, by the Vue part they show: no
 * port's `stories` names them.
 */
const EXAMPLES = [
  {
    vue: "KozmosPOIDetailPanel",
    stories: "components/POIDetailPanel/POIDetailExamples.stories.tsx",
    file: "POIDetailExamples.stories.ts",
  },
];

describe("each Vue story draws what React's story of its name draws", () => {
  for (const example of EXAMPLES)
    it(`${example.file}: React's stories, by name and layout, each drawn alike`, async () => {
      expect(await findings(example, example.file)).toEqual([]);
    }, 20_000);

  for (const port of PORTS.filter((p) => p.stories))
    it(`${port.vue}: React's stories, by name and layout, each drawn alike`, async () => {
      const found = await findings(port as { vue: string; stories: string });
      const all = `${port.vue}:*` in EARLIER;
      expect(found.filter((finding) => !all && !(finding in EARLIER))).toEqual(
        [],
      );
      const earlier = Object.keys(EARLIER).filter((key) =>
        key.startsWith(`${port.vue}:`),
      );
      // An excused difference that no longer occurs leaves the list.
      expect(
        earlier.filter((key) =>
          key.endsWith(":*") ? !found.length : !found.includes(key),
        ),
      ).toEqual([]);
      // A stories file that draws a bridged part beside a native one
      // loads the bridge, and React, first.
    }, 20_000);

  it("names in NOT_DRAWN only stories that exist", async () => {
    for (const key of Object.keys(NOT_DRAWN)) {
      const [part, name] = key.split("/");
      const file = Object.keys(reactStories).find((path) =>
        path.endsWith(`/${part}/${part}.stories.tsx`),
      )!;
      expect((await reactStories[file]())[name], key).toBeTruthy();
    }
  });

  it("names in EARLIER only ports that exist", () => {
    for (const key of Object.keys(EARLIER))
      expect(
        PORTS.some((port) => key.startsWith(`${port.vue}:`)),
        key,
      ).toBe(true);
  });
});
