// eslint-disable-next-line @typescript-eslint/no-require-imports
const valueParser = require("postcss-value-parser");

// WebKit zooms a length in px and forgets one in rem in the properties below:
// under `zoom: 1.8` a 16 px gap is 28.8 px on the screen and a 1rem one still
// 16 (Playwright's WebKit 26; a gap, a grid track and a translate in Safari 27.2
// too). Before 26.4 Safari zoomed no rem at all, and is not a kiosk's. So
// in a kiosk, which is drawn with zoom (owned-kiosk.css), its parts would be
// larger and stand no further apart. A registered length is what it computes
// to, in px, wherever it is read, and WebKit zooms that: these write rem as so
// many times `--kozmos-rem`, which every root sets to 1rem. It still follows
// the page's font size, and nothing is drawn otherwise elsewhere.
const FORGETS =
  /^(?:gap|row-gap|column-gap|border(?:-\w+)*-radius|outline(?:-offset|-width)?|background(?:-size|-position)?|grid|grid-(?:template|auto)(?:-\w+)?|transform(?:-origin)?|translate|scroll-padding(?:-\w+)*|stroke-width|perspective|clip-path|mask(?:-size|-position)?|filter|backdrop-filter|vertical-align|object-position)$/;
// What a variable is for is not known here, but for two families: a text size
// and a control's height are never one of those.
const KEEPS = /^--(?:semantics-typography|density)-/;

function inRems(value) {
  const parsed = valueParser(value);
  let changed = false;
  parsed.walk((node) => {
    if (node.type === "function" && node.value === "url") return false;
    if (node.type !== "word") return;
    const length = /^([+-]?(?:\d+\.?\d*|\.\d+))rem$/i.exec(node.value);
    if (!length || Number(length[1]) === 0) return;
    node.value =
      Number(length[1]) === 1
        ? "var(--kozmos-rem)"
        : `calc(${length[1]}*var(--kozmos-rem))`;
    changed = true;
  });
  return changed ? parsed.toString() : value;
}

module.exports = () => ({
  postcssPlugin: "kozmos-zoomed-rem",
  OnceExit(root, { postcss }) {
    let used = false;
    root.walkDecls((decl) => {
      if (!/rem\b/i.test(decl.value)) return;
      if (
        decl.prop.startsWith("--")
          ? KEEPS.test(decl.prop)
          : !FORGETS.test(decl.prop)
      )
        return;
      const value = inRems(decl.value);
      if (value === decl.value) return;
      decl.value = value;
      used = true;
    });
    if (used)
      root.prepend(
        postcss.parse(
          `@property --kozmos-rem{syntax:"<length>";inherits:true;initial-value:16px}[data-kozmos-root]{--kozmos-rem:1rem}`,
        ).nodes,
      );
  },
});
module.exports.postcss = true;
