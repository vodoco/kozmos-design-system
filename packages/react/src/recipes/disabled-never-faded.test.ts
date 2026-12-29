import { readdirSync, readFileSync } from "node:fs";
import { join, resolve } from "node:path";
import { describe, expect, it } from "vitest";
import { chipClass } from "./chip";
import type { Emotion } from "./emotion";

// Decision 301: what is disabled is drawn in the disabled greys and never
// faded. e2e/ControlLooks.spec.tsx reads each part of the shared table in a
// browser; this reads the sources, so a part the table does not have yet
// cannot fade itself unseen.

const SRC = resolve(__dirname, "..");
const STYLES = resolve(__dirname, "../../../styles/src/styles");
const sources = (folder: string, ending: RegExp) =>
  readdirSync(folder, { recursive: true, encoding: "utf8" })
    .filter(
      (file) => ending.test(file) && !/\.(test|stories|figma)\./.test(file),
    )
    .map((file) => ({ file, text: readFileSync(join(folder, file), "utf8") }));

/** What stays faded, and why. */
const PICTURES = /\bimg$/; // A logo or a photo has no grey of ours.
const CLEAR = /\.kozmos-search-clear\b/; // SearchBar's own ruling, decision 267.
const CROPPER = /\.kozmos-image-cropper-frame$/; // The photo being cropped.

describe("nothing disabled is faded (decision 301)", () => {
  it("no class fades a disabled part", () => {
    const files = [...sources(SRC, /\.tsx?$/), ...sources(STYLES, /\.css$/)];
    expect(files.length).toBeGreaterThan(200);
    const fading = files.flatMap(({ file, text }) =>
      [
        // `disabled:`, `peer-disabled:`, `aria-disabled:`, `data-[disabled…]:`.
        ...(text.match(
          /[\w-]*(?:disabled|\[disabled[^\]]*\]):opacity-(?!100\b)\S+/g,
        ) ?? []),
        // `disabled && "… opacity-50"`.
        ...(text.match(
          /[dD]isabled\s*&&\s*"[^"]*(?<![\w:-])opacity-(?!100\b)[^"]*"/g,
        ) ?? []),
      ].map((found) => `${file}: ${found}`),
    );
    expect(fading).toEqual([]);
  });

  it("no owned rule fades one, but a picture in it", () => {
    const fading = sources(STYLES, /\.css$/).flatMap(({ file, text }) =>
      [
        ...text
          .replace(/\/\*[\s\S]*?\*\//g, "")
          .matchAll(/([^{};]*disabled[^{};]*)\{([^{}]*)\}/g),
      ]
        .map(([, selector, body]) => [
          selector.trim().replace(/\s+/g, " "),
          body,
        ])
        .filter(
          ([selector, body]) =>
            /(?:^|[\s;])opacity(?::(?!\s*1\s*;)|-(?!100\b))/.test(body) &&
            ![PICTURES, CLEAR, CROPPER].some((kept) => kept.test(selector)),
        )
        .map(([selector]) => `${file}: ${selector}`),
    );
    expect(fading).toEqual([]);
  });
});

describe("a disabled Chip is one grey, whatever it was", () => {
  const variants = ["default", "brand", "destructive"] as const;
  const emotions: (Emotion | undefined)[] = [
    undefined,
    "themed",
    "neutral",
    "success",
    "alert",
    "danger",
    "informative",
  ];
  for (const variant of variants)
    for (const emotion of emotions)
      for (const selected of [false, true])
        it(`${variant}, ${emotion ?? "no emotion"}, ${selected ? "chosen" : "not chosen"}`, () => {
          const resting = chipClass({
            variant,
            emotion,
            selected,
            interactive: true,
            disabled: true,
            removable: false,
            choice: false,
          })
            .split(" ")
            .filter((name) => /^(bg|text|border)-/.test(name))
            .filter((name) => !/^text-(xs|sm|base|lg)$/.test(name));
          expect(resting.sort()).toEqual(
            [
              "border-border",
              selected ? "bg-disabled" : "bg-background",
              "text-disabled-foreground",
            ].sort(),
          );
        });
});
