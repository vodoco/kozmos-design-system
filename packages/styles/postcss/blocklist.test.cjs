const assert = require("node:assert/strict");
const { test } = require("node:test");
const postcss = require("postcss");
const tailwind = require("tailwindcss");
const config = require("../tailwind.config.js");

// The words tailwind.config.js blocks, without the dashed forms it lists
// beside them.
const WORDS = [
  ...new Set(config.blocklist.map((word) => word.replace(/^-+/, ""))),
];

const draws = async (raw) =>
  (
    await postcss([
      tailwind({
        ...config,
        content: [{ raw: ` ${raw} `, extension: "ts" }],
        safelist: [],
      }),
    ]).process("@tailwind utilities;", { from: undefined })
  ).css;

test("the blocklist holds its seven words", () => {
  assert.deepEqual(WORDS.sort(), [
    "blur",
    "filter",
    "hidden",
    "resize",
    "static",
    "transform",
    "visible",
  ]);
});

// Tailwind 3.4 matches the blocklist against the word as written and reads a
// leading dash as a negative value, so `-filter`, and the `--filter` of a
// comment that names `pnpm --filter`, drew `.filter` while `filter` drew
// nothing (found 22 Dec, porting SDK S4: a scaffold's comment added a
// `.filter` utility and nine `@property --tw-*` rules to the stylesheet).
test("no blocked word draws its utility, with or without dashes", async () => {
  for (const word of WORDS) {
    for (const raw of [word, `-${word}`, `--${word}`, `pnpm --${word} x`]) {
      assert.doesNotMatch(
        await draws(raw),
        new RegExp(`\\.${word}\\b`),
        `${JSON.stringify(raw)} draws .${word}`,
      );
    }
  }
});
