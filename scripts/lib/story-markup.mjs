/**
 * The elements a story writes itself, read from its source, so a check over
 * the built Storybook can tell a story's own `<p>` from one a part draws:
 * JSX's `<p className="…">words</p>`, and Vue's `h("p", { class: "…" }, …)`
 * and `template`.
 *
 * Each is its tag, its class as written, and its words, where anything not
 * written out (an expression, an element inside it) may be anything. A class
 * that is not written out is `null`, and matches no element: a check that
 * leaves a story's own markup alone must be able to read which it is.
 */
import fs from "node:fs";
import { createRequire } from "node:module";
import path from "node:path";
import { fileURLToPath } from "node:url";
import ts from "typescript";

const ANY = Symbol("any words");
const squeeze = (text) => text.replace(/\s+/g, "");
const literal = (node) =>
  node && ts.isStringLiteralLike(node) ? node.text : null;

/** The words a child of an element writes: a string, or ANY. */
function jsxWords(child) {
  // An entity (`&amp;`) is read as it is written, so it may be anything.
  if (ts.isJsxText(child)) return child.text.includes("&") ? ANY : child.text;
  if (!ts.isJsxExpression(child)) return ANY;
  return child.expression ? (literal(child.expression) ?? ANY) : "";
}

/** The words of `h`'s children: a string, a list, or a slot that gives one. */
function vueWords(node) {
  if (!node) return [];
  if (ts.isArrowFunction(node) && !ts.isBlock(node.body))
    return vueWords(
      ts.isParenthesizedExpression(node.body)
        ? node.body.expression
        : node.body,
    );
  if (ts.isArrayLiteralExpression(node)) return node.elements.flatMap(vueWords);
  if (ts.isTemplateExpression(node))
    return [
      node.head.text,
      ...node.templateSpans.flatMap((span) => [ANY, span.literal.text]),
    ];
  return [literal(node) ?? ANY];
}

function entry(tag, cls, words) {
  const pattern = words
    .map((word) =>
      word === ANY
        ? "[^]*"
        : squeeze(word).replace(/[.*+?^${}()|[\]\\]/g, "\\$&"),
    )
    .join("");
  return { tag, class: cls, words: new RegExp(`^${pattern}$`) };
}

function jsxClass(attributes) {
  let cls = "";
  for (const attribute of attributes.properties) {
    if (ts.isJsxSpreadAttribute(attribute)) cls = null;
    else if (attribute.name.getText() === "className")
      cls = literal(
        attribute.initializer && ts.isJsxExpression(attribute.initializer)
          ? attribute.initializer.expression
          : attribute.initializer,
      );
  }
  return cls;
}

function vueClass(props) {
  let cls = "";
  for (const property of props?.properties ?? [])
    if (!ts.isPropertyAssignment(property)) cls = null;
    else if (property.name.text === "class")
      cls = literal(property.initializer);
  return cls;
}

/** Vue's own reader of a template, the one @kozmos-ds/vue is built with. */
let compiler;
function vueTemplate(source) {
  if (!compiler) {
    const vue = createRequire(
      fileURLToPath(
        new URL("../../packages/vue/package.json", import.meta.url),
      ),
    );
    compiler = createRequire(vue.resolve("vue"))("@vue/compiler-dom");
  }
  return compiler.parse(source);
}

/** What a template's elements write, at every depth. */
function templateElements({ tag, props = [], children = [] }) {
  const ELEMENT = 1;
  const TEXT = 2;
  const ATTRIBUTE = 6;
  const classes = props.filter((prop) =>
    prop.type === ATTRIBUTE
      ? prop.name === "class"
      : prop.name === "bind" && /^(class)?$/.test(prop.arg?.content ?? ""),
  );
  return [
    ...(tag
      ? [
          entry(
            tag,
            classes.every(({ type }) => type === ATTRIBUTE)
              ? (classes[0]?.value?.content ?? "")
              : null,
            children.map((child) =>
              child.type === TEXT ? child.content : ANY,
            ),
          ),
        ]
      : []),
    ...children
      .filter((child) => child.type === ELEMENT)
      .flatMap(templateElements),
  ];
}

/** What one source file writes, and the files it imports by a relative path. */
export function markupOf(source, fileName = "story.tsx") {
  const file = ts.createSourceFile(
    fileName,
    source,
    ts.ScriptTarget.Latest,
    true,
    fileName.endsWith("x") ? ts.ScriptKind.TSX : ts.ScriptKind.TS,
  );
  const elements = [];
  const imports = [];
  const visit = (node) => {
    if (ts.isImportDeclaration(node) || ts.isExportDeclaration(node)) {
      const from = literal(node.moduleSpecifier);
      if (from?.startsWith(".")) imports.push(from);
    } else if (ts.isJsxElement(node) || ts.isJsxSelfClosingElement(node)) {
      const opening = node.openingElement ?? node;
      const tag = opening.tagName.getText();
      if (/^[a-z]/.test(tag))
        elements.push(
          entry(
            tag,
            jsxClass(opening.attributes),
            (node.children ?? []).map(jsxWords),
          ),
        );
    } else if (
      ts.isPropertyAssignment(node) &&
      node.name.getText() === "template" &&
      literal(node.initializer)
    ) {
      elements.push(
        ...templateElements(vueTemplate(literal(node.initializer))),
      );
    } else if (
      ts.isCallExpression(node) &&
      node.expression.getText() === "h" &&
      literal(node.arguments[0])
    ) {
      const [tag, second, third] = node.arguments;
      const props =
        second && ts.isObjectLiteralExpression(second) ? second : null;
      const none = second?.kind === ts.SyntaxKind.NullKeyword;
      elements.push(
        entry(
          tag.text,
          vueClass(props),
          vueWords(props || none ? third : second),
        ),
      );
    }
    ts.forEachChild(node, visit);
  };
  visit(file);
  return { elements, imports };
}

const EXTENSIONS = ["", ".tsx", ".ts", "/index.tsx", "/index.ts"];

/**
 * What a story's file writes, with the files it is made of: those it imports
 * that `isStorys` says are its own, and not a part's.
 */
export function storyMarkup(file, isStorys, seen = new Set()) {
  if (seen.has(file)) return [];
  seen.add(file);
  const { elements, imports } = markupOf(fs.readFileSync(file, "utf8"), file);
  return [
    ...elements,
    ...imports.flatMap((from) => {
      const at = path.resolve(path.dirname(file), from);
      const found = EXTENSIONS.map((end) => at + end).find(
        (name) => /\.tsx?$/.test(name) && fs.existsSync(name),
      );
      return found && isStorys(found) ? storyMarkup(found, isStorys, seen) : [];
    }),
  ];
}

/** Whether a story wrote this element: its tag, its class and its words. */
export const wrote = (markup, { tag, class: cls, text }) =>
  markup.some(
    (own) =>
      own.tag === tag &&
      own.class !== null &&
      squeeze(own.class) === squeeze(cls) &&
      own.words.test(squeeze(text)),
  );
