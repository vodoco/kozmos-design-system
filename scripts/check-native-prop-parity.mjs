#!/usr/bin/env node
/**
 * Native prop parity: every prop a React part takes, SwiftUI and Compose take
 * too, or scripts/native-prop-parity.json says why not.
 *
 * `components:variant:check` compares the enumerated axes only, so a boolean
 * or a string React takes and a native lacks (`disabled`, `readOnly`, `step`,
 * `accept`, `headingLevel`) was invisible until N3's review found Textarea
 * drawing no disabled look on either native (19 Dec 2026).
 *
 *   React    each component export's props, read from the built declarations
 *            (packages/react/dist/index.d.ts and ./dashboard, and the
 *            charts' and the code editor's, packages/charts/dist/index.d.ts
 *            and packages/code-editor/dist/index.d.ts) by the reader
 *            the Claude Design cards use, scripts/skills/claude-design-api.mjs:
 *            what the package publishes, union members and Radix's props
 *            included. A prop the part's own type declares counts wherever it
 *            is declared (Pagination's `aria-label`); of the DOM attributes it
 *            inherits only FORM_ATTRIBUTES count, and, by the element they
 *            come from, ELEMENT_ATTRIBUTES (an <input>'s `type`, `inputMode`,
 *            `autoComplete`, bounds, `value` and `onChange`; a <textarea>'s
 *            `rows`). WEB_ONLY leaves out DOM and React plumbing, each name
 *            with its reason, some for one part alone (`Part.prop`).
 *   SwiftUI  every public type's public inits' labels and public methods,
 *            every public modifier on View (`.kozmosTourStep(open:…)`), and
 *            each public typealias's name for a type, in packages/ios/Sources.
 *   Compose  the parameters of every public function and every public
 *            class's primary constructor (`KozmosMenuItem(text = …)`), in
 *            packages/android/src/main.
 *
 * A native with several inits or overloads takes the union of their
 * parameters: a prop any one takes is taken, though a caller of another
 * cannot pass it. `--json` lists those props (`partialOverloads`).
 *
 * Each export is compared on each platform against `Kozmos<Export>`, or the
 * native the data file's `names` gives it (SwiftUI's Stack, Compose's
 * KozmosContextMenuArea; a list folds a sub-part into its root and the data
 * class it takes, DialogTitle into KozmosDialog). An export with neither is
 * listed in `notCompared`, with the reason (a Radix trigger or portal a
 * native has no counterpart for, a Dashboard module, a missing part citing
 * its open row). Callbacks (`on…`) are compared like any prop.
 *
 * Every React prop a native does not take by the same name needs an entry in
 * scripts/native-prop-parity.json for that platform, of one kind:
 *
 *   idiom    the native takes it its own way, and the entry names how, as one
 *            or more of: `alias`, a parameter or method its signature has
 *            (`text` for `value`, `range` for `min`); `binding`, a SwiftUI
 *            parameter typed `Binding<…>`, which a caller both reads and sets
 *            (so it is the callback too); `environment`, a SwiftUI
 *            environment value the part's own source reads (`isEnabled`,
 *            which `.disabled()` sets); `source`, code in the part's own type
 *            or function body; `via`, `API.parameter` of another public API
 *            that carries it (Accordion's `value` on KozmosAccordionTrigger's
 *            `selection`); or `test`, `<test file>#<test function>`, a test
 *            that proves it, which must exist. The check finds each one.
 *   decided  a decision or a register row says the native differs on
 *            purpose: `decision` (its number) or `row` (GAP-NNN), which the
 *            check finds in the gap register.
 *   gap      real and not built: `row`, an open row of the register.
 *
 * Every entry says `why`. `uncertain` keeps what is still to be ruled about
 * it (a gap that may be web-only, or may want a decision) until the owner
 * rules. `"part": "*"` makes one entry cover every export that misses the prop on
 * that platform: an idiom entry then covers only the exports whose source
 * has its mechanism, so the rest still need an entry of their own.
 * `"platform"` is "ios", "android" or both in a list.
 *
 * It fails on (a) a missing prop with no entry; (b) a stale entry: the
 * native now takes the prop, React no longer has it, or the native no longer
 * has the part; (c) an idiom whose mechanism is not found; (d) a cited row or
 * decision the register does not have, a cited row whose words name neither
 * the part nor the prop, a decision whose defining place (a row whose second
 * cell is "Decision N", a `- **N, …:**` item, or a running `**decision N**`)
 * names neither, or a gap whose row is not open; and (e) an export that is
 * neither compared nor listed in `notCompared`, or a stale `names` or
 * `notCompared` entry.
 *
 * The gap register is the maintainers' own and is not in this repository
 * (scripts/lib/internal-docs.mjs). Where there is none, a fresh clone or CI,
 * (d) is not checked and the check says so; `--require-register` fails
 * instead.
 *
 *   node scripts/check-native-prop-parity.mjs           the check
 *   node scripts/check-native-prop-parity.mjs --raw     every difference, entries ignored
 *   node scripts/check-native-prop-parity.mjs --json    the comparison and its verdicts as JSON
 *   node scripts/check-native-prop-parity.mjs --data <file>   another data file, to try entries out
 *   node scripts/check-native-prop-parity.mjs --require-register   fail when the register is not here
 *
 * React, the charts and the code editor must be built first (`pnpm --filter
 * "@kozmos-ds/react..." build`, and the same for "@kozmos-ds/charts..." and
 * "@kozmos-ds/code-editor..."):
 * CI's web job runs it after Build Web.
 */
import fs from "node:fs";
import path from "node:path";
import { pathToFileURL } from "node:url";
import {
  describeComponent,
  readPublishedApi,
} from "./skills/claude-design-api.mjs";
import {
  kotlinIndex,
  maskSource,
  swiftIndex,
} from "./lib/native-prop-parity.mjs";
import { findRegister } from "./lib/internal-docs.mjs";

const DATA = "scripts/native-prop-parity.json";
const CHARTS = "packages/charts/dist/index.d.ts";
const CODE_EDITOR = "packages/code-editor/dist/index.d.ts";
const REGISTER = "the gap register";
const SOURCES = {
  ios: { root: "packages/ios/Sources", ext: ".swift", language: "swift" },
  android: {
    root: "packages/android/src/main",
    ext: ".kt",
    language: "kotlin",
  },
};
export const PLATFORM_NAMES = { ios: "SwiftUI", android: "Compose" };
const KINDS = new Set(["idiom", "decided", "gap"]);
const MECHANISMS = ["alias", "binding", "environment", "source", "via", "test"];
const FIELDS = new Set([
  "part",
  "prop",
  "platform",
  "kind",
  "why",
  "uncertain",
  "decision",
  "row",
  ...MECHANISMS,
]);

/**
 * The DOM attributes a part inherits from React's element types that count
 * as its own props: a form control's state, which a native control has to
 * draw or say too. Every other inherited attribute (about 260 per element:
 * events, `title`, `tabIndex`, `lang`, …) is the element's, not the part's.
 * `autoFocus` is not here: React's types give it to every element, a <div>
 * as much as an <input>, so inheriting it says nothing of the part (a part
 * that declares its own, as Calendar does, is compared). A prop Kozmos or
 * Radix declares always counts, whatever its name.
 */
export const FORM_ATTRIBUTES = new Set([
  "disabled", // a disabled control's look, and that it takes no input
  "readOnly", // a value shown and focusable, but not editable
  "required", // said by a screen reader with the field's name
  "placeholder", // the words an empty field shows
  "maxLength", // how many characters the field takes
]);

/**
 * What else counts, by the element a part's props inherit from
 * (`React.InputHTMLAttributes<HTMLInputElement>`): an <input>'s keyboard,
 * autofill, bounds and value, and a <textarea>'s height in lines. A native
 * field has each of these to give its keyboard or its box. An attribute that
 * means nothing on one part (`accept` on a text field) is left out by
 * `Part.prop` in WEB_ONLY, with its reason.
 */
export const ELEMENT_ATTRIBUTES = {
  input: new Set([
    "type", // text, email, number, tel, url: the keyboard and the field
    "inputMode", // the on-screen keyboard
    "autoComplete", // the autofill hint
    "enterKeyHint", // the keyboard's action key
    "autoCapitalize", // the keyboard's capitals
    "min",
    "max",
    "step",
    "minLength",
    "pattern",
    "multiple",
    "accept",
    "value",
    "onChange",
  ]),
  textarea: new Set([
    "rows", // the box's height in lines
  ]),
};

/** The element a part's DOM attributes come from, or null. */
export function elementOf(described) {
  const text = `${described.heritage ?? ""} ${described.propsText ?? ""} ${described.ref ?? ""}`;
  if (/\bTextareaHTMLAttributes\b|\bHTMLTextAreaElement\b/.test(text))
    return "textarea";
  if (/\bInputHTMLAttributes\b/.test(text)) return "input";
  return null;
}

/**
 * Props whose meaning is DOM, CSS or React plumbing, left out of the
 * comparison on every platform. Nothing here has a visible, behavioural or
 * accessibility effect a native could match: a prop that has one is
 * recorded in the data file instead, as an idiom, a decision or a gap.
 * A key `Part.prop` leaves out one part's prop only: a plumbing name another
 * part means more by (RadioGroup's `name`, not Icon's), or an inherited
 * attribute the part's own field does not read or sets itself
 * (INPUT_ATTRIBUTES_LEFT_OUT, below). webOnlyReason adds the names left out
 * by rule.
 */
export const WEB_ONLY = {
  children:
    "React's composition: a native part takes its content as a @ViewBuilder or @Composable slot, or as data, which are compared under their own names",
  className: "a CSS class on the root element",
  style: "inline CSS on the root element",
  asChild:
    "Radix's Slot: the part's behaviour rendered onto the caller's element instead of its own",
  ref: "React's handle to the DOM node",
  key: "React's reconciliation key",
  forceMount:
    "Radix's mount control: keeps closed content in the DOM so a React animation library can animate it out",
  viewportProps: "props spread onto ScrollArea's viewport <div>",
  portalContainer: "the DOM node a portalled menu is rendered into",
  // DOM ids, given so the part's elements can point at each other with
  // aria-labelledby and aria-describedby, or kept stable between the server
  // and the browser. A native view is named by its accessibility modifiers.
  idPrefix:
    "a DOM id prefix the result's elements are numbered from, stable between server and browser",
  inputId: "the DOM id of the inner <input>, which the label points at",
  mixedId: "the DOM id of the mixed-value note, which aria-describedby lists",
  helperId: "the DOM id of the helper text, which aria-describedby lists",
  errorId: "the DOM id of the error message, which aria-describedby lists",
  descriptionId: "the DOM id of the description, which aria-describedby lists",
  countId: "the DOM id of the character count, which aria-describedby lists",
  titleId: "the DOM id of the panel's title, which aria-labelledby points at",
  overscan:
    "how many rows the web's virtualiser draws past each edge, a performance setting with nothing seen or heard: a LazyVStack or a LazyColumn decides its own prefetch",
  // One part's prop, named `Part.prop`, where the same name means more on
  // other parts.
  "RadioGroup.name":
    "the form field's name, the key a <form> submits the group's value under",
  "Select.name":
    "the form field's name, the key a <form> submits the hidden <select>'s value under",
  "Slider.name":
    "the form field's name, the key a <form> submits the slider's value under",
  "Select.form":
    "the id of the <form> element the hidden <select> belongs to from outside it",
  "Slider.form":
    "the id of the <form> element the slider's hidden inputs belong to from outside it",
  "Select.autoComplete":
    "the browser's autofill hint for the hidden native <select> Radix renders, which only a <form> reads",
  "ColorPicker.onChange":
    "the DOM change event of the hex field's <input>; the part's value callback is onValueChange",
  "DatePicker.placeholder":
    'an <input type="date"> attribute that does nothing: HTML gives a date field no placeholder',
  "DatePicker.maxLength":
    'an <input type="date"> attribute that does nothing: HTML applies maxlength only to text fields',
  "DateRangePicker.startPlaceholder":
    'an <input type="date"> attribute that does nothing: HTML gives a date field no placeholder',
  "DateRangePicker.endPlaceholder":
    'an <input type="date"> attribute that does nothing: HTML gives a date field no placeholder',
  "DateRangePicker.startName": "the start field's form name, as `name`",
  "DateRangePicker.endName": "the end field's form name, as `name`",
  "TimePicker.placeholder":
    'an <input type="time"> attribute that does nothing: HTML gives a time field no placeholder',
  "TimePicker.maxLength":
    'an <input type="time"> attribute that does nothing: HTML applies maxlength only to text fields',
  "LocationPin.resultId":
    "the DOM id of the result the pin controls, which aria-controls points at",
  "ThemeProvider.defaultSystemTheme":
    "the system appearance assumed for the server render and the first hydration, before the browser can be read; a native app reads the system's appearance from its first frame",
  "DesignConfigProvider.defaultSystemTheme":
    "the system appearance assumed for the server render and the first hydration, before the browser can be read; a native app reads the system's appearance from its first frame",
  "ToastProvider.announcerContainer":
    "the DOM node the toasts' live region is rendered into; VoiceOver and TalkBack are told a toast by the platform's announcement",
  "SearchBar.variant":
    "CSS positioning alone: floating and inline differ only by `relative` on a box that is already full width, so nothing draws differently (components:variant:check says the same)",
};

// The <input> attributes ELEMENT_ATTRIBUTES counts that mean nothing on one
// part, by attribute: the parts, and why. Each becomes a `Part.prop` entry
// of WEB_ONLY.
const INPUT_PARTS = [
  "ColorPicker",
  "Combobox",
  "DatePicker",
  "Input",
  "NumberInput",
  "PasswordInput",
  "Search",
  "SearchBar",
  "TimePicker",
];
const TEXT_PARTS = [
  "ColorPicker",
  "Combobox",
  "Input",
  "PasswordInput",
  "Search",
  "SearchBar",
];
const INPUT_ATTRIBUTES_LEFT_OUT = [
  [
    ["accept", "multiple"],
    INPUT_PARTS,
    "read by a file field (`accept`, `multiple`) or an e-mail field's list (`multiple`): the part's own field is neither, and Kozmos's file picker, FileUpload, takes both as props of its own",
  ],
  [
    ["minLength", "pattern"],
    INPUT_PARTS,
    "HTML constraint validation, which the browser checks only when a <form> is submitted, in its own bubble: a native has no form to submit, and a product checks the value itself and passes `error`",
  ],
  [
    ["min", "max", "step"],
    TEXT_PARTS,
    "read only by a number, range, date or time field: the part's field is text, and NumberInput, Slider, DatePicker and TimePicker take bounds on every platform",
  ],
  [
    ["step"],
    ["DatePicker"],
    "the days a typed date may step by, which the browser's validation checks: Kozmos's calendar offers every day on every platform",
  ],
  [
    ["inputMode", "enterKeyHint", "autoCapitalize", "autoComplete"],
    ["DatePicker", "TimePicker"],
    "the keyboard and autofill of a typed field: the natives' date and time fields are chosen from a panel, never typed",
  ],
  [
    ["inputMode", "enterKeyHint", "autoCapitalize", "autoComplete"],
    ["ColorPicker"],
    'the hex field\'s keyboard, which ColorPicker sets itself (`inputMode="text"`, `autoCapitalize="characters"`), and a colour has no autofill',
  ],
  [
    ["type"],
    ["Combobox"],
    "the combobox's field filters its options as typed: it is text, whatever is chosen",
  ],
  [
    ["autoComplete"],
    ["Combobox"],
    "Combobox sets it `off`: its own options take the place of the browser's autofill",
  ],
  [
    ["type"],
    ["Search", "SearchBar"],
    'the field is `type="search"`, the part\'s own: another type makes it another field (Input)',
  ],
  [
    ["autoCapitalize", "autoComplete"],
    ["NumberInput"],
    "a number has no capitals, and no autofill a product would give it",
  ],
  [
    ["onChange"],
    ["NumberInput"],
    "the DOM change event of the <input>; the part's value callback is onValueChange",
  ],
];
for (const [props, parts, reason] of INPUT_ATTRIBUTES_LEFT_OUT)
  for (const part of parts)
    for (const prop of props) WEB_ONLY[`${part}.${prop}`] ??= reason;

/**
 * Names left out by rule, each with its reason. `default<X>` is left out
 * only where the part also takes `<x>`: an uncontrolled twin seeds the
 * state the controlled prop sets, and a native's binding is that prop.
 */
export function webOnlyReason(prop, props, part) {
  if (Object.hasOwn(WEB_ONLY, prop)) return WEB_ONLY[prop];
  if (part && Object.hasOwn(WEB_ONLY, `${part}.${prop}`))
    return WEB_ONLY[`${part}.${prop}`];
  if (/^data-/.test(prop)) return "a data attribute on the DOM element";
  if (/ClassName$/.test(prop))
    return "a CSS class on one of the part's elements";
  if (/Ref$/.test(prop)) return "a React ref to one of the part's DOM nodes";
  const twin = prop.match(/^default([A-Z]\w*)$/);
  if (twin) {
    const controlled = twin[1][0].toLowerCase() + twin[1].slice(1);
    if (props.has(controlled))
      return `the uncontrolled twin of \`${controlled}\`: it seeds the state \`${controlled}\` sets`;
  }
  return null;
}

// ---- React -----------------------------------------------------------------

/**
 * Each component export's props, as the comparison counts them (`props`),
 * and those WEB_ONLY leaves out (`webOnly`, with the reason): React's own
 * package's, and the charts' and the code editor's, each a package of its own.
 */
export function reactSurface(root) {
  const surface = new Map();
  const own = [CHARTS, CODE_EDITOR].map((declarations) => {
    const file = path.join(root, declarations);
    if (!fs.existsSync(file))
      throw new Error(
        `${declarations} is missing: run \`pnpm --filter "@kozmos-ds/${declarations.split("/")[1]}..." build\` first.`,
      );
    return file;
  });
  addSurface(surface, readPublishedApi(root));
  for (const declarations of own)
    addSurface(surface, readPublishedApi(root, { declarations }));
  return surface;
}

function addSurface(surface, api) {
  for (const entry of api.entries.values()) {
    if (!entry.component || surface.has(entry.name)) continue;
    const described = describeComponent(api, entry.name);
    const props = new Map();
    for (const prop of described.props)
      props.set(prop.name, { origin: prop.origin });
    const element = ELEMENT_ATTRIBUTES[elementOf(described)] ?? new Set();
    for (const name of described.summarised.react)
      if ((FORM_ATTRIBUTES.has(name) || element.has(name)) && !props.has(name))
        props.set(name, { origin: "dom" });
    const names = new Set(props.keys());
    const counted = new Map();
    const webOnly = new Map();
    for (const [name, info] of props) {
      const reason = webOnlyReason(name, names, entry.name);
      if (reason) webOnly.set(name, reason);
      else counted.set(name, info);
    }
    surface.set(entry.name, { props: counted, webOnly });
  }
}

// ---- the natives -------------------------------------------------------------

function walk(dir, ext, out = []) {
  if (!fs.existsSync(dir)) return out;
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) walk(full, ext, out);
    else if (entry.name.endsWith(ext) && !entry.name.includes(".figma."))
      out.push(full);
  }
  return out;
}

const emptyNative = () => ({
  declared: false,
  keys: new Map(), // what a caller writes → { at, type }
  files: new Set(),
  environment: new Set(),
  // The part's own declaration: its type's body and its extensions' on
  // SwiftUI, its functions' bodies on Compose. A `source` mechanism is
  // looked for here, not elsewhere in the file.
  bodies: [],
  // Each init's or overload's keys, to list the props only some of them take.
  signatures: [],
});

function addSignature(native, at, parameters) {
  const keys = [];
  for (const parameter of parameters) {
    keys.push(parameter.key);
    if (!native.keys.has(parameter.key))
      native.keys.set(parameter.key, { at, type: parameter.type });
  }
  native.signatures.push({ at, keys });
}

const TESTS = {
  ios: ["packages/ios/Tests"],
  android: ["packages/android/src/test", "packages/android/src/androidTest"],
};

/** The test functions each test file declares, by the file's path. */
function testIndex(root) {
  const tests = new Map();
  for (const [platform, roots] of Object.entries(TESTS))
    for (const dir of roots)
      for (const file of walk(path.join(root, dir), SOURCES[platform].ext)) {
        const code = maskSource(
          fs.readFileSync(file, "utf8"),
          SOURCES[platform].language,
        );
        const names = new Set();
        for (const m of code.matchAll(
          /\bfunc?\s+(?:`([^`]+)`|([A-Za-z_]\w*))\s*\(/g,
        ))
          names.add(m[1] ?? m[2]);
        tests.set(path.relative(root, file), names);
      }
  return tests;
}

/**
 * Each platform's public APIs, by the name a caller writes: what a caller
 * passes (`keys`, each with where it is declared and its type), the files
 * that declare or extend it, its own declaration's code with comments and
 * strings blanked (for a `source` mechanism), and, on SwiftUI, the
 * environment values it reads.
 *
 *   SwiftUI  every public type, by its name (and each public typealias's
 *            name for it), with its public inits' labels and its public
 *            methods; and every public modifier `extension View` declares
 *            (`.kozmosTourStep(open:target:…)`), by its name.
 *   Compose  every public function, by its name, overloads unioned, and
 *            every public class's primary constructor (a data class a
 *            caller builds, `KozmosMenuItem(label = …)`).
 *
 * The keys of several inits or overloads are their union: a prop any one of
 * them takes is taken. `signatures` keeps each one's keys, and `--json`
 * lists the props only some of them take.
 */
export function nativeSurface(root) {
  const surface = { ios: new Map(), android: new Map() };
  const read = (file, language) => {
    const source = fs.readFileSync(file, "utf8");
    return { source, code: maskSource(source, language) };
  };
  const swift = [];
  for (const file of walk(path.join(root, SOURCES.ios.root), ".swift")) {
    const { source, code } = read(file, "swift");
    swift.push({
      relative: path.relative(root, file),
      code,
      index: swiftIndex(source),
    });
  }
  // A type is in the surface when any file declares it publicly, or gives it
  // a public init or method; then every file's body of it is its own.
  const known = new Set();
  for (const { index } of swift)
    for (const [type, found] of index)
      if (
        type !== "View" &&
        (found.declared || found.inits.length || found.methods.length)
      )
        known.add(type);
  for (const { relative, code, index } of swift) {
    for (const [type, found] of index) {
      if (!known.has(type)) continue;
      if (!surface.ios.has(type)) surface.ios.set(type, emptyNative());
      const native = surface.ios.get(type);
      native.declared ||= found.declared;
      native.files.add(relative);
      for (const [start, end] of found.spans)
        native.bodies.push({ file: relative, code, start, end });
      // The file's private views draw a part this file declares or gives
      // public members; an extension elsewhere borrows no reads of its file.
      if (found.declared || found.inits.length || found.methods.length)
        for (const key of index.helpers) native.environment.add(key);
      for (const key of found.environment) native.environment.add(key);
      for (const init of found.inits)
        addSignature(native, `${relative}:${init.line}`, init.parameters);
      for (const method of found.methods) {
        const at = `${relative}:${method.line}`;
        if (!native.keys.has(method.name))
          native.keys.set(method.name, { at, type: "method" });
        // A modifier's own labels, as `media.label`: what an alias may name.
        for (const parameter of method.parameters ?? [])
          if (!native.keys.has(`${method.name}.${parameter.key}`))
            native.keys.set(`${method.name}.${parameter.key}`, {
              at,
              type: parameter.type,
            });
      }
    }
    for (const [name, overloads] of index.functions) {
      if (!surface.ios.has(name)) surface.ios.set(name, emptyNative());
      const native = surface.ios.get(name);
      native.declared = true;
      native.files.add(relative);
      for (const overload of overloads) {
        native.bodies.push({
          file: relative,
          code,
          start: overload.span[0],
          end: overload.span[1],
        });
        addSignature(
          native,
          `${relative}:${overload.line}`,
          overload.parameters,
        );
      }
    }
  }
  for (const { index } of swift)
    for (const [alias, target] of index.aliases)
      if (surface.ios.has(target) && !surface.ios.has(alias))
        surface.ios.set(alias, surface.ios.get(target));
  for (const file of walk(path.join(root, SOURCES.android.root), ".kt")) {
    const { source, code } = read(file, "kotlin");
    const relative = path.relative(root, file);
    for (const [name, overloads] of kotlinIndex(source)) {
      if (!surface.android.has(name)) surface.android.set(name, emptyNative());
      const native = surface.android.get(name);
      native.declared = true;
      native.files.add(relative);
      for (const overload of overloads) {
        native.bodies.push({
          file: relative,
          code,
          start: overload.span[0],
          end: overload.span[1],
        });
        addSignature(
          native,
          `${relative}:${overload.line}`,
          overload.parameters,
        );
      }
    }
  }
  surface.tests = testIndex(root);
  return surface;
}

/** The props some of a native's inits or overloads take and others do not. */
export function partialKeys(native) {
  if (native.signatures.length < 2) return [];
  return [...native.keys.keys()].filter(
    (key) => !native.signatures.every((s) => s.keys.includes(key)),
  );
}

// ---- the register ------------------------------------------------------------

/** A Markdown table row's cells: split at each `|` not escaped as `\|`. */
export function tableCells(line) {
  const cells = [];
  let current = "";
  const body = line.trim().replace(/^\|/, "").replace(/\|$/, "");
  for (let i = 0; i < body.length; i += 1) {
    if (body[i] === "\\" && body[i + 1] === "|") {
      current += "\\|";
      i += 1;
    } else if (body[i] === "|") {
      cells.push(current.trim());
      current = "";
    } else current += body[i];
  }
  cells.push(current.trim());
  return cells;
}

/**
 * The register's rows and decisions. A row is open when its table has a
 * "Repository reconciliation" column and that cell begins "Open": the
 * register's word for a gap recorded and not built. Each row keeps its whole
 * line as `text`.
 *
 * A decision is a number the register mentions as one ("decision 82",
 * "decisions 250 to 256", "decisions 233 to 235 and 237"), and it is
 * defined where the register records what it rules: `definitions` holds
 * that text, from any of three places.
 *
 *   - a row whose second cell is "Decision N" (GAP-387, "Decision 259");
 *   - a list item `- **N, title (date):** …` or `- **N:** …`, with the
 *     lines indented under it;
 *   - running text `**decision N**: …`, up to the next bold decision or the
 *     paragraph's end.
 */
export function readRegister(text) {
  const rows = new Map();
  const definitions = new Map();
  const define = (n, words) => {
    if (!definitions.has(n)) definitions.set(n, []);
    definitions.get(n).push(words);
  };
  let header = null;
  for (const line of text.split("\n")) {
    if (!line.startsWith("|")) {
      header = null;
      continue;
    }
    const cells = tableCells(line);
    if (/^:?-{3,}/.test(cells[0])) continue;
    const id = cells[0].match(/^(GAP-\d{3})$/);
    if (!id) {
      header = cells;
      continue;
    }
    const column = header ? header.indexOf("Repository reconciliation") : -1;
    const status = column === -1 ? null : (cells[column] ?? null);
    const row = rows.get(id[1]) ?? { status: null, text: "" };
    if (row.status === null && status !== null) row.status = status;
    row.text += `${line}\n`;
    rows.set(id[1], row);
    const decision = (cells[1] ?? "").match(/^Decision (\d+)$/);
    if (decision) define(Number(decision[1]), line);
  }
  const decisions = new Set();
  const addRange = (a, b) => {
    for (let n = Number(a); n <= Number(b) && n - Number(a) < 100; n += 1)
      decisions.add(n);
  };
  for (const m of text.matchAll(
    /\b[Dd]ecisions?\s+((?:\d+(?:\s*(?:–|-|to)\s*\d+)?(?:,\s*|\s+and\s+)?)+)/g,
  ))
    for (const part of m[1].matchAll(/(\d+)(?:\s*(?:–|-|to)\s*(\d+))?/g))
      if (part[2]) addRange(part[1], part[2]);
      else decisions.add(Number(part[1]));
  const lines = text.split("\n");
  lines.forEach((line, i) => {
    const item = line.match(/^(\s*)- \*\*(\d+)[,:]/);
    if (!item) return;
    const n = Number(item[2]);
    decisions.add(n);
    const words = [line];
    for (let j = i + 1; j < lines.length; j += 1) {
      const indent = lines[j].match(/^\s*/)[0].length;
      if (!lines[j].trim() || indent <= item[1].length) break;
      words.push(lines[j]);
    }
    define(n, words.join("\n"));
  });
  for (const paragraph of text.split(/\n\s*\n/)) {
    const marks = [...paragraph.matchAll(/\*\*[Dd]ecision (\d+)\*\*/g)];
    marks.forEach((m, k) => {
      const until =
        k + 1 < marks.length ? marks[k + 1].index : paragraph.length;
      define(Number(m[1]), paragraph.slice(m.index, until));
    });
  }
  return { rows, decisions, definitions };
}

/**
 * Whether words name a part or a prop: the name as a word of its own, in
 * code or not (`dir`, ThemeProvider), never inside a longer name.
 */
export function mentions(words, name) {
  const escaped = name.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  return new RegExp(`(?<![\\w-])${escaped}(?![\\w-])`).test(words);
}

export const isOpen = (row) => /^Open\b/.test(row?.status ?? "");

// ---- the comparison ------------------------------------------------------------

/**
 * The native names an export is compared against on a platform: the data
 * file's `names` entry (one name, or a list whose signatures are read as
 * one: a sub-part folded into its root and the data class it takes), else
 * `Kozmos<Export>`.
 */
export function nativeNames(data, exportName, platform) {
  const named = data?.names?.[platform]?.[exportName];
  return named === undefined ? [`Kozmos${exportName}`] : [named].flat();
}

/** One native, or several read as one, for an export on a platform. */
export function nativeFor(natives, data, exportName, platform) {
  const names = nativeNames(data, exportName, platform);
  const found = names.map((name) => natives[platform].get(name));
  if (found.some((native) => !native?.declared)) return null;
  if (found.length === 1) return { ...found[0], names };
  const merged = {
    declared: true,
    names,
    keys: new Map(),
    files: new Set(),
    environment: new Set(),
    bodies: [],
    signatures: [],
  };
  for (const native of found) {
    for (const [key, at] of native.keys)
      if (!merged.keys.has(key)) merged.keys.set(key, at);
    for (const file of native.files) merged.files.add(file);
    for (const key of native.environment) merged.environment.add(key);
    merged.bodies.push(...native.bodies);
    merged.signatures.push(...native.signatures);
  }
  return merged;
}

const nativeLabel = (native) => native.names.join(" + ");

/**
 * Every React prop a native does not take by the same name, and every
 * export a platform neither compares nor lists in `notCompared`.
 */
export function differences(react, natives, data = {}) {
  const out = [];
  const compared = { ios: [], android: [] };
  const notCompared = { ios: [], android: [] };
  const unaccounted = [];
  const webOnly = { ios: 0, android: 0 };
  for (const [exportName, surface] of react) {
    for (const platform of ["ios", "android"]) {
      const native = nativeFor(natives, data, exportName, platform);
      const listed = data?.notCompared?.[platform]?.[exportName];
      if (!native) {
        if (listed !== undefined) notCompared[platform].push(exportName);
        else unaccounted.push({ part: exportName, platform });
        continue;
      }
      compared[platform].push(exportName);
      for (const [prop, info] of surface.props)
        if (!native.keys.has(prop))
          out.push({
            part: exportName,
            prop,
            platform,
            origin: info.origin,
            native: nativeLabel(native),
          });
      for (const prop of surface.webOnly.keys())
        if (!native.keys.has(prop)) webOnly[platform] += 1;
    }
  }
  return { differences: out, compared, notCompared, unaccounted, webOnly };
}

const where = (part, prop, platform) =>
  `${part}.${prop} on ${PLATFORM_NAMES[platform]}`;

/**
 * Whether an idiom's mechanism is in the native's source; null when it is,
 * else what is missing. `natives` is the whole surface, for `via` (another
 * public API's signature) and `test` (a test file's functions).
 */
export function mechanismMissing(entry, native, platform, natives) {
  const missing = [];
  if (entry.alias !== undefined && !native.keys.has(entry.alias))
    missing.push(`its signature has no \`${entry.alias}\``);
  if (entry.binding !== undefined) {
    const found = native.keys.get(entry.binding);
    if (platform !== "ios")
      missing.push(
        "`binding` is SwiftUI's: Compose takes a value and its callback",
      );
    else if (!found) missing.push(`its signature has no \`${entry.binding}\``);
    else if (!/^Binding\s*</.test(found.type))
      missing.push(
        `\`${entry.binding}\` is \`${found.type}\`, not a Binding a caller sets`,
      );
  }
  if (entry.environment !== undefined) {
    if (platform !== "ios")
      missing.push(
        "`environment` is SwiftUI's: Compose has no environment read to find",
      );
    else if (!native.environment.has(entry.environment))
      missing.push(
        `its source reads no \`@Environment(\\.${entry.environment})\``,
      );
  }
  if (
    entry.source !== undefined &&
    !native.bodies.some((body) =>
      body.code.slice(body.start, body.end).includes(entry.source),
    )
  )
    missing.push(
      `its own declaration (${[...new Set(native.bodies.map((b) => b.file))].join(", ")}) holds no \`${entry.source}\``,
    );
  if (entry.via !== undefined) {
    const dot = entry.via.lastIndexOf(".");
    const api = entry.via.slice(0, dot);
    const key = entry.via.slice(dot + 1);
    const other = dot > 0 ? natives?.[platform]?.get(api) : null;
    if (dot <= 0 || !key)
      missing.push(
        "`via` is `API.parameter`, another public API and what it takes",
      );
    else if (!other?.declared)
      missing.push(`${PLATFORM_NAMES[platform]} declares no public \`${api}\``);
    else if (native.names?.includes(api))
      missing.push(
        `\`${api}\` is the part's own API: name the parameter as \`alias\``,
      );
    else if (!other.keys.has(key))
      missing.push(`\`${api}\` takes no \`${key}\``);
  }
  if (entry.test !== undefined) {
    const [file, test] = entry.test.split("#");
    const functions = natives?.tests?.get(file);
    const prefix = platform === "ios" ? "packages/ios/" : "packages/android/";
    if (!file.startsWith(prefix) || !test)
      missing.push(
        `\`test\` is \`${prefix}…/<file>#<test function>\`, a ${PLATFORM_NAMES[platform]} test`,
      );
    else if (!functions) missing.push(`there is no test file \`${file}\``);
    else if (!functions.has(test))
      missing.push(`\`${file}\` has no test \`${test}\``);
  }
  return missing.length ? missing.join("; ") : null;
}

/** The entries, one per platform each names, with where each came from. */
export function expandEntries(data) {
  const out = [];
  const problems = [];
  (data.entries ?? []).forEach((entry, index) => {
    const label = `${DATA} entry ${index + 1} (${entry.part}.${entry.prop})`;
    const platforms = [entry.platform].flat();
    if (!entry.part || !entry.prop)
      problems.push(`${label}: give it a \`part\` and a \`prop\``);
    if (!platforms.length || platforms.some((p) => !PLATFORM_NAMES[p]))
      problems.push(
        `${label}: \`platform\` is "ios", "android" or both in a list`,
      );
    if (!KINDS.has(entry.kind))
      problems.push(`${label}: \`kind\` is idiom, decided or gap`);
    if (!entry.why) problems.push(`${label}: say \`why\``);
    for (const field of Object.keys(entry))
      if (!FIELDS.has(field))
        problems.push(
          `${label}: \`${field}\` is not a field; an entry takes ${[...FIELDS].join(", ")}`,
        );
    const mechanisms = MECHANISMS.filter((m) => entry[m] !== undefined);
    if (entry.kind === "idiom" && !mechanisms.length)
      problems.push(
        `${label}: an idiom names its mechanism as \`alias\`, \`binding\`, \`environment\`, \`source\`, \`via\` or \`test\`, so the check can find it`,
      );
    if (entry.kind !== "idiom" && mechanisms.length)
      problems.push(`${label}: only an idiom names a mechanism`);
    if (entry.kind === "gap" && !entry.row)
      problems.push(`${label}: a gap cites its open register row as \`row\``);
    if (entry.kind === "decided" && !entry.row && entry.decision === undefined)
      problems.push(
        `${label}: a decided difference cites a \`decision\` number or a register \`row\``,
      );
    if (entry.row !== undefined && !/^GAP-\d{3}$/.test(entry.row))
      problems.push(`${label}: \`row\` is a register id, GAP-NNN`);
    for (const platform of platforms)
      if (PLATFORM_NAMES[platform])
        out.push({ ...entry, platform, index, label });
  });
  return { entries: out, problems };
}

/**
 * The verdict on every difference and every entry. Pure: the tests hand it
 * surfaces of their own.
 */
export function evaluate({ react, natives, data, register }) {
  const {
    differences: found,
    compared,
    notCompared,
    unaccounted,
    webOnly,
  } = differences(react, natives, data);
  const { entries, problems } = expandEntries(data);
  const failures = [...problems];

  // (e) every export is compared on each platform, or listed as not
  // compared with its reason; neither list names what is not there.
  for (const { part, platform } of unaccounted) {
    const targets = nativeNames(data, part, platform);
    const mapped = data?.names?.[platform]?.[part] !== undefined;
    failures.push(
      `${part} on ${PLATFORM_NAMES[platform]}: React exports ${part} and ${PLATFORM_NAMES[platform]} declares no public ${targets.join(" + ")}${mapped ? ` (as ${DATA}'s \`names\` says)` : ""}, so nothing compares its props. Fix: name the native it is compared against in \`names.${platform}\` (a sub-part folds into its root), or list it in \`notCompared.${platform}\` with the reason.`,
    );
  }
  for (const platform of ["ios", "android"]) {
    for (const [part, named] of Object.entries(data?.names?.[platform] ?? {}))
      if (!react.has(part))
        failures.push(
          `names.${platform}.${part}: stale: React has no ${part} export any more. Fix: remove it from ${DATA}.`,
        );
      else if (data?.notCompared?.[platform]?.[part] !== undefined)
        failures.push(
          `${part} on ${PLATFORM_NAMES[platform]}: both named (${[named].flat().join(" + ")}) and listed as not compared. Fix: keep one.`,
        );
    for (const [part, listed] of Object.entries(
      data?.notCompared?.[platform] ?? {},
    )) {
      const why = typeof listed === "string" ? listed : listed?.why;
      if (!react.has(part))
        failures.push(
          `notCompared.${platform}.${part}: stale: React has no ${part} export any more. Fix: remove it from ${DATA}.`,
        );
      else if (compared[platform].includes(part))
        failures.push(
          `notCompared.${platform}.${part}: stale: ${PLATFORM_NAMES[platform]} declares ${nativeNames(data, part, platform).join(" + ")} now, so it is compared. Fix: remove it from \`notCompared\`.`,
        );
      if (!why)
        failures.push(
          `notCompared.${platform}.${part}: say why it is not compared.`,
        );
      const row = typeof listed === "object" ? listed?.row : undefined;
      if (
        register !== null &&
        row !== undefined &&
        !isOpen(register.rows.get(row))
      )
        failures.push(
          `notCompared.${platform}.${part}: cites ${row}, which is not an open row of ${REGISTER}. Fix: cite the open row that records the missing part.`,
        );
    }
  }
  const specific = new Map();
  const wildcard = new Map();
  for (const entry of entries) {
    const key = `${entry.part}\0${entry.prop}\0${entry.platform}`;
    const table = entry.part === "*" ? wildcard : specific;
    if (table.has(key)) {
      failures.push(
        `${entry.label}: ${where(entry.part, entry.prop, entry.platform)} is recorded twice; keep one entry`,
      );
      continue;
    }
    table.set(key, entry);
  }

  // (d) every citation is in the register, and its words name the part or
  // the prop; a gap's row is open; a decision is cited where it is defined.
  // Without a register (null), no citation is checked: `main` says so.
  const named = (words, entry) =>
    (entry.part !== "*" && mentions(words, entry.part)) ||
    mentions(words, entry.prop);
  for (const entry of register === null ? [] : entries) {
    const at = where(entry.part, entry.prop, entry.platform);
    if (entry.row !== undefined && /^GAP-\d{3}$/.test(entry.row)) {
      const row = register.rows.get(entry.row);
      if (!row)
        failures.push(
          `${at}: cites ${entry.row}, which ${REGISTER} has no row for. Fix: add the row, or cite the right one.`,
        );
      else if (entry.kind === "gap" && !isOpen(row))
        failures.push(
          `${at}: is recorded as a gap in ${entry.row}, whose row is no longer open ("${(row.status ?? "no status").slice(0, 60)}…"). Fix: if the native now takes it, the entry goes; if it was ruled out, record it as decided.`,
        );
      else if (!named(row.text, entry))
        failures.push(
          `${at}: cites ${entry.row}, whose row names neither ${entry.part === "*" ? "" : `${entry.part} nor `}\`${entry.prop}\`. Fix: cite the row that records it, or name it in the row.`,
        );
    }
    if (entry.decision !== undefined) {
      const n = Number(entry.decision);
      const defined = register.definitions.get(n);
      if (!defined)
        failures.push(
          register.decisions.has(n)
            ? `${at}: cites decision ${n}, which ${REGISTER} mentions but never defines (no "Decision ${n}" row, no \`- **${n}, …:**\` item, no \`**decision ${n}**\`). Fix: cite the decision that rules it, or define it.`
            : `${at}: cites decision ${n}, which ${REGISTER} does not record. Fix: cite the decision that rules it, or a row.`,
        );
      else if (!defined.some((words) => named(words, entry)))
        failures.push(
          `${at}: cites decision ${n}, whose definition names neither ${entry.part === "*" ? "" : `${entry.part} nor `}\`${entry.prop}\`. Fix: cite the decision that rules it, or name it where decision ${n} is defined.`,
        );
    }
  }

  // (a) and (c): every difference is covered by an entry whose mechanism is
  // in the source.
  const covered = [];
  const usedWildcards = new Set();
  for (const d of found) {
    const native = nativeFor(natives, data, d.part, d.platform);
    const at = where(d.part, d.prop, d.platform);
    const own = specific.get(`${d.part}\0${d.prop}\0${d.platform}`);
    if (own) {
      own.used = true;
      if (own.kind === "idiom") {
        const missing = mechanismMissing(own, native, d.platform, natives);
        if (missing) {
          failures.push(
            `${at}: recorded as an idiom, but ${missing} (${nativeLabel(native)}, ${[...native.files].join(", ")}). Fix: build the mechanism, or record it as a gap with its register row.`,
          );
          continue;
        }
      }
      covered.push({ ...d, kind: own.kind, entry: own });
      continue;
    }
    const general = wildcard.get(`*\0${d.prop}\0${d.platform}`);
    if (
      general &&
      (general.kind !== "idiom" ||
        !mechanismMissing(general, native, d.platform, natives))
    ) {
      usedWildcards.add(general);
      covered.push({ ...d, kind: general.kind, entry: general });
      continue;
    }
    failures.push(
      `${at}: React's ${d.part} takes \`${d.prop}\` and ${d.native} does not${general ? ` (the "*" ${general.kind} entry does not cover it: ${mechanismMissing(general, native, d.platform, natives)})` : ""}. Fix: give ${d.native} \`${d.prop}\`, or record it in ${DATA} as an idiom, a decided difference or a gap.`,
    );
  }

  // (b) stale entries.
  for (const entry of specific.values()) {
    if (entry.used) continue;
    const at = where(entry.part, entry.prop, entry.platform);
    const surface = react.get(entry.part);
    const native = nativeFor(natives, data, entry.part, entry.platform);
    const label = nativeNames(data, entry.part, entry.platform).join(" + ");
    let why;
    if (!surface) why = `React has no ${entry.part} export any more`;
    else if (!surface.props.has(entry.prop))
      why = surface.webOnly.has(entry.prop)
        ? `\`${entry.prop}\` is web-only plumbing now (${surface.webOnly.get(entry.prop)})`
        : `React's ${entry.part} no longer takes \`${entry.prop}\``;
    else if (!native)
      why = `${PLATFORM_NAMES[entry.platform]} no longer declares ${label}`;
    else
      why = `${label} takes \`${entry.prop}\` now (${native.keys.get(entry.prop).at})`;
    failures.push(
      `${at}: stale entry: ${why}. Fix: remove the entry from ${DATA}.`,
    );
  }
  for (const entry of wildcard.values())
    if (!usedWildcards.has(entry))
      failures.push(
        `*.${entry.prop} on ${PLATFORM_NAMES[entry.platform]}: stale entry: no compared part misses \`${entry.prop}\` this way any more. Fix: remove the entry from ${DATA}.`,
      );

  return {
    failures,
    covered,
    differences: found,
    compared,
    notCompared,
    webOnly,
  };
}

function summary(result) {
  const lines = [];
  for (const platform of ["ios", "android"]) {
    const kinds = { idiom: 0, decided: 0, gap: 0 };
    for (const c of result.covered)
      if (c.platform === platform) kinds[c.kind] += 1;
    lines.push(
      `${PLATFORM_NAMES[platform]}: ${result.compared[platform].length} exports compared and ${result.notCompared[platform].length} not, ${result.differences.filter((d) => d.platform === platform).length} props not taken by name: ${kinds.idiom} idiom, ${kinds.decided} decided, ${kinds.gap} gap; ${result.webOnly[platform]} web-only left out`,
    );
  }
  return lines;
}

/**
 * The props some of a compared native's inits or overloads take and others
 * do not: the comparison counts a prop any of them takes.
 */
function partialOverloads(react, natives, data) {
  const out = { ios: {}, android: {} };
  for (const exportName of react.keys())
    for (const platform of ["ios", "android"])
      for (const name of nativeNames(data, exportName, platform)) {
        const native = natives[platform].get(name);
        if (!native?.declared || out[platform][name]) continue;
        const partial = partialKeys(native);
        if (partial.length)
          out[platform][name] = {
            signatures: native.signatures.length,
            props: partial,
          };
      }
  return out;
}

function main() {
  const root = process.cwd();
  const args = new Set(process.argv.slice(2));
  // `--data <file>` reads another data file, for trying entries out.
  const dataAt = process.argv.indexOf("--data");
  const dataFile = path.resolve(
    root,
    dataAt === -1 ? DATA : process.argv[dataAt + 1],
  );
  const data = fs.existsSync(dataFile)
    ? JSON.parse(fs.readFileSync(dataFile, "utf8"))
    : { entries: [] };
  const react = reactSurface(root);
  const natives = nativeSurface(root);
  if (args.has("--raw")) {
    // Every difference, entries ignored; `names` still says what each
    // export is compared against.
    const { differences: found, compared } = differences(react, natives, data);
    for (const d of found)
      console.log(`${d.part}\t${d.platform}\t${d.prop}\t${d.origin}`);
    const by = (p) => found.filter((d) => d.platform === p).length;
    console.log(
      `${found.length} differences: ${by("ios")} SwiftUI over ${compared.ios.length} exports, ${by("android")} Compose over ${compared.android.length}`,
    );
    return;
  }
  const registerFile = findRegister(root);
  if (registerFile === null && args.has("--require-register")) {
    console.error(
      "Native prop parity: the gap register is not on this machine (scripts/lib/internal-docs.mjs), so no cited row or decision can be checked.",
    );
    process.exitCode = 1;
    return;
  }
  const register =
    registerFile === null
      ? null
      : readRegister(fs.readFileSync(registerFile, "utf8"));
  const result = evaluate({ react, natives, data, register });
  if (args.has("--json")) {
    console.log(
      JSON.stringify(
        {
          compared: result.compared,
          notCompared: result.notCompared,
          covered: result.covered.map(({ entry, ...c }) => ({
            ...c,
            row: entry.row,
            decision: entry.decision,
          })),
          partialOverloads: partialOverloads(react, natives, data),
          failures: result.failures,
        },
        null,
        2,
      ),
    );
    return;
  }
  for (const line of summary(result)) console.log(line);
  console.log(
    register === null
      ? "  the gap register is not here, so the rows and decisions the entries cite were NOT checked"
      : `  the rows and decisions the entries cite were checked in ${registerFile}`,
  );
  if (result.failures.length) {
    console.error(
      `\nNative prop parity: ${result.failures.length} failure${result.failures.length === 1 ? "" : "s"}:`,
    );
    for (const failure of result.failures) console.error(`  ${failure}`);
    process.exitCode = 1;
    return;
  }
  console.log(
    "Native prop parity: every React export is compared on SwiftUI and Compose or listed as not compared, and every prop it takes is taken by name or recorded.",
  );
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href)
  main();
