import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import prettier from "prettier";
import { readStories } from "../../apps/site/scripts/generate-reference.mjs";

/**
 * Scans component implementation status across Web, iOS, and Android.
 *
 * Default: writes docs/status.md.
 * --check: fails when docs/status.md is stale without mutating the workspace.
 * --no-write: prints only.
 * --json: prints the lanes and every component's status as JSON on stdout,
 *   and nothing else, writing nothing. The website's status matrix reads
 *   it (apps/site/scripts/generate-reference.mjs).
 */

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const ROOT_DIR = path.resolve(__dirname, "../../");
const STATUS_PATH = path.join(ROOT_DIR, "docs/status.md");
const args = new Set(process.argv.slice(2));
const INTERNAL_COMPONENT_NAMES = new Set(["GlassSettingsPanel"]);
// Folders under a platform's components root that hold no component. Compose
// keeps KozmosTransitions in components/Motion; iOS keeps it beside the
// components (Sources/KozmosTransitions.swift), and React has none. React's
// Dashboard keeps the rules its modules share with Vue's in dashboard/recipes.
// Charts holds four parts, which CHARTS names.
const NON_COMPONENT_DIRECTORIES = new Set(["Charts", "Motion", "recipes"]);
// The parts Storybook files under SDK/ (laneDrift, below, holds this list to
// those titles).
const PRODUCT_SDK_COMPONENT_NAMES = new Set([
  "AICompanionPanel",
  "AIInputBar",
  "AIMessage",
  "AIMessageList",
  "AISearchButton",
  "AdaptiveMapShell",
  "ArrivalPanel",
  "RouteLocationField",
  "RouteSetupPanel",
  "BrowseCategoriesPanel",
  "CategoryField",
  "CategoryTile",
  "ClientAppBanner",
  "DirectionStep",
  "FloorSelector",
  "Itinerary",
  "LanguageSwitcher",
  "MapAttribution",
  "MapHeaderScrim",
  "MapInfoPanel",
  "LocationPin",
  "MapControlsGroup",
  "MapControlButton",
  "ManoeuvreCard",
  "MapOverlay",
  "MapStatusPill",
  "MapView",
  "NavigationAnnouncer",
  "POICard",
  "POIDetailPanel",
  "POIMediaGallery",
  "POIResultCard",
  "POIResultGroup",
  "POIResultList",
  "RouteProgressRail",
  "RouteSummary",
  "RouteOptionCard",
  "RoutePreviewPanel",
  "RoutingInputGroup",
  "SaveLocationCard",
  "SearchBar",
  "SearchMatchList",
  "UserLocationMarker",
  "WayfindingCard",
]);
// The parts Pointr's SDK does not have yet, from Storybook's catalogue.
const { notInTheSdkYet }: { notInTheSdkYet: string[] } = JSON.parse(
  fs.readFileSync(
    path.join(ROOT_DIR, "scripts/storybook/catalogue.json"),
    "utf-8",
  ),
);
// NavigationAnnouncer is nonvisual too, but Storybook files it under SDK/, so
// it is in that lane; it still expects no Code Connect (below).
const CODE_ONLY_UTILITY_COMPONENT_NAMES = new Set([
  "Heading",
  "Label",
  "Text",
  "ThemeProvider",
]);
const PLATFORM_FORM_FACTOR_COMPONENT_NAMES = new Set([
  "DynamicIsland",
  "FeedbackCard",
]);
const CODE_CONNECT_NOT_APPLICABLE_REASONS: Record<string, string> = {
  Heading:
    "Typography primitive maintained through text styles/tokens rather than a Figma component set.",
  Label:
    "Typography/form-label primitive maintained through text styles/tokens and FieldWrapper anatomy.",
  NavigationAnnouncer:
    "Nonvisual accessibility utility with no visible Figma component anatomy.",
  Text: "Typography primitive maintained through text styles/tokens rather than a Figma component set.",
  ThemeProvider:
    "Runtime provider infrastructure; it does not have a visible Figma component set.",
};
// A native part that lives outside the Components/<Name>/<Name> convention,
// and the declaration that shows it is there. SwiftUI's Surface view,
// `KozmosSurface` (GAP-207, 0.17.0), sits in Sources/KozmosSurface.swift
// beside `KozmosSurfaceModifier`, which every other part's surface is drawn
// with; looking only in Components/Surface/ reported Surface as missing on
// SwiftUI, and every page built from this report said so.
const NATIVE_COMPONENT_FILE_OVERRIDES: Record<
  "ios" | "android",
  Record<string, { file: string; declares: RegExp }>
> = {
  ios: {
    Surface: {
      file: "packages/ios/Sources/KozmosSurface.swift",
      declares: /^public struct KozmosSurface\b[^\n]*:\s*View\s*\{/m,
    },
  },
  android: {},
};

/** Whether a native part is built: its conventional file, or its override's declaration. */
function hasNativeComponent(
  platform: "ios" | "android",
  name: string,
  conventional: string,
): boolean {
  const override = NATIVE_COMPONENT_FILE_OVERRIDES[platform][name];
  if (!override) return exists(conventional);
  return exists(override.file) && override.declares.test(read(override.file));
}

// The charts (decision 277): on the web a package of their own, natively one
// folder, Charts. Several share a file, so each is found by its declaration,
// in the file of that name on both natives.
const CHARTS_ROOT = "packages/charts";
const CHARTS: Record<string, string> = {
  BarChart: "PlotChart",
  DonutChart: "DonutChart",
  LineChart: "PlotChart",
  MapChartLegend: "MapChartLegend",
};
for (const [name, file] of Object.entries(CHARTS)) {
  NATIVE_COMPONENT_FILE_OVERRIDES.ios[name] = {
    file: `packages/ios/Sources/Components/Charts/${file}.swift`,
    declares: new RegExp(
      `^public struct Kozmos${name}\\b[^\\n]*:\\s*View\\s*\\{`,
      "m",
    ),
  };
  NATIVE_COMPONENT_FILE_OVERRIDES.android[name] = {
    file: `packages/android/src/main/java/com/kozmos/components/Charts/${file}.kt`,
    declares: new RegExp(`^fun Kozmos${name}\\(`, "m"),
  };
}

/** Whether one of the charts package's files says a name. */
const inCharts = (file: string, pattern: RegExp) =>
  exists(`${CHARTS_ROOT}/${file}`) &&
  pattern.test(read(`${CHARTS_ROOT}/${file}`));

const CODE_CONNECT_FILE_OVERRIDES: Record<
  "web" | "ios" | "android",
  Record<string, string>
> = {
  web: {
    FieldWrapper:
      "packages/react/src/components/FieldWrapper/FormField.figma.tsx",
  },
  ios: {},
  android: {},
};

type ComponentLaneId =
  | "core"
  | "code-only"
  | "product-sdk"
  | "platform-form-factor"
  | "dashboard"
  | "charts";

const COMPONENT_LANES: Array<{
  id: ComponentLaneId;
  title: string;
  description: string;
}> = [
  {
    id: "core",
    title: "Core",
    description:
      "Domain-neutral design-system components expected to reach Figma, Code Connect, and platform parity.",
  },
  {
    id: "code-only",
    title: "Code-Only / Utility",
    description:
      "Runtime, typography, or nonvisual primitives that are intentionally not Figma component sets.",
  },
  {
    id: "product-sdk",
    title: "Product / SDK",
    description:
      "Map, wayfinding, CMS, dashboard, or product-specific compositions that should consume Core primitives.",
  },
  {
    id: "platform-form-factor",
    title: "Platform / Form-Factor",
    description:
      "Dynamic Island, watch, kiosk, spatial, landscape, and other device-specific surfaces that need separate platform validation before Core promotion.",
  },
  {
    id: "dashboard",
    title: "Dashboard",
    description:
      "Pointr Cloud's Dashboard modules (decision 88): web parts built from Core, shipped from @kozmos-ds/react/dashboard with dashboard.css (decision 183), with Figma and no SwiftUI or Compose counterpart.",
  },
  {
    id: "charts",
    title: "Charts",
    description:
      "Charts, and the legend of a chart on the map (decision 277). On the web they are a package of their own, @kozmos-ds/charts, on npm from Kozmos 0.21.0; on iOS and Android they are in Kozmos itself.",
  },
];

// The Dashboard modules live under packages/react/src/dashboard, one folder
// each, and are exported by its index.ts, not the package's (decision 183).
// A folder there is a module; Storybook files each under Dashboard/.
const DASHBOARD_ROOT = "packages/react/src/dashboard";
// Vue's own, exported as Kozmos<Name> by its index.ts
// (@kozmos-ds/vue/dashboard).
const VUE_DASHBOARD_ROOT = "packages/vue/src/dashboard";

/** The folder a web component lives in: the charts', a Dashboard module's, or Core's. */
const webDir = (name: string) =>
  name in CHARTS
    ? `${CHARTS_ROOT}/src/react`
    : exists(`${DASHBOARD_ROOT}/${name}/${name}.tsx`)
      ? `${DASHBOARD_ROOT}/${name}`
      : `packages/react/src/components/${name}`;

const PATHS = {
  web: {
    root: "packages/react/src/components",
    component: (name: string) => `${webDir(name)}/${name}.tsx`,
    story: (name: string) =>
      name in CHARTS
        ? `apps/docs/stories/charts/${name}.stories.tsx`
        : `${webDir(name)}/${name}.stories.tsx`,
    test: (name: string) => `${webDir(name)}/${name}.test.tsx`,
    figma: (name: string) =>
      CODE_CONNECT_FILE_OVERRIDES.web[name] ??
      `${webDir(name)}/${name}.figma.tsx`,
    barrel: (name: string) => `${webDir(name)}/index.ts`,
  },
  ios: {
    root: "packages/ios/Sources/Components",
    component: (name: string) =>
      `packages/ios/Sources/Components/${name}/${name}.swift`,
    figma: (name: string) =>
      CODE_CONNECT_FILE_OVERRIDES.ios[name] ??
      `packages/ios/Sources/Components/${name in CHARTS ? "Charts" : name}/${name}.figma.swift`,
  },
  android: {
    root: "packages/android/src/main/java/com/kozmos/components",
    component: (name: string) =>
      `packages/android/src/main/java/com/kozmos/components/${name}/${name}.kt`,
    figma: (name: string) =>
      CODE_CONNECT_FILE_OVERRIDES.android[name] ??
      `packages/android/src/main/java/com/kozmos/components/${name in CHARTS ? "Charts" : name}/${name}.figma.kt`,
  },
};

interface ComponentStatus {
  name: string;
  lane: ComponentLaneId;
  codeConnectApplicable: boolean;
  codeConnectReason?: string;
  web: {
    component: boolean;
    story: boolean;
    test: boolean;
    figmaFile: boolean;
    codeConnect: boolean;
    barrel: boolean;
    exported: boolean;
  };
  ios: {
    component: boolean;
    figmaFile: boolean;
    codeConnect: boolean;
  };
  android: {
    component: boolean;
    figmaFile: boolean;
    codeConnect: boolean;
  };
}

function exists(repoPath: string): boolean {
  return fs.existsSync(path.join(ROOT_DIR, repoPath));
}

function read(repoPath: string): string {
  return fs.readFileSync(path.join(ROOT_DIR, repoPath), "utf-8");
}

function hasRealCodeConnectMapping(repoPath: string): boolean {
  if (!exists(repoPath)) return false;

  const content = read(repoPath);
  const placeholderPatterns = [
    /node-id=TBD/i,
    /TODO:\s*Replace node-id/i,
    /^\s*\/\/\s*Placeholder\b/im,
    /BUTTON_NODE_ID/,
    /FILE_KEY/,
    /https:\/\/(?:www\.)?figma\.com\/(?:file|design)\/XXXXX/i,
  ];

  if (placeholderPatterns.some((pattern) => pattern.test(content))) {
    return false;
  }

  return /figma\.connect\(|@FigmaConnect|figmaNodeUrl|FigmaConnect\(/.test(
    content,
  );
}

function hasCodeConnectFile(repoPath: string): boolean {
  return exists(repoPath);
}

function readComponentDirectories(repoPath: string): string[] {
  const absPath = path.join(ROOT_DIR, repoPath);
  if (!fs.existsSync(absPath)) return [];

  return fs
    .readdirSync(absPath)
    .filter((name) => fs.statSync(path.join(absPath, name)).isDirectory())
    .filter((name) => !INTERNAL_COMPONENT_NAMES.has(name))
    .filter((name) => !NON_COMPONENT_DIRECTORIES.has(name))
    .sort((a, b) => a.localeCompare(b));
}

function discoverComponents(): string[] {
  const names = new Set<string>([
    ...readComponentDirectories(PATHS.web.root),
    ...readComponentDirectories(DASHBOARD_ROOT),
    ...readComponentDirectories(PATHS.ios.root),
    ...readComponentDirectories(PATHS.android.root),
    ...Object.keys(CHARTS),
  ]);

  return [...names].sort((a, b) => a.localeCompare(b));
}

function codeConnectReason(name: string): string | undefined {
  return CODE_CONNECT_NOT_APPLICABLE_REASONS[name];
}

function componentLane(name: string): ComponentLaneId {
  if (exists(`${DASHBOARD_ROOT}/${name}`)) return "dashboard";
  if (name in CHARTS) return "charts";
  if (CODE_ONLY_UTILITY_COMPONENT_NAMES.has(name)) return "code-only";
  if (PRODUCT_SDK_COMPONENT_NAMES.has(name)) return "product-sdk";
  if (PLATFORM_FORM_FACTOR_COMPONENT_NAMES.has(name))
    return "platform-form-factor";
  return "core";
}

/**
 * Storybook's titles say what an SDK part is (owner, 2026-10-16): a component
 * whose own stories are filed under `SDK/` is in the Product / SDK lane, and
 * every component in that lane has its stories there. The lists above are
 * kept by hand, so this holds them to the titles: the status page once put
 * twelve SDK parts (SearchBar, the AI family, CategoryField, Itinerary,
 * ManoeuvreCard, NavigationAnnouncer, POIResultGroup, RouteProgressRail) in
 * Core and Code-Only while Storybook filed them under SDK. A component with
 * no React story of its own has no title to agree with and is left to its
 * list.
 */
function laneDrift(statuses: ComponentStatus[]): string[] {
  const problems: string[] = [];
  for (const status of statuses) {
    const file = PATHS.web.story(status.name);
    if (!exists(file)) continue;
    const { title } = readStories(read(file), file);
    if (typeof title !== "string") {
      problems.push(`${status.name}: ${file} has no Storybook title`);
      continue;
    }
    const filedAsDashboard = title.startsWith("Dashboard/");
    const inDashboardLane = status.lane === "dashboard";
    if (filedAsDashboard !== inDashboardLane) {
      problems.push(
        inDashboardLane
          ? `${status.name}: it is a Dashboard module, but Storybook files it as ${title}`
          : `${status.name}: Storybook files it as ${title}, but it is not under ${DASHBOARD_ROOT}`,
      );
      continue;
    }
    if (title.startsWith("Charts/") !== (status.lane === "charts")) {
      problems.push(
        `${status.name}: Storybook files it as ${title}, but its lane is ${laneTitle(status.lane)}`,
      );
      continue;
    }
    const filedAsSdk = title.startsWith("SDK/");
    const inSdkLane = status.lane === "product-sdk";
    if (filedAsSdk && !inSdkLane)
      problems.push(
        `${status.name}: Storybook files it as ${title}, but its lane is ${laneTitle(status.lane)}`,
      );
    else if (!filedAsSdk && inSdkLane)
      problems.push(
        `${status.name}: its lane is Product / SDK, but Storybook files it as ${title}`,
      );
  }
  return problems;
}

async function checkExports(componentNames: string[]): Promise<Set<string>> {
  const indexPath = path.join(ROOT_DIR, "packages/react/src/index.ts");
  const dashboardIndexPath = path.join(ROOT_DIR, DASHBOARD_ROOT, "index.ts");
  const exportedSet = new Set<string>();

  if (fs.existsSync(indexPath)) {
    const content = fs.readFileSync(indexPath, "utf-8");
    componentNames.forEach((name) => {
      if (content.includes(`./components/${name}`)) {
        exportedSet.add(name);
      }
    });
  }
  // A chart is exported by its own package.
  for (const name of Object.keys(CHARTS)) {
    if (inCharts("src/index.ts", new RegExp(`\\b${name},`)))
      exportedSet.add(name);
  }
  // A Dashboard module is exported by the ./dashboard entry.
  if (fs.existsSync(dashboardIndexPath)) {
    const content = fs.readFileSync(dashboardIndexPath, "utf-8");
    componentNames.forEach((name) => {
      if (
        exists(`${DASHBOARD_ROOT}/${name}`) &&
        new RegExp(`["']\\./${name}(?:/${name})?["']`).test(content)
      )
        exportedSet.add(name);
    });
  }

  return exportedSet;
}

/** Whether a chart is named by a test: they share theirs, in tests/ and e2e/. */
function chartIsTested(name: string): boolean {
  return ["tests", "e2e"].some((folder) => {
    const files = path.join(ROOT_DIR, CHARTS_ROOT, folder);
    return (
      fs.existsSync(files) &&
      fs
        .readdirSync(files)
        .filter((file) => /\.(test|spec)\.tsx?$/.test(file))
        .some((file) =>
          inCharts(`${folder}/${file}`, new RegExp(`\\b(Kozmos)?${name}\\b`)),
        )
    );
  });
}

async function runCheck() {
  const json = args.has("--json");
  if (!json) {
    console.log("🔍 Checking Component Implementation Status...");
    console.log(`📂 Root: ${ROOT_DIR}\n`);
  }

  const components = discoverComponents();
  const exportedComponents = await checkExports(components);
  const statuses: ComponentStatus[] = [];

  for (const component of components) {
    const webFigmaPath = PATHS.web.figma(component);
    const iosFigmaPath = PATHS.ios.figma(component);
    const androidFigmaPath = PATHS.android.figma(component);
    const notApplicableReason = codeConnectReason(component);
    const codeConnectApplicable = !notApplicableReason;

    statuses.push({
      name: component,
      lane: componentLane(component),
      codeConnectApplicable,
      codeConnectReason: notApplicableReason,
      web: {
        component:
          component in CHARTS
            ? inCharts(
                "src/react/charts.tsx",
                new RegExp(`^export const ${component}\\b`, "m"),
              )
            : exists(PATHS.web.component(component)),
        story: exists(PATHS.web.story(component)),
        test:
          component in CHARTS
            ? chartIsTested(component)
            : exists(PATHS.web.test(component)),
        figmaFile: codeConnectApplicable && hasCodeConnectFile(webFigmaPath),
        codeConnect:
          codeConnectApplicable && hasRealCodeConnectMapping(webFigmaPath),
        barrel:
          component in CHARTS
            ? exists(`${CHARTS_ROOT}/src/index.ts`)
            : exists(PATHS.web.barrel(component)),
        exported: exportedComponents.has(component),
      },
      ios: {
        component: hasNativeComponent(
          "ios",
          component,
          PATHS.ios.component(component),
        ),
        figmaFile: codeConnectApplicable && hasCodeConnectFile(iosFigmaPath),
        codeConnect:
          codeConnectApplicable && hasRealCodeConnectMapping(iosFigmaPath),
      },
      android: {
        component: hasNativeComponent(
          "android",
          component,
          PATHS.android.component(component),
        ),
        figmaFile:
          codeConnectApplicable && hasCodeConnectFile(androidFigmaPath),
        codeConnect:
          codeConnectApplicable && hasRealCodeConnectMapping(androidFigmaPath),
      },
    });
  }

  if (json) {
    process.stdout.write(
      `${JSON.stringify({ lanes: COMPONENT_LANES, components: statuses }, null, 2)}\n`,
    );
    return;
  }

  printTable(statuses);

  const drift = laneDrift(statuses);
  if (drift.length > 0) {
    console.error(
      `\n❌ ${drift.length} lane(s) disagree with Storybook's SDK/ titles. Move each component into PRODUCT_SDK_COMPONENT_NAMES or out of it in scripts/skills/check-completion.ts, or retitle its stories:\n${drift.map((line) => `  - ${line}`).join("\n")}`,
    );
    process.exit(1);
  }

  const markdown = await formatMarkdown(generateMarkdown(statuses));

  if (args.has("--check")) {
    const current = fs.existsSync(STATUS_PATH)
      ? fs.readFileSync(STATUS_PATH, "utf-8")
      : "";
    if (current !== markdown) {
      console.error(
        "\n❌ docs/status.md is out of date. Run `pnpm tsx scripts/skills/check-completion.ts --write` and commit the result.",
      );
      process.exit(1);
    }
    console.log("\n✅ docs/status.md is up to date.");
  } else if (args.has("--write") || !args.has("--no-write")) {
    fs.writeFileSync(STATUS_PATH, markdown);
    console.log("\n✅ docs/status.md updated.");
  }

  printSummary(statuses);
}

function printTable(statuses: ComponentStatus[]) {
  const headers = [
    "Component",
    "Lane",
    "Web (C)",
    "Web (S)",
    "Web (T)",
    "Web (CCF)",
    "Web (CCL)",
    "Web (B)",
    "Web (E)",
    "iOS (C)",
    "iOS (CCF)",
    "iOS (CCL)",
    "And (C)",
    "And (CCF)",
    "And (CCL)",
  ];

  const pad = (str: string, len: number) => str.padEnd(len);
  const colWidths = [22, 24, 8, 8, 8, 8, 8, 8, 8, 8, 8, 8, 8, 8, 8];
  const rowLine = colWidths.map((w) => "-".repeat(w)).join(" | ");

  console.log(headers.map((h, i) => pad(h, colWidths[i])).join(" | "));
  console.log(rowLine);

  statuses.forEach((s) => {
    const codeConnectIcon = (value: boolean) =>
      s.codeConnectApplicable ? icon(value) : "—";
    const row = [
      s.name,
      laneTitle(s.lane),
      icon(s.web.component),
      icon(s.web.story),
      icon(s.web.test),
      codeConnectIcon(s.web.figmaFile),
      codeConnectIcon(s.web.codeConnect),
      icon(s.web.barrel),
      icon(s.web.exported),
      icon(s.ios.component),
      codeConnectIcon(s.ios.figmaFile),
      codeConnectIcon(s.ios.codeConnect),
      icon(s.android.component),
      codeConnectIcon(s.android.figmaFile),
      codeConnectIcon(s.android.codeConnect),
    ];
    console.log(row.map((c, i) => pad(c, colWidths[i])).join(" | "));
  });
}

function generateMarkdown(statuses: ComponentStatus[]): string {
  const headers = [
    "Component",
    "Web (Comp)",
    "Web (Story)",
    "Web (Test)",
    "Web (Code Connect File)",
    "Web (Code Connect Linked)",
    "Web (Barrel)",
    "Web (Export)",
    "iOS (Comp)",
    "iOS (Code Connect File)",
    "iOS (Code Connect Linked)",
    "Android (Comp)",
    "Android (Code Connect File)",
    "Android (Code Connect Linked)",
  ];

  let md = "# Kozmos Design System - Implementation Status\n\n";
  md +=
    "Generated from the component directories by `scripts/skills/check-completion.ts`.\n\n";
  md +=
    "`Code Connect File` means a scaffold or mapping file exists. `Code Connect Linked` means the mapping uses a real Figma node ID and has no placeholder markers such as `node-id=TBD`.\n\n" +
    "Variant and API parity are **not** covered here. Run `pnpm components:variant:check` and see `docs/component-variant-gap-analysis.md` for which variant axes and values each platform can actually express, and `pnpm native:props:check` for every React prop SwiftUI and Compose do not take by name, each recorded in `scripts/native-prop-parity.json` as an idiom, a decision or an open register row.\n\n";
  md +=
    "`—` means Code Connect is not expected because the component is a code-only, nonvisual, provider, or typography-token primitive.\n\n";
  md +=
    "Internal-only component directories are excluded from the table. Current exclusions: " +
    [...INTERNAL_COMPONENT_NAMES]
      .sort((a, b) => a.localeCompare(b))
      .join(", ") +
    ".\n\n";
  md +=
    "Folders in a platform's component directory that hold no component of their name are skipped too: " +
    [...NON_COMPONENT_DIRECTORIES]
      .sort((a, b) => a.localeCompare(b))
      .join(", ") +
    ".\n\n";

  md += "## Scope Of This Report\n\n";
  md +=
    "A checkmark confirms repository structure only: the expected implementation, story, test, export, or Code Connect mapping file was found. It does not grade the depth or correctness of that file.\n\n";
  md +=
    "This report does **not** prove visual fidelity, accessibility conformance, behavioral completeness, responsive coverage, API parity between React, Vue, SwiftUI, and Compose, meaningful test assertions, or production readiness. Those require separate contract, interaction, accessibility, visual-regression, and cross-platform review gates. Vue is not included in these tables; the Dashboard and Charts sections say which of theirs Vue has.\n\n";

  md += "## Lane Summary\n\n";
  md += generateLaneSummary(statuses);

  for (const lane of COMPONENT_LANES) {
    const laneStatuses = statuses.filter((s) => s.lane === lane.id);
    if (laneStatuses.length === 0) continue;

    md += `\n## ${lane.title}\n\n`;
    md += `${lane.description}\n\n`;
    md += `| ${headers.join(" | ")} |\n`;
    md += `| ${headers.map(() => "---").join(" | ")} |\n`;

    laneStatuses.forEach((s) => {
      const codeConnectIcon = (value: boolean) =>
        s.codeConnectApplicable ? icon(value) : "—";
      const row = [
        s.name,
        icon(s.web.component),
        icon(s.web.story),
        icon(s.web.test),
        codeConnectIcon(s.web.figmaFile),
        codeConnectIcon(s.web.codeConnect),
        icon(s.web.barrel),
        icon(s.web.exported),
        icon(s.ios.component),
        codeConnectIcon(s.ios.figmaFile),
        codeConnectIcon(s.ios.codeConnect),
        icon(s.android.component),
        codeConnectIcon(s.android.figmaFile),
        codeConnectIcon(s.android.codeConnect),
      ];
      md += `| ${row.join(" | ")} |\n`;
    });
    if (lane.id === "product-sdk")
      md += `\nNot in the SDK yet, so used only when asked for by name: ${notInTheSdkYet.join(", ")}.\n`;
    if (lane.id === "dashboard") md += `\n${vueDashboardLine(laneStatuses)}\n`;
    if (lane.id === "charts") md += `\n${vueChartsLine(laneStatuses)}\n`;
  }

  const notApplicable = statuses.filter((s) => !s.codeConnectApplicable);
  if (notApplicable.length > 0) {
    md += "\n## Code Connect Not Applicable\n\n";
    notApplicable.forEach((s) => {
      md += `- ${s.name}: ${s.codeConnectReason}\n`;
    });
  }

  md += "\n## Summary\n";
  md += summaryLines(statuses)
    .map((line) => `- ${line}`)
    .join("\n");
  md += "\n";

  return md;
}

/**
 * Which Dashboard modules Vue has, each with its component, its story file
 * and its export from Vue's Dashboard entry, and which it has not.
 */
function vueDashboardLine(modules: ComponentStatus[]): string {
  const index = path.join(ROOT_DIR, VUE_DASHBOARD_ROOT, "index.ts");
  const exported = fs.existsSync(index) ? fs.readFileSync(index, "utf-8") : "";
  const inVue = ({ name }: ComponentStatus) =>
    exists(`${VUE_DASHBOARD_ROOT}/${name}/${name}.ts`) &&
    exists(`${VUE_DASHBOARD_ROOT}/${name}/${name}.stories.ts`) &&
    new RegExp(`\\bKozmos${name}\\b`).test(exported);
  const names = (list: ComponentStatus[]) =>
    list.map(({ name }) => name).join(", ") || "none";
  return `Vue has ${names(modules.filter(inVue))}, each with a component, a story file and an export from \`@kozmos-ds/vue/dashboard\`. Not in Vue yet: ${names(modules.filter((status) => !inVue(status)))}.`;
}

/** Which charts Vue has, by its entry of the charts package and its stories. */
function vueChartsLine(charts: ComponentStatus[]): string {
  const inVue = ({ name }: ComponentStatus) =>
    inCharts(
      "src/vue/index.ts",
      new RegExp(`^export const Kozmos${name}\\b`, "m"),
    ) && exists(`apps/docs/stories-vue/charts/${name}.stories.ts`);
  const names = (list: ComponentStatus[]) =>
    list.map(({ name }) => name).join(", ") || "none";
  return `Vue has ${names(charts.filter(inVue))}, each with a component and a story file, from \`@kozmos-ds/charts/vue\`. Not in Vue yet: ${names(charts.filter((status) => !inVue(status)))}.`;
}

async function formatMarkdown(markdown: string): Promise<string> {
  const config = (await prettier.resolveConfig(STATUS_PATH)) ?? {};

  return prettier.format(markdown, {
    ...config,
    parser: "markdown",
  });
}

function printSummary(statuses: ComponentStatus[]) {
  console.log("\n📊 Summary:");
  summaryLines(statuses).forEach((line) => console.log(line));
}

function generateLaneSummary(statuses: ComponentStatus[]): string {
  const headers = [
    "Lane",
    "Components",
    "Web",
    "Web Tests",
    "Web CCL",
    "iOS",
    "iOS CCL",
    "Android",
    "Android CCL",
  ];

  let md = `| ${headers.join(" | ")} |\n`;
  md += `| ${headers.map(() => "---").join(" | ")} |\n`;

  for (const lane of COMPONENT_LANES) {
    const laneStatuses = statuses.filter((s) => s.lane === lane.id);
    if (laneStatuses.length === 0) continue;

    md += `| ${[
      lane.title,
      laneStatuses.length.toString(),
      ratio(laneStatuses, (s) => s.web.component),
      ratio(laneStatuses, (s) => s.web.test),
      codeConnectRatio(laneStatuses, (s) => s.web.codeConnect),
      ratio(laneStatuses, (s) => s.ios.component),
      codeConnectRatio(laneStatuses, (s) => s.ios.codeConnect),
      ratio(laneStatuses, (s) => s.android.component),
      codeConnectRatio(laneStatuses, (s) => s.android.codeConnect),
    ].join(" | ")} |\n`;
  }

  return `${md}\n`;
}

function summaryLines(statuses: ComponentStatus[]): string[] {
  const total = statuses.length;
  const codeConnectApplicableStatuses = statuses.filter(
    (status) => status.codeConnectApplicable,
  );
  const codeConnectTotal = codeConnectApplicableStatuses.length;
  const count = (selector: (status: ComponentStatus) => boolean) =>
    statuses.filter(selector).length;
  const codeConnectCount = (selector: (status: ComponentStatus) => boolean) =>
    codeConnectApplicableStatuses.filter(selector).length;

  return [
    `Web components: ${count((s) => s.web.component)}/${total}`,
    `Web stories: ${count((s) => s.web.story)}/${total}`,
    `Web tests: ${count((s) => s.web.test)}/${total}`,
    `Web Code Connect files: ${codeConnectCount((s) => s.web.figmaFile)}/${codeConnectTotal}`,
    `Web Code Connect scaffolds: ${codeConnectCount((s) => s.web.figmaFile && !s.web.codeConnect)}/${codeConnectTotal}`,
    `Web Code Connect linked: ${codeConnectCount((s) => s.web.codeConnect)}/${codeConnectTotal}`,
    `iOS components: ${count((s) => s.ios.component)}/${total}`,
    `iOS Code Connect files: ${codeConnectCount((s) => s.ios.figmaFile)}/${codeConnectTotal}`,
    `iOS Code Connect scaffolds: ${codeConnectCount((s) => s.ios.figmaFile && !s.ios.codeConnect)}/${codeConnectTotal}`,
    `iOS Code Connect linked: ${codeConnectCount((s) => s.ios.codeConnect)}/${codeConnectTotal}`,
    `Android components: ${count((s) => s.android.component)}/${total}`,
    `Android Code Connect files: ${codeConnectCount((s) => s.android.figmaFile)}/${codeConnectTotal}`,
    `Android Code Connect scaffolds: ${codeConnectCount((s) => s.android.figmaFile && !s.android.codeConnect)}/${codeConnectTotal}`,
    `Android Code Connect linked: ${codeConnectCount((s) => s.android.codeConnect)}/${codeConnectTotal}`,
    `Code Connect not applicable: ${count((s) => !s.codeConnectApplicable)}/${total}`,
  ];
}

function laneTitle(lane: ComponentLaneId): string {
  return (
    COMPONENT_LANES.find((definition) => definition.id === lane)?.title ?? lane
  );
}

function ratio(
  statuses: ComponentStatus[],
  selector: (status: ComponentStatus) => boolean,
): string {
  return `${statuses.filter(selector).length}/${statuses.length}`;
}

function codeConnectRatio(
  statuses: ComponentStatus[],
  selector: (status: ComponentStatus) => boolean,
): string {
  const applicableStatuses = statuses.filter(
    (status) => status.codeConnectApplicable,
  );
  if (applicableStatuses.length === 0) return "—";
  return `${applicableStatuses.filter(selector).length}/${applicableStatuses.length}`;
}

function icon(bool: boolean): string {
  return bool ? "✅" : "❌";
}

runCheck();
