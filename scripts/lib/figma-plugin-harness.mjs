/**
 * A headless stand-in for the Figma Plugin API, so a painter in
 * `figma/foundations-importer/code.js` can be run from the terminal and its
 * output measured — the same way the web suites measure the DOM and the
 * Paparazzi goldens are measured with PIL.
 *
 * It models what the painters touch: frames, components, instances, text,
 * vectors, the auto-layout properties, fills and strokes, variable-bound
 * paints, shared plugin data, component properties and instance swaps. By
 * default it does not lay anything out: a text node's width is the sum of a
 * fixed advance per character, an auto-layout frame keeps the size it was
 * given. That is enough to assert the numbers a painter writes — a 64 square,
 * a counter placed 4 beyond its edge, a paint bound to a named variable — and
 * not enough to assert how Figma renders them. Inside `withAutoLayout` frames
 * hug, fill and place their children as the file does, after every write, so a
 * check can read the geometry a painter ends up with. It is a unit test of the
 * painter, not a picture of the file.
 *
 * `loadPlugin` evaluates the plugin source in a fresh context whose `figma`
 * global is this mock and returns the context, so every top-level function
 * of the plugin (the painters, the helpers) is reachable by name.
 */
import fs from "node:fs";
import path from "node:path";
import vm from "node:vm";

let nextId = 1;

const CHAR_ADVANCE = 0.55;

/**
 * A bound paint's opacity is what the file draws, and a token's own alpha
 * rides on it: rendered over REST on 2026-09-21, Backdrop's fill bound to
 * Overlay/Scrim held 0.502 and drew at 128/255, and IconButton's Glass fill
 * held 0.102. What the file did not keep is a strength laid on top of an
 * opaque token: CategoryTile's 5 % selection wash and 20 % ring and
 * DirectionStep's 10 % disc read back at 1, while CategoryField's 12 % wash,
 * painted by the same helper, kept its 0.12. So the mock keeps an opacity
 * equal to the bound token's own alpha, in both modes, and drops any other,
 * recording each drop: a check fails on a painter that lays a strength on a
 * bound paint instead of on the layer.
 */
export const boundPaintOpacityDrops = [];

let tokenAlphaByName = null;

// The alpha each variable's token carries, from the payload the importer
// writes: the same value in Light and Dark, or null when the modes differ
// or the token is not in the payload.
function tokenAlpha(name) {
  if (!tokenAlphaByName) {
    tokenAlphaByName = new Map();
    const payload = JSON.parse(
      fs.readFileSync(
        path.join(process.cwd(), "docs/figma-foundations-payload.json"),
        "utf8",
      ),
    );
    const byCanonical = new Map(
      payload.variables.map((variable) => [variable.canonicalName, variable]),
    );
    const alphaOf = (record, mode, depth = 0) => {
      if (!record || depth > 8) return null;
      if (record.kind === "alias") {
        const target = byCanonical.get(record.path);
        return target ? alphaOf(target.values[mode], mode, depth + 1) : null;
      }
      const raw = String(record.value).trim().toLowerCase();
      const hex = raw.match(/^#[0-9a-f]{6}([0-9a-f]{2})?$/);
      if (hex) return hex[1] ? Number.parseInt(hex[1], 16) / 255 : 1;
      const rgba = raw.match(/^rgba?\(([^)]+)\)$/);
      if (rgba) {
        const parts = rgba[1].split(",");
        return parts[3] === undefined ? 1 : Number.parseFloat(parts[3]);
      }
      return null;
    };
    for (const variable of payload.variables) {
      const light = alphaOf(variable.values.light, "light");
      const dark = alphaOf(variable.values.dark, "dark");
      tokenAlphaByName.set(
        variable.figmaName,
        light !== null && dark !== null && Math.abs(light - dark) < 0.002
          ? light
          : null,
      );
    }
  }
  return tokenAlphaByName.has(name) ? tokenAlphaByName.get(name) : null;
}

function storePaints(node, paints) {
  if (!Array.isArray(paints)) return paints;
  return paints.map((paint) => {
    if (
      paint &&
      paint.boundVariables &&
      paint.boundVariables.color &&
      typeof paint.opacity === "number" &&
      paint.opacity < 1
    ) {
      const token = String(paint.boundVariables.color.id).replace(
        /^VariableID:/,
        "",
      );
      const alpha = tokenAlpha(token);
      if (alpha !== null && Math.abs(paint.opacity - alpha) < 0.002) {
        return paint;
      }
      boundPaintOpacityDrops.push({
        node: node.name,
        opacity: paint.opacity,
        token,
        tokenAlpha: alpha,
      });
      const kept = { ...paint };
      delete kept.opacity;
      return kept;
    }
    return paint;
  });
}

// Every node a findOne or findAll visits, and the pages searches start on, so
// a check can hold a painter to the pages it should read: a lookup that walks
// the Components page costs 27k nodes in the live file.
export const searchStats = { visits: 0, pageSearches: {} };

export function resetSearchStats() {
  searchStats.visits = 0;
  searchStats.pageSearches = {};
}

function countPageSearch(name) {
  searchStats.pageSearches[name] = (searchStats.pageSearches[name] || 0) + 1;
}

// Figma couples a text's sizing, its truncation and its line limit, and no
// document says how. The file does, read over REST on 2026-09-22:
// - CategoryTile's label was set to auto height, then to truncate, then to two
//   lines, and read TRUNCATE (a fixed box that truncates), 14 high, with no line
//   limit: every long category name cut at one line. So truncation on a text
//   that sizes itself, with no line limit yet, fixes the box; and a fixed box
//   takes no line limit.
// - The Tree and navigation labels were set to TRUNCATE, then to HUG
//   vertically, and read auto height, truncation and a limit of 1. So HUG gives
//   a truncating box auto height and keeps the one line it showed.
// The state lives in one plain object, so clone() copies it whole rather than
// replaying it through these setters in some other order.
const TEXT_SIZING_FIELDS = {
  textAutoResize: "autoResize",
  textTruncation: "truncation",
  maxLines: "maxLines",
};
const TEXT_SIZING_SETTERS = {
  textAutoResize(value) {
    const sizing = this._textSizing;
    sizing.autoResize = value;
    if (value === "TRUNCATE") {
      sizing.truncation = "ENDING";
      sizing.maxLines = null;
    }
  },
  textTruncation(value) {
    const sizing = this._textSizing;
    sizing.truncation = value;
    if (
      value === "ENDING" &&
      sizing.maxLines === null &&
      (sizing.autoResize === "HEIGHT" ||
        sizing.autoResize === "WIDTH_AND_HEIGHT")
    ) {
      sizing.autoResize = "TRUNCATE";
    }
  },
  maxLines(value) {
    const sizing = this._textSizing;
    if (value !== null && value !== undefined) {
      if (sizing.truncation !== "ENDING") {
        throw new Error(
          "in set_maxLines: maxLines applies only when textTruncation is ENDING",
        );
      }
      if (
        sizing.autoResize !== "HEIGHT" &&
        sizing.autoResize !== "WIDTH_AND_HEIGHT"
      ) {
        throw new Error(
          "in set_maxLines: a fixed text box takes no line limit",
        );
      }
      if (!(value >= 1)) {
        throw new Error("in set_maxLines: the value must be >= 1");
      }
    }
    sizing.maxLines = value === undefined ? null : value;
  },
};
function defineTextSizing(node) {
  node._textSizing = {
    autoResize: "WIDTH_AND_HEIGHT",
    truncation: "DISABLED",
    maxLines: null,
  };
  for (const [key, field] of Object.entries(TEXT_SIZING_FIELDS)) {
    Object.defineProperty(node, key, {
      configurable: true,
      enumerable: false,
      get() {
        return this._textSizing[field];
      },
      set(value) {
        TEXT_SIZING_SETTERS[key].call(this, value);
        this.remeasure();
      },
    });
  }
}

// The text styles the mock knows, by id. A text bound to one takes its
// values, and writing any of them on the text with another value detaches the
// style, as Figma does: on 2026-10-05 Itinerary's From and To captions, set to
// upper case after their style was attached, read back over REST with no
// style, and the audit counted six text nodes missing one. A style the mock
// does not know (a bare `{ id }`) binds as before and never detaches.
const mockTextStyles = new Map();
const TEXT_STYLE_FIELDS = [
  "fontName",
  "fontSize",
  "lineHeight",
  "letterSpacing",
  "paragraphSpacing",
  "textCase",
  "textDecoration",
];

/** A text style for `figma.createTextStyle`, as a Figma TextStyle carries it. */
export function createMockTextStyle() {
  const style = {
    id: `S:mock-${mockTextStyles.size + 1}`,
    type: "TEXT",
    name: "",
    description: "",
    fontName: { family: "Inter", style: "Regular" },
    fontSize: 12,
    lineHeight: { unit: "PIXELS", value: 16 },
    letterSpacing: { unit: "PERCENT", value: 0 },
    paragraphSpacing: 0,
    textCase: "ORIGINAL",
    textDecoration: "NONE",
  };
  mockTextStyles.set(style.id, style);
  return style;
}

/** Writing a style's field on its text with another value detaches it. */
/** A text style the mock holds, by the id a text carries. */
export const mockTextStyleById = (id) => mockTextStyles.get(id);

function detachOverriddenStyle(node, field, value) {
  const style = mockTextStyles.get(node.textStyleId);
  if (style && JSON.stringify(style[field]) !== JSON.stringify(value)) {
    node.textStyleId = "";
  }
}

// fontSize and lineHeight have accessors of their own on MockNode.
const TEXT_STYLE_OWN_FIELDS = new Set(["fontSize", "lineHeight"]);

function defineTextStyleFields(node) {
  node._textStyleValues = {};
  for (const field of TEXT_STYLE_FIELDS) {
    if (TEXT_STYLE_OWN_FIELDS.has(field)) continue;
    Object.defineProperty(node, field, {
      configurable: true,
      enumerable: false,
      get() {
        return this._textStyleValues[field];
      },
      set(value) {
        detachOverriddenStyle(this, field, value);
        this._textStyleValues[field] = value;
      },
    });
  }
}

/**
 * The bounds of an SVG path written in absolute M, L, H, V, Q, C and Z
 * commands, with each curve's extremes, or null for anything else (relative
 * commands, arcs, smooth curves), which the caller then treats as filling its
 * frame.
 */
export function svgPathBounds(d) {
  if (!d || /[a-y]/.test(d.replace(/e[-+]?\d/gi, "")) || /[AST]/.test(d))
    return null;
  const tokens = d.match(/[MLHVQCZ]|-?\d*\.?\d+(?:e[-+]?\d+)?/gi) || [];
  let i = 0;
  let command = null;
  let x = 0;
  let y = 0;
  const xs = [];
  const ys = [];
  const add = (px, py) => {
    xs.push(px);
    ys.push(py);
  };
  const num = () => Number(tokens[i++]);
  // Points along a quadratic or cubic where the derivative is zero, per axis.
  const quadExtremes = (p0, p1, p2) => {
    const den = p0 - 2 * p1 + p2;
    if (den === 0) return [];
    const t = (p0 - p1) / den;
    return t > 0 && t < 1 ? [t] : [];
  };
  const cubicExtremes = (p0, p1, p2, p3) => {
    const a = -p0 + 3 * p1 - 3 * p2 + p3;
    const b = 2 * (p0 - 2 * p1 + p2);
    const c = p1 - p0;
    const roots = [];
    if (Math.abs(a) < 1e-12) {
      if (Math.abs(b) > 1e-12) roots.push(-c / b);
    } else {
      const disc = b * b - 4 * a * c;
      if (disc >= 0) {
        roots.push(
          (-b + Math.sqrt(disc)) / (2 * a),
          (-b - Math.sqrt(disc)) / (2 * a),
        );
      }
    }
    return roots.filter((t) => t > 0 && t < 1);
  };
  while (i < tokens.length) {
    if (/^[MLHVQCZ]$/i.test(tokens[i])) command = tokens[i++].toUpperCase();
    if (command === "Z") continue;
    if (command === "M" || command === "L") {
      x = num();
      y = num();
      add(x, y);
      if (command === "M") command = "L";
    } else if (command === "H") {
      x = num();
      add(x, y);
    } else if (command === "V") {
      y = num();
      add(x, y);
    } else if (command === "Q") {
      const [x1, y1, x2, y2] = [num(), num(), num(), num()];
      for (const t of quadExtremes(x, x1, x2)) {
        add(
          (1 - t) ** 2 * x + 2 * (1 - t) * t * x1 + t * t * x2,
          (1 - t) ** 2 * y + 2 * (1 - t) * t * y1 + t * t * y2,
        );
      }
      for (const t of quadExtremes(y, y1, y2)) {
        add(
          (1 - t) ** 2 * x + 2 * (1 - t) * t * x1 + t * t * x2,
          (1 - t) ** 2 * y + 2 * (1 - t) * t * y1 + t * t * y2,
        );
      }
      x = x2;
      y = y2;
      add(x, y);
    } else if (command === "C") {
      const [x1, y1, x2, y2, x3, y3] = [
        num(),
        num(),
        num(),
        num(),
        num(),
        num(),
      ];
      const at = (t, p0, p1, p2, p3) =>
        (1 - t) ** 3 * p0 +
        3 * (1 - t) ** 2 * t * p1 +
        3 * (1 - t) * t * t * p2 +
        t ** 3 * p3;
      for (const t of [
        ...cubicExtremes(x, x1, x2, x3),
        ...cubicExtremes(y, y1, y2, y3),
      ]) {
        add(at(t, x, x1, x2, x3), at(t, y, y1, y2, y3));
      }
      x = x3;
      y = y3;
      add(x, y);
    } else {
      return null;
    }
  }
  if (!xs.length) return null;
  const minX = Math.min(...xs);
  const minY = Math.min(...ys);
  return {
    x: minX,
    y: minY,
    width: Math.max(...xs) - minX,
    height: Math.max(...ys) - minY,
  };
}

// Every node by id, as the document resolves an id: a painter's component
// need not sit on a page for an instance swap to find it.
const nodesById = new Map();

// Figma does not document every default a new node starts with (whether a
// frame clips, where a stroke sits). A check that must not lean on one runs
// its painter under the opposite default, per node type, through this.
const nodeDefaults = {};

/**
 * Makes `node` keep a gradient paint but drop its stops' variable bindings, as
 * Figma may without throwing: what a painter's read-back must notice.
 */
export function dropGradientStopBindings(node) {
  let kept = node.fills;
  Object.defineProperty(node, "fills", {
    configurable: true,
    get: () => kept,
    set: (paints) => {
      kept = paints.map((paint) =>
        paint.gradientStops
          ? Object.assign({}, paint, {
              gradientStops: paint.gradientStops.map((stop) => ({
                position: stop.position,
                color: stop.color,
              })),
            })
          : paint,
      );
    },
  });
  return node;
}

/** Runs `run` with new nodes of each type starting from `defaults`. */
export async function withNodeDefaults(defaults, run) {
  const saved = Object.assign({}, nodeDefaults);
  Object.assign(nodeDefaults, defaults);
  try {
    return await run();
  } finally {
    for (const key of Object.keys(nodeDefaults)) delete nodeDefaults[key];
    Object.assign(nodeDefaults, saved);
  }
}

// What an instance has of its own; the rest it reads from its main component.
const OWN_TO_AN_INSTANCE = new Set([
  "id",
  "parent",
  "children",
  "type",
  "name",
  "mainComponent",
  "isExposedInstance",
  "componentProperties",
  "componentPropertyDefinitions",
  "_componentPropertyReferences",
  "variantProperties",
  "description",
  "documentationLinks",
  "_x",
  "_y",
  "width",
  "height",
  "requestedSize",
  "visible",
  "constraints",
  "_layoutPositioning",
  "layoutAlign",
  "layoutGrow",
  "sharedPluginData",
  "pluginData",
  "explicitVariableModes",
]);

export class MockNode {
  constructor(type, name) {
    this.id = `${nextId++}:${nextId}`;
    nodesById.set(this.id, this);
    this.type = type;
    this.name = name || type;
    this.parent = null;
    this.children = [];
    this.x = 0;
    this.y = 0;
    this.width = 100;
    this.height = 100;
    this.visible = true;
    this.opacity = 1;
    this.fills = [];
    this.strokes = [];
    this.strokeWeight = 1;
    this.strokeAlign = "INSIDE";
    this.dashPattern = [];
    this.effects = [];
    this.cornerRadius = 0;
    this.clipsContent = false;
    this.layoutMode = "NONE";
    this.primaryAxisSizingMode = "AUTO";
    this.counterAxisSizingMode = "AUTO";
    this.primaryAxisAlignItems = "MIN";
    this.counterAxisAlignItems = "MIN";
    this.itemSpacing = 0;
    this.paddingLeft = 0;
    this.paddingRight = 0;
    this.paddingTop = 0;
    this.paddingBottom = 0;
    this.layoutPositioning = "AUTO";
    this.layoutSizingHorizontal = "FIXED";
    this.layoutSizingVertical = "FIXED";
    this.constraints = { horizontal: "MIN", vertical: "MIN" };
    this.rotation = 0;
    this.sharedPluginData = {};
    this.pluginData = {};
    this.componentPropertyReferences = null;
    this.boundVariables = {};
    // Collection id to mode id, as setExplicitVariableModeForCollection sets it.
    this.explicitVariableModes = {};
    if (type === "TEXT") {
      this.textStyleId = "";
      defineTextStyleFields(this);
      this.characters = "";
      this.fontName = { family: "Inter", style: "Regular" };
      this.fontSize = 12;
      this.lineHeight = { unit: "PIXELS", value: 16 };
      this.letterSpacing = { unit: "PERCENT", value: 0 };
      defineTextSizing(this);
      this.textAutoResize = "WIDTH_AND_HEIGHT";
      this.textAlignHorizontal = "LEFT";
      this.textAlignVertical = "TOP";
      this.textDecoration = "NONE";
      this.textCase = "ORIGINAL";
      this.paragraphSpacing = 0;
      this.textTruncation = "DISABLED";
      this.maxLines = null;
    }
    if (type === "COMPONENT_SET" || type === "COMPONENT") {
      this.componentPropertyDefinitions = {};
      this.description = "";
      this.documentationLinks = [];
    }
    if (type === "COMPONENT") {
      this.variantProperties = null;
    }
    if (type === "INSTANCE") {
      this.mainComponent = null;
      this.isExposedInstance = false;
    }
    Object.assign(this, nodeDefaults[type]);
  }

  // A layer takes its property's default the moment it is bound, whatever it
  // said before, because a set's TEXT property has one default for every
  // variant. TourStep's six variants, painted with six sets of words on
  // 2026-11-01, all read the one default in the live file: Welcome the step's
  // eyebrow, Warning the info tone's words, Last step "2 of 4" over a full bar.
  get componentPropertyReferences() {
    return this._componentPropertyReferences;
  }

  set componentPropertyReferences(value) {
    this._componentPropertyReferences = value;
    if (this.type !== "TEXT" || !value || !value.characters) return;
    for (let node = this.parent; node; node = node.parent) {
      if (node.type === "INSTANCE") return;
      const definition =
        node.componentPropertyDefinitions &&
        node.componentPropertyDefinitions[value.characters];
      if (definition) {
        this.characters = definition.defaultValue;
        return;
      }
    }
  }

  // A floor on a frame's height, which a hug axis stops at. Bound to a
  // variable it reads the variable's value in Figma; here the painter writes
  // the value as well, as it does for every other bound field.
  get minHeight() {
    return this._minHeight === undefined ? null : this._minHeight;
  }

  set minHeight(value) {
    this._minHeight = value;
    settleAutoLayout(this.parent || this);
  }

  // The same floor on a frame's width: a hug axis stops at it.
  get minWidth() {
    return this._minWidth === undefined ? null : this._minWidth;
  }

  set minWidth(value) {
    this._minWidth = value;
    settleAutoLayout(this.parent || this);
  }

  // Ceilings on a hug axis: the frame hugs what is in it up to them, and
  // clips (or overflows) what is past them. DynamicIsland's expanded card
  // hugs its regions from 84 to 160, its minimal from 36.67 to 45
  // (decision 240).
  get maxHeight() {
    return this._maxHeight === undefined ? null : this._maxHeight;
  }

  set maxHeight(value) {
    this._maxHeight = value;
    settleAutoLayout(this.parent || this);
  }

  get maxWidth() {
    return this._maxWidth === undefined ? null : this._maxWidth;
  }

  set maxWidth(value) {
    this._maxWidth = value;
    settleAutoLayout(this.parent || this);
  }

  // A vector's shape. The Core Library opens with dynamic page loading, and
  // there Figma refuses the synchronous setter: "in set_vectorNetwork: Cannot
  // call with documentAccess: dynamic-page. Use node.setVectorNetworkAsync
  // instead." The first Mixed Switch and ToggleButton failed so in the owner's
  // Update of 20 Nov, while this stand-in took the setter. Now it refuses it
  // as Figma does, and reads back what setVectorNetworkAsync wrote.
  get vectorNetwork() {
    return this._vectorNetwork === undefined ? null : this._vectorNetwork;
  }

  set vectorNetwork(_value) {
    throw new Error(
      "in set_vectorNetwork: Cannot call with documentAccess: dynamic-page. Use node.setVectorNetworkAsync instead.",
    );
  }

  async setVectorNetworkAsync(value) {
    this._vectorNetwork = value;
  }

  get layoutPositioning() {
    return this._layoutPositioning;
  }

  set layoutPositioning(value) {
    if (
      autoLayout.on &&
      value === "ABSOLUTE" &&
      !isAutoLayoutNode(this.parent)
    ) {
      throw new Error(
        "in set_layoutPositioning: can only set layoutPositioning on a child of an auto-layout frame",
      );
    }
    this._layoutPositioning = value;
    settleAutoLayout(this.parent);
  }

  // See `layOut`: a flow child's place is its frame's.
  get x() {
    return this._x;
  }

  set x(value) {
    if (!ignoresPlacement(this)) this._x = value;
  }

  get y() {
    return this._y;
  }

  set y(value) {
    if (!ignoresPlacement(this)) this._y = value;
  }

  get fills() {
    return this._fills;
  }

  set fills(value) {
    this._fills = storePaints(this, value);
  }

  get strokes() {
    return this._strokes;
  }

  set strokes(value) {
    this._strokes = storePaints(this, value);
    this.holdAutoLayoutMinimum();
  }

  // See AUTO_LAYOUT_BOX_FIELDS.
  holdAutoLayoutMinimum() {
    const box = this._box;
    if (!box || !box.layoutMode || box.layoutMode === "NONE") return;
    const stroked =
      this.strokesIncludedInLayout !== false &&
      Array.isArray(this._strokes) &&
      this._strokes.some((paint) => paint && paint.visible !== false);
    const stroke = (side) => (stroked ? strokeOnSide(this, side) : 0);
    const width =
      (box.paddingLeft || 0) +
      (box.paddingRight || 0) +
      stroke("Left") +
      stroke("Right");
    const height =
      (box.paddingTop || 0) +
      (box.paddingBottom || 0) +
      stroke("Top") +
      stroke("Bottom");
    if (this.width < width) this.width = width;
    if (this.height < height) this.height = height;
  }

  // A text's size and leading, as Figma keeps them: a literal written to a
  // field bound to a variable drops the binding. Apply Text Styles wrote
  // literals before attaching a style and unbound 4,957 texts in the live
  // file on 2026-09-21; a painter binds after it writes.
  get fontSize() {
    return this._fontSize;
  }

  set fontSize(value) {
    detachOverriddenStyle(this, "fontSize", value);
    this._fontSize = value;
    if (this.boundVariables) delete this.boundVariables.fontSize;
  }

  get lineHeight() {
    return this._lineHeight;
  }

  set lineHeight(value) {
    detachOverriddenStyle(this, "lineHeight", value);
    this._lineHeight = value;
    if (this.boundVariables) delete this.boundVariables.lineHeight;
  }

  get characters() {
    return this._characters || "";
  }

  set characters(value) {
    this._characters = value;
    this.remeasure();
  }

  remeasure() {
    if (this.type !== "TEXT") return;
    const size = typeof this.fontSize === "number" ? this.fontSize : 12;
    const line =
      this.lineHeight && typeof this.lineHeight.value === "number"
        ? this.lineHeight.value
        : size * 1.3;
    const measured = this.characters.length * size * CHAR_ADVANCE;
    if (this.textAutoResize === "WIDTH_AND_HEIGHT") {
      this.width = Math.max(1, measured);
      this.height = line;
    } else if (this.textAutoResize === "HEIGHT") {
      const lines = Math.max(1, Math.ceil(measured / Math.max(1, this.width)));
      const capped =
        typeof this.maxLines === "number"
          ? Math.min(lines, this.maxLines)
          : lines;
      this.height = capped * line;
    }
    settleAutoLayout(this.parent);
  }

  appendChild(child) {
    if (child.parent) child.parent.removeChild(child);
    child.parent = this;
    this.children.push(child);
    settleAutoLayout(this);
  }

  insertChild(index, child) {
    if (child.parent) child.parent.removeChild(child);
    child.parent = this;
    this.children.splice(index, 0, child);
    settleAutoLayout(this);
  }

  removeChild(child) {
    const index = this.children.indexOf(child);
    if (index !== -1) this.children.splice(index, 1);
    child.parent = null;
    settleAutoLayout(this);
  }

  remove() {
    if (this.parent) this.parent.removeChild(this);
    this.removed = true;
  }

  resize(width, height) {
    this.takeSize(width, height, true);
  }

  // `resize` carries the children's constraints with it, and
  // `resizeWithoutConstraints` does not, as in Figma.
  takeSize(width, height, constrained) {
    const from = { width: this.width, height: this.height };
    this.width = width;
    this.height = height;
    this.requestedSize = { width, height };
    this.holdAutoLayoutMinimum();
    if (!autoLayout.on) return;
    if (constrained) followConstraints(this, from.width, from.height);
    if (this.type === "TEXT") this.remeasure();
    settleAutoLayout(this);
  }

  setExplicitVariableModeForCollection(collection, modeId) {
    const id = typeof collection === "string" ? collection : collection.id;
    this.explicitVariableModes = {
      ...this.explicitVariableModes,
      [id]: modeId,
    };
  }

  resizeWithoutConstraints(width, height) {
    this.takeSize(width, height, false);
  }

  // The Scale tool: the node and everything in it, an instance's layers too,
  // which no other call can size. A number it changes is no longer a
  // variable's. That an instance's own layers take it is what `scaleFactor`
  // on an instance says; it has not been seen in the live file.
  rescale(scale) {
    const walk = (node) => {
      for (const field of [
        "strokeWeight",
        "cornerRadius",
        "itemSpacing",
        "paddingLeft",
        "paddingRight",
        "paddingTop",
        "paddingBottom",
        "fontSize",
      ])
        if (typeof node[field] === "number") {
          node[field] *= scale;
          delete node.boundVariables[field];
        }
      delete node.boundVariables.width;
      delete node.boundVariables.height;
      node.width *= scale;
      node.height *= scale;
      node.requestedSize = { width: node.width, height: node.height };
      for (const child of node.children) walk(child);
    };
    walk(this);
    settleAutoLayout(this);
  }

  findOne(predicate) {
    if (this.type === "PAGE") countPageSearch(this.name);
    for (const child of this.children) {
      searchStats.visits += 1;
      if (predicate(child)) return child;
      const nested = child.findOne(predicate);
      if (nested) return nested;
    }
    return null;
  }

  findAll(predicate) {
    if (this.type === "PAGE") countPageSearch(this.name);
    const out = [];
    for (const child of this.children) {
      searchStats.visits += 1;
      if (!predicate || predicate(child)) out.push(child);
      out.push(...child.findAll(predicate));
    }
    return out;
  }

  findChild(predicate) {
    return this.children.find(predicate) || null;
  }

  findChildren(predicate) {
    return this.children.filter(predicate);
  }

  async loadAsync() {}

  setSharedPluginData(namespace, key, value) {
    this.sharedPluginData[`${namespace}/${key}`] = value;
  }

  getSharedPluginData(namespace, key) {
    return this.sharedPluginData[`${namespace}/${key}`] || "";
  }

  setPluginData(key, value) {
    this.pluginData[key] = value;
  }

  getPluginData(key) {
    return this.pluginData[key] || "";
  }

  setBoundVariable(field, variable) {
    this.boundVariables[field] = variable
      ? { type: "VARIABLE_ALIAS", id: variable.id }
      : undefined;
  }

  async setTextStyleIdAsync(id) {
    // The style's own values arrive with it: they are no override, and
    // they leave any variable binding where it was.
    const style = mockTextStyles.get(id);
    if (style) {
      for (const field of TEXT_STYLE_FIELDS) {
        const value = structuredClone(style[field]);
        if (field === "fontSize") this._fontSize = value;
        else if (field === "lineHeight") this._lineHeight = value;
        else this._textStyleValues[field] = value;
      }
    }
    this.textStyleId = id;
  }

  clone() {
    const copy = new MockNode(this.type, this.name);
    for (const key of Object.keys(this)) {
      if (key === "children" || key === "parent" || key === "id") continue;
      const value = this[key];
      // A cloned instance is an instance of the same main component, as in
      // Figma. Copied, the main component dragged its parent, and through it
      // the whole document, into every clone of a nested instance.
      copy[key] =
        key === "mainComponent"
          ? value
          : value && typeof value === "object"
            ? structuredClone(value)
            : value;
    }
    // A layer keeps how it sizes in its copy: an instance's FILL text still
    // fills when a property changes its words.
    if (this[layoutSizingValues]) {
      copy[layoutSizingValues] = { ...this[layoutSizingValues] };
    }
    for (const child of this.children) copy.appendChild(child.clone());
    return copy;
  }

  createInstance() {
    if (this.type !== "COMPONENT") {
      throw new Error("createInstance on a non-component");
    }
    const instance = this.clone();
    instance.type = "INSTANCE";
    instance.mainComponent = this;
    instance.isExposedInstance = false;
    instance.variantProperties = null;
    instance.componentProperties = {};
    return instance;
  }

  async getMainComponentAsync() {
    return this.mainComponent;
  }

  // A component's slot, as ComponentNode.createSlot() makes one: a SLOT child
  // of the component and a SLOT property, on the set when the component is
  // one of its variants, that the slot's content references. Not modelled
  // until GAP-169, a painter's slot fell back to a frame here, which binds
  // nothing, so no check could see a slot property reach its node.
  createSlot() {
    if (this.type !== "COMPONENT") {
      throw new Error("createSlot on a non-component");
    }
    const slot = new MockNode("SLOT", "Slot");
    this.appendChild(slot);
    const owner =
      this.parent && this.parent.type === "COMPONENT_SET" ? this.parent : this;
    const key = owner.addComponentProperty("Slot", "SLOT", "");
    slot.componentPropertyReferences = { slotContentId: key };
    return slot;
  }

  // An instance draws its main component: once that is painted anew, or the
  // instance is moved to a sibling variant, its paint, its corner and its
  // layers are the main component's of that moment. Its own place, size, name
  // and property values stay. What a painter had set over a layer inside it
  // goes with the layer, as an Update's own redrawing takes it in Figma, so a
  // painter that keeps an instance has to set it again. Not modelled until
  // decision 301, a counter kept in a Badge read its old fill for good.
  followMainComponent() {
    const main = this.mainComponent;
    if (this.type !== "INSTANCE" || !main) return;
    for (const key of Object.keys(main)) {
      if (OWN_TO_AN_INSTANCE.has(key)) continue;
      const value = main[key];
      this[key] =
        value && typeof value === "object" ? structuredClone(value) : value;
    }
    for (const child of [...this.children]) this.removeChild(child);
    for (const child of main.children) this.appendChild(child.clone());
    for (const [key, value] of Object.entries(this.componentProperties || {})) {
      if (key.includes("#")) this.setProperties({ [key]: value });
    }
  }

  // An instance's own overrides. Only the name is modelled, and Figma resets
  // it with the rest: an instance renamed "Pointr Source" reads as its main
  // component's name again ("search-md") after resetOverrides(). Not
  // modelled until 2026-10-05, the reset passed here while in the file it
  // made every second Curated Icons run redraw every source it had kept.
  resetOverrides() {
    if (this.type === "INSTANCE" && this.mainComponent)
      this.name = this.mainComponent.name;
  }

  setProperties(properties) {
    if (this.type !== "INSTANCE")
      throw new Error("setProperties on a non-instance");
    // A variant axis of the main component's set moves the instance to the
    // sibling variant those values name, as Figma does. Not modelled until
    // GAP-154, a nested field set to Action=None kept drawing its copy.
    const set =
      this.mainComponent &&
      this.mainComponent.parent &&
      this.mainComponent.parent.type === "COMPONENT_SET"
        ? this.mainComponent.parent
        : null;
    const axes = new Set();
    if (set) {
      const parse = (name) =>
        Object.fromEntries(
          name
            .split(",")
            .map((part) => part.split("=").map((side) => side.trim()))
            .filter((pair) => pair.length === 2),
        );
      const current = parse(this.mainComponent.name);
      for (const axis of Object.keys(current)) axes.add(axis);
      const wanted = { ...current };
      let moved = false;
      for (const [key, value] of Object.entries(properties)) {
        if (!key.includes("#") && key in current && current[key] !== value) {
          wanted[key] = value;
          moved = true;
        }
      }
      if (moved) {
        const target = set.children.find((child) => {
          if (child.type !== "COMPONENT") return false;
          const values = parse(child.name);
          return Object.keys(wanted).every((k) => values[k] === wanted[k]);
        });
        if (target) {
          this.mainComponent = target;
          this.followMainComponent();
        }
      }
    }
    for (const [key, value] of Object.entries(properties)) {
      const base = key.split("#")[0];
      // Figma reads a variant axis back as its type and its value. The other
      // kinds are still kept bare here.
      this.componentProperties[key] = axes.has(key)
        ? { type: "VARIANT", value }
        : value;
      // A BOOLEAN shows or hides every layer bound to it, and the instance
      // lays itself out again. Not modelled until decision 314, RouteSummary's
      // End, whose four rooms change the card's own height.
      if (typeof value === "boolean") {
        for (const node of this.findAll(
          (candidate) =>
            candidate.componentPropertyReferences &&
            candidate.componentPropertyReferences.visible === key,
        )) {
          node.visible = value;
        }
        settleAutoLayout(this);
        continue;
      }
      // An instance swap puts the chosen component's layers in the nested
      // instance, at the nested instance's size and name. What the layers it
      // replaced carried — a tint — goes with them.
      const swapped = this.findAll(
        (node) =>
          node.type === "INSTANCE" &&
          node.componentPropertyReferences &&
          node.componentPropertyReferences.mainComponent &&
          node.componentPropertyReferences.mainComponent.split("#")[0] === base,
      );
      if (swapped.length && typeof value === "string") {
        const component = nodesById.get(value);
        if (!component || component.type !== "COMPONENT") {
          throw new Error(`in setProperties: no component ${value} to swap in`);
        }
        for (const nested of swapped) {
          for (const child of [...nested.children]) nested.removeChild(child);
          for (const child of component.children) {
            nested.appendChild(child.clone());
          }
          nested.mainComponent = component;
        }
      }
      const text = this.findOne(
        (node) =>
          node.type === "TEXT" &&
          node.componentPropertyReferences &&
          node.componentPropertyReferences.characters &&
          node.componentPropertyReferences.characters.split("#")[0] === base,
      );
      if (text && typeof value === "string") text.characters = value;
    }
  }

  addComponentProperty(name, type, defaultValue, options) {
    const key = `${name}#${nextId++}:0`;
    this.componentPropertyDefinitions[key] = {
      type,
      defaultValue,
      preferredValues: options && options.preferredValues,
    };
    return key;
  }

  editComponentProperty(name, patch) {
    const definition = this.componentPropertyDefinitions[name];
    if (!definition) throw new Error(`no property ${name}`);
    Object.assign(definition, patch);
    if (definition.type === "TEXT" && "defaultValue" in patch) {
      for (const layer of this.layersBoundTo(name)) {
        layer.characters = definition.defaultValue;
      }
    }
    return name;
  }

  // The layers keep their words and lose the reference, as in Figma.
  deleteComponentProperty(name) {
    delete this.componentPropertyDefinitions[name];
    for (const layer of this.layersBoundTo(name)) {
      const references = { ...layer._componentPropertyReferences };
      for (const field of Object.keys(references)) {
        if (references[field] === name) delete references[field];
      }
      layer._componentPropertyReferences = references;
    }
  }

  // A plain walk: this is no search a painter makes, and an instance's layers
  // answer to their own main component's properties.
  layersBoundTo(name) {
    const found = [];
    (function walk(node) {
      for (const child of node.children) {
        const references = child._componentPropertyReferences;
        if (references && Object.values(references).includes(name)) {
          found.push(child);
        }
        if (child.type !== "INSTANCE") walk(child);
      }
    })(this);
    return found;
  }
}

/** A component set whose variants are named `Axis=Value, …`. */
export function mockComponentSet(name, variants) {
  const set = new MockNode("COMPONENT_SET", name);
  for (const { properties, build } of variants) {
    const variant = new MockNode("COMPONENT");
    variant.name = Object.entries(properties)
      .map(([axis, value]) => `${axis}=${value}`)
      .join(", ");
    variant.variantProperties = { ...properties };
    if (build) build(variant);
    set.appendChild(variant);
  }
  return set;
}

/** A curated icon source: a 24 component holding one stroked vector. */
/** A wayfinding source, as Curated Icons draws it: solid shapes, no stroke. */
export function mockWayfindingIconComponent(name) {
  const component = new MockNode("COMPONENT", `Icon / ${name}`);
  component.resize(24, 24);
  const vector = new MockNode("VECTOR", "Vector");
  vector.resize(24, 24);
  vector.fills = [
    { type: "SOLID", color: { r: 0, g: 0, b: 0 }, opacity: 1, visible: true },
  ];
  component.appendChild(vector);
  return component;
}

export function mockIconComponent(name) {
  const component = new MockNode("COMPONENT", `Icon / ${name}`);
  component.resize(24, 24);
  const vector = new MockNode("VECTOR", "Vector");
  vector.resize(24, 24);
  vector.strokes = [
    { type: "SOLID", color: { r: 0, g: 0, b: 0 }, opacity: 1, visible: true },
  ];
  vector.strokeWeight = 2;
  component.appendChild(vector);
  return component;
}

// An auto-layout frame is never smaller than its padding, nor than its stroke
// on each side when it has one: every frame in the live file lays its stroke
// out (strokesIncludedInLayout, the runtime's default, which no painter sets).
// No document says so; the file did, over REST on 2026-09-22. DynamicIsland's
// three slots were made 24 high with 12 above and below, took a 1px stroke,
// then had that padding cut to 3 and to 1 — and read 26, whatever their
// padding and their label, while every slot made taller than 26 kept its
// size. So a frame grows the moment its padding and stroke outgrow it, and a
// fixed frame does not shrink back when the padding falls. `requestedSize`
// keeps the size a painter last asked for, so a check can find every frame
// that did not get it.
const AUTO_LAYOUT_BOX_FIELDS = [
  "layoutMode",
  "paddingLeft",
  "paddingRight",
  "paddingTop",
  "paddingBottom",
  "strokeWeight",
];
for (const field of AUTO_LAYOUT_BOX_FIELDS) {
  Object.defineProperty(MockNode.prototype, field, {
    configurable: true,
    get() {
      return this._box ? this._box[field] : undefined;
    },
    set(value) {
      if (!this._box) this._box = {};
      this._box[field] = value;
      // One weight for all four sides replaces what each had of its own.
      if (field === "strokeWeight")
        for (const side of STROKE_SIDES)
          delete this._box[`stroke${side}Weight`];
      this.holdAutoLayoutMinimum();
    },
  });
}

// An edge on some sides alone, as an input bar's top line: each side is laid
// out at its own weight, as a border of the web's is.
const STROKE_SIDES = ["Top", "Right", "Bottom", "Left"];
for (const side of STROKE_SIDES) {
  Object.defineProperty(MockNode.prototype, `stroke${side}Weight`, {
    configurable: true,
    get() {
      return this._box ? this._box[`stroke${side}Weight`] : undefined;
    },
    set(value) {
      if (!this._box) this._box = {};
      this._box[`stroke${side}Weight`] = value;
      this.holdAutoLayoutMinimum();
    },
  });
}
function strokeOnSide(node, side) {
  const own = node[`stroke${side}Weight`];
  const weight = typeof own === "number" ? own : node.strokeWeight;
  return typeof weight === "number" ? weight : 0;
}

/** Auto-layout frames under `root` that are not the size last asked of them. */
export function framesLargerThanAsked(root) {
  const found = [];
  (function walk(node) {
    const asked = node.requestedSize;
    if (
      asked &&
      isAutoLayoutNode(node) &&
      (node.width > asked.width || node.height > asked.height)
    ) {
      found.push(node);
    }
    for (const child of node.children || []) walk(child);
  })(root);
  return found;
}

// Figma's rules for layout sizing, with its own messages, so a painter that
// asks for one Figma refuses is caught here rather than in the live file's
// run log: HUG takes an auto-layout frame, or text inside one; FILL takes a
// child of an auto-layout frame. The plugin's setters catch and record a
// refusal, as they do in Figma.
const layoutSizingValues = Symbol("layoutSizing");
function isAutoLayoutNode(node) {
  return Boolean(node && node.layoutMode && node.layoutMode !== "NONE");
}

/**
 * Auto layout as the file does it, after every write, for what runs inside
 * `withAutoLayout`. None of this is documented; each rule is read from the
 * live TourStep set over REST on 2026-11-01. The painter that drew it, replayed
 * here, lands within a pixel of its 127 nodes and its 2692 by 388, apart from
 * what CHAR_ADVANCE sets: a self-sizing text's width and the row it shares.
 *
 * - A frame hugs its flow children, its padding and a laid-out stroke, on the
 *   axes it hugs, and a fixed axis keeps its size whatever its children do. So
 *   an instance of a fixed variant keeps its width when its label changes: the
 *   label is a text sizing itself, and it runs out of both sides, because the
 *   button centres it. Footer's Button instances read 96 wide over labels of
 *   144, 126 and 115.
 * - A hug frame with no flow child left holds the size it had. An absolute
 *   layer starts in the flow, so the frame takes it in, padding and all, and
 *   stays there when the layer goes absolute.
 * - A stretched child keeps whatever margin it has as its parent changes size,
 *   by the parent's change. Together with the last rule, a layer that goes in
 *   the height of a padded hug frame keeps a margin of the padding for good:
 *   Instruction Fill and Edge read 39 in 55 on all four variants, the frame
 *   hugging its two lines and the layers 16 short of it.
 * - A layer starts as a flow child. Its x and y are the frame's until it leaves
 *   the flow, so one written before it does is lost; it stays where it was when
 *   it leaves, and goes absolute only in an auto-layout frame. A frame with
 *   flow children left hugs them again, so a corner layer costs a card nothing.
 * - `minHeight` is a floor on a hug axis: the frame hugs what is in it and
 *   stops there, as the panel's Min H does. Unlike the rules above, this one
 *   was not read off the live file: Accordion's boxed Update is its first
 *   read-back. `minWidth` is the same floor on the width: MapEditToolbar's
 *   items hug their labels and stop at 56, as React's min-inline-size does.
 * - `maxHeight` and `maxWidth` are ceilings on a hug axis, as Figma's Max H
 *   and Max W are: the frame hugs what is in it up to them.
 * - `layoutWrap` is not modelled: a row that would wrap overflows here, which
 *   is the worse of the two for a check to read.
 */
const autoLayout = { on: false, settling: false };

/** Runs `run` with frames laying themselves out after every write. */
export async function withAutoLayout(run) {
  const saved = autoLayout.on;
  autoLayout.on = true;
  try {
    return await run();
  } finally {
    autoLayout.on = saved;
  }
}

function settleAutoLayout(node) {
  if (!autoLayout.on || autoLayout.settling || !node) return;
  let top = node;
  while (isAutoLayoutNode(top.parent)) top = top.parent;
  if (!isAutoLayoutNode(top)) return;
  autoLayout.settling = true;
  try {
    layOut(top);
  } finally {
    autoLayout.settling = false;
  }
}

const inFlow = (node) =>
  node.children.filter(
    (child) =>
      child.layoutPositioning !== "ABSOLUTE" && child.visible !== false,
  );

// A write to a flow child's x or y does nothing in the file, where the frame
// lays it out. `settling` is the frame itself, placing it.
const ignoresPlacement = (node) =>
  autoLayout.on &&
  !autoLayout.settling &&
  isAutoLayoutNode(node.parent) &&
  node.layoutPositioning !== "ABSOLUTE";

const hugsAxis = (node, axis) =>
  isAutoLayoutNode(node) &&
  ((axis === "width") === (node.layoutMode === "HORIZONTAL")
    ? node.primaryAxisSizingMode
    : node.counterAxisSizingMode) === "AUTO";

function laidOutStroke(node) {
  const stroked =
    node.strokesIncludedInLayout !== false &&
    Array.isArray(node.strokes) &&
    node.strokes.some((paint) => paint && paint.visible !== false);
  const on = (side) => (stroked ? strokeOnSide(node, side) : 0);
  return {
    top: on("Top"),
    right: on("Right"),
    bottom: on("Bottom"),
    left: on("Left"),
  };
}

// Space-between is Figma's auto gap: the item spacing is ignored.
const flowGap = (node, count) =>
  node.primaryAxisAlignItems === "SPACE_BETWEEN"
    ? 0
    : (node.itemSpacing || 0) * Math.max(0, count - 1);

function hugWidth(node) {
  if (!hugsAxis(node, "width")) return node.width;
  const flow = inFlow(node);
  if (!flow.length) return node.width;
  const widths = flow.map(hugWidth);
  const stroke = laidOutStroke(node);
  const inset =
    (node.paddingLeft || 0) +
    (node.paddingRight || 0) +
    stroke.left +
    stroke.right;
  const content =
    node.layoutMode === "HORIZONTAL"
      ? inset +
        widths.reduce((sum, width) => sum + width, 0) +
        flowGap(node, flow.length)
      : inset + Math.max(...widths);
  return Math.min(
    Math.max(content, node.minWidth || 0),
    node.maxWidth == null ? Infinity : node.maxWidth,
  );
}

function followConstraints(node, fromWidth, fromHeight) {
  const dw = node.width - fromWidth;
  const dh = node.height - fromHeight;
  if (!dw && !dh) return;
  for (const child of node.children) {
    if (isAutoLayoutNode(node) && child.layoutPositioning !== "ABSOLUTE") {
      continue;
    }
    const { horizontal, vertical } = child.constraints || {};
    const was = { width: child.width, height: child.height };
    if (horizontal === "STRETCH") child.width += dw;
    else if (horizontal === "MAX") child.x += dw;
    else if (horizontal === "CENTER") child.x += dw / 2;
    else if (horizontal === "SCALE" && fromWidth) {
      child.x *= node.width / fromWidth;
      child.width *= node.width / fromWidth;
    }
    if (vertical === "STRETCH") child.height += dh;
    else if (vertical === "MAX") child.y += dh;
    else if (vertical === "CENTER") child.y += dh / 2;
    else if (vertical === "SCALE" && fromHeight) {
      child.y *= node.height / fromHeight;
      child.height *= node.height / fromHeight;
    }
    followConstraints(child, was.width, was.height);
  }
}

function placeSize(node, width, height) {
  const from = { width: node.width, height: node.height };
  node.width = width;
  node.height = height;
  followConstraints(node, from.width, from.height);
  if (node.type === "TEXT" && from.width !== width) node.remeasure();
}

function layOut(node) {
  if (!isAutoLayoutNode(node)) return;
  const horizontal = node.layoutMode === "HORIZONTAL";
  const flow = inFlow(node);
  const stroke = laidOutStroke(node);
  const left = (node.paddingLeft || 0) + stroke.left;
  const top = (node.paddingTop || 0) + stroke.top;
  const insetX = left + (node.paddingRight || 0) + stroke.right;
  const insetY = top + (node.paddingBottom || 0) + stroke.bottom;
  const gap = flowGap(node, flow.length);

  if (flow.length && hugsAxis(node, "width")) {
    placeSize(node, hugWidth(node), node.height);
  }

  // Widths first: a wrapping text's height comes from its width.
  const room = node.width - insetX;
  const filling = (child) => child.layoutSizingHorizontal === "FILL";
  const fixed = horizontal
    ? flow
        .filter((child) => !filling(child))
        .reduce((sum, child) => sum + hugWidth(child), 0) + gap
    : 0;
  const share = horizontal
    ? Math.max(0, room - fixed) / (flow.filter(filling).length || 1)
    : room;
  for (const child of flow) {
    placeSize(child, filling(child) ? share : hugWidth(child), child.height);
    layOut(child);
  }

  if (flow.length && hugsAxis(node, "height")) {
    const heights = flow.map((child) => child.height);
    const content = horizontal
      ? Math.max(...heights)
      : heights.reduce((sum, height) => sum + height, 0) + gap;
    placeSize(
      node,
      node.width,
      Math.min(
        Math.max(content + insetY, node.minHeight || 0),
        node.maxHeight == null ? Infinity : node.maxHeight,
      ),
    );
  }

  // Where each child ends up, so a check can read a row's edges.
  const along = horizontal ? "width" : "height";
  const across = horizontal ? "height" : "width";
  const roomAlong = node[along] - (horizontal ? insetX : insetY);
  const roomAcross = node[across] - (horizontal ? insetY : insetX);
  const used =
    flow.reduce((sum, child) => sum + child[along], 0) +
    (node.primaryAxisAlignItems === "SPACE_BETWEEN" ? 0 : gap);
  const spare = roomAlong - used;
  const between =
    node.primaryAxisAlignItems === "SPACE_BETWEEN" && flow.length > 1
      ? Math.max(0, spare) / (flow.length - 1)
      : node.itemSpacing || 0;
  let cursor =
    (horizontal ? left : top) +
    (node.primaryAxisAlignItems === "MAX"
      ? spare
      : node.primaryAxisAlignItems === "CENTER"
        ? spare / 2
        : 0);
  for (const child of flow) {
    const crossStart = horizontal ? top : left;
    const cross =
      crossStart +
      (node.counterAxisAlignItems === "MAX"
        ? roomAcross - child[across]
        : node.counterAxisAlignItems === "CENTER"
          ? (roomAcross - child[across]) / 2
          : 0);
    child.x = horizontal ? cursor : cross;
    child.y = horizontal ? cross : cursor;
    cursor += child[along] + between;
  }

  // A child out of the flow takes no part in it, and lays out what is in it all
  // the same. Not modelled until GAP-504, the count on a rail item's icon,
  // which kept the width of "3" round "99+".
  for (const child of node.children) {
    if (child.layoutPositioning === "ABSOLUTE" && child.visible !== false)
      layOut(child);
  }
}
for (const axis of ["layoutSizingHorizontal", "layoutSizingVertical"]) {
  Object.defineProperty(MockNode.prototype, axis, {
    configurable: true,
    get() {
      return (
        (this[layoutSizingValues] && this[layoutSizingValues][axis]) || "FIXED"
      );
    },
    set(value) {
      if (
        value === "HUG" &&
        !isAutoLayoutNode(this) &&
        !(this.type === "TEXT" && isAutoLayoutNode(this.parent))
      ) {
        throw new Error(
          `in set_${axis}: HUG can only be set on auto-layout frames or text children of auto-layout frames`,
        );
      }
      if (value === "FILL" && !isAutoLayoutNode(this.parent)) {
        throw new Error(
          `in set_${axis}: node must be an auto-layout frame or a child of an auto-layout frame`,
        );
      }
      if (!this[layoutSizingValues]) this[layoutSizingValues] = {};
      this[layoutSizingValues][axis] = value;
      // The shorthand for the frame's own sizing modes, as in Figma.
      if (isAutoLayoutNode(this)) {
        const primary =
          (axis === "layoutSizingHorizontal") ===
          (this.layoutMode === "HORIZONTAL");
        this[primary ? "primaryAxisSizingMode" : "counterAxisSizingMode"] =
          value === "HUG" ? "AUTO" : "FIXED";
      }
      // HUG sizes a text's height to its lines; a box that truncated keeps its
      // one line as a limit (see TEXT_SIZING_FIELDS).
      if (
        axis === "layoutSizingVertical" &&
        value === "HUG" &&
        this.type === "TEXT" &&
        this._textSizing
      ) {
        const sizing = this._textSizing;
        if (sizing.autoResize === "TRUNCATE") {
          sizing.autoResize = "HEIGHT";
          if (sizing.maxLines === null) sizing.maxLines = 1;
        } else if (sizing.autoResize === "NONE") {
          sizing.autoResize = "HEIGHT";
        }
        this.remeasure();
      }
      settleAutoLayout(this.parent || this);
    },
  });
}

/**
 * `library` maps a component key to the component `importComponentByKeyAsync`
 * returns for it, standing in for a team library.
 */
export function createFigmaMock({ pages, library, collections = [] }) {
  const root = new MockNode("DOCUMENT", "Document");
  for (const page of pages) root.appendChild(page);
  const figma = {
    root,
    currentPage: pages[0],
    mixed: Symbol("mixed"),
    editorType: "figma",
    apiVersion: "1.0.0",
    pluginId: "harness",
    createFrame: () => new MockNode("FRAME", "Frame"),
    createComponent: () => new MockNode("COMPONENT", "Component"),
    createText: () => new MockNode("TEXT", "Text"),
    createRectangle: () => new MockNode("RECTANGLE", "Rectangle"),
    createEllipse: () => new MockNode("ELLIPSE", "Ellipse"),
    createLine: () => new MockNode("LINE", "Line"),
    createVector: () => new MockNode("VECTOR", "Vector"),
    createPolygon: () => new MockNode("POLYGON", "Polygon"),
    createStar: () => new MockNode("STAR", "Star"),
    createPage: () => {
      const page = new MockNode("PAGE", "Page");
      root.appendChild(page);
      return page;
    },
    // As Figma draws an SVG: a frame of the SVG's size, on the current page,
    // holding a vector for each path with that path's fill and stroke.
    createNodeFromSvg: (svg) => {
      const frame = new MockNode("FRAME", "Svg");
      frame.svg = svg;
      const root = svg.match(/<svg\b([^>]*)>/);
      const size = (key) => {
        const found =
          root && root[1].match(new RegExp(`\\b${key}="([\\d.]+)"`));
        return found ? Number(found[1]) : 100;
      };
      frame.resize(size("width"), size("height"));
      frame.fills = [];
      const paint = (hex) =>
        hex && hex !== "none"
          ? [{ type: "SOLID", color: parseHex(hex), opacity: 1, visible: true }]
          : [];
      for (const [, attributes] of svg.matchAll(/<path\b([^>]*?)\/?>/g)) {
        const attribute = (key) => {
          const found = attributes.match(
            new RegExp(`(?:^|\\s)${key}="([^"]*)"`),
          );
          return found ? found[1] : null;
        };
        const vector = new MockNode("VECTOR", "Vector");
        // Figma sizes an imported path's vector to the path's own bounds, curve
        // extremes included, and places it there in the frame; a path this
        // reader cannot bound fills the frame, as before.
        const bounds = svgPathBounds(attribute("d"));
        if (bounds) {
          vector.resize(bounds.width, bounds.height);
          vector.x = bounds.x;
          vector.y = bounds.y;
        } else {
          vector.resize(frame.width, frame.height);
        }
        vector.fills = paint(attribute("fill"));
        vector.strokes = paint(attribute("stroke"));
        vector.path = attribute("d");
        frame.appendChild(vector);
      }
      figma.currentPage.appendChild(frame);
      return frame;
    },
    createSlot: () => new MockNode("SLOT", "Slot"),
    combineAsVariants: (components, parent) => {
      const set = new MockNode("COMPONENT_SET", "Component Set");
      for (const component of components) set.appendChild(component);
      parent.appendChild(set);
      return set;
    },
    setCurrentPageAsync: async (page) => {
      figma.currentPage = page;
    },
    loadFontAsync: async () => {},
    listAvailableFontsAsync: async () => [],
    getLocalTextStylesAsync: async () => [],
    getStyleByIdAsync: async (id) => mockTextStyles.get(id) || null,
    getLocalPaintStylesAsync: async () => [],
    getLocalEffectStylesAsync: async () => [],
    getNodeByIdAsync: async (id) => root.findOne((node) => node.id === id),
    importComponentByKeyAsync: async (key) => {
      const component = library && library.get(key);
      if (!component) throw new Error(`no library component ${key}`);
      return component;
    },
    variables: {
      setBoundVariableForPaint: (paint, field, variable) => ({
        ...paint,
        boundVariables: {
          ...(paint.boundVariables || {}),
          [field]: { type: "VARIABLE_ALIAS", id: variable.id },
        },
      }),
      setBoundVariableForEffect: (effect, field, variable) => ({
        ...effect,
        boundVariables: {
          ...(effect.boundVariables || {}),
          [field]: { type: "VARIABLE_ALIAS", id: variable.id },
        },
      }),
      getLocalVariablesAsync: async () => [],
      getLocalVariableCollectionsAsync: async () => collections,
      getVariableByIdAsync: async () => null,
      createVariable: () => {
        throw new Error("the harness does not create variables");
      },
    },
    ui: { postMessage() {}, onmessage: null, on() {}, once() {}, off() {} },
    showUI() {},
    on() {},
    once() {},
    off() {},
    notify() {},
    closePlugin() {},
    viewport: { scrollAndZoomIntoView() {}, center: { x: 0, y: 0 }, zoom: 1 },
    clientStorage: { getAsync: async () => null, setAsync: async () => {} },
    util: {
      rgb: (hex) => parseHex(hex),
      solidPaint: (hex) => ({
        type: "SOLID",
        color: parseHex(hex),
        opacity: 1,
      }),
    },
  };
  return figma;
}

function parseHex(hex) {
  const clean = String(hex).replace("#", "");
  return {
    r: parseInt(clean.slice(0, 2), 16) / 255,
    g: parseInt(clean.slice(2, 4), 16) / 255,
    b: parseInt(clean.slice(4, 6), 16) / 255,
  };
}

/** A variable index like the plugin's `variableByName`, from a list of names. */
export function mockVariables(names) {
  const byName = new Map();
  for (const name of names)
    byName.set(name, { id: `VariableID:${name}`, name });
  return byName;
}

/**
 * The variables the importer writes, from docs/figma-foundations-payload.json,
 * for a painter and for the audit together: `variableByName` holds every
 * payload variable (ids as `mockVariables` makes them) plus `extraNames` the
 * payload does not carry, such as component size variables; `collections` and
 * `variables` feed the plugin's `createVariableContext`, each colour with its
 * Light and Dark value and an alias kept as an alias. A painted node then
 * resolves in either mode the way Audit Library resolves it in the file.
 */
export function payloadVariables(extraNames = []) {
  const payload = JSON.parse(
    fs.readFileSync(
      path.join(process.cwd(), "docs/figma-foundations-payload.json"),
      "utf8",
    ),
  );
  const byCanonical = new Map(
    payload.variables.map((variable) => [variable.canonicalName, variable]),
  );
  const parseColor = (raw) => {
    const value = String(raw).trim().toLowerCase();
    const hex = value.match(/^#([0-9a-f]{6})([0-9a-f]{2})?$/);
    if (hex) {
      const channel = (i) => Number.parseInt(hex[1].slice(i, i + 2), 16) / 255;
      return {
        r: channel(0),
        g: channel(2),
        b: channel(4),
        a: hex[2] ? Number.parseInt(hex[2], 16) / 255 : 1,
      };
    }
    const rgba = value.match(/^rgba?\(([^)]+)\)$/);
    if (rgba) {
      const [r, g, b, a] = rgba[1].split(",").map(Number);
      return { r: r / 255, g: g / 255, b: b / 255, a: a === undefined ? 1 : a };
    }
    return null;
  };
  const collections = payload.collections.map((collection) => ({
    id: collection.name,
    name: collection.name,
    modes: collection.modes.map((mode) => ({
      modeId: mode.toLowerCase(),
      name: mode,
    })),
  }));
  const variables = [];
  const variableByName = new Map();
  for (const variable of payload.variables) {
    const record = {
      id: `VariableID:${variable.figmaName}`,
      name: variable.figmaName,
      resolvedType: variable.figmaType,
      variableCollectionId: variable.collection,
      valuesByMode: {},
    };
    for (const mode of ["light", "dark"]) {
      const value = variable.values[mode];
      if (value.kind === "alias") {
        const target = byCanonical.get(value.path);
        record.valuesByMode[mode] = target
          ? { type: "VARIABLE_ALIAS", id: `VariableID:${target.figmaName}` }
          : null;
      } else {
        record.valuesByMode[mode] =
          variable.figmaType === "COLOR"
            ? parseColor(value.value)
            : value.value;
      }
    }
    variables.push(record);
    variableByName.set(variable.figmaName, {
      id: record.id,
      name: variable.figmaName,
    });
  }
  for (const name of extraNames) {
    if (!variableByName.has(name)) {
      variableByName.set(name, { id: `VariableID:${name}`, name });
    }
  }
  return { collections, variables, variableByName };
}

// The four weights the plugin loads, as resolveConfiguredFonts returns them
// with the default configuration: Semi Bold is code's semibold, 600 (GAP-374).
export const FONTS = {
  regular: { family: "Inter", style: "Regular" },
  medium: { family: "Inter", style: "Medium" },
  semibold: { family: "Inter", style: "Semi Bold" },
  bold: { family: "Inter", style: "Bold" },
};

export function freshStats() {
  return { warnings: [], created: false, variants: 0 };
}

/**
 * Evaluate the plugin in a context whose `figma` is the mock. Returns the
 * context: `context.updateCategoryTileVariant`, `context.KOZMOS_RADIUS` and
 * every other top-level binding of `code.js` are properties on it. `append`
 * is script run after the plugin's own, where a top-level function can be
 * reassigned for every caller: a check that wants the configuration a set's
 * Update hands its shared helper replaces the helper with one that returns it.
 */
export function loadPlugin({ pluginPath, figma, append = "" }) {
  const source = fs.readFileSync(pluginPath, "utf8") + append;
  const context = vm.createContext({
    figma,
    __html__: "",
    console,
    setTimeout,
    clearTimeout,
    Promise,
    structuredClone,
  });
  // The plugin's top-level `const`/`function` declarations are script-scoped
  // in a vm context, which keeps them off the context object. Appending an
  // export of every top-level binding puts them where a test can reach them.
  const bindings = [
    ...source.matchAll(/^(?:async )?function ([A-Za-z0-9_$]+)\s*\(/gm),
    ...source.matchAll(/^(?:const|let|var) ([A-Za-z0-9_$]+)\s*=/gm),
  ].map((m) => m[1]);
  const unique = [...new Set(bindings)];
  const exporter = `\n;(() => { const __h = {}; ${unique
    .map(
      (name) => `try { __h[${JSON.stringify(name)}] = ${name}; } catch (_) {}`,
    )
    .join(" ")} globalThis.__harness = __h; })();`;
  vm.runInContext(source + exporter, context, { filename: pluginPath });
  return context.__harness;
}

/** The name of the variable a paint is bound to, or null. */
export function boundVariableName(paint) {
  const alias = paint && paint.boundVariables && paint.boundVariables.color;
  if (!alias) return null;
  return String(alias.id).replace(/^VariableID:/, "");
}

export function hexOf(paint) {
  if (!paint || paint.type !== "SOLID") return null;
  const to = (x) =>
    Math.round(x * 255)
      .toString(16)
      .padStart(2, "0")
      .toUpperCase();
  return `#${to(paint.color.r)}${to(paint.color.g)}${to(paint.color.b)}`;
}
