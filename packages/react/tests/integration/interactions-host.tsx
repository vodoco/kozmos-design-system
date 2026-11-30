import { useState, type CSSProperties, type ReactElement } from "react";
import { createRoot } from "react-dom/client";
import type { POIPresentation } from "@kozmos-ds/product-contracts";
import {
  AdaptiveMapShell,
  AICompanionPanel,
  AISearchButton,
  Menu,
  MenuContent,
  MenuItem,
  MapStatusPill,
  MenuTrigger,
  MultiSelect,
  POIDetailPanel,
  POIResultCard,
  POIResultList,
  SegmentedControl,
  ThemeProvider,
  Tree,
  type POIResultListItem,
  type TreeItem,
} from "@kozmos-ds/react";

/**
 * Interaction scenarios for scripts/check-react-interactions.mjs, built from
 * the package's public entry, never its source. The script mounts one per
 * page with `window.interactions.mount(name)` and drives it through the
 * handles each scenario leaves on `window.interactions`.
 */
type Handles = Record<string, (...args: never[]) => void>;

declare global {
  interface Window {
    interactions: {
      mount: (name: string) => void;
    } & Handles;
  }
}

const result = (id: string, index: number): POIResultListItem => {
  const poi: POIPresentation = {
    id,
    name: `Place ${index}`,
    floorId: "2",
    floorLabel: "Second floor",
    media: [],
    actions: ["navigate"],
  };
  return {
    poi,
    result: {
      poiId: id,
      resultIndex: index,
      selected: false,
      featured: false,
      floorId: "2",
    },
  };
};
const results = Array.from({ length: 12 }, (_, index) =>
  result(`poi-${index}`, index),
);

/**
 * F2: the list mounts with a selection and no results, as when a pin's tap
 * comes before the search has answered, in a 240px box that scrolls.
 */
function LateResults({ reveal: initialReveal }: { reveal: boolean }) {
  const [items, setItems] = useState<readonly POIResultListItem[]>([]);
  const [reveal, setReveal] = useState(initialReveal);
  Object.assign(window.interactions, {
    deliver: (count = results.length) => setItems(results.slice(0, count)),
    // A product that builds its items in render: a new array, the same results.
    rebuild: () =>
      setItems((current) => current.map((entry) => ({ ...entry }))),
    reveal: (on = true) => setReveal(on),
  });
  return (
    <div
      data-testid="scroller"
      style={{ height: 240, overflowY: "auto", width: 360 }}
    >
      <POIResultList
        items={items}
        onSelect={() => undefined}
        resultCountLabel={`${items.length} results`}
        scrollSelectedIntoView={reveal}
        selectedPoiId="poi-9"
      />
    </div>
  );
}

/**
 * R1: a product holding the choice, starting with nothing chosen, as
 * `useState<string | undefined>()` does. The output says what the product
 * holds.
 */
function HeldChoice() {
  const [value, setValue] = useState<string | undefined>();
  return (
    <>
      <SegmentedControl
        items={[
          { value: "list", label: "List" },
          { value: "map", label: "Map" },
        ]}
        label="View"
        onValueChange={setValue}
        // Nothing chosen is `null`: `undefined` leaves the choice to the
        // control, as in 0.5.0.
        value={value ?? null}
      />
      <output data-testid="held">{value ?? "nothing"}</output>
    </>
  );
}

/**
 * Fix 1 of 0.6.0: a product's own toggle that passes its optional `value`
 * on, used without one, as 0.5.0 allowed. The control keeps its own choice.
 */
function ForwardedToggle({
  value,
  onChange,
}: {
  value?: string;
  onChange?: (value: string | undefined) => void;
}) {
  return (
    <SegmentedControl
      items={[
        { value: "list", label: "List" },
        { value: "map", label: "Map" },
      ]}
      label="View"
      onValueChange={onChange}
      value={value}
    />
  );
}

/**
 * R2: the assistant with a product's own key handler, which logs every key
 * and, when told to, keeps Escape for itself; and a draft field inside that
 * clears itself on Escape and says so, as a part with something of its own
 * to dismiss does.
 */
function AssistantEscape() {
  const [open, setOpen] = useState(true);
  const [draft, setDraft] = useState("");
  const [keys, setKeys] = useState<readonly string[]>([]);
  const [keepEscape, setKeepEscape] = useState(false);
  Object.assign(window.interactions, {
    keepEscape: (on = true) => setKeepEscape(on),
  });
  return (
    <div style={{ position: "relative", height: 400, width: 360 }}>
      <AICompanionPanel
        onClose={() => setOpen(false)}
        onKeyDown={(event) => {
          const { key } = event;
          setKeys((current) => [...current, key]);
          if (key === "Escape" && keepEscape) event.preventDefault();
        }}
        open={open}
      >
        <input
          aria-label="Draft"
          onChange={(event) => setDraft(event.target.value)}
          onKeyDown={(event) => {
            if (event.key !== "Escape" || !draft) return;
            event.preventDefault();
            setDraft("");
          }}
          value={draft}
        />
      </AICompanionPanel>
      <output data-testid="keys">{keys.join(" ")}</output>
    </div>
  );
}

type Placement = "cover" | "side" | "flow" | "fixed";

/** Where the panel is drawn: the placement its docs give, and three others. */
const placements: Record<Placement, CSSProperties> = {
  // `absolute inset-0` in its positioned frame, as AICompanionPanel.mdx has it.
  cover: { position: "absolute", inset: 0 },
  // Over half the frame: the other half is still there to use.
  side: { position: "absolute", top: 0, bottom: 0, right: 0, width: "50%" },
  // In flow, below the search, as the stories draw it in a frame of its own.
  flow: { height: 240 },
  // Over the whole viewport.
  fixed: { position: "fixed", inset: 0 },
};

/**
 * GAP-93: a phone's frame, the search beneath with its tiles and the AI
 * button, and the assistant over it; a toolbar before the frame and a link
 * after it, which are never covered.
 */
function AssistantCover({
  placement,
  mountOpen = false,
  focusUnderOnClose = false,
}: {
  placement: Placement;
  mountOpen?: boolean;
  /** onCloseAutoFocus puts focus on a tile the panel covered. */
  focusUnderOnClose?: boolean;
}) {
  const [open, setOpen] = useState(mountOpen);
  return (
    <>
      <button type="button">Toolbar</button>
      <div
        data-testid="frame"
        style={{
          position: "relative",
          width: 360,
          height: 560,
          overflow: "hidden",
          display: placement === "flow" ? "flex" : undefined,
          flexDirection: "column",
        }}
      >
        <div data-testid="search">
          <AISearchButton
            label="Ask the assistant"
            onClick={() => setOpen(true)}
          />
          <button type="button">Shops</button>
          <button type="button">Offices</button>
          <p aria-live="polite">3 places</p>
          {/* A status the map shows under the assistant: live by its role
              alone, with no aria-live. */}
          <MapStatusPill tone="warning">Turn back</MapStatusPill>
        </div>
        <AICompanionPanel
          onClose={() => setOpen(false)}
          onCloseAutoFocus={(event) => {
            if (!focusUnderOnClose) return;
            event.preventDefault();
            Array.from(
              document.querySelectorAll<HTMLButtonElement>(
                '[data-testid="search"] button',
              ),
            )
              .find((button) => button.textContent === "Shops")
              ?.focus();
          }}
          open={open}
          style={{ ...placements[placement], background: "white" }}
        >
          <input aria-label="Ask" />
          <Menu>
            <MenuTrigger asChild>
              <button type="button">Suggestions</button>
            </MenuTrigger>
            <MenuContent>
              <MenuItem>Nearest restroom</MenuItem>
            </MenuContent>
          </Menu>
        </AICompanionPanel>
      </div>
      <button type="button">After the frame</button>
    </>
  );
}

/**
 * B1: 0.5.0's pattern, from before `open` existed: the product mounts the
 * panel as the visitor taps the AI button, and unmounts it to close it.
 */
function AssistantMountToOpen() {
  const [shown, setShown] = useState(false);
  return (
    <div style={{ position: "relative", width: 360, height: 560 }}>
      <AISearchButton
        label="Ask the assistant"
        onClick={() => setShown(true)}
      />
      {shown && (
        <AICompanionPanel
          onClose={() => setShown(false)}
          style={{ position: "absolute", inset: 0 }}
        >
          <input aria-label="Ask" />
        </AICompanionPanel>
      )}
    </div>
  );
}

/**
 * Fix 2 of 0.6.0: a layout that changes while the assistant is open. Below
 * 700px the panel covers its frame; from 700px it is the frame's right half,
 * beside the search. A media query decides, as a product's would.
 */
function AssistantResponsive({ reachableControls = false } = {}) {
  const [open, setOpen] = useState(false);
  const [presses, setPresses] = useState(0);
  return (
    <>
      <style>{`
        .responsive-frame { position: relative; width: 100%; height: 560px; overflow: hidden; }
        .responsive-frame > .responsive-panel.responsive-panel { position: absolute; inset: 0; width: 100%; background: white; }
        @media (min-width: 700px) {
          .responsive-frame > .responsive-panel.responsive-panel { left: auto; right: 0; width: 50%; }
        }
      `}</style>
      <div className="responsive-frame" data-testid="frame">
        <div data-testid="search" style={{ width: 300 }}>
          <AISearchButton
            label="Ask the assistant"
            onClick={() => setOpen(true)}
          />
          <button onClick={() => setPresses((n) => n + 1)} type="button">
            Shops
          </button>
          <output data-testid="presses">{presses}</output>
        </div>
        {reachableControls && (
          <>
            <div data-kozmos-portal="">
              <button type="button">Portal control</button>
            </div>
            <div role="status">
              <button type="button">Live region control</button>
            </div>
          </>
        )}
        <AICompanionPanel
          className="responsive-panel"
          onClose={() => setOpen(false)}
          open={open}
        >
          <input aria-label="Ask" />
        </AICompanionPanel>
      </div>
      {reachableControls && <button type="button">Outside frame</button>}
    </>
  );
}

/** A place's details, as a product hosts them: the card and its close button. */
function placeDetails(testId: string) {
  return (
    <POIDetailPanel
      actionLabels={{
        navigate: "Go",
        favourite: "Favourite",
        bookmark: "Save",
        share: "Share",
        order: "Order",
      }}
      data-testid={testId}
      onAction={() => undefined}
      onClose={() => undefined}
      poi={{
        id: "harbour-coffee",
        name: "Harbour Coffee Co.",
        floorId: "2",
        floorLabel: "Level 2",
        media: [],
        actions: ["favourite", "bookmark"],
      }}
      presentation="sheet"
    />
  );
}

/**
 * Fix 4 of 0.6.0: a product whose own layout is a 1000px size container,
 * with the shell inside it. In the shell's panel, beside the hosted details
 * card, a product note reads the product's container with an unnamed query
 * and a `cqi` width. The card's sheet presentation also stands alone, in a
 * box that shrinks to fit, as Storybook's centred layout draws it.
 */
function ShellProductContainer() {
  return (
    <>
      <style>{`
        .product-app { container-type: inline-size; width: 1000px; height: 700px; }
        .product-note { color: rgb(0, 0, 255); inline-size: 50cqi; margin: 0; }
        @container (min-width: 600px) { .product-note { color: rgb(255, 0, 0); } }
      `}</style>
      <div className="product-app">
        <AdaptiveMapShell
          map={<div style={{ width: "100%", height: "100%" }} />}
          panel={
            <>
              <p className="product-note" data-testid="product-note">
                Product content
              </p>
              {placeDetails("hosted-details")}
            </>
          }
          panelPlacement="end"
          style={{ height: "100%" }}
        />
      </div>
      <div style={{ display: "flex", justifyContent: "center", width: 1000 }}>
        {placeDetails("standalone-details")}
      </div>
    </>
  );
}

/** R3: a multi-select with two choices made, to clear from the keyboard. */
function ToolsSelect() {
  return (
    <MultiSelect
      defaultValue={["filters", "layers"]}
      label="Tools"
      options={[
        { value: "filters", label: "Filters" },
        { value: "layers", label: "Layers" },
        { value: "routes", label: "Routes" },
      ]}
    />
  );
}

const scenarios: Record<string, () => ReactElement> = {
  "result-action-targets": () => <ResultActionTargets />,
  "late-results": () => <LateResults reveal />,
  "reveal-later": () => <LateResults reveal={false} />,
  "held-choice": () => <HeldChoice />,
  "forwarded-toggle": () => <ForwardedToggle />,
  "assistant-escape": () => <AssistantEscape />,
  "assistant-cover": () => <AssistantCover placement="cover" />,
  "assistant-cover-focus-under": () => (
    <AssistantCover focusUnderOnClose placement="cover" />
  ),
  "assistant-cover-mounted-open": () => (
    <AssistantCover mountOpen placement="cover" />
  ),
  "assistant-side": () => <AssistantCover placement="side" />,
  "assistant-flow": () => <AssistantCover placement="flow" />,
  "assistant-fixed": () => <AssistantCover placement="fixed" />,
  "multi-select": () => <ToolsSelect />,
  "tree-virtual": () => <VirtualTree />,
  "assistant-mount-to-open": () => <AssistantMountToOpen />,
  "assistant-responsive": () => <AssistantResponsive />,
  "assistant-responsive-reachable": () => (
    <AssistantResponsive reachableControls />
  ),
  "shell-product-container": () => <ShellProductContainer />,
};

function ResultActionTargets() {
  const [pressed, setPressed] = useState("");
  return (
    <div style={{ width: "100%", maxWidth: 400 }}>
      <POIResultCard
        poi={results[0].poi}
        result={{
          ...results[0].result,
          selected: true,
          actions: [
            { action: "navigate", label: "Go", primary: true },
            { action: "details", label: "Details" },
            { action: "order", label: "Order ahead", disabled: true },
          ],
        }}
        onAction={(action) => setPressed(action)}
      />
      <output data-testid="action-received">{pressed}</output>
    </div>
  );
}

/**
 * GAP-312: a virtualised tree after a button, its rows in a scroller of its
 * own. Tab from the button reaches the first row in every browser: Firefox
 * made the scroller a Tab stop of its own.
 */
const virtualRows: TreeItem[] = Array.from({ length: 200 }, (_, index) => ({
  id: `row-${index + 1}`,
  name: `Row ${index + 1}`,
  icon: null,
}));
function VirtualTree() {
  return (
    <div>
      <button type="button" data-testid="before">
        Before
      </button>
      <Tree
        ariaLabel="Rows"
        data={virtualRows}
        virtualized
        style={{ height: 240 }}
      />
    </div>
  );
}

window.interactions = {
  mount(name) {
    const scenario = scenarios[name];
    if (!scenario) throw new Error(`No scenario "${name}"`);
    createRoot(document.getElementById("fixture")!).render(
      <ThemeProvider theme="light">{scenario()}</ThemeProvider>,
    );
  },
};
