/**
 * Keep every glass surface reading the same effect.
 *
 * `Semantics.Effect.glass` existed for months as numbers no platform read:
 * the web's glass utility computed its own blur from a design-config slider,
 * three map cards each hand-wrote "bg-white/70 backdrop-blur-3xl", and iOS
 * and Android drew their glass buttons as white at 16 % with no blur at all.
 * The glass surface role composes from the token; this
 * asserts the token, its native emission, the web's rule and the consumers
 * still agree, and that no source, React's or Vue's, hand-rolls glass.
 */
import fs from "node:fs";
import path from "node:path";

const ROOT = process.cwd();
const read = (p) => fs.readFileSync(path.join(ROOT, p), "utf8");
const exists = (p) => fs.existsSync(path.join(ROOT, p));
const problems = [];
const ok = (msg) => console.log(`  ok    ${msg}`);
const fail = (msg) => {
  problems.push(msg);
  console.log(`  FAIL  ${msg}`);
};
const near = (a, b) => Math.abs(a - b) < 1e-6;

const FIELDS = {
  opacity: { swift: "opacity", kotlin: "opacity", css: "--semantics-effect-glass-opacity" },
  blur: { swift: "blur", kotlin: "blur", css: "--semantics-effect-glass-blur" },
  saturation: { swift: "saturation", kotlin: "saturation", css: "--semantics-effect-glass-saturation" },
  "noise.opacity": { swift: "noiseOpacity", kotlin: "noiseOpacity", css: "--semantics-effect-glass-noise-opacity" },
  "border.opacity": { swift: "borderOpacity", kotlin: "borderOpacity", css: "--semantics-effect-glass-border-opacity" },
  "refraction.opacity": { swift: "refractionOpacity", kotlin: "refractionOpacity", css: "--semantics-effect-glass-refraction-opacity" },
};

const lookup = (tokens, dotted) =>
  dotted.split(".").reduce((o, k) => (o && o[k] !== undefined ? o[k] : undefined), tokens);

console.log("Glass parity — Semantics.Effect.glass against its consumers\n");

// 1. The token, both modes, the same numbers.
const values = {};
{
  const modes = {};
  for (const mode of ["light", "dark"]) {
    const t = JSON.parse(read(`packages/tokens/src/tokens-${mode}.json`));
    modes[mode] = {};
    for (const field of Object.keys(FIELDS)) {
      const token = lookup(t, `Semantics.Effect.glass.${field}`);
      if (!token || typeof token.$value !== "number") {
        fail(`${mode}: Semantics.Effect.glass.${field} is missing or not a number`);
        continue;
      }
      modes[mode][field] = token.$value;
    }
  }
  for (const field of Object.keys(FIELDS)) {
    if (modes.light[field] === undefined || modes.dark[field] === undefined) continue;
    if (!near(modes.light[field], modes.dark[field]))
      fail(`Effect.glass.${field} differs between modes (${modes.light[field]} / ${modes.dark[field]}); the theme decides the tint, not the effect`);
    else {
      values[field] = modes.light[field];
      ok(`token: Effect.glass.${field} = ${modes.light[field]}`);
    }
  }
}

// 1b. The edge's colour (GAP-229, decision 208): a colour token beside the
// edge's opacity, white in both modes, which every platform's edge reads
// with that opacity. Until then each platform wrote the white in.
const EDGE_COLOUR = {
  token: "Semantics.Effect.glass.border.color",
  css: "--semantics-effect-glass-border-color",
  swift: "KozmosColors.semanticsEffectGlassBorderColor",
  kotlin: "KozmosThemeTokens.semanticsEffectGlassBorderColor",
};
{
  for (const mode of ["light", "dark"]) {
    const t = JSON.parse(read(`packages/tokens/src/tokens-${mode}.json`));
    const token = lookup(t, EDGE_COLOUR.token);
    if (!token || token.$type !== "color") fail(`${mode}: ${EDGE_COLOUR.token} is missing or not a colour`);
    else if (String(token.$value).toLowerCase() !== "#ffffff") fail(`${mode}: ${EDGE_COLOUR.token} is ${token.$value}, not white (ruling §5.13)`);
    else ok(`token: ${mode} ${EDGE_COLOUR.token} = ${token.$value}`);
  }
  const css = read("packages/styles/src/styles/owned-components.css");
  for (const role of ["kozmos-surface-glass", "kozmos-button-glass"]) {
    const block = new RegExp(`\\.${role}\\s*\\{([\\s\\S]*?)\\n\\s*\\}`).exec(css);
    if (!block) continue;
    if (!block[1].includes(`var(${EDGE_COLOUR.css})`)) fail(`web: .${role}'s edge does not read ${EDGE_COLOUR.css}`);
    else if (/rgba?\(\s*255\s*,\s*255\s*,\s*255/.test(block[1])) fail(`web: .${role} still writes the edge's white in`);
    else ok(`web: .${role}'s edge reads ${EDGE_COLOUR.css} at the edge's opacity`);
  }
  const natives = [
    ["packages/ios/Sources/KozmosSurface.swift", `${EDGE_COLOUR.swift}.opacity(glass.borderOpacity)`, /Color\.white\.opacity\(glass\.borderOpacity\)/],
    ["packages/android/src/main/java/com/kozmos/components/Surface/Surface.kt", `${EDGE_COLOUR.kotlin}.copy(alpha = KozmosEffects.semanticsEffectGlass.borderOpacity)`, /Color\.White\.copy\(alpha = KozmosEffects\.semanticsEffectGlass\.borderOpacity\)/],
  ];
  for (const [file, reads, written] of natives) {
    const src = read(file);
    if (!src.includes(reads)) fail(`native: ${file}'s glass edge does not read ${reads}`);
    else if (written.test(src)) fail(`native: ${file} still writes the edge's white in`);
    else ok(`native: ${path.basename(file)}'s glass edge reads the colour token at the edge's opacity`);
  }
}

// 2. The web: the role reads the token's variables, not its own numbers.
{
  const css = read("packages/styles/src/styles/owned-components.css");
  const block = /\.kozmos-surface-glass\s*\{([\s\S]*?)\n\s*\}/.exec(css);
  if (!block) fail("web: .kozmos-surface-glass is missing from owned-components.css");
  else {
    for (const field of ["opacity", "blur", "saturation", "border.opacity"]) {
      const variable = FIELDS[field].css;
      if (block[1].includes(`var(${variable})`)) ok(`web: the role reads ${variable}`);
      else fail(`web: the role does not read ${variable}`);
    }
    if (/\d\.\d+\s*\)/.test(block[1].replace(/calc\([^)]*\)/g, "")))
      fail("web: the role carries a number of its own where the token should be");
    const button = /\.kozmos-button-glass\s*\{([\s\S]*?)\n\s*\}/.exec(css);
    if (!button) fail("web: .kozmos-button-glass is missing");
    else {
      const missing = ["opacity", "blur", "saturation", "border.opacity"].map((f) => FIELDS[f].css).filter((v) => !button[1].includes(`var(${v})`));
      if (missing.length) fail(`web: the button's glass variant does not read ${missing.join(", ")}`);
      else ok("web: the button's glass variant reads the glass token, as the surface does");
    }
  }
  const emitted = "packages/tokens/dist/css/variables-light.css";
  if (!exists(emitted)) ok("web: tokens dist not built in this checkout, emitted variables skipped");
  else {
    const vars = read(emitted);
    for (const [field, spec] of Object.entries(FIELDS)) {
      const m = new RegExp(`${spec.css}:\\s*([\\d.]+)`).exec(vars);
      if (!m) fail(`web: ${spec.css} is not emitted`);
      else if (!near(Number(m[1]), values[field])) fail(`web: ${spec.css} is ${m[1]}, the token is ${values[field]}`);
      else ok(`web: ${spec.css} emitted as the token`);
    }
  }
}

// 3. The native emissions, in the packages and — when built — in dist.
{
  const files = {
    swift: ["packages/ios/Sources/KozmosEffects.swift", "packages/tokens/dist/ios/KozmosEffects.swift"],
    kotlin: ["packages/android/src/main/java/com/kozmos/tokens/KozmosEffects.kt", "packages/tokens/dist/android/src/main/java/com/kozmos/tokens/KozmosEffects.kt"],
  };
  for (const [lang, [packaged, built]] of Object.entries(files)) {
    if (!exists(packaged)) {
      fail(`native: ${packaged} is missing`);
      continue;
    }
    const src = read(packaged);
    for (const [field, spec] of Object.entries(FIELDS)) {
      const name = spec[lang];
      const m = new RegExp(`${name}\\s*[:=]\\s*([\\d.]+)`).exec(src);
      if (!m) fail(`native: ${name} is missing from ${packaged}`);
      else if (!near(Number(m[1]), values[field])) fail(`native: ${name} is ${m[1]} in ${packaged}, the token is ${values[field]}`);
      else ok(`native: ${lang} ${name} matches the token`);
    }
    if (exists(built) && read(built) !== src) fail(`native: ${packaged} differs from the built ${built}; copy the build over`);
  }
}

// 4. The consumers: on the role, and none of them hand-rolling glass.
{
  const web = [
    "packages/react/src/components/ManoeuvreCard/ManoeuvreCard.tsx",
    "packages/react/src/components/RouteSummary/RouteSummary.tsx",
    // FeedbackCard draws its card from its recipe, shared with Vue.
    "packages/react/src/recipes/feedback-card.ts",
    "packages/react/src/components/SaveLocationCard/SaveLocationCard.tsx",
    "packages/react/src/components/RoutingInputGroup/RoutingInputGroup.tsx",
  ];
  // The classes live apart from the Surface component, so a part that takes
  // only its class does not bring the component into an app's bundle.
  const surface = read("packages/react/src/recipes/surface.ts");
  if (!surface.includes('glass: "kozmos-reset kozmos-surface-glass"') || !surface.includes('solid: "kozmos-reset kozmos-surface-solid"'))
    fail("web: Surface does not name both variants with kozmos-reset");
  else ok("web: Surface names solid and glass, with kozmos-reset");
  for (const file of web) {
    const src = read(file);
    if (!src.includes("surfaceClass(surface)")) fail(`consumer: ${file} does not take its surface from Surface`);
    else if (/bg-white\/70|backdrop-blur-3xl|bg-background\/90|kozmos-surface-glass/.test(src)) fail(`consumer: ${file} still hand-rolls glass`);
    else ok(`consumer: ${path.basename(file)} takes its surface from Surface`);
  }
  // Glass hand-rolled anywhere else. The list above names the parts that were
  // moved onto the role; a part nobody named could still write its own
  // translucent fill and blur, so every source file is read — components and
  // recipes, tests, stories and Code Connect files aside — bar the two that
  // define the role (the Surface recipe and the design config's glass
  // switch). A site is a line holding the pattern.
  const HAND_ROLLED = /bg-white\/70|bg-background\/90|backdrop-blur|kozmos-surface-glass/;
  const ROLE_FILES = new Set(["packages/react/src/recipes/surface.ts", "packages/react/src/recipes/design-config.ts"]);
  // Vue's parts write their own classes too, so its source is read as well.
  const SCANNED = ["packages/react/src", "packages/vue/src"];
  // The debt as it stood on 2026-11-29: a ratchet, as in check-raw-values.mjs.
  // Lower a count when a site moves onto the role; never raise one.
  const GLASS_BASELINE = {
    // GAP-301: the floor list's and the floor stepper's fill and blur.
    "packages/react/src/components/FloorSelector/FloorSelector.tsx": 2,
    // GAP-301: the map's message overlay.
    "packages/react/src/components/AdaptiveMapShell/AdaptiveMapShell.tsx": 1,
  };
  const sources = (dir) =>
    fs.readdirSync(path.join(ROOT, dir), { withFileTypes: true }).flatMap((entry) => {
      const rel = `${dir}/${entry.name}`;
      if (entry.isDirectory()) return entry.name === "__tests__" ? [] : sources(rel);
      return /\.tsx?$/.test(entry.name) && !/\.(?:test|spec|stories|figma)\.tsx?$/.test(entry.name) ? [rel] : [];
    });
  const sites = new Map();
  let scanned = 0;
  for (const file of SCANNED.flatMap(sources).sort()) {
    if (ROLE_FILES.has(file)) continue;
    scanned += 1;
    const lines = read(file).split("\n");
    const hits = lines.map((line, i) => (HAND_ROLLED.test(line) ? i + 1 : 0)).filter(Boolean);
    if (hits.length) sites.set(file, hits);
  }
  const grown = [];
  const shrunk = [];
  for (const [file, lines] of sites) {
    const base = GLASS_BASELINE[file] ?? 0;
    if (lines.length > base) grown.push(`${file}:${lines.join(",")} (${lines.length}, baseline ${base})`);
  }
  for (const [file, base] of Object.entries(GLASS_BASELINE)) {
    const now = sites.get(file)?.length ?? 0;
    if (now < base) shrunk.push(`${file} (${now}, baseline ${base})`);
  }
  const total = [...sites.values()].reduce((sum, lines) => sum + lines.length, 0);
  const named = Object.entries(GLASS_BASELINE).map(([file, n]) => `${path.basename(file)} (${n})`).join(", ");
  if (grown.length) fail(`web: glass hand-rolled outside the role — ${grown.join("; ")}. Take the surface from Surface (surfaceClass) instead.`);
  else if (shrunk.length) fail(`web: hand-rolled glass down — ${shrunk.join("; ")}. Lower GLASS_BASELINE in this file to lock the gain in.`);
  else ok(`web: ${scanned} source file(s) read under ${SCANNED.join(" and ")}; the only hand-rolled glass is the GAP-301 baseline, ${total} site(s) — ${named}`);
  // ManoeuvreCard reaches the role through the guidance surface it shares with
  // the other guidance parts (Utilities/GuidanceAppearance.swift, since #193),
  // so that modifier is held to the role and the card to the modifier.
  const guidance = "packages/ios/Sources/Utilities/GuidanceAppearance.swift";
  const ios = ["packages/ios/Sources/Components/ManoeuvreCard/ManoeuvreCard.swift", "packages/ios/Sources/Components/RouteSummary/RouteSummary.swift", guidance];
  for (const file of ios) {
    const src = read(file);
    const viaGuidance = file !== guidance && src.includes("KozmosGuidanceSurface(");
    if (!src.includes(".kozmosSurface(") && !viaGuidance) fail(`consumer: ${file} is not on the role`);
    else if (src.includes("Background0.opacity(0.9)")) fail(`consumer: ${file} still hand-rolls glass`);
    else ok(`consumer: ${path.basename(file)} on the role${viaGuidance ? " (through KozmosGuidanceSurface)" : ""}`);
  }
  const android = ["packages/android/src/main/java/com/kozmos/components/ManoeuvreCard/ManoeuvreCard.kt", "packages/android/src/main/java/com/kozmos/components/RouteSummary/RouteSummary.kt"];
  for (const file of android) {
    const src = read(file);
    if (!src.includes("KozmosSurfaceDefaults")) fail(`consumer: ${file} is not on the role`);
    else if (src.includes("copy(alpha = 0.9f)")) fail(`consumer: ${file} still hand-rolls glass`);
    else ok(`consumer: ${path.basename(file)} on the role`);
  }
}

console.log();
if (problems.length) {
  console.log(`${problems.length} problem(s)`);
  process.exit(1);
}
console.log("ok    glass parity");
