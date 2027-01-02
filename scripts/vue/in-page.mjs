/**
 * The readings the Vue browser suites take inside a story's page. Installed
 * before the page's own code (page.addInitScript), as `window.__kozmosVue`;
 * Playwright sends the function's source, so it closes over nothing.
 *
 * It reads the stylesheet as the browser parsed it (CSSOM), so what is
 * checked is what this engine applies: a rule inside `@scope` matches an
 * element when the element's nearest Kozmos root is the scope's root, and
 * `:scope` in its selector is that root, as the shared stylesheet writes
 * every scoped rule (`@scope ([data-kozmos-root]) to ([data-kozmos-root])`,
 * and its dark block `@scope (:scope[data-theme="dark"])` inside). A scope
 * written any other way stops the reading with its prelude, rather than be
 * read wrong.
 */
export function installVueProbes() {
  const ROOT = "[data-kozmos-root]";
  const MARK = "data-kozmos-vue-scope";
  const PSEUDO_ELEMENT =
    /::?(before|after|placeholder|marker|selection|backdrop|first-line|first-letter|file-selector-button|-webkit-[\w-]+|-moz-[\w-]+)(\([^)]*\))?/g;

  /** Split at the commas that are not inside parentheses or brackets. */
  function splitTopLevel(text, separator) {
    const parts = [];
    let depth = 0;
    let quote = null;
    let start = 0;
    for (let i = 0; i < text.length; i++) {
      const c = text[i];
      if (quote) {
        if (c === "\\") i++;
        else if (c === quote) quote = null;
      } else if (c === '"' || c === "'") quote = c;
      else if (c === "(" || c === "[") depth++;
      else if (c === ")" || c === "]") depth--;
      else if (c === separator && depth === 0) {
        parts.push(text.slice(start, i));
        start = i + 1;
      }
    }
    parts.push(text.slice(start));
    return parts.map((part) => part.trim()).filter(Boolean);
  }

  /** `prop: value` pairs of a declaration block, shorthands as written. */
  function declarations(cssText) {
    return splitTopLevel(cssText, ";")
      .map((pair) => {
        const colon = pair.indexOf(":");
        return colon < 0
          ? null
          : {
              property: pair.slice(0, colon).trim(),
              value: pair
                .slice(colon + 1)
                .replace(/!important\s*$/, "")
                .trim(),
            };
      })
      .filter(Boolean);
  }

  /**
   * Each var() a value reads, outermost first: its name, and the fallback's
   * text when it gives one (a var() inside a fallback is read only if the
   * outer name is missing).
   */
  function varReferences(value) {
    const found = [];
    let at = 0;
    while ((at = value.indexOf("var(", at)) >= 0) {
      let depth = 0;
      let end = at + 3;
      for (; end < value.length; end++) {
        if (value[end] === "(") depth++;
        else if (value[end] === ")" && --depth === 0) break;
      }
      const inner = value.slice(at + 4, end);
      const comma = splitTopLevel(inner, ",");
      const name = comma[0];
      const fallback = inner.includes(",")
        ? inner.slice(inner.indexOf(",") + 1)
        : null;
      found.push({ name, fallback });
      at = end + 1;
    }
    return found;
  }

  function preludeOf(rule) {
    const text = rule.cssText.slice(0, rule.cssText.indexOf("{"));
    const match = /^@scope\s*(?:\((.*?)\))?\s*(?:to\s*\((.*)\))?\s*$/.exec(
      text.trim(),
    );
    return match
      ? { start: (match[1] ?? "").trim(), end: (match[2] ?? "").trim() }
      : null;
  }

  /**
   * Every style rule this page applies, flattened: its selector parts with
   * pseudo-elements removed (a ::before rule is read on its element), its
   * declarations, whether it is in a Kozmos scope (and the dark one), and
   * whether it is an owned rule (outside @scope, naming a .kozmos- class).
   */
  function readRules() {
    const rules = [];
    const visit = (list, scope, sheet) => {
      for (const rule of list) {
        const kind = rule.constructor.name;
        if (kind === "CSSStyleRule") {
          const parts = splitTopLevel(rule.selectorText, ",").map((part) => ({
            text: part,
            pseudo: (part.match(PSEUDO_ELEMENT) ?? [])[0] ?? null,
            match: part.replace(PSEUDO_ELEMENT, "").trim() || "*",
          }));
          rules.push({
            selector: rule.selectorText,
            parts,
            declarations: declarations(rule.style.cssText),
            scope,
            owned: !scope && /\.kozmos-/.test(rule.selectorText),
            sheet,
          });
          if (rule.cssRules?.length) visit(rule.cssRules, scope, sheet);
        } else if (kind === "CSSScopeRule") {
          const prelude = preludeOf(rule);
          let next;
          if (!scope && prelude?.start === ROOT && prelude.end === ROOT)
            next = { dark: false };
          else if (
            scope &&
            !scope.dark &&
            /^:scope\[data-theme=["']?dark["']?\]$/.test(
              prelude?.start ?? "",
            ) &&
            prelude.end === ROOT
          )
            next = { dark: true };
          else
            throw new Error(
              `The Vue suites do not read this scope: ${rule.cssText.slice(0, rule.cssText.indexOf("{"))} (scripts/vue/in-page.mjs)`,
            );
          visit(rule.cssRules, next, sheet);
        } else if (kind === "CSSMediaRule") {
          if (matchMedia(rule.media.mediaText).matches)
            visit(rule.cssRules, scope, sheet);
        } else if (kind === "CSSSupportsRule") {
          if (CSS.supports(rule.conditionText))
            visit(rule.cssRules, scope, sheet);
        } else if (
          kind === "CSSLayerBlockRule" ||
          kind === "CSSContainerRule"
        ) {
          visit(rule.cssRules, scope, sheet);
        }
      }
    };
    for (const sheet of document.styleSheets) {
      let list;
      try {
        list = sheet.cssRules;
      } catch {
        continue;
      }
      visit(list, null, sheet);
    }
    return rules;
  }

  let cachedRules = null;
  const rulesNow = () => (cachedRules ??= readRules());

  /** Whether `element` matches one of a rule's parts, :scope being its root. */
  function partsMatching(element, rule, root) {
    if (rule.scope) {
      if (!root) return [];
      if (rule.scope.dark && root.getAttribute("data-theme") !== "dark")
        return [];
    }
    const hits = [];
    for (const part of rule.parts) {
      const selector = rule.scope
        ? part.match.replaceAll(":scope", `[${MARK}]`)
        : part.match;
      try {
        if (element.matches(selector)) hits.push(part);
      } catch {
        // A selector this engine does not parse (another engine's prefix).
      }
    }
    return hits;
  }

  /**
   * The rules each element matches, as `{ rule, pseudo, part }` (the
   * selector part it matched): the element's nearest root is marked while
   * its elements are matched, so a scoped selector's :scope is that root and
   * no farther one.
   */
  function matchedRules(elements, filter = () => true) {
    const rules = rulesNow().filter(filter);
    const byRoot = new Map();
    for (const element of elements) {
      const root = element.closest(ROOT);
      if (!byRoot.has(root)) byRoot.set(root, []);
      byRoot.get(root).push(element);
    }
    const out = new Map(elements.map((element) => [element, []]));
    for (const [root, group] of byRoot) {
      root?.setAttribute(MARK, "");
      try {
        for (const element of group)
          for (const rule of rules)
            for (const part of partsMatching(element, rule, root))
              out.get(element).push({ rule, pseudo: part.pseudo, part });
      } finally {
        root?.removeAttribute(MARK);
      }
    }
    return out;
  }

  /**
   * Storybook's own chrome in its preview page (iframe.html), each named
   * exactly: the four status panels the page is served with (preparing a
   * story, preparing docs, no preview, the error display), each a child of
   * <body> that is a `div.sb-wrapper` with its own class and no other, and
   * the two mount points, `#storybook-root` and `#storybook-docs`, as boxes
   * of their own (what a story mounts in them is the story's). Nothing else
   * in <body> is Storybook's: a Teleport to <body>, a bridged React part's
   * portal that found no Kozmos root (React's ThemePortal falls back to
   * <body>), anything a story or a part appends, is drawn by the story.
   */
  const STORYBOOK_PANELS = [
    "sb-preparing-story",
    "sb-preparing-docs",
    "sb-nopreview",
    "sb-errordisplay",
  ];
  const isStorybookPanel = (element) =>
    element.parentElement === document.body &&
    element.tagName === "DIV" &&
    element.classList.length === 2 &&
    element.classList.contains("sb-wrapper") &&
    STORYBOOK_PANELS.some((name) => element.classList.contains(name));
  const isStorybookMount = (element) =>
    element.parentElement === document.body &&
    element.tagName === "DIV" &&
    (element.id === "storybook-root" || element.id === "storybook-docs");

  /** Whether an element has text of its own (not only its children's). */
  const hasOwnText = (element) =>
    [...element.childNodes].some(
      (node) => node.nodeType === 3 && node.textContent.trim(),
    );

  /** Whether a `display: contents` element's own text draws (it has no box of its own). */
  function contentsTextDrawn(element) {
    for (const node of element.childNodes) {
      if (node.nodeType !== 3 || !node.textContent.trim()) continue;
      const range = document.createRange();
      range.selectNodeContents(node);
      const box = range.getBoundingClientRect();
      if (box.width >= 1 && box.height >= 1) return true;
    }
    return false;
  }

  /**
   * Whether an element is visually hidden, or inside one that is: the
   * accessible-only box (Tailwind's sr-only, Reka's VisuallyHidden) clipped
   * away, which draws nothing though its text keeps a layout box. The rule is
   * the visual suite's (tests/visual/capture.ts). Reka's toast puts such a
   * "Notification …" status line in the page for a second after a toast
   * opens: read inside that second, its colour failed main's WebKit themes
   * shard on 6 Dec 2026 ("paints rgb(0, 0, 0) light and nothing dark").
   */
  function clippedAway(element, known) {
    if (!element) return false;
    if (known.has(element)) return known.get(element);
    const style = getComputedStyle(element);
    const away =
      (/^(absolute|fixed)$/.test(style.position) &&
        /^rect\(0px,? 0px,? 0px,? 0px\)$/.test(style.clip)) ||
      style.clipPath === "inset(50%)" ||
      clippedAway(element.parentElement, known);
    known.set(element, away);
    return away;
  }

  /**
   * What a story draws: every element in <body> that draws (a box of a pixel
   * or more, or a `display: contents` element's own text), but Storybook's
   * chrome (above), what is never drawn (script, style, template, noscript)
   * and what is visually hidden (clippedAway).
   */
  function drawn() {
    const panels = [...document.body.children].filter(isStorybookPanel);
    const hidden = new Map();
    const out = [];
    for (const element of document.body.querySelectorAll("*")) {
      if (element.closest("script, style, template, noscript")) continue;
      if (isStorybookMount(element)) continue;
      if (panels.some((panel) => panel.contains(element))) continue;
      if (clippedAway(element, hidden)) continue;
      const style = getComputedStyle(element);
      if (style.display === "none" || style.visibility === "hidden") continue;
      if (style.display === "contents") {
        if (contentsTextDrawn(element)) out.push(element);
        continue;
      }
      const box = element.getBoundingClientRect();
      if (box.width < 1 || box.height < 1) continue;
      out.push(element);
    }
    return out;
  }

  /** A short, stable name for an element in a failure message. */
  function describe(element) {
    const parts = [];
    for (
      let at = element;
      at && at.id !== "storybook-root" && at !== document.body;
      at = at.parentElement
    ) {
      const kozmos = [...at.classList].filter((c) => c.startsWith("kozmos-"));
      const name =
        at.tagName.toLowerCase() +
        (kozmos.length ? `.${kozmos.slice(0, 2).join(".")}` : "") +
        (at.getAttribute("role") ? `[role=${at.getAttribute("role")}]` : "");
      parts.unshift(name);
      if (parts.length === 4) break;
    }
    const text = element.textContent?.trim().slice(0, 24);
    return parts.join(" > ") + (text ? ` "${text}"` : "");
  }

  /**
   * Every var() a drawn element reads that resolves to nothing: from the
   * rules it matches and its own style attribute, a name with no value on
   * the element and no fallback (or a fallback that is itself unresolved).
   */
  function unresolvedReferences() {
    const elements = drawn();
    const matched = matchedRules(elements, (rule) =>
      rule.declarations.some((d) => d.value.includes("var(")),
    );
    const problems = [];
    let reads = 0;
    for (const element of elements) {
      const style = getComputedStyle(element);
      const sources = [
        ...matched.get(element).map(({ rule }) => ({
          from: rule.selector.slice(0, 80),
          declarations: rule.declarations,
        })),
        {
          from: "its style attribute",
          declarations: declarations(element.style.cssText),
        },
      ];
      for (const { from, declarations: list } of sources)
        for (const { property, value } of list) {
          const missing = (text) => {
            for (const { name, fallback } of varReferences(text)) {
              reads++;
              if (style.getPropertyValue(name).trim() !== "") continue;
              if (fallback === null) return name;
              const deeper = missing(fallback);
              if (deeper) return deeper;
            }
            return null;
          };
          const name = missing(value);
          if (name)
            problems.push({
              name,
              message: `${describe(element)}: ${property} reads ${name}, which is not set there (${from})`,
            });
        }
    }
    return { problems, reads, elements: elements.length };
  }

  /** A computed colour as sRGB channels 0–1 and alpha, through a canvas when need be. */
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = 1;
  function readColour(text) {
    const legacy = text.match(
      /^rgba?\(([\d.]+),?\s*([\d.]+),?\s*([\d.]+)(?:\s*[,/]\s*([\d.]+%?))?\)$/,
    );
    if (legacy) {
      const alpha =
        legacy[4] === undefined
          ? 1
          : legacy[4].endsWith("%")
            ? parseFloat(legacy[4]) / 100
            : Number(legacy[4]);
      return {
        r: legacy[1] / 255,
        g: legacy[2] / 255,
        b: legacy[3] / 255,
        a: alpha,
      };
    }
    const srgb = text.match(
      /^color\(srgb ([\d.e+-]+) ([\d.e+-]+) ([\d.e+-]+)(?: \/ ([\d.e+-]+))?\)$/,
    );
    if (srgb)
      return {
        r: Number(srgb[1]),
        g: Number(srgb[2]),
        b: Number(srgb[3]),
        a: srgb[4] === undefined ? 1 : Number(srgb[4]),
      };
    const context = canvas.getContext("2d", { willReadFrequently: true });
    context.clearRect(0, 0, 1, 1);
    context.fillStyle = "rgba(0, 0, 0, 0)";
    context.fillStyle = text;
    context.fillRect(0, 0, 1, 1);
    const [r, g, b, a] = context.getImageData(0, 0, 1, 1).data;
    return a === 0
      ? { r: 0, g: 0, b: 0, a: 0 }
      : { r: r / 255, g: g / 255, b: b / 255, a: a / 255 };
  }

  const COLOUR_IN_TEXT =
    /#[0-9a-fA-F]{3,8}\b|(?:rgba?|hsla?|hwb|lab|lch|oklab|oklch|color|color-mix)\((?:[^()]|\([^()]*\))*\)/g;

  /** A computed box-shadow's layers, split at the commas between them. */
  const shadowLayers = (text) => {
    const layers = [];
    let depth = 0;
    let start = 0;
    for (let i = 0; i < text.length; i++) {
      if (text[i] === "(") depth++;
      else if (text[i] === ")") depth--;
      else if (text[i] === "," && depth === 0) {
        layers.push(text.slice(start, i));
        start = i + 1;
      }
    }
    layers.push(text.slice(start));
    return layers.map((layer) => layer.trim()).filter(Boolean);
  };

  const close = (x, y, by) => Math.abs(x - y) <= by;
  /** Two colours that are the same to within rounding. */
  const sameColour = (a, b) =>
    close(a.r, b.r, 0.5 / 255) &&
    close(a.g, b.g, 0.5 / 255) &&
    close(a.b, b.b, 0.5 / 255) &&
    close(a.a, b.a, 0.002);

  /** A value with each colour in it (a shadow's, say) replaced by `by`. */
  function replaceColours(value, by) {
    let out = "";
    let word = "";
    let depth = 0;
    const flush = () => {
      out += word && CSS.supports("color", word) ? by : word;
      word = "";
    };
    for (const c of value) {
      if (c === "(") depth++;
      else if (c === ")") depth--;
      if (depth === 0 && (c === "," || /\s/.test(c))) {
        flush();
        out += c;
      } else word += c;
    }
    flush();
    return out;
  }

  /**
   * A colour no token holds, the same for a name in every page and theme:
   * three sRGB channels, 0.05 to 0.95, from the name's hash, to four
   * places. Two of a theme's few hundred tokens sharing one, or one landing
   * on a token's own colour, is a chance in billions, and the first stops
   * the reading.
   */
  function sentinelChannels(name) {
    let hash = 2166136261;
    for (let i = 0; i < name.length; i++) {
      hash ^= name.charCodeAt(i);
      hash = Math.imul(hash, 16777619) >>> 0;
    }
    const channels = [];
    for (let i = 0; i < 3; i++) {
      // `^` gives a signed integer: `>>> 0` keeps each step unsigned, so
      // every channel stays inside sRGB.
      hash = (hash ^ (hash >>> 15)) >>> 0;
      hash = Math.imul(hash, 2246822507) >>> 0;
      hash = (hash ^ (hash >>> 13)) >>> 0;
      channels.push(Number((0.05 + (hash % 9001) / 10000).toFixed(4)));
    }
    return channels;
  }

  // A token written as channels for a colour function to wrap, as
  // `rgba(var(--kozmos-glass-rgb), .7)` reads `255,255,255`: three numbers
  // up to 255, or a hue and two percentages for hsl().
  const RGB_CHANNELS =
    /^(\d{1,3}(?:\.\d+)?)(\s*,\s*|\s+)(\d{1,3}(?:\.\d+)?)\2(\d{1,3}(?:\.\d+)?)$/;
  const HSL_CHANNELS = /^[\d.]+(?:deg)?(\s*,\s*|\s+)[\d.]+%\1[\d.]+%$/;

  /**
   * What stands in for a token's value: a sentinel colour for a colour, the
   * sentinel's channels for channels, and for a value that holds colours (a
   * shadow) the value with the sentinel for each. Null for anything else
   * (a length, a duration, a name).
   */
  function sentinelValue(name, value) {
    const [r, g, b] = sentinelChannels(name);
    if (CSS.supports("color", value)) return `color(srgb ${r} ${g} ${b})`;
    const rgb = RGB_CHANNELS.exec(value);
    if (rgb && [rgb[1], rgb[3], rgb[4]].every((n) => Number(n) <= 255))
      return [r, g, b].map((c) => Math.round(c * 255)).join(rgb[2]);
    const hsl = HSL_CHANNELS.exec(value);
    if (hsl)
      return [
        `${Math.round(r * 360)}`,
        `${Math.round(30 + g * 60)}%`,
        `${Math.round(20 + b * 60)}%`,
      ].join(hsl[1]);
    const replaced = replaceColours(value, `color(srgb ${r} ${g} ${b})`);
    return replaced === value ? null : replaced;
  }

  /** A selector part's subject: its last compound selector. */
  function subjectOf(selector) {
    let depth = 0;
    let start = 0;
    for (let i = 0; i < selector.length; i++) {
      const c = selector[i];
      if (c === "(" || c === "[") depth++;
      else if (c === ")" || c === "]") depth--;
      else if (depth === 0 && /[\s>+~]/.test(c)) start = i + 1;
    }
    return selector.slice(start).trim();
  }

  /**
   * The theme's colour tokens, each with the value that stands in for it
   * (sentinelValue): every custom property a Kozmos root declares for
   * itself, by a rule whose subject names it (the theme's
   * `[data-kozmos-root]` block and its dark one) or on its style attribute
   * (a provider's `tokens`), whose value there is a colour, a colour's
   * channels, or holds colours (a shadow). Left out: what a part's rule
   * declares on its own elements, a rule for every element (`*`), and
   * Tailwind's own `--tw-*`. Those are how a colour is put together, and a
   * colour written into one is the part's, not the theme's.
   */
  function themeTokens() {
    const roots = [...document.querySelectorAll(ROOT)];
    const names = new Set();
    const matched = matchedRules(roots, (rule) =>
      rule.declarations.some(({ property }) => property.startsWith("--")),
    );
    for (const root of roots) {
      for (const { rule, pseudo, part } of matched.get(root))
        if (!pseudo && !subjectOf(part.match).startsWith("*"))
          for (const { property } of rule.declarations)
            if (property.startsWith("--")) names.add(property);
      for (const { property } of declarations(root.style.cssText))
        if (property.startsWith("--")) names.add(property);
    }
    const tokens = new Map();
    const owners = new Map();
    for (const name of [...names].sort()) {
      if (name.startsWith("--tw-")) continue;
      for (const root of roots) {
        const value = getComputedStyle(root).getPropertyValue(name).trim();
        if (!value) continue;
        const stand = sentinelValue(name, value);
        if (stand === null || stand === value) continue;
        const sentinel = sentinelChannels(name).join(" ");
        if (owners.has(sentinel))
          throw new Error(
            `${name} and ${owners.get(sentinel)} hash to one sentinel colour: change sentinelChannels (scripts/vue/in-page.mjs)`,
          );
        owners.set(sentinel, name);
        tokens.set(name, stand);
        break;
      }
    }
    return tokens;
  }

  /** The colours an element paints, by property, skipping what draws nothing. */
  function paintedColours(element, pseudo = null) {
    const style = getComputedStyle(element, pseudo);
    const out = [];
    // A `display: contents` element has no box: only its own text draws.
    if (style.display === "contents") {
      if (!pseudo && hasOwnText(element)) out.push(["color", style.color]);
      return out
        .map(([property, text]) => ({
          property,
          text,
          colour: readColour(text),
        }))
        .filter(({ colour }) => colour.a > 0.001);
    }
    const ownText =
      !pseudo &&
      (hasOwnText(element) ||
        (/^(INPUT|TEXTAREA|SELECT)$/.test(element.tagName) &&
          (element.value ?? "") !== ""));
    if (pseudo && style.content !== "none" && style.content !== "normal") {
      const text = style.content.replace(/^["']|["']$/g, "");
      if (text.trim()) out.push(["color", style.color]);
    }
    if (ownText) out.push(["color", style.color]);
    out.push(["background-color", style.backgroundColor]);
    for (const side of ["top", "right", "bottom", "left"])
      if (
        parseFloat(style.getPropertyValue(`border-${side}-width`)) > 0 &&
        !/none|hidden/.test(style.getPropertyValue(`border-${side}-style`))
      )
        out.push([
          `border-${side}-color`,
          style.getPropertyValue(`border-${side}-color`),
        ]);
    if (style.outlineStyle !== "none" && parseFloat(style.outlineWidth) > 0)
      out.push(["outline-color", style.outlineColor]);
    // Each shadow that draws: one whose offsets, blur and spread are all
    // zero draws nothing, as a border of no width draws nothing. Tailwind's
    // `ring-0`, and a ring's offset of none, are such shadows in a colour
    // of Tailwind's own (Switch's thumb, an invalid SegmentedControl).
    if (style.boxShadow && style.boxShadow !== "none")
      for (const layer of shadowLayers(style.boxShadow)) {
        const lengths = layer
          .replace(COLOUR_IN_TEXT, "")
          .match(/-?\d*\.?\d+(?:px|em|rem)?/g);
        if (!lengths || lengths.every((length) => parseFloat(length) === 0))
          continue;
        for (const [colour] of layer.matchAll(COLOUR_IN_TEXT))
          out.push(["box-shadow", colour]);
      }
    if (
      style.textDecorationLine &&
      style.textDecorationLine !== "none" &&
      ownText
    )
      out.push(["text-decoration-color", style.textDecorationColor]);
    // An <svg> or <g> paints nothing itself: its fill and stroke reach the
    // page only through the shapes, text and <use> inside it, each read on
    // its own here with what it inherits. A container's own reading is the
    // initial black wherever only its shapes set theirs (LocationPin's
    // teardrop, UserLocationMarker's cone, whose path is a gradient's).
    if (
      element instanceof SVGElement &&
      !pseudo &&
      !(element instanceof SVGSVGElement || element instanceof SVGGElement)
    )
      for (const property of ["fill", "stroke"]) {
        const value = style.getPropertyValue(property);
        if (value && value !== "none" && !value.startsWith("url("))
          out.push([property, value]);
      }
    return out
      .map(([property, text]) => ({ property, text, colour: readColour(text) }))
      .filter(({ colour }) => colour.a > 0.001);
  }

  /** Each colour the elements paint, keyed by place, pseudo-element and property. */
  function colourReadings(elements) {
    const out = new Map();
    elements.forEach((element, index) => {
      for (const pseudo of [null, "::before", "::after"]) {
        const count = {};
        for (const { property, text, colour } of paintedColours(
          element,
          pseudo,
        )) {
          const nth = (count[property] = (count[property] ?? 0) + 1);
          out.set(
            `${index} ${describe(element)}${pseudo ?? ""} ${property}${nth > 1 ? ` ${nth}` : ""}`,
            { text, colour, element, pseudo, property },
          );
        }
      }
    });
    return out;
  }

  function addStyle(id, css) {
    const style = document.createElement("style");
    style.id = id;
    style.textContent = css;
    document.head.append(style);
    return style;
  }

  /**
   * Custom properties a part sets on its own element from a prop that is
   * product data, not the theme's: the colour is the product's to give, so
   * no token holds it and it must not move with one. Each, with why. A
   * colour counts as data only when it moves with its property set to a
   * sentinel on the elements that write it in their style attribute, as
   * the part does; anything else that stays put is still written in.
   */
  const DATA_COLOURS = {
    // A persona's own colour (Cloud's Customer is #FF9800), which React's
    // PersonaMark takes as `color` and sets on the same property (GAP-106,
    // decision 132), as CategoryTile takes a category's tint.
    "--kozmos-persona-color":
      "a persona's own colour is product data, as React's PersonaMark takes it",
  };
  const DATA_SENTINEL = "rgb(1, 2, 3)";

  /**
   * Where each colour a drawn element paints comes from, keyed by its place,
   * pseudo-element and property. Each is read twice, transitions off: as the
   * page draws it, and with every colour token of the theme (themeTokens)
   * set on every Kozmos root to a sentinel colour of its own. A colour taken
   * from a token moves with it: the token itself, at any alpha, mixed by
   * color-mix(), or reached through currentColor, inherit or another custom
   * property. One that stays put was written in (`#000` text, a `#fff`
   * fill, `rgba(0, 0, 0, .37)`), whatever token happens to hold the same
   * value. `sentinel` is what it reads under the sentinels: one token reads
   * one sentinel in either theme, so a colour that keeps its role across
   * the themes reads the same there in both. Nothing is allowed by name:
   * the glass edge, the one colour once allowed without a token (decision
   * 167), reads its colour token since decision 208 (GAP-229). A colour
   * that moves with a part's data property instead (DATA_COLOURS) is
   * `fromData`: the product's, not the theme's. A colour written in that
   * an allowance names (scripts/vue/raw-colours.mjs: its element, its
   * property and its exact colour in the element's theme) is `allowed`,
   * the allowance's index: nothing else is.
   */
  function colourProvenance(allowances = []) {
    const elements = drawn();
    const tokens = themeTokens();
    const still = addStyle(
      "kozmos-vue-still",
      "*, *::before, *::after { transition: none !important; }",
    );
    // What `read` returns with `css` added to the page. Each element's style
    // is taken again as before once it is gone, while transitions are still
    // off, so taking it back starts none from the sentinels.
    const under = (id, css, read) => {
      const style = addStyle(id, css);
      try {
        return read();
      } finally {
        style.remove();
        colourReadings(elements);
      }
    };
    try {
      const before = colourReadings(elements);
      const after = under(
        "kozmos-vue-sentinels",
        `${ROOT} { ${[...tokens].map(([name, value]) => `${name}: ${value} !important;`).join(" ")} }`,
        () => colourReadings(elements),
      );
      // Each data colour (DATA_COLOURS), set to a sentinel where a part
      // writes it in its own style attribute.
      const data = under(
        "kozmos-vue-data",
        Object.keys(DATA_COLOURS)
          .map(
            (name) =>
              `[style*="${name}:"] { ${name}: ${DATA_SENTINEL} !important; }`,
          )
          .join("\n"),
        () => colourReadings(elements),
      );
      const colours = {};
      for (const [key, { text, colour, element, pseudo, property }] of before) {
        const moved = after.get(key);
        const fromToken = !moved || !sameColour(colour, moved.colour);
        const asData = data.get(key);
        const fromData =
          !fromToken && !!asData && !sameColour(colour, asData.colour);
        const theme =
          element.closest(ROOT)?.getAttribute("data-theme") ?? "light";
        const allowance =
          fromToken || fromData || pseudo
            ? -1
            : allowances.findIndex(
                (allowed) =>
                  allowed.property === property &&
                  element.matches(allowed.selector) &&
                  sameColour(colour, readColour(allowed.colours[theme])),
              );
        colours[key] = {
          text,
          sentinel: moved?.text ?? "nothing",
          fromToken,
          fromData,
          ...(allowance >= 0 ? { allowed: allowance } : {}),
        };
      }
      return { tokens: tokens.size, colours };
    } finally {
      still.remove();
    }
  }

  /** Every colour a drawn element paints that no colour token of the theme gives it. */
  function hardCodedColours(allowances = []) {
    const { tokens, colours } = colourProvenance(allowances);
    const problems = [];
    const allowed = allowances.map(() => 0);
    for (const [
      key,
      { text, fromToken, fromData, allowed: index },
    ] of Object.entries(colours))
      if (index !== undefined) allowed[index]++;
      else if (!fromToken && !fromData)
        problems.push(
          `${key.slice(key.indexOf(" ") + 1)} is ${text}, and stays ${text} when every colour token of the theme changes: it is written in, not taken from a token`,
        );
    return {
      problems,
      colours: Object.keys(colours).length,
      tokens,
      allowed,
    };
  }

  /**
   * Each Kozmos root and portal, with its theme and density marks, and
   * which of `selectors` (a suite's allowances) it matches.
   */
  function roots(selectors = []) {
    return [...document.querySelectorAll(ROOT)].map((root) => ({
      portal: root.hasAttribute("data-kozmos-portal"),
      matches: selectors.filter((selector) => root.matches(selector)),
      theme: root.getAttribute("data-theme"),
      density: root.getAttribute("data-kozmos-density"),
      // The density this root inherits: the nearest mark above it.
      inherited:
        root.parentElement
          ?.closest("[data-kozmos-density]")
          ?.getAttribute("data-kozmos-density") ?? null,
      describe: describe(root),
    }));
  }

  /** The drawn elements that sit in no Kozmos root or portal. */
  function outsideRoots() {
    return drawn()
      .filter((element) => !element.closest(ROOT))
      .map(describe);
  }

  /**
   * Every drawn control whose size reads a density token: the property,
   * the token, the density its nearest mark gives it, the token's value
   * there, the size it is drawn at, and which of `selectors` (a suite's
   * allowances) it matches.
   */
  function densityControls(selectors = []) {
    const sized =
      /^(height|min-height|block-size|min-block-size|width|min-width|inline-size|min-inline-size)$/;
    const elements = drawn();
    const matched = matchedRules(elements, (rule) =>
      rule.declarations.some(
        (d) => sized.test(d.property) && d.value.includes("var(--density-"),
      ),
    );
    const out = [];
    elements.forEach((element, index) => {
      for (const { rule, pseudo } of matched.get(element)) {
        if (pseudo) continue;
        for (const { property, value } of rule.declarations) {
          if (!sized.test(property)) continue;
          const token = /var\((--density-[\w-]+)/.exec(value)?.[1];
          if (!token) continue;
          const box = element.getBoundingClientRect();
          const vertical = /height|block/.test(property);
          out.push({
            key: `${index} ${property}`,
            element: describe(element),
            property,
            token,
            selector: rule.selector.slice(0, 80),
            density:
              element
                .closest("[data-kozmos-density]")
                ?.getAttribute("data-kozmos-density") ?? "touch",
            value: getComputedStyle(element).getPropertyValue(token).trim(),
            rootFontSize: parseFloat(
              getComputedStyle(document.documentElement).fontSize,
            ),
            drawn: vertical ? box.height : box.width,
            minimum: property.startsWith("min-"),
            matches: selectors.filter((selector) => element.matches(selector)),
          });
        }
      }
    });
    return out;
  }

  /**
   * Each `.kozmos-*` class drawn that no rule of any stylesheet names. A rule
   * names it whatever media it is under: a hover's is under a fine pointer,
   * which Firefox has none of on a machine with no mouse, as CI's.
   */
  function unnamedOwnedClasses() {
    const named = new Set();
    const visit = (list) => {
      for (const rule of list) {
        for (const [, name] of (rule.selectorText ?? "").matchAll(
          /\.(kozmos-[\w-]+)/g,
        ))
          named.add(name);
        if (rule.cssRules?.length) visit(rule.cssRules);
      }
    };
    for (const sheet of document.styleSheets) {
      let list;
      try {
        list = sheet.cssRules;
      } catch {
        continue;
      }
      visit(list);
    }
    const problems = [];
    for (const element of drawn())
      for (const name of element.classList)
        if (name.startsWith("kozmos-") && !named.has(name))
          problems.push({
            name,
            message: `${describe(element)}: .${name} is a class no rule names`,
          });
    return problems;
  }

  /**
   * The elements an owned-CSS reading is taken over, fixed once, so the
   * readings before and after the stylesheet changes are of the same
   * elements, whatever the change does to which of them draw.
   */
  let held = null;
  function holdDrawn() {
    held = drawn();
    return held.length;
  }

  /** A shorthand's longhands, as this engine expands it (itself when none). */
  const scratch = document.createElement("div");
  function longhands(property, value) {
    scratch.style.cssText = "";
    scratch.style.setProperty(property, value);
    const names = [...scratch.style];
    return names.length ? names : [property];
  }

  // A declared length the layout resolves (a percentage, auto, a viewport or
  // container unit) computes as the box the page gives it, a size from the
  // content (fit-content, min-content, max-content) as the content and the
  // box model are drawn (POIResultCard's tab is its words' width, in the
  // scoped preflight's border-box and a utility's font size), and a value
  // taken from the parent (inherit, currentColor, em, a relative weight or
  // size) as the parent is drawn: what a host's rules or @scope's utilities
  // do to the page around an element moves both, by design. Only the
  // declarations that compute the same in any page are held.
  const LAYOUT_RESOLVED =
    /^(width|height|min-width|min-height|max-width|max-height|inline-size|block-size|min-inline-size|min-block-size|max-inline-size|max-block-size|top|right|bottom|left|inset|inset-[\w-]+|margin|margin-[\w-]+|padding|padding-[\w-]+|translate|transform|transform-origin|flex-basis)$/;
  const RESOLVED_BY_LAYOUT =
    /%|\bauto\b|\b(?:fit|min|max)-content\b|\d(?:v[hwbi]|vmin|vmax|dv[hw]|sv[hw]|lv[hw]|cq[whib])\b/;
  const FROM_THE_PARENT =
    /\binherit\b|\bunset\b|\brevert(?:-layer)?\b|currentcolor|\d(?:em|ex|ch|lh|cap)\b|\b(?:bolder|lighter|larger|smaller)\b/i;
  // A font size in percent is the parent's, as one in em is: a field's
  // `.kozmos-reset { font-size: 100% }` inside a box sized by a utility
  // (the boxed Accordion's text-sm content) takes the box's size.
  const PARENT_PERCENT = /^font-size$/;
  // A grid's track list in percent, fr or auto-fit computes as the tracks
  // the layout drew, in px: DateRangePicker's two fields in a box a utility
  // sizes (`repeat(auto-fit, minmax(min(100%, 10rem), 1fr))`) draw two
  // tracks of the box, and one of another width once @scope goes with it.
  const GRID_TRACKS = /^grid-template-(?:columns|rows)$/;
  const TRACKS_BY_LAYOUT = /%|\bauto-fi(?:t|ll)\b|\dfr\b/;
  const relative = (property, value) =>
    FROM_THE_PARENT.test(value) ||
    (PARENT_PERCENT.test(property) && /%/.test(value)) ||
    (LAYOUT_RESOLVED.test(property) && RESOLVED_BY_LAYOUT.test(value)) ||
    (GRID_TRACKS.test(property) && TRACKS_BY_LAYOUT.test(value));

  /**
   * A logical longhand's physical one, for an element written horizontally
   * in `rtl` or not: a utility declares `border-inline-end-width`
   * (Tailwind's `border-e`) or `border-start-end-radius` (`rounded-e-none`)
   * where an owned shorthand expands to `border-right-width` and
   * `border-top-right-radius`, and the two name one property of the box.
   * Itself when it is no logical longhand.
   */
  function physical(longhand, rtl) {
    const start = rtl ? "right" : "left";
    const end = rtl ? "left" : "right";
    const corner = (block, inline) =>
      `border-${block}-${inline === "start" ? start : end}-radius`;
    const radius = longhand.match(/^border-(start|end)-(start|end)-radius$/);
    if (radius)
      return corner(radius[1] === "start" ? "top" : "bottom", radius[2]);
    return longhand
      .replace(/-inline-start(?=-|$)/, `-${start}`)
      .replace(/-inline-end(?=-|$)/, `-${end}`)
      .replace(/-block-start(?=-|$)/, "-top")
      .replace(/-block-end(?=-|$)/, "-bottom");
  }

  /**
   * What the owned rules (outside @scope, naming a .kozmos- class) declare
   * for each held element, as computed now, by longhand: `{ key: { value,
   * selector, declared, contested } }`, keyed by the element's place, its
   * pseudo-element and the physical longhand, the last rule's where several
   * declare it. `contested` says a rule inside @scope
   * that the element matches declares the same longhand: a utility a part
   * or its caller adds over the owned rule, which goes with @scope.
   */
  function ownedDeclarations() {
    const elements = held ?? drawn();
    const matched = matchedRules(
      elements,
      (rule) => rule.owned || !!rule.scope,
    );
    const out = {};
    elements.forEach((element, index) => {
      const scoped = new Set();
      const rtl = getComputedStyle(element).direction === "rtl";
      for (const { rule, pseudo } of matched.get(element))
        if (rule.scope)
          for (const { property, value } of rule.declarations)
            if (!property.startsWith("--"))
              for (const longhand of longhands(property, value))
                for (const name of new Set([longhand, physical(longhand, rtl)]))
                  scoped.add(
                    `${pseudo ? pseudo.replace(/^:+/, "::") : ""} ${name}`,
                  );
      for (const { rule, pseudo } of matched.get(element)) {
        if (!rule.owned) continue;
        for (const { property, value } of rule.declarations) {
          if (property.startsWith("--")) continue;
          const pseudoName = pseudo ? pseudo.replace(/^:+/, "::") : null;
          if (pseudoName && !/^::(before|after)$/.test(pseudoName)) continue;
          const style = getComputedStyle(element, pseudoName);
          for (const longhand of longhands(property, value)) {
            if (relative(longhand, value)) continue;
            // By the side of the box it sets: a later rule's
            // `padding-block-start` is over an earlier one's `padding`.
            const key = `${index} ${describe(element)}${pseudoName ?? ""} ${physical(longhand, rtl)}`;
            out[key] = {
              value: style.getPropertyValue(longhand),
              selector: rule.selector.slice(0, 80),
              declared: `${property}: ${value}`.slice(0, 120),
              contested: [longhand, physical(longhand, rtl)].some((name) =>
                scoped.has(`${pseudoName ?? ""} ${name}`),
              ),
            };
          }
        }
      }
    });
    return out;
  }

  /** A host page's own rules for its bare elements, loaded before Kozmos's. */
  function addHostRules(css) {
    const style = document.createElement("style");
    style.id = "kozmos-vue-host-rules";
    style.textContent = css;
    // Before every stylesheet, as a host's own CSS loads before a package's.
    document.head.prepend(style);
    cachedRules = null;
  }
  function removeHostRules() {
    document.getElementById("kozmos-vue-host-rules")?.remove();
    cachedRules = null;
  }

  /** Removes every @scope rule from every stylesheet, as WebKit drops them for a field. */
  function removeScopedRules() {
    let removed = 0;
    for (const sheet of document.styleSheets) {
      let list;
      try {
        list = sheet.cssRules;
      } catch {
        continue;
      }
      for (let i = list.length - 1; i >= 0; i--)
        if (list[i].constructor.name === "CSSScopeRule") {
          sheet.deleteRule(i);
          removed++;
        }
    }
    cachedRules = null;
    return removed;
  }

  // Every click the page receives, by the control it lands on, for the
  // interaction suite: a press that fires no click, or two, is read here.
  const clicks = [];
  addEventListener(
    "click",
    (event) => {
      const control = event.target.closest?.(
        "button, a, input, textarea, select, [role]",
      );
      clicks.push(control ? describe(control) : describe(event.target));
    },
    true,
  );

  /** The look of a control: what a hover, a focus or a press may change. */
  function look(element) {
    const style = getComputedStyle(element);
    return {
      color: style.color,
      background: `${style.backgroundColor} ${style.backgroundImage}`,
      border: `${style.borderTopColor} ${style.borderTopWidth}`,
      outline: `${style.outlineStyle} ${style.outlineWidth} ${style.outlineColor} ${style.outlineOffset}`,
      shadow: style.boxShadow,
      decoration: `${style.textDecorationLine} ${style.textDecorationThickness}`,
      opacity: style.opacity,
    };
  }

  /**
   * What a finger can press, for the interaction suite's tap targets on a
   * phone: the native controls, the ARIA widgets' roles, and anything else
   * Tab stops on.
   */
  const INTERACTIVE = [
    "a[href]",
    "button",
    "input:not([type=hidden])",
    "select",
    "textarea",
    "summary",
    ...[
      "button",
      "link",
      "checkbox",
      "radio",
      "switch",
      "tab",
      "menuitem",
      "menuitemcheckbox",
      "menuitemradio",
      "option",
      "slider",
      "combobox",
      "spinbutton",
      "treeitem",
    ].map((role) => `[role=${role}]`),
    "[tabindex]:not([tabindex^='-'])",
  ].join(", ");

  /**
   * What Tab may stop on but a finger does not press: a composite widget's
   * container (a tablist, a radiogroup, a menu, a list; its items are the
   * targets) and a tab's panel, which Reka makes focusable to read.
   */
  const NOT_A_TARGET = [
    "tablist",
    "tabpanel",
    "radiogroup",
    "group",
    "toolbar",
    "menu",
    "menubar",
    "listbox",
    "grid",
    "tree",
    "region",
    "dialog",
    "alertdialog",
    "status",
  ]
    .map((role) => `[role=${role}]`)
    .join(", ");
  /**
   * The controls a press on their label presses: a label's activation
   * focuses a text or number field, which is the field's own, and forwards
   * its click to a checkbox, a radio or a colour well. It does not open a
   * <select>'s list or move a range's value (GAP-523: Firefox and WebKit;
   * Chromium's touch adjustment only snaps a press near the control onto
   * it), so a label's box or a press on it is never theirs.
   */
  const PRESSED_BY_ITS_LABEL = ":not(select, input[type=range])";

  /**
   * The tap target of the control at or above an element: the larger of
   * the control's own box and each drawn <label> of it (a tap on its label
   * presses it, PRESSED_BY_ITS_LABEL), by its shorter side. Null for no control, or one a finger
   * cannot press: disabled, inert, hidden from assistive technology (Reka's
   * form-mirroring inputs), taking no pointer events, a composite widget's
   * container (NOT_A_TARGET), or visually hidden (a pixel or less). `inline` is a
   * control laid out in a sentence (WCAG 2.5.5's inline exception),
   * `density` the nearest density mark's, and `cut` a control whose middle
   * is too near the viewport's edge, or past it, for a press all round it to
   * be read, or whose target goes past that edge: tapTargetsInView reads it
   * whole.
   */
  function tapTarget(element, selectors = []) {
    const control = element.closest?.(INTERACTIVE);
    if (!control || isStorybookMount(control)) return null;
    if (control.matches(NOT_A_TARGET)) return null;
    if (
      control.matches(":disabled, [aria-disabled=true]") ||
      control.closest("[inert], [aria-hidden=true]")
    )
      return null;
    const style = getComputedStyle(control);
    if (style.pointerEvents === "none" || style.visibility === "hidden")
      return null;
    const boxes = [["its box", control.getBoundingClientRect()]];
    const hit = hitArea(control);
    if (hit) boxes.push(["where a press hits it", hit]);
    if (control.matches(PRESSED_BY_ITS_LABEL))
      for (const label of control.labels ?? [])
        boxes.push(["its label", label.getBoundingClientRect()]);
    // The larger by its shorter side, then by its area: Chip's remove is
    // 24 x 24 drawn and 24 x 44 where a press hits it, and is the latter.
    const side = (b) => Math.min(b.width, b.height);
    const [from, box] = boxes.reduce((best, next) =>
      side(next[1]) > side(best[1]) ||
      (side(next[1]) === side(best[1]) &&
        next[1].width * next[1].height > best[1].width * best[1].height)
        ? next
        : best,
    );
    // A box of a pixel or less is visually hidden (a Toast's focus proxy,
    // an sr-only stand-in): nothing is drawn for a finger to find.
    if (box.width <= 1 && box.height <= 1) return null;
    const sentence = control.parentElement?.textContent?.trim() ?? "";
    return {
      element: describe(control),
      width: box.width,
      height: box.height,
      from,
      inline:
        style.display === "inline" &&
        sentence.length > (control.textContent?.trim().length ?? 0),
      density:
        control
          .closest("[data-kozmos-density]")
          ?.getAttribute("data-kozmos-density") ?? "touch",
      cut: cutByViewport(control) || Boolean(hit?.cut),
      matches: selectors.filter((selector) => control.matches(selector)),
    };
  }

  /**
   * Where a press lands on a control, through its middle: from the middle
   * along each axis, while the point hit is the control (or in it, or a
   * label of it where its label presses it), in CSS px. A hit area Kozmos draws larger than the box
   * (a ::after of 44, as .kozmos-chip-remove's) is found so; one covered by
   * another element is found smaller. Null when the middle is outside the
   * viewport or does not hit the control, which leaves the box. `cut` when it
   * is under 44 along an axis and still hit at the viewport's edge there: a
   * target that goes further one way than the other (.kozmos-label-action's)
   * goes past an edge its middle is clear of.
   */
  function hitArea(control) {
    const box = control.getBoundingClientRect();
    const x = box.left + box.width / 2;
    const y = box.top + box.height / 2;
    const hits = (px, py) => {
      if (px < 0 || py < 0 || px >= innerWidth || py >= innerHeight)
        return false;
      const at = document.elementFromPoint(px, py);
      if (!at) return false;
      if (control.contains(at)) return true;
      return (
        control.matches(PRESSED_BY_ITS_LABEL) &&
        at.closest("label")?.control === control
      );
    };
    if (!hits(x, y)) return null;
    const reach = (dx, dy) => {
      let step = 0;
      while (step < 200 && hits(x + dx * (step + 1), y + dy * (step + 1)))
        step++;
      return step;
    };
    const left = reach(-1, 0);
    const right = reach(1, 0);
    const up = reach(0, -1);
    const down = reach(0, 1);
    const width = left + right + 1;
    const height = up + down + 1;
    return {
      width,
      height,
      cut:
        (width < 44 && (x - left < 1 || x + right + 1 >= innerWidth)) ||
        (height < 44 && (y - up < 1 || y + down + 1 >= innerHeight)),
    };
  }

  /** The tap target of every drawn control. */
  function tapTargets(selectors = []) {
    return drawn()
      .filter((element) => element.matches(INTERACTIVE))
      .map((element) => tapTarget(element, selectors))
      .filter(Boolean);
  }

  /** Whether a 44 square on a control's middle passes the viewport's edge. */
  function cutByViewport(control) {
    const box = control.getBoundingClientRect();
    const x = box.left + box.width / 2;
    const y = box.top + box.height / 2;
    return x < 22 || y < 22 || x > innerWidth - 22 || y > innerHeight - 22;
  }

  /**
   * The tap targets of the first drawn control of each of `names`, as the
   * suite reads them, scrolled to the middle of the viewport first: a link the story draws at the foot
   * of the screen has half its target below it (MapInfoPanel's, on an
   * iPhone), and one below it has none to hit. One at the page's own top or
   * foot is still cut there, so it is read with room round the page.
   */
  function tapTargetsInView(names, selectors = []) {
    const controls = drawn().filter((element) => element.matches(INTERACTIVE));
    return [...new Set(names)]
      .map((name) => controls.find((element) => describe(element) === name))
      .filter(Boolean)
      .map((element) => {
        const read = () => {
          element.scrollIntoView({
            block: "center",
            inline: "nearest",
            behavior: "instant",
          });
          return tapTarget(element, selectors);
        };
        const target = read();
        if (!target?.cut) return target;
        const { style } = document.body;
        const { paddingTop, paddingBottom } = style;
        style.paddingTop = style.paddingBottom = "48px";
        const whole = read();
        Object.assign(style, { paddingTop, paddingBottom });
        return whole;
      })
      .filter(Boolean);
  }

  /**
   * Whether the document scrolls sideways, for the theme suite on a phone:
   * its width, the viewport's, and the outermost drawn elements past the
   * viewport's inline end that no scroller of their own holds (the ones
   * that widen the document), by name.
   */
  function overflow() {
    const root = document.documentElement;
    const width = root.clientWidth;
    const scrollWidth = Math.max(root.scrollWidth, document.body.scrollWidth);
    const rtl = getComputedStyle(root).direction === "rtl";
    const held = (element) => {
      for (
        let at = element.parentElement;
        at && at !== document.body && at !== root;
        at = at.parentElement
      )
        if (getComputedStyle(at).overflowX !== "visible") return true;
      return false;
    };
    const past = (element) => {
      const box = element.getBoundingClientRect();
      return rtl ? box.left < -1 : box.right > width + 1;
    };
    const wide =
      scrollWidth > width + 1
        ? drawn()
            .filter(
              (element) =>
                getComputedStyle(element).position !== "fixed" &&
                past(element) &&
                !held(element),
            )
            .filter(
              (element, _, all) =>
                !all.some(
                  (other) => other !== element && other.contains(element),
                ),
            )
            .slice(0, 4)
            .map((element) => {
              const box = element.getBoundingClientRect();
              return `${describe(element)} (${Math.round(box.left)} to ${Math.round(box.right)})`;
            })
        : [];
    return { width, scrollWidth, wide };
  }

  window.__kozmosVue = {
    clicks,
    tapTarget,
    tapTargets,
    tapTargetsInView,
    overflow,
    look,
    describe,
    drawn,
    roots,
    outsideRoots,
    unresolvedReferences,
    hardCodedColours,
    densityControls,
    unnamedOwnedClasses,
    colourProvenance,
    holdDrawn,
    addHostRules,
    removeHostRules,
    ownedDeclarations,
    removeScopedRules,
    reset: () => {
      cachedRules = null;
    },
  };
}
