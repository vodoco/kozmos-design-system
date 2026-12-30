import fs from "node:fs";
import path from "node:path";
import { createRequire } from "node:module";
import { pathToFileURL } from "node:url";
import { chromium, firefox, webkit } from "playwright";

/** Bundle built public package entry points, never a React source alias. */
export const buildReactFixture = (entry) =>
  buildFixture({
    package: "packages/react",
    entry: `tests/integration/${entry}`,
    css: "packages/react/dist/style.css",
    // Cross-workspace examples must share the fixture host's React instance.
    dedupe: ["react", "react-dom"],
  });

/** The same of Vue's built package, whose stylesheet is @kozmos-ds/styles'. */
export const buildVueFixture = (entry) =>
  buildFixture({
    package: "packages/vue",
    entry: `test/integration/${entry}`,
    css: "packages/styles/dist/style.css",
    dedupe: ["vue"],
    // Vue's esm-bundler build reads its feature flags from the app's bundler.
    define: {
      __VUE_OPTIONS_API__: "true",
      __VUE_PROD_DEVTOOLS__: "false",
      __VUE_PROD_HYDRATION_MISMATCH_DETAILS__: "false",
    },
  });

async function buildFixture({
  package: directory,
  entry,
  css,
  dedupe,
  define = {},
}) {
  const packageDir = path.join(process.cwd(), directory);
  const require = createRequire(path.join(packageDir, "package.json"));
  const { build } = await import(
    pathToFileURL(
      require.resolve("vite").replace(/index\.cjs$/, "dist/node/index.js"),
    ).href
  );
  const result = await build({
    configFile: false,
    root: packageDir,
    resolve: { dedupe },
    logLevel: "error",
    esbuild: { jsx: "automatic" },
    define: {
      "process.env.NODE_ENV": JSON.stringify("production"),
      ...define,
    },
    build: {
      write: false,
      minify: false,
      rollupOptions: {
        onwarn(warning, warn) {
          if (warning.code !== "MODULE_LEVEL_DIRECTIVE") warn(warning);
        },
      },
      lib: {
        entry: path.join(packageDir, entry),
        formats: ["iife"],
        name: "KozmosFixture",
      },
    },
  });
  return {
    code: (Array.isArray(result) ? result[0] : result).output.find(
      (output) => output.type === "chunk",
    ).code,
    css: fs.readFileSync(path.join(process.cwd(), css), "utf8"),
  };
}

export async function launchFixtureBrowser({
  pointer,
  scrollbars = false,
} = {}) {
  if (pointer !== undefined && pointer !== "mouse" && pointer !== "touch")
    throw new Error(`Unsupported fixture pointer: ${pointer}`);
  const requested = process.env.ADAPTIVE_BROWSER ?? "chromium";
  const engines = { chromium, chrome: chromium, firefox, webkit };
  if (!Object.hasOwn(engines, requested))
    throw new Error(`Unsupported ADAPTIVE_BROWSER: ${requested}`);
  const browser = await engines[requested].launch({
    channel: requested === "chrome" ? "chrome" : undefined,
    // Headless Chromium hides its scrollbars; `scrollbars` draws its classic
    // ones, which take room, as Windows and Linux do.
    ignoreDefaultArgs:
      scrollbars && engines[requested] === chromium
        ? ["--hide-scrollbars"]
        : undefined,
    // Headless Linux Firefox can report no physical pointer even when
    // Playwright sends mouse events. Pin input capabilities only for tests
    // explicitly exercising them; other fixtures retain their environment.
    // Gecko LookAndFeel: Coarse=1, Fine=2, Hover=4.
    // https://github.com/mozilla/gecko-dev/blob/master/widget/LookAndFeel.h
    firefoxUserPrefs:
      requested === "firefox" && pointer !== undefined
        ? {
            "ui.primaryPointerCapabilities": pointer === "mouse" ? 6 : 1,
            "ui.allPointerCapabilities": pointer === "mouse" ? 6 : 1,
          }
        : undefined,
  });
  console.log(
    `Browser: ${requested} (${browser.browserType().name()} ${browser.version()})`,
  );
  return browser;
}

export async function settleLayout(page) {
  await page.evaluate(
    () =>
      new Promise((resolve) =>
        requestAnimationFrame(() =>
          requestAnimationFrame(() => requestAnimationFrame(resolve)),
        ),
      ),
  );
}
