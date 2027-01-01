/**
 * A page's own rules for its elements over what the parts draw (GAP-672),
 * in every story of a built Storybook: React's, or Vue's.
 *
 * A customer's page says `p { margin: 20px }` and `ul { list-style: disc }`.
 * Kozmos's reset gives way to it on purpose, at no specificity (packages/
 * styles/postcss/scoped-css.cjs), so the words a caller puts in a part keep
 * their page's spacing. What a part draws itself keeps its own: its margins,
 * its list's padding, and no marks the part did not ask for. An element with
 * no margin of its own (`m-0`, or an owned rule's) moves, and fails here.
 *
 * The page's rules are numbers no part draws, so an element takes one only
 * from the page, whatever else moved around it. What a story writes itself is
 * its page's, and is read from the story's source (scripts/lib/
 * story-markup.mjs): an element with its tag, its class and its words. A
 * story whose own element fails has not written its class out.
 *
 * The cascade is one in every engine, so CI reads it in Chromium.
 *
 *   pnpm --filter @kozmos-ds/docs build-storybook      # or build-storybook:vue
 *   HOST_FRAMEWORK=react|vue node scripts/check-host-elements.mjs
 */
import path from "node:path";
import { storyMarkup, wrote } from "./lib/story-markup.mjs";
import { launch, newStoryPage, openStory, serveBuild } from "./vue/stories.mjs";

const STORYBOOKS = {
  react: ["apps/docs/storybook-static", "build-storybook"],
  vue: ["apps/docs/storybook-internal/vue", "build-storybook:vue"],
};
const PAGES = 6;

const framework = process.env.HOST_FRAMEWORK ?? "react";
if (!Object.hasOwn(STORYBOOKS, framework)) {
  console.error(
    `Unsupported HOST_FRAMEWORK: ${framework} (the frameworks: ${Object.keys(STORYBOOKS).join(", ")})`,
  );
  process.exit(1);
}
const [build, script] = STORYBOOKS[framework];

/**
 * A story's own file: a story, its fixtures, or anything outside the
 * packages' sources. The rest of a package's src is a part's.
 */
const isStorys = (file) =>
  /\.(stories|fixtures)\.tsx?$/.test(file) ||
  !/^packages\/[^/]+\/src\//.test(path.relative(".", file));

/** Runs in the page: the elements that take a page's rule, and which. */
function underAPage() {
  const SPACED =
    "p, h1, h2, h3, h4, h5, h6, ul, ol, dl, dd, figure, blockquote, pre, hr, fieldset";
  const LISTS = "ul, ol";
  const SIDES = ["top", "right", "bottom", "left"];
  const MARGIN = ["41px", "42px", "43px", "44px"];
  const PADDING = ["51px", "52px", "53px", "54px"];
  const MARK = "square";

  const elements = [...document.querySelectorAll("[data-kozmos-root] *")]
    .filter((element) => element.matches(SPACED))
    .map((element) => ({ element, list: element.matches(LISTS) }));
  const sides = (style, property, page) =>
    SIDES.filter(
      (side, at) => style.getPropertyValue(`${property}-${side}`) === page[at],
    );
  /** A list is marked where an item of its own draws a mark. */
  const marked = (list) =>
    [...list.children].some((item) => {
      const style = getComputedStyle(item);
      return style.display === "list-item" && style.listStyleType === MARK;
    });
  const read = ({ element, list }) => {
    const style = getComputedStyle(element);
    const margin = sides(style, "margin", MARGIN);
    const padding = list ? sides(style, "padding", PADDING) : [];
    return [
      margin.length && `its margin (${margin.join(", ")})`,
      padding.length && `its padding (${padding.join(", ")})`,
      list && marked(element) && "its marks",
    ].filter(Boolean);
  };

  const drawn = elements.flatMap(read);
  if (drawn.length)
    throw new Error(
      `the story draws the page's own numbers itself (${drawn.join("; ")}): give the page others`,
    );
  // Before Kozmos's own sheets, as a page's stylesheet often is: the order
  // does not settle it, as no rule of a page's here has a class.
  const page = document.createElement("style");
  page.textContent = `${SPACED} { margin: ${MARGIN.join(" ")} }
    ${LISTS} { padding: ${PADDING.join(" ")}; list-style: ${MARK} }`;
  document.head.prepend(page);
  const took = elements
    .map((entry) => ({
      tag: entry.element.localName,
      class: entry.element.getAttribute("class") ?? "",
      text: entry.element.textContent ?? "",
      what: read(entry),
    }))
    .filter(({ what }) => what.length);

  // A class a caller gives a part comes after Kozmos's sheets and wins there.
  // The left side alone: a part may have more of its own above and below.
  const callers = document.createElement("style");
  callers.textContent = ".a-callers-own { margin: 61px }";
  document.head.append(callers);
  // One hidden by `sr-only` has that class's margin, as it should.
  const given = [
    ...document.querySelectorAll("[data-kozmos-root] .kozmos-own-spacing"),
  ].filter((element) => getComputedStyle(element).marginLeft === "0px");
  for (const element of given) element.classList.add("a-callers-own");
  return {
    count: elements.length,
    took,
    given: given.length,
    lost: given
      .filter((element) => getComputedStyle(element).marginLeft !== "61px")
      .map(({ localName }) => `<${localName}>`),
  };
}

const base = await serveBuild(build, script);
const { entries } = await (await fetch(`${base}/index.json`)).json();
const stories = Object.values(entries).filter(({ type }) => type === "story");
if (!stories.length) {
  console.error(`FAIL ${build} indexes no stories`);
  process.exit(1);
}

const failures = [];
/** What moved, by its element: what it took, and the parts whose stories draw it. */
const moved = new Map();
let read = 0;
let own = 0;
let callers = 0;
const waiting = [...stories];
const browser = await launch();
try {
  await Promise.all(
    Array.from({ length: PAGES }, async () => {
      const { context, page } = await newStoryPage(browser, base);
      for (let story = waiting.pop(); story; story = waiting.pop())
        try {
          await openStory(page, base, story.id);
          const { count, took, given, lost } = await page.evaluate(underAPage);
          read += count;
          callers += given;
          if (lost.length)
            failures.push(
              `${story.id}: a caller's own class gives ${lost.join(", ")} no margin`,
            );
          if (!took.length) continue;
          const markup = storyMarkup(
            path.resolve("apps/docs", story.importPath),
            isStorys,
          );
          for (const element of took) {
            if (wrote(markup, element)) {
              own++;
              continue;
            }
            const what = `<${element.tag}${element.class && ` class="${element.class}"`}> takes ${element.what.join(" and ")}`;
            const parts = moved.get(what) ?? new Map();
            moved.set(what, parts);
            const part = story.title.split("/").at(-1);
            if (!parts.has(part))
              parts.set(
                part,
                `${story.id}, "${element.text.trim().slice(0, 32)}"`,
              );
          }
        } catch (error) {
          failures.push(`${story.id}: ${error.message}`);
        }
      await context.close();
    }),
  );
} finally {
  await browser.close();
}

for (const [what, parts] of [...moved].sort(([a], [b]) => a.localeCompare(b)))
  failures.push(
    `${[...parts.keys()].sort().join(", ")}: ${what} from the page (${[...parts.values()][0]})`,
  );
// The stories write paragraphs of their own, which take the page's margins:
// where none did, the page's rules reached nothing.
if (!failures.length && !own)
  failures.push("the page's rules reached no story's own element either");
if (!failures.length && !callers)
  failures.push("no story draws a part a caller's class gives a margin");
if (failures.length) {
  for (const failure of failures) console.error(`FAIL ${failure}`);
  console.error(
    `Under a page's element rules (${framework}): ${failures.length} failure(s) over ${stories.length} stories. Give what the part draws its own margin: \`kozmos-own-spacing\` in its class where a caller may give it one too, else \`m-0\`, with \`list-none p-0\` on a list.`,
  );
  process.exit(1);
}
console.log(
  `PASS ${read - own} paragraphs, headings and lists that parts draw, in ${stories.length} ${framework} stories, keep their margins, padding and marks under a page's element rules; ${own} the stories write themselves take the page's, and a caller's class gives each of ${callers} a margin of its own`,
);
process.exit(0);
