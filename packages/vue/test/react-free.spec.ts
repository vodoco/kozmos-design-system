import fs from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";

/**
 * `@kozmos-ds/vue` and its `./dashboard` reach no React (Vue 3 Phase 0):
 * their built JavaScript and their declarations import nothing from
 * `react`, `react-dom` or `@kozmos-ds/react`. Only `react-bridge` may. And
 * the main entry reaches no Dashboard module (decision 183). Read from the
 * build (`pnpm build`, which `test` depends on), so it holds what ships.
 */
const DIST = path.resolve(__dirname, "../dist");
const REACT = /^(react|react-dom|@kozmos-ds\/react)(\/.*)?$/;

/** Every module a file names, in an import, export … from, import() or require(). */
export function specifiers(text: string): string[] {
  const found: string[] = [];
  const patterns = [
    /\bfrom\s*["']([^"']+)["']/g,
    /\bimport\s*["']([^"']+)["']/g,
    /\b(?:import|require)\s*\(\s*["']([^"']+)["']\s*\)/g,
  ];
  for (const pattern of patterns)
    for (const match of text.matchAll(pattern)) found.push(match[1]);
  return found;
}

/** What a file imports from React, as `file: specifier`. */
export function reactImports(
  files: { file: string; text: string }[],
): string[] {
  return files.flatMap(({ file, text }) =>
    specifiers(text)
      .filter((specifier) => REACT.test(specifier))
      .map((specifier) => `${file}: ${specifier}`),
  );
}

/**
 * Every built file `entries` reach through relative imports: the entry
 * bundles and any chunk they share, however deep. A shared chunk is where a
 * React import would hide once the build splits code.
 */
export function reachable(
  entries: string[],
  read: (file: string) => string = (file) => fs.readFileSync(file, "utf8"),
): string[] {
  const seen = new Set<string>();
  const visit = (file: string) => {
    if (seen.has(file)) return;
    seen.add(file);
    for (const specifier of specifiers(read(file)))
      if (specifier.startsWith("./") || specifier.startsWith("../"))
        visit(path.resolve(path.dirname(file), specifier));
  };
  entries.forEach(visit);
  return [...seen];
}

/** The two entries' built files: what their bundles reach, and every declaration outside react-bridge. */
function nativeFiles() {
  const declarations: string[] = [];
  const walk = (dir: string) => {
    for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
      const full = path.join(dir, entry.name);
      if (entry.isDirectory()) {
        if (path.relative(DIST, full) !== "react-bridge") walk(full);
      } else if (entry.name.endsWith(".d.ts")) declarations.push(full);
    }
  };
  walk(DIST);
  return [
    ...reachable([
      path.join(DIST, "kozmos-vue.mjs"),
      path.join(DIST, "kozmos-vue.cjs"),
      path.join(DIST, "dashboard.mjs"),
      path.join(DIST, "dashboard.cjs"),
    ]),
    ...declarations,
  ].map((file) => ({
    file: path.relative(DIST, file),
    text: fs.readFileSync(file, "utf8"),
  }));
}

describe("the main entry and ./dashboard are React-free", () => {
  it("reads the built bundles and declarations", () => {
    const files = nativeFiles().map((entry) => entry.file);
    expect(files).toEqual(
      expect.arrayContaining([
        "kozmos-vue.mjs",
        "kozmos-vue.cjs",
        "index.d.ts",
        path.join("components", "Button", "Button.d.ts"),
        "dashboard.mjs",
        "dashboard.cjs",
        path.join("dashboard", "index.d.ts"),
        path.join("esm", "dashboard", "BrandLoader", "BrandLoader.mjs"),
      ]),
    );
    expect(files.some((file) => file.startsWith("react-bridge"))).toBe(false);
  });

  it("imports nothing from react, react-dom or @kozmos-ds/react", () => {
    expect(reactImports(nativeFiles())).toEqual([]);
  });

  it("names a React import in every form it can be written", () => {
    expect(
      reactImports([
        {
          file: "planted.mjs",
          text: [
            'import React from "react";',
            'import { createRoot } from "react-dom/client";',
            'export { Button } from "@kozmos-ds/react";',
            'const s = require("react-dom/server");',
            'await import("react/jsx-runtime");',
            'import "react";',
            'import { h } from "vue";',
            'import { cva } from "class-variance-authority";',
            'import { Slot } from "reka-ui";',
          ].join("\n"),
        },
      ]),
    ).toEqual([
      "planted.mjs: react",
      "planted.mjs: react-dom/client",
      "planted.mjs: @kozmos-ds/react",
      "planted.mjs: react",
      "planted.mjs: react-dom/server",
      "planted.mjs: react/jsx-runtime",
    ]);
  });

  it("follows shared chunks to a React import two files deep", () => {
    const files: Record<string, string> = {
      "/dist/kozmos-vue.mjs":
        'import { a } from "./chunks/a.mjs";\nimport { h } from "vue";',
      "/dist/chunks/a.mjs": 'export * from "../shared/b.mjs";',
      "/dist/shared/b.mjs": 'import { useState } from "react";',
      "/dist/unrelated.mjs": 'import "react-dom";',
    };
    const found = reachable(["/dist/kozmos-vue.mjs"], (file) => files[file]);
    expect(found.sort()).toEqual(
      [
        "/dist/chunks/a.mjs",
        "/dist/kozmos-vue.mjs",
        "/dist/shared/b.mjs",
      ].sort(),
    );
    expect(
      reactImports(found.map((file) => ({ file, text: files[file] }))),
    ).toEqual(["/dist/shared/b.mjs: react"]);
  });

  it("never reaches the bridge's files from the main entry", () => {
    const reached = reachable([
      path.join(DIST, "kozmos-vue.mjs"),
      path.join(DIST, "kozmos-vue.cjs"),
    ]).map((file) => path.relative(DIST, file));
    // The entry's own files, and its modules' under dist/esm.
    expect(
      reached.filter((file) => /(^|\/)react-bridge(\/|\.)/.test(file)),
    ).toEqual([]);
  });

  it("reaches no Dashboard module from the main entry, and the main entry's modules from ./dashboard", () => {
    const from = (...files: string[]) =>
      reachable(files.map((file) => path.join(DIST, file))).map((file) =>
        path.relative(DIST, file),
      );
    const dashboard = /^(esm\/(recipes\/)?dashboard\/|dashboard\.)/;
    expect(
      from("kozmos-vue.mjs", "kozmos-vue.cjs").filter((file) =>
        dashboard.test(file),
      ),
    ).toEqual([]);
    // A module's core part is the main entry's own, one module in both, so
    // an app of both entries has one Backdrop.
    const modules = from("dashboard.mjs");
    expect(modules.some((file) => dashboard.test(file))).toBe(true);
    expect(modules).toContain(
      path.join("esm", "components", "Backdrop", "Backdrop.mjs"),
    );
    expect(from("kozmos-vue.mjs")).toContain(
      path.join("esm", "components", "Backdrop", "Backdrop.mjs"),
    );
  });

  it("lets the bridge import React, which is what it is for", () => {
    // Through its adapter: the entry itself mounts no part of React's.
    const files = reachable([path.join(DIST, "react-bridge.mjs")]);
    const found = reactImports(
      files.map((file) => ({
        file: path.relative(DIST, file),
        text: fs.readFileSync(file, "utf8"),
      })),
    ).map((each) => each.split(": ")[1]);
    expect([...new Set(found)].sort()).toEqual([
      "@kozmos-ds/react",
      "react",
      "react-dom",
      "react-dom/client",
    ]);
  });
});
