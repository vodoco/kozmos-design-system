/**
 * Every story the Vue Storybook builds (apps/docs/.storybook-vue, from
 * packages/vue/src/**\/*.stories.ts and apps/docs/stories-vue), and what
 * checks it in a browser. The
 * four suites are Vue's counterparts of React's browser suites (Vue 3 Phase
 * 0, P0.5), each run over the built Vue Storybook in Chromium, Firefox and
 * WebKit:
 *
 * - `themes`: every story in light and dark, touch and compact: everything
 *   it draws in <body> sits in a Kozmos root, every root and portal carries
 *   the toolbar's theme and its density, every control that reads a density
 *   token is its density's size, and every colour comes from the same token
 *   light and dark (scripts/check-vue-themes.mjs);
 * - `owned-css`: every `.kozmos-*` class a story draws is a rule of the
 *   stylesheet, and what the owned rules declare holds with every `@scope`
 *   rule removed, as WebKit draws a field (scripts/check-vue-owned-css.mjs);
 * - `token-references`: no `var()` a drawn element reads is unresolved, and
 *   every colour it paints moves with the theme's colour tokens: it is taken
 *   from one, not written in (scripts/check-vue-token-references.mjs);
 * - `interactions`: the story's interaction, with real keyboard and pointer
 *   input, and an axe scan at WCAG 2.2 AA of every story, light and dark,
 *   as it draws and after its interaction (scripts/check-vue-interactions.mjs).
 *
 * The three generic suites run over every story unless `exempt` names the
 * suite with the reason. The interaction suite runs the interaction a story
 * names, from its own table; `exempt.interactions` says why a story has
 * none, and spares it the interaction only: axe scans it all the same. Each
 * suite starts by holding this register to the built index
 * (`coverageProblems`): a story that is not here fails all four, so a new
 * Vue story cannot go unchecked, and an entry whose story is gone fails them
 * too.
 *
 * Every Vue story's id starts `vue-` and no React story's does
 * (`storyIdProblems`): the visual review's baselines of both Storybooks
 * share one folder, named by story id, so the prefix is all that keeps a
 * Vue story's drawing from overwriting a React story's. The register's own
 * ids are held to it in `pnpm test:ci` (scripts/ci/vue-story-coverage.test.mjs),
 * the built Vue index by every Vue suite, and React's built index by the
 * visual review and its baseline pruning (tests/visual/capture.ts,
 * scripts/visual/prune-baselines.mjs).
 */
export const VUE_SUITES = [
  "themes",
  "owned-css",
  "token-references",
  "interactions",
];

/**
 * @type {Record<string, { interaction: string | null, exempt?: Record<string, string> }>}
 */
export const VUE_STORIES = {
  "vue-core-actions-button--default": { interaction: "button" },
  "vue-core-actions-button--destructive": { interaction: "button" },
  "vue-core-actions-button--outline": { interaction: "button" },
  "vue-core-actions-button--secondary": { interaction: "button" },
  "vue-core-actions-button--ghost": { interaction: "button" },
  "vue-core-actions-button--link": { interaction: "button" },
  "vue-core-actions-button--glass": { interaction: "button" },
  "vue-core-actions-button--subtle": { interaction: "button" },
  "vue-core-actions-button--subtle-emotions": {
    interaction: "buttons-in-order",
  },
  "vue-core-actions-button--loading": { interaction: "button-loading" },
  "vue-core-actions-button--disabled": { interaction: "button-disabled" },
  "vue-core-actions-button--emotions": { interaction: "buttons-in-order" },
  "vue-core-actions-button--ai": { interaction: "buttons-in-order" },
  "vue-core-data-display-badge--default": {
    interaction: null,
    exempt: {
      interactions:
        "Badge is a status, not a control (decision 93): nothing to focus or press, so there is no interaction; axe scans it",
    },
  },
  "vue-core-data-display-badge--concentric-ends": {
    interaction: "concentric-ends",
  },
  "vue-core-data-display-badge--outline": {
    interaction: null,
    exempt: {
      interactions:
        "Badge is a status, not a control (decision 93): nothing to focus or press, so there is no interaction; axe scans it",
    },
  },
  "vue-core-data-display-badge--with-counter": {
    interaction: null,
    exempt: {
      interactions:
        "Badge is a status, not a control (decision 93): nothing to focus or press, so there is no interaction; axe scans it",
    },
  },
  "vue-core-data-display-badge--default-with-counter": {
    interaction: null,
    exempt: {
      interactions:
        "Badge is a status, not a control (decision 93): nothing to focus or press, so there is no interaction; axe scans it",
    },
  },
  "vue-core-data-display-badge--icon": {
    interaction: null,
    exempt: {
      interactions:
        "Badge is a status, not a control (decision 93): nothing to focus or press, so there is no interaction; axe scans it",
    },
  },
  "vue-core-layout-separator--default": {
    interaction: null,
    exempt: {
      interactions:
        "Separator is a line between groups: nothing to focus or press, so there is no interaction; axe scans it",
    },
  },
  "vue-foundations-theming-themeprovider--default": {
    interaction: "theme-switch",
    exempt: {
      themes:
        "The story's own KozmosThemeProvider is the demo: it follows the theme its buttons set (system until one is pressed), not the toolbar's, as React's story draws it; the interaction checks each button's theme",
    },
  },
  "vue-foundations-theming-themeprovider--density": {
    interaction: null,
    exempt: {
      interactions:
        "Decision 82's controls at both densities, each one's interaction its own story's (Button, IconButton, Input, Select, Combobox, MultiSelect, NumberInput, PasswordInput); the themes suite measures each at its density, and axe scans them",
    },
  },
  "vue-foundations-typography-text--default": {
    interaction: null,
    exempt: {
      interactions:
        "Text is words on the page, not a control: nothing to focus or press, so there is no interaction; axe scans it",
    },
  },
  "vue-foundations-typography-text--muted": {
    interaction: null,
    exempt: {
      interactions:
        "Text is words on the page, not a control: nothing to focus or press, so there is no interaction; axe scans it",
    },
  },
  "vue-foundations-typography-text--large-bold": {
    interaction: null,
    exempt: {
      interactions:
        "Text is words on the page, not a control: nothing to focus or press, so there is no interaction; axe scans it",
    },
  },
  "vue-foundations-typography-heading--default": {
    interaction: null,
    exempt: {
      interactions:
        "Heading is words on the page, not a control: nothing to focus or press, so there is no interaction; axe scans it",
    },
  },
  "vue-foundations-typography-heading--all-levels": {
    interaction: null,
    exempt: {
      interactions:
        "Heading is words on the page, not a control: nothing to focus or press, so there is no interaction; axe scans it",
    },
  },
  "vue-core-inputs-label--default": {
    interaction: null,
    exempt: {
      interactions:
        "A Label alone names nothing to focus or press, so there is no interaction; axe scans it",
    },
  },
  "vue-core-inputs-label--with-input": { interaction: "label-focuses-field" },
  "vue-foundations-icons-icon--default": {
    interaction: null,
    exempt: {
      interactions:
        "Icon is a glyph, decoration unless named: nothing to focus or press, so there is no interaction; axe scans it",
    },
  },
  "vue-foundations-icons-icon--sizes": {
    interaction: null,
    exempt: {
      interactions:
        "Icon is a glyph, decoration unless named: nothing to focus or press, so there is no interaction; axe scans it",
    },
  },
  "vue-foundations-icons-icon--colors": {
    interaction: null,
    exempt: {
      interactions:
        "Icon is a glyph, decoration unless named: nothing to focus or press, so there is no interaction; axe scans it",
    },
  },
  "vue-foundations-icons-icon--registry": {
    interaction: null,
    exempt: {
      interactions:
        "Icon is a glyph, decoration unless named: nothing to focus or press, so there is no interaction; axe scans it",
    },
  },
  "vue-core-data-display-kbd--default": {
    interaction: null,
    exempt: {
      interactions:
        "Kbd draws a key, it is not one: nothing to focus or press, so there is no interaction; axe scans it",
    },
  },
  "vue-core-data-display-kbd--combination": {
    interaction: null,
    exempt: {
      interactions:
        "Kbd draws a key, it is not one: nothing to focus or press, so there is no interaction; axe scans it",
    },
  },
  "vue-core-data-display-kbd--in-a-hint": {
    interaction: null,
    exempt: {
      interactions:
        "Kbd draws a key, it is not one: nothing to focus or press, so there is no interaction; axe scans it",
    },
  },
  "vue-core-data-display-codeblock--default": { interaction: "button" },
  "vue-core-data-display-codeblock--scroll": {
    interaction: null,
    exempt: {
      interactions:
        "A read-only scroller: no interaction in the table drives scrolling; its tabindex keeps it a keyboard stop, and axe scans it (scrollable-region-focusable)",
    },
  },
  "vue-core-media-spriteicon--default": {
    interaction: null,
    exempt: {
      interactions:
        "SpriteIcon is an image of a map type, not a control: nothing to focus or press, so there is no interaction; axe scans it",
    },
  },
  "vue-core-media-qrcode--default": {
    interaction: null,
    exempt: {
      interactions:
        "QRCode is an image, not a control: nothing to focus or press, so there is no interaction; axe scans it",
    },
  },
  "vue-core-media-qrcode--sizes": {
    interaction: null,
    exempt: {
      interactions:
        "QRCode is an image, not a control: nothing to focus or press, so there is no interaction; axe scans it",
    },
  },
  "vue-core-media-qrcode--error-correction": {
    interaction: null,
    exempt: {
      interactions:
        "QRCode is an image, not a control: nothing to focus or press, so there is no interaction; axe scans it",
    },
  },
  "vue-core-media-scancard--default": {
    interaction: null,
    exempt: {
      interactions:
        "ScanCard is an image and its words: nothing to focus or press, so there is no interaction; axe scans it",
    },
  },
  "vue-core-media-scancard--vertical": {
    interaction: null,
    exempt: {
      interactions:
        "ScanCard is an image and its words: nothing to focus or press, so there is no interaction; axe scans it",
    },
  },
  "vue-core-media-scannerviewfinder--default": {
    interaction: "scanner-viewfinder",
  },
  "vue-core-media-scannerviewfinder--detected": {
    interaction: "scanner-viewfinder",
  },
  "vue-core-media-cameraviewfinder--default": {
    interaction: "camera-viewfinder",
  },
  "vue-core-media-cameraviewfinder--busy": { interaction: "camera-viewfinder" },
  "vue-core-layout-box--default": {
    interaction: null,
    exempt: {
      interactions:
        "Box is a plain block with nothing of its own to focus or press, so there is no interaction; axe scans it",
    },
  },
  "vue-core-layout-box--as-child": {
    interaction: null,
    exempt: {
      interactions:
        "Box is a plain block with nothing of its own to focus or press, so there is no interaction; axe scans it",
    },
  },
  "vue-core-layout-stack--default": {
    interaction: null,
    exempt: {
      interactions:
        "Stack lays its items out and has nothing of its own to focus or press, so there is no interaction; axe scans it",
    },
  },
  "vue-core-layout-stack--horizontal": {
    interaction: null,
    exempt: {
      interactions:
        "Stack lays its items out and has nothing of its own to focus or press, so there is no interaction; axe scans it",
    },
  },
  "vue-core-layout-grid--default": {
    interaction: null,
    exempt: {
      interactions:
        "Grid lays its items out and has nothing of its own to focus or press, so there is no interaction; axe scans it",
    },
  },
  "vue-core-layout-grid--virtualized": { interaction: "virtual-grid" },
  "vue-core-layout-container--in-a-panel": {
    interaction: null,
    exempt: {
      interactions:
        "Container pads a region and has nothing of its own to focus or press, so there is no interaction; axe scans it",
    },
  },
  "vue-core-layout-container--block-inset": {
    interaction: null,
    exempt: {
      interactions:
        "Container pads a region and has nothing of its own to focus or press, so there is no interaction; axe scans it",
    },
  },
  "vue-core-layout-container--default": {
    interaction: null,
    exempt: {
      interactions:
        "Container pads a region and has nothing of its own to focus or press, so there is no interaction; axe scans it",
    },
  },
  "vue-core-layout-container--fluid": {
    interaction: null,
    exempt: {
      interactions:
        "Container pads a region and has nothing of its own to focus or press, so there is no interaction; axe scans it",
    },
  },
  "vue-core-layout-surface--solid": {
    interaction: null,
    exempt: {
      interactions:
        "Surface is a material under its content, with nothing of its own to focus or press, so there is no interaction; axe scans it",
    },
  },
  "vue-core-layout-surface--glass": {
    interaction: null,
    exempt: {
      interactions:
        "Surface is a material under its content, with nothing of its own to focus or press, so there is no interaction; axe scans it",
    },
  },
  "vue-core-layout-surface--glass-panel": {
    interaction: null,
    exempt: {
      interactions:
        "Surface is a material under its content, with nothing of its own to focus or press, so there is no interaction; axe scans it",
    },
  },
  "vue-core-data-display-tag--default": {
    interaction: null,
    exempt: {
      interactions:
        "A Tag with no remove listener is a label: nothing to focus or press, so there is no interaction; axe scans it",
    },
  },
  "vue-core-data-display-tag--emotions": {
    interaction: null,
    exempt: {
      interactions:
        "A Tag with no remove listener is a label: nothing to focus or press, so there is no interaction; axe scans it",
    },
  },
  "vue-core-data-display-tag--removable": { interaction: "button" },
  "vue-core-data-display-tag--concentric-ends": {
    interaction: "concentric-ends",
  },
  "vue-core-data-display-avatar--default": {
    interaction: null,
    exempt: {
      interactions:
        "Avatar is a picture or its initials: nothing to focus or press, so there is no interaction; axe scans it",
    },
  },
  "vue-core-data-display-avatar--fallback": {
    interaction: null,
    exempt: {
      interactions:
        "Avatar is a picture or its initials: nothing to focus or press, so there is no interaction; axe scans it",
    },
  },
  "vue-core-feedback-spinner--default": {
    interaction: null,
    exempt: {
      interactions:
        "Spinner is a status: nothing to focus or press, so there is no interaction; axe scans it",
    },
  },
  "vue-core-feedback-spinner--small": {
    interaction: null,
    exempt: {
      interactions:
        "Spinner is a status: nothing to focus or press, so there is no interaction; axe scans it",
    },
  },
  "vue-core-feedback-spinner--large": {
    interaction: null,
    exempt: {
      interactions:
        "Spinner is a status: nothing to focus or press, so there is no interaction; axe scans it",
    },
  },
  "vue-core-feedback-spinner--every-size": {
    interaction: null,
    exempt: {
      interactions:
        "Spinner is a status: nothing to focus or press, so there is no interaction; axe scans it",
    },
  },
  "vue-core-feedback-spinner--in-a-button": { interaction: "button-loading" },
  "vue-core-feedback-skeleton--default": {
    interaction: null,
    exempt: {
      interactions:
        "Skeleton is a placeholder: nothing to focus or press, so there is no interaction; axe scans it",
    },
  },
  "vue-core-feedback-signalmeter--default": {
    interaction: null,
    exempt: {
      interactions:
        "SignalMeter is a meter: nothing to focus or press, so there is no interaction; axe scans it",
    },
  },
  "vue-core-feedback-signalmeter--tones": {
    interaction: null,
    exempt: {
      interactions:
        "SignalMeter is a meter: nothing to focus or press, so there is no interaction; axe scans it",
    },
  },
  "vue-core-feedback-signalmeter--walking": { interaction: "signal-meter" },
  "vue-core-feedback-completionburst--default": {
    interaction: null,
    exempt: {
      interactions:
        "CompletionBurst is decoration, hidden from assistive technology: nothing to focus or press, so there is no interaction; axe scans it",
    },
  },
  "vue-core-feedback-completionburst--own-icon": {
    interaction: null,
    exempt: {
      interactions:
        "CompletionBurst is decoration, hidden from assistive technology: nothing to focus or press, so there is no interaction; axe scans it",
    },
  },
  "vue-core-feedback-completionburst--played-again": {
    interaction: "completion-burst",
  },
  "vue-core-feedback-progress--default": {
    interaction: null,
    exempt: {
      interactions:
        "Progress is a progressbar, a status: nothing to focus or press, so there is no interaction; axe scans it",
    },
  },
  "vue-core-feedback-progress--indeterminate": {
    interaction: null,
    exempt: {
      interactions:
        "Progress is a progressbar, a status: nothing to focus or press, so there is no interaction; axe scans it",
    },
  },
  "vue-core-feedback-progress--circular": {
    interaction: null,
    exempt: {
      interactions:
        "Progress is a progressbar, a status: nothing to focus or press, so there is no interaction; axe scans it",
    },
  },
  "vue-core-feedback-progress--top-of-page": {
    interaction: null,
    exempt: {
      interactions:
        "Progress is a progressbar, a status: nothing to focus or press, so there is no interaction; axe scans it",
    },
  },
  "vue-core-feedback-progress--circular-sizes": {
    interaction: null,
    exempt: {
      interactions:
        "Progress is a progressbar, a status: nothing to focus or press, so there is no interaction; axe scans it",
    },
  },
  "vue-core-feedback-progress--circular-complete": {
    interaction: null,
    exempt: {
      interactions:
        "Progress is a progressbar, a status: nothing to focus or press, so there is no interaction; axe scans it",
    },
  },
  "vue-core-feedback-progress--levels-added": {
    interaction: null,
    exempt: {
      interactions:
        "Progress is a progressbar, a status: nothing to focus or press, so there is no interaction; axe scans it",
    },
  },
  "vue-core-feedback-progress--tones": {
    interaction: null,
    exempt: {
      interactions:
        "Progress is a progressbar, a status: nothing to focus or press, so there is no interaction; axe scans it",
    },
  },
  "vue-core-feedback-progress--animated-update": {
    interaction: null,
    exempt: {
      interactions:
        "Progress is a progressbar, a status: nothing to focus or press, so there is no interaction; axe scans it",
    },
  },
  "vue-core-feedback-progress--selected-section": {
    interaction: null,
    exempt: {
      interactions:
        "ProgressTrack is decorative, in a box that says what it means: nothing to focus or press, so there is no interaction; axe scans it",
    },
  },
  "vue-core-feedback-progress--live-position": {
    interaction: null,
    exempt: {
      interactions:
        "ProgressTrack is decorative, in a box that says what it means: nothing to focus or press, so there is no interaction; axe scans it",
    },
  },
  "vue-core-data-display-personamark--default": {
    interaction: null,
    exempt: {
      interactions:
        "PersonaMark is a mark, or an image named by the persona: nothing to focus or press, so there is no interaction; axe scans it",
    },
  },
  "vue-core-data-display-personamark--named": {
    interaction: null,
    exempt: {
      interactions:
        "PersonaMark is a mark, or an image named by the persona: nothing to focus or press, so there is no interaction; axe scans it",
    },
  },
  "vue-core-data-display-personamark--group": {
    interaction: null,
    exempt: {
      interactions:
        "PersonaMark is a mark, or an image named by the persona: nothing to focus or press, so there is no interaction; axe scans it",
    },
  },
  "vue-core-data-display-personamark--in-a-persona-list": {
    interaction: null,
    exempt: {
      interactions:
        "PersonaMark takes no input; the list's checkboxes are KozmosCheckbox, whose own stories press them (the checkbox interaction), so there is no interaction here; axe scans it",
    },
  },
  "vue-core-layout-card--default": { interaction: "controls-in-order" },
  "vue-core-layout-card--title-level": {
    interaction: null,
    exempt: {
      interactions:
        "A card is a surface, not a control: this story draws no link, button or field, so there is no interaction; axe scans it",
    },
  },
  "vue-core-layout-card--padding": {
    interaction: null,
    exempt: {
      interactions:
        "A card is a surface, not a control: this story draws no link, button or field, so there is no interaction; axe scans it",
    },
  },
  "vue-core-layout-card--without-header": { interaction: "buttons-in-order" },
  "vue-core-layout-card--header-actions": { interaction: "button" },
  "vue-core-layout-card--subtle-header": { interaction: "buttons-in-order" },
  "vue-core-layout-card--title-size": {
    interaction: null,
    exempt: {
      interactions:
        "A card is a surface, not a control: this story draws no link, button or field, so there is no interaction; axe scans it",
    },
  },
  "vue-core-layout-pageheader--plain": { interaction: "controls-in-order" },
  "vue-core-layout-pageheader--default": { interaction: "controls-in-order" },
  "vue-core-layout-pageheader--landing": { interaction: "button" },
  "vue-core-layout-pageheader--with-info": { interaction: "controls-in-order" },
  "vue-core-layout-pageheader--with-leading": { interaction: "button" },
  "vue-core-layout-breadcrumb--default": { interaction: "controls-in-order" },
  "vue-core-layout-breadcrumb--separator": {
    interaction: "controls-in-order",
  },
  "vue-core-actions-link--default": { interaction: "controls-in-order" },
  "vue-core-actions-link--subtle": { interaction: "controls-in-order" },
  "vue-core-actions-link--external": { interaction: "controls-in-order" },
  "vue-core-actions-link--external-in-text": {
    interaction: "controls-in-order",
  },
  "vue-core-actions-link--external-right-to-left": {
    interaction: "controls-in-order",
  },
  "vue-core-feedback-emptystate--default": { interaction: "button" },
  "vue-core-feedback-emptystate--compact": {
    interaction: null,
    exempt: {
      interactions:
        "An empty state with no action draws no link, button or field, so there is no interaction; axe scans it",
    },
  },
  "vue-core-feedback-emptystate--download-progress": { interaction: "button" },
  "vue-core-feedback-emptystate--with-list": { interaction: "button" },
  "vue-core-feedback-emptystate--title-level": { interaction: "button" },
  "vue-core-data-display-list--default": {
    interaction: null,
    exempt: {
      interactions:
        "A list of rows of words: nothing to focus or press, so there is no interaction; axe scans it",
    },
  },
  "vue-core-data-display-list--compact": {
    interaction: null,
    exempt: {
      interactions:
        "A list of rows of words: nothing to focus or press, so there is no interaction; axe scans it",
    },
  },
  "vue-core-data-display-list--checklist": {
    interaction: "buttons-in-order",
  },
  "vue-core-data-display-list--persona-visibility": {
    interaction: "persona-visibility",
  },
  "vue-core-data-display-list--step-status": {
    interaction: null,
    exempt: {
      interactions:
        "A list of steps, each its status mark and its name (GAP-357, decision 244): nothing to focus or press, so there is no interaction; axe scans it",
    },
  },
  "vue-core-data-display-list--step-status-failed": {
    interaction: null,
    exempt: {
      interactions:
        "A list of steps, each its status mark and its name (GAP-357, decision 244): nothing to focus or press, so there is no interaction; axe scans it",
    },
  },
  "vue-core-data-display-list--all-statuses": {
    interaction: null,
    exempt: {
      interactions:
        "A list of steps, each its status mark and its name (GAP-357, decision 244): nothing to focus or press, so there is no interaction; axe scans it",
    },
  },
  "vue-core-data-display-list--numbered": {
    interaction: null,
    exempt: {
      interactions:
        "A list of words (GAP-502): nothing to focus or press, so there is no interaction; axe scans it",
    },
  },
  "vue-core-data-display-list--numbered-from": {
    interaction: null,
    exempt: {
      interactions:
        "A list of words (GAP-502): nothing to focus or press, so there is no interaction; axe scans it",
    },
  },
  "vue-core-data-display-list--bulleted": {
    interaction: null,
    exempt: {
      interactions:
        "A list of words (GAP-502): nothing to focus or press, so there is no interaction; axe scans it",
    },
  },
  "vue-core-data-display-descriptionlist--default": {
    interaction: null,
    exempt: {
      interactions:
        "A read-only record (decision 199): values under labels, nothing to focus or press; axe scans it",
    },
  },
  "vue-core-data-display-descriptionlist--long-value": {
    interaction: "read-more",
  },
  "vue-core-data-display-metastrip--default": {
    interaction: "meta-strip-focus",
  },
  "vue-core-data-display-metastrip--with-visible-labels": {
    interaction: "meta-strip-focus",
  },
  "vue-core-data-display-metastrip--overflowing": {
    interaction: "meta-strip-scroll",
  },
  "vue-core-data-display-timeline--detailed": {
    interaction: null,
    exempt: {
      interactions:
        "A timeline of events is read, not operated: nothing to focus or press; axe scans it",
    },
  },
  "vue-core-data-display-timeline--basic": {
    interaction: null,
    exempt: {
      interactions:
        "A timeline of events is read, not operated: nothing to focus or press; axe scans it",
    },
  },
  "vue-core-data-display-timeline--compact": {
    interaction: null,
    exempt: {
      interactions:
        "A timeline of events is read, not operated: nothing to focus or press; axe scans it",
    },
  },
  "vue-core-data-display-timeline--default": {
    interaction: null,
    exempt: {
      interactions:
        "A timeline of events is read, not operated: nothing to focus or press; axe scans it",
    },
  },
  "vue-core-feedback-alert--default": {
    interaction: null,
    exempt: {
      interactions:
        "An Alert is a notice with no control of its own: nothing to focus or press; axe scans it",
    },
  },
  "vue-core-feedback-alert--destructive": {
    interaction: null,
    exempt: {
      interactions:
        "An Alert is a notice with no control of its own: nothing to focus or press; axe scans it",
    },
  },
  "vue-core-feedback-alert--success": {
    interaction: null,
    exempt: {
      interactions:
        "An Alert is a notice with no control of its own: nothing to focus or press; axe scans it",
    },
  },
  "vue-core-feedback-alert--warning": {
    interaction: null,
    exempt: {
      interactions:
        "An Alert is a notice with no control of its own: nothing to focus or press; axe scans it",
    },
  },
  "vue-core-feedback-alert--info": {
    interaction: null,
    exempt: {
      interactions:
        "An Alert is a notice with no control of its own: nothing to focus or press; axe scans it",
    },
  },
  "vue-core-feedback-alert--without-title": {
    interaction: null,
    exempt: {
      interactions:
        "An Alert is a notice with no control of its own: nothing to focus or press; axe scans it",
    },
  },
  "vue-core-feedback-alert--liveness-and-title": {
    interaction: null,
    exempt: {
      interactions:
        "An Alert is a notice with no control of its own: nothing to focus or press; axe scans it",
    },
  },
  "vue-core-feedback-notice--collapsed": {
    interaction: "notice-disclosure",
  },
  "vue-core-feedback-notice--expanded": {
    interaction: "notice-disclosure",
  },
  "vue-core-feedback-notice--single-line": {
    interaction: null,
    exempt: {
      interactions:
        "A notice with no detail offers no disclosure and holds no control: nothing to focus or press; axe scans it",
    },
  },
  "vue-core-feedback-notice--success": {
    interaction: null,
    exempt: {
      interactions:
        "A notice with no detail offers no disclosure and holds no control: nothing to focus or press; axe scans it",
    },
  },
  "vue-core-feedback-notice--success-progress-and-done": {
    interaction: "button",
  },
  "vue-core-feedback-notice--emergency": {
    interaction: "button",
  },
  "vue-core-feedback-notice--search-with-ai": {
    interaction: "button",
  },
  "vue-core-feedback-notice--dismissible": {
    interaction: "notice-dismiss",
  },
  "vue-core-inputs-counter--default": {
    interaction: null,
    exempt: {
      interactions:
        "Counter is a count, not a control: nothing to focus or press, so there is no interaction; axe scans it",
    },
  },
  "vue-core-inputs-counter--brand": {
    interaction: null,
    exempt: {
      interactions:
        "Counter is a count, not a control: nothing to focus or press, so there is no interaction; axe scans it",
    },
  },
  "vue-core-inputs-counter--small": {
    interaction: null,
    exempt: {
      interactions:
        "Counter is a count, not a control: nothing to focus or press, so there is no interaction; axe scans it",
    },
  },
  "vue-core-inputs-counter--destructive": {
    interaction: null,
    exempt: {
      interactions:
        "Counter is a count, not a control: nothing to focus or press, so there is no interaction; axe scans it",
    },
  },
  "vue-core-inputs-counter--emotions": {
    interaction: null,
    exempt: {
      interactions:
        "Counter is a count, not a control: nothing to focus or press, so there is no interaction; axe scans it",
    },
  },
  "vue-core-actions-iconbutton--variants": { interaction: "buttons-in-order" },
  "vue-core-actions-iconbutton--sizes": { interaction: "buttons-in-order" },
  "vue-core-actions-iconbutton--counter": { interaction: "buttons-in-order" },
  "vue-core-actions-iconbutton--default": { interaction: "button" },
  "vue-core-actions-iconbutton--loading": { interaction: "loading-marks" },
  "vue-core-inputs-checkbox--default": { interaction: "checkbox" },
  "vue-core-inputs-checkbox--checked": { interaction: "checkbox-held" },
  "vue-core-inputs-checkbox--disabled": { interaction: "checkbox-disabled" },
  "vue-core-inputs-checkbox--error": { interaction: "checkbox" },
  "vue-core-inputs-checkbox--with-description": { interaction: "checkbox" },
  "vue-core-inputs-rating--default": { interaction: "rating-held" },
  "vue-core-inputs-rating--thumbs": { interaction: "rating-thumbs" },
  "vue-core-inputs-rating--small-thumbs": {
    interaction: "rating-thumbs-up-first",
  },
  "vue-core-inputs-rating--small": { interaction: "rating-held" },
  "vue-core-inputs-rating--read-only": {
    interaction: null,
    exempt: {
      interactions:
        "a read-only Rating is one image, not a control (React's Rating): nothing to focus or press, so there is no interaction; axe scans it",
    },
  },
  "vue-core-inputs-rating--read-only-halves": {
    interaction: null,
    exempt: {
      interactions:
        "a read-only Rating is one image, not a control (React's Rating): nothing to focus or press, so there is no interaction; axe scans it",
    },
  },
  "vue-core-inputs-fieldwrapper--default": { interaction: "controls-in-order" },
  "vue-core-inputs-fieldwrapper--validation-states": {
    interaction: "controls-in-order",
  },
  "vue-core-inputs-input--default": { interaction: "controls-in-order" },
  "vue-core-inputs-input--with-helper-text": {
    interaction: "controls-in-order",
  },
  "vue-core-inputs-input--with-error": { interaction: "controls-in-order" },
  "vue-core-inputs-input--validation-states": {
    interaction: "controls-in-order",
  },
  "vue-core-inputs-input--actions": { interaction: "field-actions" },
  "vue-core-inputs-input--edit-action": { interaction: "field-actions" },
  "vue-core-inputs-input--mixed-value": { interaction: "mixed-field" },
  "vue-core-inputs-textarea--default": { interaction: "controls-in-order" },
  "vue-core-inputs-textarea--with-error": { interaction: "controls-in-order" },
  "vue-core-inputs-textarea--character-count": {
    interaction: "controls-in-order",
  },
  "vue-core-inputs-passwordinput--default": {
    interaction: "controls-in-order",
  },
  "vue-core-inputs-passwordinput--visible": {
    interaction: "controls-in-order",
  },
  "vue-core-inputs-passwordinput--error": { interaction: "controls-in-order" },
  "vue-core-inputs-passwordinput--without-toggle": {
    interaction: "controls-in-order",
  },
  "vue-core-inputs-passwordinput--right-to-left": {
    interaction: "controls-in-order",
  },
  "vue-core-inputs-numberinput--read-only": {
    interaction: "controls-in-order",
  },
  "vue-core-inputs-numberinput--default": { interaction: "number-input" },
  "vue-core-inputs-numberinput--with-helper-text": {
    interaction: "controls-in-order",
  },
  "vue-core-inputs-numberinput--validation-states": {
    interaction: "controls-in-order",
  },
  "vue-core-inputs-numberinput--without-steppers": {
    interaction: "controls-in-order",
  },
  "vue-core-inputs-numberinput--with-unit": { interaction: "number-input" },
  "vue-core-inputs-numberinput--with-unit-right-to-left": {
    interaction: "controls-in-order",
  },
  "vue-core-inputs-numberinput--right-to-left": { interaction: "number-input" },
  "vue-core-inputs-numberinput--mixed-value": { interaction: "mixed-field" },
  "vue-core-inputs-otpinput--default": { interaction: "controls-in-order" },
  "vue-core-inputs-otpinput--with-error": { interaction: "controls-in-order" },
  "vue-core-inputs-otpinput--with-default-value": {
    interaction: "controls-in-order",
  },
  "vue-core-inputs-otpinput--validation-states": {
    interaction: "controls-in-order",
  },
  "vue-core-inputs-switch--default": { interaction: "switch" },
  "vue-core-inputs-switch--checked": { interaction: "switch" },
  "vue-core-inputs-switch--disabled": { interaction: "switch-disabled" },
  "vue-core-inputs-switch--error": { interaction: "switch" },
  "vue-core-inputs-switch--with-description": { interaction: "switch" },
  "vue-core-inputs-switch--state-label": { interaction: "switch" },
  "vue-core-inputs-radiogroup--default": { interaction: "radio-choice" },
  "vue-core-inputs-radiogroup--disabled": { interaction: "radio-disabled" },
  "vue-core-inputs-radiogroup--error": { interaction: "radio-choice" },
  "vue-core-inputs-radiogroup--with-description": {
    interaction: "radio-choice",
  },
  "vue-core-inputs-radiogroup--cards": { interaction: "radio-choice" },
  "vue-core-inputs-radiogroup--tiles": { interaction: "radio-choice" },
  "vue-core-inputs-segmentedcontrol--default": { interaction: "segmented" },
  "vue-core-inputs-segmentedcontrol--full-width": { interaction: "segmented" },
  "vue-core-inputs-segmentedcontrol--error": {
    interaction: "segmented-held",
  },
  "vue-core-inputs-segmentedcontrol--disabled": {
    interaction: "segmented-disabled",
  },
  "vue-core-inputs-slider--default": { interaction: "slider" },
  "vue-core-inputs-slider--range": { interaction: "slider" },
  "vue-core-inputs-slider--error": { interaction: "slider" },
  "vue-core-inputs-slider--with-readout": { interaction: "slider" },
  "vue-core-inputs-listbox--grouped-and-ungrouped": { interaction: "listbox" },
  "vue-core-inputs-listbox--single": { interaction: "listbox" },
  "vue-core-inputs-listbox--multiple": { interaction: "listbox" },
  "vue-core-inputs-listbox--grouped": { interaction: "listbox" },
  "vue-core-inputs-listbox--long-names": { interaction: "option-names" },
  "vue-core-inputs-select--default": { interaction: "select" },
  "vue-core-inputs-select--with-scroll": { interaction: "select" },
  "vue-core-inputs-select--disabled": { interaction: "select-disabled" },
  "vue-core-inputs-select--with-error": { interaction: "select" },
  "vue-core-inputs-select--option-counts": { interaction: "select" },
  "vue-core-inputs-select--option-counts-open": { interaction: "select-open" },
  "vue-core-inputs-select--mixed-value": { interaction: "select-mixed" },
  "vue-core-inputs-combobox--default": { interaction: "combobox" },
  "vue-core-inputs-combobox--with-validation": { interaction: "combobox" },
  "vue-core-inputs-combobox--grouped": { interaction: "combobox" },
  "vue-core-inputs-combobox--mixed-value": { interaction: "combobox-mixed" },
  "vue-core-data-display-chip--default": { interaction: "chip-toggles" },
  "vue-core-data-display-chip--concentric-ends": {
    interaction: "concentric-ends",
  },
  "vue-core-data-display-chip--sizes": {
    interaction: null,
    exempt: {
      interactions:
        "Plain chips show a size or a variant: nothing to focus or press, so there is no interaction; axe scans them",
    },
  },
  "vue-core-data-display-chip--variants": {
    interaction: null,
    exempt: {
      interactions:
        "Plain chips show a size or a variant: nothing to focus or press, so there is no interaction; axe scans them",
    },
  },
  "vue-core-data-display-chip--one-choice": { interaction: "radio-choice" },
  "vue-core-inputs-multiselect--default": { interaction: "multiselect" },
  "vue-core-inputs-multiselect--with-selected-values": {
    interaction: "multiselect",
  },
  "vue-core-inputs-multiselect--grouped": { interaction: "multiselect" },
  "vue-core-inputs-treeselect--default": { interaction: "tree-select" },
  "vue-core-inputs-treeselect--with-value": { interaction: "tree-select" },
  "vue-core-inputs-treeselect--long-path": { interaction: "tree-select" },
  "vue-core-inputs-treeselect--open": { interaction: "tree-select" },
  "vue-core-inputs-treeselect--leaves-only": { interaction: "tree-select" },
  "vue-core-inputs-treeselect--states": { interaction: "tree-select" },
  "vue-core-inputs-treeselect--right-to-left": { interaction: "tree-select" },
  "vue-core-inputs-chipinput--default": { interaction: "chip-input" },
  "vue-core-overlays-dialog--default": { interaction: "dialog" },
  "vue-core-overlays-dialog--without-close": {
    interaction: "dialog-without-close",
  },
  "vue-core-overlays-dialog--warning": { interaction: "dialog-warning" },
  "vue-core-overlays-dialog--statuses": { interaction: "dialog-statuses" },
  "vue-core-overlays-drawer--default": { interaction: "drawer" },
  "vue-core-overlays-drawer--inline": { interaction: "drawer-inline" },
  "vue-core-overlays-bottomsheet--default": { interaction: "bottom-sheet" },
  "vue-core-overlays-popover--default": { interaction: "popover" },
  "vue-core-overlays-popover--anchored-to-a-control": {
    interaction: "popover-anchored",
  },
  "vue-core-overlays-popover--anchored-to-a-rect": {
    interaction: "popover-rect",
  },
  "vue-core-overlays-tooltip--default": { interaction: "tooltip" },
  "vue-core-overlays-layering--select-in-dialog": {
    interaction: "layers-select",
  },
  "vue-core-overlays-layering--combobox-in-dialog": {
    interaction: "layers-combobox",
  },
  "vue-core-overlays-layering--tooltip-in-dialog": {
    interaction: "layers-tooltip",
  },
  "vue-core-overlays-layering--select-in-drawer": {
    interaction: "layers-select",
  },
  "vue-core-overlays-layering--combobox-in-drawer": {
    interaction: "layers-combobox",
  },
  "vue-core-overlays-layering--select-in-bottom-sheet": {
    interaction: "layers-select",
  },
  "vue-core-overlays-layering--select-in-popover": {
    interaction: "layers-select",
  },
  "vue-core-overlays-layering--combobox-in-popover": {
    interaction: "layers-combobox",
  },
  "vue-core-layout-menu--default": { interaction: "menu" },
  "vue-core-layout-menu--external-item": { interaction: "menu" },
  "vue-core-layout-menu--external-item-open": { interaction: "menu-open" },
  "vue-core-layout-contextmenu--default": { interaction: "context-menu" },
  "vue-core-layout-contextmenu--open": { interaction: "context-menu-open" },
  "vue-core-layout-contextmenu--with-header": {
    interaction: "context-menu-header",
  },
  "vue-core-actions-splitbutton--default": { interaction: "split-button" },
  "vue-core-actions-splitbutton--variants": { interaction: "split-button" },
  "vue-core-inputs-search--default": { interaction: "search-typing" },
  "vue-core-inputs-search--clearable": { interaction: "search-clear" },
  "vue-core-feedback-backdrop--default": {
    interaction: null,
    exempt: {
      interactions:
        "A scrim over words with nothing to focus or press under it, as React's story: no interaction; axe scans it",
    },
  },
  "vue-core-feedback-backdrop--target": { interaction: "backdrop-target" },
  "vue-core-feedback-backdrop--target-list": {
    interaction: "backdrop-target",
  },
  "vue-core-feedback-backdrop--moving-target": {
    interaction: "backdrop-target",
  },
  "vue-core-overlays-tourstep--default": { interaction: "tour-step" },
  "vue-core-overlays-tourstep--welcome": { interaction: "tour-step" },
  "vue-core-overlays-tourstep--step": { interaction: "tour-step" },
  "vue-core-overlays-tourstep--do-step": { interaction: "tour-step" },
  "vue-core-overlays-tourstep--last-step": { interaction: "tour-step" },
  "vue-core-overlays-tourstep--warning": { interaction: "tour-step" },
  "vue-core-overlays-tourstep--no-target": { interaction: "tour-step" },
  "vue-core-overlays-tourstep--ending": { interaction: "tour-step" },
  "vue-core-overlays-tourstep--with-content": { interaction: "tour-step" },
  "vue-core-overlays-tourstep--coachmark": { interaction: "tour-step" },
  "vue-core-overlays-tourstep--right-to-left": { interaction: "tour-step" },
  "vue-core-overlays-hotspot--default": { interaction: "hotspot" },
  "vue-core-overlays-hotspot--in-a-tour": { interaction: "tour-step" },
  "vue-core-overlays-hotspot--right-to-left": { interaction: "hotspot" },
  "vue-core-overlays-inactivityprompt--default": {
    interaction: "inactivity-prompt",
  },
  "vue-core-overlays-inactivityprompt--on-a-route": {
    interaction: "inactivity-prompt-on-a-route",
  },
  "vue-core-inputs-onscreenkeyboard--default": {
    interaction: "on-screen-keyboard",
  },
  "vue-core-inputs-onscreenkeyboard--one-alphabet": {
    interaction: "on-screen-keyboard",
  },
  "vue-core-inputs-onscreenkeyboard--right-to-left": {
    interaction: "on-screen-keyboard",
  },
  "vue-core-feedback-toast--default": { interaction: "toast" },
  "vue-core-feedback-toast--open": { interaction: "toast" },
  "vue-core-feedback-toast--close-always-visible": { interaction: "toast" },
  "vue-core-feedback-toast--from-a-call": { interaction: "toast" },
  "vue-core-feedback-toast--tones": { interaction: "toast" },
  "vue-core-actions-togglebutton--in-tooltip": { interaction: "toggle-button" },
  "vue-core-actions-togglebutton--default": { interaction: "toggle-button" },
  "vue-core-actions-togglebutton--on": { interaction: "toggle-button" },
  "vue-core-layout-scrollarea--horizontal-quick-access": {
    interaction: "scroll-area",
  },
  "vue-core-layout-scrollarea--vertical-content": {
    interaction: "scroll-area",
  },
  "vue-core-layout-navigationitem--side": { interaction: "navigation-items" },
  "vue-core-layout-navigationitem--top": { interaction: "navigation-items" },
  "vue-core-layout-navigationitem--rail": { interaction: "navigation-items" },
  "vue-core-layout-navigationitem--rail-right-to-left": {
    interaction: "navigation-items",
  },
  "vue-core-layout-navigationitem--dashboard-rail": {
    interaction: "navigation-items",
  },
  "vue-core-layout-navigationitem--rail-badges": {
    interaction: "navigation-items",
  },
  "vue-core-layout-sidebar--default": { interaction: "navigation-items" },
  "vue-core-layout-sidebar--rail": { interaction: "navigation-items" },
  "vue-core-layout-sidebar--flush": { interaction: "navigation-items" },
  "vue-core-layout-navbar--default": { interaction: "navigation-items" },
  "vue-core-layout-navbar--contextual": { interaction: "navigation-items" },
  "vue-core-layout-navbar--narrow-container": {
    interaction: "navigation-items",
  },
  "vue-core-layout-navbar--navigation-align": {
    interaction: "navigation-items",
  },
  "vue-core-layout-navbar--logo-inset": { interaction: "navigation-items" },
  "vue-core-layout-bottomnavigation--default": {
    interaction: "navigation-items",
  },
  "vue-core-data-display-accordion--default": { interaction: "accordion" },
  "vue-core-data-display-accordion--boxed": {
    interaction: "accordion-boxed",
  },
  "vue-core-data-display-accordion--boxed-loading": {
    interaction: "accordion",
  },
  "vue-core-data-display-accordion--boxed-states": {
    interaction: "accordion",
  },
  "vue-core-layout-tabs--default": { interaction: "tabs" },
  "vue-core-layout-tabs--icon-over-label": { interaction: "tabs" },
  "vue-core-layout-tabs--icon-over-label-right-to-left": {
    interaction: "tabs",
  },
  "vue-core-layout-tabs--many-tabs-narrow": { interaction: "tabs-scroll" },
  "vue-core-layout-tabs--many-tabs-narrow-right-to-left": {
    interaction: "tabs-scroll",
  },
  "vue-core-layout-stepper--default": {
    interaction: null,
    exempt: {
      interactions:
        "Stepper is a status: the steps drawn, the current one marked, nothing a visitor can focus or press; axe scans it",
    },
  },
  "vue-core-layout-stepper--interactive": {
    interaction: "stepper-buttons",
  },
  "vue-core-layout-stepper--dots": {
    interaction: null,
    exempt: {
      // Choosing a step is GAP-173 (#427), not on main; it gets an
      // interaction when it lands.
      interactions:
        "Stepper's dots take no input: a list with the current step marked, nothing to focus or press; axe scans it",
    },
  },
  "vue-core-layout-stepper--dots-interactive": {
    interaction: "stepper-buttons",
  },
  "vue-core-layout-pagination--default": {
    interaction: "controls-in-order",
  },
  "vue-core-data-display-actioncard--default": {
    interaction: null,
    exempt: {
      interactions:
        "ActionCard holds content and takes no input of its own: nothing to focus or press, so there is no interaction; axe scans it",
    },
  },
  "vue-core-feedback-usermessage--default": {
    interaction: null,
    exempt: {
      interactions:
        "UserMessage, a visitor's turn, holds content and takes no input of its own: nothing to focus or press, so there is no interaction; axe scans it",
    },
  },
  "vue-core-actions-floatingactionbutton--default": { interaction: "button" },
  "vue-core-actions-floatingactionbutton--loading": {
    interaction: "loading-marks",
  },
  "vue-core-feedback-feedbackcard--default": {
    interaction: "feedback-card",
  },
  "vue-core-feedback-feedbackcard--submitting": {
    interaction: "feedback-card",
  },
  "vue-core-feedback-feedbackcard--thumbs-with-a-counted-comment": {
    interaction: "feedback-card",
  },
  "vue-core-data-display-settingsrow--default": { interaction: "settings-row" },
  "vue-core-data-display-settingsrow--sdk-configuration": {
    interaction: "settings-row",
  },
  "vue-core-data-display-settingsrow--compact": { interaction: "settings-row" },
  "vue-core-inputs-fileupload--default": { interaction: "file-upload" },
  "vue-core-inputs-fileupload--multiple": { interaction: "file-upload" },
  "vue-core-inputs-fileupload--held-files": { interaction: "file-upload" },
  "vue-core-inputs-fileupload--error": { interaction: "file-upload" },
  "vue-core-inputs-fileupload--image-preview": { interaction: "file-upload" },
  "vue-core-inputs-fileupload--image-preview-empty": {
    interaction: "file-upload",
  },
  "vue-core-data-display-table--default": { interaction: "table-scroller" },
  "vue-core-data-display-table--framed": { interaction: "table-scroller" },
  "vue-core-data-display-table--selectable": { interaction: "table-selection" },
  "vue-core-data-display-table--compact": { interaction: "table-selection" },
  "vue-core-data-display-table--sortable-numeric": {
    interaction: "table-sort",
  },
  "vue-core-data-display-tree--default": { interaction: "tree" },
  "vue-core-data-display-tree--with-row-actions": { interaction: "tree" },
  "vue-core-data-display-tree--actions-always": { interaction: "tree" },
  "vue-core-data-display-tree--composed": {
    interaction: null,
    exempt: {
      interactions:
        "a tree composed from rows has no keyboard of its own, as React's (Tree.tsx: Tree moves focus only through data), and no control in it: it takes no input",
    },
  },
  "vue-core-data-display-tree--row-primitive": {
    interaction: "buttons-in-order",
  },
  "vue-core-data-display-tree--divided": { interaction: "tree" },
  "vue-core-data-display-tree--band-rows": { interaction: "tree" },
  "vue-core-data-display-tree--sections-and-ranges": {
    interaction: "tree-multiple",
  },
  "vue-core-data-display-tree--meta-below": { interaction: "tree" },
  "vue-core-data-display-tree--virtualized": { interaction: "tree-virtual" },
  "vue-core-data-display-tree--virtualized-in-panel": {
    interaction: "tree-virtual",
  },
  "vue-core-data-display-tree--checkable": { interaction: "tree-checkable" },
  "vue-core-data-display-tree--check-disabled": {
    interaction: "tree-check-disabled",
  },
  "vue-core-inputs-calendar--default": { interaction: "calendar" },
  "vue-core-inputs-calendar--range": { interaction: "calendar-range" },
  "vue-core-inputs-calendar--two-months": { interaction: "calendar-range" },
  "vue-core-inputs-calendar--bounds": { interaction: "calendar" },
  "vue-core-inputs-calendar--unavailable": { interaction: "calendar" },
  "vue-core-inputs-calendar--right-to-left": { interaction: "calendar-range" },
  "vue-core-inputs-calendar--locale": { interaction: "calendar" },
  "vue-core-inputs-datepicker--default": { interaction: "date-picker" },
  "vue-core-inputs-datepicker--open": { interaction: "date-picker-open" },
  "vue-core-inputs-datepicker--date-range": {
    interaction: "date-range-picker",
  },
  "vue-core-inputs-datepicker--validation-states": {
    interaction: "date-picker",
  },
  "vue-core-inputs-daterangepicker--default": {
    interaction: "date-range-picker",
  },
  "vue-core-inputs-daterangepicker--open": {
    interaction: "date-range-picker-open",
  },
  "vue-core-inputs-daterangepicker--one-month": {
    interaction: "date-range-picker-open",
  },
  "vue-core-inputs-daterangepicker--one-label": {
    interaction: "date-range-picker",
  },
  "vue-core-inputs-daterangepicker--responsive-stack": {
    interaction: "date-range-picker",
  },
  "vue-core-inputs-daterangepicker--validation-states": {
    interaction: "date-range-picker",
  },
  "vue-core-inputs-timepicker--default": { interaction: "time-picker" },
  "vue-core-inputs-timepicker--open": { interaction: "time-picker-open" },
  "vue-core-inputs-timepicker--error": { interaction: "time-picker" },
  "vue-core-layout-dynamicisland--compact": {
    interaction: "dynamic-island-motion",
  },
  "vue-core-layout-dynamicisland--expanded": {
    interaction: "dynamic-island-motion",
  },
  "vue-core-layout-dynamicisland--minimal": {
    interaction: "dynamic-island-motion",
  },
  "vue-core-layout-dynamicisland--expanded-regions": {
    interaction: "dynamic-island-motion",
  },
  "vue-core-layout-dynamicisland--minimal-oval": {
    interaction: "dynamic-island-motion",
  },
  "vue-sdk-map-controls-mapview--default": {
    interaction: null,
    exempt: {
      interactions:
        "MapView is a named region with no input of its own, and the story's pins are given no onClick or onOpen, so each is an image a press passes through to the map (LocationPin's stories press the pins)",
    },
  },
  "vue-sdk-map-controls-locationpin--default": { interaction: "location-pin" },
  "vue-sdk-map-controls-locationpin--place": { interaction: "location-pin" },
  "vue-sdk-map-controls-locationpin--external-label": {
    interaction: "location-pin",
  },
  "vue-sdk-map-controls-locationpin--results": { interaction: "location-pin" },
  "vue-sdk-map-controls-locationpin--selected": { interaction: "location-pin" },
  "vue-sdk-map-controls-locationpin--featured": { interaction: "location-pin" },
  "vue-sdk-map-controls-locationpin--status": { interaction: "location-pin" },
  "vue-sdk-map-controls-locationpin--status-selected": {
    interaction: "location-pin",
  },
  "vue-sdk-map-controls-locationpin--route": { interaction: "location-pin" },
  "vue-sdk-map-controls-locationpin--moved": { interaction: "location-pin" },
  "vue-sdk-map-controls-locationpin--on-a-map": { interaction: "location-pin" },
  "vue-sdk-map-controls-locationpin--right-to-left": {
    interaction: "location-pin",
  },
  "vue-sdk-map-controls-userlocationmarker--default": { interaction: "button" },
  "vue-sdk-map-controls-userlocationmarker--static-no-heading": {
    interaction: null,
    exempt: {
      interactions:
        "the marker is an image and takes no input; the story draws nothing else",
    },
  },
  "vue-sdk-navigation-navigationannouncer--default": {
    interaction: null,
    exempt: {
      interactions:
        "NavigationAnnouncer is a live region with no control: what it says, and when, is held in navigation-announcer.parity.spec.ts (mounted, message by message), and axe scans the region here",
    },
  },
  "vue-sdk-map-controls-mapattribution--default": {
    interaction: "map-attribution",
  },
  "vue-sdk-map-controls-mapattribution--surface": {
    interaction: "map-attribution",
  },
  "vue-sdk-map-controls-mapattribution--over-map": {
    interaction: "map-attribution",
  },
  "vue-sdk-map-controls-mapattribution--narrow": {
    interaction: "map-attribution",
  },
  "vue-sdk-map-controls-mapattribution--long-credit": {
    interaction: "map-attribution",
  },
  "vue-sdk-map-controls-mapattribution--right-to-left": {
    interaction: "map-attribution",
  },
  "vue-sdk-map-controls-mapattribution--branded": {
    interaction: "map-attribution",
  },
  "vue-sdk-map-controls-mapattribution--white-label": {
    interaction: "map-attribution",
  },
  "vue-sdk-map-controls-mapattribution--credits-off": {
    interaction: null,
    exempt: {
      interactions:
        "CreditsOff draws the Pointr logo alone, as a phone does by default (decision 246): no credit line and no link, so no control; what it draws is held in map-attribution.parity.spec.ts and its stories' parity",
    },
  },
  "vue-core-inputs-colorpicker--default": { interaction: "color-picker" },
  "vue-core-inputs-colorpicker--compact": { interaction: "color-picker" },
  "vue-core-inputs-colorpicker--open": { interaction: "color-picker" },
  "vue-core-inputs-colorpicker--narrow-open": { interaction: "color-picker" },
  "vue-core-inputs-colorpicker--error": { interaction: "color-picker" },
  "vue-core-inputs-imagecropper--crop-result": { interaction: "image-cropper" },
  "vue-core-inputs-imagecropper--in-a-dialog": {
    interaction: "image-cropper-dialog",
  },
  "vue-core-inputs-imagecropper--default": { interaction: "image-cropper" },
  "vue-core-inputs-imagecropper--landscape": { interaction: "image-cropper" },
  "vue-core-inputs-imagecropper--without-zoom-controls": {
    interaction: "image-cropper",
  },
  "vue-core-inputs-imagecropper--disabled": { interaction: "image-cropper" },
  "vue-sdk-search-and-browse-poiresultcard--summary-languages": {
    interaction: "poi-result-cards",
  },
  "vue-sdk-search-and-browse-poiresultcard--tabs": {
    interaction: "poi-result-cards",
  },
  "vue-sdk-search-and-browse-poiresultcard--tabs-in-the-dark": {
    interaction: "poi-result-cards",
    exempt: {
      themes:
        "The story's own KozmosThemeProvider, at the dark theme, is the demo: its tabs are drawn dark whatever the toolbar's theme, as React's TabsInTheDark draws them; Tabs and TabsRightToLeft draw the same tabs in the toolbar's theme and density, and this suite holds them there",
    },
  },
  "vue-sdk-search-and-browse-poiresultcard--tabs-right-to-left": {
    interaction: "poi-result-cards",
  },
  "vue-sdk-search-and-browse-poiresultcard--travel-time-bands": {
    interaction: "poi-result-cards",
  },
  "vue-sdk-search-and-browse-poiresultcard--live-status-in-a-glass-panel": {
    interaction: "poi-result-cards",
  },
  "vue-sdk-search-and-browse-poiresultcard--live-status-right-to-left": {
    interaction: "poi-result-cards",
  },
  "vue-sdk-search-and-browse-poiresultcard--default": {
    interaction: "poi-result-cards",
  },
  "vue-sdk-search-and-browse-poiresultcard--sdk-numbered-featured": {
    interaction: "poi-result-cards",
  },
  "vue-sdk-search-and-browse-poiresultcard--sdk-alternative": {
    interaction: "poi-result-cards",
  },
  "vue-sdk-search-and-browse-poiresultcard--logo-and-number": {
    interaction: "poi-result-cards",
  },
  "vue-sdk-search-and-browse-poiresultcard--legacy-migration": {
    interaction: "poi-result-cards",
  },
  "vue-sdk-search-and-browse-poiresultcard--staff-language-not-listed": {
    interaction: "poi-result-cards",
  },
  "vue-sdk-search-and-browse-poiresultcard--featured-selected": {
    interaction: "poi-result-cards",
  },
  "vue-sdk-search-and-browse-poiresultcard--selected-with-actions": {
    interaction: "poi-result-cards",
  },
  "vue-sdk-search-and-browse-poiresultcard--long-action-labels": {
    interaction: "poi-result-cards",
  },
  "vue-sdk-search-and-browse-poiresultcard--host-actions": {
    interaction: "poi-result-cards",
  },
  "vue-sdk-search-and-browse-poiresultcard--alternative-badge": {
    interaction: "poi-result-cards",
  },
  "vue-sdk-search-and-browse-poiresultcard--live-status-available": {
    interaction: "poi-result-cards",
  },
  "vue-sdk-search-and-browse-poiresultcard--live-status-busy": {
    interaction: "poi-result-cards",
  },
  "vue-sdk-search-and-browse-poiresultcard--live-status-unknown": {
    interaction: "poi-result-cards",
  },
  "vue-sdk-search-and-browse-poiresultcard--live-status-stale": {
    interaction: "poi-result-cards",
  },
  "vue-sdk-search-and-browse-poiresultcard--live-status-with-opening-hours": {
    interaction: "poi-result-cards",
  },
  "vue-sdk-search-and-browse-poiresultgroup--numbered-mixed-states": {
    interaction: "poi-result-group",
  },
  "vue-sdk-search-and-browse-poiresultgroup--collapsed": {
    interaction: "poi-result-group",
  },
  "vue-sdk-search-and-browse-poiresultgroup--expanded": {
    interaction: "poi-result-group",
  },
  "vue-sdk-search-and-browse-poiresultgroup--single-branch": {
    interaction: "poi-result-cards",
  },
  "vue-sdk-search-and-browse-poiresultlist--empty": {
    interaction: null,
    exempt: {
      interactions:
        "the list's empty state is words and no control: nothing to focus or press; axe scans it",
    },
  },
  "vue-sdk-search-and-browse-poiresultlist--quick-access-numbered-right-to-left":
    { interaction: "poi-result-cards" },
  "vue-sdk-search-and-browse-poiresultlist--selection-comes-into-view": {
    interaction: "poi-result-list-reveal",
  },
  "vue-sdk-search-and-browse-poiresultlist--long-groups": {
    interaction: "poi-result-group-open",
  },
  "vue-sdk-search-and-browse-poiresultlist--long-groups-open": {
    interaction: "poi-result-group-open",
  },
  "vue-sdk-search-and-browse-poiresultlist--default": {
    interaction: "poi-result-cards",
  },
  "vue-sdk-search-and-browse-poiresultlist--quick-access-numbered": {
    interaction: "poi-result-cards",
  },
  "vue-sdk-search-and-browse-searchmatchlist--default": {
    interaction: "search-match-list",
  },
  "vue-sdk-search-and-browse-searchmatchlist--side-by-side": {
    interaction: "search-match-list",
  },
  "vue-sdk-search-and-browse-searchmatchlist--nothing-found": {
    interaction: null,
    exempt: {
      interactions:
        "nothing found is words and no control: nothing to focus or press; axe scans it",
    },
  },
  "vue-sdk-search-and-browse-searchmatchlist--unavailable": {
    interaction: "search-match-list",
  },
  "vue-sdk-search-and-browse-searchmatchlist--right-to-left": {
    interaction: "search-match-list",
  },
  "vue-sdk-search-and-browse-searchmatchlist--with-the-keyboard": {
    interaction: "search-match-list-and-keyboard",
  },
  "vue-sdk-place-details-poimediagallery--default": {
    interaction: "poi-media-gallery",
  },
  "vue-sdk-search-and-browse-poicard--inside-map-overlay": {
    interaction: "buttons-in-scrolling-overlay",
  },
  "vue-sdk-search-and-browse-poicard--default": {
    interaction: "buttons-in-order",
  },
  "vue-sdk-search-and-browse-poicard--with-hero-image": {
    interaction: "buttons-in-order",
  },
  "vue-sdk-map-controls-mapheaderscrim--default": {
    interaction: "map-header-scrim",
  },
  "vue-sdk-map-controls-mapheaderscrim--in-the-map-shell": {
    interaction: "map-header-scrim",
  },
  "vue-sdk-map-controls-mapheaderscrim--reduced-transparency": {
    interaction: "map-header-scrim",
  },
  "vue-sdk-map-controls-mapoverlay--default": {
    interaction: null,
    exempt: {
      interactions:
        "MapOverlay takes no input, and the card it holds is given no click and no actions, so nothing in the story takes a press (map-overlay.parity.spec.ts draws it, and its stack's scrolling)",
    },
  },
  "vue-sdk-map-controls-mapoverlay--bottom-center": {
    interaction: null,
    exempt: {
      interactions:
        "MapOverlay takes no input, and the card it holds is given no click and no actions, so nothing in the story takes a press (map-overlay.parity.spec.ts draws it, and its stack's scrolling)",
    },
  },
  "vue-sdk-map-controls-mapoverlay--map-controls": {
    interaction: "buttons-in-order",
  },
  "vue-sdk-map-controls-mapstatuspill--calculating-precise-position": {
    interaction: null,
    exempt: {
      interactions:
        "MapStatusPill is a live region with no control: what it says, how loudly and its mark are held in map-status-pill.parity.spec.ts, and axe scans the region here",
    },
  },
  "vue-sdk-map-controls-mapstatuspill--failed-to-calculate-precise-position": {
    interaction: null,
    exempt: {
      interactions:
        "MapStatusPill is a live region with no control: what it says, how loudly and its mark are held in map-status-pill.parity.spec.ts, and axe scans the region here",
    },
  },
  "vue-sdk-map-controls-mapstatuspill--established": {
    interaction: null,
    exempt: {
      interactions:
        "MapStatusPill is a live region with no control: what it says, how loudly and its mark are held in map-status-pill.parity.spec.ts, and axe scans the region here",
    },
  },
  "vue-sdk-map-controls-mapstatuspill--updating-route": {
    interaction: null,
    exempt: {
      interactions:
        "MapStatusPill is a live region with no control: what it says, how loudly and its mark are held in map-status-pill.parity.spec.ts, and axe scans the region here",
    },
  },
  "vue-sdk-map-controls-mapstatuspill--wayfinding-unavailable": {
    interaction: null,
    exempt: {
      interactions:
        "MapStatusPill is a live region with no control: what it says, how loudly and its mark are held in map-status-pill.parity.spec.ts, and axe scans the region here",
    },
  },
  "vue-sdk-map-controls-mapstatuspill--preparing-content": {
    interaction: null,
    exempt: {
      interactions:
        "MapStatusPill is a live region with no control: what it says, how loudly and its mark are held in map-status-pill.parity.spec.ts, and axe scans the region here",
    },
  },
  "vue-sdk-map-controls-mapstatuspill--updating-content": {
    interaction: null,
    exempt: {
      interactions:
        "MapStatusPill is a live region with no control: what it says, how loudly and its mark are held in map-status-pill.parity.spec.ts, and axe scans the region here",
    },
  },
  "vue-sdk-map-controls-mapstatuspill--up-to-date": {
    interaction: null,
    exempt: {
      interactions:
        "MapStatusPill is a live region with no control: what it says, how loudly and its mark are held in map-status-pill.parity.spec.ts, and axe scans the region here",
    },
  },
  "vue-sdk-map-controls-mapstatuspill--turn-back": {
    interaction: null,
    exempt: {
      interactions:
        "MapStatusPill is a live region with no control: what it says, how loudly and its mark are held in map-status-pill.parity.spec.ts, and axe scans the region here",
    },
  },
  "vue-sdk-map-controls-mapstatuspill--route-notice": {
    interaction: null,
    exempt: {
      interactions:
        "MapStatusPill is a live region with no control: what it says, how loudly and its mark are held in map-status-pill.parity.spec.ts, and axe scans the region here",
    },
  },
  "vue-sdk-map-controls-mapstatuspill--calculating-step-free-route": {
    interaction: null,
    exempt: {
      interactions:
        "MapStatusPill is a live region with no control: what it says, how loudly and its mark are held in map-status-pill.parity.spec.ts, and axe scans the region here",
    },
  },
  "vue-sdk-map-controls-mapstatuspill--longer-words-wrap": {
    interaction: null,
    exempt: {
      interactions:
        "MapStatusPill is a live region with no control: what it says, how loudly and its mark are held in map-status-pill.parity.spec.ts, and axe scans the region here",
    },
  },
  "vue-sdk-map-controls-mapstatuspill--long-notice-is-cut": {
    interaction: null,
    exempt: {
      interactions:
        "MapStatusPill is a live region with no control: what it says, how loudly and its mark are held in map-status-pill.parity.spec.ts, and axe scans the region here",
    },
  },
  "vue-sdk-map-controls-mapstatuspill--right-to-left": {
    interaction: null,
    exempt: {
      interactions:
        "MapStatusPill is a live region with no control: what it says, how loudly and its mark are held in map-status-pill.parity.spec.ts, and axe scans the region here",
    },
  },
  "vue-sdk-map-controls-mapstatuspill--on-the-map": {
    interaction: "buttons-in-order",
  },
  "vue-sdk-map-controls-mapstatuspill--walking-improves-accuracy": {
    interaction: null,
    exempt: {
      interactions:
        "MapStatusPill is a live region with no control: what it says, how loudly and its mark are held in map-status-pill.parity.spec.ts, and axe scans the region here",
    },
  },
  "vue-sdk-map-controls-mapstatuspill--no-bluetooth": {
    interaction: null,
    exempt: {
      interactions:
        "MapStatusPill is a live region with no control: what it says, how loudly and its mark are held in map-status-pill.parity.spec.ts, and axe scans the region here",
    },
  },
  "vue-sdk-map-controls-mapcontrolbutton--reveals-on-change": {
    interaction: "button",
  },
  "vue-sdk-map-controls-mapcontrolbutton--reveals-after-work": {
    interaction: "button",
  },
  "vue-sdk-map-controls-mapcontrolbutton--icon-only": { interaction: "button" },
  "vue-sdk-map-controls-mapcontrolbutton--labelled-state": {
    interaction: "button",
  },
  "vue-sdk-map-controls-mapcontrolbutton--stacked-state": {
    interaction: "button",
  },
  "vue-sdk-map-controls-mapcontrolbutton--state-alone": {
    interaction: "button",
  },
  "vue-sdk-map-controls-mapcontrolbutton--filled-emphasis": {
    interaction: "button",
  },
  "vue-sdk-map-controls-mapcontrolsgroup--default": {
    interaction: "buttons-in-order",
  },
  "vue-sdk-map-controls-mapcontrolsgroup--zoom-only": {
    interaction: "buttons-in-order",
  },
  "vue-sdk-map-controls-mapcontrolsgroup--location-states": {
    interaction: "buttons-in-order",
  },
  "vue-sdk-map-controls-mapcontrolsgroup--sdk-location-control": {
    interaction: "buttons-in-order",
  },
  "vue-sdk-map-controls-mapcontrolsgroup--step-free-during-wayfinding": {
    interaction: "buttons-in-order",
  },
  "vue-sdk-map-controls-floorselector--list-with-result-counts": {
    interaction: "buttons-in-order",
  },
  "vue-sdk-map-controls-floorselector--collapsible-counts-off-by-default": {
    interaction: "popover-open",
  },
  "vue-sdk-map-controls-floorselector--collapsible-open": {
    interaction: "popover-open",
  },
  "vue-sdk-map-controls-floorselector--collapsible-open-right-to-left": {
    interaction: "popover-open",
  },
  "vue-sdk-map-controls-floorselector--vertical-list": {
    interaction: "buttons-in-order",
  },
  "vue-sdk-map-controls-floorselector--horizontal-list": {
    interaction: "buttons-in-order",
  },
  "vue-sdk-map-controls-floorselector--compact-stepper": {
    interaction: "buttons-in-order",
  },
  "vue-sdk-map-controls-floorselector--collapsible": { interaction: "popover" },
  "vue-sdk-map-controls-floorselector--collapsible-top-floor": {
    interaction: "popover",
  },
  "vue-sdk-map-controls-floorselector--collapsible-bottom-floor": {
    interaction: "popover",
  },
  "vue-sdk-map-controls-floorselector--collapsible-single-floor": {
    interaction: "button",
  },
  "vue-sdk-map-controls-floorselector--collapsible-on-your-level": {
    interaction: "popover",
  },
  "vue-sdk-map-controls-floorselector--from-a-building": {
    interaction: "buttons-in-order",
  },
  "vue-sdk-map-controls-languageswitcher--no-languages": {
    interaction: "select-disabled",
  },
  "vue-sdk-map-controls-languageswitcher--default": {
    interaction: "language-switcher",
  },
  "vue-sdk-map-controls-languageswitcher--pending": {
    interaction: "language-switcher-pending",
  },
  "vue-sdk-map-controls-languageswitcher--failed": {
    interaction: "language-switcher",
  },
  "vue-sdk-map-controls-languageswitcher--single-language": {
    interaction: "select-disabled",
  },
  "vue-sdk-map-controls-languageswitcher--right-to-left": {
    interaction: "language-switcher",
  },
  "vue-sdk-search-and-browse-searchbar--default": { interaction: "search-bar" },
  "vue-sdk-search-and-browse-searchbar--disabled-and-read-only": {
    interaction: "search-bar-held",
  },
  "vue-sdk-search-and-browse-searchbar--floating-overlay": {
    interaction: "search-bar",
  },
  "vue-sdk-assistant-aisearchbutton--default": { interaction: "button" },
  "vue-sdk-assistant-aisearchbutton--beside-the-search-field": {
    interaction: "search-row",
  },
  "vue-sdk-assistant-aisearchbutton--on-a-narrow-screen": {
    interaction: "search-row",
  },
  "vue-sdk-search-and-browse-categorytile--default": { interaction: "button" },
  "vue-sdk-search-and-browse-categorytile--selected": { interaction: "button" },
  "vue-sdk-search-and-browse-categorytile--tinted": { interaction: "button" },
  "vue-sdk-search-and-browse-categoryfield--in-the-search-row": {
    interaction: "buttons-in-order",
  },
  "vue-sdk-search-and-browse-categoryfield--default": { interaction: "button" },
  "vue-sdk-search-and-browse-categoryfield--dining": { interaction: "button" },
  "vue-sdk-search-and-browse-categoryfield--bookmarks": {
    interaction: "button",
  },
  "vue-sdk-search-and-browse-browsecategoriespanel--default": {
    interaction: "browse-categories",
  },
  "vue-sdk-search-and-browse-browsecategoriespanel--aviation-quick-access": {
    interaction: "browse-categories",
  },
  "vue-sdk-search-and-browse-browsecategoriespanel--tinted": {
    interaction: "browse-categories",
  },
  "vue-sdk-place-details-savelocationcard--unsaved": { interaction: "button" },
  "vue-sdk-place-details-savelocationcard--saved": {
    interaction: "buttons-in-order",
  },
  "vue-sdk-map-controls-adaptivemapshell--panel-at-start": {
    interaction: "map-shell",
  },
  "vue-sdk-map-controls-adaptivemapshell--panel-at-end": {
    interaction: "map-shell",
  },
  "vue-sdk-map-controls-adaptivemapshell--narrow-host": {
    interaction: "map-shell",
  },
  "vue-sdk-map-controls-adaptivemapshell--landscape-host": {
    interaction: "map-shell",
  },
  "vue-sdk-map-controls-adaptivemapshell--separated-regions": {
    interaction: "map-shell",
  },
  "vue-sdk-map-controls-adaptivemapshell--error": {
    interaction: null,
    exempt: {
      interactions:
        "Error draws the map's alert over a map that did not load, and hides the map's controls with it: nothing takes input; the alert is held in adaptive-map-shell.parity.spec.ts, and axe scans it here",
    },
  },
  "vue-sdk-map-controls-adaptivemapshell--sheet": { interaction: "map-sheet" },
  "vue-sdk-map-controls-adaptivemapshell--sheet-peek-anchor": {
    interaction: "map-sheet-peek",
  },
  "vue-sdk-map-controls-adaptivemapshell--sheet-panel-header": {
    interaction: "map-shell",
  },
  "vue-sdk-map-controls-adaptivemapshell--sheet-with-browse-categories": {
    interaction: "map-shell",
  },
  "vue-sdk-map-controls-adaptivemapshell--glass-sheet-with-browse-categories": {
    interaction: "map-shell",
  },
  "vue-sdk-map-controls-adaptivemapshell--glass-sheet-with-results": {
    interaction: "map-shell",
  },
  "vue-sdk-map-controls-adaptivemapshell--sheet-with-open-group": {
    interaction: "map-sheet-group",
  },
  "vue-sdk-map-controls-adaptivemapshell--registered-bottom-corners": {
    interaction: "map-shell",
  },
  "vue-sdk-map-controls-adaptivemapshell--registered-attribution": {
    interaction: "map-shell",
  },
  "vue-sdk-map-controls-adaptivemapshell--attribution-with-sheet": {
    interaction: "map-shell",
  },
  "vue-sdk-map-controls-adaptivemapshell--attribution-beside-panel": {
    interaction: "map-shell",
  },
  "vue-sdk-map-controls-adaptivemapshell--status-and-top-corners": {
    interaction: "map-shell",
  },
  "vue-sdk-map-controls-adaptivemapshell--route-notice-on-a-phone": {
    interaction: "map-shell",
  },
  "vue-sdk-map-controls-adaptivemapshell--route-notice-too-long": {
    interaction: "map-shell",
  },
  "vue-sdk-map-controls-adaptivemapshell--status-and-top-corners-beside-panel":
    { interaction: "map-shell" },
  "vue-sdk-map-controls-adaptivemapshell--exit-building": {
    interaction: "exit-building",
  },
  "vue-sdk-map-controls-adaptivemapshell--on-a-phone": {
    interaction: "map-shell",
  },
  "vue-sdk-map-controls-adaptivemapshell--on-a-phone-on-its-side": {
    interaction: "map-shell",
  },
  "vue-sdk-map-controls-adaptivemapshell--on-a-small-phone-on-its-side": {
    interaction: "map-shell",
  },
  "vue-sdk-map-controls-adaptivemapshell--on-a-folding-phone-upright": {
    interaction: "map-shell",
  },
  "vue-sdk-map-controls-adaptivemapshell--on-a-tablet-upright": {
    interaction: "map-shell",
  },
  "vue-sdk-map-controls-adaptivemapshell--on-a-tablet-on-its-side": {
    interaction: "map-shell",
  },
  "vue-sdk-map-controls-adaptivemapshell--information-under-exit-building": {
    interaction: "map-shell",
  },
  "vue-sdk-map-controls-adaptivemapshell--information-over-a-tablets-map": {
    interaction: null,
    exempt: {
      interactions:
        "the state information-under-exit-building opens, whose interaction opens and closes it; map-info works what is in it",
    },
  },
  "vue-sdk-map-controls-adaptivemapshell--information-on-a-phone-on-its-side": {
    interaction: null,
    exempt: {
      interactions:
        "the state information-under-exit-building opens, whose interaction opens and closes it; map-info works what is in it",
    },
  },
  "vue-sdk-map-controls-languageswitcher--embedded-map": {
    interaction: "language-switcher-in-map",
  },
  "vue-core-layout-resizehandle--default": {
    interaction: "resize-handle",
  },
  "vue-core-layout-resizehandle--collapsible": {
    interaction: "resize-handle",
  },
  "vue-core-layout-resizehandle--panel-at-the-end": {
    interaction: "resize-handle",
  },
  "vue-sdk-place-details-poidetailpanel--inline": {
    interaction: "place-details",
  },
  "vue-sdk-place-details-poidetailpanel--sheet": {
    interaction: "place-details",
  },
  "vue-sdk-place-details-poidetailpanel--desktop-panel": {
    interaction: "place-details",
  },
  "vue-sdk-place-details-poidetailpanel--partial-data": {
    interaction: "place-details",
  },
  "vue-sdk-place-details-poidetailpanel--go-finding-your-location": {
    interaction: "place-details",
  },
  "vue-sdk-place-details-poidetailpanel--go-finding-your-route": {
    interaction: "place-details",
  },
  "vue-sdk-place-details-poidetailpanel--go-no-indoor-position": {
    interaction: "place-details",
  },
  "vue-sdk-place-details-poidetailpanel--host-actions": {
    interaction: "place-details",
  },
  "vue-examples-place-details-venue-scenarios--restaurant": {
    interaction: "place-scenario",
  },
  "vue-examples-place-details-venue-scenarios--entrance": {
    interaction: "place-scenario",
  },
  "vue-examples-place-details-venue-scenarios--retail": {
    interaction: "place-scenario",
  },
  "vue-examples-place-details-venue-scenarios--fitness": {
    interaction: "place-scenario",
  },
  "vue-examples-place-details-venue-scenarios--parking": {
    interaction: "place-scenario",
  },
  "vue-examples-place-details-venue-scenarios--full-field-catalogue": {
    interaction: "place-scenario",
  },
  "vue-examples-place-details-venue-scenarios--on-map": {
    interaction: "place-scenario",
  },
  "vue-examples-place-details-venue-scenarios--missing-data": {
    interaction: "place-scenario",
  },
  "vue-examples-place-details-venue-scenarios--failed-media": {
    interaction: "place-scenario",
  },
  "vue-examples-place-details-venue-scenarios--action-states": {
    interaction: "place-scenario",
  },
  "vue-examples-place-details-venue-scenarios--long-content": {
    interaction: "place-scenario",
  },
  "vue-sdk-map-controls-mapinfopanel--default": {
    interaction: "map-info-panel",
  },
  "vue-sdk-map-controls-mapinfopanel--expanded-faq": {
    interaction: "map-info-panel",
  },
  "vue-sdk-map-controls-mapinfopanel--minimal": {
    interaction: "map-info-panel",
  },
  "vue-sdk-map-controls-mapinfopanel--long-content": {
    interaction: "map-info-panel",
  },
  "vue-sdk-map-controls-mapinfo--default": { interaction: "map-info" },
  "vue-sdk-map-controls-clientappbanner--default": {
    interaction: "client-app-banner",
  },
  "vue-sdk-map-controls-clientappbanner--no-icon": {
    interaction: "client-app-banner",
  },
  "vue-sdk-map-controls-clientappbanner--in-shell-top-bar": {
    interaction: "client-app-banner",
  },
  "vue-sdk-map-controls-clientappbanner--narrow": {
    interaction: "client-app-banner",
  },
  "vue-sdk-assistant-aimessage--default": {
    interaction: null,
    exempt: {
      interactions:
        "AIMessage, the assistant's turn, holds content and takes no input of its own: nothing to focus or press, so there is no interaction; axe scans it",
    },
  },
  "vue-sdk-assistant-aimessage--streaming": {
    interaction: null,
    exempt: {
      interactions:
        "AIMessage, the assistant's turn, holds content and takes no input of its own: nothing to focus or press, so there is no interaction; axe scans it",
    },
  },
  "vue-sdk-assistant-aimessage--steps": {
    interaction: null,
    exempt: {
      interactions:
        "AIMessage, the assistant's turn, holds content and takes no input of its own: nothing to focus or press, so there is no interaction; axe scans it",
    },
  },
  "vue-sdk-assistant-aimessage--timed-out": {
    interaction: null,
    exempt: {
      interactions:
        "AIMessage, the assistant's turn, holds content and takes no input of its own: nothing to focus or press, so there is no interaction; axe scans it",
    },
  },
  "vue-sdk-assistant-aimessagelist--default": {
    interaction: "assistant-thread",
  },
  "vue-sdk-assistant-aimessagelist--jump-to-latest": {
    interaction: "assistant-thread",
  },
  "vue-sdk-assistant-aimessagelist--jump-to-latest-new-activity": {
    interaction: "assistant-thread",
  },
  "vue-sdk-assistant-aimessagelist--jump-to-latest-right-to-left": {
    interaction: "assistant-thread",
  },
  "vue-sdk-assistant-aiinputbar--default": {
    interaction: "assistant-question",
  },
  "vue-sdk-assistant-aiinputbar--empty": {
    interaction: "assistant-question",
  },
  "vue-sdk-assistant-aiinputbar--disabled": {
    interaction: "assistant-question",
  },
  "vue-sdk-assistant-aiinputbar--voice-idle": {
    interaction: "assistant-voice",
  },
  "vue-sdk-assistant-aiinputbar--voice-connecting": {
    interaction: "assistant-voice",
  },
  "vue-sdk-assistant-aiinputbar--voice-listening": {
    interaction: "assistant-voice",
  },
  "vue-sdk-assistant-aiinputbar--voice-speaking": {
    interaction: "assistant-voice",
  },
  "vue-sdk-assistant-aiinputbar--voice-unavailable": {
    interaction: "assistant-voice",
  },
  "vue-sdk-assistant-aiinputbar--voice-error": {
    interaction: "assistant-voice",
  },
  "vue-sdk-assistant-aiinputbar--compact": {
    interaction: "assistant-voice",
  },
  "vue-sdk-assistant-aiinputbar--voice-conversation": {
    interaction: "assistant-conversation",
  },
  "vue-sdk-assistant-aicompanionpanel--conversation": {
    interaction: "assistant-panel",
  },
  "vue-sdk-assistant-aicompanionpanel--streaming": {
    interaction: "assistant-panel",
  },
  "vue-sdk-assistant-aicompanionpanel--voice-conversation": {
    interaction: "assistant-panel",
  },
  "vue-sdk-assistant-aicompanionpanel--timed-out": {
    interaction: "assistant-panel",
  },
  "vue-sdk-assistant-aicompanionpanel--header-actions": {
    interaction: "assistant-panel",
  },
  "vue-sdk-assistant-aicompanionpanel--side-panel": {
    interaction: "assistant-panel",
  },
  "vue-sdk-assistant-aicompanionpanel--compact": {
    interaction: "assistant-panel",
  },
  "vue-sdk-assistant-aicompanionpanel--open-and-close": {
    interaction: "assistant-opens",
  },
  "vue-sdk-map-controls-adaptivemapshell--sheet-with-place-details": {
    interaction: "map-shell",
  },
  "vue-sdk-map-controls-adaptivemapshell--gripless-fitted-panel": {
    interaction: "map-shell",
  },
  "vue-sdk-map-controls-adaptivemapshell--glass-sheet-with-place-details": {
    interaction: "map-shell",
  },
  // The code editor, a package of its own (packages/code-editor).
  "vue-core-inputs-codeeditor--default": {
    interaction: "controls-in-order",
  },
  "vue-core-inputs-codeeditor--with-an-error": {
    interaction: "controls-in-order",
  },
  "vue-core-inputs-codeeditor--read-only": {
    interaction: "controls-in-order",
  },
  "vue-core-inputs-codeeditor--disabled": {
    interaction: null,
    exempt: {
      interactions:
        "Disabled, neither the field nor its buttons take the focus or a press, as packages/code-editor/e2e/keys.spec.ts proves, so there is no interaction; axe scans it",
    },
  },
  "vue-core-inputs-codeeditor--with-status": {
    interaction: "controls-in-order",
  },
  "vue-core-inputs-codeeditor--long": {
    interaction: "controls-in-order",
  },
  "vue-core-inputs-codeeditor--empty": {
    interaction: "controls-in-order",
  },
  // The charts, a package of its own (packages/charts).
  "vue-charts-barchart--default": { interaction: "chart-read" },
  "vue-charts-barchart--parts": { interaction: "chart-read" },
  "vue-charts-barchart--along": { interaction: "chart-read" },
  "vue-charts-barchart--beside": { interaction: "chart-read" },
  "vue-charts-barchart--states": { interaction: "chart-read" },
  "vue-charts-barchart--below-zero": { interaction: "chart-read" },
  "vue-charts-barchart--empty": {
    interaction: null,
    exempt: {
      interactions:
        "A chart with nothing measured says so in words: nothing to focus or press, so there is no interaction; axe scans it",
    },
  },
  "vue-charts-barchart--as-a-table": { interaction: "chart-table" },
  "vue-charts-barchart--in-a-card": { interaction: "chart-or-table" },
  "vue-charts-linechart--default": { interaction: "chart-read" },
  "vue-charts-linechart--area": { interaction: "chart-read" },
  "vue-charts-linechart--gaps": { interaction: "chart-read" },
  "vue-charts-linechart--domain": { interaction: "chart-read" },
  "vue-charts-linechart--as-a-table": { interaction: "chart-table" },
  "vue-charts-donutchart--default": { interaction: "chart-read" },
  "vue-charts-donutchart--kinds": { interaction: "chart-read" },
  "vue-charts-donutchart--folded": { interaction: "chart-read" },
  "vue-charts-donutchart--own-total": { interaction: "chart-read" },
  "vue-charts-donutchart--empty": {
    interaction: null,
    exempt: {
      interactions:
        "A chart with nothing measured says so in words: nothing to focus or press, so there is no interaction; axe scans it",
    },
  },
  "vue-charts-donutchart--as-a-table": { interaction: "chart-table" },
  "vue-charts-mapchartlegend--steps": {
    interaction: null,
    exempt: {
      interactions:
        "A legend says what the map's colours and sizes stand for: nothing to focus or press, so there is no interaction; axe scans it",
    },
  },
  "vue-charts-mapchartlegend--warmth": {
    interaction: null,
    exempt: {
      interactions:
        "A legend says what the map's colours and sizes stand for: nothing to focus or press, so there is no interaction; axe scans it",
    },
  },
  "vue-charts-mapchartlegend--circles": {
    interaction: null,
    exempt: {
      interactions:
        "A legend says what the map's colours and sizes stand for: nothing to focus or press, so there is no interaction; axe scans it",
    },
  },
  "vue-charts-mapchartlegend--flows": {
    interaction: null,
    exempt: {
      interactions:
        "A legend says what the map's colours and sizes stand for: nothing to focus or press, so there is no interaction; axe scans it",
    },
  },
  "vue-charts-mapchartlegend--as-a-table": { interaction: "chart-table" },
  "vue-sdk-navigation-wayfindingcard--default": {
    interaction: "wayfinding-swap",
  },
  "vue-sdk-navigation-wayfindingcard--inside-map-overlay": {
    interaction: "wayfinding-swap",
  },
  "vue-sdk-navigation-routinginputgroup--default": {
    interaction: "routing-points",
  },
  "vue-sdk-navigation-routinginputgroup--with-stop": {
    interaction: "routing-stop",
  },
  "vue-sdk-navigation-routinginputgroup--two-places": {
    interaction: "routing-places",
  },
  "vue-sdk-navigation-routinginputgroup--choosing-a-stop": {
    interaction: "routing-search",
  },
  "vue-sdk-navigation-routinginputgroup--places-with-stops": {
    interaction: "routing-move",
  },
  "vue-sdk-navigation-routelocationfield--search": {
    interaction: "route-search",
  },
  "vue-sdk-navigation-routelocationfield--resolved": { interaction: "button" },
  "vue-sdk-navigation-routelocationfield--with-current-position": {
    interaction: "route-search",
  },
  "vue-sdk-navigation-routelocationfield--host-filtered": {
    interaction: "route-search-host",
  },
  "vue-sdk-navigation-routelocationfield--loading": {
    interaction: "route-search-waiting",
  },
  "vue-sdk-navigation-routelocationfield--empty": {
    interaction: "route-search-waiting",
  },
  "vue-sdk-navigation-routelocationfield--error": {
    interaction: "route-search-waiting",
  },
  "vue-sdk-navigation-routelocationfield--disabled": {
    interaction: "button-disabled",
  },
  "vue-sdk-navigation-routelocationfield--long-location": {
    interaction: "button",
  },
  "vue-sdk-navigation-routesetuppanel--locations": {
    interaction: "route-setup",
  },
  "vue-sdk-navigation-routesetuppanel--pending": {
    interaction: "one-button-available",
  },
  "vue-sdk-navigation-routesetuppanel--map-confirmation": {
    interaction: "buttons-in-order",
  },
  "vue-sdk-navigation-routesetuppanel--invalid-map-point": {
    interaction: "buttons-in-order",
  },
  "vue-sdk-navigation-routesetuppanel--standalone": {
    interaction: "route-setup",
  },
  "vue-sdk-navigation-routesetuppanel--long-labels": {
    interaction: "one-button-available",
  },
  "vue-sdk-navigation-routesetuppanel--stops": {
    interaction: "route-stops",
  },
  "vue-sdk-navigation-routeoptioncard--selected": {
    interaction: "button",
  },
  "vue-sdk-navigation-routeoptioncard--unavailable": {
    interaction: "button-disabled",
  },
  "vue-sdk-navigation-routepreviewpanel--ready": {
    interaction: "route-preview",
  },
  "vue-sdk-navigation-routepreviewpanel--calculating": {
    interaction: "one-button-available",
  },
  "vue-sdk-map-controls-adaptivemapshell--sheet-with-route-preview": {
    interaction: "map-shell",
  },
  "vue-sdk-map-controls-adaptivemapshell--route-preview-on-a-small-phone-on-its-side":
    {
      interaction: "map-shell",
    },
  "vue-sdk-map-controls-adaptivemapshell--glass-sheet-with-route-preview": {
    interaction: "map-shell",
  },
  "vue-sdk-navigation-directionstep--default": {
    interaction: null,
    exempt: {
      interactions:
        "DirectionStep is a line of a route, a symbol beside its words: nothing to focus or press, so there is no interaction; axe scans it",
    },
  },
  "vue-sdk-navigation-directionstep--glyph-atlas": {
    interaction: null,
    exempt: {
      interactions:
        "DirectionStep is a line of a route, a symbol beside its words: nothing to focus or press, so there is no interaction; axe scans it",
    },
  },
  "vue-sdk-navigation-directionstep--instruction-parts": {
    interaction: null,
    exempt: {
      interactions:
        "DirectionStep is a line of a route, a symbol beside its words: nothing to focus or press, so there is no interaction; axe scans it",
    },
  },
  "vue-sdk-navigation-directionstep--transitions": {
    interaction: null,
    exempt: {
      interactions:
        "DirectionStep is a line of a route, a symbol beside its words: nothing to focus or press, so there is no interaction; axe scans it",
    },
  },
  "vue-sdk-navigation-itinerary--default": {
    interaction: null,
    exempt: {
      interactions:
        "Itinerary is a list to read: with nothing listening for an endpoint's Change there is nothing to focus or press, so there is no interaction; axe scans it",
    },
  },
  "vue-sdk-navigation-itinerary--long-endpoints": {
    interaction: null,
    exempt: {
      interactions:
        "Itinerary is a list to read: with nothing listening for an endpoint's Change there is nothing to focus or press, so there is no interaction; axe scans it",
    },
  },
  "vue-sdk-navigation-itinerary--step-metrics": {
    interaction: null,
    exempt: {
      interactions:
        "Itinerary is a list to read: with nothing listening for an endpoint's Change there is nothing to focus or press, so there is no interaction; axe scans it",
    },
  },
  "vue-sdk-navigation-itinerary--no-current-step": {
    interaction: null,
    exempt: {
      interactions:
        "Itinerary is a list to read: with nothing listening for an endpoint's Change there is nothing to focus or press, so there is no interaction; axe scans it",
    },
  },
  "vue-sdk-navigation-itinerary--with-endpoint-edit": {
    interaction: "buttons-in-order",
  },
  "vue-sdk-navigation-manoeuvrecard--closed": {
    interaction: "manoeuvre-card",
  },
  "vue-sdk-navigation-manoeuvrecard--open": {
    interaction: "manoeuvre-card",
  },
  "vue-sdk-navigation-manoeuvrecard--background": {
    interaction: "manoeuvre-card",
  },
  "vue-sdk-navigation-manoeuvrecard--background-glass": {
    interaction: "manoeuvre-card",
  },
  "vue-sdk-navigation-manoeuvrecard--custom-content": {
    interaction: "manoeuvre-card",
  },
  "vue-sdk-navigation-manoeuvrecard--long-instruction": {
    interaction: "manoeuvre-card",
  },
  "vue-sdk-navigation-manoeuvrecard--instruction-lines": {
    interaction: "manoeuvre-card",
  },
  "vue-sdk-navigation-manoeuvrecard--german-parts": {
    interaction: "manoeuvre-card",
  },
  "vue-sdk-navigation-manoeuvrecard--japanese-parts": {
    interaction: "manoeuvre-card",
  },
  "vue-sdk-navigation-manoeuvrecard--arabic-parts": {
    interaction: "manoeuvre-card",
  },
  "vue-sdk-navigation-manoeuvrecard--parts-itinerary": {
    interaction: "manoeuvre-card",
  },
  "vue-sdk-navigation-manoeuvrecard--glass-parts": {
    interaction: "manoeuvre-card",
  },
  "vue-sdk-navigation-routeprogressrail--start": {
    interaction: null,
    exempt: {
      interactions:
        "RouteProgressRail is a progressbar, a status: nothing to focus or press, so there is no interaction; axe scans it",
    },
  },
  "vue-sdk-navigation-routeprogressrail--midway": {
    interaction: null,
    exempt: {
      interactions:
        "RouteProgressRail is a progressbar, a status: nothing to focus or press, so there is no interaction; axe scans it",
    },
  },
  "vue-sdk-navigation-routeprogressrail--arriving": {
    interaction: null,
    exempt: {
      interactions:
        "RouteProgressRail is a progressbar, a status: nothing to focus or press, so there is no interaction; axe scans it",
    },
  },
  "vue-sdk-navigation-routeprogressrail--unknown": {
    interaction: null,
    exempt: {
      interactions:
        "RouteProgressRail is a progressbar, a status: nothing to focus or press, so there is no interaction; axe scans it",
    },
  },
  "vue-sdk-navigation-routeprogressrail--right-to-left": {
    interaction: null,
    exempt: {
      interactions:
        "RouteProgressRail is a progressbar, a status: nothing to focus or press, so there is no interaction; axe scans it",
    },
  },
  "vue-sdk-navigation-routeprogressrail--waypoints": {
    interaction: null,
    exempt: {
      interactions:
        "RouteProgressRail is a progressbar, a status: nothing to focus or press, so there is no interaction; axe scans it",
    },
  },
  "vue-sdk-navigation-routeprogressrail--active-leg": {
    interaction: null,
    exempt: {
      interactions:
        "RouteProgressRail is a progressbar, a status: nothing to focus or press, so there is no interaction; axe scans it",
    },
  },
  "vue-sdk-navigation-routeprogressrail--walking-within-leg": {
    interaction: null,
    exempt: {
      interactions:
        "RouteProgressRail is a progressbar, a status: nothing to focus or press, so there is no interaction; axe scans it",
    },
  },
  "vue-sdk-navigation-routeprogressrail--at-transition": {
    interaction: null,
    exempt: {
      interactions:
        "RouteProgressRail is a progressbar, a status: nothing to focus or press, so there is no interaction; axe scans it",
    },
  },
  "vue-sdk-navigation-routeprogressrail--after-transition": {
    interaction: null,
    exempt: {
      interactions:
        "RouteProgressRail is a progressbar, a status: nothing to focus or press, so there is no interaction; axe scans it",
    },
  },
  "vue-sdk-navigation-routeprogressrail--route-position-unknown": {
    interaction: null,
    exempt: {
      interactions:
        "RouteProgressRail is a progressbar, a status: nothing to focus or press, so there is no interaction; axe scans it",
    },
  },
  "vue-sdk-navigation-routeprogressrail--route-right-to-left": {
    interaction: null,
    exempt: {
      interactions:
        "RouteProgressRail is a progressbar, a status: nothing to focus or press, so there is no interaction; axe scans it",
    },
  },
  "vue-sdk-navigation-routeprogressrail--theme-route": {
    interaction: null,
    exempt: {
      interactions:
        "RouteProgressRail is a progressbar, a status: nothing to focus or press, so there is no interaction; axe scans it",
    },
  },
  "vue-sdk-navigation-routeprogressrail--static-after-transition": {
    interaction: null,
    exempt: {
      interactions:
        "RouteProgressRail is a progressbar, a status: nothing to focus or press, so there is no interaction; axe scans it",
    },
  },
  "vue-sdk-navigation-routeprogressrail--guidance-paused": {
    interaction: null,
    exempt: {
      interactions:
        "RouteProgressRail is a progressbar, a status: nothing to focus or press, so there is no interaction; axe scans it",
    },
  },
  "vue-sdk-navigation-routeprogressrail--live-start": {
    interaction: null,
    exempt: {
      interactions:
        "RouteProgressRail is a progressbar, a status: nothing to focus or press, so there is no interaction; axe scans it",
    },
  },
  "vue-sdk-navigation-routeprogressrail--next-waypoint-and-points": {
    interaction: null,
    exempt: {
      interactions:
        "RouteProgressRail is a progressbar, a status: nothing to focus or press, so there is no interaction; axe scans it",
    },
  },
  "vue-sdk-navigation-routeprogressrail--step-free": {
    interaction: null,
    exempt: {
      interactions:
        "RouteProgressRail is a progressbar, a status: nothing to focus or press, so there is no interaction; axe scans it",
    },
  },
  "vue-sdk-navigation-routeprogressrail--walking": {
    interaction: "route-rail-walk",
  },
  "vue-sdk-navigation-routesummary--active": {
    interaction: null,
    exempt: {
      interactions:
        "With nothing listening for End the estimate is words and a symbol: nothing to focus or press, so there is no interaction; axe scans it",
    },
  },
  "vue-sdk-navigation-routesummary--active-with-end": {
    interaction: "route-summary",
  },
  "vue-sdk-navigation-routesummary--preview": {
    interaction: "route-summary",
  },
  "vue-sdk-navigation-routesummary--navigation": {
    interaction: "route-summary",
  },
  "vue-sdk-navigation-routesummary--hosted": {
    interaction: "route-summary",
  },
  "vue-sdk-navigation-routesummary--hosted-with-image": {
    interaction: "route-summary",
  },
  "vue-sdk-navigation-routesummary--navigation-steps": {
    interaction: "route-summary",
  },
  "vue-sdk-navigation-routesummary--hosted-steps": {
    interaction: "route-summary",
  },
  "vue-sdk-navigation-routesummary--route-preview": {
    interaction: "route-summary",
  },
  "vue-sdk-navigation-routesummary--live-status-available": {
    interaction: "route-summary",
  },
  "vue-sdk-navigation-routesummary--live-status-busy": {
    interaction: "route-summary",
  },
  "vue-sdk-navigation-routesummary--live-status-unknown": {
    interaction: "route-summary",
  },
  "vue-sdk-navigation-routesummary--live-status-stale": {
    interaction: "route-summary",
  },
  "vue-sdk-navigation-routesummary--live-status-on-glass": {
    interaction: "route-summary",
  },
  "vue-sdk-navigation-arrivalpanel--hosted": {
    interaction: "arrival-panel",
  },
  "vue-sdk-navigation-arrivalpanel--long-action": {
    interaction: "arrival-panel",
  },
  "vue-sdk-navigation-arrivalpanel--actual-metrics": {
    interaction: "arrival-panel",
  },
  "vue-sdk-navigation-arrivalpanel--standalone": {
    interaction: "arrival-panel",
  },
  "vue-sdk-navigation-arrivalpanel--pending": {
    interaction: "arrival-panel",
  },
  "vue-sdk-navigation-arrivalpanel--zero-duration": {
    interaction: "arrival-panel",
  },
  "vue-sdk-navigation-arrivalpanel--long-destination": {
    interaction: "arrival-panel",
  },
  "vue-sdk-navigation-arrivalpanel--missing-image": {
    interaction: "arrival-panel",
  },
  "vue-sdk-navigation-arrivalpanel--arabic": {
    interaction: "arrival-panel",
  },
  "vue-examples-navigation-guidance--directions": {
    interaction: "guidance",
  },
  "vue-examples-navigation-guidance--phone-english": {
    interaction: "guidance-phone",
  },
  "vue-examples-navigation-guidance--phone-english-notice": {
    interaction: "guidance-phone",
  },
  "vue-examples-navigation-guidance--on-a-phone-on-its-side": {
    interaction: "guidance-phone",
  },
  "vue-examples-navigation-guidance--on-a-phone-on-its-side-steps": {
    interaction: "guidance-phone",
  },
  "vue-examples-navigation-guidance--on-a-tablet-upright": {
    interaction: "guidance-phone",
  },
  "vue-examples-navigation-guidance--on-a-desktop": {
    interaction: "guidance-not-located",
  },
  "vue-examples-navigation-guidance--phone-german": {
    interaction: "guidance-phone",
  },
  "vue-examples-navigation-guidance--phone-japanese": {
    interaction: "guidance-phone",
  },
  "vue-examples-navigation-guidance--phone-german-itinerary": {
    interaction: "guidance-phone",
  },
  // Pointr Cloud's Dashboard modules (`@kozmos-ds/vue/dashboard`, D1).
  "vue-dashboard-brandloader--default": {
    interaction: null,
    exempt: {
      interactions:
        "A status and its picture, with nothing to focus or press, as React's story: no interaction; axe scans it",
    },
  },
  "vue-dashboard-brandloader--still": {
    interaction: null,
    exempt: {
      interactions:
        "A status and its picture held still, with nothing to focus or press, as React's story: no interaction; axe scans it",
    },
  },
  "vue-dashboard-brandloader--overlay": { interaction: "brand-loader-overlay" },
  "vue-dashboard-propertyfield--default": { interaction: "property-field" },
  "vue-dashboard-propertyfield--multi-selection": {
    interaction: "property-fields-mixed",
  },
  "vue-dashboard-ratingeditor--default": { interaction: "rating-editor" },
  "vue-dashboard-ratingeditor--out-of-100": { interaction: "rating-editor" },
  "vue-dashboard-ratingeditor--errors": { interaction: "rating-editor-errors" },
  "vue-dashboard-ratingeditor--mixed": {
    interaction: "property-fields-mixed",
  },
  "vue-dashboard-keyvaluelist--default": { interaction: "key-value-list" },
  "vue-dashboard-keyvaluelist--empty": { interaction: "key-value-list" },
  "vue-dashboard-keyvaluelist--mixed": { interaction: "key-value-list-mixed" },
  "vue-dashboard-openinghourseditor--default": { interaction: "opening-hours" },
  "vue-dashboard-openinghourseditor--overnight": {
    interaction: "opening-hours",
  },
  "vue-dashboard-openinghourseditor--localised": {
    interaction: "opening-hours",
  },
  "vue-dashboard-openinghourseditor--mixed": {
    interaction: "opening-hours-mixed",
  },
  "vue-dashboard-mapedittoolbar--narrow-map": {
    interaction: "map-edit-toolbar-narrow",
  },
  "vue-dashboard-mapedittoolbar--right-to-left": {
    interaction: "map-edit-toolbar",
  },
  "vue-dashboard-mapedittoolbar--create": { interaction: "map-edit-toolbar" },
  "vue-dashboard-mapedittoolbar--tooltip-shown": {
    interaction: "map-edit-toolbar-tooltip",
  },
  "vue-dashboard-mapedittoolbar--tour-step-on-an-item": {
    interaction: "tour-step",
  },
  "vue-dashboard-mapedittoolbar--draw-polygon": {
    interaction: "map-edit-toolbar",
  },
  "vue-dashboard-mapedittoolbar--draw-circle": {
    interaction: "map-edit-toolbar",
  },
  "vue-dashboard-mapedittoolbar--draw-point": {
    interaction: "map-edit-toolbar",
  },
  "vue-dashboard-mapedittoolbar--geometry-set": {
    interaction: "map-edit-toolbar",
  },
  "vue-dashboard-mapedittoolbar--json": { interaction: "map-edit-toolbar" },
  "vue-dashboard-mapedittoolbar--edit-existing": {
    interaction: "map-edit-toolbar-narrow",
  },
  "vue-dashboard-propertypicker--in-a-form": {
    interaction: "property-picker-form",
  },
  "vue-dashboard-propertypicker--default": { interaction: "property-picker" },
  "vue-dashboard-propertypicker--suggested": { interaction: "property-picker" },
  "vue-dashboard-propertypicker--open": { interaction: "property-picker" },
  "vue-dashboard-imagefield--default": { interaction: "image-field" },
  "vue-dashboard-imagefield--logo": { interaction: "image-field" },
  "vue-dashboard-imagefield--full": { interaction: "image-field" },
  "vue-dashboard-imagefield--no-ratio": { interaction: "image-field" },
  "vue-dashboard-imagefield--disabled": { interaction: "image-field" },
  "vue-dashboard-imagefield--right-to-left": { interaction: "image-field" },
};

/** What every Vue story's id starts with, and no React story's. */
export const VUE_ID_PREFIX = "vue-";

/**
 * Story ids on the wrong side of the prefix: a Vue story whose id does not
 * start `vue-`, a React story whose id does. Empty when both sides keep to
 * it; either list may be left out.
 */
export function storyIdProblems({ vue = [], react = [] }) {
  return [
    ...vue
      .filter((id) => !id.startsWith(VUE_ID_PREFIX))
      .map(
        (id) =>
          `${id} is a Vue story whose id does not start "${VUE_ID_PREFIX}": give its title a "Vue/" first part, as every Vue story's has, or its baselines take React's names`,
      ),
    ...react
      .filter((id) => id.startsWith(VUE_ID_PREFIX))
      .map(
        (id) =>
          `${id} is a React story whose id starts "${VUE_ID_PREFIX}", which only Vue's stories' do: rename it, or its baselines share names with Vue's`,
      ),
  ];
}

/**
 * What is wrong with the register against the stories the build indexed:
 * a story id without the Vue prefix, a story with no entry, an entry with
 * no story, an exemption without a reason or for a suite that does not
 * exist, and a story with neither an interaction nor the reason it has
 * none. Empty when the two agree.
 */
export function coverageProblems(
  storyIds,
  register = VUE_STORIES,
  suites = VUE_SUITES,
) {
  const problems = storyIdProblems({
    vue: [...new Set([...storyIds, ...Object.keys(register)])],
  });
  const built = new Set(storyIds);
  for (const id of storyIds)
    if (!Object.hasOwn(register, id))
      problems.push(
        `${id} is a Vue story with no entry in scripts/vue/coverage.mjs: name its interaction, or why a suite cannot draw it`,
      );
  for (const [id, entry] of Object.entries(register)) {
    if (!built.has(id))
      problems.push(
        `${id} is in scripts/vue/coverage.mjs but not in the built Vue Storybook: remove it, or rebuild the Storybook`,
      );
    for (const [suite, reason] of Object.entries(entry.exempt ?? {})) {
      if (!suites.includes(suite))
        problems.push(`${id} is exempt from "${suite}", which is no suite`);
      if (typeof reason !== "string" || reason.trim().length < 20)
        problems.push(`${id} is exempt from ${suite} without a reason`);
    }
    if (!entry.interaction && !entry.exempt?.interactions)
      problems.push(
        `${id} has no interaction and no reason for having none (exempt.interactions)`,
      );
    if (entry.interaction && entry.exempt?.interactions)
      problems.push(`${id} names an interaction and is exempt from them`);
  }
  return problems;
}
