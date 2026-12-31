// @vitest-environment jsdom
import { afterEach, describe, expect, it, vi } from "vitest";
import {
  createSSRApp,
  defineComponent,
  h,
  nextTick,
  type Component,
} from "vue";
import { renderToString } from "vue/server-renderer";
import { KozmosThemeProvider } from "../../src/index";
import { useOverlayPage } from "./overlays";

/**
 * Every guidance story (Vue SDK S7), drawn on the server and taken over in
 * the browser: the parts name what they describe with an id each side makes
 * (the rail's), and read the shell, the page's visibility and their own width
 * only once mounted, so the two must agree. A story hydrates with nothing
 * said on the console, and with the server's own elements still in the page.
 */
interface Story {
  args?: Record<string, unknown>;
  render?: (args: Record<string, unknown>) => Component;
}
type Stories = Record<string, Story> & { default: Story };

const files = import.meta.glob<Stories>(
  "../../src/components/{DirectionStep,Itinerary,ManoeuvreCard,RouteProgressRail,RouteSummary,ArrivalPanel}/*.stories.ts",
  { eager: true },
);
const stories = Object.entries(files).flatMap(([file, module]) => {
  const { default: meta, ...named } = module;
  return Object.entries(named).map(([name, story]) => ({
    name: `${file.split("/").at(-1)!.replace(".stories.ts", "")}: ${name}`,
    draw: () => (story.render ?? meta.render)!({ ...meta.args, ...story.args }),
  }));
});

/** A story as an app: drawn on the server, then mounted over what it drew. */
async function hydrate(draw: () => Component) {
  const app = () => {
    // One component for the app's life: one made in the render would be
    // another each time the provider drew again.
    const story = draw();
    return createSSRApp({
      render: () => h(KozmosThemeProvider, null, () => [h(story)]),
    });
  };
  const said: string[] = [];
  const hear = (...words: unknown[]) => void said.push(words.join(" "));
  vi.spyOn(console, "warn").mockImplementation(hear);
  vi.spyOn(console, "error").mockImplementation(hear);
  const box = document.body.appendChild(document.createElement("div"));
  box.innerHTML = await renderToString(app());
  const before = [...box.querySelectorAll("*")];
  const mounted = app();
  mounted.mount(box);
  await nextTick();
  await nextTick();
  const gone = before.filter((each) => !box.contains(each)).length;
  mounted.unmount();
  return { said, drew: before.length, gone };
}

describe("a guidance story hydrates as the server drew it", () => {
  useOverlayPage();
  afterEach(() => vi.restoreAllMocks());

  it("has every guidance story to draw", () => {
    expect(Object.keys(files)).toHaveLength(7);
    expect(stories.length).toBeGreaterThan(60);
  });

  it("says so of a part that draws what only the browser knows", async () => {
    let drawn = 0;
    const { said } = await hydrate(() =>
      defineComponent({ render: () => h("p", `drawn ${++drawn}`) }),
    );
    expect(said.join("\n")).toMatch(/[Hh]ydration/);
  });

  it.each(stories)("$name", async ({ draw }) => {
    const { said, drew, gone } = await hydrate(draw);
    expect(said).toEqual([]);
    expect(drew).toBeGreaterThan(1);
    expect(gone).toBe(0);
  });
});
