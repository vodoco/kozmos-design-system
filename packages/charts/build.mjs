// Builds each entry of the package, with its declarations beside it, and the
// stylesheet they share.
//
// unplugin-dts rolls every entry's declarations into the one file that
// package.json's `types` names, dist/index.d.ts, and clears the others away.
// So each entry's are read as it ends, and written once all are built.
import fs from "node:fs";
import { createRequire } from "node:module";
import path from "node:path";
import { fileURLToPath } from "node:url";
import dts from "unplugin-dts/vite";
import { build, transformWithEsbuild } from "vite";
import { emitFormatDeclarations } from "../../scripts/emit-format-declarations.mjs";

const root = path.dirname(fileURLToPath(import.meta.url));
const TYPES = path.join(root, "dist/index.d.ts");
/** The browsers @kozmos-ds/react declares, in esbuild's words. */
const TARGET = ["chrome118", "edge118", "safari17.4", "firefox146"];
const ENTRIES = [
  // React's charts use hooks, so a server component has to be told.
  { source: "src/index.ts", out: "dist", banner: '"use client";' },
  { source: "src/vue/index.ts", out: "dist/vue" },
  // Layers and legends alone, for an app that draws charts on its map and
  // nowhere else.
  { source: "src/map/index.ts", out: "dist/map" },
];

fs.rmSync(path.join(root, "dist"), { recursive: true, force: true });
const types = [];
for (const { source, out, banner } of ENTRIES) {
  await build({
    root,
    configFile: false,
    logLevel: "warn",
    // Left unset, unplugin-dts hands API Extractor `bundledPackages:
    // undefined`, which its config schema refuses.
    plugins: [
      dts({
        insertTypesEntry: true,
        outDirs: "dist",
        bundleTypes: { bundledPackages: [] },
      }),
    ],
    build: {
      outDir: out,
      emptyOutDir: false,
      sourcemap: true,
      target: TARGET,
      lib: {
        entry: path.join(root, source),
        formats: ["es", "cjs"],
        fileName: (format) => (format === "es" ? "index.js" : "index.cjs"),
      },
      rollupOptions: {
        external: ["react", "react/jsx-runtime", "vue"],
        output: { banner },
      },
    },
  });
  types.push([path.join(root, out), fs.readFileSync(TYPES, "utf8")]);
  fs.rmSync(TYPES);
}
for (const [directory, text] of types) {
  fs.writeFileSync(path.join(directory, "index.d.ts"), text);
  emitFormatDeclarations(directory);
}

const sheet = path.join(root, "src/style.css");
// A gap in rem grows on a kiosk in Safari too, as in Kozmos's own sheet.
const styles = createRequire(path.join(root, "../styles/package.json"));
const zoomedRem = styles("./postcss/zoomed-rem.cjs");
const { css } = await styles("postcss")([zoomedRem()]).process(
  fs.readFileSync(sheet, "utf8"),
  { from: sheet, map: false },
);
const { code } = await transformWithEsbuild(css, sheet, {
  loader: "css",
  minify: true,
  target: TARGET,
  sourcemap: false,
});
fs.writeFileSync(path.join(root, "dist/style.css"), code);
