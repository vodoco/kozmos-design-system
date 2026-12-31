import path from "node:path";
import { beforeAll, describe, expect, it } from "vitest";
import * as KozmosReact from "@kozmos-ds/react";
import * as KozmosVue from "../../src/index";
import { REACT_EXPORTS, VUE_EXPORTS } from "../entries";
import { PORTS, REACT_SOURCE, type Port } from "../ports";
import { isNode, planOf, reactSides } from "../contract/read-contract";
import { readStoryArgs, type StoryArgs } from "./story-args";
import { normalizeHtml } from "./normalize-html";
import { renderBoth, type Drawn } from "./render";

/**
 * Vue 3 Phase 0, P0.4: every story of a ported part that is drawn from its
 * args, read from React's own stories file, is drawn in both frameworks
 * inside a ThemeProvider, and the two server renders normalise to the same
 * tree (`normalize-html.ts`): the same tags, roles, ARIA, data attributes,
 * classes, styles and text. A story added to React's file is drawn here with
 * no change. A story the reader cannot draw from its args (its own render,
 * or args it cannot read) is named in `ports.ts` with the spec that draws
 * it; `coverage.spec.ts` holds that list.
 *
 * Each part is drawn once more with attributes added, as an app adds them
 * (an id, ARIA, data, a class and a style): they land where React's land,
 * or nowhere when React's takes none. Listeners are not in a server render:
 * `listeners.parity.spec.ts` mounts each part to see where they land.
 */

/**
 * Parts whose server render draws a native KozmosPopoverTrigger, by what
 * tells its button's tag from the part's others (a class of its own, or its
 * name), with the spec that compares it mounted: Reka's
 * trigger writes an id of its own on a server and names its panel only
 * once mounted, where Vue's takes the one off and writes the other
 * (popover.parity.spec.ts's "Default, closed"), so that button's `id` and
 * `aria-controls` are not compared here. Every other attribute of it is.
 */
const SERVER_POPOVER_TRIGGERS: Record<
  string,
  { button: string; spec: string }
> = {
  KozmosTimePicker: {
    button: "kozmos-date-picker-trigger",
    spec: "parity/time-picker.parity.spec.ts",
  },
  KozmosPropertyField: {
    button: 'aria-label="About Capacity"',
    spec: "parity/property-field.parity.spec.ts",
  },
  KozmosOpeningHoursEditor: {
    button: "kozmos-date-picker-trigger",
    spec: "parity/opening-hours-editor.parity.spec.ts",
  },
  KozmosPropertyPicker: {
    button: "kozmos-property-picker-trigger",
    spec: "parity/property-picker.parity.spec.ts",
  },
};

/** A server render with a named popover trigger's button read without its ids. */
const untie = (html: string, button: string | undefined) =>
  button
    ? html.replace(new RegExp(`<button [^>]*${button}[^>]*>`, "g"), (tag) =>
        tag.replace(/ (id|aria-controls)="[^"]*"/g, ""),
      )
    : html;

/**
 * React's style properties that take a bare number; every other number React
 * writes in px, which a Vue app writes itself.
 */
const UNITLESS = new Set([
  "animationIterationCount",
  "aspectRatio",
  "columnCount",
  "flex",
  "flexGrow",
  "flexShrink",
  "fontWeight",
  "gridColumn",
  "gridRow",
  "lineHeight",
  "opacity",
  "order",
  "orphans",
  "scale",
  "widows",
  "zIndex",
  "zoom",
]);
const vueStyle = (style: Record<string, unknown>) =>
  Object.fromEntries(
    Object.entries(style).map(([name, value]) => [
      name,
      typeof value === "number" && value !== 0 && !UNITLESS.has(name)
        ? `${value}px`
        : value,
    ]),
  );

/** React's DOM spelling of an attribute, as Vue writes it. */
const VUE_ATTRIBUTE: Record<string, string> = {
  className: "class",
  htmlFor: "for",
};

/** A sample's args without `children`: the outer part draws the port as its child. */
const withoutChildren = (args: StoryArgs) =>
  Object.fromEntries(
    Object.entries(args).filter(([key]) => key !== "children"),
  ) as StoryArgs;

const lookup = (exports: Record<string, unknown>, name: string) =>
  exports[name];

/** How each port's React props are said in Vue, read as the contract reads them. */
let sayings: Map<
  string,
  { vueName: (react: string) => string; nodes: Set<string> }
>;
beforeAll(() => {
  const side = reactSides();
  sayings = new Map(
    PORTS.map((port) => {
      const reactSide = side(port.react);
      const plan = planOf({
        port,
        vueProps: [],
        vueEmits: [],
        vueSlots: [],
        ...reactSide,
      });
      return [
        port.vue,
        {
          vueName: plan.vueName,
          nodes: new Set(
            reactSide.react
              .filter((m) => isNode(m) && m.name !== "children")
              .map((m) => m.name),
          ),
        },
      ];
    }),
  );
}, 120_000);

/**
 * A port drawn from story args, each said as the contract says it: React's
 * `children` is the default slot's text, a node prop (Badge's `counter`) a
 * named slot's, a `null` node prop a slot that draws nothing (MapStatusPill's
 * `icon: null`, no mark, where no icon draws the tone's), a controlled
 * `value` is `modelValue`, `className` is `class`.
 */
export function drawn(port: Port, { children, ...args }: StoryArgs): Drawn {
  const saying = sayings.get(port.vue)!;
  const vueProps: Record<string, unknown> = {};
  const vueSlots: Record<string, string> = {};
  for (const [key, value] of Object.entries(args)) {
    if (saying.nodes.has(key)) {
      if (value === null) vueSlots[key] = "";
      else if (value !== undefined) vueSlots[key] = String(value);
      continue;
    }
    vueProps[VUE_ATTRIBUTE[key] ?? saying.vueName(key)] =
      key === "style" &&
      value &&
      typeof value === "object" &&
      !Array.isArray(value)
        ? vueStyle(value as Record<string, unknown>)
        : value;
  }
  return {
    react: lookup(REACT_EXPORTS, port.react) as Drawn["react"],
    vue: lookup(VUE_EXPORTS, port.vue) as Drawn["vue"],
    props: args,
    vueProps,
    vueSlots,
    children:
      children === undefined || children === null ? [] : [String(children)],
  };
}

const inTheme = (port: Port, node: Drawn): Drawn =>
  port.react === "ThemeProvider"
    ? node
    : {
        react: KozmosReact.ThemeProvider,
        vue: KozmosVue.KozmosThemeProvider,
        props: {},
        children: [within(port, node)],
      };

/**
 * A compound's part inside the part it draws in (`Port.within`), as its
 * sample draws that one, and that one inside its own, out to a part drawn
 * on its own.
 */
function within(port: Port, node: Drawn): Drawn {
  if (!port.within) return node;
  const outer = PORTS.find((candidate) => candidate.react === port.within)!;
  const sample = withoutChildren(outer.sample ?? {});
  return within(outer, { ...drawn(outer, sample), children: [node] });
}

const storiesOf = (port: Port) =>
  port.stories
    ? readStoryArgs(path.join(REACT_SOURCE, port.stories)).stories.filter(
        (story) => !port.elsewhere?.[story.name],
      )
    : [];

it("names only ports that draw a popover trigger on a server", () => {
  for (const [vue, { spec }] of Object.entries(SERVER_POPOVER_TRIGGERS)) {
    const port = PORTS.find((candidate) => candidate.vue === vue);
    expect(port?.drawnIn, vue).toBe(spec);
  }
});

for (const port of PORTS) {
  const stories = storiesOf(port);
  describe(`${port.vue} draws what React's ${port.react} draws`, () => {
    for (const story of stories)
      it(`${story.name}: ${JSON.stringify(story.args)}`, async () => {
        // Drawing less than the story would compare less than it shows.
        expect(story.unread).toEqual([]);
        const { react, vue } = await renderBoth(
          inTheme(port, drawn(port, story.args)),
        );
        expect(vue).toBe(react);
        // The part drew something inside its provider: two empty renders
        // are equal too. A part React portals (Dialog's, Popover's,
        // Select's content) draws nothing in a server render; such a story
        // is named in `elsewhere`, with the mounted spec that draws it.
        expect(
          port.react === "ThemeProvider"
            ? react
            : react.split("\n").slice(1).join("\n"),
          `${port.react} drew nothing in a server render: name ${story.name} in ports.ts' elsewhere, with a mounted spec`,
        ).toMatch(/^\s*<\w/m);
      });

    it("puts an app's attributes where React's puts them", async () => {
      const args = stories[0]?.args ?? port.sample;
      expect(
        args,
        `${port.vue} has no args story: give it a sample`,
      ).toBeTruthy();
      const options = {
        keepIds: ["kozmos-parity", "kozmos-parity-note"],
        ignore: ["data-grace-area-trigger"],
      };
      const { raw } = await renderBoth(
        inTheme(
          port,
          drawn(port, {
            ...args,
            id: "kozmos-parity",
            "aria-describedby": "kozmos-parity-note",
            "data-parity": "attribute",
            // Classes that meet a recipe's (Button's padding and corners):
            // React's merges them over the recipe's, and Vue's must too.
            className: "kozmos-parity p-0 rounded-none",
            style: { marginTop: 1 },
          }),
        ),
        // The app's ids land as written, or the comparison would not see
        // one that never lands. Reka's tooltip trigger marks itself for its
        // hoverable content's grace area, which Radix's needs no mark for.
        options,
      );
      const button = SERVER_POPOVER_TRIGGERS[port.vue]?.button;
      expect(normalizeHtml(untie(raw.vue, button), options)).toBe(
        normalizeHtml(untie(raw.react, button), options),
      );
    });
  });
}
