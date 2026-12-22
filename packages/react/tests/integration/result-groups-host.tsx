import { useState, type CSSProperties, type ReactNode } from "react";
import { flushSync } from "react-dom";
import { createRoot, type Root } from "react-dom/client";
import {
  AdaptiveMapShell,
  POIResultList,
  ThemeProvider,
  type POIResultListEntry,
} from "@kozmos-ds/react";

/**
 * POIResultGroup's header and its Hide in a real browser (decision 293), for
 * scripts/check-result-groups.mjs: `show(scene)` draws one scene alone.
 */
interface SceneGroup {
  id: string;
  name: string;
  count: number;
  /** Open from the start, by its own state. */
  open?: boolean;
  resultCountLabel?: string;
}
interface Scene {
  groups: SceneGroup[];
  /** What the list sits in: a box of its own, the page, or the shell's sheet. */
  within?: "box" | "page" | "sheet";
  box?: CSSProperties;
  /** The box says it scrolls though it hides its overflow, as the sheet does. */
  declares?: boolean;
  /** Drawn above the list, in the box: a product's own pinned search field. */
  pinned?: boolean;
  /**
   * Who holds the groups: themselves, or the product, which does as it is
   * told, does so 150 ms later, or never folds one.
   */
  held?: "itself" | "product" | "late" | "refuses";
  selected?: string;
  theme?: "light" | "dark";
  dir?: "ltr" | "rtl";
  hideLabel?: string;
}

const entries = (
  groups: SceneGroup[],
  open: Record<string, boolean> | undefined,
): POIResultListEntry[] => {
  let index = 0;
  return groups.map((group) => ({
    id: group.id,
    label: `${group.name}, ${group.count} results`,
    resultCountLabel: group.resultCountLabel,
    defaultExpanded: group.open,
    expanded: open?.[group.id],
    items: Array.from({ length: group.count }, (_, member) => ({
      poi: {
        id: `${group.id}-${member}`,
        name: group.name,
        categoryLabel: "Phone Booth",
        floorId: "2",
        floorLabel: "Level 2",
        buildingLabel: "Voyager",
        media: [],
        actions: ["navigate" as const],
      },
      result: {
        poiId: `${group.id}-${member}`,
        resultIndex: ++index,
        selected: false,
        featured: false,
        floorId: "2",
        actions: [{ action: "navigate" as const, label: "Go", primary: true }],
      },
    })),
  }));
};

const heard: unknown[][] = [];

function SceneView({ scene }: { scene: Scene }) {
  const { within = "box", held = "itself" } = scene;
  const [open, setOpen] = useState<Record<string, boolean>>(() =>
    Object.fromEntries(scene.groups.map(({ id, open }) => [id, !!open])),
  );
  const [selected, setSelected] = useState(scene.selected);
  Object.assign(window, { select: setSelected });
  const list = (
    <POIResultList
      numbered
      items={entries(scene.groups, held === "itself" ? undefined : open)}
      onAction={() => undefined}
      onSelect={setSelected}
      resultCountLabel="500 results for phone"
      selectedPoiId={selected}
      hideLabel={scene.hideLabel}
      onGroupExpandedChange={(id, expanded) => {
        heard.push([id, expanded]);
        const hold = () => setOpen((now) => ({ ...now, [id]: expanded }));
        if (held === "product") hold();
        if (held === "late") setTimeout(hold, 150);
      }}
    />
  );
  let body: ReactNode = <div style={{ padding: 16 }}>{list}</div>;
  if (within === "box")
    body = (
      // The page scrolls too, further out than the list.
      <div style={{ height: 1000, paddingTop: 100 }}>
        <div
          data-kozmos-scroller={scene.declares ? "" : undefined}
          data-testid="scroller"
          style={{
            height: 640,
            overflowY: "auto",
            boxSizing: "border-box",
            position: "relative",
            ...scene.box,
          }}
        >
          {scene.pinned && (
            <div
              data-testid="pinned"
              style={{
                position: "sticky",
                top: 0,
                zIndex: 1,
                height: 56,
                background: "silver",
              }}
            >
              The search field of a product
            </div>
          )}
          {list}
        </div>
        <button type="button">After the list</button>
      </div>
    );
  if (within === "sheet")
    body = (
      <AdaptiveMapShell
        className="h-[42rem] w-full"
        controls={null}
        map={<div />}
        panel={<div className="px-4">{list}</div>}
        panelLabel="Results"
        panelPresentation="bottom"
      />
    );
  return (
    <ThemeProvider theme={scene.theme ?? "light"} dir={scene.dir ?? "ltr"}>
      {body}
    </ThemeProvider>
  );
}

let root: Root | undefined;
let key = 0;
Object.assign(window, {
  heard,
  show(scene: Scene) {
    root ??= createRoot(document.getElementById("root")!);
    heard.length = 0;
    flushSync(() => root!.render(<SceneView key={++key} scene={scene} />));
  },
});
