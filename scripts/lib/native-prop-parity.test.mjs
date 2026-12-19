/**
 * Controls for the native signature reader (scripts/lib/native-prop-parity.mjs)
 * and the prop-parity check's verdicts (scripts/check-native-prop-parity.mjs).
 *
 * The raw sweep N3 ran on 19 Dec read SwiftUI with one regex, and reported
 * every one of AdaptiveMapShell's 34 props as missing on SwiftUI: its init is
 * generic, and the regex stopped at the first `>`. These tests hold the
 * signatures that break a regex: generics, attributes, defaults holding
 * brackets, commas and strings, several inits, nested types, and comments.
 */
import assert from "node:assert/strict";
import { test } from "node:test";
import {
  closingBracket,
  kotlinFunctions,
  maskSource,
  splitParameters,
  swiftIndex,
  swiftParameter,
  swiftSignatures,
} from "./native-prop-parity.mjs";
import {
  evaluate,
  readRegister,
  tableCells,
  webOnlyReason,
} from "../check-native-prop-parity.mjs";

const keys = (init) => init.parameters.map((p) => p.key);

test("a generic SwiftUI init, its parameters over several lines", () => {
  const source = `
public struct KozmosShell<Map: View, Panel: View>: View {
    public init<PanelHeader: View, Status: View>(
        mapLabel: String = "Map",
        panelDetents: [KozmosDetent] = [.peek, .full],
        @ViewBuilder map: () -> Map,
        @ViewBuilder panel: () -> Panel,
        @ViewBuilder panelHeader: () -> PanelHeader = { EmptyView() }
    ) where Status == EmptyView {
    }
}`;
  const shell = swiftSignatures(source, "KozmosShell");
  assert.equal(shell.declared, true);
  assert.deepEqual(keys(shell.inits[0]), [
    "mapLabel",
    "panelDetents",
    "map",
    "panel",
    "panelHeader",
  ]);
});

test("a label that differs from the name, `_`, attributes and an escaping closure", () => {
  assert.deepEqual(swiftParameter("_ value: Binding<Double>"), {
    label: "_",
    name: "value",
    key: "value",
    type: "Binding<Double>",
    default: null,
  });
  assert.equal(swiftParameter("for item: KozmosItem").key, "for");
  assert.equal(
    swiftParameter("onDone: @escaping (String, Int) -> Void = { _, _ in }")
      .type,
    "@escaping (String, Int) -> Void",
  );
  assert.equal(
    swiftParameter("@ViewBuilder content: () -> Content").key,
    "content",
  );
});

test("defaults holding commas, brackets, generics and strings stay one parameter", () => {
  const source = `
public struct KozmosPicker: View {
    public init(
        title: String = "a, b (c)",
        range: ClosedRange<Double> = 0...1,
        options: [String: [Int]] = ["x": [1, 2]],
        format: (Double) -> String = { String(format: "%.1f, %d", $0, 2) },
        size: CGSize = CGSize(width: 1, height: 2)
    ) {}
}`;
  assert.deepEqual(keys(swiftSignatures(source, "KozmosPicker").inits[0]), [
    "title",
    "range",
    "options",
    "format",
    "size",
  ]);
});

test("an interpolated string's own quotes do not end it", () => {
  const source = `
public struct KozmosBadge: View {
    let words = "\\(count > 1 ? "many )" : "one (")) left"
    public init(count: Int, label: String = "\\("x")") {}
}`;
  assert.deepEqual(keys(swiftSignatures(source, "KozmosBadge").inits[0]), [
    "count",
    "label",
  ]);
});

test("several inits, an extension's init and a public modifier are the part's", () => {
  const source = `
public struct KozmosHeader<Addon: View>: View {
    public init(title: String) where Addon == EmptyView {}
    public init(title: String, subtitle: String?, @ViewBuilder addon: () -> Addon) {}
    public func titleAddon<V: View>(@ViewBuilder _ content: () -> V) -> Self { self }
}
extension KozmosHeader where Addon == EmptyView {
    public init(eyebrow: String) {}
}`;
  const header = swiftSignatures(source, "KozmosHeader");
  assert.deepEqual(header.inits.map(keys), [
    ["title"],
    ["title", "subtitle", "addon"],
    ["eyebrow"],
  ]);
  assert.deepEqual(
    header.methods.map((m) => m.name),
    ["titleAddon"],
  );
});

// Found by the classification of 19 Dec: KozmosDescriptionListItem's and
// KozmosSelect's inits sit in a `public extension`, which makes its members
// public without the word, and the reader saw none of them.
test("a public extension's members are public without the word; an internal type is no part", () => {
  const source = `
public struct KozmosItem<Value: View>: View {}
public extension KozmosItem where Value == Text {
    init(label: String, value: String) { self.init(label: label) }
    @available(iOS 17, *) init(words: String) {}
    func tinted(_ on: Bool) -> Self { self }
    private init(hidden: Int) {}
    static func make() -> Self { fatalError() }
}
extension KozmosItem {
    init(internalOnly: Int) {}
}
struct KozmosInternalRow: View {
    public init(depth: Int) {}
}`;
  const index = swiftIndex(source);
  assert.deepEqual(index.get("KozmosItem").inits.map(keys), [
    ["label", "value"],
    ["words"],
  ]);
  assert.deepEqual(
    index.get("KozmosItem").methods.map((m) => m.name),
    ["tinted"],
  );
  assert.equal(index.get("KozmosInternalRow").declared, false);
});

test("a nested type's init is not its parent's, and a comment's is nobody's", () => {
  const source = `
public struct KozmosAlert: View {
    public struct Item {
        public init(text: String) {}
    }
    // public init(commented: Bool) {}
    /* public init(block: Bool) { /* nested */ } */
    public init(variant: KozmosAlertVariant = .default) {}
}`;
  const index = swiftIndex(source);
  assert.deepEqual(index.get("KozmosAlert").inits.map(keys), [["variant"]]);
  assert.deepEqual(index.get("Item").inits.map(keys), [["text"]]);
});

test("environment reads: a part's own, a nested helper's for it, a file helper's for any part", () => {
  const source = `
public struct KozmosGroup: View {
    @Environment(\\.isEnabled) private var isEnabled
    private struct Row: View { @Environment(\\.colorScheme) var scheme }
}
public struct KozmosGroupItem: View {
    @Environment(\\.layoutDirection) var direction
}
private struct Helper: View {
    @Environment(\\.dynamicTypeSize) var size
}`;
  const index = swiftIndex(source);
  assert.deepEqual(
    [...index.get("KozmosGroup").environment],
    ["isEnabled", "colorScheme"],
  );
  assert.deepEqual(
    [...index.get("KozmosGroupItem").environment],
    ["layoutDirection"],
  );
  assert.deepEqual([...index.helpers], ["dynamicTypeSize"]);
});

test("Compose: overloads, a receiver, generics, annotations and lambdas with defaults", () => {
  const source = `
@Composable
fun <T> KozmosSelect(
    value: T?,
    onValueChange: (T) -> Unit,
    @StringRes labelRes: Int = 0,
    @FloatRange(from = 0.0, to = 1.0) alpha: Float = 1f,
    trigger: @Composable (expanded: Boolean, onClick: () -> Unit) -> Unit = { _, _ -> },
    items: List<Pair<String, T>> = emptyList(),
    vararg extra: String
) {}

@Composable
fun RowScope.KozmosSelect(value: String, enabled: Boolean = true) {}

@Composable
private fun KozmosSelect(hidden: Int) {}

internal fun KozmosSelect(alsoHidden: Int) {}
`;
  const overloads = kotlinFunctions(source, "KozmosSelect");
  assert.deepEqual(
    overloads.map((f) => [f.receiver, f.parameters.map((p) => p.key)]),
    [
      [
        null,
        [
          "value",
          "onValueChange",
          "labelRes",
          "alpha",
          "trigger",
          "items",
          "extra",
        ],
      ],
      ["RowScope", ["value", "enabled"]],
    ],
  );
});

test("Compose: a template's own quotes and a character literal do not end a string", () => {
  const source = `
fun KozmosCount(
    label: String = "\${if (n > 1) "many)" else "one("}",
    quote: Char = '"',
    paren: Char = ')',
    count: Int = 0
) {}`;
  assert.deepEqual(
    kotlinFunctions(source, "KozmosCount")[0].parameters.map((p) => p.key),
    ["label", "quote", "paren", "count"],
  );
});

test("masking keeps every offset, and brackets close where they should", () => {
  const source = 'f("a(b", /* ) */ c)';
  const masked = maskSource(source, "swift");
  assert.equal(masked.length, source.length);
  assert.equal(closingBracket(masked, 1), source.length - 1);
  assert.deepEqual(
    splitParameters("a: Int, b: (Int, Int) -> Void, c: [K: V]"),
    ["a: Int", "b: (Int, Int) -> Void", "c: [K: V]"],
  );
});

// ---- the check's verdicts ----------------------------------------------------

const REGISTER = `
| GAP     | Feature | Part and problem | Repository reconciliation |
| ------- | ------- | ---------------- | ------------------------- |
| GAP-500 | x       | y                | Open (19 Dec): recorded    |
| GAP-501 | x       | a \\| b          | Fixed, unreleased: built   |

- **Decisions 80–82 (owner):**
  - **81, something (1 Oct):** ruled.
Decision 88 rules it, and decisions 250 to 252 and 255 too.
`;

function surfaces() {
  const react = new Map([
    [
      "Field",
      {
        props: new Map(
          ["disabled", "value", "step", "label", "min"].map((p) => [
            p,
            { origin: "kozmos" },
          ]),
        ),
        webOnly: new Map([["className", "css"]]),
      },
    ],
  ]);
  const native = (keys, environment = []) => ({
    declared: true,
    keys: new Map(keys.map(([k, type]) => [k, { at: "F.swift:1", type }])),
    files: new Set(["F.swift"]),
    environment: new Set(environment),
    code: ["KozmosFieldFrame(label: label)"],
  });
  return {
    react,
    natives: {
      ios: new Map([
        [
          "KozmosField",
          native(
            [
              ["text", "Binding<String>"],
              ["label", "String?"],
              ["range", "ClosedRange<Double>"],
            ],
            ["isEnabled"],
          ),
        ],
      ]),
      android: new Map([
        [
          "KozmosField",
          native([
            ["value", "String"],
            ["enabled", "Boolean"],
            ["label", "String?"],
          ]),
        ],
      ]),
    },
  };
}

const run = (entries) =>
  evaluate({
    ...surfaces(),
    data: { entries },
    register: readRegister(REGISTER),
  });

const FULL = [
  {
    part: "*",
    prop: "disabled",
    platform: "ios",
    kind: "idiom",
    environment: "isEnabled",
    why: "w",
  },
  {
    part: "Field",
    prop: "disabled",
    platform: "android",
    kind: "idiom",
    alias: "enabled",
    why: "w",
  },
  {
    part: "Field",
    prop: "value",
    platform: "ios",
    kind: "idiom",
    binding: "text",
    why: "w",
  },
  {
    part: "Field",
    prop: "step",
    platform: ["ios", "android"],
    kind: "gap",
    row: "GAP-500",
    why: "w",
  },
  {
    part: "Field",
    prop: "min",
    platform: "ios",
    kind: "idiom",
    alias: "range",
    why: "w",
  },
  {
    part: "Field",
    prop: "min",
    platform: "android",
    kind: "decided",
    decision: 251,
    why: "w",
  },
];

test("every difference recorded, every mechanism found: no failures", () => {
  const result = run(FULL);
  assert.deepEqual(result.failures, []);
  assert.equal(result.covered.length, 7);
});

test("an entry may say what is uncertain about it, and a misspelt field fails", () => {
  const noted = FULL.map((e, i) =>
    i === 0 ? { ...e, uncertain: "maybe web-only" } : e,
  );
  assert.deepEqual(run(noted).failures, []);
  const misspelt = FULL.map((e, i) =>
    i === 0 ? { ...e, confirm: "maybe web-only" } : e,
  );
  assert.match(run(misspelt).failures.join("\n"), /`confirm` is not a field/);
});

test("(a) a missing prop with no entry fails, naming part, prop, platform and fix", () => {
  const { failures } = run(FULL.filter((e) => e.prop !== "step"));
  assert.equal(failures.length, 2);
  assert.match(
    failures[0],
    /^Field\.step on SwiftUI: React's Field takes `step` and KozmosField does not\. Fix: /,
  );
});

test("(b) an entry for a prop the native now takes, or React no longer has, is stale", () => {
  const { failures } = run([
    ...FULL,
    {
      part: "Field",
      prop: "label",
      platform: "ios",
      kind: "gap",
      row: "GAP-500",
      why: "w",
    },
    {
      part: "Field",
      prop: "gone",
      platform: "ios",
      kind: "gap",
      row: "GAP-500",
      why: "w",
    },
  ]);
  assert.equal(failures.length, 2);
  assert.match(
    failures[0],
    /Field\.label on SwiftUI: stale entry: KozmosField takes `label` now/,
  );
  assert.match(
    failures[1],
    /Field\.gone on SwiftUI: stale entry: React's Field no longer takes `gone`/,
  );
});

test("(c) an idiom whose mechanism is not in the source fails", () => {
  const { failures } = run(
    FULL.map((e) =>
      e.prop === "value"
        ? { ...e, binding: "label" }
        : e.prop === "min" && e.platform === "ios"
          ? { ...e, alias: "bounds" }
          : e,
    ),
  );
  assert.equal(failures.length, 2);
  assert.match(
    failures[0],
    /Field\.value on SwiftUI: recorded as an idiom, but `label` is `String\?`, not a Binding/,
  );
  assert.match(
    failures[1],
    /Field\.min on SwiftUI: recorded as an idiom, but its signature has no `bounds`/,
  );
});

test('(c) a "*" idiom covers only the parts whose source has its mechanism', () => {
  const result = evaluate({
    ...surfaces(),
    natives: {
      ...surfaces().natives,
      ios: new Map([
        [
          "KozmosField",
          {
            ...surfaces().natives.ios.get("KozmosField"),
            environment: new Set(),
          },
        ],
      ]),
    },
    data: { entries: FULL },
    register: readRegister(REGISTER),
  });
  assert.equal(result.failures.length, 2);
  assert.match(
    result.failures[0],
    /Field\.disabled on SwiftUI: .*the "\*" idiom entry does not cover it: its source reads no `@Environment\(\\\.isEnabled\)`/,
  );
  assert.match(result.failures[1], /\*\.disabled on SwiftUI: stale entry/);
});

test("(d) a cited row or decision the register lacks, or a gap whose row is closed, fails", () => {
  const { failures } = run(
    FULL.map((e) =>
      e.prop === "step"
        ? { ...e, platform: "ios" }
        : e.decision
          ? { ...e, decision: 253 }
          : e,
    ).concat([
      {
        part: "Field",
        prop: "step",
        platform: "android",
        kind: "gap",
        row: "GAP-501",
        why: "w",
      },
      {
        part: "Field",
        prop: "label",
        platform: "android",
        kind: "decided",
        row: "GAP-999",
        why: "w",
      },
    ]),
  );
  assert.ok(
    failures.some((f) =>
      /Field\.step on Compose: is recorded as a gap in GAP-501, whose row is no longer open/.test(
        f,
      ),
    ),
  );
  assert.ok(
    failures.some((f) =>
      /Field\.min on Compose: cites decision 253, which .* does not record/.test(
        f,
      ),
    ),
  );
  assert.ok(
    failures.some((f) =>
      /Field\.label on Compose: cites GAP-999, which .* has no row/.test(f),
    ),
  );
});

test("the register's rows, statuses and decisions are read as written", () => {
  const register = readRegister(REGISTER);
  assert.equal(register.rows.get("GAP-500").status, "Open (19 Dec): recorded");
  assert.equal(register.rows.get("GAP-501").status, "Fixed, unreleased: built");
  assert.deepEqual(
    [...register.decisions].sort((a, b) => a - b),
    [80, 81, 82, 88, 250, 251, 252, 255],
  );
  assert.deepEqual(tableCells("| a | b \\| c | d |"), ["a", "b \\| c", "d"]);
});

test("an uncontrolled twin is left out only beside its controlled prop", () => {
  assert.match(
    webOnlyReason("defaultOpen", new Set(["open"])),
    /uncontrolled twin of `open`/,
  );
  assert.equal(webOnlyReason("defaultSystemTheme", new Set(["theme"])), null);
  assert.match(webOnlyReason("aria-label", new Set()), /ARIA attribute/);
  assert.equal(webOnlyReason("headingLevel", new Set()), null);
});

test("a `Part.prop` web-only name leaves out that part's prop alone", () => {
  assert.match(
    webOnlyReason("placeholder", new Set(), "DatePicker"),
    /date field/,
  );
  assert.equal(webOnlyReason("placeholder", new Set(), "Input"), null);
  assert.equal(webOnlyReason("placeholder", new Set()), null);
});
