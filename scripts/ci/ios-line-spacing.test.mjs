// Controls for scripts/check-ios-line-spacing.mjs: each way a part can set a
// text off KozmosTextStep's steps, beside the forms the check accepts.
import assert from "node:assert/strict";
import test from "node:test";
import {
  lineSpacingCalls,
  ownText,
  refusal,
  steps,
} from "../check-ios-line-spacing.mjs";

const lines = (source, exceptions) =>
  ownText(source, exceptions).found.map((entry) => entry.text);

test("it reads every .lineSpacing argument, and none in a comment or string", () => {
  const source = `
    Text(a).lineSpacing(KozmosTypography.footnoteOn16ptLineSpacing)
    // Text(b).lineSpacing(-9)
    let s = ".lineSpacing(-9)"
    Text(c)
        .lineSpacing(max(0, 14 - font.lineHeight))
  `;
  assert.deepEqual(
    lineSpacingCalls(source).map((call) => call.argument),
    [
      "KozmosTypography.footnoteOn16ptLineSpacing",
      "max(0, 14 - font.lineHeight)",
    ],
  );
});

test("a negative line spacing is refused, and so is one worked out in a part", () => {
  assert.match(refusal("-2"), /negative line spacing/);
  assert.match(refusal("- 0.5"), /negative line spacing/);
  assert.match(refusal("16 - font.lineHeight"), /from its step/);
  assert.match(refusal("KozmosTypography.caption2On14ptLineSpacing"), /step/);
  assert.equal(refusal("0"), null);
  assert.equal(refusal("4"), null);
});

test("a text style, a size and a font by name are refused in a part", () => {
  for (const line of [
    "Text(a).font(.subheadline)",
    "Text(a).font(.caption.weight(.semibold))",
    "Text(a).font(KozmosTypography.subheadline)",
    "Text(a).font(KozmosTypography.title3.weight(.semibold))",
    "Text(a).font(KozmosTypography.font(.callout).weight(.bold))",
    "Text(a).font(KozmosTypography.mono(.body))",
    "Text(a).font(.system(size: 15, weight: .semibold))",
    "Text(a).font(.system(.body, design: .monospaced))",
    'Text(a).font(.custom("Inter", size: 14))',
    "let f = Font.system(size: 12)",
    "field.font = .systemFont(ofSize: 14)",
    "field.font = UIFont.monospacedDigitSystemFont(ofSize: 14, weight: .medium)",
    "field.font = .preferredFont(forTextStyle: .subheadline)",
  ])
    assert.equal(lines(line).length, 1, line);
});

test("a step is fine, in SwiftUI, joined with + and in a UIKit field", () => {
  for (const line of [
    "Text(a).kozmosFont(.small, weight: .medium)",
    "Text(a).font(KozmosTextStep.credit.font(weight: .medium, at: size))",
    "Text(a).font(font)",
    "field.font = .systemFont(ofSize: KozmosTextStep.small.size(at: size))",
    "UIFont.systemFont(ofSize: digitStep.size(at: size))",
    "KozmosPartMark(name, size: 16, growsWith: .subheadline)",
    "// Text(a).font(.subheadline)",
  ])
    assert.deepEqual(lines(line), [], line);
});

test("an exception covers its own code only, as often as it says", () => {
  const symbol = {
    code: ".font(.system(size: 16))",
    times: 1,
  };
  const source = `
    Image(systemName: a).font(.system(size: 16))
    Text(b).font(.system(size: 12))
  `;
  assert.deepEqual(lines(source, [symbol]), [
    "Text(b).font(.system(size: 12))",
  ]);
  assert.deepEqual(ownText(source, [symbol]).unused, []);
  assert.deepEqual(ownText("Text(b)", [symbol]).unused, [
    { ...symbol, found: 0 },
  ]);
  assert.equal(
    ownText(`${source}${source}`, [symbol]).unused[0].found,
    2,
    "a second one is a text's",
  );
});

test("the steps declared, and those the tests draw", () => {
  assert.deepEqual(
    steps(`
      static let tiny = KozmosTextStep("tiny", 11, 14, .caption2)
      // static let old = KozmosTextStep("old", 9, 9, .body)
      static let pill = KozmosTextStep("pill", 12, 15, .caption)
      static let all: [KozmosTextStep] = [
        .tiny,
      ]
    `),
    { declared: ["tiny", "pill"], listed: ["tiny"] },
  );
});
