// Builds each entry of the package, with its declarations beside it.
//
// unplugin-dts rolls every entry's declarations into the one file that
// package.json's `types` names, dist/index.d.ts, and clears the others away.
// So each entry's are read as it ends, and written once all are built.
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import dts from "unplugin-dts/vite";
import { build } from "vite";
import { emitFormatDeclarations } from "../../scripts/emit-format-declarations.mjs";

const root = path.dirname(fileURLToPath(import.meta.url));
const TYPES = path.join(root, "dist/index.d.ts");
const ENTRIES = [
  { source: "src/index.ts", out: "dist" },
  // Layers and legends alone, for an app that draws charts on its map and
  // nowhere else.
  { source: "src/map/index.ts", out: "dist/map" },
];

fs.rmSync(path.join(root, "dist"), { recursive: true, force: true });
const types = [];
for (const { source, out } of ENTRIES) {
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
      lib: {
        entry: path.join(root, source),
        formats: ["es", "cjs"],
        fileName: (format) => (format === "es" ? "index.js" : "index.cjs"),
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
