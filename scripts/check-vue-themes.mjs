/**
 * Themes and densities for @kozmos-ds/vue, over every story of the built Vue
 * Storybook (Vue 3 Phase 0, P0.5), each drawn light and dark, touch and
 * compact through the toolbar's globals: Vue's counterpart of
 * check-theme-isolation.mjs and check-density.mjs, which hold React's
 * ThemeProvider and DensityScope to the same on a built fixture.
 *
 * - Everything a story draws sits in a Kozmos root: Kozmos's classes and
 *   tokens apply nowhere else. Everything drawn in <body> is read but
 *   Storybook's own chrome (scripts/vue/in-page.mjs names it exactly), so a
 *   Teleport to <body>, or a bridged React part's portal that found no
 *   Kozmos root, fails here.
 * - Every KozmosThemeProvider's root and its portal carry the theme asked
 *   for, and one portal is drawn for each provider.
 * - The theme reaches what is drawn: each colour every drawn element paints
 *   in the light theme and in the dark comes from the same token (the same
 *   role, each theme's value). Each is read again with every colour token of
 *   the theme set to a sentinel colour of its own (in-page.mjs,
 *   colourProvenance): a colour that does not move was written in, whatever
 *   token happens to hold its value, and one that reads another sentinel
 *   dark than light swaps to another role. No colour is allowed without a
 *   token: a glass surface's 1px edge, allowed by name until then (decision
 *   167), reads the glass edge's colour token since decision 208 (GAP-229).
 *   A colour that moves with a part's product-data property instead (a
 *   persona's own colour, in-page.mjs DATA_COLOURS) is the product's, the
 *   same in both themes.
 * - Each root carries the density asked for, or the one above it when it is
 *   nested (a provider inherits its density, and a DensityScope sets its
 *   own); each portal carries one provider's, each provider's once
 *   (lib/portal-densities.mjs): a bridged root inside a native touch scope
 *   is touch, and so is its portal, as React's ThemeProvider spreads one
 *   set of marks onto both.
 * - Every drawn control whose size reads a density token (Button's height,
 *   a field's, an icon control's side) reads the value the token build gives
 *   its nearest density mark, and is drawn at that size in both densities:
 *   compact draws buttons 32, 40 and 48 and fields 40, touch keeps 44. One
 *   drawn at another size in either density fails, unless SIZED_OVER_DENSITY
 *   names it, with the size a rule of its part gives it instead and why;
 *   that one is held to that size in both.
 * - On a phone (ADAPTIVE_DEVICE=phone, scripts/vue/stories.mjs) all of the
 *   above is read at the phone's width, touch's 44 among it, and no story
 *   scrolls the page sideways: at touch, light and dark, the document is no
 *   wider than the viewport (a pixel over, for subpixel layout). What
 *   widens it is named. A story that may is one SCROLLS_SIDEWAYS names, with
 *   why; a wide part in a scroller of its own (a Table in its overflow box)
 *   widens nothing, and passes. An exception no story needs fails.
 *
 *   ADAPTIVE_BROWSER=chromium|firefox|webkit VUE_STORYBOOK_URL=… \
 *     node scripts/check-vue-themes.mjs
 */
import {
  densityTokens,
  device,
  finish,
  launch,
  newStoryPage,
  openStory,
  storiesFor,
} from "./vue/stories.mjs";
import { expectedDensities } from "./lib/portal-densities.mjs";
import { describeRawColour, RAW_COLOURS } from "./vue/raw-colours.mjs";

const SUITE = "themes";

/**
 * Controls that read a density token for their size but are drawn at a size
 * a rule of their part sets over it, each matched by a selector, held to
 * that size in both densities, with the reason. Any other control drawn at
 * neither its density's size nor this fails, and an allowance no story
 * draws fails too, so none outlives its part. `px` is one size for both
 * densities, or a size for each, for a rule that follows the density less
 * a fixed amount; `atLeast` holds the control to that size or taller, for a
 * rule that sets a minimum and lets the content grow it.
 */
const SIZED_OVER_DENSITY = [
  {
    selector: ".kozmos-input.kozmos-wayfinding-input",
    property: "height",
    px: 40,
    reason:
      "WayfindingInputRow's route fields are 40 tall in every density: its owned rule (packages/styles/src/styles/owned-native-fields.css) sets h-10 over the field's --density-field-height-md, inside the row's touch DensityScope (decision 89), and React's check-field-styles.mjs holds the same (wayfinding-input-row, height 40)",
  },
  {
    selector: ".kozmos-input.kozmos-routing-input",
    property: "height",
    px: 40,
    reason:
      "RoutingInputGroup's fields are 40 tall in every density: its owned rule (packages/styles/src/styles/owned-native-fields.css, `.kozmos-input.kozmos-routing-input`) sets h-10 over the field's --density-field-height-md, inside the group's touch DensityScope (decision 89), as React's RoutingInputGroup draws them",
  },
  {
    selector: ".kozmos-input.kozmos-otp-cell",
    property: "height",
    px: 44,
    reason:
      "OTPInput's cells are a 44 square in every density: its owned rule (packages/styles/src/styles/owned-native-fields.css, `.kozmos-input.kozmos-otp-cell`) sets h-11 w-11 over the field's --density-field-height-md, as React's OTPInput draws them",
  },
];

SIZED_OVER_DENSITY.push({
  selector: ".kozmos-poi-result-actions .kozmos-button",
  property: "min-height",
  px: 44,
  atLeast: true,
  reason:
    "POIResultCard's actions wrap a long label onto more lines rather than cut it: its recipe (packages/react/src/recipes/poi-result-card.ts, POI_RESULT_ACTION_CLASS) sets h-auto min-h-11 whitespace-normal over Button's --density-control-height-md, so each is 44 tall on one line and taller on two (LongActionLabels' German words, 56), as React's draws them and check-sdk-core-controls.mjs holds",
});

for (const property of ["height", "width"])
  SIZED_OVER_DENSITY.push({
    selector: ".kozmos-button.rounded-pill.shadow-overlay.h-14.w-14",
    property,
    px: 56,
    reason:
      "FloatingActionButton is a 56 circle at its `icon` size in every density: its recipe (packages/react/src/recipes/floating-action-button.ts) sets h-14 w-14 over Button's --density-icon-control-size-md, heavier than any control on purpose, as React's, SwiftUI's and Compose's are",
  });

// Vue SDK S2: the map's controls are the SDK's 48 square in every density.
SIZED_OVER_DENSITY.push({
  selector: ".kozmos-map-control",
  property: "min-height",
  px: 48,
  reason:
    "A map control (MapControlButton, and the controls MapControlsGroup and FloorSelector's tile draw with it) is the SDK's 48 square in every density, above the 44 every target keeps (decision 40): its owned rule (packages/styles/src/styles/owned-map-controls.css, `.kozmos-map-control`) sets min-height 48 over Button's --density-control-height-md, inside the map's touch DensityScope (decision 89), as React's is",
});
for (const property of ["height", "width"])
  SIZED_OVER_DENSITY.push({
    selector: ".kozmos-floor-selector-scroll .kozmos-button",
    property,
    px: 48,
    reason:
      "FloorSelector's open column draws each level at its tile's measured size, the map control's 48 square, over Button's --density-icon-control-size-md (React's FloorSelector.tsx, tileSize, which Vue's measures alike), so the column's levels line up with the tile in every density",
  });

// Vue SDK S6: what stands beside a field's label is as tall as the label.
SIZED_OVER_DENSITY.push({
  selector: ".kozmos-button.kozmos-label-action",
  property: "min-height",
  px: 28,
  reason:
    "RouteLocationField's Clear search and Cancel are drawn 28 round words of 20 in every density, so the field stays where it is when they appear (decision 321): their owned rule (packages/styles/src/styles/owned-components.css, `.kozmos-button.kozmos-label-action`) sets min-height 1.75rem over Button's --density-control-height-md, as React's draws them. Their target is 44 all the same, by the rule's ::after, which check-vue-interactions.mjs (route-search) and React's RouteLooks.spec.tsx hold",
});

/**
 * Stories that may scroll the page sideways on a phone, by id, with the
 * reason. Any other story that does fails; an exception for a story that
 * does not fails too, so none outlives its story.
 */
const SCROLLS_SIDEWAYS = [];

/**
 * Theme providers a part nests at a theme of its own, whatever the story's,
 * each matched by a selector on the provider's root, with the theme and the
 * reason. Such a root, and one portal of that theme for each (every
 * provider draws one, apart from its root), is held to that theme instead.
 * An allowance no story draws fails, so none outlives its part.
 */
const FIXED_THEME_ROOTS = [
  {
    selector: "[data-kozmos-root]:has(> .kozmos-dynamic-island)",
    theme: "dark",
    reason:
      "DynamicIsland's island is black in both themes, as the device's is, so it and what sits in it take the dark theme: React's DynamicIsland nests a dark ThemeProvider (as SwiftUI scopes it to the dark scheme and Compose to the dark palette), and Vue's draws React's",
  },
];

const phone = device();
const { base, covered } = await storiesFor(SUITE);
const tokens = densityTokens();
const toPx = (value, rootFontSize) =>
  value.endsWith("rem")
    ? parseFloat(value) * rootFontSize
    : value.endsWith("px")
      ? parseFloat(value)
      : NaN;
const browser = await launch();
const failures = [];
const allowed = new Map(SIZED_OVER_DENSITY.map((allowance) => [allowance, 0]));
const rawAllowed = RAW_COLOURS.map(() => 0);
const sideways = new Map(SCROLLS_SIDEWAYS.map((exception) => [exception, 0]));
const fixedThemed = new Map(
  FIXED_THEME_ROOTS.map((allowance) => [allowance, 0]),
);
let narrow = 0;
let followed = 0;
let themed = 0;
try {
  const { context, page, errors } = await newStoryPage(browser, base);
  try {
    for (const id of covered) {
      const colours = {};
      // On a phone: each theme's sideways scroll, at touch.
      const wide = {};
      for (const theme of ["light", "dark"]) {
        const measured = { touch: new Map(), compact: new Map() };
        for (const density of ["touch", "compact"]) {
          const at = `${id} ${theme} ${density}`;
          const before = failures.length;
          try {
            await openStory(page, base, id, { theme, density });
            // Colours are read at touch: the density changes sizes alone.
            const { roots, outside, sized, painted, overflow } =
              await page.evaluate(
                ({
                  selectors,
                  readColours,
                  allowances,
                  readOverflow,
                  fixedThemes,
                }) => ({
                  roots: window.__kozmosVue.roots(fixedThemes),
                  outside: window.__kozmosVue.outsideRoots(),
                  sized: window.__kozmosVue.densityControls(selectors),
                  painted: readColours
                    ? window.__kozmosVue.colourProvenance(allowances)
                    : null,
                  overflow: readOverflow ? window.__kozmosVue.overflow() : null,
                }),
                {
                  selectors: SIZED_OVER_DENSITY.map(({ selector }) => selector),
                  readColours: density === "touch",
                  allowances: RAW_COLOURS,
                  readOverflow: !!phone && density === "touch",
                  fixedThemes: FIXED_THEME_ROOTS.map(
                    ({ selector }) => selector,
                  ),
                },
              );
            if (overflow) {
              if (overflow.width !== phone.options.viewport.width)
                failures.push(
                  `${at}: the page lays out ${overflow.width} wide, not the ${phone.name}'s ${phone.options.viewport.width}`,
                );
              wide[theme] = overflow;
            }
            if (painted) colours[theme] = painted.colours;
            for (const element of outside)
              failures.push(
                `${at}: ${element} is drawn outside every Kozmos root`,
              );
            const providers = roots.filter((root) => !root.portal);
            const portals = roots.filter((root) => root.portal);
            if (!providers.length)
              failures.push(
                `${at}: the story draws no KozmosThemeProvider root`,
              );
            if (portals.length !== providers.length)
              failures.push(
                `${at}: ${providers.length} provider root(s) and ${portals.length} portal(s)`,
              );
            // A provider a part fixes at a theme of its own, and as many
            // portals of that theme, are held to it (FIXED_THEME_ROOTS).
            const fixedPortals = new Map();
            for (const root of roots) {
              const fixed = FIXED_THEME_ROOTS.find(
                ({ selector }) =>
                  !root.portal && root.matches.includes(selector),
              );
              if (!fixed) continue;
              fixedThemed.set(fixed, fixedThemed.get(fixed) + 1);
              root.wanted = fixed.theme;
              fixedPortals.set(
                fixed.theme,
                (fixedPortals.get(fixed.theme) ?? 0) + 1,
              );
            }
            for (const root of roots)
              if (root.portal && root.theme !== theme) {
                const left = fixedPortals.get(root.theme) ?? 0;
                if (left) {
                  root.wanted = root.theme;
                  fixedPortals.set(root.theme, left - 1);
                }
              }
            const densities = expectedDensities(roots, density);
            for (const [index, root] of roots.entries()) {
              const what = `${at}: ${root.portal ? "a portal" : "a root"} (${root.describe})`;
              const wanted = root.wanted ?? theme;
              if (root.theme !== wanted)
                failures.push(
                  `${what} is data-theme="${root.theme}", not ${wanted}`,
                );
              const expected = densities[index];
              if (root.density !== expected)
                failures.push(
                  `${what} is data-kozmos-density="${root.density}", not the ${expected} it inherits`,
                );
            }
            for (const control of sized) {
              const wanted = tokens[control.density]?.[control.token];
              const what = `${at}: ${control.element}'s ${control.property} (${control.selector})`;
              if (control.value !== wanted) {
                failures.push(
                  `${what} reads ${control.token} as "${control.value}", not ${control.density}'s ${wanted}`,
                );
                continue;
              }
              const px = toPx(wanted, control.rootFontSize);
              const atSize = control.minimum
                ? control.drawn >= px - 0.5
                : Math.abs(control.drawn - px) <= 0.5;
              measured[density].set(`${control.key} ${control.token}`, {
                ...control,
                px,
                atSize,
              });
            }
            if (failures.length === before)
              console.log(
                `PASS ${at}: ${providers.length} root(s) and ${portals.length} portal(s) marked; ${sized.length} density-sized control(s) read their token`,
              );
          } catch (error) {
            failures.push(`${at}: ${error.message}`);
          }
          for (const message of errors.splice(0))
            failures.push(`${at}: the page threw ${message}`);
        }
        // Two rules that size one property of one element with density
        // tokens (Button's `.kozmos-button-size-sm` and IconButton's
        // `h-icon-control-sm` over it) are one size: the cascade draws one of
        // them. When one is drawn at its token's size in both densities, the
        // other is the rule it overrides, and is not held to its own.
        const winners = new Set(
          [...measured.touch.values()]
            .filter(
              (touch) =>
                touch.atSize &&
                measured.compact.get(`${touch.key} ${touch.token}`)?.atSize,
            )
            .map((touch) => touch.key),
        );
        // The same across a least size and an exact one: Button's height is
        // its least, and IconButton, a Button, sets that aside for its own
        // square (`min-h-0`). Drawn at the exact size's token in both
        // densities, it is not held to the least one. Never the other way
        // about: a least size met excuses no exact one.
        const axisOf = ({ key }) => key.replace(" min-", " ");
        const exact = new Set(
          [...measured.touch.values()]
            .filter((touch) => !touch.minimum && winners.has(touch.key))
            .map(axisOf),
        );
        for (const read of Object.values(measured))
          for (const [key, control] of read)
            if (
              (winners.has(control.key) ||
                (control.minimum && exact.has(axisOf(control)))) &&
              !(
                control.atSize &&
                (read === measured.touch
                  ? measured.compact
                  : measured.touch
                ).get(key)?.atSize
              )
            )
              read.delete(key);
        // Each control, in both densities: at its token's size in both, or
        // at the size its allowance names in both.
        for (const [key, compact] of measured.compact)
          if (!measured.touch.has(key))
            failures.push(
              `${id} ${theme}: ${compact.element}'s ${compact.property} (${compact.selector}) is drawn compact and not touch`,
            );
        for (const [key, touch] of measured.touch) {
          const compact = measured.compact.get(key);
          const what = `${id} ${theme}: ${touch.element}'s ${touch.property} (${touch.selector})`;
          if (!compact) {
            failures.push(`${what} is drawn touch and not compact`);
            continue;
          }
          const allowance = SIZED_OVER_DENSITY.find(
            ({ selector, property }) =>
              property === touch.property && touch.matches.includes(selector),
          );
          if (allowance) {
            allowed.set(allowance, allowed.get(allowance) + 1);
            // At the density the control is drawn in, which a DensityScope
            // in the story (ThemeProvider's Density) holds apart from the
            // toolbar's.
            for (const read of [touch, compact]) {
              const px =
                typeof allowance.px === "number"
                  ? allowance.px
                  : allowance.px[read.density];
              if (
                allowance.atLeast
                  ? read.drawn < px - 0.5
                  : Math.abs(read.drawn - px) > 0.5
              )
                failures.push(
                  `${what} is drawn ${read.drawn.toFixed(1)}px ${read.density}, not ${allowance.atLeast ? "at least " : ""}the ${px}px its allowance holds it to (${allowance.selector})`,
                );
            }
            continue;
          }
          if (touch.atSize && compact.atSize) {
            followed++;
            continue;
          }
          for (const [density, read] of [
            ["touch", touch],
            ["compact", compact],
          ])
            if (!read.atSize)
              failures.push(
                `${what} is drawn ${read.drawn.toFixed(1)}px ${density}, not ${read.minimum ? "at least " : ""}${read.px}px (${read.density} ${read.token}): it does not follow the density`,
              );
        }
      }
      // On a phone: no sideways scroll, in either theme, but where an
      // exception names the story.
      if (phone && wide.light && wide.dark) {
        const scrolls = ["light", "dark"].filter(
          (theme) => wide[theme].scrollWidth > wide[theme].width + 1,
        );
        const exception = SCROLLS_SIDEWAYS.find((e) => e.id === id);
        if (exception) {
          if (scrolls.length)
            sideways.set(exception, sideways.get(exception) + 1);
        } else if (scrolls.length) {
          const read = wide[scrolls[0]];
          failures.push(
            `${id} ${scrolls.join(" and ")}: the page scrolls sideways on the ${phone.name}, ${read.scrollWidth} wide in a ${read.width} viewport${read.wide.length ? `, widened by ${read.wide.join("; ")}` : ""}`,
          );
        } else narrow++;
      }
      // The same colours, light and dark, from the same tokens: each taken
      // from a token in both, and reading the same sentinel in both.
      if (colours.light && colours.dark) {
        const keys = Object.keys(colours.light);
        if (!keys.length) failures.push(`${id}: painted no colour to theme`);
        for (const key of keys) {
          const light = colours.light[key];
          const dark = colours.dark[key];
          if (!dark) {
            failures.push(
              `${id}: ${key} paints ${light.text} light and nothing dark`,
            );
            continue;
          }
          // A raw colour an allowance names, at its exact colour in each
          // theme (scripts/vue/raw-colours.mjs), is allowed in both or not
          // at all.
          if (light.allowed !== undefined && light.allowed === dark.allowed) {
            rawAllowed[light.allowed]++;
            continue;
          }
          const written = [
            ["light", light],
            ["dark", dark],
          ].filter(([, read]) => !read.fromToken && !read.fromData);
          if (written.length)
            for (const [theme, read] of written)
              failures.push(
                `${id}: ${key} is ${read.text} ${theme}, and stays so when every colour token changes: it is written in, not a token's`,
              );
          // A product's data colour (a persona's) is the same in both
          // themes by design, and moves with no token.
          else if (light.fromData && dark.fromData) continue;
          else if (light.sentinel !== dark.sentinel)
            failures.push(
              `${id}: ${key} is ${light.text} light and ${dark.text} dark from different tokens: with each token set to a sentinel of its own it reads ${light.sentinel} light and ${dark.sentinel} dark`,
            );
          else themed++;
        }
      }
    }
  } finally {
    await context.close();
  }
} finally {
  await browser.close();
}
for (const [allowance, count] of allowed)
  if (count)
    console.log(
      `${count} control reading(s) measured against an allowance of ${allowance.atLeast ? "at least " : ""}${typeof allowance.px === "number" ? `${allowance.px}px` : `${allowance.px.touch}px touch and ${allowance.px.compact}px compact`} (${allowance.selector} ${allowance.property}): ${allowance.reason}`,
    );
  else
    failures.push(
      `no story drew ${allowance.selector}'s ${allowance.property}: remove its allowance from SIZED_OVER_DENSITY`,
    );
for (const [allowance, count] of fixedThemed)
  if (count)
    console.log(
      `${count} provider root(s) held to ${allowance.theme} (${allowance.selector}): ${allowance.reason}`,
    );
  else
    failures.push(
      `no story drew ${allowance.selector}: remove its allowance from FIXED_THEME_ROOTS`,
    );
RAW_COLOURS.forEach((allowance, index) => {
  if (rawAllowed[index])
    console.log(
      `${rawAllowed[index]} colour(s) drawn as ${describeRawColour(allowance)}, allowed without a token: ${allowance.reason}`,
    );
  else
    failures.push(
      `no story drew ${describeRawColour(allowance)}: remove its allowance from scripts/vue/raw-colours.mjs`,
    );
});
console.log(
  `${themed} colour(s) drawn light and dark from the same token, each moving with it`,
);
if (phone) {
  for (const [exception, count] of sideways)
    if (count)
      console.log(
        `${exception.id} scrolls the page sideways on the ${phone.name}, by an exception: ${exception.reason}`,
      );
    else
      failures.push(
        `${exception.id} does not scroll the page sideways on the ${phone.name}: remove its exception from SCROLLS_SIDEWAYS`,
      );
  console.log(
    `${narrow} story(ies) no wider than the ${phone.name}'s ${phone.options.viewport.width}px viewport, light and dark`,
  );
  if (!narrow)
    failures.push(
      "no story was measured for sideways scroll: the check read nothing",
    );
}
if (!followed)
  failures.push(
    "no story drew a control that follows the density: the density check measured nothing",
  );
else
  console.log(
    `${followed} control reading(s) followed the density, touch and compact${phone ? `, at the ${phone.name}'s ${phone.options.viewport.width}px` : ""}`,
  );
finish(SUITE, covered, failures);
