import path from "node:path";
import type { StoryArgs } from "./parity/story-args";

/**
 * The entry of each package a part ships from: `main` is `@kozmos-ds/vue`
 * and `@kozmos-ds/react`, `dashboard` their `./dashboard` (Pointr Cloud's
 * Dashboard modules, decision 183). `entries.ts` has what each exports.
 */
export type Entry = "main" | "dashboard";

/**
 * Every part `@kozmos-ds/vue` ports natively (Vue 3 Phase 0, P0.4), with the
 * React export it answers to. The API contract (`contract/`) holds each Vue
 * part's props, events and slots to its React part's; the DOM parity check
 * (`parity/stories.parity.spec.ts`) draws each React story's args in both,
 * and draws each part with attributes added to see they land as React's.
 * `coverage.spec.ts` fails when an entry exports a part that is not here
 * under that entry, or when this file leaves a story, an event or a part
 * undrawn, so a new port cannot skip any of it.
 *
 * Specs named here are relative to `test/`; each must import the Vue part
 * and use it (`coverage.spec.ts`).
 */
export interface Port {
  /** The Vue export (`KozmosButton`). */
  vue: string;
  /** The React export it answers to (`Button`). */
  react: string;
  /** The entry both ship from. `main` when it is not said. */
  entry?: Entry;
  /**
   * React's stories file for the part, relative to `packages/react/src`, or
   * null when React has none of its own. Every story drawn from its args is
   * drawn in both, unless it is named in `elsewhere`.
   */
  stories: string | null;
  /**
   * The stories `stories.parity.spec.ts` cannot draw from their args, each
   * with the spec that draws in both what it shows: a story with its own
   * `render`, or one with args the reader cannot read (JSX, identifiers).
   */
  elsewhere?: Record<string, string>;
  /** Where a part without args stories is drawn in both. */
  drawnIn?: string;
  /**
   * The args a part without args stories is drawn with to see where
   * attributes land; a part with args stories is drawn with its first.
   */
  sample?: StoryArgs;
  /**
   * Each event the Vue part emits, and the spec that makes it fire beside
   * React's callback. Declaring an event is not emitting it.
   */
  events?: Record<string, string>;
  /**
   * The part of a compound this one draws only inside, by its React export
   * (`Avatar` for `AvatarFallback`): Radix's parts throw outside their
   * root, so the attributes and listeners checks draw it there, in both,
   * with that port's sample. The part it names may itself be drawn
   * inside another (Select's item inside its content, inside its root):
   * each is drawn inside the next, out to one drawn on its own.
   */
  within?: string;
  /**
   * Why the part draws no element in a test's document, so an app's
   * attributes and listeners land nowhere in either framework (an image
   * that has not loaded), with the spec that draws it where it does.
   */
  unmarked?: { why: string; drawnIn: string };
}

export const PORTS: Port[] = [
  {
    vue: "KozmosThemeProvider",
    react: "ThemeProvider",
    stories: "components/ThemeProvider/ThemeProvider.stories.tsx",
    elsewhere: {
      // A provider whose buttons call useTheme().setTheme.
      Default: "parity/mounted.parity.spec.ts",
      // DensityScope at both densities, its controls all native:
      // story-renders.parity.spec.ts draws the story itself in both.
      Density: "parity/provider-and-scope.parity.spec.ts",
    },
    drawnIn: "parity/button.parity.spec.ts",
    sample: { children: "Themed" },
    events: {
      "update:theme": "parity/mounted.parity.spec.ts",
    },
  },
  {
    vue: "KozmosDensityScope",
    react: "DensityScope",
    stories: null,
    drawnIn: "parity/provider-and-scope.parity.spec.ts",
    sample: { density: "compact", children: "Scoped" },
  },
  {
    vue: "KozmosDesignConfigProvider",
    react: "DesignConfigProvider",
    stories: null,
    drawnIn: "parity/design-config.parity.spec.ts",
    sample: { children: "Configured" },
    events: {
      "update:config": "parity/design-config.parity.spec.ts",
      "update:theme": "parity/design-config.parity.spec.ts",
    },
  },
  {
    vue: "KozmosButton",
    react: "Button",
    stories: "components/Button/Button.stories.tsx",
    elsewhere: {
      Emotions: "parity/button.parity.spec.ts",
      Subtle: "parity/button.parity.spec.ts",
      SubtleEmotions: "parity/button.parity.spec.ts",
      AI: "parity/button.parity.spec.ts",
    },
  },
  {
    vue: "KozmosAnalyticsProvider",
    react: "AnalyticsProvider",
    stories: null,
    drawnIn: "parity/analytics.parity.spec.ts",
    sample: { children: "Reported" },
    events: {
      dispatch: "parity/analytics.parity.spec.ts",
    },
  },
  {
    vue: "KozmosBadge",
    react: "Badge",
    stories: "components/Badge/Badge.stories.tsx",
    elsewhere: {
      Icon: "parity/badge.parity.spec.ts",
      ConcentricEnds: "parity/badge.parity.spec.ts",
    },
  },
  {
    vue: "KozmosSeparator",
    react: "Separator",
    stories: "components/Separator/Separator.stories.tsx",
    elsewhere: {
      Default: "parity/separator.parity.spec.ts",
    },
    drawnIn: "parity/separator.parity.spec.ts",
    sample: { orientation: "vertical", decorative: false },
  },
  {
    vue: "KozmosText",
    react: "Text",
    stories: "components/Text/Text.stories.tsx",
  },
  {
    vue: "KozmosHeading",
    react: "Heading",
    stories: "components/Heading/Heading.stories.tsx",
    elsewhere: {
      AllLevels: "parity/heading.parity.spec.ts",
    },
  },
  {
    vue: "KozmosLabel",
    react: "Label",
    stories: "components/Label/Label.stories.tsx",
    elsewhere: {
      WithInput: "parity/label.parity.spec.ts",
    },
  },
  {
    vue: "KozmosIcon",
    react: "Icon",
    stories: "components/Icon/Icon.stories.tsx",
    elsewhere: {
      Sizes: "parity/icon.parity.spec.ts",
      Colors: "parity/icon.parity.spec.ts",
      Registry: "parity/icon.parity.spec.ts",
    },
  },
  {
    vue: "KozmosKbd",
    react: "Kbd",
    stories: "components/Kbd/Kbd.stories.tsx",
    elsewhere: {
      InAHint: "parity/kbd.parity.spec.ts",
    },
  },
  {
    vue: "KozmosCodeBlock",
    react: "CodeBlock",
    stories: "components/CodeBlock/CodeBlock.stories.tsx",
    elsewhere: {
      Default: "parity/code-block.parity.spec.ts",
      Scroll: "parity/code-block.parity.spec.ts",
    },
    drawnIn: "parity/code-block.parity.spec.ts",
    sample: { label: "JSON", code: "{}", copyable: true },
    events: {
      copy: "parity/code-block.parity.spec.ts",
    },
  },
  {
    vue: "KozmosSpriteIcon",
    react: "SpriteIcon",
    stories: "components/SpriteIcon/SpriteIcon.stories.tsx",
    elsewhere: {
      Default: "parity/sprite-icon.parity.spec.ts",
    },
    drawnIn: "parity/sprite-icon.parity.spec.ts",
    sample: { sprite: "./sprite-fixture/sprite", name: "atm", label: "ATM" },
  },
  {
    vue: "KozmosBox",
    react: "Box",
    stories: "components/Box/Box.stories.tsx",
    elsewhere: {
      AsChild: "parity/box.parity.spec.ts",
    },
  },
  {
    vue: "KozmosStack",
    react: "Stack",
    stories: "components/Stack/Stack.stories.tsx",
    elsewhere: {
      Default: "parity/stack.parity.spec.ts",
      Horizontal: "parity/stack.parity.spec.ts",
    },
    drawnIn: "parity/stack.parity.spec.ts",
    sample: { direction: "row", gap: 4, children: "Stacked" },
  },
  {
    vue: "KozmosGrid",
    react: "Grid",
    stories: "components/Grid/Grid.stories.tsx",
    elsewhere: {
      Default: "parity/grid.parity.spec.ts",
      // Its renderItem is a function, Vue's render-item slot.
      Virtualized: "parity/grid.parity.spec.ts",
    },
    drawnIn: "parity/grid.parity.spec.ts",
    sample: { cols: 3, gap: 4, children: "Cells" },
    events: {
      rangeChange: "parity/grid.parity.spec.ts",
    },
  },
  {
    vue: "KozmosContainer",
    react: "Container",
    stories: "components/Container/Container.stories.tsx",
    elsewhere: {
      InAPanel: "parity/container.parity.spec.ts",
      BlockInset: "parity/container.parity.spec.ts",
      Default: "parity/container.parity.spec.ts",
      Fluid: "parity/container.parity.spec.ts",
    },
    drawnIn: "parity/container.parity.spec.ts",
    sample: { inset: "panel", block: "sm", children: "Region" },
  },
  {
    vue: "KozmosSurface",
    react: "Surface",
    stories: "components/Surface/Surface.stories.tsx",
    elsewhere: {
      // Drawn in React's frame, its meta's render.
      Solid: "parity/surface.parity.spec.ts",
      Glass: "parity/surface.parity.spec.ts",
      GlassPanel: "parity/surface.parity.spec.ts",
    },
    drawnIn: "parity/surface.parity.spec.ts",
    sample: { variant: "glass", children: "On glass" },
  },
  {
    vue: "KozmosTag",
    react: "Tag",
    stories: "components/Tag/Tag.stories.tsx",
    elsewhere: {
      Default: "parity/tag.parity.spec.ts",
      Removable: "parity/tag.parity.spec.ts",
      Emotions: "parity/tag.parity.spec.ts",
      ConcentricEnds: "parity/tag.parity.spec.ts",
    },
    drawnIn: "parity/tag.parity.spec.ts",
    sample: { children: "Tag", emotion: "success" },
    events: {
      remove: "parity/tag.parity.spec.ts",
    },
  },
  {
    vue: "KozmosAvatar",
    react: "Avatar",
    stories: "components/Avatar/Avatar.stories.tsx",
    elsewhere: {
      Default: "parity/avatar.parity.spec.ts",
      Fallback: "parity/avatar.parity.spec.ts",
    },
    drawnIn: "parity/avatar.parity.spec.ts",
    sample: { size: "sm" },
  },
  {
    vue: "KozmosAvatarImage",
    react: "AvatarImage",
    stories: null,
    drawnIn: "parity/avatar.parity.spec.ts",
    within: "Avatar",
    sample: { src: "https://example.com/a.png", alt: "Ada Lovelace" },
    // Radix's image draws nothing until it has loaded, which no image does
    // in a test's document; the Avatar spec loads one in both.
    unmarked: {
      why: "an image draws nothing until it has loaded, and none loads in jsdom",
      drawnIn: "parity/avatar.parity.spec.ts",
    },
    events: {
      loadingStatusChange: "parity/avatar.parity.spec.ts",
    },
  },
  {
    vue: "KozmosAvatarFallback",
    react: "AvatarFallback",
    stories: null,
    drawnIn: "parity/avatar.parity.spec.ts",
    within: "Avatar",
    sample: { children: "CN" },
  },
  {
    vue: "KozmosSpinner",
    react: "Spinner",
    stories: "components/Spinner/Spinner.stories.tsx",
    elsewhere: {
      Default: "parity/spinner.parity.spec.ts",
      Small: "parity/spinner.parity.spec.ts",
      Large: "parity/spinner.parity.spec.ts",
      EverySize: "parity/spinner.parity.spec.ts",
      InAButton: "parity/spinner.parity.spec.ts",
    },
    drawnIn: "parity/spinner.parity.spec.ts",
    sample: { size: "lg", label: "Loading places" },
  },
  {
    vue: "KozmosSkeleton",
    react: "Skeleton",
    stories: "components/Skeleton/Skeleton.stories.tsx",
    elsewhere: {
      Default: "parity/skeleton.parity.spec.ts",
    },
    drawnIn: "parity/skeleton.parity.spec.ts",
    sample: { shape: "circle", width: 48 },
  },
  {
    vue: "KozmosSignalMeter",
    react: "SignalMeter",
    stories: "components/SignalMeter/SignalMeter.stories.tsx",
    elsewhere: {
      Default: "parity/signal-meter.parity.spec.ts",
      Tones: "parity/signal-meter.parity.spec.ts",
      Walking: "parity/signal-meter.parity.spec.ts",
    },
    drawnIn: "parity/signal-meter.parity.spec.ts",
    sample: { label: "Signal strength", value: 78 },
  },
  {
    vue: "KozmosCompletionBurst",
    react: "CompletionBurst",
    stories: "components/CompletionBurst/CompletionBurst.stories.tsx",
    elsewhere: {
      Default: "parity/completion-burst.parity.spec.ts",
      OwnIcon: "parity/completion-burst.parity.spec.ts",
      PlayedAgain: "parity/completion-burst.parity.spec.ts",
    },
    drawnIn: "parity/completion-burst.parity.spec.ts",
    // It takes no prop it needs.
    sample: {},
  },
  {
    vue: "KozmosProgress",
    react: "Progress",
    stories: "components/Progress/Progress.stories.tsx",
    elsewhere: {
      TopOfPage: "parity/progress.parity.spec.ts",
      CircularSizes: "parity/progress.parity.spec.ts",
      CircularComplete: "parity/progress.parity.spec.ts",
      LevelsAdded: "parity/progress.parity.spec.ts",
      Tones: "parity/progress.parity.spec.ts",
      SelectedSection: "parity/progress.parity.spec.ts",
      LivePosition: "parity/progress.parity.spec.ts",
      AnimatedUpdate: "parity/progress.parity.spec.ts",
    },
  },
  {
    vue: "KozmosProgressTrack",
    react: "ProgressTrack",
    stories: null,
    drawnIn: "parity/progress.parity.spec.ts",
    sample: { value: 0.3 },
  },
  {
    vue: "KozmosPersonaMark",
    react: "PersonaMark",
    stories: "components/PersonaMark/PersonaMark.stories.tsx",
    elsewhere: {
      Group: "parity/persona-mark.parity.spec.ts",
      InAPersonaList: "parity/persona-mark.parity.spec.ts",
    },
  },
  {
    vue: "KozmosPersonaMarkGroup",
    react: "PersonaMarkGroup",
    stories: null,
    drawnIn: "parity/persona-mark.parity.spec.ts",
    sample: {
      personas: [
        { name: "Customer", color: "#FF9800" },
        { name: "Visitor", color: "#2196F3" },
      ],
    },
  },
  {
    vue: "KozmosCard",
    react: "Card",
    stories: "components/Card/Card.stories.tsx",
    // Every story draws the card's parts by hand.
    elsewhere: {
      Default: "parity/card.parity.spec.ts",
      TitleLevel: "parity/card.parity.spec.ts",
      Padding: "parity/card.parity.spec.ts",
      WithoutHeader: "parity/card.parity.spec.ts",
      HeaderActions: "parity/card.parity.spec.ts",
      SubtleHeader: "parity/card.parity.spec.ts",
      TitleSize: "parity/card.parity.spec.ts",
    },
    drawnIn: "parity/card.parity.spec.ts",
    sample: { padding: "compact", children: "Pointr" },
  },
  {
    vue: "KozmosCardHeader",
    react: "CardHeader",
    stories: null,
    drawnIn: "parity/card.parity.spec.ts",
    sample: { tone: "subtle", children: "Add beacon" },
  },
  {
    vue: "KozmosCardTitle",
    react: "CardTitle",
    stories: null,
    drawnIn: "parity/card.parity.spec.ts",
    sample: { as: "h2", size: "md", children: "Client details" },
  },
  {
    vue: "KozmosCardDescription",
    react: "CardDescription",
    stories: null,
    drawnIn: "parity/card.parity.spec.ts",
    sample: { children: "The client this site belongs to." },
  },
  {
    vue: "KozmosCardContent",
    react: "CardContent",
    stories: null,
    drawnIn: "parity/card.parity.spec.ts",
    sample: { children: "Pointr" },
  },
  {
    vue: "KozmosCardFooter",
    react: "CardFooter",
    stories: null,
    drawnIn: "parity/card.parity.spec.ts",
    sample: { children: "Save" },
  },
  {
    vue: "KozmosPageHeader",
    react: "PageHeader",
    stories: "components/PageHeader/PageHeader.stories.tsx",
    // Every story's breadcrumb and actions are JSX.
    elsewhere: {
      Plain: "parity/page-header.parity.spec.ts",
      Default: "parity/page-header.parity.spec.ts",
      Landing: "parity/page-header.parity.spec.ts",
      WithInfo: "parity/page-header.parity.spec.ts",
      WithLeading: "parity/page-header.parity.spec.ts",
    },
    drawnIn: "parity/page-header.parity.spec.ts",
    sample: { title: "Settings", description: "Manage the site's map." },
  },
  {
    vue: "KozmosBreadcrumb",
    react: "Breadcrumb",
    stories: "components/Breadcrumb/Breadcrumb.stories.tsx",
    elsewhere: {
      Default: "parity/breadcrumb.parity.spec.ts",
      Separator: "parity/breadcrumb.parity.spec.ts",
    },
    drawnIn: "parity/breadcrumb.parity.spec.ts",
    sample: { children: "Trail" },
  },
  {
    vue: "KozmosBreadcrumbList",
    react: "BreadcrumbList",
    stories: null,
    drawnIn: "parity/breadcrumb.parity.spec.ts",
    sample: { children: "Places" },
  },
  {
    vue: "KozmosBreadcrumbItem",
    react: "BreadcrumbItem",
    stories: null,
    drawnIn: "parity/breadcrumb.parity.spec.ts",
    sample: { children: "Home" },
  },
  {
    vue: "KozmosBreadcrumbLink",
    react: "BreadcrumbLink",
    stories: null,
    drawnIn: "parity/breadcrumb.parity.spec.ts",
    sample: { href: "/components", children: "Components" },
  },
  {
    vue: "KozmosBreadcrumbPage",
    react: "BreadcrumbPage",
    stories: null,
    drawnIn: "parity/breadcrumb.parity.spec.ts",
    sample: { children: "Breadcrumb" },
  },
  {
    vue: "KozmosBreadcrumbSeparator",
    react: "BreadcrumbSeparator",
    stories: null,
    drawnIn: "parity/breadcrumb.parity.spec.ts",
    sample: {},
  },
  {
    vue: "KozmosBreadcrumbEllipsis",
    react: "BreadcrumbEllipsis",
    stories: null,
    drawnIn: "parity/breadcrumb.parity.spec.ts",
    sample: {},
  },
  {
    vue: "KozmosLink",
    react: "Link",
    stories: "components/Link/Link.stories.tsx",
    elsewhere: {
      ExternalInText: "parity/link.parity.spec.ts",
      ExternalRightToLeft: "parity/link.parity.spec.ts",
    },
  },
  {
    vue: "KozmosEmptyState",
    react: "EmptyState",
    stories: "components/EmptyState/EmptyState.stories.tsx",
    // Every story's icon and action are JSX, or it draws its own render.
    elsewhere: {
      Default: "parity/empty-state.parity.spec.ts",
      Compact: "parity/empty-state.parity.spec.ts",
      DownloadProgress: "parity/empty-state.parity.spec.ts",
      WithList: "parity/empty-state.parity.spec.ts",
      TitleLevel: "parity/empty-state.parity.spec.ts",
    },
    drawnIn: "parity/empty-state.parity.spec.ts",
    sample: {
      title: "No results found",
      description: "Nothing at this airport serves Korean food.",
      size: "compact",
      tone: "alert",
    },
  },
  {
    vue: "KozmosList",
    react: "List",
    stories: "components/List/List.stories.tsx",
    elsewhere: {
      // Each draws its rows with its own render; the checklist's and the
      // persona list's rows hold Kozmos parts (Tag, Button, Checkbox).
      Default: "parity/list.parity.spec.ts",
      Compact: "parity/list.parity.spec.ts",
      Checklist: "parity/list.parity.spec.ts",
      PersonaVisibility: "parity/list.parity.spec.ts",
      // GAP-357, decision 244: the step statuses.
      StepStatus: "parity/list.parity.spec.ts",
      StepStatusFailed: "parity/list.parity.spec.ts",
      AllStatuses: "parity/list.parity.spec.ts",
      // GAP-502: lists of words.
      Numbered: "parity/list.parity.spec.ts",
      NumberedFrom: "parity/list.parity.spec.ts",
      Bulleted: "parity/list.parity.spec.ts",
    },
    drawnIn: "parity/list.parity.spec.ts",
    sample: { density: "compact", children: "First item" },
  },
  {
    vue: "KozmosListItem",
    react: "ListItem",
    stories: null,
    drawnIn: "parity/list.parity.spec.ts",
    sample: { selected: true, children: "First item" },
  },
  {
    vue: "KozmosListItemStatus",
    react: "ListItemStatus",
    stories: null,
    drawnIn: "parity/list.parity.spec.ts",
    sample: { status: "inProgress" },
  },
  {
    vue: "KozmosDescriptionList",
    react: "DescriptionList",
    stories: "components/DescriptionList/DescriptionList.stories.tsx",
    elsewhere: {
      // Its items, with Badges and a yes and a no, drawn by its own render.
      Default: "parity/description-list.parity.spec.ts",
      LongValue: "parity/description-list.parity.spec.ts",
    },
    drawnIn: "parity/description-list.parity.spec.ts",
    sample: { layout: "row", children: "Unit" },
  },
  {
    vue: "KozmosDescriptionListItem",
    react: "DescriptionListItem",
    stories: null,
    drawnIn: "parity/description-list.parity.spec.ts",
    sample: { label: "Name", value: "Gate A12" },
  },
  {
    vue: "KozmosMetaStrip",
    react: "MetaStrip",
    stories: "components/MetaStrip/MetaStrip.stories.tsx",
    elsewhere: {
      // Each draws its tiles with its own render.
      Default: "parity/meta-strip.parity.spec.ts",
      WithVisibleLabels: "parity/meta-strip.parity.spec.ts",
      Overflowing: "parity/meta-strip.parity.spec.ts",
    },
    drawnIn: "parity/meta-strip.parity.spec.ts",
    sample: { "aria-label": "About this place", children: "12 min" },
  },
  {
    vue: "KozmosMetaStripItem",
    react: "MetaStripItem",
    stories: null,
    drawnIn: "parity/meta-strip.parity.spec.ts",
    sample: { label: "Distance", showLabel: true, children: "210 m" },
  },
  {
    vue: "KozmosTimeline",
    react: "Timeline",
    stories: "components/Timeline/Timeline.stories.tsx",
    elsewhere: {
      // Each draws its events with its own render.
      Detailed: "parity/timeline.parity.spec.ts",
      Basic: "parity/timeline.parity.spec.ts",
      Compact: "parity/timeline.parity.spec.ts",
      Default: "parity/timeline.parity.spec.ts",
    },
    drawnIn: "parity/timeline.parity.spec.ts",
    sample: { density: "compact", children: "Events" },
  },
  {
    vue: "KozmosTimelineItem",
    react: "TimelineItem",
    stories: null,
    drawnIn: "parity/timeline.parity.spec.ts",
    sample: { children: "Created" },
  },
  {
    vue: "KozmosTimelineTime",
    react: "TimelineTime",
    stories: null,
    drawnIn: "parity/timeline.parity.spec.ts",
    sample: { children: "09:00" },
  },
  {
    vue: "KozmosTimelineTitle",
    react: "TimelineTitle",
    stories: null,
    drawnIn: "parity/timeline.parity.spec.ts",
    sample: { children: "Created" },
  },
  {
    vue: "KozmosTimelineDescription",
    react: "TimelineDescription",
    stories: null,
    drawnIn: "parity/timeline.parity.spec.ts",
    sample: { children: "Initial event captured." },
  },
  {
    vue: "KozmosAlert",
    react: "Alert",
    stories: "components/Alert/Alert.stories.tsx",
    elsewhere: {
      // Each draws an icon, an AlertTitle and an AlertDescription with its
      // own render.
      Default: "parity/alert.parity.spec.ts",
      Destructive: "parity/alert.parity.spec.ts",
      Success: "parity/alert.parity.spec.ts",
      Warning: "parity/alert.parity.spec.ts",
      Info: "parity/alert.parity.spec.ts",
      WithoutTitle: "parity/alert.parity.spec.ts",
      LivenessAndTitle: "parity/alert.parity.spec.ts",
    },
    drawnIn: "parity/alert.parity.spec.ts",
    sample: { variant: "info", live: "polite", children: "Saved" },
  },
  {
    vue: "KozmosAlertTitle",
    react: "AlertTitle",
    stories: null,
    drawnIn: "parity/alert.parity.spec.ts",
    sample: { level: 3, children: "Heads up!" },
  },
  {
    vue: "KozmosAlertDescription",
    react: "AlertDescription",
    stories: null,
    drawnIn: "parity/alert.parity.spec.ts",
    sample: { children: "The venue closes at 18:00 today." },
  },
  {
    vue: "KozmosNotice",
    react: "Notice",
    stories: "components/Notice/Notice.stories.tsx",
    elsewhere: {
      // Its own render: three notices, one with a Button as its action.
      SuccessProgressAndDone: "parity/notice.parity.spec.ts",
      // A Button as its action, and as part of its summary.
      Emergency: "parity/notice.parity.spec.ts",
      SearchWithAi: "parity/notice.parity.spec.ts",
    },
    events: {
      "update:expanded": "parity/notice.parity.spec.ts",
      dismiss: "parity/notice.parity.spec.ts",
    },
  },
  {
    vue: "KozmosCounter",
    react: "Counter",
    stories: "components/Counter/Counter.stories.tsx",
    elsewhere: {
      // Its own render: the six emotions in a row.
      Emotions: "parity/counter.parity.spec.ts",
    },
  },
  {
    vue: "KozmosIconButton",
    react: "IconButton",
    stories: "components/IconButton/IconButton.stories.tsx",
    elsewhere: {
      // An Icon in its args, and the rest their own renders.
      Default: "parity/icon-button.parity.spec.ts",
      Variants: "parity/icon-button.parity.spec.ts",
      Sizes: "parity/icon-button.parity.spec.ts",
      Counter: "parity/icon-button.parity.spec.ts",
      Loading: "parity/icon-button.parity.spec.ts",
    },
    drawnIn: "parity/icon-button.parity.spec.ts",
    sample: { "aria-label": "Search", children: "Go", counter: 3 },
  },
  {
    vue: "KozmosCheckbox",
    react: "Checkbox",
    stories: "components/Checkbox/Checkbox.stories.tsx",
    events: {
      "update:checked": "parity/checkbox.parity.spec.ts",
    },
  },
  {
    vue: "KozmosRating",
    react: "Rating",
    stories: "components/Rating/Rating.stories.tsx",
    elsewhere: {
      // Their own renders: a held thumbs scale, and read-only rows.
      Thumbs: "parity/rating.parity.spec.ts",
      SmallThumbs: "parity/rating.parity.spec.ts",
      Small: "parity/rating.parity.spec.ts",
      ReadOnly: "parity/rating.parity.spec.ts",
      ReadOnlyHalves: "parity/rating.parity.spec.ts",
    },
    events: {
      "update:modelValue": "parity/rating.parity.spec.ts",
    },
  },
  {
    vue: "KozmosFieldWrapper",
    react: "FieldWrapper",
    stories: "components/FieldWrapper/FieldWrapper.stories.tsx",
    elsewhere: {
      Default: "parity/field-wrapper.parity.spec.ts",
      ValidationStates: "parity/field-wrapper.parity.spec.ts",
    },
    drawnIn: "parity/field-wrapper.parity.spec.ts",
    sample: { label: "Name", helperText: "Helper text", children: "Field" },
    events: {
      resetMixed: "parity/field-wrapper.parity.spec.ts",
    },
  },
  {
    vue: "KozmosInput",
    react: "Input",
    stories: "components/Input/Input.stories.tsx",
    elsewhere: {
      Default: "parity/input.parity.spec.ts",
      WithHelperText: "parity/input.parity.spec.ts",
      WithError: "parity/input.parity.spec.ts",
      ValidationStates: "parity/input.parity.spec.ts",
      Actions: "parity/input.parity.spec.ts",
      EditAction: "parity/input.parity.spec.ts",
      MixedValue: "parity/input.parity.spec.ts",
    },
    drawnIn: "parity/input.parity.spec.ts",
    sample: { label: "Name", placeholder: "Your name" },
    events: {
      "update:modelValue": "parity/input.parity.spec.ts",
      resetMixed: "parity/input.parity.spec.ts",
    },
  },
  {
    vue: "KozmosTextarea",
    react: "Textarea",
    stories: "components/Textarea/Textarea.stories.tsx",
    elsewhere: {
      Default: "parity/textarea.parity.spec.ts",
      WithError: "parity/textarea.parity.spec.ts",
      CharacterCount: "parity/textarea.parity.spec.ts",
    },
    drawnIn: "parity/textarea.parity.spec.ts",
    sample: { label: "Note", placeholder: "Tell us" },
    events: {
      "update:modelValue": "parity/textarea.parity.spec.ts",
    },
  },
  {
    vue: "KozmosPasswordInput",
    react: "PasswordInput",
    stories: "components/PasswordInput/PasswordInput.stories.tsx",
    elsewhere: {
      RightToLeft: "parity/password-input.parity.spec.ts",
    },
    events: {
      "update:visible": "parity/password-input.parity.spec.ts",
      "update:modelValue": "parity/password-input.parity.spec.ts",
    },
  },
  {
    vue: "KozmosNumberInput",
    react: "NumberInput",
    stories: "components/NumberInput/NumberInput.stories.tsx",
    elsewhere: {
      Default: "parity/number-input.parity.spec.ts",
      WithHelperText: "parity/number-input.parity.spec.ts",
      ValidationStates: "parity/number-input.parity.spec.ts",
      WithoutSteppers: "parity/number-input.parity.spec.ts",
      WithUnit: "parity/number-input.parity.spec.ts",
      WithUnitRightToLeft: "parity/number-input.parity.spec.ts",
      RightToLeft: "parity/number-input.parity.spec.ts",
      MixedValue: "parity/number-input.parity.spec.ts",
    },
    events: {
      "update:modelValue": "parity/number-input.parity.spec.ts",
      resetMixed: "parity/number-input.parity.spec.ts",
    },
  },
  {
    vue: "KozmosOTPInput",
    react: "OTPInput",
    stories: "components/OTPInput/OTPInput.stories.tsx",
    elsewhere: {
      Default: "parity/otpinput.parity.spec.ts",
      WithError: "parity/otpinput.parity.spec.ts",
      WithDefaultValue: "parity/otpinput.parity.spec.ts",
      ValidationStates: "parity/otpinput.parity.spec.ts",
    },
    drawnIn: "parity/otpinput.parity.spec.ts",
    sample: { label: "Code", length: 4 },
    events: {
      "update:modelValue": "parity/otpinput.parity.spec.ts",
    },
  },
  {
    vue: "KozmosSwitch",
    react: "Switch",
    stories: "components/Switch/Switch.stories.tsx",
    elsewhere: {
      // Each its own render, of one switch.
      Default: "parity/switch.parity.spec.ts",
      Checked: "parity/switch.parity.spec.ts",
      Disabled: "parity/switch.parity.spec.ts",
      Error: "parity/switch.parity.spec.ts",
      WithDescription: "parity/switch.parity.spec.ts",
      StateLabel: "parity/switch.parity.spec.ts",
    },
    drawnIn: "parity/switch.parity.spec.ts",
    sample: { label: "Airplane Mode" },
    events: {
      "update:checked": "parity/switch.parity.spec.ts",
      resetMixed: "parity/switch.parity.spec.ts",
    },
  },
  {
    vue: "KozmosRadioGroup",
    react: "RadioGroup",
    // React's RadioGroup and RadioGroupItem are one module, Radio.
    stories: "components/Radio/Radio.stories.tsx",
    elsewhere: {
      // Each its own render, of a group and its items.
      Default: "parity/radio.parity.spec.ts",
      Disabled: "parity/radio.parity.spec.ts",
      Error: "parity/radio.parity.spec.ts",
      WithDescription: "parity/radio.parity.spec.ts",
      Cards: "parity/radio.parity.spec.ts",
      Tiles: "parity/radio.parity.spec.ts",
    },
    drawnIn: "parity/radio.parity.spec.ts",
    sample: { "aria-label": "Level", defaultValue: "1" },
    events: {
      "update:modelValue": "parity/radio.parity.spec.ts",
      resetMixed: "parity/radio.parity.spec.ts",
    },
  },
  {
    vue: "KozmosRadioGroupItem",
    react: "RadioGroupItem",
    stories: null,
    drawnIn: "parity/radio.parity.spec.ts",
    within: "RadioGroup",
    sample: { value: "1", label: "Level 1" },
  },
  {
    vue: "KozmosSegmentedControl",
    react: "SegmentedControl",
    stories: "components/SegmentedControl/SegmentedControl.stories.tsx",
    elsewhere: {
      // The meta's `items` is a module constant the reader cannot read.
      Default: "parity/segmented-control.parity.spec.ts",
      FullWidth: "parity/segmented-control.parity.spec.ts",
      Error: "parity/segmented-control.parity.spec.ts",
      Disabled: "parity/segmented-control.parity.spec.ts",
    },
    drawnIn: "parity/segmented-control.parity.spec.ts",
    sample: {
      label: "Mode",
      defaultValue: "walk",
      items: [
        { value: "walk", label: "Walk" },
        { value: "drive", label: "Drive" },
      ],
    },
    events: {
      "update:modelValue": "parity/segmented-control.parity.spec.ts",
      resetMixed: "parity/segmented-control.parity.spec.ts",
    },
  },
  {
    vue: "KozmosSlider",
    react: "Slider",
    stories: "components/Slider/Slider.stories.tsx",
    elsewhere: {
      // Each its own render; WithReadout's formatValue is a function.
      Default: "parity/slider.parity.spec.ts",
      Range: "parity/slider.parity.spec.ts",
      WithReadout: "parity/slider.parity.spec.ts",
    },
    drawnIn: "parity/slider.parity.spec.ts",
    sample: { label: "Volume", defaultValue: [50] },
    events: {
      "update:modelValue": "parity/slider.parity.spec.ts",
      valueCommit: "parity/slider.parity.spec.ts",
    },
  },
  {
    vue: "KozmosListbox",
    react: "Listbox",
    stories: "components/Listbox/Listbox.stories.tsx",
    elsewhere: {
      Single: "parity/listbox.parity.spec.ts",
      Multiple: "parity/listbox.parity.spec.ts",
      Grouped: "parity/listbox.parity.spec.ts",
    },
    events: {
      "update:activeValue": "parity/listbox.parity.spec.ts",
      "update:modelValue": "parity/listbox.parity.spec.ts",
    },
  },
  {
    vue: "KozmosSelect",
    react: "Select",
    stories: "components/Select/Select.stories.tsx",
    // Every story draws the parts by hand: select.parity.spec.ts draws each
    // in both, closed in a server render and open, mounted.
    elsewhere: {
      Default: "parity/select.parity.spec.ts",
      WithScroll: "parity/select.parity.spec.ts",
      Disabled: "parity/select.parity.spec.ts",
      WithError: "parity/select.parity.spec.ts",
      OptionCounts: "parity/select.parity.spec.ts",
      OptionCountsOpen: "parity/select.parity.spec.ts",
      MixedValue: "parity/select.parity.spec.ts",
    },
    drawnIn: "parity/select.parity.spec.ts",
    // Open, so its list and items are drawn in the document, in the theme's
    // portal, where the attributes and listeners checks look for theirs.
    sample: { defaultOpen: true },
    events: {
      "update:open": "parity/select.parity.spec.ts",
      "update:modelValue": "parity/select.parity.spec.ts",
      resetMixed: "parity/select.parity.spec.ts",
    },
  },
  {
    vue: "KozmosSelectTrigger",
    react: "SelectTrigger",
    stories: null,
    drawnIn: "parity/select.parity.spec.ts",
    within: "Select",
    sample: { "aria-label": "Fruit" },
  },
  {
    vue: "KozmosSelectValue",
    react: "SelectValue",
    stories: null,
    drawnIn: "parity/select.parity.spec.ts",
    within: "Select",
    sample: {},
  },
  {
    vue: "KozmosSelectContent",
    react: "SelectContent",
    stories: null,
    drawnIn: "parity/select.parity.spec.ts",
    within: "Select",
    sample: {},
    events: {
      closeAutoFocus: "parity/select.parity.spec.ts",
      escapeKeyDown: "parity/select.parity.spec.ts",
      pointerDownOutside: "parity/select.parity.spec.ts",
    },
  },
  {
    vue: "KozmosSelectGroup",
    react: "SelectGroup",
    stories: null,
    drawnIn: "parity/select.parity.spec.ts",
    within: "SelectContent",
    sample: {},
  },
  {
    vue: "KozmosSelectLabel",
    react: "SelectLabel",
    stories: null,
    drawnIn: "parity/select.parity.spec.ts",
    // Radix's label names its group: drawn only inside one.
    within: "SelectGroup",
    sample: { children: "Fruits" },
  },
  {
    vue: "KozmosSelectItem",
    react: "SelectItem",
    stories: null,
    drawnIn: "parity/select.parity.spec.ts",
    within: "SelectContent",
    sample: { value: "apple", children: "Apple" },
  },
  {
    vue: "KozmosSelectSeparator",
    react: "SelectSeparator",
    stories: null,
    drawnIn: "parity/select.parity.spec.ts",
    within: "SelectContent",
    sample: {},
  },
  {
    vue: "KozmosSelectScrollUpButton",
    react: "SelectScrollUpButton",
    stories: null,
    drawnIn: "parity/select.parity.spec.ts",
    within: "SelectContent",
    // Drawn only while the list can scroll up, which a jsdom list cannot.
    unmarked: {
      why: "Radix and Reka draw the arrow only while the list can scroll, and nothing scrolls in jsdom",
      drawnIn: "parity/select.parity.spec.ts",
    },
    sample: {},
  },
  {
    vue: "KozmosSelectScrollDownButton",
    react: "SelectScrollDownButton",
    stories: null,
    drawnIn: "parity/select.parity.spec.ts",
    within: "SelectContent",
    unmarked: {
      why: "Radix and Reka draw the arrow only while the list can scroll, and nothing scrolls in jsdom",
      drawnIn: "parity/select.parity.spec.ts",
    },
    sample: {},
  },
  {
    vue: "KozmosCombobox",
    react: "Combobox",
    stories: "components/Combobox/Combobox.stories.tsx",
    elsewhere: {
      Default: "parity/combobox.parity.spec.ts",
      WithValidation: "parity/combobox.parity.spec.ts",
      Grouped: "parity/combobox.parity.spec.ts",
      MixedValue: "parity/combobox.parity.spec.ts",
    },
    drawnIn: "parity/combobox.parity.spec.ts",
    sample: {
      label: "View",
      options: [
        { value: "overview", label: "Overview" },
        { value: "details", label: "Details" },
      ],
    },
    events: {
      "update:inputValue": "parity/combobox.parity.spec.ts",
      "update:modelValue": "parity/combobox.parity.spec.ts",
      resetMixed: "parity/combobox.parity.spec.ts",
    },
  },
  {
    vue: "KozmosChip",
    react: "Chip",
    stories: "components/Chip/Chip.stories.tsx",
    elsewhere: {
      Default: "parity/chip.parity.spec.ts",
      Sizes: "parity/chip.parity.spec.ts",
      Variants: "parity/chip.parity.spec.ts",
      OneChoice: "parity/chip.parity.spec.ts",
      ConcentricEnds: "parity/chip.parity.spec.ts",
    },
    drawnIn: "parity/chip.parity.spec.ts",
    sample: { children: "Coffee" },
    events: {
      remove: "parity/chip.parity.spec.ts",
    },
  },
  {
    vue: "KozmosChipGroup",
    react: "ChipGroup",
    // React's Chip and ChipGroup are one module, Chip, and share its stories.
    stories: null,
    drawnIn: "parity/chip.parity.spec.ts",
    sample: {},
    events: {
      "update:modelValue": "parity/chip.parity.spec.ts",
    },
  },
  {
    vue: "KozmosMultiSelect",
    react: "MultiSelect",
    stories: "components/MultiSelect/MultiSelect.stories.tsx",
    elsewhere: {
      Default: "parity/multi-select.parity.spec.ts",
      WithSelectedValues: "parity/multi-select.parity.spec.ts",
      Grouped: "parity/multi-select.parity.spec.ts",
    },
    drawnIn: "parity/multi-select.parity.spec.ts",
    sample: {
      label: "Tools",
      options: [
        { value: "filters", label: "Filters" },
        { value: "layers", label: "Layers" },
      ],
      defaultValue: ["filters"],
    },
    events: {
      "update:searchValue": "parity/multi-select.parity.spec.ts",
      "update:modelValue": "parity/multi-select.parity.spec.ts",
      resetMixed: "parity/multi-select.parity.spec.ts",
    },
  },
  {
    vue: "KozmosChipInput",
    react: "ChipInput",
    stories: "components/ChipInput/ChipInput.stories.tsx",
    elsewhere: {
      Default: "parity/chip-input.parity.spec.ts",
    },
    drawnIn: "parity/chip-input.parity.spec.ts",
    sample: { label: "Keywords", defaultValue: ["coffee"] },
    events: {
      "update:modelValue": "parity/chip-input.parity.spec.ts",
      "update:inputValue": "parity/chip-input.parity.spec.ts",
    },
  },
  {
    vue: "KozmosDialog",
    react: "Dialog",
    stories: "components/Dialog/Dialog.stories.tsx",
    // Its story draws the parts by hand: dialog.parity.spec.ts draws it in
    // both, closed in a server render and open, mounted.
    elsewhere: {
      Default: "parity/dialog.parity.spec.ts",
      WithoutClose: "parity/dialog.parity.spec.ts",
      Statuses: "parity/dialog.parity.spec.ts",
      Warning: "parity/dialog.parity.spec.ts",
    },
    drawnIn: "parity/dialog.parity.spec.ts",
    // Open, so its content is drawn in the document, in the theme's portal,
    // where the attributes and listeners checks look for its parts'.
    sample: { defaultOpen: true },
    events: { "update:open": "parity/dialog.parity.spec.ts" },
  },
  {
    vue: "KozmosDialogTrigger",
    react: "DialogTrigger",
    stories: null,
    drawnIn: "parity/dialog.parity.spec.ts",
    within: "Dialog",
    sample: { children: "Edit Profile" },
  },
  {
    vue: "KozmosDialogContent",
    react: "DialogContent",
    stories: null,
    drawnIn: "parity/dialog.parity.spec.ts",
    within: "Dialog",
    sample: {},
    events: {
      openAutoFocus: "parity/dialog.parity.spec.ts",
      closeAutoFocus: "parity/dialog.parity.spec.ts",
      escapeKeyDown: "parity/dialog.parity.spec.ts",
      pointerDownOutside: "parity/dialog.parity.spec.ts",
      focusOutside: "parity/dialog.parity.spec.ts",
      interactOutside: "parity/dialog.parity.spec.ts",
    },
  },
  {
    vue: "KozmosDialogHeader",
    react: "DialogHeader",
    stories: null,
    drawnIn: "parity/dialog.parity.spec.ts",
    sample: { children: "Edit profile" },
  },
  {
    vue: "KozmosDialogFooter",
    react: "DialogFooter",
    stories: null,
    drawnIn: "parity/dialog.parity.spec.ts",
    sample: { children: "Save" },
  },
  {
    vue: "KozmosDialogTitle",
    react: "DialogTitle",
    stories: null,
    drawnIn: "parity/dialog.parity.spec.ts",
    within: "DialogContent",
    sample: { children: "Edit profile" },
  },
  {
    vue: "KozmosDialogDescription",
    react: "DialogDescription",
    stories: null,
    drawnIn: "parity/dialog.parity.spec.ts",
    within: "DialogContent",
    sample: { children: "Make changes." },
  },
  {
    vue: "KozmosDialogClose",
    react: "DialogClose",
    stories: null,
    drawnIn: "parity/dialog.parity.spec.ts",
    within: "DialogContent",
    sample: { children: "Cancel" },
  },
  {
    vue: "KozmosDrawer",
    react: "Drawer",
    stories: "components/Drawer/Drawer.stories.tsx",
    // Its stories draw the parts by hand: drawer.parity.spec.ts draws each
    // in both, closed in a server render and open, mounted.
    elsewhere: {
      Default: "parity/drawer.parity.spec.ts",
      Inline: "parity/drawer.parity.spec.ts",
    },
    drawnIn: "parity/drawer.parity.spec.ts",
    sample: { defaultOpen: true },
    events: { "update:open": "parity/drawer.parity.spec.ts" },
  },
  {
    vue: "KozmosDrawerTrigger",
    react: "DrawerTrigger",
    stories: null,
    drawnIn: "parity/drawer.parity.spec.ts",
    within: "Drawer",
    sample: { children: "Open drawer" },
  },
  {
    vue: "KozmosDrawerContent",
    react: "DrawerContent",
    stories: null,
    drawnIn: "parity/drawer.parity.spec.ts",
    within: "Drawer",
    sample: {},
    events: {
      openAutoFocus: "parity/drawer.parity.spec.ts",
      closeAutoFocus: "parity/drawer.parity.spec.ts",
      escapeKeyDown: "parity/drawer.parity.spec.ts",
      pointerDownOutside: "parity/drawer.parity.spec.ts",
      focusOutside: "parity/drawer.parity.spec.ts",
      interactOutside: "parity/drawer.parity.spec.ts",
    },
  },
  {
    vue: "KozmosDrawerHeader",
    react: "DrawerHeader",
    stories: null,
    drawnIn: "parity/drawer.parity.spec.ts",
    sample: { children: "Manage" },
  },
  {
    vue: "KozmosDrawerFooter",
    react: "DrawerFooter",
    stories: null,
    drawnIn: "parity/drawer.parity.spec.ts",
    sample: { children: "Save" },
  },
  {
    vue: "KozmosDrawerTitle",
    react: "DrawerTitle",
    stories: null,
    drawnIn: "parity/drawer.parity.spec.ts",
    within: "DrawerContent",
    sample: { children: "Manage" },
  },
  {
    vue: "KozmosDrawerDescription",
    react: "DrawerDescription",
    stories: null,
    drawnIn: "parity/drawer.parity.spec.ts",
    within: "DrawerContent",
    sample: { children: "Review." },
  },
  {
    vue: "KozmosDrawerClose",
    react: "DrawerClose",
    stories: null,
    drawnIn: "parity/drawer.parity.spec.ts",
    within: "DrawerContent",
    sample: { children: "Cancel" },
  },
  {
    vue: "KozmosBottomSheet",
    react: "BottomSheet",
    stories: "components/BottomSheet/BottomSheet.stories.tsx",
    // Its story draws the parts by hand: drawer.parity.spec.ts draws it in
    // both, closed in a server render and open, mounted.
    elsewhere: { Default: "parity/drawer.parity.spec.ts" },
    drawnIn: "parity/drawer.parity.spec.ts",
    sample: { defaultOpen: true },
    events: { "update:open": "parity/drawer.parity.spec.ts" },
  },
  {
    vue: "KozmosBottomSheetTrigger",
    react: "BottomSheetTrigger",
    stories: null,
    drawnIn: "parity/drawer.parity.spec.ts",
    within: "BottomSheet",
    sample: { children: "Open" },
  },
  {
    vue: "KozmosBottomSheetContent",
    react: "BottomSheetContent",
    stories: null,
    drawnIn: "parity/drawer.parity.spec.ts",
    within: "BottomSheet",
    sample: {},
    events: {
      openAutoFocus: "parity/drawer.parity.spec.ts",
      closeAutoFocus: "parity/drawer.parity.spec.ts",
      escapeKeyDown: "parity/drawer.parity.spec.ts",
      pointerDownOutside: "parity/drawer.parity.spec.ts",
      focusOutside: "parity/drawer.parity.spec.ts",
      interactOutside: "parity/drawer.parity.spec.ts",
    },
  },
  {
    vue: "KozmosBottomSheetHeader",
    react: "BottomSheetHeader",
    stories: null,
    drawnIn: "parity/drawer.parity.spec.ts",
    sample: { children: "Edit" },
  },
  {
    vue: "KozmosBottomSheetFooter",
    react: "BottomSheetFooter",
    stories: null,
    drawnIn: "parity/drawer.parity.spec.ts",
    sample: { children: "Save" },
  },
  {
    vue: "KozmosBottomSheetTitle",
    react: "BottomSheetTitle",
    stories: null,
    drawnIn: "parity/drawer.parity.spec.ts",
    within: "BottomSheetContent",
    sample: { children: "Edit" },
  },
  {
    vue: "KozmosBottomSheetDescription",
    react: "BottomSheetDescription",
    stories: null,
    drawnIn: "parity/drawer.parity.spec.ts",
    within: "BottomSheetContent",
    sample: { children: "Make changes." },
  },
  {
    vue: "KozmosBottomSheetClose",
    react: "BottomSheetClose",
    stories: null,
    drawnIn: "parity/drawer.parity.spec.ts",
    within: "BottomSheetContent",
    sample: { children: "Cancel" },
  },
  {
    vue: "KozmosQRCode",
    react: "QRCode",
    stories: "components/QRCode/QRCode.stories.tsx",
    elsewhere: {
      Sizes: "parity/qrcode.parity.spec.ts",
      ErrorCorrection: "parity/qrcode.parity.spec.ts",
    },
  },
  {
    vue: "KozmosScanCard",
    react: "ScanCard",
    stories: "components/ScanCard/ScanCard.stories.tsx",
    elsewhere: {
      Default: "parity/scan-card.parity.spec.ts",
      Vertical: "parity/scan-card.parity.spec.ts",
    },
    drawnIn: "parity/scan-card.parity.spec.ts",
    sample: { title: "Take it with you", children: "The code" },
  },
  {
    vue: "KozmosScannerViewfinder",
    react: "ScannerViewfinder",
    stories: "components/ScannerViewfinder/ScannerViewfinder.stories.tsx",
    elsewhere: {
      Default: "parity/scanner-viewfinder.parity.spec.ts",
      Detected: "parity/scanner-viewfinder.parity.spec.ts",
    },
    drawnIn: "parity/scanner-viewfinder.parity.spec.ts",
    sample: {
      title: "Scan a code",
      closeLabel: "Close",
      hint: "Point at a code.",
    },
    events: { close: "parity/scanner-viewfinder.parity.spec.ts" },
  },
  {
    vue: "KozmosCameraViewfinder",
    react: "CameraViewfinder",
    stories: "components/CameraViewfinder/CameraViewfinder.stories.tsx",
    elsewhere: {
      Default: "parity/camera-viewfinder.parity.spec.ts",
      Busy: "parity/camera-viewfinder.parity.spec.ts",
    },
    drawnIn: "parity/camera-viewfinder.parity.spec.ts",
    sample: {
      title: "A photo",
      closeLabel: "Close",
      hint: "Frame it.",
      shutterLabel: "Take the photo",
    },
    events: {
      close: "parity/camera-viewfinder.parity.spec.ts",
      shutter: "parity/camera-viewfinder.parity.spec.ts",
    },
  },
  {
    vue: "KozmosPopover",
    react: "Popover",
    stories: "components/Popover/Popover.stories.tsx",
    // Its stories draw the parts by hand: popover.parity.spec.ts draws them
    // in both, closed in a server render and open, mounted.
    elsewhere: {
      Default: "parity/popover.parity.spec.ts",
      AnchoredToAControl: "parity/popover.parity.spec.ts",
      AnchoredToARect: "parity/popover.parity.spec.ts",
    },
    drawnIn: "parity/popover.parity.spec.ts",
    sample: { defaultOpen: true },
    events: { "update:open": "parity/popover.parity.spec.ts" },
  },
  {
    vue: "KozmosPopoverTrigger",
    react: "PopoverTrigger",
    stories: null,
    drawnIn: "parity/popover.parity.spec.ts",
    within: "Popover",
    sample: { children: "Open popover" },
  },
  {
    vue: "KozmosPopoverAnchor",
    react: "PopoverAnchor",
    stories: null,
    drawnIn: "parity/popover.parity.spec.ts",
    within: "Popover",
    sample: { children: "Add desk" },
  },
  {
    vue: "KozmosPopoverContent",
    react: "PopoverContent",
    stories: null,
    drawnIn: "parity/popover.parity.spec.ts",
    within: "Popover",
    sample: {},
    events: {
      openAutoFocus: "parity/popover.parity.spec.ts",
      closeAutoFocus: "parity/popover.parity.spec.ts",
      escapeKeyDown: "parity/popover.parity.spec.ts",
      pointerDownOutside: "parity/popover.parity.spec.ts",
      focusOutside: "parity/popover.parity.spec.ts",
      interactOutside: "parity/popover.parity.spec.ts",
    },
  },
  {
    vue: "KozmosPopoverArrow",
    react: "PopoverArrow",
    stories: null,
    drawnIn: "parity/popover.parity.spec.ts",
    within: "PopoverContent",
    sample: {},
  },
  {
    vue: "KozmosAnchoredPopover",
    // Vue's own (GAP-190): React's Popover, a PopoverAnchor on `anchor` and
    // a PopoverContent in one part, as the bridge's was. It takes what the
    // content takes, and the root's open state and `anchor` beside it
    // (contract/exceptions.ts); the attribute checks draw React's content in
    // an open Popover beside it.
    react: "PopoverContent",
    stories: null,
    drawnIn: "parity/popover.parity.spec.ts",
    within: "Popover",
    sample: { open: true },
    events: {
      "update:open": "parity/popover.parity.spec.ts",
      openAutoFocus: "parity/popover.parity.spec.ts",
      closeAutoFocus: "parity/popover.parity.spec.ts",
      escapeKeyDown: "parity/popover.parity.spec.ts",
      pointerDownOutside: "parity/popover.parity.spec.ts",
      focusOutside: "parity/popover.parity.spec.ts",
      interactOutside: "parity/popover.parity.spec.ts",
    },
  },
  {
    vue: "KozmosTooltip",
    react: "Tooltip",
    stories: "components/Tooltip/Tooltip.stories.tsx",
    // Its story draws the parts by hand: tooltip.parity.spec.ts draws it in
    // both, closed in a server render and open, mounted.
    elsewhere: { Default: "parity/tooltip.parity.spec.ts" },
    drawnIn: "parity/tooltip.parity.spec.ts",
    within: "TooltipProvider",
    sample: { open: true },
    events: { "update:open": "parity/tooltip.parity.spec.ts" },
  },
  {
    vue: "KozmosTooltipProvider",
    react: "TooltipProvider",
    stories: null,
    drawnIn: "parity/tooltip.parity.spec.ts",
    sample: {},
  },
  {
    vue: "KozmosTooltipTrigger",
    react: "TooltipTrigger",
    stories: null,
    drawnIn: "parity/tooltip.parity.spec.ts",
    within: "Tooltip",
    sample: { children: "Hover me" },
  },
  {
    vue: "KozmosTooltipContent",
    react: "TooltipContent",
    stories: null,
    drawnIn: "parity/tooltip.parity.spec.ts",
    within: "Tooltip",
    sample: { children: "Add to library" },
    events: {
      escapeKeyDown: "parity/tooltip.parity.spec.ts",
      pointerDownOutside: "parity/tooltip.parity.spec.ts",
    },
  },
  {
    vue: "KozmosMenu",
    react: "Menu",
    stories: "components/Menu/Menu.stories.tsx",
    // Every story draws the parts by hand: menu.parity.spec.ts draws each in
    // both, closed in a server render and open, mounted.
    elsewhere: {
      Default: "parity/menu.parity.spec.ts",
      ExternalItem: "parity/menu.parity.spec.ts",
      ExternalItemOpen: "parity/menu.parity.spec.ts",
    },
    drawnIn: "parity/menu.parity.spec.ts",
    // Open, so its panel and rows are drawn in the document, in the theme's
    // portal, where the attributes and listeners checks look for theirs.
    sample: { defaultOpen: true },
    events: {
      "update:open": "parity/menu.parity.spec.ts",
    },
  },
  {
    vue: "KozmosMenuTrigger",
    react: "MenuTrigger",
    stories: null,
    drawnIn: "parity/menu.parity.spec.ts",
    within: "Menu",
    sample: { children: "Open" },
  },
  {
    vue: "KozmosMenuContent",
    react: "MenuContent",
    stories: null,
    drawnIn: "parity/menu.parity.spec.ts",
    within: "Menu",
    sample: {},
    events: {
      closeAutoFocus: "parity/menu.parity.spec.ts",
      escapeKeyDown: "parity/menu.parity.spec.ts",
      pointerDownOutside: "parity/menu.parity.spec.ts",
      focusOutside: "parity/menu.parity.spec.ts",
      interactOutside: "parity/menu.parity.spec.ts",
    },
  },
  {
    vue: "KozmosMenuPortal",
    react: "MenuPortal",
    stories: null,
    drawnIn: "parity/menu.parity.spec.ts",
    within: "Menu",
    unmarked: {
      why: "the portal draws no element of its own, only what is put in it, in the theme's portal",
      drawnIn: "parity/menu.parity.spec.ts",
    },
    // Nothing put in it: Radix's Slot (1.3) throws for words, where a
    // portal takes one element, its content.
    sample: {},
  },
  {
    vue: "KozmosMenuItem",
    react: "MenuItem",
    stories: null,
    drawnIn: "parity/menu.parity.spec.ts",
    within: "MenuContent",
    sample: { children: "Rename" },
    events: {
      select: "parity/menu.parity.spec.ts",
    },
  },
  {
    vue: "KozmosMenuCheckboxItem",
    react: "MenuCheckboxItem",
    stories: null,
    drawnIn: "parity/menu.parity.spec.ts",
    within: "MenuContent",
    sample: { children: "Show grid" },
    events: {
      "update:checked": "parity/menu.parity.spec.ts",
      select: "parity/menu.parity.spec.ts",
    },
  },
  {
    vue: "KozmosMenuRadioGroup",
    react: "MenuRadioGroup",
    stories: null,
    drawnIn: "parity/menu.parity.spec.ts",
    within: "MenuContent",
    sample: {},
    events: {
      "update:modelValue": "parity/menu.parity.spec.ts",
    },
  },
  {
    vue: "KozmosMenuRadioItem",
    react: "MenuRadioItem",
    stories: null,
    drawnIn: "parity/menu.parity.spec.ts",
    within: "MenuRadioGroup",
    sample: { value: "list", children: "List" },
    events: {
      select: "parity/menu.parity.spec.ts",
    },
  },
  {
    vue: "KozmosMenuGroup",
    react: "MenuGroup",
    stories: null,
    drawnIn: "parity/menu.parity.spec.ts",
    within: "MenuContent",
    sample: {},
  },
  {
    vue: "KozmosMenuLabel",
    react: "MenuLabel",
    stories: null,
    drawnIn: "parity/menu.parity.spec.ts",
    within: "MenuContent",
    sample: { children: "Account" },
  },
  {
    vue: "KozmosMenuSeparator",
    react: "MenuSeparator",
    stories: null,
    drawnIn: "parity/menu.parity.spec.ts",
    within: "MenuContent",
    sample: {},
  },
  {
    vue: "KozmosMenuShortcut",
    react: "MenuShortcut",
    stories: null,
    drawnIn: "parity/menu.parity.spec.ts",
    sample: { children: "⌘K" },
  },
  {
    vue: "KozmosMenuSub",
    react: "MenuSub",
    stories: null,
    drawnIn: "parity/menu.parity.spec.ts",
    within: "MenuContent",
    unmarked: {
      why: "a submenu draws no element of its own",
      drawnIn: "parity/menu.parity.spec.ts",
    },
    sample: {},
    events: {
      "update:open": "parity/menu.parity.spec.ts",
    },
  },
  {
    vue: "KozmosMenuSubTrigger",
    react: "MenuSubTrigger",
    stories: null,
    drawnIn: "parity/menu.parity.spec.ts",
    within: "MenuSub",
    sample: { children: "More" },
  },
  {
    vue: "KozmosMenuSubContent",
    react: "MenuSubContent",
    stories: null,
    drawnIn: "parity/menu.parity.spec.ts",
    within: "MenuSub",
    unmarked: {
      why: "a submenu's panel is drawn once its row opens it, and Radix's and Reka's close one asked to start open as its menu opens: the spec opens it from its row",
      drawnIn: "parity/menu.parity.spec.ts",
    },
    sample: {},
    events: {
      escapeKeyDown: "parity/menu.parity.spec.ts",
      pointerDownOutside: "parity/menu.parity.spec.ts",
      focusOutside: "parity/menu.parity.spec.ts",
      interactOutside: "parity/menu.parity.spec.ts",
    },
  },
  {
    vue: "KozmosContextMenu",
    react: "ContextMenu",
    stories: "components/ContextMenu/ContextMenu.stories.tsx",
    elsewhere: {
      Default: "parity/context-menu.parity.spec.ts",
      Open: "parity/context-menu.parity.spec.ts",
      WithHeader: "parity/context-menu-header.parity.spec.ts",
    },
    drawnIn: "parity/context-menu.parity.spec.ts",
    sample: {},
    events: {
      "update:open": "parity/context-menu.parity.spec.ts",
    },
  },
  {
    vue: "KozmosContextMenuTrigger",
    react: "ContextMenuTrigger",
    stories: null,
    drawnIn: "parity/context-menu.parity.spec.ts",
    within: "ContextMenu",
    sample: { children: "Open" },
  },
  {
    vue: "KozmosContextMenuContent",
    react: "ContextMenuContent",
    stories: null,
    drawnIn: "parity/context-menu.parity.spec.ts",
    within: "ContextMenu",
    unmarked: {
      why: "a context menu opens only where it is asked for (a right click, a long press, its key), which no args can do: the spec opens it and draws each part in both",
      drawnIn: "parity/context-menu.parity.spec.ts",
    },
    sample: {},
    events: {
      closeAutoFocus: "parity/context-menu.parity.spec.ts",
      escapeKeyDown: "parity/context-menu.parity.spec.ts",
      pointerDownOutside: "parity/context-menu.parity.spec.ts",
      focusOutside: "parity/context-menu.parity.spec.ts",
      interactOutside: "parity/context-menu.parity.spec.ts",
    },
  },
  {
    vue: "KozmosContextMenuPortal",
    react: "ContextMenuPortal",
    stories: null,
    drawnIn: "parity/context-menu.parity.spec.ts",
    within: "ContextMenu",
    unmarked: {
      why: "a context menu opens only where it is asked for (a right click, a long press, its key), which no args can do: the spec opens it and draws each part in both",
      drawnIn: "parity/context-menu.parity.spec.ts",
    },
    // Nothing put in it: Radix's Slot (1.3) throws for words, where a
    // portal takes one element, its content.
    sample: {},
  },
  {
    vue: "KozmosContextMenuItem",
    react: "ContextMenuItem",
    stories: null,
    drawnIn: "parity/context-menu.parity.spec.ts",
    within: "ContextMenuContent",
    unmarked: {
      why: "a context menu opens only where it is asked for (a right click, a long press, its key), which no args can do: the spec opens it and draws each part in both",
      drawnIn: "parity/context-menu.parity.spec.ts",
    },
    sample: { children: "Rename" },
    events: {
      select: "parity/context-menu.parity.spec.ts",
    },
  },
  {
    vue: "KozmosContextMenuCheckboxItem",
    react: "ContextMenuCheckboxItem",
    stories: null,
    drawnIn: "parity/context-menu.parity.spec.ts",
    within: "ContextMenuContent",
    unmarked: {
      why: "a context menu opens only where it is asked for (a right click, a long press, its key), which no args can do: the spec opens it and draws each part in both",
      drawnIn: "parity/context-menu.parity.spec.ts",
    },
    sample: { children: "Show grid" },
    events: {
      "update:checked": "parity/context-menu.parity.spec.ts",
      select: "parity/context-menu.parity.spec.ts",
    },
  },
  {
    vue: "KozmosContextMenuRadioGroup",
    react: "ContextMenuRadioGroup",
    stories: null,
    drawnIn: "parity/context-menu.parity.spec.ts",
    within: "ContextMenuContent",
    unmarked: {
      why: "a context menu opens only where it is asked for (a right click, a long press, its key), which no args can do: the spec opens it and draws each part in both",
      drawnIn: "parity/context-menu.parity.spec.ts",
    },
    sample: {},
    events: {
      "update:modelValue": "parity/context-menu.parity.spec.ts",
    },
  },
  {
    vue: "KozmosContextMenuRadioItem",
    react: "ContextMenuRadioItem",
    stories: null,
    drawnIn: "parity/context-menu.parity.spec.ts",
    within: "ContextMenuRadioGroup",
    unmarked: {
      why: "a context menu opens only where it is asked for (a right click, a long press, its key), which no args can do: the spec opens it and draws each part in both",
      drawnIn: "parity/context-menu.parity.spec.ts",
    },
    sample: { value: "list", children: "List" },
    events: {
      select: "parity/context-menu.parity.spec.ts",
    },
  },
  {
    vue: "KozmosContextMenuGroup",
    react: "ContextMenuGroup",
    stories: null,
    drawnIn: "parity/context-menu.parity.spec.ts",
    within: "ContextMenuContent",
    unmarked: {
      why: "a context menu opens only where it is asked for (a right click, a long press, its key), which no args can do: the spec opens it and draws each part in both",
      drawnIn: "parity/context-menu.parity.spec.ts",
    },
    sample: {},
  },
  {
    vue: "KozmosContextMenuLabel",
    react: "ContextMenuLabel",
    stories: null,
    drawnIn: "parity/context-menu.parity.spec.ts",
    within: "ContextMenuContent",
    unmarked: {
      why: "a context menu opens only where it is asked for (a right click, a long press, its key), which no args can do: the spec opens it and draws each part in both",
      drawnIn: "parity/context-menu.parity.spec.ts",
    },
    sample: { children: "Account" },
  },
  {
    vue: "KozmosContextMenuSeparator",
    react: "ContextMenuSeparator",
    stories: null,
    drawnIn: "parity/context-menu.parity.spec.ts",
    within: "ContextMenuContent",
    unmarked: {
      why: "a context menu opens only where it is asked for (a right click, a long press, its key), which no args can do: the spec opens it and draws each part in both",
      drawnIn: "parity/context-menu.parity.spec.ts",
    },
    sample: {},
  },
  {
    vue: "KozmosContextMenuShortcut",
    react: "ContextMenuShortcut",
    stories: null,
    drawnIn: "parity/context-menu.parity.spec.ts",
    sample: { children: "⌘K" },
  },
  {
    vue: "KozmosContextMenuSub",
    react: "ContextMenuSub",
    stories: null,
    drawnIn: "parity/context-menu.parity.spec.ts",
    within: "ContextMenuContent",
    unmarked: {
      why: "a context menu opens only where it is asked for (a right click, a long press, its key), which no args can do: the spec opens it and draws each part in both",
      drawnIn: "parity/context-menu.parity.spec.ts",
    },
    sample: {},
    events: {
      "update:open": "parity/context-menu.parity.spec.ts",
    },
  },
  {
    vue: "KozmosContextMenuSubTrigger",
    react: "ContextMenuSubTrigger",
    stories: null,
    drawnIn: "parity/context-menu.parity.spec.ts",
    within: "ContextMenuSub",
    unmarked: {
      why: "a context menu opens only where it is asked for (a right click, a long press, its key), which no args can do: the spec opens it and draws each part in both",
      drawnIn: "parity/context-menu.parity.spec.ts",
    },
    sample: { children: "More" },
  },
  {
    vue: "KozmosContextMenuSubContent",
    react: "ContextMenuSubContent",
    stories: null,
    drawnIn: "parity/context-menu.parity.spec.ts",
    within: "ContextMenuSub",
    unmarked: {
      why: "a context menu opens only where it is asked for (a right click, a long press, its key), which no args can do: the spec opens it and draws each part in both",
      drawnIn: "parity/context-menu.parity.spec.ts",
    },
    sample: {},
    events: {
      escapeKeyDown: "parity/context-menu.parity.spec.ts",
      pointerDownOutside: "parity/context-menu.parity.spec.ts",
      focusOutside: "parity/context-menu.parity.spec.ts",
      interactOutside: "parity/context-menu.parity.spec.ts",
    },
  },
  {
    vue: "KozmosSplitButton",
    react: "SplitButton",
    stories: "components/SplitButton/SplitButton.stories.tsx",
    // Its items' onClick are functions, which the reader cannot read:
    // split-button.parity.spec.ts draws the story in both, closed and open.
    elsewhere: {
      Default: "parity/split-button.parity.spec.ts",
      Variants: "parity/split-button.parity.spec.ts",
    },
    drawnIn: "parity/split-button.parity.spec.ts",
    sample: { children: "Save", menuLabel: "More options" },
    events: {
      mainClick: "parity/split-button.parity.spec.ts",
    },
  },
  {
    vue: "KozmosSearch",
    react: "Search",
    stories: "components/Search/Search.stories.tsx",
    // Each its own render: search.parity.spec.ts draws them in both.
    elsewhere: {
      Default: "parity/search.parity.spec.ts",
      Clearable: "parity/search.parity.spec.ts",
    },
    drawnIn: "parity/search.parity.spec.ts",
    sample: { label: "Find a place", placeholder: "Search..." },
    events: {
      "update:modelValue": "parity/search.parity.spec.ts",
      clear: "parity/search.parity.spec.ts",
    },
  },
  {
    vue: "KozmosBackdrop",
    react: "Backdrop",
    stories: "components/Backdrop/Backdrop.stories.tsx",
    elsewhere: {
      Default: "parity/backdrop.parity.spec.ts",
      Target: "parity/backdrop.parity.spec.ts",
      TargetList: "parity/backdrop.parity.spec.ts",
      MovingTarget: "parity/backdrop.parity.spec.ts",
    },
    drawnIn: "parity/backdrop.parity.spec.ts",
    // Inline, so it is drawn in place, where an app's attributes are seen.
    sample: { placement: "inline" },
  },
  {
    vue: "KozmosTreeSelect",
    react: "TreeSelect",
    stories: "components/TreeSelect/TreeSelect.stories.tsx",
    elsewhere: {
      Default: "parity/tree-select.parity.spec.ts",
      WithValue: "parity/tree-select.parity.spec.ts",
      LongPath: "parity/tree-select.parity.spec.ts",
      Open: "parity/tree-select.parity.spec.ts",
      LeavesOnly: "parity/tree-select.parity.spec.ts",
      States: "parity/tree-select.parity.spec.ts",
      RightToLeft: "parity/tree-select.parity.spec.ts",
    },
    drawnIn: "parity/tree-select.parity.spec.ts",
    sample: { label: "Type", data: [{ id: "a", name: "A" }] },
    events: {
      "update:modelValue": "parity/tree-select.parity.spec.ts",
      "update:open": "parity/tree-select.parity.spec.ts",
    },
  },
  {
    vue: "KozmosHotspot",
    react: "Hotspot",
    stories: "components/Hotspot/Hotspot.stories.tsx",
    elsewhere: {
      Default: "parity/hotspot.parity.spec.ts",
      InATour: "parity/hotspot.parity.spec.ts",
      RightToLeft: "parity/hotspot.parity.spec.ts",
    },
    // In the theme's portal, where an app's attributes are seen mounted.
    drawnIn: "parity/hotspot.parity.spec.ts",
    sample: { target: { top: 0, left: 0, width: 0, height: 0 } },
  },
  {
    vue: "KozmosInactivityPrompt",
    react: "InactivityPrompt",
    stories: "components/InactivityPrompt/InactivityPrompt.stories.tsx",
    elsewhere: {
      Default: "parity/inactivity-prompt.parity.spec.ts",
      OnARoute: "parity/inactivity-prompt.parity.spec.ts",
    },
    drawnIn: "parity/inactivity-prompt.parity.spec.ts",
    sample: { after: 0 },
    events: {
      startOver: "parity/inactivity-prompt.parity.spec.ts",
      keep: "parity/inactivity-prompt.parity.spec.ts",
    },
  },
  {
    vue: "KozmosOnScreenKeyboard",
    react: "OnScreenKeyboard",
    stories: "components/OnScreenKeyboard/OnScreenKeyboard.stories.tsx",
    elsewhere: {
      Default: "parity/on-screen-keyboard.parity.spec.ts",
      OneAlphabet: "parity/on-screen-keyboard.parity.spec.ts",
      RightToLeft: "parity/on-screen-keyboard.parity.spec.ts",
    },
    drawnIn: "parity/on-screen-keyboard.parity.spec.ts",
    sample: { target: null },
    events: {
      "update:layout": "parity/on-screen-keyboard.parity.spec.ts",
    },
  },
  {
    vue: "KozmosTourStep",
    react: "TourStep",
    stories: "components/TourStep/TourStep.stories.tsx",
    elsewhere: {
      Default: "parity/tour-step.parity.spec.ts",
      Welcome: "parity/tour-step.parity.spec.ts",
      Step: "parity/tour-step.parity.spec.ts",
      DoStep: "parity/tour-step.parity.spec.ts",
      LastStep: "parity/tour-step.parity.spec.ts",
      Warning: "parity/tour-step.parity.spec.ts",
      NoTarget: "parity/tour-step.parity.spec.ts",
      Ending: "parity/tour-step.parity.spec.ts",
      WithContent: "parity/tour-step.parity.spec.ts",
      Coachmark: "parity/tour-step.parity.spec.ts",
      RightToLeft: "parity/tour-step.parity.spec.ts",
    },
    drawnIn: "parity/tour-step.parity.spec.ts",
    // Open, with what follows its instruction: its card takes the app's
    // attributes, in the theme's portal.
    sample: { children: "Each site holds its buildings." },
    events: {
      back: "parity/tour-step.parity.spec.ts",
      next: "parity/tour-step.parity.spec.ts",
      secondary: "parity/tour-step.parity.spec.ts",
      dismiss: "parity/tour-step.parity.spec.ts",
      close: "parity/tour-step.parity.spec.ts",
      interactOutside: "parity/tour-step.parity.spec.ts",
    },
  },
  {
    vue: "KozmosToast",
    react: "Toast",
    stories: "components/Toast/Toast.stories.tsx",
    // Its stories draw the parts by hand, and toast() with a Toaster:
    // toast.parity.spec.ts draws each in both, mounted.
    elsewhere: {
      Default: "parity/toast.parity.spec.ts",
      Open: "parity/toast.parity.spec.ts",
      CloseAlwaysVisible: "parity/toast.parity.spec.ts",
      FromACall: "parity/toast.parity.spec.ts",
      Tones: "parity/toast.parity.spec.ts",
    },
    drawnIn: "parity/toast.parity.spec.ts",
    within: "ToastProvider",
    sample: { children: "Saved" },
    // A toast is drawn in its provider's viewport, and the attribute checks
    // draw it in a provider alone, which has none: drawn in neither.
    unmarked: {
      why: "a toast is drawn in its provider's viewport, and a provider with no viewport draws it nowhere, in both",
      drawnIn: "parity/toast.parity.spec.ts",
    },
    events: {
      "update:open": "parity/toast.parity.spec.ts",
      pause: "parity/toast.parity.spec.ts",
      escapeKeyDown: "parity/toast.parity.spec.ts",
      resume: "parity/toast.parity.spec.ts",
      swipeStart: "parity/toast.parity.spec.ts",
      swipeMove: "parity/toast.parity.spec.ts",
      swipeCancel: "parity/toast.parity.spec.ts",
      swipeEnd: "parity/toast.parity.spec.ts",
    },
  },
  {
    vue: "KozmosToastProvider",
    react: "ToastProvider",
    stories: null,
    drawnIn: "parity/toast.parity.spec.ts",
    sample: { children: "Notified" },
  },
  {
    vue: "KozmosToastViewport",
    react: "ToastViewport",
    stories: null,
    drawnIn: "parity/toast.parity.spec.ts",
    within: "ToastProvider",
    sample: {},
  },
  {
    vue: "KozmosToastTitle",
    react: "ToastTitle",
    stories: null,
    drawnIn: "parity/toast.parity.spec.ts",
    sample: { children: "Scheduled: Catch up" },
  },
  {
    vue: "KozmosToastDescription",
    react: "ToastDescription",
    stories: null,
    drawnIn: "parity/toast.parity.spec.ts",
    sample: { children: "Friday, February 10, 2023 at 5:57 PM" },
  },
  {
    vue: "KozmosToastAction",
    react: "ToastAction",
    stories: null,
    drawnIn: "parity/toast.parity.spec.ts",
    sample: { altText: "Goto schedule", children: "Undo" },
  },
  {
    vue: "KozmosToastClose",
    react: "ToastClose",
    stories: null,
    drawnIn: "parity/toast.parity.spec.ts",
    sample: {},
  },
  {
    vue: "KozmosToaster",
    react: "Toaster",
    stories: null,
    drawnIn: "parity/toast.parity.spec.ts",
    sample: {},
  },
  {
    vue: "KozmosToggleButton",
    react: "ToggleButton",
    stories: "components/ToggleButton/ToggleButton.stories.tsx",
    // Their label is the bold mark, JSX: toggle-button.parity.spec.ts
    // draws each in both.
    elsewhere: {
      Default: "parity/toggle-button.parity.spec.ts",
      On: "parity/toggle-button.parity.spec.ts",
      InTooltip: "parity/toggle-button.parity.spec.ts",
    },
    drawnIn: "parity/toggle-button.parity.spec.ts",
    sample: { "aria-label": "Toggle bold", children: "B" },
    events: {
      "update:pressed": "parity/toggle-button.parity.spec.ts",
      resetMixed: "parity/toggle-button.parity.spec.ts",
    },
  },
  {
    vue: "KozmosScrollArea",
    react: "ScrollArea",
    stories: "components/ScrollArea/ScrollArea.stories.tsx",
    elsewhere: {
      HorizontalQuickAccess: "parity/scroll-area.parity.spec.ts",
      VerticalContent: "parity/scroll-area.parity.spec.ts",
    },
    drawnIn: "parity/scroll-area.parity.spec.ts",
    sample: { children: "Scroll Item 1" },
  },
  {
    vue: "KozmosNavigationItem",
    react: "NavigationItem",
    stories: "components/NavigationItem/NavigationItem.stories.tsx",
    elsewhere: {
      Side: "parity/navigation-item.parity.spec.ts",
      Top: "parity/navigation-item.parity.spec.ts",
      Rail: "parity/navigation-item.parity.spec.ts",
      RailRightToLeft: "parity/navigation-item.parity.spec.ts",
      DashboardRail: "parity/navigation-item.parity.spec.ts",
      RailBadges: "parity/navigation-item.parity.spec.ts",
    },
    drawnIn: "parity/navigation-item.parity.spec.ts",
    sample: { children: "Overview", selected: true },
  },
  {
    vue: "KozmosSidebar",
    react: "Sidebar",
    stories: "components/Sidebar/Sidebar.stories.tsx",
    elsewhere: {
      Default: "parity/sidebar.parity.spec.ts",
      Rail: "parity/sidebar.parity.spec.ts",
      Flush: "parity/sidebar.parity.spec.ts",
    },
    drawnIn: "parity/sidebar.parity.spec.ts",
    sample: { header: "Workspace", children: "Explore" },
  },
  {
    vue: "KozmosNavbar",
    react: "Navbar",
    stories: "components/Navbar/Navbar.stories.tsx",
    elsewhere: {
      Default: "parity/navbar.parity.spec.ts",
      Contextual: "parity/navbar.parity.spec.ts",
      NarrowContainer: "parity/navbar.parity.spec.ts",
      NavigationAlign: "parity/navbar.parity.spec.ts",
      LogoInset: "parity/navbar.parity.spec.ts",
    },
    drawnIn: "parity/navbar.parity.spec.ts",
    sample: { logo: "Kozmos", children: "Maps", account: "Account" },
  },
  {
    vue: "KozmosBottomNavigation",
    react: "BottomNavigation",
    stories: "components/BottomNavigation/BottomNavigation.stories.tsx",
    elsewhere: {
      Default: "parity/bottom-navigation.parity.spec.ts",
    },
    drawnIn: "parity/bottom-navigation.parity.spec.ts",
    sample: { items: [{ icon: "•", label: "Home", active: true }] },
  },
  {
    vue: "KozmosAccordion",
    react: "Accordion",
    stories: "components/Accordion/Accordion.stories.tsx",
    // Its stories draw the parts by hand: accordion.parity.spec.ts draws
    // each in both, and mounted, its presses, keys and v-model.
    elsewhere: {
      Default: "parity/accordion.parity.spec.ts",
      Boxed: "parity/accordion.parity.spec.ts",
      BoxedLoading: "parity/accordion.parity.spec.ts",
      BoxedStates: "parity/accordion.parity.spec.ts",
    },
    drawnIn: "parity/accordion.parity.spec.ts",
    // Its item open, so the content its parts draw inside is in the page.
    sample: { type: "single", collapsible: true, defaultValue: "hours" },
    events: {
      "update:modelValue": "parity/accordion.parity.spec.ts",
    },
  },
  {
    vue: "KozmosAccordionItem",
    react: "AccordionItem",
    stories: null,
    drawnIn: "parity/accordion.parity.spec.ts",
    within: "Accordion",
    sample: { value: "hours" },
  },
  {
    vue: "KozmosAccordionTrigger",
    react: "AccordionTrigger",
    stories: null,
    drawnIn: "parity/accordion.parity.spec.ts",
    within: "AccordionItem",
    sample: { children: "Opening hours" },
  },
  {
    vue: "KozmosAccordionContent",
    react: "AccordionContent",
    stories: null,
    drawnIn: "parity/accordion.parity.spec.ts",
    within: "AccordionItem",
    sample: { children: "9 to 5" },
  },
  {
    vue: "KozmosTabs",
    react: "Tabs",
    stories: "components/Tabs/Tabs.stories.tsx",
    // Its stories draw the parts by hand: tabs.parity.spec.ts draws each in
    // both, and mounted, its presses, keys and v-model.
    elsewhere: {
      Default: "parity/tabs.parity.spec.ts",
      IconOverLabel: "parity/tabs.parity.spec.ts",
      IconOverLabelRightToLeft: "parity/tabs.parity.spec.ts",
      ManyTabsNarrow: "parity/tabs.parity.spec.ts",
      ManyTabsNarrowRightToLeft: "parity/tabs.parity.spec.ts",
    },
    drawnIn: "parity/tabs.parity.spec.ts",
    sample: { defaultValue: "map" },
    events: {
      "update:modelValue": "parity/tabs.parity.spec.ts",
    },
  },
  {
    vue: "KozmosTabsList",
    react: "TabsList",
    stories: null,
    drawnIn: "parity/tabs.parity.spec.ts",
    within: "Tabs",
    sample: { "aria-label": "View" },
  },
  {
    vue: "KozmosTabsTrigger",
    react: "TabsTrigger",
    stories: null,
    drawnIn: "parity/tabs.parity.spec.ts",
    within: "TabsList",
    sample: { value: "map", children: "Map" },
  },
  {
    vue: "KozmosTabsContent",
    react: "TabsContent",
    stories: null,
    drawnIn: "parity/tabs.parity.spec.ts",
    within: "Tabs",
    sample: { value: "map", children: "The map" },
  },
  {
    vue: "KozmosStepper",
    react: "Stepper",
    stories: "components/Stepper/Stepper.stories.tsx",
    elsewhere: {
      Default: "parity/stepper.parity.spec.ts",
      Interactive: "parity/stepper.parity.spec.ts",
      Dots: "parity/stepper.parity.spec.ts",
      DotsInteractive: "parity/stepper.parity.spec.ts",
    },
    drawnIn: "parity/stepper.parity.spec.ts",
    // Its stories draw it with arrays and functions: these, to see where
    // attributes land.
    sample: { steps: ["Pick", "Pay"], currentStep: 0 },
  },
  {
    vue: "KozmosPagination",
    react: "Pagination",
    stories: "components/Pagination/Pagination.stories.tsx",
    // Its story composes the parts by hand: pagination.parity.spec.ts draws
    // it in both, and mounted, its clicks.
    elsewhere: {
      Default: "parity/pagination.parity.spec.ts",
    },
    drawnIn: "parity/pagination.parity.spec.ts",
    sample: { children: "Pages" },
  },
  {
    vue: "KozmosPaginationContent",
    react: "PaginationContent",
    stories: null,
    drawnIn: "parity/pagination.parity.spec.ts",
    sample: { children: "Pages" },
  },
  {
    vue: "KozmosPaginationItem",
    react: "PaginationItem",
    stories: null,
    drawnIn: "parity/pagination.parity.spec.ts",
    sample: { children: "1" },
  },
  {
    vue: "KozmosPaginationLink",
    react: "PaginationLink",
    stories: null,
    drawnIn: "parity/pagination.parity.spec.ts",
    sample: { href: "/2", isActive: true, children: "2" },
  },
  {
    vue: "KozmosPaginationPrevious",
    react: "PaginationPrevious",
    stories: null,
    drawnIn: "parity/pagination.parity.spec.ts",
    sample: { href: "/1" },
  },
  {
    vue: "KozmosPaginationNext",
    react: "PaginationNext",
    stories: null,
    drawnIn: "parity/pagination.parity.spec.ts",
    sample: { href: "/3" },
  },
  {
    vue: "KozmosPaginationEllipsis",
    react: "PaginationEllipsis",
    stories: null,
    drawnIn: "parity/pagination.parity.spec.ts",
    sample: {},
  },
  {
    vue: "KozmosActionCard",
    react: "ActionCard",
    stories: "components/ActionCard/ActionCard.stories.tsx",
  },
  {
    vue: "KozmosUserMessage",
    react: "UserMessage",
    stories: "components/UserMessage/UserMessage.stories.tsx",
  },
  {
    vue: "KozmosFloatingActionButton",
    react: "FloatingActionButton",
    stories: "components/FloatingActionButton/FloatingActionButton.stories.tsx",
    elsewhere: {
      Loading: "parity/content.parity.spec.ts",
    },
  },
  {
    vue: "KozmosFeedbackCard",
    react: "FeedbackCard",
    stories: "components/FeedbackCard/FeedbackCard.stories.tsx",
    events: {
      submitFeedback: "parity/feedback-card.parity.spec.ts",
    },
  },
  {
    vue: "KozmosSettingsRow",
    react: "SettingsRow",
    stories: "components/SettingsRow/SettingsRow.stories.tsx",
    elsewhere: {
      Default: "parity/settings-row.parity.spec.ts",
      SdkConfiguration: "parity/settings-row.parity.spec.ts",
      Compact: "parity/settings-row.parity.spec.ts",
    },
    drawnIn: "parity/settings-row.parity.spec.ts",
    sample: {
      label: "Analytics",
      description: "Send anonymous usage events to Pointr.",
      state: "inherited",
    },
    events: {
      reset: "parity/settings-row.parity.spec.ts",
    },
  },
  {
    vue: "KozmosFileUpload",
    react: "FileUpload",
    stories: "components/FileUpload/FileUpload.stories.tsx",
    elsewhere: {
      Default: "parity/file-upload.parity.spec.ts",
      Multiple: "parity/file-upload.parity.spec.ts",
      HeldFiles: "parity/file-upload.parity.spec.ts",
      Error: "parity/file-upload.parity.spec.ts",
      ImagePreview: "parity/file-upload.parity.spec.ts",
      ImagePreviewEmpty: "parity/file-upload.parity.spec.ts",
    },
    drawnIn: "parity/file-upload.parity.spec.ts",
    sample: { label: "Floor plan", helperText: "PDF, up to 10 MB." },
    events: {
      fileSelect: "parity/file-upload.parity.spec.ts",
      filesChange: "parity/file-upload.parity.spec.ts",
      "update:value": "parity/file-upload.parity.spec.ts",
    },
  },
  {
    vue: "KozmosTable",
    react: "Table",
    stories: "components/Table/Table.stories.tsx",
    // Its stories compose the parts by hand: table.parity.spec.ts draws
    // each in both, and mounted, the selection and the sort.
    elsewhere: {
      Default: "parity/table.parity.spec.ts",
      Framed: "parity/table.parity.spec.ts",
      Selectable: "parity/table.parity.spec.ts",
      Compact: "parity/table.parity.spec.ts",
      SortableNumeric: "parity/table.parity.spec.ts",
    },
    drawnIn: "parity/table.parity.spec.ts",
    // Selectable, so the selection parts drawn inside it draw their boxes.
    sample: { selectable: true, "aria-label": "Places" },
    events: {
      "update:selectedIds": "parity/table.parity.spec.ts",
    },
  },
  {
    vue: "KozmosTableHeader",
    react: "TableHeader",
    stories: null,
    drawnIn: "parity/table.parity.spec.ts",
    sample: {},
    within: "Table",
  },
  {
    vue: "KozmosTableBody",
    react: "TableBody",
    stories: null,
    drawnIn: "parity/table.parity.spec.ts",
    sample: {},
    within: "Table",
  },
  {
    vue: "KozmosTableFooter",
    react: "TableFooter",
    stories: null,
    drawnIn: "parity/table.parity.spec.ts",
    sample: {},
    within: "Table",
  },
  {
    vue: "KozmosTableRow",
    react: "TableRow",
    stories: null,
    drawnIn: "parity/table.parity.spec.ts",
    sample: { rowId: "ada", highlight: "new" },
    within: "TableBody",
  },
  {
    vue: "KozmosTableHead",
    react: "TableHead",
    stories: null,
    drawnIn: "parity/table.parity.spec.ts",
    sample: { numeric: true, children: "Visitors" },
    within: "TableRow",
    events: {
      sort: "parity/table.parity.spec.ts",
    },
  },
  {
    vue: "KozmosTableCell",
    react: "TableCell",
    stories: null,
    drawnIn: "parity/table.parity.spec.ts",
    sample: { numeric: true, children: "412" },
    within: "TableRow",
  },
  {
    vue: "KozmosTableCaption",
    react: "TableCaption",
    stories: null,
    drawnIn: "parity/table.parity.spec.ts",
    sample: { children: "Places in this venue" },
    within: "Table",
  },
  {
    vue: "KozmosTableSelectAll",
    react: "TableSelectAll",
    stories: null,
    drawnIn: "parity/table.parity.spec.ts",
    sample: { label: "Select every place" },
    within: "TableHead",
  },
  {
    vue: "KozmosTableRowSelect",
    react: "TableRowSelect",
    stories: null,
    drawnIn: "parity/table.parity.spec.ts",
    sample: { label: "Select Reception" },
    within: "TableRow",
  },
  {
    vue: "KozmosTree",
    react: "Tree",
    stories: "components/Tree/Tree.stories.tsx",
    // Its stories draw it from data with nodes, or compose its rows by
    // hand: tree.parity.spec.ts draws each in both, and mounted, its
    // keyboard, pointer, selection, checks and virtualisation.
    elsewhere: {
      Default: "parity/tree.parity.spec.ts",
      WithRowActions: "parity/tree.parity.spec.ts",
      ActionsAlways: "parity/tree.parity.spec.ts",
      Composed: "parity/tree.parity.spec.ts",
      RowPrimitive: "parity/tree.parity.spec.ts",
      Divided: "parity/tree.parity.spec.ts",
      BandRows: "parity/tree.parity.spec.ts",
      SectionsAndRanges: "parity/tree.parity.spec.ts",
      MetaBelow: "parity/tree.parity.spec.ts",
      Virtualized: "parity/tree.parity.spec.ts",
      VirtualizedInPanel: "parity/tree.parity.spec.ts",
      Checkable: "parity/tree.parity.spec.ts",
      CheckDisabled: "parity/tree.parity.spec.ts",
    },
    drawnIn: "parity/tree.parity.spec.ts",
    sample: { ariaLabel: "Files", data: [{ id: "1", name: "a.ts" }] },
    events: {
      "update:selectedIds": "parity/tree.parity.spec.ts",
      itemContextMenu: "parity/tree.parity.spec.ts",
      expandedChange: "parity/tree.parity.spec.ts",
      selectionChange: "parity/tree.parity.spec.ts",
      "update:expandedIds": "parity/tree.parity.spec.ts",
      "update:selectedId": "parity/tree.parity.spec.ts",
    },
  },
  {
    vue: "KozmosTreeItemRow",
    react: "TreeItemRow",
    stories: null,
    drawnIn: "parity/tree.parity.spec.ts",
    sample: { name: "Terminal A", depth: 1, hasChildren: true },
    events: {
      disclosureClick: "parity/tree.parity.spec.ts",
    },
  },
  {
    vue: "KozmosTreeParentItemRow",
    react: "TreeParentItemRow",
    stories: null,
    drawnIn: "parity/tree.parity.spec.ts",
    sample: { name: "Terminal A", expanded: true },
    events: {
      disclosureClick: "parity/tree.parity.spec.ts",
    },
  },
  {
    vue: "KozmosTreeChildItemRow",
    react: "TreeChildItemRow",
    stories: null,
    drawnIn: "parity/tree.parity.spec.ts",
    sample: { name: "Level 1", selected: true },
    events: {
      disclosureClick: "parity/tree.parity.spec.ts",
    },
  },
  {
    vue: "KozmosTreeSectionRow",
    react: "TreeSectionRow",
    stories: null,
    drawnIn: "parity/tree.parity.spec.ts",
    sample: { name: "POI", count: 3 },
  },
  {
    vue: "KozmosCalendar",
    react: "Calendar",
    stories: "components/Calendar/Calendar.stories.tsx",
    elsewhere: {
      Default: "parity/calendar.parity.spec.ts",
      Range: "parity/calendar.parity.spec.ts",
      TwoMonths: "parity/calendar.parity.spec.ts",
      Bounds: "parity/calendar.parity.spec.ts",
      Unavailable: "parity/calendar.parity.spec.ts",
      RightToLeft: "parity/calendar.parity.spec.ts",
      Locale: "parity/calendar.parity.spec.ts",
    },
    drawnIn: "parity/calendar.parity.spec.ts",
    sample: {
      defaultValue: "2026-05-25",
      locale: "en-US",
      today: "2026-05-22",
    },
    events: {
      "update:modelValue": "parity/calendar.parity.spec.ts",
      "update:month": "parity/calendar.parity.spec.ts",
    },
  },
  {
    vue: "KozmosDatePicker",
    react: "DatePicker",
    stories: "components/DatePicker/DatePicker.stories.tsx",
    elsewhere: {
      Default: "parity/date-picker.parity.spec.ts",
      Open: "parity/date-picker.parity.spec.ts",
      DateRange: "parity/date-picker.parity.spec.ts",
      ValidationStates: "parity/date-picker.parity.spec.ts",
    },
    drawnIn: "parity/date-picker.parity.spec.ts",
    sample: { label: "Visit date" },
    events: {
      "update:open": "parity/date-picker.parity.spec.ts",
      "update:modelValue": "parity/date-picker.parity.spec.ts",
      resetMixed: "parity/date-picker.parity.spec.ts",
    },
  },
  {
    vue: "KozmosDateRangePicker",
    react: "DateRangePicker",
    stories: "components/DateRangePicker/DateRangePicker.stories.tsx",
    elsewhere: {
      Default: "parity/date-range-picker.parity.spec.ts",
      Open: "parity/date-range-picker.parity.spec.ts",
      OneMonth: "parity/date-range-picker.parity.spec.ts",
      OneLabel: "parity/date-range-picker.parity.spec.ts",
      ResponsiveStack: "parity/date-range-picker.parity.spec.ts",
      ValidationStates: "parity/date-range-picker.parity.spec.ts",
    },
    drawnIn: "parity/date-range-picker.parity.spec.ts",
    sample: { label: "Travel window" },
    events: {
      "update:modelValue": "parity/date-range-picker.parity.spec.ts",
      "update:open": "parity/date-range-picker.parity.spec.ts",
      rangeChange: "parity/date-range-picker.parity.spec.ts",
      resetMixed: "parity/date-range-picker.parity.spec.ts",
    },
  },
  {
    vue: "KozmosTimePicker",
    react: "TimePicker",
    stories: "components/TimePicker/TimePicker.stories.tsx",
    elsewhere: {
      Default: "parity/time-picker.parity.spec.ts",
      Open: "parity/time-picker.parity.spec.ts",
      Error: "parity/time-picker.parity.spec.ts",
    },
    drawnIn: "parity/time-picker.parity.spec.ts",
    sample: { label: "Start time" },
    events: {
      "update:open": "parity/time-picker.parity.spec.ts",
      "update:modelValue": "parity/time-picker.parity.spec.ts",
      resetMixed: "parity/time-picker.parity.spec.ts",
    },
  },
  {
    vue: "KozmosDynamicIsland",
    react: "DynamicIsland",
    stories: "components/DynamicIsland/DynamicIsland.stories.tsx",
    elsewhere: {
      Compact: "parity/dynamic-island.parity.spec.ts",
      Expanded: "parity/dynamic-island.parity.spec.ts",
      Minimal: "parity/dynamic-island.parity.spec.ts",
      ExpandedRegions: "parity/dynamic-island.parity.spec.ts",
      MinimalOval: "parity/dynamic-island.parity.spec.ts",
    },
    // Its stories' content is JSX in React's args; each is drawn in both
    // there, with every slot given and an app's attributes.
    drawnIn: "parity/dynamic-island.parity.spec.ts",
    sample: { islandState: "minimal" },
  },
  {
    vue: "KozmosMapView",
    react: "MapView",
    stories: "components/MapView/MapView.stories.tsx",
    elsewhere: {
      Default: "parity/map-view.parity.spec.ts",
    },
    drawnIn: "parity/map-view.parity.spec.ts",
    sample: { mapLabel: "Venue map", variant: "fill", children: "Map" },
  },
  {
    vue: "KozmosLocationPin",
    react: "LocationPin",
    stories: "components/LocationPin/LocationPin.stories.tsx",
    elsewhere: {
      Results: "parity/location-pin.parity.spec.ts",
      Selected: "parity/location-pin.parity.spec.ts",
      Featured: "parity/location-pin.parity.spec.ts",
      Status: "parity/location-pin.parity.spec.ts",
      StatusSelected: "parity/location-pin.parity.spec.ts",
      Route: "parity/location-pin.parity.spec.ts",
      Moved: "parity/location-pin.parity.spec.ts",
      OnAMap: "parity/location-pin.parity.spec.ts",
      RightToLeft: "parity/location-pin.parity.spec.ts",
    },
    events: {
      open: "parity/location-pin.parity.spec.ts",
    },
  },
  {
    vue: "KozmosLocationPinMove",
    react: "LocationPinMove",
    // LocationPin's Moved story draws it, beside the pin it leads to.
    stories: null,
    drawnIn: "parity/location-pin.parity.spec.ts",
    sample: {
      from: { x: 40, y: 60 },
      to: { x: 140, y: 60 },
      label: "Beacon 7, its old place",
    },
  },
  {
    vue: "KozmosUserLocationMarker",
    react: "UserLocationMarker",
    stories: "components/UserLocationMarker/UserLocationMarker.stories.tsx",
    elsewhere: {
      Default: "parity/user-location-marker.parity.spec.ts",
      StaticNoHeading: "parity/user-location-marker.parity.spec.ts",
    },
    drawnIn: "parity/user-location-marker.parity.spec.ts",
    sample: { heading: 90, label: "You are here" },
  },
  {
    vue: "KozmosNavigationAnnouncer",
    react: "NavigationAnnouncer",
    stories: "components/NavigationAnnouncer/NavigationAnnouncer.stories.tsx",
    elsewhere: {
      Default: "parity/navigation-announcer.parity.spec.ts",
    },
    drawnIn: "parity/navigation-announcer.parity.spec.ts",
    // React's takes no attributes: they land nowhere in either.
    sample: { message: "Turn left at the café" },
  },
  {
    vue: "KozmosMapAttribution",
    react: "MapAttribution",
    stories: "components/MapAttribution/MapAttribution.stories.tsx",
    elsewhere: {
      OverMap: "parity/map-attribution.parity.spec.ts",
      Narrow: "parity/map-attribution.parity.spec.ts",
      LongCredit: "parity/map-attribution.parity.spec.ts",
      RightToLeft: "parity/map-attribution.parity.spec.ts",
      Branded: "parity/map-attribution.parity.spec.ts",
      WhiteLabel: "parity/map-attribution.parity.spec.ts",
    },
  },
  {
    vue: "KozmosColorPicker",
    react: "ColorPicker",
    stories: "components/ColorPicker/ColorPicker.stories.tsx",
    elsewhere: {
      Default: "parity/color-picker.parity.spec.ts",
      Compact: "parity/color-picker.parity.spec.ts",
      Open: "parity/color-picker.parity.spec.ts",
      NarrowOpen: "parity/color-picker.parity.spec.ts",
      Error: "parity/color-picker.parity.spec.ts",
    },
    drawnIn: "parity/color-picker.parity.spec.ts",
    sample: { label: "Brand color", helperText: "A hex value." },
    events: {
      "update:alpha": "parity/color-picker.parity.spec.ts",
      "update:format": "parity/color-picker.parity.spec.ts",
      "update:open": "parity/color-picker.parity.spec.ts",
      "update:modelValue": "parity/color-picker.parity.spec.ts",
      change: "parity/color-picker.parity.spec.ts",
    },
  },
  {
    vue: "KozmosImageCropper",
    react: "ImageCropper",
    stories: "components/ImageCropper/ImageCropper.stories.tsx",
    elsewhere: {
      CropResult: "parity/image-cropper.parity.spec.ts",
      InADialog: "parity/image-cropper.parity.spec.ts",
      Default: "parity/image-cropper.parity.spec.ts",
      Landscape: "parity/image-cropper.parity.spec.ts",
      WithoutZoomControls: "parity/image-cropper.parity.spec.ts",
      Disabled: "parity/image-cropper.parity.spec.ts",
    },
    drawnIn: "parity/image-cropper.parity.spec.ts",
    sample: { src: "logo.png", alt: "Acme logo" },
    events: {
      "update:value": "parity/image-cropper.parity.spec.ts",
      crop: "parity/image-cropper.parity.spec.ts",
      imageLoad: "parity/image-cropper.parity.spec.ts",
    },
  },
  {
    vue: "KozmosPOIResultCard",
    react: "POIResultCard",
    stories: "components/POIResultCard/POIResultCard.stories.tsx",
    elsewhere: {
      SummaryLanguages: "parity/poi-result-card.parity.spec.ts",
      Tabs: "parity/poi-result-card.parity.spec.ts",
      TabsInTheDark: "parity/poi-result-card.parity.spec.ts",
      TabsRightToLeft: "parity/poi-result-card.parity.spec.ts",
      TravelTimeBands: "parity/poi-result-card.parity.spec.ts",
      LiveStatusInAGlassPanel: "parity/poi-result-card.parity.spec.ts",
      LiveStatusRightToLeft: "parity/poi-result-card.parity.spec.ts",
      Default: "parity/poi-result-card.parity.spec.ts",
      SDKNumberedFeatured: "parity/poi-result-card.parity.spec.ts",
      SDKAlternative: "parity/poi-result-card.parity.spec.ts",
      LogoAndNumber: "parity/poi-result-card.parity.spec.ts",
      LegacyMigration: "parity/poi-result-card.parity.spec.ts",
      StaffLanguageNotListed: "parity/poi-result-card.parity.spec.ts",
      FeaturedSelected: "parity/poi-result-card.parity.spec.ts",
      SelectedWithActions: "parity/poi-result-card.parity.spec.ts",
      LongActionLabels: "parity/poi-result-card.parity.spec.ts",
      HostActions: "parity/poi-result-card.parity.spec.ts",
      AlternativeBadge: "parity/poi-result-card.parity.spec.ts",
      LiveStatusAvailable: "parity/poi-result-card.parity.spec.ts",
      LiveStatusBusy: "parity/poi-result-card.parity.spec.ts",
      LiveStatusUnknown: "parity/poi-result-card.parity.spec.ts",
      LiveStatusStale: "parity/poi-result-card.parity.spec.ts",
      LiveStatusWithOpeningHours: "parity/poi-result-card.parity.spec.ts",
    },
    drawnIn: "parity/poi-result-card.parity.spec.ts",
    sample: {
      poi: {
        id: "burger-king",
        name: "Burger King",
        floorId: "1",
        floorLabel: "First floor",
        media: [],
        actions: ["navigate"],
      },
      result: {
        poiId: "burger-king",
        resultIndex: 1,
        selected: false,
        featured: false,
        floorId: "1",
      },
    },
    events: {
      select: "parity/poi-result-card.parity.spec.ts",
      open: "parity/poi-result-card.parity.spec.ts",
      action: "parity/poi-result-card.parity.spec.ts",
      hostAction: "parity/poi-result-card.parity.spec.ts",
    },
  },
  {
    vue: "KozmosPOIResultGroup",
    react: "POIResultGroup",
    stories: "components/POIResultGroup/POIResultGroup.stories.tsx",
    elsewhere: {
      NumberedMixedStates: "parity/poi-result-group.parity.spec.ts",
      Collapsed: "parity/poi-result-group.parity.spec.ts",
      Expanded: "parity/poi-result-group.parity.spec.ts",
      SingleBranch: "parity/poi-result-group.parity.spec.ts",
    },
    drawnIn: "parity/poi-result-group.parity.spec.ts",
    sample: {
      label: "Starbucks, 2 results",
      items: [
        {
          poi: { id: "a", name: "Starbucks", media: [], actions: [] },
          result: {
            poiId: "a",
            resultIndex: 1,
            selected: false,
            featured: false,
          },
        },
        {
          poi: { id: "b", name: "Starbucks", media: [], actions: [] },
          result: {
            poiId: "b",
            resultIndex: 2,
            selected: false,
            featured: false,
          },
        },
      ],
    },
    events: {
      "update:expanded": "parity/poi-result-group.parity.spec.ts",
      select: "parity/poi-result-group.parity.spec.ts",
      open: "parity/poi-result-group.parity.spec.ts",
      action: "parity/poi-result-group.parity.spec.ts",
      hostAction: "parity/poi-result-group.parity.spec.ts",
    },
  },
  {
    vue: "KozmosPOIResultList",
    react: "POIResultList",
    stories: "components/POIResultList/POIResultList.stories.tsx",
    elsewhere: {
      QuickAccessNumberedRightToLeft: "parity/poi-result-list.parity.spec.ts",
      SelectionComesIntoView: "parity/poi-result-list.parity.spec.ts",
      LongGroups: "parity/poi-result-list.parity.spec.ts",
      LongGroupsOpen: "parity/poi-result-list.parity.spec.ts",
      Default: "parity/poi-result-list.parity.spec.ts",
      QuickAccessNumbered: "parity/poi-result-list.parity.spec.ts",
    },
    events: {
      select: "parity/poi-result-list.parity.spec.ts",
      open: "parity/poi-result-list.parity.spec.ts",
      action: "parity/poi-result-list.parity.spec.ts",
      hostAction: "parity/poi-result-list.parity.spec.ts",
      groupExpandedChange: "parity/poi-result-list.parity.spec.ts",
    },
  },
  {
    vue: "KozmosPOIMediaGallery",
    react: "POIMediaGallery",
    stories: "components/POIMediaGallery/POIMediaGallery.stories.tsx",
    elsewhere: {
      Default: "parity/poi-media-gallery.parity.spec.ts",
    },
    drawnIn: "parity/poi-media-gallery.parity.spec.ts",
    sample: {
      label: "Place photos",
      media: [
        { id: "entrance", src: "/entrance.png", alt: "Main entrance" },
        { id: "counter", src: "/counter.png", alt: "Service counter" },
      ],
      // Required, and a function, which no story's args can be read as:
      // the gallery's counter calls it in both frameworks.
      positionLabel: ((current: number, total: number) =>
        `Image ${current} of ${total}`) as unknown as StoryArgs[string],
    },
    events: {
      "update:activeIndex": "parity/poi-media-gallery.parity.spec.ts",
    },
  },
  {
    vue: "KozmosPOICard",
    react: "POICard",
    stories: "components/POICard/POICard.stories.tsx",
    elsewhere: {
      InsideMapOverlay: "parity/poi-card.parity.spec.ts",
      Default: "parity/poi-card.parity.spec.ts",
      WithHeroImage: "parity/poi-card.parity.spec.ts",
    },
    drawnIn: "parity/poi-card.parity.spec.ts",
    sample: { title: "Coffee Shop", subtitle: "Food & Drink" },
    events: {
      click: "parity/poi-card.parity.spec.ts",
    },
  },
  {
    vue: "KozmosMapHeaderScrim",
    react: "MapHeaderScrim",
    stories: "components/MapHeaderScrim/MapHeaderScrim.stories.tsx",
    elsewhere: {
      Default: "parity/map-header-scrim.parity.spec.ts",
      InTheMapShell: "parity/map-header-scrim.parity.spec.ts",
      ReducedTransparency: "parity/map-header-scrim.parity.spec.ts",
    },
    drawnIn: "parity/map-header-scrim.parity.spec.ts",
    sample: { height: 120 },
  },
  {
    vue: "KozmosMapOverlay",
    react: "MapOverlay",
    stories: "components/MapOverlay/MapOverlay.stories.tsx",
    elsewhere: {
      Default: "parity/map-overlay.parity.spec.ts",
      BottomCenter: "parity/map-overlay.parity.spec.ts",
      MapControls: "parity/map-overlay.parity.spec.ts",
    },
    drawnIn: "parity/map-overlay.parity.spec.ts",
    sample: { position: "top-left", children: "Overlay" },
  },
  {
    vue: "KozmosMapStatusPill",
    react: "MapStatusPill",
    stories: "components/MapStatusPill/MapStatusPill.stories.tsx",
    elsewhere: {
      LongNoticeIsCut: "parity/map-status-pill.parity.spec.ts",
      RightToLeft: "parity/map-status-pill.parity.spec.ts",
      OnTheMap: "parity/map-status-pill.parity.spec.ts",
      WalkingImprovesAccuracy: "parity/map-status-pill.parity.spec.ts",
      NoBluetooth: "parity/map-status-pill.parity.spec.ts",
    },
  },
  {
    vue: "KozmosMapControlButton",
    react: "MapControlButton",
    stories: "components/MapControlButton/MapControlButton.stories.tsx",
    elsewhere: {
      RevealsOnChange: "parity/map-control-button.parity.spec.ts",
      RevealsAfterWork: "parity/map-control-button.parity.spec.ts",
      IconOnly: "parity/map-control-button.parity.spec.ts",
      LabelledState: "parity/map-control-button.parity.spec.ts",
      StackedState: "parity/map-control-button.parity.spec.ts",
      StateAlone: "parity/map-control-button.parity.spec.ts",
      FilledEmphasis: "parity/map-control-button.parity.spec.ts",
    },
    drawnIn: "parity/map-control-button.parity.spec.ts",
    sample: { label: "Map information" },
  },
  {
    vue: "KozmosMapControlsGroup",
    react: "MapControlsGroup",
    stories: "components/MapControlsGroup/MapControlsGroup.stories.tsx",
    elsewhere: {
      LocationStates: "parity/map-controls-group.parity.spec.ts",
      SDKLocationControl: "parity/map-controls-group.parity.spec.ts",
      StepFreeDuringWayfinding: "parity/map-controls-group.parity.spec.ts",
    },
    events: {
      "update:stepFree": "parity/map-controls-group.parity.spec.ts",
      zoomIn: "parity/map-controls-group.parity.spec.ts",
      zoomOut: "parity/map-controls-group.parity.spec.ts",
      compassReset: "parity/map-controls-group.parity.spec.ts",
      myLocation: "parity/map-controls-group.parity.spec.ts",
    },
  },
  {
    vue: "KozmosFloorSelector",
    react: "FloorSelector",
    stories: "components/FloorSelector/FloorSelector.stories.tsx",
    elsewhere: {
      CollapsibleCountsOffByDefault: "parity/floor-selector.parity.spec.ts",
      CollapsibleOpen: "parity/floor-selector.parity.spec.ts",
      CollapsibleOpenRightToLeft: "parity/floor-selector.parity.spec.ts",
      VerticalList: "parity/floor-selector.parity.spec.ts",
      HorizontalList: "parity/floor-selector.parity.spec.ts",
      CompactStepper: "parity/floor-selector.parity.spec.ts",
      Collapsible: "parity/floor-selector.parity.spec.ts",
      CollapsibleTopFloor: "parity/floor-selector.parity.spec.ts",
      CollapsibleBottomFloor: "parity/floor-selector.parity.spec.ts",
      CollapsibleSingleFloor: "parity/floor-selector.parity.spec.ts",
      CollapsibleOnYourLevel: "parity/floor-selector.parity.spec.ts",
      FromABuilding: "parity/floor-selector.parity.spec.ts",
    },
    events: {
      "update:selectedFloor": "parity/floor-selector.parity.spec.ts",
      floorSelect: "parity/floor-selector.parity.spec.ts",
    },
  },
  {
    vue: "KozmosLanguageSwitcher",
    react: "LanguageSwitcher",
    stories: "components/LanguageSwitcher/LanguageSwitcher.stories.tsx",
    elsewhere: {
      EmbeddedMap: "parity/language-switcher.parity.spec.ts",
      Default: "parity/language-switcher.parity.spec.ts",
      Pending: "parity/language-switcher.parity.spec.ts",
      Failed: "parity/language-switcher.parity.spec.ts",
      SingleLanguage: "parity/language-switcher.parity.spec.ts",
      RightToLeft: "parity/language-switcher.parity.spec.ts",
    },
    events: {
      localeRequest: "parity/language-switcher.parity.spec.ts",
      retry: "parity/language-switcher.parity.spec.ts",
    },
  },
  {
    vue: "KozmosSearchBar",
    react: "SearchBar",
    stories: "components/SearchBar/SearchBar.stories.tsx",
    elsewhere: {
      Default: "parity/search-bar.parity.spec.ts",
      DisabledAndReadOnly: "parity/search-bar.parity.spec.ts",
      FloatingOverlay: "parity/search-bar.parity.spec.ts",
    },
    drawnIn: "parity/search-bar.parity.spec.ts",
    sample: { placeholder: "Where to?" },
    events: {
      "update:modelValue": "parity/search-bar.parity.spec.ts",
      clear: "parity/search-bar.parity.spec.ts",
    },
  },
  {
    vue: "KozmosSearchMatchList",
    react: "SearchMatchList",
    stories: "components/SearchMatchList/SearchMatchList.stories.tsx",
    elsewhere: {
      Default: "parity/search-match-list.parity.spec.ts",
      SideBySide: "parity/search-match-list.parity.spec.ts",
      Unavailable: "parity/search-match-list.parity.spec.ts",
      RightToLeft: "parity/search-match-list.parity.spec.ts",
      WithTheKeyboard: "parity/search-match-list.parity.spec.ts",
    },
    drawnIn: "parity/search-match-list.parity.spec.ts",
    events: { select: "parity/search-match-list.parity.spec.ts" },
  },
  {
    vue: "KozmosAISearchButton",
    react: "AISearchButton",
    stories: "components/AISearchButton/AISearchButton.stories.tsx",
    elsewhere: {
      BesideTheSearchField: "parity/aisearch-button.parity.spec.ts",
      OnANarrowScreen: "parity/aisearch-button.parity.spec.ts",
    },
  },
  {
    vue: "KozmosCategoryTile",
    react: "CategoryTile",
    stories: "components/CategoryTile/CategoryTile.stories.tsx",
    elsewhere: {
      Default: "parity/category-tile.parity.spec.ts",
      Selected: "parity/category-tile.parity.spec.ts",
      Tinted: "parity/category-tile.parity.spec.ts",
    },
    drawnIn: "parity/category-tile.parity.spec.ts",
    sample: {
      category: { id: "dining", label: "Dining", selected: false },
    },
    events: {
      select: "parity/category-tile.parity.spec.ts",
    },
  },
  {
    vue: "KozmosCategoryField",
    react: "CategoryField",
    stories: "components/CategoryField/CategoryField.stories.tsx",
    elsewhere: {
      InTheSearchRow: "parity/category-field.parity.spec.ts",
      Default: "parity/category-field.parity.spec.ts",
      Dining: "parity/category-field.parity.spec.ts",
      Bookmarks: "parity/category-field.parity.spec.ts",
    },
    drawnIn: "parity/category-field.parity.spec.ts",
    sample: { label: "Gates", count: 2 },
    events: {
      clear: "parity/category-field.parity.spec.ts",
    },
  },
  {
    vue: "KozmosBrowseCategoriesPanel",
    react: "BrowseCategoriesPanel",
    stories:
      "components/BrowseCategoriesPanel/BrowseCategoriesPanel.stories.tsx",
    elsewhere: {
      Default: "parity/browse-categories-panel.parity.spec.ts",
      AviationQuickAccess: "parity/browse-categories-panel.parity.spec.ts",
      Tinted: "parity/browse-categories-panel.parity.spec.ts",
    },
    drawnIn: "parity/browse-categories-panel.parity.spec.ts",
    // No categories: React's tiles call `renderIcon`, a slot in Vue.
    sample: { categories: [] },
    events: {
      select: "parity/browse-categories-panel.parity.spec.ts",
    },
  },
  {
    vue: "KozmosSaveLocationCard",
    react: "SaveLocationCard",
    stories: "components/SaveLocationCard/SaveLocationCard.stories.tsx",
    events: {
      saveToggle: "parity/save-location-card.parity.spec.ts",
      routeToLocation: "parity/save-location-card.parity.spec.ts",
      editNote: "parity/save-location-card.parity.spec.ts",
    },
  },
  {
    vue: "KozmosAdaptiveMapShell",
    react: "AdaptiveMapShell",
    stories: "components/AdaptiveMapShell/AdaptiveMapShell.stories.tsx",
    elsewhere: {
      ExitBuilding: "parity/adaptive-map-shell.parity.spec.ts",
      PanelAtStart: "parity/adaptive-map-shell.parity.spec.ts",
      PanelAtEnd: "parity/adaptive-map-shell.parity.spec.ts",
      NarrowHost: "parity/adaptive-map-shell.parity.spec.ts",
      LandscapeHost: "parity/adaptive-map-shell.parity.spec.ts",
      SeparatedRegions: "parity/adaptive-map-shell.parity.spec.ts",
      Error: "parity/adaptive-map-shell.parity.spec.ts",
      Sheet: "parity/adaptive-map-shell.parity.spec.ts",
      SheetPeekAnchor: "parity/adaptive-map-shell.parity.spec.ts",
      SheetPanelHeader: "parity/adaptive-map-shell.parity.spec.ts",
      SheetWithPlaceDetails: "parity/adaptive-map-shell.parity.spec.ts",
      GriplessFittedPanel: "parity/adaptive-map-shell.parity.spec.ts",
      SheetWithBrowseCategories: "parity/adaptive-map-shell.parity.spec.ts",
      SheetWithRoutePreview: "parity/adaptive-map-shell.parity.spec.ts",
      RoutePreviewOnASmallPhoneOnItsSide:
        "parity/adaptive-map-shell.parity.spec.ts",
      GlassSheetWithBrowseCategories:
        "parity/adaptive-map-shell.parity.spec.ts",
      GlassSheetWithRoutePreview: "parity/adaptive-map-shell.parity.spec.ts",
      GlassSheetWithPlaceDetails: "parity/adaptive-map-shell.parity.spec.ts",
      GlassSheetWithResults: "parity/adaptive-map-shell.parity.spec.ts",
      SheetWithOpenGroup: "parity/adaptive-map-shell.parity.spec.ts",
      RegisteredBottomCorners: "parity/adaptive-map-shell.parity.spec.ts",
      RegisteredAttribution: "parity/adaptive-map-shell.parity.spec.ts",
      AttributionWithSheet: "parity/adaptive-map-shell.parity.spec.ts",
      AttributionBesidePanel: "parity/adaptive-map-shell.parity.spec.ts",
      StatusAndTopCorners: "parity/adaptive-map-shell.parity.spec.ts",
      RouteNoticeOnAPhone: "parity/adaptive-map-shell.parity.spec.ts",
      RouteNoticeTooLong: "parity/adaptive-map-shell.parity.spec.ts",
      StatusAndTopCornersBesidePanel:
        "parity/adaptive-map-shell.parity.spec.ts",
      OnAPhone: "parity/adaptive-map-shell.parity.spec.ts",
      OnAPhoneOnItsSide: "parity/adaptive-map-shell.parity.spec.ts",
      OnASmallPhoneOnItsSide: "parity/adaptive-map-shell.parity.spec.ts",
      OnAFoldingPhoneUpright: "parity/adaptive-map-shell.parity.spec.ts",
      OnATabletUpright: "parity/adaptive-map-shell.parity.spec.ts",
      OnATabletOnItsSide: "parity/adaptive-map-shell.parity.spec.ts",
      InformationUnderExitBuilding: "parity/map-info.parity.spec.ts",
      InformationOverATabletsMap: "parity/map-info.parity.spec.ts",
      InformationOnAPhoneOnItsSide: "parity/map-info.parity.spec.ts",
    },
    drawnIn: "parity/adaptive-map-shell.parity.spec.ts",
    sample: { mapLabel: "Level one map" },
    events: {
      "update:panelDetent": "parity/adaptive-map-shell.parity.spec.ts",
      collisionInsetsChange: "parity/adaptive-map-shell.parity.spec.ts",
      layoutChange: "parity/adaptive-map-shell.parity.spec.ts",
    },
  },
  {
    vue: "KozmosResizeHandle",
    react: "ResizeHandle",
    stories: "components/ResizeHandle/ResizeHandle.stories.tsx",
    elsewhere: {
      Default: "parity/resize-handle.parity.spec.ts",
      Collapsible: "parity/resize-handle.parity.spec.ts",
      PanelAtTheEnd: "parity/resize-handle.parity.spec.ts",
    },
    drawnIn: "parity/resize-handle.parity.spec.ts",
    sample: { min: 160, max: 240 },
    events: {
      "update:modelValue": "parity/resize-handle.parity.spec.ts",
      valueCommit: "parity/resize-handle.parity.spec.ts",
    },
  },
  {
    vue: "KozmosPOIDetailPanel",
    react: "POIDetailPanel",
    stories: "components/POIDetailPanel/POIDetailPanel.stories.tsx",
    elsewhere: {
      Inline: "parity/poidetail-panel.parity.spec.ts",
      Sheet: "parity/poidetail-panel.parity.spec.ts",
      DesktopPanel: "parity/poidetail-panel.parity.spec.ts",
      PartialData: "parity/poidetail-panel.parity.spec.ts",
      GoFindingYourLocation: "parity/poidetail-panel.parity.spec.ts",
      GoFindingYourRoute: "parity/poidetail-panel.parity.spec.ts",
      GoNoIndoorPosition: "parity/poidetail-panel.parity.spec.ts",
      HostActions: "parity/poidetail-panel.parity.spec.ts",
    },
    drawnIn: "parity/poidetail-panel.parity.spec.ts",
    sample: {
      poi: {
        id: "burger-king",
        name: "Burger King",
        floorId: "1",
        floorLabel: "First floor",
        media: [],
        actions: ["navigate", "favourite", "share"],
      },
      actionLabels: {
        navigate: "Go",
        favourite: "Favourite",
        bookmark: "Bookmark",
        share: "Share",
        order: "Order",
      },
    },
    events: {
      action: "parity/poidetail-panel.parity.spec.ts",
      supplementaryAction: "parity/poidetail-panel.parity.spec.ts",
      hostAction: "parity/poidetail-panel.parity.spec.ts",
      close: "parity/poidetail-panel.parity.spec.ts",
    },
  },
  {
    vue: "KozmosMapInfoPanel",
    react: "MapInfoPanel",
    stories: "components/MapInfoPanel/MapInfoPanel.stories.tsx",
    elsewhere: {
      LongContent: "parity/map-info-panel.parity.spec.ts",
    },
    events: {
      "update:expandedFAQ": "parity/map-info-panel.parity.spec.ts",
      close: "parity/map-info-panel.parity.spec.ts",
    },
  },
  {
    vue: "KozmosMapInfo",
    react: "MapInfo",
    stories: null,
    drawnIn: "parity/map-info.parity.spec.ts",
    sample: { open: true, content: { title: "About this map" } },
    events: {
      "update:open": "parity/map-info.parity.spec.ts",
    },
  },
  {
    vue: "KozmosClientAppBanner",
    react: "ClientAppBanner",
    stories: "components/ClientAppBanner/ClientAppBanner.stories.tsx",
    elsewhere: {
      InShellTopBar: "parity/client-app-banner.parity.spec.ts",
      Default: "parity/client-app-banner.parity.spec.ts",
      NoIcon: "parity/client-app-banner.parity.spec.ts",
      Narrow: "parity/client-app-banner.parity.spec.ts",
    },
    drawnIn: "parity/client-app-banner.parity.spec.ts",
    sample: { appName: "Northfield Airport", actionLabel: "Open" },
    events: {
      action: "parity/client-app-banner.parity.spec.ts",
      dismiss: "parity/client-app-banner.parity.spec.ts",
    },
  },
  {
    vue: "KozmosWayfindingCard",
    react: "WayfindingCard",
    stories: "components/WayfindingCard/WayfindingCard.stories.tsx",
    elsewhere: {
      Default: "parity/wayfinding-card.parity.spec.ts",
      InsideMapOverlay: "parity/wayfinding-card.parity.spec.ts",
    },
    drawnIn: "parity/wayfinding-card.parity.spec.ts",
    sample: { title: "Building navigation" },
    events: {
      close: "parity/wayfinding-card.parity.spec.ts",
    },
  },
  {
    vue: "KozmosWayfindingInputRow",
    react: "WayfindingInputRow",
    stories: null,
    drawnIn: "parity/wayfinding-card.parity.spec.ts",
    sample: { originLabel: "From", destinationLabel: "To" },
    events: {
      "update:originValue": "parity/wayfinding-card.parity.spec.ts",
      "update:destinationValue": "parity/wayfinding-card.parity.spec.ts",
      originChange: "parity/wayfinding-card.parity.spec.ts",
      destinationChange: "parity/wayfinding-card.parity.spec.ts",
      swap: "parity/wayfinding-card.parity.spec.ts",
    },
  },
  {
    vue: "KozmosRoutingInputGroup",
    react: "RoutingInputGroup",
    stories: "components/RoutingInputGroup/RoutingInputGroup.stories.tsx",
    elsewhere: {
      Default: "parity/routing-input-group.parity.spec.ts",
      WithStop: "parity/routing-input-group.parity.spec.ts",
      TwoPlaces: "parity/route-points.parity.spec.ts",
      ChoosingAStop: "parity/route-points.parity.spec.ts",
      PlacesWithStops: "parity/route-points.parity.spec.ts",
    },
    drawnIn: "parity/routing-input-group.parity.spec.ts",
    sample: {
      points: [
        { id: "origin", value: "Current location" },
        { id: "destination", value: "Gate A12" },
      ],
    },
    events: {
      pointChange: "parity/routing-input-group.parity.spec.ts",
      swap: "parity/routing-input-group.parity.spec.ts",
      addPoint: "parity/routing-input-group.parity.spec.ts",
      removePoint: "parity/routing-input-group.parity.spec.ts",
      editPoint: "parity/route-points.parity.spec.ts",
      selectPlace: "parity/route-points.parity.spec.ts",
      cancelEdit: "parity/route-points.parity.spec.ts",
      movePoint: "parity/route-points.parity.spec.ts",
    },
  },
  {
    vue: "KozmosRouteLocationField",
    react: "RouteLocationField",
    stories: "components/RouteLocationField/RouteLocationField.stories.tsx",
    elsewhere: {
      Search: "parity/route-location-field.parity.spec.ts",
      Resolved: "parity/route-location-field.parity.spec.ts",
      WithCurrentPosition: "parity/route-location-field.parity.spec.ts",
      HostFiltered: "parity/route-location-field.parity.spec.ts",
      Loading: "parity/route-location-field.parity.spec.ts",
      Error: "parity/route-location-field.parity.spec.ts",
      Disabled: "parity/route-location-field.parity.spec.ts",
      LongLocation: "parity/route-location-field.parity.spec.ts",
    },
    sample: { label: "From", location: null, query: "", options: [] },
    events: {
      "update:query": "parity/route-location-field.parity.spec.ts",
      select: "parity/route-location-field.parity.spec.ts",
      clear: "parity/route-location-field.parity.spec.ts",
      edit: "parity/route-location-field.parity.spec.ts",
      cancelEdit: "parity/route-location-field.parity.spec.ts",
      chooseMap: "parity/route-location-field.parity.spec.ts",
    },
  },
  {
    vue: "KozmosRouteSetupPanel",
    react: "RouteSetupPanel",
    stories: "components/RouteSetupPanel/RouteSetupPanel.stories.tsx",
    elsewhere: {
      Locations: "parity/route-setup-panel.parity.spec.ts",
      Pending: "parity/route-setup-panel.parity.spec.ts",
      MapConfirmation: "parity/route-setup-panel.parity.spec.ts",
      InvalidMapPoint: "parity/route-setup-panel.parity.spec.ts",
      Standalone: "parity/route-setup-panel.parity.spec.ts",
      Stops: "parity/route-setup-panel.parity.spec.ts",
    },
    events: {
      continue: "parity/route-setup-panel.parity.spec.ts",
      close: "parity/route-setup-panel.parity.spec.ts",
    },
  },
  {
    vue: "KozmosRouteOptionCard",
    react: "RouteOptionCard",
    stories: "components/RouteOptionCard/RouteOptionCard.stories.tsx",
    events: {
      select: "parity/route-option-card.parity.spec.ts",
    },
  },
  {
    vue: "KozmosRoutePreviewPanel",
    react: "RoutePreviewPanel",
    stories: "components/RoutePreviewPanel/RoutePreviewPanel.stories.tsx",
    events: {
      optionSelect: "parity/route-preview-panel.parity.spec.ts",
      back: "parity/route-preview-panel.parity.spec.ts",
      continue: "parity/route-preview-panel.parity.spec.ts",
    },
  },
  {
    vue: "KozmosAIMessage",
    react: "AIMessage",
    stories: "components/AIMessage/AIMessage.stories.tsx",
    // Its reply holds a List: drawn in both by its own render.
    elsewhere: { Steps: "parity/aimessage.parity.spec.ts" },
  },
  {
    vue: "KozmosAIMessageList",
    react: "AIMessageList",
    stories: "components/AIMessageList/AIMessageList.stories.tsx",
    elsewhere: {
      Default: "parity/aimessage-list.parity.spec.ts",
      JumpToLatest: "parity/aimessage-list.parity.spec.ts",
      JumpToLatestNewActivity: "parity/aimessage-list.parity.spec.ts",
      JumpToLatestRightToLeft: "parity/aimessage-list.parity.spec.ts",
    },
    drawnIn: "parity/aimessage-list.parity.spec.ts",
    sample: { children: "A turn" },
  },
  {
    vue: "KozmosAIInputBar",
    react: "AIInputBar",
    stories: "components/AIInputBar/AIInputBar.stories.tsx",
    elsewhere: {
      Default: "parity/aiinput-bar.parity.spec.ts",
      Disabled: "parity/aiinput-bar.parity.spec.ts",
      VoiceIdle: "parity/aiinput-bar.parity.spec.ts",
      VoiceConnecting: "parity/aiinput-bar.parity.spec.ts",
      VoiceListening: "parity/aiinput-bar.parity.spec.ts",
      VoiceSpeaking: "parity/aiinput-bar.parity.spec.ts",
      VoiceUnavailable: "parity/aiinput-bar.parity.spec.ts",
      VoiceError: "parity/aiinput-bar.parity.spec.ts",
      VoiceConversation: "parity/aiinput-bar.parity.spec.ts",
      Compact: "parity/aiinput-bar.parity.spec.ts",
    },
    drawnIn: "parity/aiinput-bar.parity.spec.ts",
    sample: { value: "" },
    events: {
      "update:modelValue": "parity/aiinput-bar.parity.spec.ts",
      submit: "parity/aiinput-bar.parity.spec.ts",
      voiceStart: "parity/aiinput-bar.parity.spec.ts",
      voiceEnd: "parity/aiinput-bar.parity.spec.ts",
    },
  },
  {
    vue: "KozmosAICompanionPanel",
    react: "AICompanionPanel",
    stories: "components/AICompanionPanel/AICompanionPanel.stories.tsx",
    elsewhere: {
      Conversation: "parity/aicompanion-panel.parity.spec.ts",
      Streaming: "parity/aicompanion-panel.parity.spec.ts",
      OpenAndClose: "parity/aicompanion-panel.parity.spec.ts",
      VoiceConversation: "parity/aicompanion-panel.parity.spec.ts",
      TimedOut: "parity/aicompanion-panel.parity.spec.ts",
      HeaderActions: "parity/aicompanion-panel.parity.spec.ts",
      SidePanel: "parity/aicompanion-panel.parity.spec.ts",
      Compact: "parity/aicompanion-panel.parity.spec.ts",
    },
    drawnIn: "parity/aicompanion-panel.parity.spec.ts",
    sample: { open: true, children: "The thread" },
    events: {
      close: "parity/aicompanion-panel.parity.spec.ts",
      openAutoFocus: "parity/aicompanion-panel.parity.spec.ts",
      closeAutoFocus: "parity/aicompanion-panel.parity.spec.ts",
    },
  },
  {
    vue: "KozmosDirectionStep",
    react: "DirectionStep",
    stories: "components/DirectionStep/DirectionStep.stories.tsx",
    elsewhere: {
      GlyphAtlas: "parity/direction-step.parity.spec.ts",
      Transitions: "parity/direction-step.parity.spec.ts",
    },
  },
  {
    vue: "KozmosDirectionIcon",
    react: "DirectionIcon",
    stories: null,
    drawnIn: "parity/direction-step.parity.spec.ts",
    sample: { type: "left" },
  },
  {
    vue: "KozmosItinerary",
    react: "Itinerary",
    stories: "components/Itinerary/Itinerary.stories.tsx",
    elsewhere: {
      NoCurrentStep: "parity/itinerary.parity.spec.ts",
    },
    events: {
      editOrigin: "parity/itinerary.parity.spec.ts",
      editDestination: "parity/itinerary.parity.spec.ts",
    },
  },
  {
    vue: "KozmosManoeuvreCard",
    react: "ManoeuvreCard",
    stories: "components/ManoeuvreCard/ManoeuvreCard.stories.tsx",
    elsewhere: {
      ArabicParts: "parity/manoeuvre-card.parity.spec.ts",
      Background: "parity/manoeuvre-card.parity.spec.ts",
      BackgroundGlass: "parity/manoeuvre-card.parity.spec.ts",
      Closed: "parity/manoeuvre-card.parity.spec.ts",
      CustomContent: "parity/manoeuvre-card.parity.spec.ts",
      GermanParts: "parity/manoeuvre-card.parity.spec.ts",
      GlassParts: "parity/manoeuvre-card.parity.spec.ts",
      InstructionLines: "parity/manoeuvre-card.parity.spec.ts",
      JapaneseParts: "parity/manoeuvre-card.parity.spec.ts",
      LongInstruction: "parity/manoeuvre-card.parity.spec.ts",
      Open: "parity/manoeuvre-card.parity.spec.ts",
      PartsItinerary: "parity/manoeuvre-card.parity.spec.ts",
    },
    drawnIn: "parity/manoeuvre-card.parity.spec.ts",
    sample: { type: "left", instruction: "Turn left", expanded: false },
    events: {
      toggle: "parity/manoeuvre-card.parity.spec.ts",
    },
  },
  {
    vue: "KozmosRouteProgressRail",
    react: "RouteProgressRail",
    stories: "components/RouteProgressRail/RouteProgressRail.stories.tsx",
    elsewhere: {
      ActiveLeg: "parity/route-progress-rail.parity.spec.ts",
      AfterTransition: "parity/route-progress-rail.parity.spec.ts",
      Arriving: "parity/route-progress-rail.parity.spec.ts",
      AtTransition: "parity/route-progress-rail.parity.spec.ts",
      GuidancePaused: "parity/route-progress-rail.parity.spec.ts",
      LiveStart: "parity/route-progress-rail.parity.spec.ts",
      Midway: "parity/route-progress-rail.parity.spec.ts",
      NextWaypointAndPoints: "parity/route-progress-rail.parity.spec.ts",
      RightToLeft: "parity/route-progress-rail.parity.spec.ts",
      RoutePositionUnknown: "parity/route-progress-rail.parity.spec.ts",
      RouteRightToLeft: "parity/route-progress-rail.parity.spec.ts",
      Start: "parity/route-progress-rail.parity.spec.ts",
      StaticAfterTransition: "parity/route-progress-rail.parity.spec.ts",
      StepFree: "parity/route-progress-rail.parity.spec.ts",
      ThemeRoute: "parity/route-progress-rail.parity.spec.ts",
      Unknown: "parity/route-progress-rail.parity.spec.ts",
      Walking: "parity/route-progress-rail.parity.spec.ts",
      WalkingWithinLeg: "parity/route-progress-rail.parity.spec.ts",
      Waypoints: "parity/route-progress-rail.parity.spec.ts",
    },
    drawnIn: "parity/route-progress-rail.parity.spec.ts",
    sample: { progress: 0.5, type: "left", label: "Step 2 of 4" },
  },
  {
    vue: "KozmosRouteSummary",
    react: "RouteSummary",
    stories: "components/RouteSummary/RouteSummary.stories.tsx",
    elsewhere: {
      Active: "parity/route-summary.parity.spec.ts",
      ActiveWithEnd: "parity/route-summary.parity.spec.ts",
      HostedSteps: "parity/route-summary.parity.spec.ts",
      LiveStatusAvailable: "parity/route-summary.parity.spec.ts",
      LiveStatusBusy: "parity/route-summary.parity.spec.ts",
      LiveStatusOnGlass: "parity/route-summary.parity.spec.ts",
      LiveStatusStale: "parity/route-summary.parity.spec.ts",
      LiveStatusUnknown: "parity/route-summary.parity.spec.ts",
      NavigationSteps: "parity/route-summary.parity.spec.ts",
      Navigation_: "parity/route-summary.parity.spec.ts",
      Preview: "parity/route-summary.parity.spec.ts",
      RoutePreview: "parity/route-summary.parity.spec.ts",
    },
    events: {
      endRoute: "parity/route-summary.parity.spec.ts",
      close: "parity/route-summary.parity.spec.ts",
      startNavigation: "parity/route-summary.parity.spec.ts",
    },
  },
  {
    vue: "KozmosArrivalPanel",
    react: "ArrivalPanel",
    stories: "components/ArrivalPanel/ArrivalPanel.stories.tsx",
    events: {
      done: "parity/arrival-panel.parity.spec.ts",
    },
  },

  // `@kozmos-ds/vue/dashboard`: Pointr Cloud's Dashboard modules.
  {
    vue: "KozmosBrandLoader",
    react: "BrandLoader",
    entry: "dashboard",
    stories: "dashboard/BrandLoader/BrandLoader.stories.tsx",
    elsewhere: {
      // In a design config whose motion is reduced; over a page of the app's.
      Still: "parity/brand-loader.parity.spec.ts",
      Overlay: "parity/brand-loader.parity.spec.ts",
    },
  },
  {
    vue: "KozmosPropertyField",
    react: "PropertyField",
    entry: "dashboard",
    stories: "dashboard/PropertyField/PropertyField.stories.tsx",
    elsewhere: {
      // Each its own render: a field in each frame.
      Default: "parity/property-field.parity.spec.ts",
      MultiSelection: "parity/property-field.parity.spec.ts",
    },
    drawnIn: "parity/property-field.parity.spec.ts",
    sample: { name: "Capacity", info: "How many people the space holds." },
    events: { remove: "parity/property-field.parity.spec.ts" },
  },
  {
    vue: "KozmosRatingEditor",
    react: "RatingEditor",
    entry: "dashboard",
    stories: "dashboard/RatingEditor/RatingEditor.stories.tsx",
    // Its meta draws each in a PropertyField.
    elsewhere: {
      Default: "parity/rating-editor.parity.spec.ts",
      OutOf100: "parity/rating-editor.parity.spec.ts",
      Errors: "parity/rating-editor.parity.spec.ts",
      Mixed: "parity/rating-editor.parity.spec.ts",
    },
    drawnIn: "parity/rating-editor.parity.spec.ts",
    sample: { defaultValue: { rating: 4.3, max: 5, count: 120 } },
    events: { "update:modelValue": "parity/rating-editor.parity.spec.ts" },
  },
  {
    vue: "KozmosKeyValueList",
    react: "KeyValueList",
    entry: "dashboard",
    stories: "dashboard/KeyValueList/KeyValueList.stories.tsx",
    // Its meta draws each in a PropertyField.
    elsewhere: {
      Default: "parity/key-value-list.parity.spec.ts",
      Empty: "parity/key-value-list.parity.spec.ts",
      Mixed: "parity/key-value-list.parity.spec.ts",
    },
    drawnIn: "parity/key-value-list.parity.spec.ts",
    sample: {
      defaultValue: [
        { id: "a", name: "vendor", type: "text", value: "Acme" },
        { id: "b", name: "floors", type: "number", value: 3 },
      ],
    },
    events: { "update:modelValue": "parity/key-value-list.parity.spec.ts" },
  },
  {
    vue: "KozmosOpeningHoursEditor",
    react: "OpeningHoursEditor",
    entry: "dashboard",
    stories: "dashboard/OpeningHoursEditor/OpeningHoursEditor.stories.tsx",
    // Its meta draws each in a PropertyField.
    elsewhere: {
      Default: "parity/opening-hours-editor.parity.spec.ts",
      Overnight: "parity/opening-hours-editor.parity.spec.ts",
      Localised: "parity/opening-hours-editor.parity.spec.ts",
      Mixed: "parity/opening-hours-editor.parity.spec.ts",
    },
    drawnIn: "parity/opening-hours-editor.parity.spec.ts",
    sample: { locale: "en-GB" },
    events: {
      "update:modelValue": "parity/opening-hours-editor.parity.spec.ts",
    },
  },
  {
    vue: "KozmosMapEditToolbar",
    react: "MapEditToolbar",
    entry: "dashboard",
    stories: "dashboard/MapEditToolbar/MapEditToolbar.stories.tsx",
    elsewhere: {
      NarrowMap: "parity/map-edit-toolbar.parity.spec.ts",
      RightToLeft: "parity/map-edit-toolbar.parity.spec.ts",
      Create: "parity/map-edit-toolbar.parity.spec.ts",
      DrawPolygon: "parity/map-edit-toolbar.parity.spec.ts",
      DrawCircle: "parity/map-edit-toolbar.parity.spec.ts",
      DrawPoint: "parity/map-edit-toolbar.parity.spec.ts",
      GeometrySet: "parity/map-edit-toolbar.parity.spec.ts",
      Json: "parity/map-edit-toolbar.parity.spec.ts",
      EditExisting: "parity/map-edit-toolbar.parity.spec.ts",
      TooltipShown: "parity/map-edit-toolbar.parity.spec.ts",
      TourStepOnAnItem: "parity/map-edit-toolbar.parity.spec.ts",
    },
    drawnIn: "parity/map-edit-toolbar.parity.spec.ts",
    sample: {
      label: "Geometry tools",
      items: [
        // An element's name, which both draw: an icon is each framework's.
        { type: "tool", id: "adjust", label: "Adjust", icon: "svg" },
        { type: "divider" },
        { type: "action", id: "undo", label: "Undo", icon: "svg" },
      ],
    },
    events: {
      "update:modelValue": "parity/map-edit-toolbar.parity.spec.ts",
      action: "parity/map-edit-toolbar.parity.spec.ts",
    },
  },
  {
    vue: "KozmosPropertyPicker",
    react: "PropertyPicker",
    entry: "dashboard",
    stories: "dashboard/PropertyPicker/PropertyPicker.stories.tsx",
    elsewhere: {
      InAForm: "parity/property-picker.parity.spec.ts",
      Default: "parity/property-picker.parity.spec.ts",
      Suggested: "parity/property-picker.parity.spec.ts",
      Open: "parity/property-picker.parity.spec.ts",
    },
    drawnIn: "parity/property-picker.parity.spec.ts",
    sample: {
      properties: [
        { id: "phone", name: "Phone Number", type: "Text" },
        { id: "wifi", name: "Has Wifi", type: "Boolean" },
      ],
    },
    events: {
      "update:open": "parity/property-picker.parity.spec.ts",
      select: "parity/property-picker.parity.spec.ts",
      customField: "parity/property-picker.parity.spec.ts",
    },
  },
  {
    vue: "KozmosImageField",
    react: "ImageField",
    entry: "dashboard",
    stories: "dashboard/ImageField/ImageField.stories.tsx",
    elsewhere: {
      Default: "parity/image-field.parity.spec.ts",
      Logo: "parity/image-field.parity.spec.ts",
      Full: "parity/image-field.parity.spec.ts",
      NoRatio: "parity/image-field.parity.spec.ts",
      Disabled: "parity/image-field.parity.spec.ts",
      RightToLeft: "parity/image-field.parity.spec.ts",
    },
    drawnIn: "parity/image-field.parity.spec.ts",
    sample: {
      label: "Images",
      max: 7,
      defaultValue: [
        { id: "a", src: "https://cdn.example/a.jpg", alt: "Main entrance" },
      ],
    },
    events: {
      "update:modelValue": "parity/image-field.parity.spec.ts",
    },
  },
];

/** The entry a port, a function or a constant ships from. */
export const entryOf = (item: { entry?: Entry }): Entry => item.entry ?? "main";

/**
 * Native parts the bridge still exports, by their Vue name, with why: one
 * name is one component, so each leaves `src/react-bridge/index.ts` when its
 * port lands (PORTING.md, step 9). `coverage.spec.ts` fails on a native
 * part the bridge exports that is not here, and on a name here that is not
 * both native and bridged.
 */
export const LEAVING_BRIDGE: Record<string, string> = {};

/**
 * The wave a part reaches Vue in: V3 overlays, feedback and menus; V4
 * navigation and data; V5 pickers; the SDK track after the core parts
 * (decision of 22 Nov); or never, with why.
 */
export type Wave = "V3" | "V4" | "V5" | "SDK" | "never";

const NOT_EXPORTED_OVERLAY =
  "not exported from Vue, by decision (27 Nov): React's content part always draws its own portal and overlay (DialogContent, DrawerContent), and Vue's native one draws Reka's, with portalContainer for the target, as React's does. The separate part is useful only beside a content built from Radix itself, which no story, example or app in this repository does";

/**
 * React parts a Vue app can reach neither from an entry of its own nor from
 * the bridge, by their React export, each with why and the wave that brings it
 * (`Wave`). `coverage.spec.ts` fails on a React part that is neither
 * reachable nor here, and on a name here that is not a React part or that
 * Vue now reaches, so the list only shrinks as the waves land.
 */
export const NOT_IN_VUE: Record<string, { wave: Wave; why: string }> = {
  KozmosTheme: {
    wave: "never",
    why: "React's alias for DesignConfigProvider; Vue exports KozmosDesignConfigProvider, and in Vue KozmosTheme is the theme type (GAP-291)",
  },
  DialogPortal: { wave: "never", why: NOT_EXPORTED_OVERLAY },
  DialogOverlay: { wave: "never", why: NOT_EXPORTED_OVERLAY },
  DrawerPortal: { wave: "never", why: NOT_EXPORTED_OVERLAY },
  DrawerOverlay: { wave: "never", why: NOT_EXPORTED_OVERLAY },
};

/**
 * Composables the main entry exports, with the React hook each answers to.
 * The contract holds what each returns to React's: the same keys, a ref in
 * Vue for each value in React, the same functions.
 */
export const COMPOSABLES: { vue: string; react: string }[] = [
  { vue: "useTheme", react: "useTheme" },
  { vue: "useKozmosAnalytics", react: "useKozmosAnalytics" },
  { vue: "useDesignConfig", react: "useDesignConfig" },
];

/**
 * Functions an entry exports beside its parts and composables, with the
 * React export each answers to, and the spec that calls both: Vue's
 * toast() is a queue of its own, which KozmosToaster draws, as React's is
 * React's Toaster's.
 */
export const FUNCTIONS: {
  vue: string;
  react: string;
  drawnIn: string;
  entry?: Entry;
}[] = [
  { vue: "toast", react: "toast", drawnIn: "parity/toast.parity.spec.ts" },
  // The map shell's detent rules, one function each in the shared recipe.
  ...[
    "anchoredCollapsedHeight",
    "decidePanelDrag",
    "nearestPanelDetent",
    "orderPanelDetents",
    "panelDetentDescription",
    "panelDetentEquals",
    "panelDetentHeight",
  ].map((name) => ({
    vue: name,
    react: name,
    drawnIn: "parity/adaptive-map-shell.parity.spec.ts",
  })),
  // RatingEditor's rules, which a product runs to disable its Save.
  ...["ratingStars", "validateRating"].map((name) => ({
    vue: name,
    react: name,
    entry: "dashboard" as const,
    drawnIn: "parity/rating-editor.parity.spec.ts",
  })),
  // One item of a drawn toolbar, for a tour step to point at (GAP-328).
  {
    vue: "mapEditToolbarItem",
    react: "mapEditToolbarItem",
    entry: "dashboard",
    drawnIn: "parity/map-edit-toolbar.parity.spec.ts",
  },
];

/**
 * Constants an entry exports, each named as React's and equal to it
 * (`coverage.spec.ts`): the map shell's detents, their measures, the
 * attribute that marks a sheet's peek anchor, and OpeningHoursEditor's days
 * and default week.
 */
export const CONSTANTS: { name: string; entry?: Entry }[] = [
  { name: "DEFAULT_PANEL_DETENTS" },
  { name: "PANEL_DETENT_RULES" },
  { name: "PANEL_DRAG_SLOP" },
  { name: "panelPeekAnchorProps" },
  // OnScreenKeyboard's alphabets.
  { name: "ON_SCREEN_KEYBOARD_ARABIC" },
  { name: "ON_SCREEN_KEYBOARD_ENGLISH" },
  { name: "ON_SCREEN_KEYBOARD_FRENCH" },
  { name: "ON_SCREEN_KEYBOARD_GERMAN" },
  { name: "ON_SCREEN_KEYBOARD_RUSSIAN" },
  { name: "ON_SCREEN_KEYBOARD_SPANISH" },
  { name: "ON_SCREEN_KEYBOARD_TURKISH" },
  // The week's days, as OpeningHoursEditor's value names them, and a new
  // field's week.
  { name: "DEFAULT_OPENING_HOURS", entry: "dashboard" },
  { name: "WEEKDAYS", entry: "dashboard" },
];

export const REPOSITORY = path.resolve(__dirname, "../../..");
export const REACT_SOURCE = path.join(REPOSITORY, "packages/react/src");
export const VUE_DIST = path.resolve(__dirname, "../dist");
