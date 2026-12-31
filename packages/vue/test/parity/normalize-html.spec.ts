import { describe, expect, it } from "vitest";
import { normalizeHtml } from "./normalize-html";
import { readStoryArgs } from "./story-args";
import path from "node:path";

describe("normalizeHtml settles spelling, never what is drawn", () => {
  const same = (a: string, b: string) =>
    expect(normalizeHtml(a)).toBe(normalizeHtml(b));
  const differ = (a: string, b: string) =>
    expect(normalizeHtml(a)).not.toBe(normalizeHtml(b));

  it("settles attribute order, style spelling and anchors", () => {
    same(
      '<button class="a b" disabled="" style="--x:1;color:red">Go</button>',
      '<!--[--><button style="--x: 1; color: red;" disabled class="a b"><!--[-->Go<!--]--></button><!--]-->',
    );
    same("<p>Go<!-- --> now</p>", "<p>Go now</p>");
  });

  it("keeps every attribute value, a class's order and spacing, and the text exactly", () => {
    differ('<b class="a b"></b>', '<b class="b a"></b>');
    differ('<b class="a  b"></b>', '<b class="a b"></b>');
    differ("<b hidden></b>", '<b hidden="until-found"></b>');
    differ("<b></b>", '<b style=""></b>');
    differ("<b></b>", '<b aria-hidden="true"></b>');
    differ('<b style="a:1;b:2"></b>', '<b style="b:2;a:1"></b>');
    differ("<b>Go</b>", "<b>Stop</b>");
    differ("<b>Go</b>", "<b> Go</b>");
    differ("<b>Go now</b>", "<b>Go  now</b>");
    differ("<b><i></i></b>", "<b></b><i></i>");
  });

  it("compares what refers to what, not how each framework spells an id", () => {
    // React's Tabs and Reka's each generate their own ids.
    same(
      '<button id="radix-_R_0_-trigger-a" aria-controls="radix-_R_0_-content-a"></button><div id="radix-_R_0_-content-a" aria-labelledby="radix-_R_0_-trigger-a"></div>',
      '<button id="reka-tabs-v-1-trigger-a" aria-controls="reka-tabs-v-1-content-a"></button><div id="reka-tabs-v-1-content-a" aria-labelledby="reka-tabs-v-1-trigger-a"></div>',
    );
    // A reference to the wrong element, or to none, still differs.
    differ(
      '<label for="a">A</label><input id="a"><input id="b">',
      '<label for="b">A</label><input id="a"><input id="b">',
    );
    differ(
      '<label for="a">A</label><input id="a">',
      '<label>A</label><input id="a">',
    );
    // An SVG paint's reference, and a fragment link, are references too.
    same(
      '<svg><linearGradient id="r1"></linearGradient><circle fill="url(#r1)"></circle></svg>',
      '<svg><linearGradient id="v-7"></linearGradient><circle fill="url(#v-7)"></circle></svg>',
    );
    same(
      '<a href="#r1">A</a><b id="r1"></b>',
      '<a href="#v-2">A</a><b id="v-2"></b>',
    );
    // A design config's id: its scope's mark, its custom property, and the
    // quoted url() of its filter.
    same(
      '<div style="--kozmos-design-id:kozmos-design-_R_1_;--glass-surface-filter:url(&quot;#kozmos-design-_R_1_-surface&quot;)"><div data-kozmos-design-scope="kozmos-design-_R_1_"></div><filter id="kozmos-design-_R_1_-surface"></filter></div>',
      '<div style="--kozmos-design-id: kozmos-design-v-0; --glass-surface-filter: url(&quot;#kozmos-design-v-0-surface&quot;);"><div data-kozmos-design-scope="kozmos-design-v-0"></div><filter id="kozmos-design-v-0-surface"></filter></div>',
    );
    differ(
      '<div style="--kozmos-design-id:a"><div data-kozmos-design-scope="a"></div></div>',
      '<div style="--kozmos-design-id:a"><div data-kozmos-design-scope="b"></div></div>',
    );
    differ(
      '<div style="--f:url(&quot;#a&quot;)"><filter id="a"></filter></div>',
      '<div style="--f:url(&quot;#b&quot;)"><filter id="a"></filter></div>',
    );
  });

  it("keeps the ids a test supplies, so an app's id that never lands is seen", () => {
    const keep = { keepIds: ["app-id", "app-note"] };
    expect(
      normalizeHtml(
        '<button id="app-id" aria-describedby="app-note"></button>',
        keep,
      ),
    ).not.toBe(
      normalizeHtml('<button id="v-0" aria-describedby="v-1"></button>', keep),
    );
    expect(
      normalizeHtml(
        '<button id="app-id" aria-controls="radix-1"></button><div id="radix-1"></div>',
        keep,
      ),
    ).toBe(
      normalizeHtml(
        '<button id="app-id" aria-controls="reka-9"></button><div id="reka-9"></div>',
        keep,
      ),
    );
  });
});

describe("React's hoisted image preload", () => {
  it("is taken off at the fragment's top only for an image the fragment draws", () => {
    const img = '<div><img src="logo.png" alt=""></div>';
    expect(
      normalizeHtml(`<link as="image" href="logo.png" rel="preload">${img}`),
    ).toBe(normalizeHtml(img));
    // Another image's, or one inside the part, is drawn and compared.
    expect(
      normalizeHtml(`<link as="image" href="other.png" rel="preload">${img}`),
    ).toContain('href="other.png"');
    expect(
      normalizeHtml(
        '<div><link as="image" href="logo.png" rel="preload"><img src="logo.png" alt=""></div>',
      ),
    ).toContain("<link");
  });
});

describe("readStoryArgs reads a stories file's own args", () => {
  it("merges the meta's literal args, skips functions, and lists render stories apart", () => {
    const { stories, rendered } = readStoryArgs(
      path.resolve(
        __dirname,
        "../../../react/src/components/Button/Button.stories.tsx",
      ),
    );
    expect(stories.find((story) => story.name === "Loading")?.args).toEqual({
      isLoading: true,
      children: "Please wait",
    });
    // Subtle draws its Button the width of a form; SubtleEmotions, AI and
    // Emotions lay rows of Buttons out (GAP-200, GAP-532).
    expect(rendered).toEqual(["Subtle", "SubtleEmotions", "AI", "Emotions"]);
  });
});
