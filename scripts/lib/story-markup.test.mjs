import assert from "node:assert/strict";
import { test } from "node:test";
import { markupOf, wrote } from "./story-markup.mjs";

/** Whether `source` writes the element: its tag, its class and its words. */
const writes = (source, [tag, cls, text], file) =>
  wrote(markupOf(source, file).elements, { tag, class: cls, text });

const REACT = `
import { Text } from "./Text";
import { Notes } from "../fixtures/notes";
export const Story = ({ value, tone }) => (
  <Text>
    <p className="text-sm">
      value: {value}{" "}
      steps
    </p>
    <h2>Selected place</h2>
    <ul className={tone} />
    <ol {...value} />
    <h3 className="mb-2">Q &amp; A</h3>
  </Text>
);`;

test("JSX: an element is the story's by its tag, its class and its words", () => {
  assert(writes(REACT, ["p", "text-sm", "value: 4.3 steps"]));
  assert(writes(REACT, ["h2", "", "Selected place"]));
  assert(writes(REACT, ["h3", "mb-2", "Q & A"]));
  for (const other of [
    ["p", "text-sm", "1 result"],
    ["p", "m-0 text-sm", "value: 4.3 steps"],
    ["h3", "text-sm", "value: 4.3 steps"],
    ["p", "", "value: 4.3 steps"],
    ["h2", "", "Burger King"],
  ])
    assert(!writes(REACT, other), other.join(" | "));
});

test("a class that is not written out matches no element", () => {
  assert(!writes(REACT, ["ul", "", ""]));
  assert(!writes(REACT, ["ol", "", ""]));
});

test("a part is not an element, and the files a story imports are told", () => {
  const { elements, imports } = markupOf(REACT);
  assert(!elements.some(({ tag }) => tag === "Text"));
  assert.deepEqual(imports, ["./Text", "../fixtures/notes"]);
});

const VUE = `
const Story = {
  render: (args) => () => [
    h("p", { class: "text-sm" }, ["value: ", String(args.value)]),
    h("h2", "Selected place"),
    h("h3", null, () => \`Step \${args.step} of 4\`),
    h("ul", { class: args.tone }, "x"),
    h(KozmosText, { class: "text-sm" }, () => "words"),
  ],
};`;

test("Vue's h: the same, with words, a list or a slot for its children", () => {
  const is = (element) => writes(VUE, element, "story.ts");
  assert(is(["p", "text-sm", "value: 4.3"]));
  assert(is(["h2", "", "Selected place"]));
  assert(is(["h3", "", "Step 2 of 4"]));
  assert(!is(["p", "text-sm", "4.3"]));
  assert(!is(["h3", "", "Stop 2 of 4"]));
  assert(!is(["ul", "", "x"]));
});

const TEMPLATE = `
const Story = {
  template: \`<KozmosCard>
    <p class="mb-2 text-xs">inset="window" &amp; {{ value }}</p>
    <h4 :class="tone">Title</h4>
  </KozmosCard>\`,
};`;

test("Vue's template: the same", () => {
  const is = (element) => writes(TEMPLATE, element, "story.ts");
  assert(is(["p", "mb-2 text-xs", 'inset="window" & 12']));
  assert(!is(["p", "mb-2 text-xs", 'inset="panel" & 12']));
  assert(!is(["h4", "", "Title"]));
});
