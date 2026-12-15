import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import test from "node:test";
import { fileURLToPath } from "node:url";
import { check, LISTED, scan } from "../check-ios-button-styles.mjs";

const how = (source) =>
  scan(source, "X.swift").map((b) =>
    b.by === undefined || typeof b.by === "number" ? b.how : `${b.how}:${b.by}`,
  );

test("a Button with no style is found, in each way one is written", () => {
  assert.deepEqual(
    how(
      `struct A: View { var body: some View { Button(action: {}) { Text("a") } } }`,
    ),
    ["none"],
  );
  assert.deepEqual(
    how(
      `struct A: View { var body: some View { Button { go() } label: { Text("a") }.padding() } }`,
    ),
    ["none"],
  );
  assert.deepEqual(
    how(
      `struct A: View { var body: some View { Button("a") { go() }.disabled(true) } }`,
    ),
    ["none"],
  );
  assert.deepEqual(
    how(`struct A: View { var body: some View { Button("a", action: go) } }`),
    ["none"],
  );
});

test("a style in the button's own chain is found, past closures, calls and #if lines", () => {
  assert.deepEqual(
    how(
      `Button { go() } label: { Text("a") }\n  .padding(4)\n  .buttonStyle(.plain)`,
    ),
    ["own"],
  );
  assert.deepEqual(
    how(`Button(action: go) { Image(systemName: "x") }
      #if os(iOS)
      .hoverEffect(.lift)
      #endif
      .accessibilityLabel(Text("Close"))
      .kozmosBorderlessButtonStyle()`),
    ["own"],
  );
  assert.deepEqual(
    how(
      `Button(action: go) { label }.kozmosFillButtonStyle(fill, hoverShape: Circle())`,
    ),
    ["own"],
  );
  assert.deepEqual(
    how(
      `Button(action: go) { label }.modifier(KozmosMapControlButtonStyle(filled: true))`,
    ),
    ["own"],
  );
  // A modifier that sets no style is not one.
  assert.deepEqual(
    how(`Button(action: go) { label }.modifier(KozmosResetFocus())`),
    ["none"],
  );
});

test("a style SwiftUI draws as AppKit's on a Mac is a problem", () => {
  for (const style of [
    ".automatic",
    ".bordered",
    ".borderedProminent",
    ".borderless",
    "DefaultButtonStyle()",
    "BorderlessButtonStyle()",
  ]) {
    assert.deepEqual(
      how(`Button("a") { go() }.buttonStyle(${style})`),
      ["bezel"],
      style,
    );
  }
  assert.deepEqual(how(`Button("a") { go() }.buttonStyle(.plain)`), ["own"]);
  assert.deepEqual(
    how(`Button("a") { go() }.buttonStyle(PlainButtonStyle())`),
    ["own"],
  );
});

test("a style set on a view round the button reaches it", () => {
  assert.deepEqual(
    how(`HStack {
      Button("a") { go() }
      ForEach(items) { item in Button(item.name) { pick(item) } }
    }
    .buttonStyle(.plain)`),
    ["container", "container"],
  );
  // Not a sibling's style, nor one set on a view inside the button.
  assert.deepEqual(
    how(`VStack { Button("a") { go() }; Text("b").buttonStyle(.plain) }`),
    ["none"],
  );
  assert.deepEqual(
    how(`Button { go() } label: { Text("a").buttonStyle(.plain) }`),
    ["none"],
  );
});

test("an item of a system menu, dialog or alert, or one that is only read, is the system's", () => {
  assert.deepEqual(how(`Menu { Button("a") { go() } } label: { Text("m") }`), [
    "system:Menu",
  ]);
  assert.deepEqual(
    how(`Menu("m") { ForEach(items) { i in Button(i) { go() } } }`),
    ["system:Menu"],
  );
  assert.deepEqual(how(`Text("a").contextMenu { Button("b") { go() } }`), [
    "system:contextMenu",
  ]);
  assert.deepEqual(
    how(`content.alert("t", isPresented: $shown) { Button("OK") { } }`),
    ["system:alert"],
  );
  assert.deepEqual(
    how(`content.accessibilityActions { Button("Open", action: open) }`),
    ["system:accessibilityActions"],
  );
  assert.deepEqual(
    how(
      `content.accessibilityRepresentation { Button(action: close) { Image(systemName: "xmark") } }`,
    ),
    ["system:accessibilityRepresentation"],
  );
});

test("comments, strings, other names and other members are not buttons", () => {
  assert.deepEqual(
    how(`// Button(action: go)\n/* Button { } */ let s = "Button(x)"`),
    [],
  );
  assert.deepEqual(
    how(
      `KozmosButton("a") { go() }; KozmosIconButton(iconName: "x") { }; ToggleButton(x)`,
    ),
    [],
  );
  assert.deepEqual(how(`view.Button(x); MyButton(y)`), []);
  // Named through its module, it is still SwiftUI's.
  assert.deepEqual(how(`let b = SwiftUI.Button(action: go) { label }`), [
    "none",
  ]);
});

test("the repository's own buttons all have a style of Kozmos's choosing", () => {
  const root = path.resolve(
    path.dirname(fileURLToPath(import.meta.url)),
    "../..",
  );
  const { problems } = check(root);
  assert.deepEqual(problems, []);
});

test("an unstyled button, and a listed one that is gone, are problems; a Code Connect file is not read", () => {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), "kozmos-buttons-"));
  const dir = path.join(root, "packages/ios/Sources/Components/Toast");
  fs.mkdirSync(dir, { recursive: true });
  fs.writeFileSync(
    path.join(dir, "Toast.swift"),
    `struct KozmosToast: View { var body: some View { Button("Undo") { undo() } } }`,
  );
  fs.writeFileSync(
    path.join(dir, "Toast.figma.swift"),
    `struct Example: View { var body: some View { Button("Cancel") {} } }`,
  );
  const { problems } = check(root);
  assert.ok(
    problems.some(
      (p) =>
        p.startsWith("Components/Toast/Toast.swift:KozmosToast (line 1)") &&
        p.includes("no style"),
    ),
  );
  assert.ok(!problems.some((p) => p.includes("figma")));
  for (const key of Object.keys(LISTED))
    assert.ok(
      problems.some(
        (p) => p.startsWith(key) && p.includes("take it off the list"),
      ),
      key,
    );
});
