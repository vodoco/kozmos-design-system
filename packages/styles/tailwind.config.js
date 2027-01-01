/** @type {import('tailwindcss').Config} */
// eslint-disable-next-line @typescript-eslint/no-require-imports
const plugin = require("tailwindcss/plugin");
// eslint-disable-next-line @typescript-eslint/no-require-imports
const { withTokenAlpha } = require("./postcss/token-alpha.cjs");

// The control sizes that follow ThemeProvider's density (decision 82): each
// reads its token from @kozmos-ds/tokens/css/density.css, touch by default and
// compact under [data-kozmos-density='compact'], and falls back to its touch
// size where no provider sets one (scripts/check-density.mjs holds every
// fallback to the touch token). They are rem, so they follow the reader's
// font size as h-11 did. src/utils.ts teaches the same keys to
// tailwind-merge, so a caller's own size still wins.
const DENSITY_SIZES = {
  "control-sm": "var(--density-control-height-sm, 2.75rem)",
  control: "var(--density-control-height-md, 2.75rem)",
  "control-lg": "var(--density-control-height-lg, 2.75rem)",
  "icon-control-sm": "var(--density-icon-control-size-sm, 2.75rem)",
  "icon-control": "var(--density-icon-control-size-md, 2.75rem)",
  "icon-control-lg": "var(--density-icon-control-size-lg, 3rem)",
  field: "var(--density-field-height-md, 2.75rem)",
  // Badge, on Chip's scale (decision 93): 28, 32 and 36 touch, 20, 24 and
  // 28 compact; an icon Badge is the default height square.
  "badge-sm": "var(--density-badge-height-sm, 1.75rem)",
  badge: "var(--density-badge-height-md, 2rem)",
  "badge-lg": "var(--density-badge-height-lg, 2.25rem)",
};

module.exports = {
  // Tests are not scanned: a class a test names (`ml-2`, `rounded-lg`, a
  // regex like `rounded-[lr]`) is a string the test looks for, not one the
  // package draws, and 21 utilities shipped for no other reason. A class a
  // component uses is in the component, so it is still generated.
  //
  // Nor are our own stylesheets: @apply resolves without the scan, so reading
  // them only added a standalone utility for each word in them that reads as
  // a class, every word an @apply names and property names like `flex-shrink`.
  // No element carried any of the 55, a leftover of the owned-CSS migration.
  //
  // The sources are React's and Vue's (Vue 3 Phase 0): one stylesheet serves
  // both, so a class either draws is generated. Paths are read from this
  // file's folder, whatever directory a build or a check runs in. Vue's specs
  // and stories are tests and examples, not parts, so they are left out like
  // React's tests.
  content: {
    relative: true,
    files: [
      "../react/src/**/*.{js,ts,jsx,tsx}",
      "!../react/src/**/*.test.{js,ts,jsx,tsx}",
      // The Dashboard modules (decision 183) draw from dashboard.css alone,
      // with owned rules (postcss/dashboard-sheet.cjs): a class only they
      // wrote would put Pointr Cloud's code in every product's style.css.
      "!../react/src/dashboard/**",
      "../vue/src/**/*.{vue,js,ts}",
      "!../vue/src/**/*.{spec,test,stories}.{js,ts}",
      // Vue's Dashboard modules, which draw from dashboard.css as React's do.
      "!../vue/src/dashboard/**",
      // Generated data (the React bridge's `on…` props), never classes.
      "!../vue/src/react-bridge/part-takes.ts",
    ],
  },
  // Public, and no part names it: the provider's pointer handler looks for
  // it, and a product can set it. Only one @apply kept it alive when the
  // stylesheets were scanned. scripts/check-config-isolation.mjs fails without
  // it; components:classes:check cannot see it, since no string in the source
  // names it.
  safelist: ["glass-spotlight"],
  // Words Tailwind finds in the source that are never classes here: `hidden`
  // and `visible` in comments and style values, `static` in position types,
  // `transform` and `filter` in style keys and array methods, `blur` and
  // `resize` as event names. Each would otherwise ship a utility nothing
  // draws with. A list, because these are ordinary words in shipped code that
  // no content rule can tell from a class. It is not self-correcting: a
  // component that one day writes one of them as a class gets nothing, so
  // components:classes:check fails on any of them in a class string.
  //
  // Each word is listed with one and two dashes too: Tailwind 3.4 matches the
  // blocklist against the word as written and reads a leading dash as a
  // negative value, so `-filter`, and the `--filter` of a comment naming
  // `pnpm --filter`, still drew `.filter` (22 Dec). postcss/blocklist.test.cjs
  // holds every form.
  blocklist: [
    "blur",
    "filter",
    "hidden",
    "resize",
    "static",
    "transform",
    "visible",
  ].flatMap((word) => [word, `-${word}`, `--${word}`]),
  // Tailwind's breakpoint-width `container`: Kozmos lays out with its own
  // parts and never offers it, and `container` is a word the tests and
  // components use for other things.
  corePlugins: { container: false },
  darkMode: [
    "variant",
    '@scope (:scope[data-theme="dark"]) to ([data-kozmos-root]) { & }',
  ],
  theme: {
    extend: {
      colors: withTokenAlpha({
        // Primitive / Brand Colors
        brand: {
          500: "var(--primitives-colors-theme-500)",
          600: "var(--primitives-colors-theme-600)",
          700: "var(--primitives-colors-theme-700)",
        },
        surface: {
          0: "var(--semantics-surface-0)",
          100: "var(--semantics-surface-100)",
          200: "var(--semantics-surface-200)",
          300: "var(--semantics-surface-300)",
        },
        data: {
          blue: "var(--semantics-data-blue)",
          purple: "var(--semantics-data-purple)",
          teal: "var(--semantics-data-teal)",
          orange: "var(--semantics-data-orange)",
          red: "var(--semantics-data-red)",
          yellow: "var(--semantics-data-yellow)",
        },
        // The user-location marker's blue and its dot's ring, fixed in both
        // themes: the ring white, as SwiftUI and Compose draw it, and the blue
        // the light theme's, so the dot clears 3:1 against the ring in dark
        // too (Olcay, 2026-10-05).
        "map-marker": {
          dot: "var(--semantics-map-marker-dot)",
          ring: "var(--semantics-map-marker-ring)",
        },
        overlay: {
          scrim: "var(--semantics-overlay-scrim)",
          dim: "var(--semantics-overlay-dim)",
        },
        // Semantic: Base
        background: "var(--primitives-colors-background-0)",
        foreground: "var(--primitives-colors-foreground-0)",

        // Semantic: UI Elements
        card: {
          DEFAULT: "var(--primitives-colors-background-0)",
          foreground: "var(--primitives-colors-foreground-0)",
        },
        popover: {
          DEFAULT: "var(--primitives-colors-background-0)",
          foreground: "var(--primitives-colors-foreground-0)",
        },
        primary: {
          DEFAULT: "var(--primitives-colors-theme-600)",
          foreground: "var(--primitives-colors-foreground-1000)",
        },
        // Decision 59 (2026-10-07): a prominent fill (a checked Checkbox or
        // Switch, a selected Chip, a default Tag, Badge or Counter, a filled
        // pin; a filled Button reads the same colour through its own token)
        // is the theme fill, theme 500, the client's base colour, in both
        // themes; what sits on it is the theme foreground, white in both.
        // The fill reads the ramp, and the Button's token is a reference to
        // the same step in the token stylesheets (GAP-23), so one override of
        // theme 500 through ThemeProvider's `tokens` re-brands every fill,
        // the Button's with them; tokens:contrast:check holds the Button's
        // token to that step. `primary` stays theme 600, which turns over
        // with the theme, for text, icons, borders and rings on a surface;
        // its foreground turns black in the dark, so it is never ink on a
        // fill.
        "theme-fill": {
          DEFAULT: "var(--primitives-colors-theme-500)",
          foreground:
            "var(--components-primary-buttons-themed-button-foreground-content-idle)",
        },
        secondary: {
          DEFAULT: "var(--primitives-colors-background-200)",
          foreground: "var(--primitives-colors-foreground-0)",
        },
        muted: {
          DEFAULT: "var(--primitives-colors-background-100)",
          foreground: "var(--primitives-colors-foreground-400)",
        },
        // What cannot be used, in one grey and never faded (decision 301):
        // the fill, and the words and icons on it. Its edge is `border`, or a
        // field's own `input`. The pair a disabled Button is drawn in
        // (decision 197); scripts/component-looks/controls.json has each part.
        disabled: {
          DEFAULT: "var(--semantics-disabled-fill)",
          foreground: "var(--semantics-disabled-foreground)",
        },
        // The fill under the pointer (GAP-228, decision 173): muted in
        // light, one step further in dark, where muted is 1.19:1 on the
        // page. A hover, a press, a highlighted option and a selected Tree
        // or Table row take this; a fill at rest (a placeholder, a track, a
        // read-only field) stays muted, as do the named exceptions in
        // contrast-contract.json's hoverFillExceptions.
        "hover-fill": "var(--semantics-hover-fill)",
        // The inverse surface (decision 192, GAP-210): dark on a light page
        // and light on a dark one, foreground/200 under background/0's words,
        // 13.0:1 and 13.4:1. TooltipContent's tone="inverse" and its arrow.
        inverse: {
          DEFAULT: "var(--semantics-inverse-surface)",
          foreground: "var(--semantics-inverse-on-surface)",
        },
        accent: {
          DEFAULT: "var(--primitives-colors-theme-600)",
          foreground: "var(--primitives-colors-foreground-1000)",
        },
        destructive: {
          DEFAULT: "var(--primitives-colors-emotional-danger-600)",
          foreground: "var(--primitives-colors-foreground-1000)",
          // The emotion as text or a glyph on a page, card or sheet: DEFAULT is the
          // fill, one step lighter, and fails 4.5:1 as text on the greys.
          text: "var(--semantics-emotion-danger-text)",
        },
        success: {
          DEFAULT: "var(--primitives-colors-emotional-success-800)",
          foreground: "var(--primitives-colors-foreground-1000)",
          // The emotion as text or a glyph on a page, card or sheet: DEFAULT is the
          // fill, one step lighter, and fails 4.5:1 as text on the greys.
          text: "var(--semantics-emotion-success-text)",
        },
        warning: {
          DEFAULT: "var(--primitives-colors-emotional-alert-800)",
          foreground: "var(--primitives-colors-foreground-1000)",
          // The emotion as text or a glyph on a page, card or sheet: DEFAULT is the
          // fill, one step lighter, and fails 4.5:1 as text on the greys.
          text: "var(--semantics-emotion-alert-text)",
        },
        info: {
          DEFAULT: "var(--primitives-colors-emotional-info-700)",
          foreground: "var(--primitives-colors-foreground-1000)",
          // The emotion as text or a glyph on a page, card or sheet: DEFAULT is the
          // fill, one step lighter, and fails 4.5:1 as text on the greys.
          text: "var(--semantics-emotion-informative-text)",
        },
        // Border roles. `border` is the container edge, `border-input` the
        // boundary of a control; both live in Semantics.Border in
        // packages/tokens/src/tokens-*.json, and scripts/check-border-parity.mjs
        // holds Figma, native and this file to the same two aliases.
        border: "var(--semantics-border-subtle)",
        input: "var(--semantics-border-input)",
        ring: "var(--primitives-colors-theme-600)",
      }),
      // A bare `border` is the container edge, as `border` above says: the
      // role. Until 2026-09-22 it was Tailwind's own gray-200 (#e5e7eb), in
      // the dark as in the light, on every border the package left bare —
      // Dialog, Popover, Toast, Menu, the listbox, the tables.
      borderColor: {
        DEFAULT: "var(--semantics-border-subtle)",
      },
      borderRadius: {
        sm: "var(--primitives-radius-sm)",
        md: "var(--primitives-radius-md)", // Alias for Base in new system, or strictly md
        lg: "var(--primitives-radius-lg)",
        xl: "var(--primitives-radius-xl)",
        "2xl": "var(--primitives-radius-2xl)",
        full: "var(--primitives-radius-full)",
        // Semantic Aliases
        card: "var(--primitives-radius-card)",
        input: "var(--primitives-radius-input)",
        button: "var(--primitives-radius-button)",

        // Semantic radius roles. This is the vocabulary to reach for: name the
        // job, not the size. Changing how round the product feels is then one
        // alias edit in packages/tokens/src/tokens-*.json under
        // Semantics.Radius, not a sweep through class names.
        //
        // The variables are unitless numbers on purpose — they resolve to the
        // same numeric scale iOS and Android read, so the three platforms
        // cannot drift the way rounded-md (16px) and radius100 (8px) did.
        // Hence the calc.
        none: "calc(var(--semantics-radius-none) * 1px)",
        marker: "calc(var(--semantics-radius-marker) * 1px)",
        control: "calc(var(--semantics-radius-control) * 1px)",
        container: "calc(var(--semantics-radius-container) * 1px)",
        panel: "calc(var(--semantics-radius-panel) * 1px)",
        pill: "calc(var(--semantics-radius-pill) * 1px)",
        // A button's corner follows its size in compact (decision 333): the
        // density's share of the control role, 1 in touch. Named as the
        // heights are: `rounded-control-sm` goes with `h-control-sm`, and a
        // Button's 48 keeps `rounded-control`. `xs` is a 20 or 24 mark's.
        ...Object.fromEntries(
          [
            ["control-sm", "control-radius-share-sm"],
            ["control-md", "control-radius-share-md"],
            ["icon-control-xs", "icon-control-radius-share-xs"],
            ["icon-control-sm", "icon-control-radius-share-sm"],
            ["icon-control", "icon-control-radius-share-md"],
            ["icon-control-lg", "icon-control-radius-share-lg"],
          ].map(([role, share]) => [
            role,
            `calc(var(--semantics-radius-control) * var(--density-${share}, 1) * 1px)`,
          ]),
        ),
      },
      opacity: {
        0: "var(--primitives-opacity-0)",
        5: "var(--primitives-opacity-5)",
        10: "var(--primitives-opacity-10)",
        25: "var(--primitives-opacity-25)",
        50: "var(--primitives-opacity-50)",
        75: "var(--primitives-opacity-75)",
        100: "var(--primitives-opacity-100)",
      },
      zIndex: {
        0: "var(--primitives-layer-0)",
        10: "var(--primitives-layer-10)",
        20: "var(--primitives-layer-20)",
        30: "var(--primitives-layer-30)",
        40: "var(--primitives-layer-40)",
        50: "var(--primitives-layer-50)",
        auto: "var(--primitives-layer-auto)",
        toast: "100", // Standardize toast layer
      },
      borderWidth: {
        DEFAULT: "1px",
        0: "var(--primitives-border-width-none)",
        sm: "var(--primitives-border-width-sm)",
        md: "var(--primitives-border-width-md)",
        lg: "var(--primitives-border-width-lg)",
      },
      fontFamily: {
        // `sans` used to be ["var(--primitives-typography-font-family-primary)",
        // "sans-serif"], i.e. `"Readex Pro", sans-serif` — and Readex Pro has
        // never been loaded anywhere: no @font-face, no webfont link, no file in
        // the repo. Every page has quietly been rendering the generic
        // sans-serif, which on macOS is Helvetica, while iOS rendered SF Pro and
        // Android rendered Roboto. The system role makes that deliberate instead
        // of accidental, and puts the whole stack in the token rather than here.
        sans: "var(--semantics-typography-family-system)",
        mono: "var(--semantics-typography-family-mono)",
        // Opt-in, and it falls back to the system stack rather than to a generic
        // family, so an unloaded brand font degrades to the same thing everything
        // else uses instead of to Helvetica.
        brand:
          "var(--semantics-typography-family-brand), var(--semantics-typography-family-system)",
      },
      // The window's height in the part's own pixels: a kiosk draws it larger.
      maxHeight: { screen: "calc(100vh / var(--kozmos-zoom, 1))" },
      screens: {
        mobile: "375px",
        tablet: "768px",
        laptop: "1024px",
        desktop: "1440px",
      },
      boxShadow: {
        sm: "var(--shadow-sm)",
        md: "var(--shadow-md)",
        lg: "var(--shadow-lg)",

        // Elevation roles. Name the job, not the depth: a card is raised, map
        // chrome floats, a menu overlays. These live in Semantics.Elevation in
        // packages/tokens/src/tokens-*.json, and scripts/check-elevation-parity.mjs
        // holds Figma, native and this file to the same three aliases.
        raised: "var(--semantics-elevation-raised)",
        floating: "var(--semantics-elevation-floating)",
        overlay: "var(--semantics-elevation-overlay)",
        // The map controls' own, three layers: the SDK's (decision 40).
        "map-control": "var(--semantics-elevation-map-control)",
      },
      // Tailwind's own list, with the prefixed backdrop-filter beside the
      // standard one. Given only the standard one, autoprefixer wrote the
      // declaration three times (prefixed, standard, both), and only the
      // last ever applied.
      transitionProperty: {
        DEFAULT:
          "color, background-color, border-color, text-decoration-color, fill, stroke, opacity, box-shadow, transform, filter, backdrop-filter, -webkit-backdrop-filter",
      },
      transitionDuration: {
        DEFAULT: "calc(150ms * var(--semantics-motion-duration-scale, 1))", // Updated to semantics
        75: "calc(75ms * var(--semantics-motion-duration-scale, 1))",
        100: "calc(100ms * var(--semantics-motion-duration-scale, 1))",
        150: "calc(150ms * var(--semantics-motion-duration-scale, 1))",
        200: "calc(200ms * var(--semantics-motion-duration-scale, 1))",
        300: "calc(300ms * var(--semantics-motion-duration-scale, 1))",
        500: "calc(500ms * var(--semantics-motion-duration-scale, 1))",
        700: "calc(700ms * var(--semantics-motion-duration-scale, 1))",
        1000: "calc(1000ms * var(--semantics-motion-duration-scale, 1))",
      },
      // Accordion opens and closes over its content's height, which Radix
      // measures into --radix-accordion-content-height. Its content carried
      // animate-accordion-down and -up from the start, and with no keyframes
      // here they compiled to nothing: it opened and closed at once. It runs
      // on the standard motion tokens, as the owned sheet and reveal motion
      // do, and its chevron turns on the same two (.kozmos-accordion-chevron),
      // so they move together; reduced motion stops both in owned CSS
      // (.kozmos-accordion-content). The boxed form's content has no
      // overflow-hidden of its own, so a form's focus rings draw whole at
      // rest: the keyframes clip it for as long as it moves.
      keyframes: {
        "accordion-down": {
          from: { height: "0", overflow: "hidden" },
          to: {
            height:
              "calc(var(--radix-accordion-content-height) / var(--kozmos-zoom, 1))",
            overflow: "hidden",
          },
        },
        "accordion-up": {
          from: {
            height:
              "calc(var(--radix-accordion-content-height) / var(--kozmos-zoom, 1))",
            overflow: "hidden",
          },
          to: { height: "0", overflow: "hidden" },
        },
      },
      animation: {
        "accordion-down":
          "accordion-down var(--semantics-motion-duration-standard) var(--semantics-motion-easing-standard)",
        "accordion-up":
          "accordion-up var(--semantics-motion-duration-standard) var(--semantics-motion-easing-standard)",
      },
      width: {
        ...DENSITY_SIZES,
        "touch-min": "var(--primitives-touch-min)",
        "touch-comfortable": "var(--primitives-touch-comfortable)",
        mobile: "375px",
        tablet: "768px",
        laptop: "1024px",
        desktop: "1440px",
      },
      height: {
        ...DENSITY_SIZES,
        "touch-min": "var(--primitives-touch-min)",
        "touch-comfortable": "var(--primitives-touch-comfortable)",
        "grid-gutter": "var(--primitives-grid-gutter)", // 24px
        mobile: "375px",
        tablet: "768px",
        laptop: "1024px",
        desktop: "1440px",
      },
      minWidth: {
        "touch-min": "var(--primitives-touch-min)",
        "touch-comfortable": "var(--primitives-touch-comfortable)",
      },
      minHeight: {
        screen: "calc(100vh / var(--kozmos-zoom, 1))",
        ...DENSITY_SIZES,
        "touch-min": "var(--primitives-touch-min)",
        "touch-comfortable": "var(--primitives-touch-comfortable)",
      },
    },
  },
  plugins: [
    // Dialog, Drawer, FeedbackCard, Menu, Popover, Select, Toast and Tooltip have
    // referenced animate-in / animate-out / fade-in-0 / zoom-in-95 / slide-in-from-*
    // since they were written, and nothing generated them: the built stylesheet
    // carried only Tailwind own ping, pulse and spin, so every overlay appeared
    // instantly. The classes are strings, so types and tests pass either way, and
    // Chromatic — the one gate that would have shown it — has been on its snapshot
    // limit since early September. Measured 2026-09-12.
    // eslint-disable-next-line @typescript-eslint/no-require-imports
    require("tailwindcss-animate"),
    plugin(function ({ addUtilities, theme }) {
      addUtilities({
        ".glass": {
          position: "relative", // Ensure pseudo-elements align
          "backdrop-filter": "var(--glass-filter)",
          "-webkit-backdrop-filter": "var(--glass-filter)",
          "background-color":
            "rgba(var(--kozmos-glass-rgb), var(--glass-opacity))",
          "background-image": "var(--glass-noise-image, none)",
          border: "1px solid rgba(255, 255, 255, var(--glass-bevel-opacity))",
          "will-change": "backdrop-filter, transform",
          overflow: "hidden", // Contain the surface texture
          // THICK GLASS ENHANCEMENTS:
          "box-shadow": "var(--glass-inner-shadow)",
          transform: "scale(var(--glass-scale, 1))",
          transition:
            "transform calc(300ms * var(--semantics-motion-duration-scale, 1)) cubic-bezier(0.25, 0.8, 0.25, 1), box-shadow calc(300ms * var(--semantics-motion-duration-scale, 1)) ease",
        },
        ".glass::before": {
          content: '""',
          position: "absolute",
          inset: "0",
          "pointer-events": "none",
          "z-index": "1", // On top of background color
          opacity: "var(--glass-surface-opacity)",
          filter: "var(--glass-surface-filter)",
          "mix-blend-mode": "overlay",
        },
        ".glass > *": {
          position: "relative",
          "z-index": "2", // Ensure content is above surface texture
        },
        ".glass-spotlight": {
          position: "relative",
          overflow: "hidden",
        },
        ".glass-spotlight::after": {
          content: '""',
          position: "absolute",
          inset: "0",
          background:
            "radial-gradient(800px circle at var(--spotlight-x) var(--spotlight-y), rgba(255, 255, 255, 0.06), transparent 40%)",
          "z-index": "10",
          "pointer-events": "none",
          opacity: "var(--glass-spotlight-opacity, 0)",
        },
        ".glass-bevel": {
          // Bevel with optional Dispersion (Chromatic Aberration) simulation
          // Mixes standard bevel shadows with Red/Blue color shifts based on dispersion opacity
          "box-shadow": "var(--glass-composite-shadow)",
        },
        ".glass-edge-spotlight": {
          position: "relative",
        },
        ".glass-edge-spotlight::after": {
          content: '""',
          position: "absolute",
          inset: "-1px", // Hug the border
          "z-index": "10", // Topmost
          "pointer-events": "none",
          "border-radius": "inherit",
          background: "transparent",
          border: "1.5px solid rgba(255, 255, 255, 0.4)",
          "mask-image":
            "radial-gradient(200px circle at var(--spotlight-x) var(--spotlight-y), black, transparent)",
          "-webkit-mask-image":
            "radial-gradient(200px circle at var(--spotlight-x) var(--spotlight-y), black, transparent)",
          opacity: "var(--glass-spotlight-opacity, 0)",
        },
      });
    }),
  ],
};
