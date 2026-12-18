// What a native Code Connect snippet names, checked against the platform's own
// sources. Used by scripts/check-native-code-connect.mjs; tested in
// scripts/ci/native-code-connect.test.mjs.

/** Top-level Kotlin declarations in one file, as `package.Name`. */
export function kotlinDeclarations(text) {
  const pkg = text.match(/^package\s+([\w.]+)/m)?.[1];
  if (!pkg) return [];
  const declaration =
    /^(?:@[\w.]+(?:\([^)]*\))?\s+)*(?:(?:public|internal|private|inline|data|sealed|enum|value|annotation|abstract|open|operator|infix|tailrec|suspend|const|lateinit)\s+)*(?:fun|class|object|interface|val|var|typealias)\s+(?:<[^>]*>\s*)?(?:[A-Za-z_][\w.]*\.)?([A-Za-z_]\w*)/gm;
  return [...text.matchAll(declaration)].map((match) => `${pkg}.${match[1]}`);
}

/** Swift types and functions declared in one file, by name. */
export function swiftDeclarations(text) {
  const declaration =
    /^\s*(?:@\w+(?:\([^)]*\))?\s+)*(?:(?:public|internal|private|fileprivate|open|final|static|indirect)\s+)*(?:struct|class|enum|protocol|actor|typealias|func)\s+([A-Za-z_]\w*)/gm;
  return [...text.matchAll(declaration)].map((match) => match[1]);
}

/**
 * The problems in a parse's docs: each a `{ doc, message }`.
 *
 * Compose: every `com.kozmos.` import a snippet shows must be declared. The
 * parser takes a snippet's first call as its component and imports it; with
 * no call it imports the enclosing function's name from any included file
 * that declares one.
 *
 * Compose: an icon-only control, `KozmosFloatingActionButton` or
 * `KozmosIconButton`, must be called with its `contentDescription`: without
 * one TalkBack reads it only as "Button", and Dev Mode hands that on
 * (review round 2 of decision 261, fix 7).
 *
 * SwiftUI: every snippet's component must be declared; the parser writes a
 * generic type with its arguments (`KozmosDialog<EmptyView>`).
 */
export function nativeCodeConnectProblems(platform, docs, declared) {
  const problems = [];
  for (const doc of docs) {
    if (platform === "android") {
      for (const line of doc.templateData?.imports ?? []) {
        const name = line.replace(/^import\s+/, "").trim();
        if (name.startsWith("com.kozmos.") && !declared.has(name)) {
          problems.push({
            doc,
            message: `imports ${name}, which nothing declares`,
          });
        }
      }
      for (const { name, args } of iconOnlyCalls(doc.template ?? "")) {
        if (!/\bcontentDescription\s*=/.test(args)) {
          problems.push({
            doc,
            message: `${name} has no contentDescription, so TalkBack reads it only as "Button"`,
          });
        }
      }
    } else {
      const component = (doc.component ?? "").replace(/<.*$/s, "");
      if (!declared.has(component)) {
        problems.push({
          doc,
          message: `${component || "(no component)"}: no type or function of that name in packages/ios/Sources`,
        });
      }
      // An SF Symbol parameter given a Kozmos icon name draws nothing:
      // `KozmosIconButton(iconName:)` hands it to `Image(systemName:)`, and
      // SF Symbols are dotted (`info.circle`), never hyphenated like Kozmos's
      // (`info-circle`). PageHeader's snippet drew an empty button (20 Nov).
      const text = JSON.stringify(doc);
      for (const match of text.matchAll(
        /\b(iconName|systemImage|systemName):\s*\\"([a-z0-9]+(?:-[a-z0-9]+)+)\\"/g,
      )) {
        problems.push({
          doc,
          message: `${match[1]}: "${match[2]}" is a Kozmos icon name, not an SF Symbol, so it draws nothing (use the SF Symbol, e.g. "${match[2].replace(/-/g, ".")}" for KozmosIcon's mapping)`,
        });
      }
    }
  }
  return problems;
}

/**
 * Each call of a Compose icon-only control in a snippet's template, its name
 * and its arguments, read to the parenthesis that closes them.
 */
function iconOnlyCalls(template) {
  const calls = [];
  for (const match of template.matchAll(
    /\b(KozmosFloatingActionButton|KozmosIconButton)\(/g,
  )) {
    const start = match.index + match[0].length;
    let depth = 1;
    let end = start;
    while (end < template.length && depth > 0) {
      if (template[end] === "(") depth++;
      else if (template[end] === ")") depth--;
      end++;
    }
    calls.push({ name: match[1], args: template.slice(start, end - 1) });
  }
  return calls;
}
