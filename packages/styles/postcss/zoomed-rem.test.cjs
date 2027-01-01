const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const { test } = require("node:test");
const postcss = require("postcss");
const zoomedRem = require("./zoomed-rem.cjs");

const build = (css) =>
  postcss([zoomedRem()]).process(css, { from: undefined }).css;
const SET = `@property --kozmos-rem{syntax:"<length>";inherits:true;initial-value:16px}[data-kozmos-root]{--kozmos-rem:1rem}`;

test("a gap, a grid track, a radius and a translate in rem are so many root lengths", () => {
  assert.equal(
    build(
      ".a{gap:.5rem 1rem;grid-template-columns:repeat(auto-fit,minmax(min(100%,10rem),1fr));border-radius:.25rem;translate:0 -.125rem}",
    ),
    `${SET}.a{gap:calc(.5*var(--kozmos-rem)) var(--kozmos-rem);grid-template-columns:repeat(auto-fit,minmax(min(100%,calc(10*var(--kozmos-rem))),1fr));border-radius:calc(.25*var(--kozmos-rem));translate:0 calc(-.125*var(--kozmos-rem))}`,
  );
});

test("so is a variable, which may be read by one of them", () => {
  assert.equal(
    build(".a{--tw-translate-x:calc(1.25rem*(1 - 2*var(--kozmos-rtl,0)))}"),
    `${SET}.a{--tw-translate-x:calc(calc(1.25*var(--kozmos-rem))*(1 - 2*var(--kozmos-rtl,0)))}`,
  );
});

test("what WebKit zooms, a text size, a control's height, px and nothing stay as written", () => {
  for (const css of [
    ".a{padding:.5rem;width:2rem;font-size:1rem;margin:1rem}",
    ".a{--semantics-typography-base-size:1rem;--density-control-height-md:2.75rem}",
    ".a{gap:8px;--primitives-radius-none:0rem}",
    '.a{background:url("1rem.png")}',
  ])
    assert.equal(build(css), css);
});

// The stylesheet as it ships: a rem left in one of them is a part that does
// not grow in a kiosk in Safari.
test("the built stylesheet leaves WebKit no rem to forget", (t) => {
  const file = path.join(__dirname, "../dist/style.css");
  if (!fs.existsSync(file)) return t.skip("build @kozmos-ds/styles first");
  const css = fs.readFileSync(file, "utf8");
  assert.equal(css.split("@property --kozmos-rem").length, 2);
  const left = [];
  postcss.parse(css).walkDecls((decl) => {
    if (
      /^(?:gap|row-gap|column-gap|translate|transform|grid-template-columns|border-radius)$/.test(
        decl.prop,
      ) &&
      /\drem\b/.test(decl.value)
    )
      left.push(`${decl.parent.selector}{${decl.prop}:${decl.value}}`);
  });
  assert.deepEqual(left, []);
});
