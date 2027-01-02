#!/usr/bin/env node
// A pull request that changes what a published package ships must say how it
// is released: a changeset naming that package, or an empty changeset
// (`pnpm changeset --empty`) when it genuinely needs none. Nothing between
// react 0.4.0 and #120 carried one, so a release would have versioned none of
// it, and react pins its siblings exactly (Olcay's decision 8: one catch-up,
// then a changeset in every pull request).
//
// What ships, per package: its src/ apart from tests, stories, docs pages and
// Code Connect files; the build files beside it; the consumer-facing fields of
// its package.json and the scripts that build and pack it; and the files
// outside it that its build runs or extends. The last are read from the
// packages themselves rather than listed here: a file a build script names
// (`node ../../scripts/emit-format-declarations.mjs` in react's, icons' and
// product-contracts'), a tsconfig a package's tsconfig extends
// (tsconfig.base.json), and what those files import. An edit to one of them
// needs a changeset for every package whose build reads it.
//
// `changeset status --since` is not used: it counts the private apps and the
// docs as packages too, so every story or docs edit would ask for one.
import { execFileSync } from "node:child_process";
import fs from "node:fs";
import { createRequire } from "node:module";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { NEXT_ONLY } from "./policy.mjs";

const require = createRequire(import.meta.url);

// The packages npm receives through Changesets. iOS and Android ship through
// their own channels, @kozmos-ds/vue is versioned by hand on `next`
// (handVersionedNamed below), and every other workspace package is private.
export const PUBLISHED = {
  "@kozmos-ds/react": "packages/react",
  "@kozmos-ds/charts": "packages/charts",
  "@kozmos-ds/code-editor": "packages/code-editor",
  "@kozmos-ds/icons": "packages/icons",
  "@kozmos-ds/product-contracts": "packages/product-contracts",
  "@kozmos-ds/tokens": "packages/tokens",
  // The shared stylesheet (Vue 3 Phase 0), which react copies into its dist.
  "@kozmos-ds/styles": "packages/styles",
};

// Under src/, what never reaches dist: tests, stories, docs pages, Code
// Connect files and snapshots.
const NOT_SHIPPED =
  /(^|\/)(__tests__|tests?)\/|\.(test|spec|stories)\.[cm]?[jt]sx?$|\.figma\.tsx?$|\.mdx?$|\.snap$/;
// Beside src/, the files that decide what dist holds: the build configs, any
// Vite config (vite.config.mts, and icons' vite.vue.config.mts, which builds
// its Vue entry), the PostCSS plugins styles' build runs over every rule it
// ships (postcss/scoped-css.cjs, postcss/token-alpha.cjs), the Vite plugins
// react's build runs over every module (vite-plugins/), the modules under a
// package's scripts/, which its build runs (icons' roll-vue-declarations.mjs
// and what it imports), a subpath's own package.json one folder down (icons'
// vue/package.json, which ships and resolves @kozmos-ds/icons/vue for
// node10). A tsconfig counts when the build reads it (buildTsconfigs below),
// since its `exclude` is what unplugin-dts publishes. Until 5 Nov the configs
// matched by exact name, and icons' Vue build files counted for no package.
const BUILD_FILES =
  /^(vite(\.[\w-]+)?\.config\.[cm]?[jt]s|tailwind\.config\.[cm]?[jt]s|postcss\.config\.[cm]?[jt]s|postcss\/(?![^/]*\.test\.)[^/]+\.[cm]?js|vite-plugins\/(?![^/]*\.test\.)[^/]+\.[cm]?js|scripts\/(?![^/]*\.test\.)[^/]+\.[cm]?[jt]s|[a-z0-9-]+\/package\.json|build\.mjs|config\.json)$/;
// package.json fields a consumer's resolver, bundler or installer reads, or
// that decide what the tarball holds and how it is published. A version bump
// alone is the release itself, not a change to release.
const CONSUMER_FIELDS = [
  // how the package resolves, and what a bundler may drop
  "type",
  "exports",
  "imports",
  "main",
  "module",
  "browser",
  "types",
  "typings",
  "unpkg",
  "jsdelivr",
  "bin",
  "sideEffects",
  // what installs with it, and where it may install
  "dependencies",
  "peerDependencies",
  "peerDependenciesMeta",
  "optionalDependencies",
  "bundleDependencies",
  "bundledDependencies",
  "engines",
  "os",
  "cpu",
  // what the tarball holds, and how it is published
  "files",
  "publishConfig",
  // the browsers its build targets: react's floor, which it calls breaking
  // to raise
  "browserslist",
];
// The scripts that make or ship what the tarball holds: `build`, which the
// release runs; what pnpm runs when it packs; and what a consumer's install
// runs. Any script one of them runs by name counts with it. The rest (test,
// lint, dev, figma:publish…) only a person or CI runs.
const SHIPPING_SCRIPTS = [
  "build",
  "prepack",
  "prepare",
  "postpack",
  "preinstall",
  "install",
  "postinstall",
];
const MODULE = /\.[cm]?[jt]sx?$/;
const TSCONFIGS = ["tsconfig.json", "tsconfig.build.json"];

// Outside styles, the sources its Tailwind build scans for the classes it
// emits (`content.files` in packages/styles/tailwind.config.js): a class one
// of them adds or drops changes the style.css styles ships and react copies
// into its dist, so each counts for both. `globs` are the config's, which
// changeset-required.test.mjs holds this list to; `matches` is them as a
// repository path test.
//
// React's src counted for react alone until 0.17.0, so a pull request that
// changed a part's classes released react and left styles' style.css behind
// at its last version, though styles is built from those classes too. Of
// React's scanned files, `matches` takes what react ships (NOT_SHIPPED leaves
// out stories, Code Connect files and docs pages, which the scan also reads):
// a story edit asks for no release, as it never has.
export const STYLESHEET_SCANS = [
  {
    globs: [
      "../react/src/**/*.{js,ts,jsx,tsx}",
      "!../react/src/**/*.test.{js,ts,jsx,tsx}",
      "!../react/src/dashboard/**",
    ],
    matches: (file) =>
      /^packages\/react\/src\/.+\.(js|ts|jsx|tsx)$/.test(file) &&
      !file.startsWith("packages/react/src/dashboard/") &&
      !NOT_SHIPPED.test(file.slice("packages/react/".length)),
    packages: ["@kozmos-ds/styles", "@kozmos-ds/react"],
  },
  {
    globs: [
      "../vue/src/**/*.{vue,js,ts}",
      "!../vue/src/**/*.{spec,test,stories}.{js,ts}",
      "!../vue/src/dashboard/**",
      "!../vue/src/react-bridge/part-takes.ts",
    ],
    matches: (file) =>
      /^packages\/vue\/src\/.+\.(vue|js|ts)$/.test(file) &&
      !/\.(spec|test|stories)\.(js|ts)$/.test(file) &&
      !file.startsWith("packages/vue/src/dashboard/") &&
      file !== "packages/vue/src/react-bridge/part-takes.ts",
    packages: ["@kozmos-ds/styles", "@kozmos-ds/react"],
  },
];

// The tokens' CSS styles' src/index.css imports (`imports`, which
// changeset-required.test.mjs holds to that file), and which its build
// inlines into style.css: packages/tokens/build.mjs builds it from the
// light, dark and density sources. A change to one changes the stylesheet
// styles ships and react copies, whatever either lists as a dependency:
// styles takes tokens only as a build input, so a tokens release alone would
// not carry it.
export const STYLESHEET_TOKENS = {
  imports: [
    "@kozmos-ds/tokens/css/light.css",
    "@kozmos-ds/tokens/css/dark.css",
    "@kozmos-ds/tokens/css/density.css",
  ],
  matches: (file) =>
    /^packages\/tokens\/(src\/tokens-(light|dark|density-[\w-]+)\.json|build\.mjs)$/.test(
      file,
    ),
  packages: ["@kozmos-ds/styles", "@kozmos-ds/react"],
};

/**
 * The published packages whose stylesheet `file` can change: through styles'
 * Tailwind scan, or through the tokens' CSS styles inlines.
 */
export function stylesheetReaders(file) {
  return [...STYLESHEET_SCANS, STYLESHEET_TOKENS]
    .filter((input) => input.matches(file))
    .flatMap((input) => input.packages);
}

const TSCONFIG = /^tsconfig(\.[\w-]+)?\.json$/;

/**
 * The tsconfigs a published package's build reads, as names in `dir`, from
 * `source` (`{ files(dir), read(file) }`): tsconfig.json, which tsc, Vite and
 * unplugin-dts read unless told otherwise; any tsconfig its shipping scripts
 * or its Vite configs name (icons' `tsc -p tsconfig.vue.json`, and
 * vite.vue.config.mts's `tsconfigPath`); and what those extend inside it. A
 * tsconfig nothing but a person or CI reads ships nothing: react's
 * tsconfig.typecheck.json (`pnpm typecheck`), and tsconfig.node.json, a
 * project reference that `tsc` without `-b` never builds.
 */
export function buildTsconfigs(dir, source) {
  const text = source.read(`${dir}/package.json`);
  const named = new Set(["tsconfig.json"]);
  const naming = [
    ...Object.values(shippingScripts(text ? JSON.parse(text) : {})),
    ...source
      .files(dir)
      .filter((file) =>
        /^vite(\.[\w-]+)?\.config\.[cm]?[jt]s$/.test(
          file.slice(dir.length + 1),
        ),
      )
      .map((file) => source.read(file) ?? ""),
  ];
  for (const words of naming)
    for (const [found] of words.matchAll(/tsconfig(?:\.[\w-]+)?\.json/g))
      named.add(found);
  const read = new Set();
  const queue = [...named].map((name) => `${dir}/${name}`);
  while (queue.length) {
    const file = queue.shift();
    if (read.has(file)) continue;
    read.add(file);
    const config = source.read(file);
    if (config == null) continue;
    for (const base of tsconfigExtends(file, config))
      if (base.startsWith(`${dir}/`)) queue.push(base);
  }
  return new Set([...read].map((file) => file.slice(dir.length + 1)));
}

let checkout;
/** This checkout's tracked files, read once. */
const thisCheckout = () =>
  (checkout ??= checkoutSource(
    fileURLToPath(new URL("../../", import.meta.url)),
  ));

/** The published package whose shipped files `file` belongs to, or null. */
export function shippedPackage(
  file,
  packageJsonChanged = () => true,
  source = thisCheckout(),
) {
  for (const [name, dir] of Object.entries(PUBLISHED)) {
    if (!file.startsWith(`${dir}/`)) continue;
    const rest = file.slice(dir.length + 1);
    if (rest.startsWith("src/")) return NOT_SHIPPED.test(rest) ? null : name;
    if (rest === "package.json") return packageJsonChanged(file) ? name : null;
    if (TSCONFIG.test(rest))
      return buildTsconfigs(dir, source).has(rest) ? name : null;
    return BUILD_FILES.test(rest) ? name : null;
  }
  return null;
}

/** A manifest's scripts that build or ship it, with every script they run by name. */
export function shippingScripts(manifest) {
  const scripts = manifest?.scripts ?? {};
  const chosen = {};
  const queue = SHIPPING_SCRIPTS.filter(
    (name) => typeof scripts[name] === "string",
  );
  while (queue.length) {
    const name = queue.shift();
    if (name in chosen) continue;
    chosen[name] = scripts[name];
    for (const [, invoked] of scripts[name].matchAll(
      /\b(?:pnpm|npm|yarn)\s+(?:run(?:-script)?\s+)?([\w:.-]+)/g,
    ))
      if (typeof scripts[invoked] === "string") queue.push(invoked);
  }
  return Object.fromEntries(
    Object.entries(chosen).sort(([a], [b]) => a.localeCompare(b)),
  );
}

/**
 * The consumer-facing fields that differ between two versions of a
 * package.json, with "scripts" when a script that builds or ships it did.
 */
export function consumerChanges(before, after) {
  const changed = CONSUMER_FIELDS.filter(
    (field) =>
      JSON.stringify(before?.[field]) !== JSON.stringify(after?.[field]),
  );
  if (
    JSON.stringify(shippingScripts(before)) !==
    JSON.stringify(shippingScripts(after))
  )
    changed.push("scripts");
  return changed;
}

const join = (...parts) => path.posix.normalize(path.posix.join(...parts));
const insideRepository = (file) =>
  !file.startsWith("../") && !path.posix.isAbsolute(file);

/** The relative paths a module imports, requires or re-exports. */
function relativeSpecifiers(source) {
  return [
    ...source.matchAll(
      /(?:\bfrom|\bimport|\brequire\s*\()\s*\(?\s*["'](\.\.?\/[^"'\n]+)["']/g,
    ),
  ].map((match) => match[1]);
}

/** The path `specifier` names from `file`, as Node or a bundler resolves it, if it exists. */
function resolveFrom(file, specifier, exists) {
  const base = join(path.posix.dirname(file), specifier);
  for (const candidate of [
    base,
    ...[".mjs", ".js", ".cjs", ".ts", ".mts", ".cts", ".json"].map(
      (extension) => base + extension,
    ),
    ...["index.mjs", "index.js", "index.ts"].map((index) => join(base, index)),
  ])
    if (exists(candidate)) return candidate;
  return null;
}

/** The relative tsconfig paths `file` extends, parsed as TypeScript does (comments and all). */
function tsconfigExtends(file, source) {
  const ts = require("typescript");
  const { config } = ts.parseConfigFileTextToJson(file, source);
  const values = [config?.extends ?? []].flat();
  return values
    .filter((value) => typeof value === "string" && value.startsWith("."))
    .map((value) => {
      const target = join(path.posix.dirname(file), value);
      return target.endsWith(".json") ? target : `${target}.json`;
    });
}

/**
 * The files outside `dir` that the package's build reads, from `source`
 * (`{ exists(file), read(file) }`, over repository paths): every path its
 * shipping scripts name, every tsconfig its tsconfig extends, and what those
 * files and its own build configs import, followed to the end. Its own files
 * are left to shippedPackage.
 */
export function buildInputs(dir, manifest, source) {
  const seen = new Set();
  const outside = new Set();
  const visit = (file) => {
    if (seen.has(file) || !insideRepository(file) || !source.exists(file))
      return;
    seen.add(file);
    // A manifest, this package's, a sibling's or the root's, is compared
    // field by field (a version bump alone is exempt), never as a whole.
    if (
      !file.startsWith(`${dir}/`) &&
      path.posix.basename(file) !== "package.json"
    )
      outside.add(file);
    const text =
      MODULE.test(file) || /tsconfig[^/]*\.json$/.test(file)
        ? source.read(file)
        : null;
    if (text == null) return;
    if (MODULE.test(file)) {
      for (const specifier of relativeSpecifiers(text)) {
        const target = resolveFrom(file, specifier, source.exists);
        if (target) visit(target);
      }
    } else for (const base of tsconfigExtends(file, text)) visit(base);
  };
  // The paths a shipping script names: `node ../../scripts/x.mjs`,
  // `--config ../shared/vite.config.mts`, `node build.mjs`.
  for (const command of Object.values(shippingScripts(manifest)))
    for (const word of command.split(/\s+/)) {
      const value = word
        .replace(/^--?[\w-]+=/, "")
        .replace(/^[("']+|[)"';]+$/g, "");
      if (/^\.\.?\//.test(value) || MODULE.test(value)) visit(join(dir, value));
    }
  // The package's own build configs, for what they import from outside it.
  for (const file of source.files(dir))
    if (BUILD_FILES.test(file.slice(dir.length + 1))) visit(file);
  for (const name of TSCONFIGS) visit(`${dir}/${name}`);
  return [...outside].sort();
}

/**
 * File → the published packages whose build reads it, for the files outside
 * each package that its build runs or extends, from `source`
 * (`{ files(dir), exists(file), read(file) }`).
 */
export function sharedBuildInputs(source) {
  const inputs = new Map();
  for (const [name, dir] of Object.entries(PUBLISHED)) {
    const text = source.read(`${dir}/package.json`);
    if (text == null) continue;
    for (const file of buildInputs(dir, JSON.parse(text), source))
      inputs.set(file, [...(inputs.get(file) ?? []), name]);
  }
  return inputs;
}

/** A source over the files git tracks in `root`, read from its working tree. */
function checkoutSource(root) {
  const files = execFileSync("git", ["ls-files"], {
    cwd: root,
    encoding: "utf8",
  })
    .split("\n")
    .filter(Boolean);
  const tracked = new Set(files);
  return {
    files: (dir) => files.filter((file) => file.startsWith(`${dir}/`)),
    exists: (file) => tracked.has(file),
    read: (file) => {
      if (!tracked.has(file)) return null;
      try {
        return fs.readFileSync(path.join(root, file), "utf8");
      } catch {
        return null;
      }
    },
  };
}

let checkoutInputs;
/** sharedBuildInputs for the repository this script is in, as it stands. */
function inputsOfThisCheckout() {
  checkoutInputs ??= sharedBuildInputs(
    checkoutSource(fileURLToPath(new URL("../../", import.meta.url))),
  );
  return checkoutInputs;
}

/**
 * What is missing, as `{ name, files }` per published package that changed
 * without a changeset naming it. `changesets` are the parsed changesets the
 * pull request adds or edits; any empty one waives them all. `buildInputs`
 * maps a file outside the packages to the packages whose build reads it
 * (sharedBuildInputs); by default, this checkout's.
 */
export function missingChangesets({
  changedFiles,
  changesets,
  packageJsonChanged,
  buildInputs = inputsOfThisCheckout(),
}) {
  const changed = new Map();
  const add = (name, file) => {
    const files = changed.get(name) ?? [];
    if (!files.includes(file)) files.push(file);
    changed.set(name, files);
  };
  for (const file of changedFiles) {
    const name = shippedPackage(file, packageJsonChanged);
    if (name) add(name, file);
    for (const reader of buildInputs.get(file) ?? []) add(reader, file);
    for (const reader of stylesheetReaders(file)) add(reader, file);
  }
  if (changesets.some((changeset) => changeset.releases.length === 0))
    return [];
  const named = new Set(
    changesets.flatMap((changeset) => changeset.releases.map((r) => r.name)),
  );
  const order = Object.keys(PUBLISHED);
  return [...changed]
    .filter(([name]) => !named.has(name))
    .sort(([a], [b]) => order.indexOf(a) - order.indexOf(b))
    .map(([name, files]) => ({ name, files }));
}

/**
 * The packages versioned by hand on `next` (release/policy.mjs's NEXT_ONLY)
 * that `changesets` name. Changesets ignores them (.changeset/config.json), so
 * such a changeset is never consumed, and every release plan refuses a
 * pending changeset: one naming @kozmos-ds/vue would block every release.
 * Its version is set in the plan's pull request, its notes in its CHANGELOG.
 */
export function handVersionedNamed(changesets) {
  const named = new Set(
    changesets.flatMap((changeset) => changeset.releases.map((r) => r.name)),
  );
  return Object.keys(NEXT_ONLY).filter((name) => named.has(name));
}

function git(...args) {
  // What git says of a file that isn't there is not for the reader: the caller
  // knows a new package.json by it.
  return execFileSync("git", args, {
    encoding: "utf8",
    stdio: ["ignore", "pipe", "pipe"],
  });
}

function main() {
  const base = process.argv[2] ?? process.env.CHANGESET_BASE ?? "origin/main";
  const range = `${base}...HEAD`;
  const lines = git("diff", "--name-status", "--no-renames", range)
    .split("\n")
    .filter(Boolean)
    .map((line) => line.split("\t"));
  const changedFiles = lines.map(([, file]) => file);
  const parse = createRequire(require.resolve("@changesets/cli"))(
    "@changesets/parse",
  ).default;
  const changesets = lines
    .filter(
      ([status, file]) =>
        status !== "D" &&
        /^\.changeset\/[^/]+\.md$/.test(file) &&
        !file.endsWith("README.md"),
    )
    .map(([, file]) => parse(git("show", `HEAD:${file}`)));
  const mergeBase = git("merge-base", base, "HEAD").trim();
  const packageJsonChanged = (file) => {
    let before = {};
    try {
      before = JSON.parse(git("show", `${mergeBase}:${file}`));
    } catch {
      return true; // a new package.json is a new package
    }
    const after = JSON.parse(git("show", `HEAD:${file}`));
    return consumerChanges(before, after).length > 0;
  };
  // What each package's build reads from outside it, as HEAD has it.
  const files = git("ls-tree", "-r", "--name-only", "HEAD")
    .split("\n")
    .filter(Boolean);
  const tracked = new Set(files);
  const buildInputs = sharedBuildInputs({
    files: (dir) => files.filter((file) => file.startsWith(`${dir}/`)),
    exists: (file) => tracked.has(file),
    read: (file) => (tracked.has(file) ? git("show", `HEAD:${file}`) : null),
  });
  const handVersioned = handVersionedNamed(changesets);
  if (handVersioned.length > 0) {
    console.error(
      `A changeset names ${handVersioned.join(", ")}, which is versioned by hand on next ` +
        "and which Changesets ignores, so the changeset would never be consumed and would " +
        "block every release. Leave it out (an empty changeset when nothing else releases); " +
        "its version and CHANGELOG are set in the pull request that plans its release " +
        "(docs/release-process.md, the next channel).",
    );
    process.exit(1);
  }
  const missing = missingChangesets({
    changedFiles,
    changesets,
    packageJsonChanged,
    buildInputs,
  });
  if (missing.length === 0) {
    console.log(
      `Changesets: every published change since ${base} is described (${changesets.length} changeset(s)).`,
    );
    return;
  }
  for (const { name, files: shipped } of missing) {
    console.error(
      `${name} ships changes with no changeset naming it:\n  ${shipped.join("\n  ")}`,
    );
  }
  console.error(
    "\nAdd one with `pnpm changeset` (see CONTRIBUTING.md, Changesets). If this pull request " +
      "genuinely needs no release, add an empty one: `pnpm changeset --empty`.",
  );
  process.exit(1);
}

if (import.meta.url === pathToFileURL(process.argv[1]).href) main();
