/**
 * Keep every surface reading elevation from the same three places.
 *
 * Until 2026-09-07 there was no elevation role. Three shadow primitives existed
 * at the root of the token file, the web exposed them as `shadow-sm/md/lg`, and
 * the Figma plugin used none of them — it carried ten hand-written `rgba`
 * shadows instead, no two of which agreed. That is why the MapScale prototype
 * invented a four-depth blue-tinted ramp of its own for over-map chrome.
 *
 * Two things made it invisible. The native shadow formatters' regexes were
 * double-escaped, so they never matched and silently emitted the same default
 * three times — iOS shipped one shadow under three names. And nothing compared
 * the plugin's literals to anything.
 *
 * `Semantics.Elevation` is now the source: Raised for a surface lifted off the
 * page, Floating for a control over content it does not belong to, Overlay for
 * something above everything. This asserts the consumers still agree.
 */
import fs from "node:fs";
import path from "node:path";

const ROOT = process.cwd();
const read = (p) => fs.readFileSync(path.join(ROOT, p), "utf8");
const problems = [];
const ok = (msg) => console.log(`  ok    ${msg}`);
const fail = (msg) => {
  problems.push(msg);
  console.log(`  FAIL  ${msg}`);
};

const ROLES = {
  Raised: { primitive: "shadow.sm", plugin: "raised" },
  Floating: { primitive: "shadow.md", plugin: "floating" },
  Overlay: { primitive: "shadow.lg", plugin: "overlay" },
};

const lookup = (tokens, dotted) =>
  dotted
    .split(".")
    .reduce((o, k) => (o && o[k] !== undefined ? o[k] : undefined), tokens);

/** "0 4px 8px rgba(0,0,0,0.1)" → { y, blur, alpha } */
function parseShadow(value) {
  const rgba =
    /rgba?\(\s*\d+\s*,\s*\d+\s*,\s*\d+(?:\s*,\s*([\d.]+))?\s*\)/.exec(value);
  const dims = String(value).match(/(-?[\d.]+)px/g);
  if (!rgba || !dims || dims.length < 2) return null;
  return {
    y: parseFloat(dims[0]),
    blur: parseFloat(dims[1]),
    alpha: parseFloat(rgba[1] || "1"),
  };
}

console.log("Elevation parity — Semantics.Elevation against its consumers\n");

// 1. The tokens, both modes.
for (const mode of ["light", "dark"]) {
  const t = JSON.parse(read(`packages/tokens/src/tokens-${mode}.json`));
  for (const [role, spec] of Object.entries(ROLES)) {
    const token = lookup(t, `Semantics.Elevation.${role}`);
    if (!token) {
      fail(`${mode}: Semantics.Elevation.${role} is missing`);
      continue;
    }
    if (token.$value !== `{${spec.primitive}}`)
      fail(
        `${mode}: Elevation.${role} aliases ${token.$value}, expected {${spec.primitive}}`,
      );
    else ok(`${mode}: Elevation.${role} → ${spec.primitive}`);
  }
}

// 2. The plugin's copy of the light values.
{
  const plugin = read("figma/foundations-importer/code.js");
  const t = JSON.parse(read("packages/tokens/src/tokens-light.json"));
  const block = /const KOZMOS_ELEVATION = \{([\s\S]*?)\};/.exec(plugin);
  if (!block) {
    fail("plugin: KOZMOS_ELEVATION was not found");
  } else {
    for (const [role, spec] of Object.entries(ROLES)) {
      const entry = new RegExp(
        `${spec.plugin}:\\s*\\{\\s*y:\\s*(-?[\\d.]+),\\s*blur:\\s*([\\d.]+),\\s*alpha:\\s*([\\d.]+)\\s*\\}`,
      ).exec(block[1]);
      const source = parseShadow(lookup(t, spec.primitive).$value);
      if (!entry) {
        fail(`plugin: KOZMOS_ELEVATION.${spec.plugin} is missing`);
        continue;
      }
      const got = { y: +entry[1], blur: +entry[2], alpha: +entry[3] };
      if (
        got.y !== source.y ||
        got.blur !== source.blur ||
        got.alpha !== source.alpha
      )
        fail(
          `plugin: ${spec.plugin} is y${got.y}/blur${got.blur}/a${got.alpha}, ${spec.primitive} is y${source.y}/blur${source.blur}/a${source.alpha}`,
        );
      else ok(`plugin: ${spec.plugin} matches ${spec.primitive}`);
    }
  }
}

// 3. The web.
{
  const tailwind = read("packages/styles/tailwind.config.js");
  for (const role of ["raised", "floating", "overlay"]) {
    const re = new RegExp(
      `^\\s*${role}:\\s*"var\\(--semantics-elevation-${role}\\)"`,
      "m",
    );
    if (re.test(tailwind))
      ok(`web: shadow-${role} reads --semantics-elevation-${role}`);
    else fail(`web: tailwind.config.js does not map shadow-${role}`);
  }
}

// 4. The native output, which used to emit one shadow under three names.
{
  const swift = "packages/tokens/dist/ios/KozmosShadows.swift";
  if (!fs.existsSync(path.join(ROOT, swift))) {
    ok("native: dist not built in this checkout, skipped");
  } else {
    const src = read(swift);
    const seen = new Set();
    for (const role of ["Raised", "Floating", "Overlay"]) {
      const m = new RegExp(
        `semanticsElevation${role} = KozmosShadowToken\\(([^)]*\\)[^\\n]*)`,
      ).exec(src);
      if (!m) {
        fail(
          `native: semanticsElevation${role} is missing from KozmosShadows.swift`,
        );
        continue;
      }
      seen.add(m[1].replace(/\s+/g, ""));
    }
    if (seen.size === 3)
      ok("native: the three roles emit three distinct shadows");
    else if (seen.size > 0)
      fail(
        `native: the three roles emit only ${seen.size} distinct value(s) — the formatter is falling back to a default again`,
      );
  }
}

// 5. What is deliberately not a role.
{
  // Count reach, not sites. Counting `type: "DROP_SHADOW"` occurrences said
  // five literals remained, which read like a rounding error next to six roles.
  // One of those five is tooltipShadowEffects(), and thirteen painters call it —
  // every overlay surface in the library. A helper is one site and many shadows,
  // and the difference is the whole question.
  const plugin = read("figma/foundations-importer/code.js");
  const lines = plugin.split("\n");
  const roles = (plugin.match(/elevationEffect\("/g) || []).length;

  // Which functions contain a literal shadow, and how far does each one reach?
  const literalFns = new Map();
  let fn = "(top)";
  for (const line of lines) {
    const m = /^(?:async )?function ([A-Za-z0-9_]+)/.exec(line);
    if (m) fn = m[1];
    // elevationEffect builds the role, so its own DROP_SHADOW is the point.
    if (line.includes(`type: "DROP_SHADOW"`) && fn !== "elevationEffect")
      literalFns.set(fn, (literalFns.get(fn) || 0) + 1);
  }
  const reach = [];
  for (const [name, shadows] of literalFns) {
    const calls = lines.filter(
      (l) => l.includes(name + "()") && !/^(?:async )?function /.test(l),
    ).length;
    reach.push({ name, shadows, calls });
  }
  reach.sort((a, b) => b.calls - a.calls);
  const viaHelpers = reach.reduce((n, r) => n + Math.max(r.calls, 1), 0);

  console.log(
    `\n  ${roles} painter site(s) read an elevation role; ${viaHelpers} still paint a literal:`,
  );
  for (const r of reach) {
    console.log(
      `    ${String(Math.max(r.calls, 1)).padStart(3)}  ${r.name}` +
        (r.calls > 1
          ? `  — ${r.shadows} layer(s), called from ${r.calls} painters`
          : ""),
    );
  }
  console.log(
    `  A FloatingActionButton is heavier than any step on purpose and a BottomNavigation` +
      `\n  casts upward; those two the scale genuinely cannot say. Anything else appearing` +
      `\n  in this list is a painter that got away, and a helper counts once per caller —` +
      `\n  tooltipShadowEffects sat here as a single literal while painting 334 shadows.`,
  );
}

// 6. The web reads the roles — every component, not a list of names.
//
// The first version of this named the nine components converted alongside the
// Figma overlay surfaces and asserted those. It passed while 44 raw Tailwind
// shadow classes remained across 29 other components, because a check that
// names what was fixed can only ever confirm what was fixed. That is the same
// defect as counting DROP_SHADOW occurrences and calling tooltipShadowEffects
// one literal. Scan everything; name only the exceptions.
{
  const dir = "packages/react/src/components";
  // The class recipes are where a part's classes live once React and Vue
  // share them (#628 moved SegmentedControl's there): a shadow moved out of a
  // component into a recipe is still the system speaking. Their tests are
  // fixtures. Vue's parts write classes of their own too, so every source
  // under packages/vue/src is read, its specs and stories aside, and the
  // bridge's generated part-takes.ts.
  const RECIPES = "packages/react/src/recipes";
  const VUE_SRC = "packages/vue/src";
  // shadow-none is not a literal elevation — it is the absence of one, the way
  // KozmosShadows.none is on iOS. A class starts after whitespace, a quote or
  // a variant colon, so the custom properties design-config.ts sets
  // (`--shadow-sm`) are not read as classes.
  const RAW =
    /(?<![\w-])shadow-(?:sm|md|lg|xl|2xl|inner)\b|(?<![\w-])shadow-\[/g;
  const ALLOWED = {
    ColorPicker:
      "the handle's hard ring, which must stay visible on any colour beneath it",
    // Its classes live in its recipe, shared with Vue, since wave V4.
    "packages/react/src/recipes/floating-action-button.ts":
      "FloatingActionButton's shadow-lg, Tailwind's own class: its value is overlay's",
  };
  const sources = [];
  for (const entry of fs.readdirSync(path.join(ROOT, dir), {
    withFileTypes: true,
  })) {
    if (!entry.isDirectory()) continue;
    const file = `${dir}/${entry.name}/${entry.name}.tsx`;
    if (fs.existsSync(path.join(ROOT, file))) sources.push([entry.name, file]);
  }
  for (const name of fs.readdirSync(path.join(ROOT, RECIPES)).sort()) {
    if (!/\.tsx?$/.test(name) || /\.(?:test|spec|stories)\./.test(name))
      continue;
    sources.push([`${RECIPES}/${name}`, `${RECIPES}/${name}`]);
  }
  const vue = (dir) =>
    fs
      .readdirSync(path.join(ROOT, dir), { withFileTypes: true })
      .flatMap((entry) => {
        const rel = `${dir}/${entry.name}`;
        if (entry.isDirectory()) return vue(rel);
        return /\.tsx?$/.test(entry.name) &&
          !/\.(?:test|spec|stories)\./.test(entry.name) &&
          !rel.endsWith("react-bridge/part-takes.ts")
          ? [rel]
          : [];
      });
  if (fs.existsSync(path.join(ROOT, VUE_SRC)))
    for (const file of vue(VUE_SRC).sort()) sources.push([file, file]);
  const offenders = [];
  let raw = 0;
  let roleReaders = 0;
  for (const [name, file] of sources) {
    const src = read(file);
    if (/shadow-(?:raised|floating|overlay)\b/.test(src)) roleReaders += 1;
    const hits = (src.match(RAW) || []).length;
    if (hits === 0) continue;
    raw += hits;
    if (!ALLOWED[name]) offenders.push(`${name} (${hits})`);
  }
  if (offenders.length === 0)
    ok(
      `web: ${roleReaders} component(s), recipe(s) and Vue source(s) read an elevation role; the only raw shadows left are ${Object.keys(ALLOWED).length} named exception(s), ${raw} class(es)`,
    );
  else
    fail(
      `web: ${offenders.length} component(s), recipe(s) or Vue source(s) still pick a raw Tailwind shadow — ${offenders.sort().join(", ")}`,
    );

  // Toast is the one role assignment worth pinning by name, because it is the
  // call that distinguishes a status message from a modal on all four platforms.
  const toast = read("packages/react/src/recipes/toast.ts");
  if (/shadow-floating/.test(toast))
    ok("web: Toast reads shadow-floating — a status message, not a modal");
  else fail("web: Toast does not read shadow-floating");
}

// 7. The native components read the roles, not their own numbers.
//
// The roles were generated into packages/tokens/dist for both platforms the day
// they were added, and nothing ever copied them into the shipped packages. So
// every native component picked its own shadow: 23 iOS sites across fifteen
// distinct values, and 4.dp / 6.dp / 20.dp on Android. Elevation existed on
// three platforms and reached two.
{
  const IOS_TOKENS = "packages/ios/Sources/KozmosShadows.swift";
  const ANDROID_TOKENS =
    "packages/android/src/main/java/com/kozmos/tokens/KozmosShadows.kt";
  for (const [file, label] of [
    [IOS_TOKENS, "iOS"],
    [ANDROID_TOKENS, "Android"],
  ]) {
    if (!fs.existsSync(path.join(ROOT, file))) {
      fail(`${label}: ${file} is missing, so components have no role to read`);
      continue;
    }
    const src = read(file);
    const missing = ["Raised", "Floating", "Overlay"].filter(
      (r) => !src.includes(`semanticsElevation${r}`),
    );
    if (missing.length === 0)
      ok(`${label}: KozmosShadows carries all three roles`);
    else fail(`${label}: KozmosShadows is missing ${missing.join(", ")}`);
  }

  // A shadow that is genuinely not a step on the scale. Each names its file,
  // how many it may write and why; a new literal anywhere else, or one more in
  // the same file, fails, which is the whole point. iOS once excused the
  // floating button and the map shell by name: the button kept SwiftUI's
  // default black and the shell's panel and sheet two shadows of their own.
  const IOS_ALLOWED = {
    // The handle's hard ring, which must stay visible on any colour beneath it.
    "Components/ColorPicker/ColorPicker.swift": 1,
    // The arrow's soft 1px edge in the bevel's colour, React's drop-shadow on
    // .kozmos-tour-step-arrow: an edge, not a step on the scale (the card
    // itself reads Overlay).
    "Components/TourStep/TourStep.swift": 1,
  };
  // Compose's elevation is Material's: one shadow of the platform's own light,
  // in the platform's own grey. A component casts its role's layers instead,
  // with `Modifier.kozmosShadow(role, shape)`, so an elevation is a finding
  // here even when it is read from `KozmosShadows`. A tonal elevation is a
  // tint, not a shadow.
  const ANDROID_ALLOWED = {};

  const walk = (dir) => {
    const out = [];
    for (const entry of fs.readdirSync(path.join(ROOT, dir), {
      withFileTypes: true,
    })) {
      const next = `${dir}/${entry.name}`;
      if (entry.isDirectory()) out.push(...walk(next));
      else out.push(next);
    }
    return out;
  };

  for (const [dir, ext, pattern, allowed, label] of [
    ["packages/ios/Sources", ".swift", /\.shadow\s*\(/g, IOS_ALLOWED, "iOS"],
    [
      // All but the tokens: the route panels' surface is under `utils`, and
      // its bare 12 stood unseen while only `components` was read.
      "packages/android/src/main/java/com/kozmos",
      ".kt",
      /\.shadow\(|\b(?:shadow|default|pressed|focused|hovered|dragged|disabled)Elevation = (?!0\.dp)|(?<![.\w])elevation = (?!0\.dp|CardDefaults)|cardElevation\(\s*(?!\)|(?:defaultElevation = )?0\.dp)|\bsemanticsElevation\w+/g,
      ANDROID_ALLOWED,
      "Android",
    ],
  ]) {
    if (!fs.existsSync(path.join(ROOT, dir))) continue;
    const offenders = [];
    let literals = 0;
    for (const file of walk(dir)) {
      if (!file.endsWith(ext) || file.includes(".figma.")) continue;
      // Where the roles are defined, and iOS's applied.
      if (file === IOS_TOKENS || file.includes("/com/kozmos/tokens/")) continue;
      // Comments may name an elevation; only code casts one.
      const source = read(file)
        .replace(/\/\*[\s\S]*?\*\//g, "")
        .replace(/(^|\s)\/\/.*$/gm, "$1");
      const hits = (source.match(pattern) || []).length;
      if (hits === 0) continue;
      literals += hits;
      const name = file.slice(dir.length + 1);
      if (hits > (allowed[name] ?? 0)) offenders.push(`${name} (${hits})`);
    }
    if (offenders.length === 0)
      ok(
        `${label}: every shadow reads a role except ${Object.keys(allowed).length} named exception(s), ${literals} literal(s) in total`,
      );
    else
      fail(
        `${label}: ${offenders.length} file(s) still write their own shadow — ${offenders.sort().join(", ")}`,
      );
  }
}

// 8. The native values are the token values — in both themes.
//
// The tracked native KozmosShadows files are hand-maintained copies, which is
// exactly how the tracked colour files became a frozen May baseline. Section 7
// checked that the three role *names* existed and nothing about what they held,
// so the first iOS copy passed while carrying the light values only: every
// native shadow was close to invisible in dark mode while the web's followed
// the theme. Compare the numbers, in both modes.
//
// Android was held to geometry only until December 2026: Compose's elevation
// has no colour of its own, so a dark alpha had nowhere to go. Its parts draw
// the layers now (`KozmosShadowRole`), so every number is held, in both themes.
// The public `Dp` values stay, the key layer's blur, for Material's own
// elevation parameters.

/** Compose's layers of a role: `[{ light, dark, x, y, blur }]`, colours as r, g, b, a. */
function composeLayers(kotlin, role) {
  const entry = new RegExp(
    `\\n    ${role}\\(\\s*KozmosShadows\\.(\\w+),([\\s\\S]*?)\\n    \\)`,
  ).exec(kotlin);
  if (!entry) return null;
  const numbers = (list) => list.split(",").map((n) => parseFloat(n));
  return {
    elevation: entry[1],
    layers: [
      ...entry[2].matchAll(
        /KozmosShadowLayer\(light = Color\(([^)]*)\), dark = Color\(([^)]*)\), x = (-?[\d.]+)\.dp, y = (-?[\d.]+)\.dp, blur = ([\d.]+)\.dp\)/g,
      ),
    ].map((m) => ({
      light: numbers(m[1]),
      dark: numbers(m[2]),
      x: Number(m[3]),
      y: Number(m[4]),
      blur: Number(m[5]),
    })),
  };
}

/** Fails, or passes, `role` of Compose against the token's layers in both themes. */
function holdCompose(kotlin, name, light, dark) {
  const role = name.replace(/\s/g, "");
  const cast = composeLayers(kotlin, role);
  if (!cast) {
    fail(
      `Android: KozmosShadowRole.${role} is missing, so nothing can cast it`,
    );
    return;
  }
  const wrong = [];
  if (cast.elevation !== `semanticsElevation${role}`)
    wrong.push(`its elevation is ${cast.elevation}`);
  if (cast.layers.length !== light.length)
    wrong.push(
      `${cast.layers.length} layer(s) where the token has ${light.length}`,
    );
  cast.layers.forEach((layer, i) => {
    if (!light[i]) return;
    for (const [mode, token] of [
      ["light", light[i]],
      ["dark", dark[i]],
    ]) {
      const [r, g, b, a] = layer[mode];
      if (r !== 0 || g !== 0 || b !== 0)
        wrong.push(`layer ${i + 1} is not black in ${mode}`);
      if (a !== token.a)
        wrong.push(`layer ${i + 1} ${mode} alpha ${a}, token ${token.a}`);
    }
    for (const side of ["x", "y", "blur"])
      if (layer[side] !== light[i][side])
        wrong.push(
          `layer ${i + 1} ${side} ${layer[side]}, token ${light[i][side]}`,
        );
  });
  if (wrong.length === 0)
    ok(
      `Android: ${name} is the token's ${light.length} layer(s) in both themes — alpha ${light.map((l) => l.a).join("/")} light, ${dark.map((l) => l.a).join("/")} dark`,
    );
  else fail(`Android: ${name} disagrees with the tokens — ${wrong.join("; ")}`);
}
{
  const lookupToken = (tree, dotted) =>
    dotted
      .split(".")
      .reduce((o, k) => (o && o[k] !== undefined ? o[k] : undefined), tree);
  const resolveToken = (tree, value, depth = 0) => {
    if (depth > 10) throw new Error(`alias too deep: ${value}`);
    const m = /^\{(.+)\}$/.exec(String(value).trim());
    if (!m) return value;
    const target = lookupToken(tree, m[1]);
    if (!target || target.$value === undefined)
      throw new Error(`unresolved alias ${value}`);
    return resolveToken(tree, target.$value, depth + 1);
  };
  const parseShadow = (value, where) => {
    const rgba =
      /rgba?\(\s*(\d+)\s*,\s*(\d+)\s*,\s*(\d+)(?:\s*,\s*([\d.]+))?\s*\)/.exec(
        String(value),
      );
    const dims = String(value)
      .replace(/rgba?\([^)]*\)/, "")
      .match(/-?[\d.]+/g);
    if (!rgba || !dims || dims.length < 3)
      throw new Error(`cannot parse ${where}: ${value}`);
    return {
      a: parseFloat(rgba[4] === undefined ? "1" : rgba[4]),
      x: Number(dims[0]),
      y: Number(dims[1]),
      blur: Number(dims[2]),
    };
  };

  const ROLES = ["Raised", "Floating", "Overlay"];
  const expected = {};
  for (const mode of ["light", "dark"]) {
    const tree = JSON.parse(read(`packages/tokens/src/tokens-${mode}.json`));
    for (const role of ROLES) {
      const value = resolveToken(
        tree,
        lookupToken(tree, `Semantics.Elevation.${role}`).$value,
      );
      expected[role] = expected[role] || {};
      expected[role][mode] = parseShadow(
        value,
        `${mode} Semantics.Elevation.${role}`,
      );
    }
  }

  const ios = read("packages/ios/Sources/KozmosShadows.swift");
  for (const role of ROLES) {
    const m = new RegExp(
      `semanticsElevation${role} = KozmosShadowToken\\(\\s*color: kozmosShadowColor\\(\\s*light: \\(([^)]*)\\),\\s*dark: \\(([^)]*)\\)\\s*\\),\\s*radius: ([\\d.]+),\\s*x: ([\\d.-]+),\\s*y: ([\\d.-]+)\\s*\\)`,
    ).exec(ios);
    if (!m) {
      fail(
        `iOS: semanticsElevation${role} is not a theme-aware KozmosShadowToken — it has no dark value`,
      );
      continue;
    }
    const lightAlpha = Number(m[1].split(",")[3]);
    const darkAlpha = Number(m[2].split(",")[3]);
    const e = expected[role];
    const wrong = [];
    if (lightAlpha !== e.light.a)
      wrong.push(`light alpha ${lightAlpha}, token ${e.light.a}`);
    if (darkAlpha !== e.dark.a)
      wrong.push(`dark alpha ${darkAlpha}, token ${e.dark.a}`);
    // SwiftUI's radius draws as a CSS blur twice its size, so the radius that
    // draws the token is half its blur. This asked for the blur itself until
    // 24 Dec 2026, and every card's shadow spread twice as far as the web's.
    if (Number(m[3]) !== e.light.blur / 2)
      wrong.push(
        `radius ${m[3]}, half the token's blur is ${e.light.blur / 2}`,
      );
    if (Number(m[4]) !== e.light.x) wrong.push(`x ${m[4]}, token ${e.light.x}`);
    if (Number(m[5]) !== e.light.y) wrong.push(`y ${m[5]}, token ${e.light.y}`);
    if (wrong.length === 0)
      ok(
        `iOS: ${role} matches the tokens in both themes — alpha ${lightAlpha} light, ${darkAlpha} dark`,
      );
    else fail(`iOS: ${role} disagrees with the tokens — ${wrong.join("; ")}`);
  }

  const android = read(
    "packages/android/src/main/java/com/kozmos/tokens/KozmosShadows.kt",
  );
  for (const role of ROLES) {
    const m = new RegExp(`semanticsElevation${role} = ([\\d.]+)\\.dp`).exec(
      android,
    );
    const want = expected[role].light.blur;
    if (m && Number(m[1]) === want)
      ok(`Android: ${role} is ${want}.dp, the role's blur`);
    else
      fail(
        `Android: semanticsElevation${role} is ${m ? `${m[1]}.dp` : "missing"}, the role's blur is ${want}`,
      );
    holdCompose(android, role, [expected[role].light], [expected[role].dark]);
  }
}

// 9. The map controls' role, three layers (decision 40, 2026-09-28).
//
// The SDK's map controls cast Pointr's "Shadows/Floating Components BG": 0 8 8
// at 16%, 0 24 24 at 8% and 0 0 32 at 12% (Figma ce7phRJR1sCkH6zT8EMH8I,
// 434:31572). The light token is pinned to those numbers, and every consumer to
// the token: the web's class, iOS layer by layer (each radius half its blur,
// which is how SwiftUI's radius draws a CSS blur), and Android's layer by layer
// too. The Figma importer does not paint this role yet: its map controls are
// Olcay's to bring over with an Update, and this says so rather than passing
// quietly.
{
  const ROLE = "Map Control";
  const NAME = "semanticsElevationMapControl";
  const PRIMITIVE = "shadow.xl";
  const SDK = [
    { a: 0.16, x: 0, y: 8, blur: 8 },
    { a: 0.08, x: 0, y: 24, blur: 24 },
    { a: 0.12, x: 0, y: 0, blur: 32 },
  ];
  const layersOf = (value, where) =>
    String(value)
      .split(/,(?![^(]*\))/)
      .map((layer) => {
        const rgba = layer.match(
          /rgba?\(\s*(\d+)\s*,\s*(\d+)\s*,\s*(\d+)(?:\s*,\s*([\d.]+))?\s*\)/,
        );
        const dims = layer.replace(/rgba?\([^)]*\)/, "").match(/-?[\d.]+/g);
        if (!rgba || !dims || dims.length < 3)
          throw new Error(`cannot parse ${where}: ${value}`);
        return {
          rgb: [rgba[1], rgba[2], rgba[3]].map(Number),
          a: parseFloat(rgba[4] === undefined ? "1" : rgba[4]),
          x: Number(dims[0]),
          y: Number(dims[1]),
          blur: Number(dims[2]),
        };
      });
  const token = {};
  for (const mode of ["light", "dark"]) {
    const tree = JSON.parse(read(`packages/tokens/src/tokens-${mode}.json`));
    const role = lookup(tree, `Semantics.Elevation.${ROLE}`);
    if (!role) {
      fail(`${mode}: Semantics.Elevation.${ROLE} is missing`);
      continue;
    }
    if (role.$value !== `{${PRIMITIVE}}`)
      fail(
        `${mode}: Elevation.${ROLE} aliases ${role.$value}, expected {${PRIMITIVE}}`,
      );
    token[mode] = layersOf(
      lookup(tree, PRIMITIVE).$value,
      `${mode} ${PRIMITIVE}`,
    );
  }
  if (token.light && token.dark) {
    const geometry = (layers) =>
      layers.map((l) => `${l.x} ${l.y} ${l.blur}`).join(", ");
    if (geometry(token.light) !== geometry(token.dark))
      fail(
        `${ROLE}: the geometry changes between modes (${geometry(token.light)} / ${geometry(token.dark)})`,
      );
    const sdk = token.light.every(
      (l, i) =>
        SDK[i] &&
        l.rgb.every((v) => v === 0) &&
        l.a === SDK[i].a &&
        l.x === SDK[i].x &&
        l.y === SDK[i].y &&
        l.blur === SDK[i].blur,
    );
    if (sdk && token.light.length === SDK.length)
      ok(`light: Elevation.${ROLE} → ${PRIMITIVE}, the SDK's three shadows`);
    else
      fail(
        `light: ${PRIMITIVE} is not the SDK's three shadows: ${JSON.stringify(token.light)}`,
      );
    if (token.dark.every((l, i) => l.a > token.light[i].a))
      ok(
        `dark: Elevation.${ROLE} deepens every layer — ${token.dark.map((l) => l.a).join("/")}`,
      );
    else fail(`dark: ${ROLE} does not deepen every layer against the light`);

    const tailwind = read("packages/styles/tailwind.config.js");
    if (
      /^\s*"map-control":\s*"var\(--semantics-elevation-map-control\)"/m.test(
        tailwind,
      )
    )
      ok("web: shadow-map-control reads --semantics-elevation-map-control");
    else fail("web: tailwind.config.js does not map shadow-map-control");

    const ios = read("packages/ios/Sources/KozmosShadows.swift");
    const block = ios.match(
      new RegExp(
        `${NAME}: \\[KozmosShadowToken\\] = \\[([\\s\\S]*?)\\n    \\]`,
      ),
    );
    const iosLayers = block
      ? [
          ...block[1].matchAll(
            /KozmosShadowToken\(color: kozmosShadowColor\(light: \(([^)]*)\), dark: \(([^)]*)\)\), radius: ([\d.]+), x: ([\d.-]+), y: ([\d.-]+)\)/g,
          ),
        ]
      : [];
    const wrong = [];
    if (iosLayers.length !== token.light.length)
      wrong.push(
        `${iosLayers.length} layer(s) where the token has ${token.light.length}`,
      );
    iosLayers.forEach((m, i) => {
      const l = token.light[i];
      const d = token.dark[i];
      if (!l) return;
      if (Number(m[1].split(",")[3]) !== l.a)
        wrong.push(`layer ${i + 1} light alpha ${m[1].split(",")[3]}`);
      if (Number(m[2].split(",")[3]) !== d.a)
        wrong.push(`layer ${i + 1} dark alpha ${m[2].split(",")[3]}`);
      if (Number(m[3]) !== l.blur / 2)
        wrong.push(
          `layer ${i + 1} radius ${m[3]}, half its blur is ${l.blur / 2}`,
        );
      if (Number(m[4]) !== l.x || Number(m[5]) !== l.y)
        wrong.push(`layer ${i + 1} offset ${m[4]},${m[5]}`);
    });
    if (wrong.length === 0)
      ok(
        `iOS: ${ROLE} is the token's ${token.light.length} layers in both themes, each radius half its blur`,
      );
    else fail(`iOS: ${NAME} disagrees with the tokens — ${wrong.join("; ")}`);

    const android = read(
      "packages/android/src/main/java/com/kozmos/tokens/KozmosShadows.kt",
    );
    const dp = android.match(new RegExp(`${NAME} = ([\\d.]+)\\.dp`));
    if (dp && Number(dp[1]) === token.light[0].blur)
      ok(`Android: ${ROLE}'s elevation is ${dp[1]}.dp, its key light's blur`);
    else
      fail(
        `Android: ${NAME} is ${dp ? `${dp[1]}.dp` : "missing"}, the key light's blur is ${token.light[0].blur}`,
      );
    holdCompose(android, ROLE, token.light, token.dark);

    const plugin = read("figma/foundations-importer/code.js");
    const elevation = plugin.match(/const KOZMOS_ELEVATION = \{([\s\S]*?)\};/);
    if (elevation && /mapControl\s*:/.test(elevation[1]))
      ok("plugin: KOZMOS_ELEVATION carries the map controls' step");
    else
      console.log(
        "  gap   plugin: KOZMOS_ELEVATION has no map-control step yet — the importer's MapControlButton and MapControlsGroup painters still draw the Floating role until the map changes are brought to Figma",
      );
  }
}

console.log(
  `\n${problems.length === 0 ? "ok    every consumer reads Semantics.Elevation" : `${problems.length} problem(s)`}`,
);
process.exit(problems.length === 0 ? 0 : 1);
