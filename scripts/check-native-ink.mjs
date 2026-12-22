#!/usr/bin/env node
/**
 * Native ink: SwiftUI and Compose draw text and glyphs in foreground/0, as
 * React does (decision 284), from one default ink each, `KozmosInk`.
 *
 * Reads every Swift file under packages/ios/Sources and every Kotlin file
 * under packages/android/src/main, the generated token copies left out, and
 * fails on foreground/100 named in code, foreground/0 read past KozmosInk,
 * or Material's onSurface or onBackground read by a part, unless
 * scripts/native-ink.json allows that line and says why. It fails too when an
 * entry there matches no line, when KozmosInk's default is not foreground/0
 * on either native, and when Compose's Material scheme does not map
 * onSurface and onBackground to KozmosInk.Default. scripts/lib/native-ink.mjs
 * holds the verdicts; scripts/lib/native-ink.test.mjs their tests.
 *
 *   node scripts/check-native-ink.mjs          # the verdict
 *   node scripts/check-native-ink.mjs --json   # every use found, allowed or not
 */
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { evaluate } from "./lib/native-ink.mjs";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const SOURCES = [
  ["packages/ios/Sources", ".swift"],
  ["packages/android/src/main", ".kt"],
];

export function readSources(root = ROOT) {
  const files = {};
  for (const [dir, extension] of SOURCES) {
    const walk = (at) => {
      for (const entry of fs.readdirSync(path.join(root, at), {
        withFileTypes: true,
      })) {
        const rel = path.posix.join(at, entry.name);
        if (entry.isDirectory()) walk(rel);
        else if (entry.name.endsWith(extension))
          files[rel] = fs.readFileSync(path.join(root, rel), "utf8");
      }
    };
    walk(dir);
  }
  return files;
}

function main() {
  const data = JSON.parse(
    fs.readFileSync(path.join(ROOT, "scripts/native-ink.json"), "utf8"),
  );
  const result = evaluate(readSources(), data.allow);
  if (process.argv.includes("--json")) {
    console.log(JSON.stringify(result, null, 2));
    return;
  }
  if (result.failures.length) {
    console.error(
      `Native ink: ${result.failures.length} failure${result.failures.length === 1 ? "" : "s"}:`,
    );
    for (const failure of result.failures) console.error(`  ${failure}`);
    process.exitCode = 1;
    return;
  }
  console.log(
    `Native ink: SwiftUI and Compose draw text and glyphs in KozmosInk, foreground/0; ${result.allowed} use${result.allowed === 1 ? "" : "s"} of foreground/100, foreground/0 or Material's onSurface allowed by scripts/native-ink.json, each with why.`,
  );
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href)
  main();
