// Renders a parsed Code Connect document the way Figma's Dev Mode does, with
// a stand-in for the `figma` runtime its template is written against.
//
// `figma connect parse` turns each `figma.connect` into a template: plain
// JavaScript that reads the selected layer's properties through
// `figma.currentLayer.__properties__` and returns the snippet through the
// `figma.tsx` (React), `figma.swift` or `figma.kotlin` tag. Figma runs it in
// Dev Mode; no check of ours ever did, so a snippet that does not compile
// reached Dev Mode with every check green (22 Nov 2026: Table's undeclared
// `density`, DescriptionList's unimported IconButton).
//
// A nested instance, a slot or children are drawn by their own documents in
// Figma, with their own imports, so here they render as an empty fragment
// (React) or nothing (native): what is checked is the document's own code.

// Figma's own helpers (isReactComponentArray) take a nested value as an array
// of INSTANCE, SLOT, CODE or ERROR sections; any other type is dropped, which
// hid a required nested `icon` here until 22 Nov.
const NESTED = "INSTANCE";

/** The properties a document's template reads, and each enum's values, as
 * Figma offers them. The parse's valueMapping cannot say: it is JSON, which
 * drops a value mapped to undefined, and two props mapping one property each
 * list their own keys; RouteSetupPanel's State=Incomplete was never rendered
 * for both reasons. So the template is run once with a runtime that records
 * every read, nested ones too (a mapping's values are built as it is read),
 * and what the parse lists is added. */
function readProperties(doc) {
  const enums = new Map();
  const booleans = new Set();
  const addEnum = (name, keys) => {
    const known = enums.get(name) ?? [];
    for (const key of keys) if (!known.includes(key)) known.push(key);
    enums.set(name, known);
  };
  const recorder = runtime({});
  const properties = recorder.currentLayer.__properties__;
  const { enum: readEnum, boolean: readBoolean } = properties;
  properties.enum = (name, mapping) => {
    addEnum(name, Object.keys(mapping ?? {}));
    return readEnum(name, mapping);
  };
  properties.boolean = (name, mapping) => {
    booleans.add(name);
    return readBoolean(name, mapping);
  };
  try {
    templateFunction(doc.template)(recorder);
  } catch {
    // A template that throws is reported where it is rendered.
  }
  const listed = (prop) => {
    if (!prop || typeof prop !== "object") return;
    const name = prop.args?.figmaPropName;
    if (name && prop.kind === "enum" && prop.args.valueMapping)
      addEnum(name, Object.keys(prop.args.valueMapping));
    if (name && prop.kind === "boolean") booleans.add(name);
    Object.values(prop.args?.valueMapping ?? {}).forEach(listed);
    Object.values(prop.args?.props ?? {}).forEach(listed);
  };
  Object.values(doc.templateData?.props ?? {}).forEach(listed);
  return { enums, booleans };
}

/** The assignments a document is rendered at: its first value for every
 * enum and false for every boolean, then each other enum value and each
 * boolean true, one at a time. `variant` pins what the document is for. */
export function assignments(doc) {
  const pinned = doc.variant ?? {};
  const { enums, booleans } = readProperties(doc);
  const base = {};
  for (const [name, keys] of enums)
    base[name] = name in pinned ? pinned[name] : keys[0];
  for (const name of booleans)
    base[name] = name in pinned ? pinned[name] : false;
  const out = [base];
  for (const [name, keys] of enums) {
    if (name in pinned) continue;
    for (const key of keys.slice(1)) out.push({ ...base, [name]: key });
  }
  for (const name of booleans)
    if (!(name in pinned)) out.push({ ...base, [name]: true });
  return out;
}

function sectionText(value) {
  if (value === undefined || value === null) return "";
  if (typeof value === "boolean") return String(value);
  if (Array.isArray(value)) return value.map(sectionText).join("");
  if (typeof value === "object") {
    if (value.type === NESTED || value.type === "SLOT") return value.code;
    if (value.type === "CODE") return value.code;
    if ("$value" in value) {
      if (value.$type === "template-string") return `\`${value.$value}\``;
      return typeof value.$value === "string"
        ? value.$value
        : JSON.stringify(value.$value);
    }
    if (typeof value.code === "string") return value.code;
  }
  return String(value);
}

function tag(strings, ...values) {
  let code = strings[0];
  values.forEach((value, i) => {
    code += sectionText(value) + strings[i + 1];
  });
  return { code };
}

/** The stand-in runtime at one assignment of the layer's properties. */
export function runtime(assignment, { nested = "<></>" } = {}) {
  const placeholder = () => [{ type: NESTED, code: nested }];
  const properties = {
    enum(name, mapping) {
      const keys = Object.keys(mapping);
      const key = name in assignment ? assignment[name] : keys[0];
      return key in mapping ? mapping[key] : mapping[keys[0]];
    },
    boolean(name, mapping) {
      const on = Boolean(assignment[name]);
      if (!mapping) return on;
      return mapping[on ? "true" : "false"];
    },
    string(name) {
      return `${name.replace(/\s*Text$/, "")} words`;
    },
    instance: placeholder,
    children: placeholder,
    slot: placeholder,
    textContent: () => "Words",
    className: () => [],
  };
  // A nested layer (`figma.nestedProps`) answers with the same properties: its
  // own document is not what is checked here.
  const layer = {
    type: "INSTANCE",
    __properties__: properties,
    __find__: () => layer,
    __getPropertyValue__: () => undefined,
  };
  return {
    currentLayer: layer,
    selectedInstance: layer,
    tsx: tag,
    swift: tag,
    kotlin: tag,
    code: tag,
    html: tag,
    value: (v) => v,
    children: placeholder,
    slot: placeholder,
  };
}

/** The template's body as a function of `figma`: its `require('figma')`
 * removed and its `export default` returned. */
export function templateFunction(template) {
  const body = template
    .replace(/^\s*const figma = require\(['"]figma['"]\)\s*$/m, "")
    .replace(/^export default /m, "return ");
  // eslint-disable-next-line no-new-func
  return new Function("figma", body);
}

/** Every distinct snippet a document renders, with the assignment that made it. */
export function renderDocument(doc, options) {
  const run = templateFunction(doc.template);
  const seen = new Map();
  for (const assignment of assignments(doc)) {
    let code;
    try {
      const result = run(runtime(assignment, options));
      code =
        typeof result?.code === "string" ? result.code : sectionText(result);
    } catch (error) {
      code = null;
      if (!seen.has(`error:${error.message}`))
        seen.set(`error:${error.message}`, {
          assignment,
          error: error.message,
        });
      continue;
    }
    if (!seen.has(code)) seen.set(code, { assignment, code });
  }
  return [...seen.values()];
}

const escapeRegExp = (text) => text.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

/** The properties a document maps to false that reach an attribute or its
 * children, where Code Connect 1.4.2 writes nothing for them: its
 * `_fcc_renderReactProp` returns '' for false, and `_fcc_renderReactChildren`
 * nothing. That is harmless for a prop whose default is false and the
 * opposite of the layer for any other: DialogContent's showClose mapped to
 * false (#684) showed a dialog with its close. A bare figma.boolean maps its
 * off to false too. Inside an object or array literal false is written:
 * those are counted as `written`. */
export function falsesInAttributes(doc) {
  const dropped = [];
  let written = 0;
  const template = doc.template ?? "";
  const falses = (prop, path) => {
    if (prop === false) return [path.join(" > ")];
    if (!prop || typeof prop !== "object") return [];
    const name = prop.args?.figmaPropName;
    if (prop.kind === "boolean" && !prop.args?.valueMapping)
      return [[...path, `${name}, a bare figma.boolean`].join(" > ")];
    return Object.entries(prop.args?.valueMapping ?? {}).flatMap(
      ([key, mapped]) => falses(mapped, [...path, `${name}=${key}`]),
    );
  };
  const check = (expression, prop) => {
    const found = falses(prop, []);
    if (!found.length) return;
    const value = escapeRegExp(expression);
    const attributes = [
      ...template.matchAll(
        new RegExp(`_fcc_renderReactProp\\('([^']+)',\\s*${value}\\)`, "g"),
      ),
    ].map((match) => match[1]);
    const children = new RegExp(
      `_fcc_renderReactChildren\\(\\s*${value}\\s*\\)`,
    ).test(template);
    if (!attributes.length && !children) {
      written += found.length;
      return;
    }
    const where = [
      ...new Set(attributes.map((attribute) => `${attribute}={…}`)),
      ...(children ? ["its children"] : []),
    ].join(", ");
    for (const path of found) dropped.push({ expression, path, where });
  };
  for (const [key, prop] of Object.entries(doc.templateData?.props ?? {})) {
    if (prop?.kind === "nested-props")
      for (const [inner, nested] of Object.entries(prop.args?.props ?? {}))
        check(`${key}.${inner}`, nested);
    else check(key, prop);
  }
  return { dropped, written };
}

// The files a configuration names that no parsed document came from. The
// parse leaves out a file it cannot read and still exits 0.
export function unreadFiles(included, docs) {
  const read = docs.map((doc) => doc._codeConnectFilePath ?? "");
  return included.filter(
    (file) => !read.some((from) => from === file || from.endsWith(`/${file}`)),
  );
}
