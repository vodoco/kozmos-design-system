// The readers skip tests, stories, docs snippets and Code Connect files by
// their path inside the repository, never by where the repository sits: CI
// runs in a container whose workspace is /__w/kozmos-design-system/…, and a
// skip rule matching "/__" anywhere in the absolute path skipped every file,
// so every platform read 0 events (#582's first CI run).
import assert from "node:assert/strict";
import {
  mkdirSync,
  mkdtempSync,
  rmSync,
  symlinkSync,
  writeFileSync,
} from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { after, test } from "node:test";
import { fileURLToPath } from "node:url";
import { readCompose, readReact, readSwiftUI } from "./read-events.mjs";

const repo = fileURLToPath(new URL("../../", import.meta.url));
const sandbox = mkdtempSync(join(tmpdir(), "kozmos-analytics-"));
after(() => rmSync(sandbox, { recursive: true, force: true }));

/** The repository, linked in under a CI-like workspace path. */
function underWorkspace() {
  const workspace = join(sandbox, "__w", "kozmos-design-system");
  mkdirSync(workspace, { recursive: true });
  const root = join(workspace, "kozmos-design-system");
  symlinkSync(repo, root, "dir");
  return root;
}

test("a repository under /__w/ reads the same events as here", () => {
  const ci = underWorkspace();
  for (const [label, read] of [
    ["React", readReact],
    ["SwiftUI", readSwiftUI],
    ["Compose", readCompose],
  ]) {
    const here = [...read(repo).keys()].sort();
    const there = [...read(ci).keys()].sort();
    assert.ok(here.length >= 10, `${label} reads ${here.length} events here`);
    assert.deepEqual(there, here, `${label} under /__w/`);
  }
});

test("tests, stories, snippets and Code Connect files are still skipped", () => {
  const files = [
    ...readReact(repo).values(),
    ...readSwiftUI(repo).values(),
    ...readCompose(repo).values(),
  ].flatMap((entry) => [...entry.files]);
  assert.ok(files.length > 0);
  for (const file of files)
    assert.doesNotMatch(
      file,
      /\.(test|spec|stories|figma)\.|(^|\/)(test|Tests|__tests__|DocSnippets|docsnippets)\//,
      file,
    );
});

test("a name a condition chooses is read, each one it can be", () => {
  const root = join(sandbox, "conditional");
  const parts = join(root, "packages/react/src/components");
  mkdirSync(parts, { recursive: true });
  writeFileSync(
    join(parts, "Panel.tsx"),
    `
    trackEvent("Panel", open ? "panel_opened" : "panel_closed");
    trackEvent(
      "Tray",
      // Which way it went.
      way === "slid_away" ? "tray_hidden" : "tray_shown",
      { reason: "not_a_name" },
    );
    trackEvent("Plain", "plain_pressed", { value: pick("not_one_either") });
  `,
  );
  const read = readReact(root);
  assert.deepEqual([...read.keys()].sort(), [
    "panel_closed",
    "panel_opened",
    "plain_pressed",
    "tray_hidden",
    "tray_shown",
  ]);
  assert.deepEqual([...read.get("tray_hidden").components], ["Tray"]);
  // The two parts whose events no reader saw until 2026-12-31.
  const sent = readReact(repo);
  for (const [name, component] of [
    ["dialog_opened", "Dialog"],
    ["dialog_closed", "Dialog"],
    ["drawer_opened", "Drawer"],
    ["drawer_closed", "Drawer"],
  ])
    assert.deepEqual(
      [...(sent.get(name)?.components ?? [])],
      [component],
      name,
    );
});

test("a part's name is read from the event's own call, not from one beside it", () => {
  const root = join(sandbox, "calls");
  const source = join(root, "packages/android/src/main/java");
  mkdirSync(source, { recursive: true });
  writeFileSync(
    join(source, "Split.kt"),
    `trackEvent(KozmosAnalyticsEvent(component = "Menu", eventName = "menu_item_selected"))
trackEvent(KozmosAnalyticsEvent(eventName = "split_item_clicked", properties = mapOf("label" to told(entry)), component = "SplitButton"))`,
  );
  const events = readCompose(root);
  assert.deepEqual(
    [...events].map(([name, { components }]) => [name, [...components]]),
    [
      ["menu_item_selected", ["Menu"]],
      ["split_item_clicked", ["SplitButton"]],
    ],
  );
});
