// The analytics events each platform's components send, read from their
// sources outside tests, stories, docs snippets and Code Connect files
// (GAP-234): React's `trackEvent(component, name, …)` calls, read across
// lines, with every name a condition can choose; SwiftUI's and Compose's `KozmosAnalyticsEvent(…)`s, by their
// `eventName`, named or, on Compose, second by position.
import { readdirSync, readFileSync, statSync } from "node:fs";
import { join, relative, sep } from "node:path";

// What is not a component's source, by its path inside the repository
// (forward slashes), never by where the repository sits: CI's container
// workspace is /__w/…, and a rule tested against the absolute path skipped
// every file there. Each rule is anchored on whole path segments.
const SKIP_FILE = /\.(?:test|spec|stories|figma)\.[^/]+$/;
const SKIP_DIRECTORY =
  /(?:^|\/)(?:test|tests|Tests|__tests__|__snapshots__|__Snapshots__|DocSnippets|docsnippets)(?:\/|$)/;

export function skipped(relativePath) {
  const path = relativePath.split(sep).join("/");
  return SKIP_FILE.test(path) || SKIP_DIRECTORY.test(path);
}

function walk(root, directory, extensions, found = []) {
  for (const name of readdirSync(directory)) {
    const path = join(directory, name);
    if (name === "node_modules" || name === "dist") continue;
    const stat = statSync(path);
    if (stat.isDirectory()) walk(root, path, extensions, found);
    else if (
      extensions.some((ext) => name.endsWith(ext)) &&
      !skipped(relative(root, path))
    )
      found.push(path);
  }
  return found;
}

const NAME = /^[a-z][a-z0-9]*(?:_[a-z0-9]+)+$/;

/** Map of event name to the sorted components that send it, and where. */
function collect(root, files, read) {
  const events = new Map();
  for (const file of files) {
    for (const { component, name } of read(readFileSync(file, "utf8"))) {
      if (!NAME.test(name)) continue;
      const entry = events.get(name) ?? {
        components: new Set(),
        files: new Set(),
      };
      entry.components.add(component ?? "?");
      entry.files.add(relative(root, file));
      events.set(name, entry);
    }
  }
  return events;
}

/**
 * The strings an argument that starts at `from` can be: its own, or each one
 * a condition chooses (`open ? "dialog_opened" : "dialog_closed"`). It ends
 * at the comma or the parenthesis outside every bracket and string. One that
 * is compared with, `way === "slid_away"`, is not a choice.
 */
function choices(text, from) {
  const found = [];
  let depth = 0;
  for (const m of text
    .slice(from)
    .matchAll(/\/\/[^\n]*|\/\*[^]*?\*\/|"([^"\n]*)"|[()[\]{},]/g)) {
    if (m[1] !== undefined) {
      const before = text.slice(from, from + m.index);
      if (!/[=!]==?\s*$/.test(before)) found.push(m[1]);
    } else if ("([{".includes(m[0])) depth += 1;
    else if (")]},".includes(m[0])) {
      if (depth === 0) break;
      if (m[0] !== ",") depth -= 1;
    }
  }
  return found;
}

export function readReact(root) {
  const files = walk(root, join(root, "packages/react/src"), [".ts", ".tsx"]);
  return collect(root, files, (text) =>
    [
      ...text.matchAll(/trackEvent\(\s*(?:"([A-Za-z0-9]+)"|[A-Za-z_.]+)\s*,/g),
    ].flatMap((m) =>
      choices(text, m.index + m[0].length).map((name) => ({
        component: m[1],
        name,
      })),
    ),
  );
}

/** The call that holds `at`, from its opening parenthesis to its closing one. */
function callAround(text, at) {
  let depth = 0;
  let from = at;
  while (from > 0 && (depth > 0 || text[from] !== "(")) {
    if (text[from] === ")") depth += 1;
    else if (text[from] === "(") depth -= 1;
    from -= 1;
  }
  let to = at;
  for (depth = 0; to < text.length; to += 1) {
    if (text[to] === "(") depth += 1;
    else if (text[to] === ")" && depth-- === 0) break;
  }
  return text.slice(from, to);
}

/** Each `eventName` literal, with the `component` literal in the same call. */
function byEventName(text, separator) {
  const found = [];
  const name = new RegExp(`eventName\\s*${separator}\\s*"([a-z0-9_]+)"`, "g");
  const component = new RegExp(`component\\s*${separator}\\s*"([A-Za-z0-9]+)"`);
  for (const m of text.matchAll(name)) {
    found.push({
      component: callAround(text, m.index).match(component)?.[1],
      name: m[1],
    });
  }
  return found;
}

export function readSwiftUI(root) {
  const files = walk(root, join(root, "packages/ios/Sources"), [".swift"]);
  return collect(root, files, (text) => byEventName(text, ":"));
}

export function readCompose(root) {
  const files = walk(root, join(root, "packages/android/src/main/java"), [
    ".kt",
  ]);
  return collect(root, files, (text) => {
    const found = byEventName(text, "=");
    for (const m of text.matchAll(
      /KozmosAnalyticsEvent\(\s*"([A-Za-z0-9]+)"\s*,\s*"([a-z0-9_]+)"/g,
    ))
      found.push({ component: m[1], name: m[2] });
    return found;
  });
}
