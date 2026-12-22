import { useState, type CSSProperties, type ReactNode } from "react";
import { flushSync } from "react-dom";
import { createRoot, type Root } from "react-dom/client";
import {
  AdaptiveMapShell,
  Dialog,
  DialogContent,
  DialogTitle,
  POIResultList,
  ThemeProvider,
  type POIResultListEntry,
} from "@kozmos-ds/react";

/**
 * An open POIResultGroup in a real browser (decision 293), for
 * scripts/check-result-groups.mjs: `show(scene)` draws one scene alone,
 * `hold(id, open, select)` is the product opening or closing a group it
 * holds, and selecting a result with it, and `select(id)` a pin's tap.
 */
interface SceneGroup {
  id: string;
  name: string;
  count: number;
  /** Open from the start, by its own state. */
  open?: boolean;
}
interface Scene {
  groups: SceneGroup[];
  /** Every result unavailable, so that no member takes focus. */
  shut?: boolean;
  /** What the list sits in: a box of its own, the page, the shell's sheet, a dialog. */
  within?: "box" | "page" | "sheet" | "dialog";
  /** The sheet is as tall as what it holds. */
  fitted?: boolean;
  /** A product's own bar, 56 tall, kept over the top of the box. */
  bar?: boolean;
  box?: CSSProperties;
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
  { groups, shut }: Scene,
  open: Record<string, boolean> | undefined,
): POIResultListEntry[] => {
  let index = 0;
  return groups.map((group) => ({
    id: group.id,
    label: `${group.name}, ${group.count} results`,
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
        available: !shut,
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
  Object.assign(window, {
    select: setSelected,
    hold(id: string, expanded: boolean, select?: string) {
      setOpen((now) => ({ ...now, [id]: expanded }));
      if (select) setSelected(select);
    },
  });
  const list = (
    <POIResultList
      numbered
      items={entries(scene, held === "itself" ? undefined : open)}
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
          data-testid="scroller"
          style={{
            height: 640,
            overflowY: "auto",
            boxSizing: "border-box",
            position: "relative",
            ...scene.box,
          }}
        >
          {scene.bar && (
            <div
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
        panelSizing={scene.fitted ? "content" : undefined}
      />
    );
  if (within === "dialog")
    body = (
      <Dialog defaultOpen>
        <DialogContent>
          <DialogTitle>Results</DialogTitle>
          <div style={{ height: 500, overflowY: "auto" }}>{list}</div>
        </DialogContent>
      </Dialog>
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
