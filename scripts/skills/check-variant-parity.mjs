#!/usr/bin/env node
/**
 * Cross-platform variant parity report.
 *
 * `check-completion.ts` proves that a file exists. This script looks inside the
 * files and compares the variant surface each platform actually exposes:
 *
 *   React    cva `variants: { axis: { value } }` blocks and union-typed props
 *   SwiftUI  `public enum Kozmos<Component><Axis> { case value }`
 *   Compose  `enum class Kozmos<Component><Axis> { Value }`
 *   Figma    `expectedVariantAxesForComponentSetName` in the importer plugin
 *
 * React is treated as the reference surface because it is the only platform at
 * 97/97 with stories and tests. A gap therefore means "this axis or value is in
 * React but the other platform cannot express it".
 *
 * Values are compared case-insensitively with separators stripped, so
 * `step-free`, `stepFree`, and `StepFree` are the same value.
 */

import fs from "node:fs";
import { pathToFileURL } from "node:url";
import path from "node:path";
import prettier from "prettier";

const ROOT = process.cwd();
const REACT_DIR = path.join(ROOT, "packages/react/src/components");
const CONTRACTS = path.join(ROOT, "packages/product-contracts/src/index.ts");
const IOS_DIR = path.join(ROOT, "packages/ios/Sources/Components");
const ANDROID_DIR = path.join(
  ROOT,
  "packages/android/src/main/java/com/kozmos/components",
);
// Vue's two entries (Vue 3 Phase 0): the Vue parts, and the bridge, where a
// React part with no Vue port yet is wrapped (none is). A part in either is
// in Vue. Its third, ./dashboard, is not read: this report compares Core and
// SDK parts, and React's Dashboard modules are not among them either.
const VUE_INDEX = path.join(ROOT, "packages/vue/src/index.ts");
const VUE_BRIDGE = path.join(ROOT, "packages/vue/src/react-bridge/index.ts");
const PLUGIN = path.join(ROOT, "figma/foundations-importer/code.js");

// Axes that describe runtime behaviour rather than a visual variant. Native
// platforms express these as plain parameters, so a missing enum is not a gap.
const BEHAVIOURAL_AXES = new Set(["asChild", "type", "as"]);

// The same value spelled differently per platform. React uses CSS-ish short
// names, Figma uses designer-facing words, native follows Swift/Kotlin casing.
const VALUE_ALIASES = new Map(
  Object.entries({
    sm: "small",
    md: "medium",
    lg: "large",
    xl: "xlarge",
    xs: "xsmall",
    col: "column",
    horizontal: "row",
    vertical: "column",
    error: "destructive",
    danger: "destructive",
    // Heading rank: React numbers them, native enums prefix with H.
    h1: "1",
    h2: "2",
    h3: "3",
    h4: "4",
    h5: "5",
    h6: "6",
  }),
);

/**
 * Axis names that mean the same thing across platforms. An alias is only used
 * when React does not itself declare that name as a separate axis, so a
 * component with both `variant` and `status` is still compared strictly.
 */
const AXIS_ALIASES = {
  // `scale`: Rating's React prop is `variant`, and its Figma axis is `Scale`
  // — because the set already has an axis called `Value`, and
  // "Variant=Stars, Value=3" reads as two generic words where
  // "Scale=Stars, Value=3" says what it is. This map is what lets the two
  // sides name the same axis for their own audience.
  variant: ["status", "tone", "style", "scale"],
  tone: ["variant", "status"],
  direction: ["orientation"],
  orientation: ["direction"],
  placement: ["side", "position"],
};

/**
 * Axes deliberately not mirrored on a platform, with the reason. These are
 * decisions on record, not backlog. Keyed `Component.axis` -> platforms.
 */
const INTENTIONAL = {
  // Three axes that became visible on 2026-09-25, when the analyser learned to
  // read a union given a name. Each is here because it has no visual form at
  // all, which is the same test Sidebar.variant meets —
  // not because nobody has got to it. Everything else the analyser newly found
  // is left in the report as a gap, for a decision rather than a silence.
  "Alert.live": {
    figma:
      "off | polite | assertive is role and aria-live: whether a screen reader interrupts for the notice. There is nothing to draw, and a designer picking it from a variant menu would be choosing something they cannot see. The iOS and Android gap is real and stays in the report: neither native Alert announces at all today.",
  },
  // GAP-206: the map and route parts' Figma sets.
  "MapStatusPill.live": {
    figma:
      "off | polite | assertive is the pill's role and aria-live, as Alert's: whether a screen reader interrupts. Nothing draws differently, so a variant would be a choice the designer cannot see.",
  },
  "RouteLocationField.filterMode": {
    figma:
      "Whether the field filters the host's options itself or keeps the host's own ranking. Every value draws the same field; the difference is which options arrive.",
  },
  "RouteLocationField.status": {
    figma:
      "Modelled in the set's State axis with location (GAP-206): Search is idle and ready, which draw alike until the list opens; Loading, Empty and Error draw their words under the search; Resolved is a location set, which React draws whatever the status.",
  },
  "ResizeHandle.panelPlacement": {
    figma:
      "Modelled in the set's Panel axis (GAP-530): Away At Start and Away At End, since the side the panel is on shows only while it is put away. With the panel there, both draw the same line.",
  },
  "NavigationItem.badgeVariant": {
    figma:
      "Modelled as the rail variants' Rail Count and Rail Dot booleans, with Rail Count Text (GAP-504). A pill is Content=Badge. An axis would triple the set's 150 variants for a mark that only a rail draws.",
  },
  "Tree.actionsVisibility": {
    figma:
      "Modelled as the row sets' Actions Always boolean (GAP-608): the row at rest with its actions shown. An axis would double TreeItem's 324 variants for a layer's visibility.",
  },
  "Tree.activationMode": {
    figma:
      "What a click does — select the row, toggle it open, or both. Every value renders the same tree; the difference is in what happens next, which a static component set cannot hold.",
  },
  "Tree.selectionMode": {
    figma:
      "Whether a click picks one row or adds to a set (GAP-151). A selected row draws the same either way, as State=Selected on each row set; a set of them is several rows in Selected, which a designer composes in the Content Slot.",
  },
  "Tree.metaPlacement": {
    figma:
      "Modelled as the row sets' Meta Below boolean with its Meta Text (GAP-107): the meta's second line under the label, hidden while off. A variant axis would double TreeItem's 216 variants for a layer's visibility; the inline meta is not drawn in the sets.",
  },
  "Tree.checkRule": {
    figma:
      "Which checks a check clears (GAP-277): a client's sites, or a site's client, or none. It is what a click does to the other rows, not how a row draws; each row's check is the Checkable and Checked booleans on the row sets.",
  },
  "Tree.disclosurePosition": {
    figma:
      "Modelled as the row sets' Disclosure Start (on) and Disclosure End (off) booleans (GAP-277): a boolean can show a layer but not hide another, so a designer turns one off and the other on. A variant axis would double TreeItem's 216 variants for a layer's visibility.",
  },
  "Tree.rowFill": {
    figma:
      "Modelled as the row sets' RowFill axis, Inset and Band (GAP-217, decision 196): the Tree set is the container, its rows the designer's in the Content Slot, so the fill's shape is each row's. Sparse: Band only on Hover and Selected, where a fill shows.",
  },
  "ThemeProvider.theme": {
    figma:
      "A React context provider, not a drawn component. Figma expresses the theme as a variable mode on the whole file, which is why the set is absent rather than missing an axis.",
    ios: "Expressed as KozmosColors against the environment's colorScheme rather than as a parameter on a component: SwiftUI has no provider to put it on.",
    android:
      "Expressed as LocalKozmosUseDarkTokens and the generated KozmosThemeTokens rather than as a parameter: Compose reads it from the composition, not from a prop.",
  },
  // The web's `dir` is the interface direction, else inherited from the
  // provider. SwiftUI and Compose carry that direction in the environment,
  // which every part reads and a caller overrides around any view, so a
  // parameter would be a second way to say the same thing: decision 263, the
  // owner's ruling of 19 Dec 2026 (the reading direction is the
  // environment's), first recorded here on 15 Dec, when LanguageSwitcher went
  // native.
  "ThemeProvider.dir": {
    ios: "Inherited from the environment's layoutDirection, as every SwiftUI view's is; set it with .environment(\\.layoutDirection, .rightToLeft) around the views (decision 263).",
    android:
      "Inherited from LocalLayoutDirection, as every composable's is; set it with CompositionLocalProvider(LocalLayoutDirection provides LayoutDirection.Rtl) around the content (decision 263).",
  },
  "LanguageSwitcher.dir": {
    ios: "Inherited from the environment's layoutDirection, as React's dir is inherited from ThemeProvider when left out; override it with .environment(\\.layoutDirection, …) around the switcher (decision 263).",
    android:
      "Inherited from LocalLayoutDirection, as React's dir is inherited from ThemeProvider when left out; override it with CompositionLocalProvider(LocalLayoutDirection provides …) around the switcher (decision 263).",
  },
  "ThemeProvider.density": {
    ios: "decision 82: density is web only; SwiftUI and Compose stay touch.",
    android:
      "decision 82: density is web only; SwiftUI and Compose stay touch.",
  },
  "Progress.labelPlacement": {
    figma:
      "Modelled as the rings' Label Beside boolean, beside Show Label: the label is one Label text, drawn in the hole or beside the dial at the inline end. A variant axis would double the set's 90 rings for a layer's visibility.",
  },
  "Sidebar.variant": {
    figma:
      "Modelled as part of the Content axis: SIDEBAR_CONTENT is Basic, Sections, Tools, Rail, so the rail variant is expressible. A separate Variant axis would multiply the set without adding a state designers cannot already pick.",
  },
  "LocationPin.labelPlacement": {
    figma:
      "Label placement is a layout concern owned by the map renderer, which positions the marker and its label against collision boxes.",
  },
  "Backdrop.placement": {
    figma:
      "Where the web draws the dim: in the theme's portal over the window (fixed), or in place over the box it is rendered in (inline). The dim itself is the same either way, and that is what the set draws.",
    ios: "Placement is the parent's job on native: a backdrop covers the screen or a region by where the view is put (an overlay, a ZStack), not by a parameter. The web's values exist because a DOM element is trapped by the box it is rendered in unless it is portalled.",
    android:
      "Placement is the parent's job on native: a backdrop covers the screen or a region by where the composable is put (a Box over the region), not by a parameter. The web's values exist because a DOM element is trapped by the box it is rendered in unless it is portalled.",
  },
  "FloatingActionButton.placement": {
    figma:
      "Positioning is the parent's job on native: a FAB is placed by a ZStack alignment or Scaffold's floatingActionButton slot, not by a variant on the button. The React values are CSS position classes with no visual difference.",
    ios: "Positioning is the parent's job on native: a FAB is placed by a ZStack alignment or Scaffold's floatingActionButton slot, not by a variant on the button. The React values are CSS position classes with no visual difference.",
    android:
      "Positioning is the parent's job on native: a FAB is placed by a ZStack alignment or Scaffold's floatingActionButton slot, not by a variant on the button. The React values are CSS position classes with no visual difference.",
  },
  "SearchBar.variant": {
    ios: "Pure CSS positioning. The React implementation itself notes that floating coordinates are delegated to the MapOverlay container, so on native the parent owns placement and the axis carries no visual difference.",
    android:
      "Pure CSS positioning. The React implementation itself notes that floating coordinates are delegated to the MapOverlay container, so on native the parent owns placement and the axis carries no visual difference.",
  },
  "MapOverlay.width": {
    ios: "Overlay sizing is a container concern on native: the host lays the overlay out with frame/width modifiers and Kozmos spacing tokens rather than a fixed t-shirt scale.",
    android:
      "Overlay sizing is a container concern on native: the host lays the overlay out with frame/width modifiers and Kozmos spacing tokens rather than a fixed t-shirt scale.",
  },
  "ScrollArea.snap": {
    figma:
      "Scroll snapping needs a different container on native, not a flag: Compose requires a Lazy list with rememberSnapFlingBehavior, and SwiftUI paging is iOS 17+ while the package targets iOS 16. An enum here would be a no-op on both platforms.",
    ios: "Scroll snapping needs a different container on native, not a flag: Compose requires a Lazy list with rememberSnapFlingBehavior, and SwiftUI paging is iOS 17+ while the package targets iOS 16. An enum here would be a no-op on both platforms.",
    android:
      "Scroll snapping needs a different container on native, not a flag: Compose requires a Lazy list with rememberSnapFlingBehavior, and SwiftUI paging is iOS 17+ while the package targets iOS 16. An enum here would be a no-op on both platforms.",
  },
  "Stack.align": {
    figma:
      "Alignment stays a product-code choice to avoid variant explosion (plugin README).",
    ios: "Layout stays a platform primitive: native uses VStack/HStack/Row/Column and LazyVerticalGrid with KozmosDimensions spacing. Mirroring CSS axes would import Tailwind's numeric gap scale and web 12-column semantics into Swift/Kotlin, and wrap/baseline/reverse cannot be expressed faithfully as container parameters.",
    android:
      "Layout stays a platform primitive: native uses VStack/HStack/Row/Column and LazyVerticalGrid with KozmosDimensions spacing. Mirroring CSS axes would import Tailwind's numeric gap scale and web 12-column semantics into Swift/Kotlin, and wrap/baseline/reverse cannot be expressed faithfully as container parameters.",
  },
  "Stack.justify": {
    figma:
      "Justification stays a product-code choice to avoid variant explosion (plugin README).",
    ios: "Layout stays a platform primitive: native uses VStack/HStack/Row/Column and LazyVerticalGrid with KozmosDimensions spacing. Mirroring CSS axes would import Tailwind's numeric gap scale and web 12-column semantics into Swift/Kotlin, and wrap/baseline/reverse cannot be expressed faithfully as container parameters.",
    android:
      "Layout stays a platform primitive: native uses VStack/HStack/Row/Column and LazyVerticalGrid with KozmosDimensions spacing. Mirroring CSS axes would import Tailwind's numeric gap scale and web 12-column semantics into Swift/Kotlin, and wrap/baseline/reverse cannot be expressed faithfully as container parameters.",
  },
  "Stack.wrap": {
    figma:
      "Wrapping stays a product-code choice to avoid variant explosion (plugin README).",
    ios: "Layout stays a platform primitive: native uses VStack/HStack/Row/Column and LazyVerticalGrid with KozmosDimensions spacing. Mirroring CSS axes would import Tailwind's numeric gap scale and web 12-column semantics into Swift/Kotlin, and wrap/baseline/reverse cannot be expressed faithfully as container parameters.",
    android:
      "Layout stays a platform primitive: native uses VStack/HStack/Row/Column and LazyVerticalGrid with KozmosDimensions spacing. Mirroring CSS axes would import Tailwind's numeric gap scale and web 12-column semantics into Swift/Kotlin, and wrap/baseline/reverse cannot be expressed faithfully as container parameters.",
  },
  "Stack.gap": {
    figma:
      "The Figma set is documented as canonical Gap 2/4/6 examples, not the full scale (plugin README). Spacing comes from Kozmos variables rather than one variant per step, consistent with the Stack/Grid layout decision.",
    ios: "Layout stays a platform primitive: native uses VStack/HStack/Row/Column and LazyVerticalGrid with KozmosDimensions spacing. Mirroring CSS axes would import Tailwind's numeric gap scale and web 12-column semantics into Swift/Kotlin, and wrap/baseline/reverse cannot be expressed faithfully as container parameters.",
    android:
      "Layout stays a platform primitive: native uses VStack/HStack/Row/Column and LazyVerticalGrid with KozmosDimensions spacing. Mirroring CSS axes would import Tailwind's numeric gap scale and web 12-column semantics into Swift/Kotlin, and wrap/baseline/reverse cannot be expressed faithfully as container parameters.",
  },
  "Stack.direction": {
    ios: "Layout stays a platform primitive: native uses VStack/HStack/Row/Column and LazyVerticalGrid with KozmosDimensions spacing. Mirroring CSS axes would import Tailwind's numeric gap scale and web 12-column semantics into Swift/Kotlin, and wrap/baseline/reverse cannot be expressed faithfully as container parameters.",
    android:
      "Layout stays a platform primitive: native uses VStack/HStack/Row/Column and LazyVerticalGrid with KozmosDimensions spacing. Mirroring CSS axes would import Tailwind's numeric gap scale and web 12-column semantics into Swift/Kotlin, and wrap/baseline/reverse cannot be expressed faithfully as container parameters.",
    figma:
      "Layout stays a platform primitive: native uses VStack/HStack/Row/Column and LazyVerticalGrid with KozmosDimensions spacing. Mirroring CSS axes would import Tailwind's numeric gap scale and web 12-column semantics into Swift/Kotlin, and wrap/baseline/reverse cannot be expressed faithfully as container parameters.",
  },
  "Grid.align": {
    figma:
      "Alignment stays a product-code choice to avoid variant explosion (plugin README).",
    ios: "Layout stays a platform primitive: native uses VStack/HStack/Row/Column and LazyVerticalGrid with KozmosDimensions spacing. Mirroring CSS axes would import Tailwind's numeric gap scale and web 12-column semantics into Swift/Kotlin, and wrap/baseline/reverse cannot be expressed faithfully as container parameters.",
    android:
      "Layout stays a platform primitive: native uses VStack/HStack/Row/Column and LazyVerticalGrid with KozmosDimensions spacing. Mirroring CSS axes would import Tailwind's numeric gap scale and web 12-column semantics into Swift/Kotlin, and wrap/baseline/reverse cannot be expressed faithfully as container parameters.",
  },
  "Grid.justify": {
    figma:
      "Justification stays a product-code choice to avoid variant explosion (plugin README).",
    ios: "Layout stays a platform primitive: native uses VStack/HStack/Row/Column and LazyVerticalGrid with KozmosDimensions spacing. Mirroring CSS axes would import Tailwind's numeric gap scale and web 12-column semantics into Swift/Kotlin, and wrap/baseline/reverse cannot be expressed faithfully as container parameters.",
    android:
      "Layout stays a platform primitive: native uses VStack/HStack/Row/Column and LazyVerticalGrid with KozmosDimensions spacing. Mirroring CSS axes would import Tailwind's numeric gap scale and web 12-column semantics into Swift/Kotlin, and wrap/baseline/reverse cannot be expressed faithfully as container parameters.",
  },
  "Grid.flow": {
    figma: "Dense placement and flow stay in product code (plugin README).",
    ios: "Layout stays a platform primitive: native uses VStack/HStack/Row/Column and LazyVerticalGrid with KozmosDimensions spacing. Mirroring CSS axes would import Tailwind's numeric gap scale and web 12-column semantics into Swift/Kotlin, and wrap/baseline/reverse cannot be expressed faithfully as container parameters.",
    android:
      "Layout stays a platform primitive: native uses VStack/HStack/Row/Column and LazyVerticalGrid with KozmosDimensions spacing. Mirroring CSS axes would import Tailwind's numeric gap scale and web 12-column semantics into Swift/Kotlin, and wrap/baseline/reverse cannot be expressed faithfully as container parameters.",
  },
  "Grid.cols": {
    ios: "Layout stays a platform primitive: native uses VStack/HStack/Row/Column and LazyVerticalGrid with KozmosDimensions spacing. Mirroring CSS axes would import Tailwind's numeric gap scale and web 12-column semantics into Swift/Kotlin, and wrap/baseline/reverse cannot be expressed faithfully as container parameters.",
    android:
      "Layout stays a platform primitive: native uses VStack/HStack/Row/Column and LazyVerticalGrid with KozmosDimensions spacing. Mirroring CSS axes would import Tailwind's numeric gap scale and web 12-column semantics into Swift/Kotlin, and wrap/baseline/reverse cannot be expressed faithfully as container parameters.",
    figma:
      "Layout stays a platform primitive: native uses VStack/HStack/Row/Column and LazyVerticalGrid with KozmosDimensions spacing. Mirroring CSS axes would import Tailwind's numeric gap scale and web 12-column semantics into Swift/Kotlin, and wrap/baseline/reverse cannot be expressed faithfully as container parameters.",
  },
  "Grid.rows": {
    ios: "Layout stays a platform primitive: native uses VStack/HStack/Row/Column and LazyVerticalGrid with KozmosDimensions spacing. Mirroring CSS axes would import Tailwind's numeric gap scale and web 12-column semantics into Swift/Kotlin, and wrap/baseline/reverse cannot be expressed faithfully as container parameters.",
    android:
      "Layout stays a platform primitive: native uses VStack/HStack/Row/Column and LazyVerticalGrid with KozmosDimensions spacing. Mirroring CSS axes would import Tailwind's numeric gap scale and web 12-column semantics into Swift/Kotlin, and wrap/baseline/reverse cannot be expressed faithfully as container parameters.",
    figma:
      "Layout stays a platform primitive: native uses VStack/HStack/Row/Column and LazyVerticalGrid with KozmosDimensions spacing. Mirroring CSS axes would import Tailwind's numeric gap scale and web 12-column semantics into Swift/Kotlin, and wrap/baseline/reverse cannot be expressed faithfully as container parameters.",
  },
  "Grid.gap": {
    ios: "Layout stays a platform primitive: native uses VStack/HStack/Row/Column and LazyVerticalGrid with KozmosDimensions spacing. Mirroring CSS axes would import Tailwind's numeric gap scale and web 12-column semantics into Swift/Kotlin, and wrap/baseline/reverse cannot be expressed faithfully as container parameters.",
    android:
      "Layout stays a platform primitive: native uses VStack/HStack/Row/Column and LazyVerticalGrid with KozmosDimensions spacing. Mirroring CSS axes would import Tailwind's numeric gap scale and web 12-column semantics into Swift/Kotlin, and wrap/baseline/reverse cannot be expressed faithfully as container parameters.",
    figma:
      "Layout stays a platform primitive: native uses VStack/HStack/Row/Column and LazyVerticalGrid with KozmosDimensions spacing. Mirroring CSS axes would import Tailwind's numeric gap scale and web 12-column semantics into Swift/Kotlin, and wrap/baseline/reverse cannot be expressed faithfully as container parameters.",
  },
  "Grid.xGap": {
    ios: "Layout stays a platform primitive: native uses VStack/HStack/Row/Column and LazyVerticalGrid with KozmosDimensions spacing. Mirroring CSS axes would import Tailwind's numeric gap scale and web 12-column semantics into Swift/Kotlin, and wrap/baseline/reverse cannot be expressed faithfully as container parameters.",
    android:
      "Layout stays a platform primitive: native uses VStack/HStack/Row/Column and LazyVerticalGrid with KozmosDimensions spacing. Mirroring CSS axes would import Tailwind's numeric gap scale and web 12-column semantics into Swift/Kotlin, and wrap/baseline/reverse cannot be expressed faithfully as container parameters.",
    figma:
      "Layout stays a platform primitive: native uses VStack/HStack/Row/Column and LazyVerticalGrid with KozmosDimensions spacing. Mirroring CSS axes would import Tailwind's numeric gap scale and web 12-column semantics into Swift/Kotlin, and wrap/baseline/reverse cannot be expressed faithfully as container parameters.",
  },
  "Grid.yGap": {
    ios: "Layout stays a platform primitive: native uses VStack/HStack/Row/Column and LazyVerticalGrid with KozmosDimensions spacing. Mirroring CSS axes would import Tailwind's numeric gap scale and web 12-column semantics into Swift/Kotlin, and wrap/baseline/reverse cannot be expressed faithfully as container parameters.",
    android:
      "Layout stays a platform primitive: native uses VStack/HStack/Row/Column and LazyVerticalGrid with KozmosDimensions spacing. Mirroring CSS axes would import Tailwind's numeric gap scale and web 12-column semantics into Swift/Kotlin, and wrap/baseline/reverse cannot be expressed faithfully as container parameters.",
    figma:
      "Layout stays a platform primitive: native uses VStack/HStack/Row/Column and LazyVerticalGrid with KozmosDimensions spacing. Mirroring CSS axes would import Tailwind's numeric gap scale and web 12-column semantics into Swift/Kotlin, and wrap/baseline/reverse cannot be expressed faithfully as container parameters.",
  },
  "Text.size": {
    ios: "Typography stays a platform primitive: native uses .font()/MaterialTheme.typography with Kozmos type tokens and text styles, not component variants. Same reasoning as Stack and Grid.",
    android:
      "Typography stays a platform primitive: native uses .font()/MaterialTheme.typography with Kozmos type tokens and text styles, not component variants. Same reasoning as Stack and Grid.",
    figma:
      "Text is a typography token/style, not a Figma component set (docs/status.md).",
  },
  "Text.weight": {
    ios: "Typography stays a platform primitive: native uses .font()/MaterialTheme.typography with Kozmos type tokens and text styles, not component variants. Same reasoning as Stack and Grid.",
    android:
      "Typography stays a platform primitive: native uses .font()/MaterialTheme.typography with Kozmos type tokens and text styles, not component variants. Same reasoning as Stack and Grid.",
    figma:
      "Text is a typography token/style, not a Figma component set (docs/status.md).",
  },
  "Text.align": {
    ios: "Typography stays a platform primitive: native uses .font()/MaterialTheme.typography with Kozmos type tokens and text styles, not component variants. Same reasoning as Stack and Grid.",
    android:
      "Typography stays a platform primitive: native uses .font()/MaterialTheme.typography with Kozmos type tokens and text styles, not component variants. Same reasoning as Stack and Grid.",
    figma:
      "Text is a typography token/style, not a Figma component set (docs/status.md).",
  },
  "Text.color": {
    ios: "Typography stays a platform primitive: native uses .font()/MaterialTheme.typography with Kozmos type tokens and text styles, not component variants. Same reasoning as Stack and Grid.",
    android:
      "Typography stays a platform primitive: native uses .font()/MaterialTheme.typography with Kozmos type tokens and text styles, not component variants. Same reasoning as Stack and Grid.",
    figma:
      "Text is a typography token/style, not a Figma component set (docs/status.md).",
  },
};

const normalizeRaw = (value) =>
  String(value)
    .toLowerCase()
    .replace(/[-_\s]/g, "");

const normalize = (value) => {
  const raw = normalizeRaw(value);
  return VALUE_ALIASES.get(raw) || raw;
};

/** A prop whose only values are booleans is not a variant axis. */
const isBooleanAxis = (values) =>
  values.length > 0 &&
  values.every((value) => value === "true" || value === "false");

function readDirSafe(dir) {
  return fs.existsSync(dir) ? fs.readdirSync(dir, { withFileTypes: true }) : [];
}

function componentNames() {
  return readDirSafe(REACT_DIR)
    .filter((entry) => entry.isDirectory())
    .map((entry) => entry.name)
    .sort();
}

function readIfExists(file) {
  return fs.existsSync(file) ? fs.readFileSync(file, "utf8") : null;
}

/**
 * Object keys at exactly depth 1 of a balanced `{...}` block.
 *
 * The offsets must be anchored: scanning every character would also match the
 * suffixes of a key ("default" would yield default, efault, fault, ...).
 */
function depthOneKeys(block) {
  const keys = [];
  let depth = 0;
  let anchored = false;

  for (let index = 0; index < block.length; index += 1) {
    const char = block[index];

    if (char === "{") {
      depth += 1;
      anchored = depth === 1;
      continue;
    }
    if (char === "}") {
      depth -= 1;
      anchored = false;
      continue;
    }
    if (char === ",") {
      anchored = depth === 1;
      continue;
    }
    if (/\s/.test(char)) continue;

    if (depth === 1 && anchored) {
      // Numeric keys are legitimate cva values (Grid `cols: { 1: …, 12: … }`).
      const match = block
        .slice(index)
        .match(/^["']?([a-zA-Z0-9][a-zA-Z0-9-]*)["']?\s*:/);
      if (match) keys.push({ name: match[1], index });
    }
    anchored = false;
  }

  return keys;
}

/** Balanced-brace slice starting at the `{` at or after `from`. */
function braceBlock(source, from) {
  const start = source.indexOf("{", from);
  if (start === -1) return null;
  let depth = 0;
  for (let index = start; index < source.length; index += 1) {
    const char = source[index];
    if (char === "{") depth += 1;
    else if (char === "}") {
      depth -= 1;
      if (depth === 0) return source.slice(start, index + 1);
    }
  }
  return null;
}

/**
 * The source with its comments blanked, each character a space, so offsets
 * stand. A quote ends with its line at the latest: JSX text has apostrophes.
 */
function withoutComments(source) {
  return source.replace(
    /("(?:\\.|[^"\\\n])*"|'(?:\\.|[^'\\\n])*'|`(?:\\.|[^`\\])*`)|\/\*[\s\S]*?\*\/|\/\/[^\n]*/g,
    (found, quoted) => quoted ?? found.replace(/[^\n]/g, " "),
  );
}

/** The axes and values of every class-variance-authority block in `file`. */
export function cvaAxes(source) {
  const file = withoutComments(source);
  const axes = {};
  let cursor = file.indexOf("variants:");
  while (cursor !== -1) {
    const block = braceBlock(file, cursor);
    if (block) {
      for (const axis of depthOneKeys(block)) {
        const axisBlock = braceBlock(block, axis.index);
        if (!axisBlock) continue;
        // Skip `defaultVariants: { variant: "default" }` — its values are
        // strings, not nested blocks, so it yields no depth-1 keys of its own.
        const values = depthOneKeys(axisBlock).map((key) => key.name);
        if (values.length) {
          axes[axis.name] = [
            ...new Set([...(axes[axis.name] || []), ...values]),
          ];
        }
      }
    }
    cursor = file.indexOf("variants:", cursor + 1);
  }
  return axes;
}

export function reactAxes(component) {
  const own = readIfExists(path.join(REACT_DIR, component, `${component}.tsx`));
  if (!own) return null;
  // With the modules of its own folder that it imports: Input's recipe and
  // status live in Input/inputVariants.ts (GAP-154), so the analysis read no
  // axis on Input once they moved there. And with the shared recipes it
  // imports (packages/react/src/recipes, Vue 3 Phase 0): Button's moved there.
  // The recipes are followed from every module in the folder, not the main
  // file alone: Menu's parts, Spinner's arc and Label's ControlText each
  // import a recipe of their own, and a cva block moved into one would
  // otherwise leave the analysis blind to it.
  const folder = path.join(REACT_DIR, component);
  const modules = fs
    .readdirSync(folder)
    .filter(
      (name) =>
        /\.tsx?$/.test(name) && !/\.(?:test|spec|stories|figma)\./.test(name),
    )
    .sort()
    .map((name) => fs.readFileSync(path.join(folder, name), "utf8"));
  const recipes = [
    ...new Set(
      modules.flatMap((text) =>
        [...text.matchAll(/from "\.\.\/\.\.\/recipes\/([\w-]+)"/g)].map(
          (m) => m[1],
        ),
      ),
    ),
  ];
  const file = [
    own,
    ...[...own.matchAll(/from "\.\/([\w-]+)"/g)].map(
      (m) =>
        readIfExists(path.join(REACT_DIR, component, `${m[1]}.ts`)) ??
        readIfExists(path.join(REACT_DIR, component, `${m[1]}.tsx`)) ??
        "",
    ),
    ...recipes.map(
      (name) =>
        readIfExists(path.join(REACT_DIR, "..", "recipes", `${name}.ts`)) ?? "",
    ),
  ].join("\n");

  const axes = {};

  // 1. class-variance-authority blocks.
  Object.assign(axes, cvaAxes(file));

  // 2. Union-typed props on the component's Props declaration.
  //
  // Two blind spots closed on 2026-09-25, both the species this file already
  // warns about below — a check asserting on how something is written rather
  // than on what it says:
  //
  //   a. The props block had to be `export interface <C>Props`. Twenty-six
  //      components declare theirs another way, and every union prop on them
  //      was unseen.
  //   b. The union had to be written INLINE. A union given a name —
  //      `export type RatingVariant = "stars" | "thumbs"`, then
  //      `variant?: RatingVariant` — was invisible, and that is the better
  //      style and the one this repository uses most. Seventeen components
  //      declared axes that way, including AIMessage's streaming state and
  //      NavigationItem's content and state. None had ever been compared
  //      against iOS, Android or Figma.
  //
  // Both were found by asking why `Rating.variant` did not appear in the
  // report the hour it was added.
  const aliases = {};
  // A union the component publishes from the shared contracts is its own,
  // as when it declared it: AIMessage's status and AIInputBar's voice state
  // moved to @kozmos-ds/product-contracts for Vue (SDK S0), and React
  // re-exports them (`export type { AIMessageStatus };`). Only those names:
  // a contract type a prop merely uses is not read as an axis, as before.
  const published = new Set(
    [...file.matchAll(/^export type \{([^}]*)\};?$/gm)].flatMap((m) =>
      m[1].split(",").map((name) => name.trim()),
    ),
  );
  const contracts = published.size
    ? (readIfExists(CONTRACTS) ?? "")
        .split("\n\n")
        .filter((block) =>
          [...published].some((name) =>
            new RegExp(`^export type ${name}\\b`, "m").test(block),
          ),
        )
        .join("\n\n")
    : "";
  for (const alias of `${file}\n${contracts}`.matchAll(
    /^(?:export )?type (\w+)\s*=\s*((?:\s*\|?\s*["'][^"']+["'])+)\s*;/gm,
  )) {
    const values = [...alias[2].matchAll(/["']([^"']+)["']/g)].map((v) => v[1]);
    if (values.length > 1) aliases[alias[1]] = values;
  }

  const propsMatch =
    file.match(
      new RegExp(`export interface ${component}Props[\\s\\S]*?\\n\\}`),
    ) ??
    file.match(new RegExp(`interface ${component}Props[\\s\\S]*?\\n\\}`)) ??
    file.match(new RegExp(`type ${component}Props[^=]*=[\\s\\S]*?\\n\\};?`));
  if (propsMatch) {
    // A prop whose type is one of those named unions.
    for (const match of propsMatch[0].matchAll(
      /^\s+([a-zA-Z][a-zA-Z0-9]*)\??:\s*(\w+)\s*;/gm,
    )) {
      const values = aliases[match[2]];
      if (values) {
        axes[match[1]] = [...new Set([...(axes[match[1]] || []), ...values])];
      }
    }
    // Accept either quote style. Matching only double quotes made the analyzer
    // blind to any component whose file had never been through prettier — Link
    // declared `variant?: 'default' | 'subtle'` from the first commit and went
    // unseen until an unrelated change caused lint-staged to reformat it, at
    // which point a real iOS parity gap appeared out of nowhere. Same species
    // as a91cdce and the quote normalisation in check-component-contracts:
    // a check asserting on formatting rather than on code.
    for (const match of propsMatch[0].matchAll(
      /^\s+([a-zA-Z][a-zA-Z0-9]*)\??:\s*((?:["'][^"']+["']\s*\|\s*)+["'][^"']+["'])\s*;/gm,
    )) {
      const axis = match[1];
      const values = [...match[2].matchAll(/["']([^"']+)["']/g)].map(
        (v) => v[1],
      );
      if (values.length > 1) {
        axes[axis] = [...new Set([...(axes[axis] || []), ...values])];
      }
    }
  }

  // `defaultFoo` beside `foo` is the uncontrolled twin of one axis, not a
  // second axis. Counting both made ColorPicker and ThemeProvider look like
  // they had a native gap on `defaultFormat` and `defaultTheme` when the only
  // thing missing was React's own controlled/uncontrolled pair, which SwiftUI
  // and Compose express with a Binding and a plain value instead.
  for (const name of Object.keys(axes)) {
    if (!name.startsWith("default")) continue;
    const controlled =
      name.slice("default".length, "default".length + 1).toLowerCase() +
      name.slice("default".length + 1);
    if (axes[controlled]) delete axes[name];
  }

  return axes;
}

/** Native enums are named Kozmos<Component><Axis>. */
/**
 * Enums deliberately named for a shared family rather than one component.
 * Keyed `Component.axis` -> the enum's bare name.
 */
const ENUM_NAME_ALIASES = {
  "AdaptiveMapShell.panelPlacement": "MapPanelPlacement",
};

function nativeAxes(component, files, enumPattern, language) {
  const axes = {};
  let found = false;

  for (const file of files) {
    const source = readIfExists(file);
    if (source === null) continue;
    found = true;

    for (const match of source.matchAll(enumPattern)) {
      const enumName = match[1];
      const bare = enumName.replace(/^Kozmos/, "");

      // Two naming shapes are in use: a top-level `KozmosButtonVariant`, and an
      // enum nested inside the component struct as plain `Presentation`.
      let axis;
      if (bare.toLowerCase().startsWith(component.toLowerCase())) {
        axis = bare.slice(component.length);
      } else if (!/^Kozmos/.test(enumName)) {
        axis = bare;
      } else {
        const aliased = Object.entries(ENUM_NAME_ALIASES).find(
          ([key, value]) => key.startsWith(`${component}.`) && value === bare,
        );
        if (aliased) axis = aliased[0].split(".")[1];
      }
      if (!axis) continue;

      const block = braceBlock(source, match.index + match[0].length - 1);
      if (!block) continue;

      const values = enumBodyValues(block, language);
      if (values.length) {
        axes[axis] = [...new Set([...(axes[axis] || []), ...values])];
      }
    }
  }

  return found ? axes : null;
}

/**
 * Values declared in a Swift or Kotlin enum body.
 *
 * A line-anchored regex is not enough: both languages allow several entries on
 * one line (`Default, Info, Success` in Kotlin, `case a, b` in Swift), and
 * Kotlin entries may carry constructor arguments (`Quickest("quickest")`).
 */
export function enumBodyValues(block, language) {
  // Comments first: a doc comment inside the body carries commas, and the
  // split below would tear it into entries. Blanked, not removed, so nothing
  // downstream shifts. Spinner's whole size axis disappeared this way on
  // 2026-09-22, and the check reported the platform as missing it.
  let body = block
    .slice(1, -1)
    .replace(/\/\*[\s\S]*?\*\//g, (c) => c.replace(/[^\n]/g, " "))
    .replace(/\/\/[^\n]*/g, (c) => c.replace(/[^\n]/g, " "));

  // Kotlin separates entries from members with `;`; Swift declares members
  // after the cases, so cut at the first `func`/`var`/`init`.
  if (language === "kotlin") {
    const semicolon = body.indexOf(";");
    if (semicolon !== -1) body = body.slice(0, semicolon);
  }

  const values = [];

  if (language === "swift") {
    for (const match of body.matchAll(/\bcase\s+([^\n]+)/g)) {
      for (const part of splitTopLevel(match[1])) {
        const name = part
          .trim()
          .replace(/^`|`$/g, "")
          .match(/^([a-zA-Z][a-zA-Z0-9]*)/);
        if (name) values.push(name[1]);
      }
    }
    return values;
  }

  for (const part of splitTopLevel(body)) {
    const cleaned = withoutAnnotations(part.trim());
    if (!cleaned) continue;
    // Stop at the first non-entry member (a nested declaration).
    if (/^(companion|fun|val|var|override|\/\/)/.test(cleaned)) continue;
    const name = cleaned.match(/^([A-Z][A-Za-z0-9_]*)/);
    if (name) values.push(name[1]);
  }

  return values;
}

/**
 * A Kotlin entry without the annotations before it: a deprecated one is still
 * an entry, and was reported as missing. An argument may be a string that
 * holds brackets.
 */
function withoutAnnotations(entry) {
  const annotation =
    /^@[\w.:]+\s*(?:\((?:"(?:\\.|[^"\\])*"|[^()"]|\((?:"(?:\\.|[^"\\])*"|[^()"])*\))*\)\s*)?/;
  let rest = entry;
  while (annotation.test(rest)) rest = rest.replace(annotation, "");
  return rest;
}

/** Split on commas that are not inside (), [], {}, or a string. */
function splitTopLevel(text) {
  const parts = [];
  let depth = 0;
  let quote = null;
  let current = "";

  for (const char of text) {
    if (quote) {
      current += char;
      if (char === quote) quote = null;
      continue;
    }
    if (char === '"' || char === "'") {
      quote = char;
      current += char;
      continue;
    }
    if ("([{".includes(char)) depth += 1;
    if (")]}".includes(char)) depth -= 1;
    if (char === "," && depth === 0) {
      parts.push(current);
      current = "";
      continue;
    }
    current += char;
  }
  parts.push(current);
  return parts;
}

/**
 * Every enum declared anywhere in a native package, keyed by name.
 *
 * A component often types an axis with an enum owned by another component —
 * MapControlsGroup takes a `KozmosMapControlButtonPresentation`. Scanning only
 * the component's own declarations reports those axes as missing.
 */
function collectPackageEnums(rootDir, extension, enumPattern, language) {
  const enums = {};

  const walk = (dir) => {
    for (const entry of readDirSafe(dir)) {
      const full = path.join(dir, entry.name);
      if (entry.isDirectory()) {
        walk(full);
        continue;
      }
      if (!entry.name.endsWith(extension)) continue;
      const source = readIfExists(full);
      if (source === null) continue;
      for (const match of source.matchAll(enumPattern)) {
        const block = braceBlock(source, match.index + match[0].length - 1);
        if (!block) continue;
        const values = enumBodyValues(block, language);
        if (values.length) enums[match[1]] = values;
      }
    }
  };

  walk(rootDir);
  return enums;
}

/** Axes typed by an enum in the component's declaration, e.g. `size: KozmosXSize`. */
function axesFromParameters(files, packageEnums) {
  const axes = {};

  for (const file of files) {
    const source = readIfExists(file);
    if (source === null) continue;
    for (const match of source.matchAll(
      /\b([a-z][a-zA-Z0-9]*)\s*:\s*(Kozmos[A-Za-z0-9]+)/g,
    )) {
      const values = packageEnums[match[2]];
      if (values) axes[match[1]] = values;
    }
  }

  return axes;
}

export function iosAxes(component) {
  const dir = path.join(IOS_DIR, component);
  const files = readDirSafe(dir)
    .filter((entry) => entry.name.endsWith(".swift"))
    .map((entry) => path.join(dir, entry.name));
  if (!files.length) return null;
  const declared = nativeAxes(
    component,
    files,
    /public enum ([A-Za-z0-9]+)[^{]*\{/g,
    "swift",
  );
  const packageEnums = collectPackageEnums(
    // Public shared enums also live in Sources/Utilities and ProductContracts.
    path.dirname(IOS_DIR),
    ".swift",
    /public enum (Kozmos[A-Za-z0-9]+)[^{]*\{/g,
    "swift",
  );
  return { ...axesFromParameters(files, packageEnums), ...declared };
}

function androidAxes(component) {
  const dir = path.join(ANDROID_DIR, component);
  const files = readDirSafe(dir)
    .filter((entry) => entry.name.endsWith(".kt"))
    .map((entry) => path.join(dir, entry.name));
  if (!files.length) return null;
  const declared = nativeAxes(
    component,
    files,
    /enum class ([A-Za-z0-9]+)[^{]*\{/g,
    "kotlin",
  );
  // Public shared enums also live in the product contracts, beside the
  // components, as iOS's do in ProductContracts: AIMessage's status and
  // AIInputBar's voice state are typed by KozmosAIMessageStatus and
  // KozmosAIVoiceState there.
  const packageEnums = {
    ...collectPackageEnums(
      path.join(path.dirname(ANDROID_DIR), "contracts"),
      ".kt",
      /enum class (Kozmos[A-Za-z0-9]+)[^{]*\{/g,
      "kotlin",
    ),
    ...collectPackageEnums(
      ANDROID_DIR,
      ".kt",
      /enum class (Kozmos[A-Za-z0-9]+)[^{]*\{/g,
      "kotlin",
    ),
  };
  return { ...axesFromParameters(files, packageEnums), ...declared };
}

function figmaAxes() {
  const source = readIfExists(PLUGIN);
  if (!source) return {};

  const arrays = {};
  for (const match of source.matchAll(
    /^const ([A-Z0-9_]+) = \[([^\]]*)\];/gm,
  )) {
    arrays[match[1]] = [...match[2].matchAll(/"([^"]+)"/g)].map((v) => v[1]);
  }

  const start = source.indexOf(
    "function expectedVariantAxesForComponentSetName(",
  );
  if (start === -1) return {};

  // End at the function's own closing brace, not a fixed byte budget. A window
  // silently drops every axis past it, which reads as "component absent from
  // Figma" rather than as a parser limit; the registry has already grown past
  // a third of the old 40,000-char cap.
  const end = source.indexOf("\n}\n", start);
  const region = source.slice(start, end === -1 ? source.length : end);

  const byComponent = {};
  for (const match of region.matchAll(
    /canonicalName === "([A-Za-z]+)"\)\s*\{\s*return \{([\s\S]*?)\};/g,
  )) {
    const component = match[1];
    const axes = {};
    for (const axisMatch of match[2].matchAll(/([A-Za-z]+):\s*([A-Z0-9_]+)/g)) {
      const values = arrays[axisMatch[2]];
      if (values && values.length) axes[axisMatch[1]] = values;
    }
    if (Object.keys(axes).length) byComponent[component] = axes;
  }

  return byComponent;
}

export function compareAxes(component, platform, reference, target) {
  const missingAxes = [];
  const missingValues = [];
  const booleanProps = [];
  const intentional = [];

  for (const [axis, values] of Object.entries(reference)) {
    if (BEHAVIOURAL_AXES.has(axis)) continue;

    if (isBooleanAxis(values)) {
      booleanProps.push(axis);
      continue;
    }

    const decision = INTENTIONAL[`${component}.${axis}`];
    if (decision && decision[platform]) {
      intentional.push(`${axis}: ${decision[platform]}`);
      continue;
    }

    const aliases = (AXIS_ALIASES[normalizeRaw(axis)] || []).filter(
      (alias) =>
        !Object.keys(reference).some(
          (other) => normalizeRaw(other) === normalizeRaw(alias),
        ),
    );
    const acceptable = [axis, ...aliases].map(normalizeRaw);

    // Its own name first: Drawer's placement is an alias of side, and Figma's
    // set has a Side and a Placement of its own.
    const targetAxis =
      Object.keys(target).find(
        (candidate) => normalizeRaw(candidate) === normalizeRaw(axis),
      ) ??
      Object.keys(target).find((candidate) =>
        acceptable.includes(normalizeRaw(candidate)),
      );

    if (!targetAxis) {
      missingAxes.push(`${axis} (${values.join(", ")})`);
      continue;
    }

    const renamed =
      normalizeRaw(targetAxis) !== normalizeRaw(axis)
        ? ` [named "${targetAxis}" here]`
        : "";
    const targetValues = target[targetAxis].map(normalize);
    const absent = values.filter((v) => !targetValues.includes(normalize(v)));
    if (absent.length) {
      missingValues.push(`${axis}${renamed}: ${absent.join(", ")}`);
    }
  }

  // Axes the platform exposes that React does not — usually a Figma-only
  // composition axis (Dialog Content, Drawer Side) rather than a defect.
  const extraAxes = Object.keys(target).filter(
    (candidate) =>
      !Object.keys(reference).some(
        (axis) => normalize(axis) === normalize(candidate),
      ),
  );

  return { missingAxes, missingValues, booleanProps, intentional, extraAxes };
}

/**
 * The document this analysis writes, and the parts of it that are ours.
 *
 * `docs/component-variant-gap-analysis.md` told its readers to regenerate it
 * rather than edit the counts by hand, and nothing ever did: it was written
 * once on 2026-08-24 and still claimed 97 components after the repository had
 * moved past it. The prose around the data is a person's judgement and stays
 * theirs; the data blocks between these markers are this script's, and it
 * rewrites them.
 */
const GAP_DOC = path.join(ROOT, "docs/component-variant-gap-analysis.md");

function markerBlock(id) {
  return {
    open: `<!-- generated:${id} -->`,
    close: `<!-- /generated:${id} -->`,
  };
}

function replaceMarkedBlock(source, id, body) {
  const { open, close } = markerBlock(id);
  const start = source.indexOf(open);
  const end = source.indexOf(close);
  if (start === -1 || end === -1 || end < start) {
    throw new Error(
      `${path.relative(ROOT, GAP_DOC)} has no ${open} … ${close} block. ` +
        "Add the markers around the data this script owns.",
    );
  }
  return (
    source.slice(0, start + open.length) +
    "\n\n" +
    body.trim() +
    "\n\n" +
    source.slice(end)
  );
}

function renderHeadline(rows, withVariants, totals) {
  const pad = (value) => String(value);
  const lines = [
    "| Measure                                    | Result |",
    "| ------------------------------------------ | ------ |",
    `| Components scanned                         | ${pad(rows.length)} |`,
    `| Declaring at least one React variant axis  | ${pad(withVariants.length)} |`,
    `| Variations that are compositional only     | ${pad(rows.length - withVariants.length)} |`,
  ];
  for (const platform of ["ios", "android", "figma", "vue"]) {
    const label =
      platform === "ios"
        ? "iOS"
        : platform === "figma"
          ? "Figma"
          : platform === "vue"
            ? "Vue"
            : "Android";
    lines.push(
      `| Components with variant gaps — ${label.padEnd(10)} | ${totals[platform]}/${withVariants.length} |`,
    );
  }
  const absent = {
    ios: rows.filter((row) => row.ios === "missing").length,
    android: rows.filter((row) => row.android === "missing").length,
    figma: rows.filter((row) => row.figma === "missing").length,
    vue: rows.filter((row) => !row.vue).length,
  };
  lines.push(
    `| Components absent entirely — iOS           | ${absent.ios}/${rows.length} |`,
    `| Components absent entirely — Android       | ${absent.android}/${rows.length} |`,
    `| Components absent entirely — Figma         | ${absent.figma}/${rows.length} |`,
    `| Components absent entirely — Vue           | ${absent.vue}/${rows.length} |`,
  );
  return lines.join("\n");
}

function renderGaps(report) {
  if (!report.length) return "```\nNo variant gaps.\n```";
  const lines = ["```"];
  for (const entry of report) {
    lines.push(entry.component);
    for (const problem of entry.problems) lines.push(`  - ${problem}`);
  }
  lines.push("```");
  return lines.join("\n");
}

function renderAbsent(rows) {
  const lines = [];
  for (const [platform, label] of [
    ["ios", "iOS"],
    ["android", "Android"],
    ["figma", "Figma"],
    ["vue", "Vue"],
  ]) {
    const missing = rows
      .filter((row) =>
        platform === "vue" ? !row.vue : row[platform] === "missing",
      )
      .map((row) => row.component);
    lines.push(`### ${label} — ${missing.length} of ${rows.length}`);
    lines.push("");
    lines.push(missing.length ? missing.join(", ") + "." : "None.");
    lines.push("");
  }
  return lines.join("\n");
}

function renderGeneratedDoc(source, rows, withVariants, report, totals) {
  let next = replaceMarkedBlock(
    source,
    "headline",
    renderHeadline(rows, withVariants, totals),
  );
  next = replaceMarkedBlock(next, "gaps", renderGaps(report));
  next = replaceMarkedBlock(next, "absent", renderAbsent(rows));
  return next;
}

async function main() {
  const figma = figmaAxes();
  // Vue's parts are named exports, not directories: a ported part is
  // `export { KozmosButton } from …` in index.ts, and a bridged one
  // `export const KozmosX = createVueWrapper(…)` in react-bridge/index.ts.
  // Counting directories reports 3/98 and is simply wrong.
  const vueIndex = readIfExists(VUE_INDEX) || "";
  const vueBridge = readIfExists(VUE_BRIDGE) || "";
  // A directory does not always export a component of the same name: the Radio
  // directory exports RadioGroup and RadioGroupItem.
  const VUE_DIRECTORY_ALIASES = { radio: "radiogroup" };

  const vueComponents = new Set(
    [
      ...vueBridge.matchAll(
        /export const Kozmos([A-Za-z0-9]+)\s*=\s*\n?\s*createVueWrapper/g,
      ),
      // Every value a block exports, `export { KozmosAvatar, KozmosAvatarImage }`
      // as well as `export { KozmosTag }`; `export type` blocks and inline
      // `type` names are types, not parts.
      ...[...vueIndex.matchAll(/export\s*\{([^}]*)\}\s*from/g)].flatMap(
        (block) =>
          block[1]
            .split(",")
            .map((name) => name.trim())
            .flatMap((name) => {
              const part = /^Kozmos([A-Za-z0-9]+)$/.exec(name);
              return part ? [part] : [];
            }),
      ),
    ].map((match) => match[1].toLowerCase()),
  );

  const rows = [];

  for (const component of componentNames()) {
    const react = reactAxes(component);
    if (react === null) continue;

    const ios = iosAxes(component);
    const android = androidAxes(component);
    const figmaComponent = figma[component] || null;

    rows.push({
      component,
      react,
      reactAxisCount: Object.keys(react).length,
      ios: ios === null ? "missing" : compareAxes(component, "ios", react, ios),
      android:
        android === null
          ? "missing"
          : compareAxes(component, "android", react, android),
      figma:
        figmaComponent === null
          ? "missing"
          : compareAxes(component, "figma", react, figmaComponent),
      vue: vueComponents.has(
        VUE_DIRECTORY_ALIASES[component.toLowerCase()] ||
          component.toLowerCase(),
      ),
    });
  }

  const json = process.argv.includes("--json");
  if (json) {
    process.stdout.write(`${JSON.stringify(rows, null, 2)}\n`);
    return;
  }

  const withVariants = rows.filter((row) => row.reactAxisCount > 0);
  const report = [];

  for (const row of withVariants) {
    const problems = [];
    for (const platform of ["ios", "android", "figma"]) {
      const result = row[platform];
      if (result === "missing") {
        problems.push(`${platform}: component/set absent`);
        continue;
      }
      if (result.missingAxes.length) {
        problems.push(
          `${platform} missing axes -> ${result.missingAxes.join("; ")}`,
        );
      }
      if (result.missingValues.length) {
        problems.push(
          `${platform} missing values -> ${result.missingValues.join("; ")}`,
        );
      }
    }
    if (!row.vue) problems.push("vue: component absent");
    if (problems.length) report.push({ component: row.component, problems });
  }

  console.log("Variant parity vs React\n");
  console.log(`Components scanned:            ${rows.length}`);
  console.log(`Components declaring variants: ${withVariants.length}`);
  console.log(`Components with gaps:          ${report.length}\n`);

  for (const entry of report) {
    console.log(entry.component);
    for (const problem of entry.problems) console.log(`  - ${problem}`);
  }

  const totals = { ios: 0, android: 0, figma: 0, vue: 0 };
  for (const row of withVariants) {
    for (const platform of ["ios", "android", "figma"]) {
      const result = row[platform];
      if (
        result === "missing" ||
        result.missingAxes.length ||
        result.missingValues.length
      ) {
        totals[platform] += 1;
      }
    }
    if (!row.vue) totals.vue += 1;
  }

  console.log("\nComponents with variant gaps by platform:");
  for (const [platform, count] of Object.entries(totals)) {
    console.log(`  ${platform.padEnd(8)} ${count}/${withVariants.length}`);
  }

  // Figma composition axes with no React prop. These are usually anatomy
  // choices (Dialog Content, Drawer Side) rather than defects, but they are the
  // variations a designer can pick that code cannot currently name.
  const figmaOnly = rows
    .filter((row) => row.figma !== "missing" && row.figma.extraAxes.length)
    .map((row) => ({ component: row.component, axes: row.figma.extraAxes }));

  console.log(
    `\nFigma axes with no React prop (${figmaOnly.length} components):`,
  );
  for (const entry of figmaOnly) {
    console.log(`  ${entry.component}: ${entry.axes.join(", ")}`);
  }

  const noVariants = rows.filter((row) => row.reactAxisCount === 0);
  console.log(
    `\nComponents with no React variant axis at all: ${noVariants.length}/${rows.length}`,
  );
  console.log(
    "  (their variations are compositional and only expressed in Figma)",
  );

  const iosMissing = rows.filter((row) => row.ios === "missing").length;
  const androidMissing = rows.filter((row) => row.android === "missing").length;
  const figmaMissing = rows.filter((row) => row.figma === "missing").length;
  const vueMissing = rows.filter((row) => !row.vue).length;

  console.log("\nComponents absent entirely by platform:");
  console.log(`  ios      ${iosMissing}/${rows.length}`);
  console.log(`  android  ${androidMissing}/${rows.length}`);
  console.log(`  figma    ${figmaMissing}/${rows.length}`);
  console.log(`  vue      ${vueMissing}/${rows.length}`);

  // The document is the point of the analysis, so it is written rather than
  // described. `--write` regenerates the data blocks; a plain run fails when
  // they are stale, which is how a new component gets noticed.
  const current = fs.readFileSync(GAP_DOC, "utf8");
  // Formatted with the repository's own Prettier configuration before it is
  // written or compared. Without this the generator and the pre-commit hook
  // disagree about table padding for ever, and the check calls a freshly
  // written file stale — the same trap #28 closed for the JSON generators.
  const prettierConfig = (await prettier.resolveConfig(GAP_DOC)) || {};
  const regenerated = await prettier.format(
    renderGeneratedDoc(current, rows, withVariants, report, totals),
    { ...prettierConfig, filepath: GAP_DOC },
  );
  const relative = path.relative(ROOT, GAP_DOC);

  if (process.argv.includes("--write")) {
    if (regenerated === current) {
      console.log(`\n${relative} is already current.`);
      return;
    }
    fs.writeFileSync(GAP_DOC, regenerated);
    console.log(`\n${relative} regenerated.`);
    return;
  }

  if (regenerated !== current) {
    console.error(
      `\n${relative} is stale. Run \`pnpm components:variant:write\` and commit it.`,
    );
    process.exitCode = 1;
  }
}

// Only when run, not when a test imports `enumBodyValues`.
if (import.meta.url === pathToFileURL(process.argv[1]).href) await main();
