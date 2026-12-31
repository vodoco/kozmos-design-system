import fs from "node:fs";
import path from "node:path";
import {
  generatedJsonIsCurrent,
  writeGeneratedJson,
} from "./write-generated-json.mjs";

const ROOT = process.cwd();
const LIGHT_TOKENS = path.join(ROOT, "packages/tokens/src/tokens-light.json");
const DARK_TOKENS = path.join(ROOT, "packages/tokens/src/tokens-dark.json");
const OUT_FILE = path.join(ROOT, "docs/figma-foundations-payload.json");

const FIGMA_VARIABLE_TYPES = new Map([
  ["color", "COLOR"],
  ["number", "FLOAT"],
  ["dimension", "FLOAT"],
  ["spacing", "FLOAT"],
  ["borderRadius", "FLOAT"],
  ["borderWidth", "FLOAT"],
  ["opacity", "FLOAT"],
  ["fontSizes", "FLOAT"],
  ["lineHeights", "FLOAT"],
  ["letterSpacing", "FLOAT"],
  ["paragraphSpacing", "FLOAT"],
]);

const STYLE_ONLY_TYPES = new Set([
  "fontFamilies",
  "fontWeights",
  "cubicBezier",
  "shadow",
  "other",
]);

function readJson(filePath) {
  return JSON.parse(fs.readFileSync(filePath, "utf8"));
}

function flattenTokens(value, segments = []) {
  if (!value || typeof value !== "object") return [];

  if ("$value" in value || "value" in value) {
    return [
      {
        path: segments,
        value: value.$value ?? value.value,
        type: value.$type ?? value.type ?? "unknown",
        description: value.$description ?? value.description,
      },
    ];
  }

  return Object.entries(value).flatMap(([key, child]) =>
    flattenTokens(child, [...segments, key]),
  );
}

function kebab(value) {
  return String(value)
    .replace(/([a-z0-9])([A-Z])/g, "$1-$2")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

function cssVariableName(segments) {
  return `--${segments.map(kebab).filter(Boolean).join("-")}`;
}

function toCamelCase(segments) {
  let result = segments
    .join(" ")
    .split(/[^a-zA-Z0-9]+/)
    .filter(Boolean)
    .map((part, index) => {
      const lower = part.toLowerCase();
      return index === 0
        ? lower
        : `${lower.charAt(0).toUpperCase()}${lower.slice(1)}`;
    })
    .join("");

  if (/^[0-9]/.test(result)) result = `_${result}`;
  return result;
}

function aliasPath(value) {
  if (typeof value !== "string") return null;
  const match = value.match(/^\{(.+)\}$/);
  if (!match) return null;
  return match[1]
    .split(".")
    .map((part) => part.trim())
    .filter(Boolean);
}

function parseNumber(value) {
  if (typeof value === "number") return value;
  if (typeof value !== "string") return null;

  const trimmed = value.trim();
  const numeric = Number.parseFloat(trimmed);
  if (Number.isNaN(numeric)) return null;

  if (trimmed.endsWith("rem")) return numeric * 16;
  return numeric;
}

function normalizeValue(token) {
  const alias = aliasPath(token.value);
  if (alias) {
    return {
      kind: "alias",
      path: alias.join("/"),
    };
  }

  const figmaType = FIGMA_VARIABLE_TYPES.get(token.type);
  if (figmaType === "FLOAT") {
    const parsed = parseNumber(token.value);
    return {
      kind: parsed === null ? "raw" : "number",
      value: parsed ?? token.value,
    };
  }

  return {
    kind: "raw",
    value: token.value,
  };
}

function collectionFor(pathSegments) {
  const [root] = pathSegments;
  if (root === "Primitives") return "Kozmos Primitives";
  if (root === "Semantics") return "Kozmos Semantics";
  if (root === "Components") return "Kozmos Components";
  if (root === "shadow") return "Kozmos Effects";
  return "Kozmos Misc";
}

// Decision 59 (2026-10-07) binds the theme fill and its foreground beyond the
// picker their names suggest, and Figma offers a variable only where its
// scopes say. The fill is also the edge of a control it fills (Checkbox, Chip,
// Stepper, ToggleButton, MapControlButton). The foreground is every mark on
// the fill, not only its words: icon strokes, the Switch thumb, ManoeuvreCard's
// grip. A Badge's counter on the theme fill is the pair turned over: a frame in
// the foreground, its digits in the fill. check-figma-painters holds what the painters bind to these scopes.
const SCOPES_BY_PATH = new Map([
  [
    "Components/Primary Buttons/themed/button/background/idle",
    ["FRAME_FILL", "SHAPE_FILL", "STROKE_COLOR", "TEXT_FILL"],
  ],
  [
    "Components/Primary Buttons/themed/button/foreground/content/idle",
    ["TEXT_FILL", "SHAPE_FILL", "STROKE_COLOR", "FRAME_FILL"],
  ],
]);

// What the painters bind beyond the picker a token's name suggests, added to
// the name's own scopes (2026-10-08). check-figma-painters builds and updates
// every set and the example pages, and fails on any binding outside its
// variable's scopes, so a new use is added here when a painter makes it.
const MARK = ["SHAPE_FILL", "STROKE_COLOR"];
const ADDED_SCOPES_BY_PATH = new Map([
  // The neutral ink is a mark as well as a word: icon strokes, the loading
  // ring, Radio's dot, a scroll thumb, the sheet's drag handle, an empty
  // Rating star; and a frame drawn in it: the brand mark, an off-floor or
  // disabled pin, an unchecked Switch's track.
  ["Primitives/Colors/foreground/0", ["FRAME_FILL", ...MARK]],
  ["Primitives/Colors/foreground/400", ["FRAME_FILL", ...MARK]],
  ["Primitives/Colors/foreground/500", ["FRAME_FILL", ...MARK]],
  ["Primitives/Colors/foreground/1000", ["STROKE_COLOR"]],
  // The theme's 600 is a word, a mark, an edge or a focus ring on the
  // surface (decision 59).
  ["Primitives/Colors/theme/600", ["TEXT_FILL", "STROKE_COLOR"]],
  // A brand Chip's edge is theme 200, and its words and its remove's cross 700.
  ["Primitives/Colors/theme/200", ["STROKE_COLOR"]],
  ["Primitives/Colors/theme/700", ["TEXT_FILL", "STROKE_COLOR"]],
  // Theme 300 is a word on theme 900: Accordion's boxed label (decision 149).
  ["Primitives/Colors/theme/300", ["TEXT_FILL"]],
  // Theme 1000 is a word on the map's ground: a control that is on.
  ["Primitives/Colors/theme/1000", ["TEXT_FILL"]],
  // Theme 900 is the edge an open boxed header keeps, in its fill's colour.
  ["Primitives/Colors/theme/900", ["STROKE_COLOR"]],
  // A status's words, its icon, and the edge and focus ring of a field,
  // control or alert in it.
  ["Primitives/Colors/emotional/danger/600", ["TEXT_FILL", "STROKE_COLOR"]],
  ["Primitives/Colors/emotional/alert/900", ["TEXT_FILL", "STROKE_COLOR"]],
  ["Primitives/Colors/emotional/success/900", ["TEXT_FILL", "STROKE_COLOR"]],
  // The informative ink, as alert's 900 is: a tour step's instruction's
  // pointer (GAP-188, decision 136).
  ["Primitives/Colors/emotional/info/800", ["TEXT_FILL", "STROKE_COLOR"]],
  // A Notice's edge, its tone's fill at 50 %: a tour step's instruction in
  // the info and warning tones.
  ["Primitives/Colors/emotional/info/700", ["STROKE_COLOR"]],
  ["Primitives/Colors/emotional/alert/800", ["STROKE_COLOR"]],
  // A field's edge and focus ring in success, React's `border-success` and
  // `ring-success` (decision 250), as alert's 800 is in a warning.
  ["Primitives/Colors/emotional/success/800", ["STROKE_COLOR"]],
  // The bevel's shade is a soft edge under a shape: a tour step's arrow.
  ["Primitives/Border/bevel/bottom", ["EFFECT_COLOR"]],
  // The alert's on-fill is the number on the featured pin's amber
  // (decision 62), as it is the words on Turn Back's.
  ["Semantics/Emotion/alert/onFill", ["TEXT_FILL"]],
  // The themed emotion's ink is words on the themed surface as well. Every
  // emotion's ink is the words and the marks on its surface: a toned
  // EmptyState's title, description and list (decision 194), an emotion
  // Chip's label and its remove's stroke (decision 200), PageHeader's
  // addon Tag (decision 210).
  ["Semantics/Emotion/themed/onSurface", ["TEXT_FILL", "STROKE_COLOR"]],
  ["Semantics/Emotion/neutral/onSurface", ["TEXT_FILL", "STROKE_COLOR"]],
  ["Semantics/Emotion/success/onSurface", ["TEXT_FILL", "STROKE_COLOR"]],
  ["Semantics/Emotion/danger/onSurface", ["TEXT_FILL", "STROKE_COLOR"]],
  ["Semantics/Emotion/informative/onSurface", ["TEXT_FILL", "STROKE_COLOR"]],
  ["Semantics/Emotion/alert/onSurface", ["TEXT_FILL", "STROKE_COLOR"]],
  // A selected emotion Chip is filled with its tone's text colour (decision
  // 200), so the text colour is a frame's fill as well.
  // A progress ring's arc is its tone's text colour, an ellipse's arc
  // filled (decision 131, owner 28 Oct: a status ring). A tone's text colour
  // is also its icon, a toast's (GAP-167) and a complete small ring's check,
  // an icon's stroke, so all six tones carry both scopes: a Map keeps a key's
  // last row, and a row with only the ring's would take the stroke back.
  [
    "Semantics/Emotion/neutral/text",
    ["STROKE_COLOR", "SHAPE_FILL", "FRAME_FILL"],
  ],
  [
    "Semantics/Emotion/themed/text",
    ["STROKE_COLOR", "SHAPE_FILL", "FRAME_FILL"],
  ],
  [
    "Semantics/Emotion/success/text",
    ["STROKE_COLOR", "SHAPE_FILL", "FRAME_FILL"],
  ],
  [
    "Semantics/Emotion/danger/text",
    ["STROKE_COLOR", "SHAPE_FILL", "FRAME_FILL"],
  ],
  [
    "Semantics/Emotion/informative/text",
    ["STROKE_COLOR", "SHAPE_FILL", "FRAME_FILL"],
  ],
  [
    "Semantics/Emotion/alert/text",
    ["STROKE_COLOR", "SHAPE_FILL", "FRAME_FILL"],
  ],
  // The accent (decision 68): its fill is the Featured badge, a featured
  // pin, and a featured card's edge; its ink the badge's words and the pin's
  // star.
  ["Semantics/Accent/fill", ["STROKE_COLOR"]],
  ["Semantics/Accent/onFill", ["TEXT_FILL"]],
  // A halo or an edge in a surface colour: RouteProgressRail's location dot
  // and waypoints, the example map's markers.
  // The page's colour is also the ink on a selected emotion Chip's text-colour
  // fill (decision 200).
  ["Primitives/Colors/background/0", ["STROKE_COLOR", "TEXT_FILL"]],
  ["Primitives/Colors/background/400", ["STROKE_COLOR"]],
  // The constant white (decision 223) is what the themed Button's words and
  // marks alias: a word, an icon's stroke, a mark on the theme fill.
  ["Primitives/Colors/white", ["TEXT_FILL", "STROKE_COLOR"]],
  ["Semantics/Surface/0", ["STROKE_COLOR"]],
  // Rating's filled star is outlined in its own fill. These five data colours
  // and the success ramp's green are the assistant's: its ring round a button
  // is an edge, and its icon is drawn in lines (GAP-532).
  ["Semantics/Data/Yellow", ["STROKE_COLOR"]],
  ["Semantics/Data/Red", ["STROKE_COLOR"]],
  ["Semantics/Data/Teal", ["STROKE_COLOR"]],
  ["Semantics/Data/Blue", ["STROKE_COLOR"]],
  ["Semantics/Data/Purple", ["STROKE_COLOR"]],
  ["Primitives/Colors/emotional/success/500", ["STROKE_COLOR"]],
  ["Primitives/Colors/emotional/success/700", ["STROKE_COLOR"]],
  // A button's content is its label and its icon, and the Outline button's
  // edge and the SplitButton's divider are drawn in it.
  [
    "Components/Primary Buttons/themed/button/foreground/content/disabled",
    MARK,
  ],
  ["Components/Primary Buttons/danger/button/foreground/content/idle", MARK],
  [
    "Components/Primary Buttons/danger/button/foreground/content/disabled",
    MARK,
  ],
  // The secondary variant's ink since decision 61 (2026-10-08).
  ["Components/Primary Buttons/neutral/button/foreground/content/idle", MARK],
  [
    "Components/Primary Buttons/neutral/button/foreground/content/disabled",
    MARK,
  ],
  ["Components/Secondary Buttons/themed/button/foreground/content/idle", MARK],
  // The assistant's close is the neutral outline: its edge and its X.
  ["Components/Secondary Buttons/neutral/button/foreground/content/idle", MARK],
  // The danger outline's edge, in its words' ink: a route's End on the way.
  [
    "Components/Secondary Buttons/danger/button/foreground/content/idle",
    ["STROKE_COLOR"],
  ],
  [
    "Components/Secondary Buttons/themed/button/foreground/content/disabled",
    MARK,
  ],
  // The subtle Button's words are its marks too (GAP-200): its icon's
  // stroke and its loading ring.
  ["Components/Subtle Buttons/themed/button/foreground/content/idle", MARK],
  // A disabled Button's foreground (decision 197) is its label, its icon's
  // stroke and fill, its loading ring, an outline's edge and a SplitButton's
  // seam; and a disabled IconButton's counter pill (a frame), whose digits
  // are the fill.
  ["Semantics/Disabled/foreground", ["FRAME_FILL", ...MARK]],
  ["Semantics/Disabled/fill", ["TEXT_FILL"]],
  // The inverse tooltip (decision 192): its edge is its surface, and its
  // on-surface is its words.
  ["Semantics/Inverse/surface", ["STROKE_COLOR"]],
  ["Semantics/Inverse/onSurface", ["TEXT_FILL"]],
]);

// The category tokens, all eight categories alike: an accent is the icon's
// stroke and the selected tile's edge and ring, a fill the pin's edge, and an
// on-fill the count's digits.
const ADDED_SCOPES_BY_PREFIX = [
  ["Semantics/Category/Accent/", ["STROKE_COLOR"]],
  ["Semantics/Category/Fill/", ["STROKE_COLOR"]],
  ["Semantics/Category/OnFill/", ["TEXT_FILL"]],
];

function scopesFor(token) {
  const scopes = scopesForName(token);
  const canonical = token.path.join("/");
  const added = [
    ...(ADDED_SCOPES_BY_PATH.get(canonical) || []),
    ...ADDED_SCOPES_BY_PREFIX.filter(([prefix]) =>
      canonical.startsWith(prefix),
    ).flatMap(([, extra]) => extra),
  ];
  return [...scopes, ...added.filter((scope) => !scopes.includes(scope))];
}

function scopesForName(token) {
  const joined = token.path.join("/").toLowerCase();
  const type = token.type;

  const fixed = SCOPES_BY_PATH.get(token.path.join("/"));
  if (fixed) return fixed;

  if (type === "color") {
    if (
      joined.includes("text") ||
      joined.includes("foreground") ||
      joined.includes("content")
    ) {
      return ["TEXT_FILL"];
    }
    if (
      joined.includes("border") ||
      joined.includes("stroke") ||
      joined.includes("outline") ||
      // A ring is drawn as a stroke: the user-location dot's (Map marker).
      token.path.some((part) => part.toLowerCase() === "ring")
    ) {
      // Also fills: a divider is a border drawn as a 1px rectangle, and a
      // designer reaching for the divider colour should find the role in the
      // fill picker rather than a primitive.
      return ["STROKE_COLOR", "SHAPE_FILL", "FRAME_FILL"];
    }
    return ["FRAME_FILL", "SHAPE_FILL"];
  }

  if (type === "borderRadius") return ["CORNER_RADIUS"];
  if (type === "borderWidth") return ["STROKE_FLOAT"];
  if (type === "spacing" || joined.includes("gap") || joined.includes("space"))
    return ["GAP"];
  if (type === "fontSizes") return ["FONT_SIZE"];
  if (type === "lineHeights") return ["LINE_HEIGHT"];
  if (type === "letterSpacing") return ["LETTER_SPACING"];
  if (type === "paragraphSpacing") return ["PARAGRAPH_SPACING"];
  if (type === "opacity") return ["OPACITY"];

  return [];
}

function buildPayload() {
  const light = flattenTokens(readJson(LIGHT_TOKENS));
  const darkByPath = new Map(
    flattenTokens(readJson(DARK_TOKENS)).map((token) => [
      token.path.join("/"),
      token,
    ]),
  );

  const variables = [];
  const styleOnly = [];

  for (const token of light) {
    const canonicalName = token.path.join("/");
    const darkToken = darkByPath.get(canonicalName);
    const figmaType = FIGMA_VARIABLE_TYPES.get(token.type) ?? null;
    const record = {
      canonicalName,
      figmaName: token.path.slice(1).join("/") || canonicalName,
      collection: collectionFor(token.path),
      sourceType: token.type,
      figmaType,
      cssVariable: cssVariableName(token.path),
      syntax: {
        web: `var(${cssVariableName(token.path)})`,
        ios: toCamelCase(token.path),
        android: toCamelCase(token.path),
      },
      suggestedScopes: scopesFor(token),
      values: {
        light: normalizeValue(token),
        dark: normalizeValue(darkToken ?? token),
      },
    };

    if (figmaType && !STYLE_ONLY_TYPES.has(token.type)) {
      variables.push(record);
    } else {
      styleOnly.push(record);
    }
  }

  const bySourceType = [...variables, ...styleOnly].reduce((acc, token) => {
    acc[token.sourceType] = (acc[token.sourceType] ?? 0) + 1;
    return acc;
  }, {});

  const payload = {
    generatedAt: new Date().toISOString(),
    target: {
      // Not the library's key: it came from whoever's .env ran this, so the
      // file changed with the machine. Nothing reads it; the plugin imports
      // into the file it runs in.
      fileKey: null,
      fileName: "Kozmos DS - Core Library",
      modes: ["Light", "Dark"],
    },
    sources: {
      lightTokens: path.relative(ROOT, LIGHT_TOKENS),
      darkTokens: path.relative(ROOT, DARK_TOKENS),
    },
    collections: [
      { name: "Kozmos Primitives", modes: ["Light", "Dark"] },
      { name: "Kozmos Semantics", modes: ["Light", "Dark"] },
      { name: "Kozmos Components", modes: ["Light", "Dark"] },
      { name: "Kozmos Effects", modes: ["Light", "Dark"] },
    ],
    pages: [
      "Cover",
      "Getting Started",
      "Foundations",
      "Components",
      "Utilities",
      "Archive / Legacy Reference",
    ],
    summary: {
      totalTokens: variables.length + styleOnly.length,
      variableTokens: variables.length,
      styleOnlyTokens: styleOnly.length,
      bySourceType,
      note: "Variables REST is unavailable without file_variables:read, so this payload is intended for a Figma plugin/MCP import path.",
    },
    variables,
    styleOnly,
  };

  return payload;
}

const payload = buildPayload();
// CI runs --check: the payload went without seven tokens from 2026-09-28 to
// 10-05 because nothing compared it with the tokens it is built from.
if (process.argv.includes("--check")) {
  if (
    !generatedJsonIsCurrent(OUT_FILE, payload, {
      volatileKeys: ["generatedAt"],
    })
  ) {
    console.error(
      `${path.relative(ROOT, OUT_FILE)} is stale: run \`pnpm figma:foundations\` and commit the result.`,
    );
    process.exit(1);
  }
  console.log(
    `${path.relative(ROOT, OUT_FILE)} is current (${payload.summary.totalTokens} tokens)`,
  );
} else {
  await writeGeneratedJson(OUT_FILE, payload, {
    volatileKeys: ["generatedAt"],
  });
  console.log(`Wrote ${path.relative(ROOT, OUT_FILE)}`);
  console.log(`Variable tokens: ${payload.summary.variableTokens}`);
  console.log(`Style-only tokens: ${payload.summary.styleOnlyTokens}`);
}
