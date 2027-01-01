import { readFileSync } from "node:fs";
import { gzipSync } from "node:zlib";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";
import { build } from "vite";

const dist = fileURLToPath(new URL("../dist", import.meta.url));
const kb = (text: string | Uint8Array) =>
  gzipSync(text, { level: 6 }).length / 1024;

/** What an app's bundler keeps of the built package for one import, minified and gzipped. */
async function cost(code: string) {
  const result = await build({
    root: dist,
    configFile: false,
    logLevel: "error",
    plugins: [
      {
        name: "one-import",
        resolveId: (id) => (id === "one-import" ? id : null),
        load: (id) => (id === "one-import" ? code : null),
      },
    ],
    build: {
      write: false,
      minify: "esbuild",
      rollupOptions: {
        input: "one-import",
        preserveEntrySignatures: "strict",
        external: ["react", "react/jsx-runtime", "vue"],
        onwarn: () => {},
      },
    },
  });
  const [{ output }] = [result].flat() as { output: { code?: string }[] }[];
  return kb(output.map(({ code: text }) => text ?? "").join(""));
}

/**
 * The charts are outside @kozmos-ds/react's budget, so they have their own:
 * what each entry cost when it was built, and half a KB.
 */
describe("the built package", () => {
  it.each([
    ["React's charts", `export * from "${dist}/index.js"`, 10.25],
    ["Vue's charts", `export * from "${dist}/vue/index.js"`, 10.2],
    ["the map's layers", `export * from "${dist}/map/index.js"`, 2.6],
  ])("%s stay under their limit", async (_, code, limit) => {
    const size = await cost(code);
    expect(size).toBeGreaterThan(1);
    expect(size).toBeLessThanOrEqual(limit);
  });

  it("the stylesheet's gaps and moves grow on a kiosk in Safari", () => {
    const sheet = readFileSync(`${dist}/style.css`, "utf8");
    const written = sheet.match(/[{;](?:gap|transform|border-radius):[^;}]+/g)!;
    expect(written.length).toBeGreaterThan(12);
    // WebKit's zoom forgets a rem in these (packages/styles/postcss/zoomed-rem.cjs).
    expect(written.filter((each) => /\drem\b/.test(each))).toEqual([]);
  });

  it("the stylesheet stays under its own", () => {
    const size = kb(readFileSync(`${dist}/style.css`));
    expect(size).toBeLessThanOrEqual(2.6);
  });

  it.each([
    ["React's", "DonutChart", "index.js"],
    ["Vue's", "KozmosDonutChart", "vue/index.js"],
  ])("%s donut leaves the plots out", async (_, name, file) => {
    const whole = await cost(`export * from "${dist}/${file}"`);
    const alone = await cost(`export { ${name} } from "${dist}/${file}"`);
    expect(alone).toBeLessThan(whole * 0.7);
  });
});
