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
        external: [
          "@kozmos-ds/react",
          "@kozmos-ds/vue",
          "react",
          "react/jsx-runtime",
          "vue",
        ],
        onwarn: () => {},
      },
    },
  });
  const [{ output }] = [result].flat() as { output: { code?: string }[] }[];
  return kb(output.map(({ code: text }) => text ?? "").join(""));
}

/**
 * The editor is outside @kozmos-ds/react's budget, so it has its own: what
 * each entry cost when it was built, and half a KB. Kozmos for React and for
 * Vue are the app's already, and are not counted.
 */
describe("the built package", () => {
  it.each([
    ["React's editor", `export * from "${dist}/index.js"`, 6.65],
    ["Vue's editor", `export * from "${dist}/vue/index.js"`, 6.75],
  ])("%s stays under its limit", async (_, code, limit) => {
    const size = await cost(code);
    expect(size).toBeGreaterThan(1);
    expect(size).toBeLessThanOrEqual(limit);
  });

  it("the stylesheet stays under its own", () => {
    const size = kb(readFileSync(`${dist}/style.css`));
    expect(size).toBeLessThanOrEqual(1.95);
  });

  it("checking and setting out a text leaves the editor out", async () => {
    const names = "checkJson, formatJson";
    for (const file of ["index.js", "vue/index.js"])
      expect(
        await cost(`export { ${names} } from "${dist}/${file}"`),
        file,
      ).toBeLessThan(1.5);
  });
});
