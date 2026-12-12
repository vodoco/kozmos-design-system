import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import test from "node:test";
import { fileURLToPath } from "node:url";
import { runtime, templateFunction } from "../lib/code-connect-render.mjs";

// MapAttribution's React snippet writes what its board shows, on every layout (decision 246).
// Code Connect 1.4.2 renders a `figma.boolean` that is false as nothing (`_fcc_renderReactProp`
// returns '' for false), so a board with Show Brand off read as the brand drawn, and one with
// Show Credits off as the credits left to the layout, drawn beside a side panel. Each pair of
// the two properties is now a connect of its own that writes them literally.
const root = path.resolve(
  path.dirname(fileURLToPath(import.meta.url)),
  "../..",
);

function parse() {
  const work = fs.mkdtempSync(path.join(os.tmpdir(), "kozmos-cc-attribution-"));
  const config = path.join(work, "figma.config.json");
  fs.writeFileSync(
    config,
    JSON.stringify({
      codeConnect: {
        parser: "react",
        importPaths: { "src/components/*": "@kozmos-ds/react" },
        include: [
          "src/components/MapAttribution/MapAttribution.figma.tsx",
          "src/components/MapAttribution/MapAttribution.tsx",
        ],
      },
    }),
  );
  const out = path.join(work, "react.json");
  execFileSync(
    "pnpm",
    [
      "--filter",
      "@kozmos-ds/react",
      "exec",
      "figma",
      "connect",
      "parse",
      "--config",
      config,
      "--skip-update-check",
      "--outFile",
      out,
    ],
    { cwd: root, stdio: ["ignore", "ignore", "pipe"] },
  );
  return JSON.parse(fs.readFileSync(out, "utf8"));
}

test("MapAttribution's snippet writes Show Brand and Show Credits as the board sets them", () => {
  const docs = parse();
  for (const appearance of ["Map", "Surface"])
    for (const brand of [true, false])
      for (const credits of [true, false]) {
        const layer = {
          Appearance: appearance,
          "Show Brand": brand,
          "Show Credits": credits,
        };
        // Figma shows the document whose variant restriction the layer meets.
        const shown = docs.filter((doc) =>
          Object.entries(doc.variant ?? {}).every(
            ([name, value]) => layer[name] === value,
          ),
        );
        assert.equal(
          shown.length,
          1,
          `one snippet for ${JSON.stringify(layer)}`,
        );
        const { code } = templateFunction(shown[0].template)(runtime(layer));
        const at = `${JSON.stringify(layer)}:\n${code}`;
        assert.equal(
          /\bshowBrand=\{false\}/.test(code),
          !brand,
          `showBrand={false} exactly when Show Brand is off, ${at}`,
        );
        assert.equal(
          /\bshowCredits=\{false\}/.test(code),
          !credits,
          `showCredits={false} exactly when Show Credits is off, ${at}`,
        );
        assert.equal(
          /\bshowCredits(=\{true\})?(?=[\s/>])/.test(code),
          credits,
          `showCredits exactly when Show Credits is on, ${at}`,
        );
        assert.match(
          code,
          new RegExp(`appearance="${appearance.toLowerCase()}"`),
        );
      }
});
