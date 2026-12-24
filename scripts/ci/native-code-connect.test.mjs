import { test } from "node:test";
import assert from "node:assert/strict";
import {
  kotlinDeclarations,
  nativeCodeConnectProblems,
  swiftDeclarations,
  swiftIconNames,
} from "../lib/native-code-connect.mjs";

const composeDoc = (component, imports) => ({
  figmaNode: "https://figma.com/design/x?node-id=1-1",
  component,
  templateData: { imports },
});

test("Kotlin declarations: top-level functions, classes, objects and values, by package", () => {
  const text = `package com.kozmos.components.icon

@Composable
fun KozmosIcon(name: String) {}
internal data class IconSpec(val name: String)
object KozmosIcons
private const val Size = 24
fun Modifier.kozmosIconSize(): Modifier = this
`;
  assert.deepEqual(kotlinDeclarations(text).sort(), [
    "com.kozmos.components.icon.IconSpec",
    "com.kozmos.components.icon.KozmosIcon",
    "com.kozmos.components.icon.KozmosIcons",
    "com.kozmos.components.icon.Size",
    "com.kozmos.components.icon.kozmosIconSize",
  ]);
});

test("Compose: an import of a declared Kozmos name passes, and androidx imports are not Kozmos's to check", () => {
  const declared = new Set(["com.kozmos.components.icon.KozmosIcon"]);
  const docs = [
    composeDoc("KozmosIcon", ["import com.kozmos.components.icon.KozmosIcon"]),
    composeDoc("Spacer", ["import androidx.compose.foundation.layout.Spacer"]),
    composeDoc("Icon", []),
  ];
  assert.deepEqual(nativeCodeConnectProblems("android", docs, declared), []);
});

test("Compose: a comment-only body's fallback import of the function's own name fails (17 Nov 2026)", () => {
  const declared = new Set([
    "com.kozmos.components.feedbackcard.KozmosFeedbackCard",
  ]);
  const doc = composeDoc("ComponentExample", [
    "import com.kozmos.components.feedbackcard.ComponentExample",
  ]);
  const problems = nativeCodeConnectProblems("android", [doc], declared);
  assert.equal(problems.length, 1);
  assert.match(
    problems[0].message,
    /com\.kozmos\.components\.feedbackcard\.ComponentExample, which nothing declares/,
  );
});

test("Compose: an icon-only control with no contentDescription fails, one with it passes (review round 2 of decision 261)", () => {
  const declared = new Set();
  const snippet = (component, call) => ({
    ...composeDoc(component, []),
    template: `const figma = require('figma')\nexport default figma.kotlin\`${call}\``,
  });
  const docs = [
    snippet(
      "KozmosFloatingActionButton",
      "KozmosFloatingActionButton(onClick = {})",
    ),
    snippet(
      "KozmosIconButton",
      "KozmosIconButton(icon = Icons.Outlined.Info, onClick = { open() })",
    ),
    snippet(
      "KozmosFloatingActionButton",
      'KozmosFloatingActionButton(onClick = {}, contentDescription = "Add place")',
    ),
    snippet(
      "KozmosPageHeader",
      'KozmosPageHeader(title = "Gates", action = { KozmosIconButton(icon = Icons.Outlined.Info, onClick = {}, contentDescription = "About") })',
    ),
  ];
  const problems = nativeCodeConnectProblems("android", docs, declared);
  assert.deepEqual(
    problems.map(({ doc, message }) => [doc.component, message]),
    [
      [
        "KozmosFloatingActionButton",
        'KozmosFloatingActionButton has no contentDescription, so TalkBack reads it only as "Button"',
      ],
      [
        "KozmosIconButton",
        'KozmosIconButton has no contentDescription, so TalkBack reads it only as "Button"',
      ],
    ],
  );
});

test("Swift declarations: types and functions by name, with modifiers and attributes", () => {
  const text = `public struct KozmosDialog<Content: View>: View {}
@MainActor public final class KozmosToaster {}
enum KozmosTone { case info }
public func kozmosToast(_ title: String) {}
`;
  assert.deepEqual(swiftDeclarations(text).sort(), [
    "KozmosDialog",
    "KozmosToaster",
    "KozmosTone",
    "kozmosToast",
  ]);
});

test("SwiftUI: a generic component is checked by its name, and an undeclared one fails", () => {
  const declared = new Set(["KozmosDialog", "KozmosIcon"]);
  const docs = [
    { figmaNode: "n?node-id=1-1", component: "KozmosDialog<EmptyView>" },
    { figmaNode: "n?node-id=1-2", component: "KozmosIcon" },
    { figmaNode: "n?node-id=1-3", component: "KozmosIconMissing" },
  ];
  const problems = nativeCodeConnectProblems("ios", docs, declared);
  assert.deepEqual(
    problems.map((p) => p.doc.component),
    ["KozmosIconMissing"],
  );
});

test("SwiftUI: a name KozmosIcon does not draw fails, and so does one of Kozmos's where an SF Symbol belongs", () => {
  const icons = swiftIconNames(`enum KozmosPointrIconPaths {
    static func data(_ name: String) -> [String]? {
        switch name {
        case "info-circle": return ["M1 1"]
        default: return nil
    static func symbol(_ name: String) -> Solid? {
        switch name {
        case "walking": return (1, 1, 1, ["M1 1"])
        default: return nil
    static func wayfinding(_ name: String) -> String? {
        switch name {
        case "elevator-up": return "lift-up"
        default: return nil
    static func part(_ component: String) -> [String]? {
        switch component {
        case "Copy01": return ["M1 1"]
        default: return nil
enum KozmosIconAliases {
    static func resolve(_ name: String) -> String {
        switch name {
        case "information": return "info-circle"
        default: return name
`);
  assert.deepEqual([...icons].sort(), [
    "elevator-up",
    "info-circle",
    "information",
    "walking",
  ]);
  const doc = (code) => ({
    figmaNode: "n?node-id=1-1",
    component: "KozmosIconButton",
    template: code,
  });
  const problems = nativeCodeConnectProblems(
    "ios",
    [
      doc('KozmosIconButton(iconName: "info-circle") {}'),
      doc('KozmosIconButton(iconName: "info.circle") {}'),
      doc('KozmosIcon("information", size: .lg)'),
      doc('KozmosIconButton(iconName: "info-circel") {}'),
      doc('KozmosIcon("Copy01", size: .lg)'),
      doc('KozmosIcon.image("nothing")'),
      doc('Image(systemName: "info-circle")'),
      doc('KozmosMetaItem(systemImage: "info-circle")'),
    ],
    new Set(["KozmosIconButton"]),
    icons,
  );
  assert.deepEqual(
    problems.map((p) => [p.doc.template, p.message.split(",")[0]]),
    [
      [
        'KozmosIconButton(iconName: "info-circel") {}',
        '"info-circel" is no Kozmos icon\'s name',
      ],
      ['KozmosIcon("Copy01", size: .lg)', '"Copy01" is no Kozmos icon\'s name'],
      ['KozmosIcon.image("nothing")', '"nothing" is no Kozmos icon\'s name'],
      [
        'Image(systemName: "info-circle")',
        'systemName: "info-circle" is a Kozmos icon name',
      ],
      [
        'KozmosMetaItem(systemImage: "info-circle")',
        'systemImage: "info-circle" is a Kozmos icon name',
      ],
    ],
  );
});
