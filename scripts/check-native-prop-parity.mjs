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
 *            (packages/react/dist/index.d.ts and ./dashboard) by the reader
 *            the Claude Design cards use, scripts/skills/claude-design-api.mjs:
 *            what the package publishes, union members and Radix's props
 *            included. Of the DOM attributes a part inherits only
 *            FORM_ATTRIBUTES count, and WEB_ONLY leaves out DOM and React
 *            plumbing, each name with its reason.
 *   SwiftUI  the argument labels of `Kozmos<Export>`'s public inits and its
 *            public methods, in packages/ios/Sources.
 *   Compose  the parameters of every public `fun Kozmos<Export>(…)`, in
 *            packages/android/src/main.
 *
 * An export is compared on a platform when that platform declares
 * `Kozmos<Export>`; a part a native does not have at all is the completion
 * report's business (docs/status.md), not this one's. Callbacks (`on…`) are
 * compared like any prop.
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
 *            which `.disabled()` sets); or `source`, code its own files hold.
 *            The check finds each one.
 *   decided  a decision or a register row says the native differs on
 *            purpose: `decision` (its number) or `row` (GAP-NNN), which the
 *            check finds in docs/product-design-gap-register.md.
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
 * has the part; (c) an idiom whose mechanism is not in the source; and (d) a
 * cited row or decision the register does not have, or a gap whose row is
 * not open.
 *
 *   node scripts/check-native-prop-parity.mjs           the check
 *   node scripts/check-native-prop-parity.mjs --raw     every difference, entries ignored
 *   node scripts/check-native-prop-parity.mjs --json    the comparison and its verdicts as JSON
 *   node scripts/check-native-prop-parity.mjs --data <file>   another data file, to try entries out
 *
 * React must be built first (`pnpm --filter "@kozmos-ds/react..." build`):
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

const DATA = "scripts/native-prop-parity.json";
const REGISTER = "docs/product-design-gap-register.md";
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
const MECHANISMS = ["alias", "binding", "environment", "source"];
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
 * Props whose meaning is DOM, CSS or React plumbing, left out of the
 * comparison on every platform. Nothing here has a visible, behavioural or
 * accessibility effect a native could match: a prop that has one is
 * recorded in the data file instead, as an idiom, a decision or a gap.
 * A key `Part.prop` leaves out one part's prop only. webOnlyReason adds the
 * names left out by rule.
 */
export const WEB_ONLY = {
  children:
    "React's composition: a native part takes its content as a @ViewBuilder or @Composable slot, or as data, which are compared under their own names",
  className: "a CSS class on the root element",
  style: "inline CSS on the root element",
  id: "the DOM id, which labels and aria-* references point at",
  asChild:
    "Radix's Slot: the part's behaviour rendered onto the caller's element instead of its own",
  ref: "React's handle to the DOM node",
  key: "React's reconciliation key",
  name: "the form field's name, the key a <form> submits its value under",
  form: "the id of the <form> element a control belongs to from outside it",
  autoComplete:
    "the browser's autofill hint for the hidden native <select> Radix renders",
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
  "SearchBar.variant":
    "CSS positioning alone: floating and inline differ only by `relative` on a box that is already full width, so nothing draws differently (components:variant:check says the same)",
};

/**
 * Names left out by rule, each with its reason. `default<X>` is left out
 * only where the part also takes `<x>`: an uncontrolled twin seeds the
 * state the controlled prop sets, and a native's binding is that prop.
 */
export function webOnlyReason(prop, props, part) {
  if (Object.hasOwn(WEB_ONLY, prop)) return WEB_ONLY[prop];
  if (part && Object.hasOwn(WEB_ONLY, `${part}.${prop}`))
    return WEB_ONLY[`${part}.${prop}`];
  if (/^aria-/.test(prop))
    return "an ARIA attribute passed to the DOM: a native names and describes a view with the platform's own accessibility modifiers";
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
 * and those WEB_ONLY leaves out (`webOnly`, with the reason).
 */
export function reactSurface(root) {
  const api = readPublishedApi(root);
  const surface = new Map();
  for (const entry of api.entries.values()) {
    if (!entry.component) continue;
    const described = describeComponent(api, entry.name);
    const props = new Map();
    for (const prop of described.props)
      props.set(prop.name, { origin: prop.origin });
    for (const name of described.summarised.react)
      if (FORM_ATTRIBUTES.has(name) && !props.has(name))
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
  return surface;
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
  code: [],
});

/**
 * Each platform's `Kozmos…` types, by name: what a caller passes (`keys`,
 * each with where it is declared and its type), the files that declare or
 * extend it, their code with comments and strings blanked (for a `source`
 * mechanism), and, on SwiftUI, the environment values it reads.
 */
export function nativeSurface(root) {
  const surface = { ios: new Map(), android: new Map() };
  for (const file of walk(path.join(root, SOURCES.ios.root), ".swift")) {
    const source = fs.readFileSync(file, "utf8");
    const relative = path.relative(root, file);
    const index = swiftIndex(source);
    let code = null;
    for (const [type, found] of index) {
      if (!/^Kozmos/.test(type)) continue;
      if (!found.declared && !found.inits.length && !found.methods.length)
        continue;
      if (!surface.ios.has(type)) surface.ios.set(type, emptyNative());
      const native = surface.ios.get(type);
      native.declared ||= found.declared;
      if (!native.files.has(relative)) {
        native.files.add(relative);
        code ??= maskSource(source, "swift");
        native.code.push(code);
        for (const key of index.helpers) native.environment.add(key);
      }
      for (const key of found.environment) native.environment.add(key);
      for (const init of found.inits)
        for (const parameter of init.parameters)
          if (!native.keys.has(parameter.key))
            native.keys.set(parameter.key, {
              at: `${relative}:${init.line}`,
              type: parameter.type,
            });
      for (const method of found.methods)
        if (!native.keys.has(method.name))
          native.keys.set(method.name, {
            at: `${relative}:${method.line}`,
            type: "method",
          });
    }
  }
  for (const file of walk(path.join(root, SOURCES.android.root), ".kt")) {
    const source = fs.readFileSync(file, "utf8");
    const relative = path.relative(root, file);
    let code = null;
    for (const [name, overloads] of kotlinIndex(source)) {
      if (!/^Kozmos/.test(name)) continue;
      if (!surface.android.has(name)) surface.android.set(name, emptyNative());
      const native = surface.android.get(name);
      native.declared = true;
      if (!native.files.has(relative)) {
        native.files.add(relative);
        code ??= maskSource(source, "kotlin");
        native.code.push(code);
      }
      for (const overload of overloads)
        for (const parameter of overload.parameters)
          if (!native.keys.has(parameter.key))
            native.keys.set(parameter.key, {
              at: `${relative}:${overload.line}`,
              type: parameter.type,
            });
    }
  }
  return surface;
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
 * register's word for a gap recorded and not built. A decision is a number
 * the register records as one: "decision 82", "decisions 250 to 256",
 * "decisions 233 to 235 and 237", or a bullet `- **222, …:**` under a
 * "Decisions …" heading.
 */
export function readRegister(text) {
  const rows = new Map();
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
    const row = rows.get(id[1]) ?? { status: null };
    if (row.status === null && status !== null) row.status = status;
    rows.set(id[1], row);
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
  for (const m of text.matchAll(/^\s*- \*\*(\d+)[,:]/gm))
    decisions.add(Number(m[1]));
  return { rows, decisions };
}

export const isOpen = (row) => /^Open\b/.test(row?.status ?? "");

// ---- the comparison ------------------------------------------------------------

/** Every React prop a native does not take by the same name. */
export function differences(react, natives) {
  const out = [];
  const compared = { ios: [], android: [] };
  const webOnly = { ios: 0, android: 0 };
  for (const [exportName, surface] of react) {
    for (const platform of ["ios", "android"]) {
      const native = natives[platform].get(`Kozmos${exportName}`);
      if (!native?.declared) continue;
      compared[platform].push(exportName);
      for (const [prop, info] of surface.props)
        if (!native.keys.has(prop))
          out.push({ part: exportName, prop, platform, origin: info.origin });
      for (const prop of surface.webOnly.keys())
        if (!native.keys.has(prop)) webOnly[platform] += 1;
    }
  }
  return { differences: out, compared, webOnly };
}

const where = (part, prop, platform) =>
  `${part}.${prop} on ${PLATFORM_NAMES[platform]}`;

/**
 * Whether an idiom's mechanism is in the native's source; null when it is,
 * else what is missing.
 */
export function mechanismMissing(entry, native, platform) {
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
    !native.code.some((code) => code.includes(entry.source))
  )
    missing.push(`its files hold no \`${entry.source}\``);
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
        `${label}: an idiom names its mechanism as \`alias\`, \`binding\`, \`environment\` or \`source\`, so the check can find it`,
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
  const { differences: found, compared, webOnly } = differences(react, natives);
  const { entries, problems } = expandEntries(data);
  const failures = [...problems];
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

  // (d) every citation is in the register; a gap's row is open.
  for (const entry of entries) {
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
    }
    if (
      entry.decision !== undefined &&
      !register.decisions.has(Number(entry.decision))
    )
      failures.push(
        `${at}: cites decision ${entry.decision}, which ${REGISTER} does not record. Fix: cite the decision that rules it, or a row.`,
      );
  }

  // (a) and (c): every difference is covered by an entry whose mechanism is
  // in the source.
  const covered = [];
  const usedWildcards = new Set();
  for (const d of found) {
    const native = natives[d.platform].get(`Kozmos${d.part}`);
    const at = where(d.part, d.prop, d.platform);
    const own = specific.get(`${d.part}\0${d.prop}\0${d.platform}`);
    if (own) {
      own.used = true;
      if (own.kind === "idiom") {
        const missing = mechanismMissing(own, native, d.platform);
        if (missing) {
          failures.push(
            `${at}: recorded as an idiom, but ${missing} (Kozmos${d.part}, ${[...native.files].join(", ")}). Fix: build the mechanism, or record it as a gap with its register row.`,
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
        !mechanismMissing(general, native, d.platform))
    ) {
      usedWildcards.add(general);
      covered.push({ ...d, kind: general.kind, entry: general });
      continue;
    }
    failures.push(
      `${at}: React's ${d.part} takes \`${d.prop}\` and Kozmos${d.part} does not${general ? ` (the "*" ${general.kind} entry does not cover it: ${mechanismMissing(general, native, d.platform)})` : ""}. Fix: give Kozmos${d.part} \`${d.prop}\`, or record it in ${DATA} as an idiom, a decided difference or a gap.`,
    );
  }

  // (b) stale entries.
  for (const entry of specific.values()) {
    if (entry.used) continue;
    const at = where(entry.part, entry.prop, entry.platform);
    const surface = react.get(entry.part);
    const native = natives[entry.platform].get(`Kozmos${entry.part}`);
    let why;
    if (!surface) why = `React has no ${entry.part} export any more`;
    else if (!surface.props.has(entry.prop))
      why = surface.webOnly.has(entry.prop)
        ? `\`${entry.prop}\` is web-only plumbing now (${surface.webOnly.get(entry.prop)})`
        : `React's ${entry.part} no longer takes \`${entry.prop}\``;
    else if (!native?.declared)
      why = `${PLATFORM_NAMES[entry.platform]} no longer declares Kozmos${entry.part}`;
    else
      why = `Kozmos${entry.part} takes \`${entry.prop}\` now (${native.keys.get(entry.prop).at})`;
    failures.push(
      `${at}: stale entry: ${why}. Fix: remove the entry from ${DATA}.`,
    );
  }
  for (const entry of wildcard.values())
    if (!usedWildcards.has(entry))
      failures.push(
        `*.${entry.prop} on ${PLATFORM_NAMES[entry.platform]}: stale entry: no compared part misses \`${entry.prop}\` this way any more. Fix: remove the entry from ${DATA}.`,
      );

  return { failures, covered, differences: found, compared, webOnly };
}

function summary(result) {
  const lines = [];
  for (const platform of ["ios", "android"]) {
    const kinds = { idiom: 0, decided: 0, gap: 0 };
    for (const c of result.covered)
      if (c.platform === platform) kinds[c.kind] += 1;
    lines.push(
      `${PLATFORM_NAMES[platform]}: ${result.compared[platform].length} exports compared, ${result.differences.filter((d) => d.platform === platform).length} props not taken by name: ${kinds.idiom} idiom, ${kinds.decided} decided, ${kinds.gap} gap; ${result.webOnly[platform]} web-only left out`,
    );
  }
  return lines;
}

function main() {
  const root = process.cwd();
  const args = new Set(process.argv.slice(2));
  const react = reactSurface(root);
  const natives = nativeSurface(root);
  if (args.has("--raw")) {
    const { differences: found, compared } = differences(react, natives);
    for (const d of found)
      console.log(`${d.part}\t${d.platform}\t${d.prop}\t${d.origin}`);
    const by = (p) => found.filter((d) => d.platform === p).length;
    console.log(
      `${found.length} differences: ${by("ios")} SwiftUI over ${compared.ios.length} exports, ${by("android")} Compose over ${compared.android.length}`,
    );
    return;
  }
  // `--data <file>` reads another data file, for trying entries out.
  const dataAt = process.argv.indexOf("--data");
  const dataFile = path.resolve(
    root,
    dataAt === -1 ? DATA : process.argv[dataAt + 1],
  );
  const data = fs.existsSync(dataFile)
    ? JSON.parse(fs.readFileSync(dataFile, "utf8"))
    : { entries: [] };
  const register = readRegister(
    fs.readFileSync(path.join(root, REGISTER), "utf8"),
  );
  const result = evaluate({ react, natives, data, register });
  if (args.has("--json")) {
    console.log(
      JSON.stringify(
        {
          compared: result.compared,
          covered: result.covered.map(({ entry, ...c }) => ({
            ...c,
            row: entry.row,
            decision: entry.decision,
          })),
          failures: result.failures,
        },
        null,
        2,
      ),
    );
    return;
  }
  for (const line of summary(result)) console.log(line);
  if (result.failures.length) {
    console.error(
      `\nNative prop parity: ${result.failures.length} failure${result.failures.length === 1 ? "" : "s"}:`,
    );
    for (const failure of result.failures) console.error(`  ${failure}`);
    process.exitCode = 1;
    return;
  }
  console.log(
    "Native prop parity: every React prop is taken by name on SwiftUI and Compose, or recorded.",
  );
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href)
  main();
