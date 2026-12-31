import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { afterEach, describe, expect, it } from "vitest";
import {
  planPort,
  PortRefusal,
  storiesLayout,
  storyNameId,
  writePort,
} from "../scripts/port";

/**
 * The porting kit's scaffold (`pnpm --filter @kozmos-ds/vue port <Name>`,
 * PORTING.md): it refuses a part that is already native and never
 * overwrites, and it names the API as the contract does. Each case writes
 * into a copy of the package's two edited files, never into the package.
 */
const PACKAGE = path.resolve(__dirname, "..");
let roots: string[] = [];
afterEach(() => {
  for (const root of roots) fs.rmSync(root, { recursive: true, force: true });
  roots = [];
});

/**
 * A scratch package holding copies of the files the scaffold edits, each
 * entry's index, test/ports.ts and the repository's Vue story register, and
 * of the bridge's index, which it reads.
 */
function scratch() {
  const repository = fs.mkdtempSync(path.join(os.tmpdir(), "kozmos-port-"));
  roots.push(repository);
  const root = path.join(repository, "packages/vue");
  for (const file of [
    "src/index.ts",
    "src/dashboard/index.ts",
    "src/react-bridge/index.ts",
    "test/ports.ts",
    "../../scripts/vue/coverage.mjs",
  ]) {
    fs.mkdirSync(path.dirname(path.join(root, file)), { recursive: true });
    fs.copyFileSync(path.join(PACKAGE, file), path.join(root, file));
  }
  return root;
}

/**
 * The scratch package as it was before `vue`'s port: its export out of its
 * entry's index, and its entry in test/ports.ts and its stories in the
 * register out of reach, so the scaffold plans it again.
 */
function before(root: string, vue: string, entry = "src/index.ts") {
  const index = path.join(root, entry);
  fs.writeFileSync(
    index,
    fs
      .readFileSync(index, "utf8")
      .split("\n")
      .filter((line) => !new RegExp(`\\b${vue}\\b`).test(line))
      .join("\n"),
  );
  const ports = path.join(root, "test/ports.ts");
  fs.writeFileSync(
    ports,
    fs
      .readFileSync(ports, "utf8")
      .replace(`vue: "${vue}"`, `vue: "${vue}Ported"`),
  );
  const register = path.join(root, "../../scripts/vue/coverage.mjs");
  const id = vue.replace(/^Kozmos/, "").toLowerCase();
  fs.writeFileSync(
    register,
    fs.readFileSync(register, "utf8").replaceAll(`-${id}--`, `-${id}-ported--`),
  );
  return root;
}
/** The part the cases scaffold, as it was before its port (Vue SDK S6). */
const beforeCard = () => before(scratch(), "KozmosRouteOptionCard");

/**
 * WayfindingCard as it was while it was bridged: its wrapper in the bridge,
 * a stories file drawing it, and its stories in the register, each with the
 * interaction the Vue suites drove it with.
 */
function bridgedCard() {
  const root = before(scratch(), "KozmosWayfindingCard");
  fs.appendFileSync(
    path.join(root, "src/react-bridge/index.ts"),
    "export const KozmosWayfindingCard = createVueWrapper(WayfindingCard);\n",
  );
  const stories = path.join(root, BRIDGED_STORIES);
  fs.mkdirSync(path.dirname(stories), { recursive: true });
  fs.writeFileSync(
    stories,
    `import { KozmosMapOverlay } from "../../index";
import {
  KozmosWayfindingCard,
  KozmosWayfindingInputRow,
} from "../../react-bridge";

export default {
  title: "Vue/WayfindingCard",
  component: KozmosWayfindingCard,
};

export const WayfindingFlow = { args: { title: "Building Navigation" } };

export const InsideMapOverlay = { args: { title: "Building Navigation" } };
`,
  );
  const register = path.join(root, "../../scripts/vue/coverage.mjs");
  fs.writeFileSync(
    register,
    fs.readFileSync(register, "utf8").replace(
      "export const VUE_STORIES = {",
      `$&
  "vue-wayfindingcard--wayfinding-flow": { interaction: "wayfinding-swap" },
  "vue-wayfindingcard--inside-map-overlay": {
    interaction: "wayfinding-swap",
  },`,
    ),
  );
  return root;
}
const BRIDGED_STORIES =
  "src/components/WayfindingCard/WayfindingCard.stories.ts";

const file = (plan: ReturnType<typeof planPort>, name: string) =>
  plan.files.find((f) => f.file === name)?.content ?? "";

// Each plan reads React's built types, which takes seconds on CI's runners:
// "refuses a name React does not export" timed out at Vitest's 5 s there
// (20 Nov), as the react-dom event table did before #527 gave it 30 s.
describe("port <Name>", { timeout: 30_000 }, () => {
  // The part the cases scaffold is RouteOptionCard, planned in a scratch
  // package from before its port (Vue SDK S6).
  it("refuses a part that is already native", () => {
    expect(() => planPort("Button", scratch())).toThrow(PortRefusal);
    expect(() => planPort("Button", scratch())).toThrow(/already native/);
  });

  it("refuses a name React does not export", () => {
    expect(() => planPort("NotAKozmosPart", scratch())).toThrow(
      /no part NotAKozmosPart/,
    );
    expect(() => planPort("routeOptionCard", scratch())).toThrow(PortRefusal);
  });

  it("never overwrites a file", () => {
    const root = beforeCard();
    const existing = path.join(
      root,
      "src/components/RouteOptionCard/RouteOptionCard.ts",
    );
    fs.mkdirSync(path.dirname(existing), { recursive: true });
    fs.writeFileSync(existing, "// the porter's own work\n");
    expect(() => planPort("RouteOptionCard", root)).toThrow(
      /exists: the scaffold never overwrites/,
    );
    expect(fs.readFileSync(existing, "utf8")).toBe(
      "// the porter's own work\n",
    );
  });

  // POICard, SearchBar and WayfindingCard had Vue stories while bridged:
  // files drawing the bridge's wrapper, which the port replaces (SDK S0).
  // WayfindingCard's were the last, read here as they were (bridgedCard).
  it("replaces a bridged part's stories file, and names what it drew", async () => {
    const root = bridgedCard();
    const old = BRIDGED_STORIES;
    const plan = planPort("WayfindingCard", root);
    const stories = plan.files.find((f) => f.file === old)!;
    // React's stories, under React's title, drawing the native part.
    expect(stories.edit).toBe(true);
    expect(stories.content).toContain(
      'title: "Vue/SDK/Navigation/WayfindingCard"',
    );
    expect(stories.content).toContain(
      'import { KozmosWayfindingCard } from "../../index";',
    );
    expect(stories.content).not.toContain("react-bridge");
    // The old stories' register entries go, the new ones come in.
    const register = file(plan, "../../scripts/vue/coverage.mjs");
    expect(register).not.toContain('"vue-wayfindingcard--wayfinding-flow"');
    expect(register).not.toContain('"vue-wayfindingcard--inside-map-overlay"');
    expect(register).toContain(
      '"vue-sdk-navigation-wayfindingcard--inside-map-overlay": {',
    );
    // The porter is told what the bridge's stories drew and checked.
    const next = plan.next.join("\n");
    expect(next).toContain(`${old} drew the bridge's KozmosWayfindingCard`);
    expect(next).toContain("WayfindingFlow (wayfinding-swap)");
    expect(next).toContain("InsideMapOverlay (wayfinding-swap)");
    await writePort(plan, root);
    expect(fs.readFileSync(path.join(root, old), "utf8")).not.toContain(
      "react-bridge",
    );
  });

  // The bridge has no part left, so its line is one of a part put back in
  // the scratch package's.
  it("names a bridged part's line in the bridge, for the porter to take out, and none for a part that has none", () => {
    const root = bridgedCard();
    const line = fs
      .readFileSync(path.join(root, "src/react-bridge/index.ts"), "utf8")
      .trimEnd()
      .split("\n").length;
    expect(planPort("WayfindingCard", root).next.join("\n")).toContain(
      `Take KozmosWayfindingCard out of the bridge: src/react-bridge/index.ts:${line} `,
    );
    expect(
      planPort("RouteOptionCard", beforeCard()).next.join("\n"),
    ).not.toContain("out of the bridge");
  });

  // POICard's spec of its bridged wrapper was the last a bridged part had;
  // its port (Vue SDK S2) carried it over, so the scratch package has one.
  it("names a bridged part's own spec for the porter to carry over", () => {
    const root = beforeCard();
    const own = "src/components/RouteOptionCard/RouteOptionCard.spec.ts";
    fs.mkdirSync(path.dirname(path.join(root, own)), { recursive: true });
    fs.writeFileSync(
      path.join(root, own),
      'import { KozmosRouteOptionCard } from "../../react-bridge";\n',
    );
    const plan = planPort("RouteOptionCard", root);
    expect(plan.next.join("\n")).toContain(`${own} exists`);
  });

  it("still never overwrites a stories file that is not the bridge's", () => {
    const root = before(scratch(), "KozmosWayfindingCard");
    const own = path.join(root, BRIDGED_STORIES);
    fs.mkdirSync(path.dirname(own), { recursive: true });
    fs.writeFileSync(
      own,
      'import { KozmosWayfindingCard } from "../../index";\n// the porter\'s own work\n',
    );
    expect(() => planPort("WayfindingCard", root)).toThrow(
      /exists: the scaffold never overwrites/,
    );
  });

  it("writes the part, its stories, its export and its ports entry", async () => {
    const root = beforeCard();
    const plan = planPort("RouteOptionCard", root);
    await writePort(plan, root);
    for (const f of [
      "src/components/RouteOptionCard/RouteOptionCard.ts",
      "src/components/RouteOptionCard/RouteOptionCard.stories.ts",
    ])
      expect(fs.existsSync(path.join(root, f)), f).toBe(true);
    expect(fs.readFileSync(path.join(root, "src/index.ts"), "utf8")).toContain(
      'export { KozmosRouteOptionCard } from "./components/RouteOptionCard/RouteOptionCard";',
    );
    const ports = fs.readFileSync(path.join(root, "test/ports.ts"), "utf8");
    expect(ports).toContain('vue: "KozmosRouteOptionCard"');
    expect(ports).toContain(
      'stories: "components/RouteOptionCard/RouteOptionCard.stories.tsx"',
    );
    // React's args stories, by name and args.
    expect(
      file(plan, "src/components/RouteOptionCard/RouteOptionCard.stories.ts"),
    ).toMatch(
      /export const Selected: Story = \{ args: \{\s*"option": \{\s*"id": "quickest",\s*"label": "Quickest"/,
    );
    // Each story is in the Vue browser suites' register, for the porter to
    // name its interaction.
    const register = fs.readFileSync(
      path.join(root, "../../scripts/vue/coverage.mjs"),
      "utf8",
    );
    expect(register).toContain(
      '"vue-sdk-navigation-routeoptioncard--selected": {',
    );
    // Run twice, it refuses: the part is native now.
    expect(() => planPort("RouteOptionCard", root)).toThrow(/already native/);
  });

  it("names a v-model, an event and a slot as the contract names them", () => {
    // MapControlsGroup, planned in a scratch package from before its port
    // (Vue SDK S2), as DatePicker is below: it has a v-model, an event and a
    // slot of its own.
    const plan = planPort(
      "MapControlsGroup",
      before(scratch(), "KozmosMapControlsGroup"),
    );
    const part = file(
      plan,
      "src/components/MapControlsGroup/MapControlsGroup.ts",
    );
    // `stepFree` with `onStepFreeChange` is a v-model: a prop and
    // update:stepFree.
    expect(part).toMatch(/\n {4}stepFree: \{ type: Boolean/);
    expect(part).toContain('"update:stepFree": (_stepFree: boolean) => true');
    expect(part).not.toMatch(/\n {4}onStepFreeChange:/);
    // Another callback is a camelCase event.
    expect(part).toContain('"zoomIn": () => true');
    // React's defaults, and a union of primitives.
    expect(part).toContain('zoomInLabel: { type: String, default: "Zoom in" }');
    // A union of primitives, Boolean first. No part still to port has one
    // (FileUpload, then DatePicker, the examples before, are native), so
    // DatePicker is planned in a scratch package from before its port.
    expect(
      file(
        planPort("DatePicker", before(scratch(), "KozmosDatePicker")),
        "src/components/DatePicker/DatePicker.ts",
      ),
    ).toContain(
      "error: { type: [Boolean, String] as PropType<boolean | string>",
    );
    expect(part).toContain("default?: () => VNode[];");
    // The events are named in ports.ts, each with the spec that fires it,
    // and that spec fails until the porter writes it: in the entry the plan
    // adds, after the one `before` set aside.
    const ports = file(plan, "test/ports.ts");
    expect(
      ports.slice(ports.lastIndexOf('vue: "KozmosMapControlsGroup"')),
    ).toContain(
      '"update:stepFree": "parity/map-controls-group.parity.spec.ts"',
    );
    expect(
      file(plan, "test/parity/map-controls-group.parity.spec.ts"),
    ).toContain('throw new Error("TODO(port): update:stepFree fires');
  });

  // A module still to port would leave this case with nothing to plan the day
  // it lands, so PropertyField is planned from before its port.
  it("puts a Dashboard module in the Dashboard's entry", async () => {
    const root = scratch();
    expect(() => planPort("PropertyField", root)).toThrow(
      /already native: src\/dashboard\/index\.ts exports it/,
    );
    const main = fs.readFileSync(path.join(root, "src/index.ts"), "utf8");
    before(root, "KozmosPropertyField", "src/dashboard/index.ts");
    const plan = planPort("PropertyField", root);
    await writePort(plan, root);
    const read = (name: string) =>
      fs.readFileSync(path.join(root, name), "utf8");
    // Its files, in the folder React's is in, and nothing in the main entry.
    expect(read("src/dashboard/index.ts")).toContain(
      'export { KozmosPropertyField } from "./PropertyField/PropertyField";',
    );
    expect(read("src/index.ts")).toBe(main);
    expect(fs.existsSync(path.join(root, "src/components"))).toBe(false);
    // Its API is read from React's Dashboard declarations.
    const part = read("src/dashboard/PropertyField/PropertyField.ts");
    expect(part).toMatch(/\n {4}name: \{ type: String, required: true \}/);
    expect(part).toMatch(/\n {4}remove: \(\) => true/);
    expect(part).toContain("info?: () => VNode[];");
    const stories = read(
      "src/dashboard/PropertyField/PropertyField.stories.ts",
    );
    expect(stories).toContain('title: "Vue/Dashboard/PropertyField"');
    expect(stories).toContain(
      'import { KozmosPropertyField } from "../index";',
    );
    const ports = read("test/ports.ts");
    const entry = ports.slice(
      ports.lastIndexOf('vue: "KozmosPropertyField"'),
      ports.indexOf("\n];", ports.lastIndexOf('vue: "KozmosPropertyField"')),
    );
    expect(entry).toContain('entry: "dashboard"');
    expect(entry).toContain(
      'stories: "dashboard/PropertyField/PropertyField.stories.tsx"',
    );
    expect(read("test/parity/property-field.parity.spec.ts")).toContain(
      "react: KozmosReactDashboard.PropertyField",
    );
    expect(plan.next.join("\n")).toContain(
      'packages/react/src/dashboard/PropertyField/PropertyField.mdx at "@kozmos-ds/vue/dashboard"',
    );
  });

  it("gives the stories React's layout", () => {
    expect(storiesLayout("components/Label/Label.stories.tsx")).toBe(
      "centered",
    );
    expect(storiesLayout("components/Text/Text.stories.tsx")).toBeNull();
    const plan = planPort("RouteOptionCard", beforeCard());
    expect(
      file(plan, "src/components/RouteOptionCard/RouteOptionCard.stories.ts"),
    ).toContain('parameters: { layout: "centered" },');
  });

  it("names each story's id as Storybook writes it", () => {
    expect(storyNameId("Default")).toBe("default");
    expect(storyNameId("LargeBold")).toBe("large-bold");
    expect(storyNameId("InAHint")).toBe("in-a-hint");
    expect(storyNameId("SDKNumberedFeatured")).toBe("sdk-numbered-featured");
  });

  it("names the stories React draws by hand, for the porter to draw", () => {
    // WayfindingCard, from before its port (Vue SDK S6).
    const card = planPort(
      "WayfindingCard",
      before(scratch(), "KozmosWayfindingCard"),
    );
    expect(file(card, "test/ports.ts")).toContain(
      'Default: "parity/wayfinding-card.parity.spec.ts"',
    );
    expect(
      file(card, "src/components/WayfindingCard/WayfindingCard.stories.ts"),
    ).toContain("TODO(port): React's Default is not drawn from its args");
  });
});

/**
 * A finished port leaves no `TODO(port)` the scaffold wrote: its drawing,
 * its types, its hand-written stories and its parity spec are all done.
 */
describe("no port is left half-done", () => {
  it("has no TODO(port) in src/, test/ or the Vue story register", () => {
    const left: string[] = [];
    const walk = (dir: string) => {
      for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
        const full = path.join(dir, entry.name);
        if (entry.isDirectory()) walk(full);
        else if (
          /\.(ts|vue)$/.test(entry.name) &&
          full !== __filename &&
          fs.readFileSync(full, "utf8").includes("TODO(port)")
        )
          left.push(path.relative(PACKAGE, full));
      }
    };
    walk(path.join(PACKAGE, "src"));
    walk(path.join(PACKAGE, "test"));
    const register = path.join(PACKAGE, "../../scripts/vue/coverage.mjs");
    if (fs.readFileSync(register, "utf8").includes("TODO(port)"))
      left.push("../../scripts/vue/coverage.mjs");
    expect(left).toEqual([]);
  });
});
