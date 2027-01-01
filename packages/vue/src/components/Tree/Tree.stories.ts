import type { Meta, StoryObj } from "@storybook/vue3";
import { h, ref, type VNode } from "vue";
import {
  EyeOff,
  Folder as FolderOpen,
  Lock01 as Lock,
  MarkerPin01 as MapPin,
  Pencil01 as Pencil,
} from "@kozmos-ds/icons/vue";
import {
  KozmosContextMenu,
  KozmosContextMenuContent,
  KozmosContextMenuItem,
  KozmosContextMenuLabel,
  KozmosContextMenuSeparator,
  KozmosContextMenuTrigger,
  KozmosTag,
  KozmosTree,
  KozmosTreeChildItemRow,
  KozmosTreeParentItemRow,
  type KozmosTreeItem,
} from "../../index";

/**
 * Vue's Tree: the stories React's has, with the same names, each drawn as
 * React's story draws it, from Kozmos parts only, inside the
 * KozmosThemeProvider the Storybook's decorator gives every story.
 * test/parity/tree.parity.spec.ts draws them in both.
 */
type Args = Record<string, unknown>;

const meta: Meta<Args> = {
  title: "Vue/Core/Data display/Tree",
  component: KozmosTree,
};

export default meta;
type Story = StoryObj<Args>;

const sampleData: KozmosTreeItem[] = [
  {
    id: "1",
    name: "src",
    children: [
      {
        id: "2",
        name: "components",
        children: [
          { id: "3", name: "Button.tsx" },
          { id: "4", name: "Input.tsx" },
        ],
      },
      { id: "5", name: "App.tsx" },
      { id: "6", name: "index.tsx" },
    ],
  },
  {
    id: "7",
    name: "package.json",
  },
];

export const Default: Story = {
  render: () => ({
    setup: () => () => h(KozmosTree, { data: sampleData }),
  }),
};

const glyph = (icon: typeof EyeOff) =>
  h(icon, { "aria-hidden": "true", class: "h-4 w-4" });

/** React's story's ActionButton: a plain button, in the classes React's draws. */
const actionButton = (label: string, child: VNode) =>
  h(
    "button",
    {
      type: "button",
      "aria-label": label,
      class:
        "inline-flex h-7 w-7 items-center justify-center rounded-icon-control-sm text-muted-foreground transition-colors hover:bg-hover-fill hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
    },
    [child],
  );

const dashboardTree: KozmosTreeItem[] = [
  {
    id: "outdoor",
    name: "Outdoor map content",
    icon: glyph(FolderOpen),
    count: 23,
    actions: () => [
      actionButton("Hide Outdoor map content", glyph(EyeOff)),
      actionButton("Lock Outdoor map content", glyph(Lock)),
    ],
    children: [
      {
        id: "terminal-c",
        name: "Terminal C",
        count: 281,
        children: [
          {
            id: "ground-floor",
            name: "Ground Floor (GF)",
            count: 4,
            children: [
              {
                id: "fast-food",
                name: "Fast Food",
                count: 4,
                children: [
                  {
                    id: "burger-king",
                    name: "Burger King",
                    icon: () => glyph(MapPin),
                    actions: () =>
                      actionButton("Edit Burger King", glyph(Pencil)),
                  },
                  {
                    id: "mcdonalds",
                    name: "McDonald's",
                    icon: () => glyph(MapPin),
                    actions: () =>
                      actionButton("Edit McDonald's", glyph(Pencil)),
                  },
                ],
              },
            ],
          },
        ],
      },
    ],
  },
];

export const WithRowActions: Story = {
  render: () => ({
    setup: () => () =>
      h(KozmosTree, {
        ariaLabel: "Map content",
        data: dashboardTree,
        defaultExpandedIds: [
          "outdoor",
          "terminal-c",
          "ground-floor",
          "fast-food",
        ],
        activationMode: "select",
      }),
  }),
};

/**
 * Every row's actions at rest (GAP-608): for a screen with no pointer to
 * hover with, or an action a person has to know is there. A row selected or
 * not looks the same but for its fill.
 */
export const ActionsAlways: Story = {
  render: () => ({
    setup: () => () =>
      h("div", { style: { width: "100%", maxWidth: "360px" } }, [
        h(KozmosTree, {
          ariaLabel: "Map content",
          data: dashboardTree,
          defaultExpandedIds: [
            "outdoor",
            "terminal-c",
            "ground-floor",
            "fast-food",
          ],
          activationMode: "select",
          actionsVisibility: "always",
        }),
      ]),
  }),
};

/**
 * A tree composed from rows: KozmosTree with rows in its default slot is the
 * `role="tree"` container, each row is a treeitem whose `depth`,
 * `expanded`, `selected` and `disabled` give its level and state, and a
 * parent's children sit in a `role="group"` after it.
 */
export const Composed: Story = {
  render: () => ({
    setup: () => () =>
      h(
        KozmosTree,
        { ariaLabel: "Map content", class: "w-80 max-w-full" },
        () => [
          h(
            KozmosTreeParentItemRow,
            { expanded: true },
            {
              name: () => "Outdoor map content",
              count: () => 23,
              icon: () => glyph(FolderOpen),
            },
          ),
          h("div", { role: "group" }, [
            h(
              KozmosTreeParentItemRow,
              { depth: 1, expanded: true },
              {
                name: () => "Terminal C",
                count: () => 2,
                icon: () => glyph(FolderOpen),
              },
            ),
            h("div", { role: "group" }, [
              h(
                KozmosTreeChildItemRow,
                { depth: 2, selected: true },
                { name: () => "Burger King", icon: () => glyph(MapPin) },
              ),
              h(
                KozmosTreeChildItemRow,
                { depth: 2 },
                { name: () => "McDonald's", icon: () => glyph(MapPin) },
              ),
            ]),
            h(
              KozmosTreeParentItemRow,
              { depth: 1 },
              {
                name: () => "Terminal D",
                count: () => 14,
                icon: () => glyph(FolderOpen),
              },
            ),
          ]),
          h(
            KozmosTreeChildItemRow,
            { disabled: true },
            { name: () => "Archived content", icon: () => glyph(MapPin) },
          ),
        ],
      ),
  }),
};

export const RowPrimitive: Story = {
  render: () => ({
    setup: () => () =>
      h(
        KozmosTree,
        {
          ariaLabel: "Composed row primitive example",
          class: "w-80",
          density: "default",
        },
        () => [
          h(
            KozmosTreeParentItemRow,
            { expanded: true },
            {
              name: () => "Content group",
              count: () => 164,
              icon: () => glyph(FolderOpen),
              actions: () => [
                actionButton("Hide Content group", glyph(EyeOff)),
                actionButton("Lock Content group", glyph(Lock)),
              ],
            },
          ),
          h(
            KozmosTreeChildItemRow,
            { depth: 2, selected: true },
            {
              name: () => "Place item",
              count: () => 4,
              icon: () => glyph(MapPin),
              actions: () => actionButton("Edit Place item", glyph(Pencil)),
            },
          ),
        ],
      ),
  }),
};

// GAP-201: a list of records, as Pointr Cloud's Map Content tree draws its
// buildings and levels: a stroke under every row, an open building on a
// surface of its own.
const venueTree: KozmosTreeItem[] = [
  {
    id: "terminal-a",
    name: "Terminal A",
    count: 3,
    children: [
      { id: "terminal-a-1", name: "Level 1", count: 128 },
      { id: "terminal-a-2", name: "Level 2", count: 96 },
      { id: "terminal-a-3", name: "Level 3", count: 41 },
    ],
  },
  {
    id: "terminal-b",
    name: "Terminal B",
    count: 2,
    children: [
      { id: "terminal-b-1", name: "Level 1", count: 87 },
      { id: "terminal-b-2", name: "Level 2", count: 53 },
    ],
  },
  { id: "car-park", name: "Car park", count: 12 },
];

// In a panel whose content is 16 in, as a Container inset="panel" puts it:
// the strokes and the open building's surface reach the panel's edges.
export const Divided: Story = {
  render: () => ({
    setup: () => () =>
      h(
        "div",
        {
          class: "border bg-background",
          style: { width: "440px", paddingInline: "16px" },
        },
        [
          h(KozmosTree, {
            ariaLabel: "Map content",
            data: venueTree,
            defaultExpandedIds: ["terminal-a"],
            defaultSelectedId: "terminal-a-2",
            divided: true,
            bleed: 16,
          }),
        ],
      ),
  }),
};

// GAP-217 and GAP-329: the same tree with its fills as bands to the panel's
// edges. The selected building stands between open ones, on whose surface its
// fill alone is hard to see, so it has a mark at its start.
export const BandRows: Story = {
  render: () => ({
    setup: () => () =>
      h(
        "div",
        {
          class: "border bg-background",
          style: { maxWidth: "440px", paddingInline: "16px" },
        },
        [
          h(KozmosTree, {
            ariaLabel: "Map content",
            data: venueTree,
            defaultExpandedIds: ["terminal-a", "terminal-b"],
            defaultSelectedId: "terminal-b",
            divided: true,
            rowFill: "band",
            bleed: 16,
          }),
        ],
      ),
  }),
};

// GAP-151 and GAP-107: Map Content's tree, a level's items in sections, each
// with its count; a set of selected rows, with Shift and Ctrl or Cmd ranges;
// a right-click menu on a row; a row's meta on a line under its name.
const mapContentSections: KozmosTreeItem[] = [
  {
    id: "level-1",
    name: "Level 1",
    count: 6,
    children: [
      {
        id: "poi",
        name: "POI",
        section: true,
        count: 3,
        children: [
          {
            id: "cafe",
            name: "Bean & Leaf Café",
            meta: "Changes awaiting publish",
          },
          { id: "gate", name: "Gate A12" },
          { id: "pharmacy", name: "Pharmacy" },
        ],
      },
      {
        id: "interior",
        name: "Interior asset",
        section: true,
        count: 2,
        children: [
          { id: "desk", name: "Information desk" },
          { id: "kiosk", name: "Kiosk", disabled: true },
        ],
      },
      {
        id: "structural",
        name: "Structural",
        section: true,
        count: 1,
        children: [{ id: "wall", name: "North wall" }],
      },
    ],
  },
  { id: "level-2", name: "Level 2", count: 0 },
];

export const SectionsAndRanges: Story = {
  render: () => ({
    setup: () => {
      const selected = ref<string[]>(["cafe", "gate"]);
      const target = ref<string>();
      return () =>
        h(
          "div",
          {
            class: "border bg-background",
            style: { width: "400px", paddingInline: "16px" },
          },
          [
            h(KozmosContextMenu, null, () => [
              h(KozmosContextMenuTrigger, { asChild: true }, () =>
                h(KozmosTree, {
                  ariaLabel: "Map content",
                  data: mapContentSections,
                  defaultExpandedIds: ["level-1"],
                  divided: true,
                  bleed: 16,
                  selectionMode: "multiple",
                  selectedIds: selected.value,
                  "onUpdate:selectedIds": (ids: string[]) =>
                    (selected.value = ids),
                  metaPlacement: "below",
                  onItemContextMenu: (item: KozmosTreeItem) =>
                    (target.value = item.id),
                }),
              ),
              h(KozmosContextMenuContent, null, () => [
                h(KozmosContextMenuLabel, null, () =>
                  selected.value.length > 1 &&
                  selected.value.includes(target.value ?? "")
                    ? `${selected.value.length} features`
                    : "Feature",
                ),
                h(KozmosContextMenuItem, null, () => "Edit geometry"),
                h(KozmosContextMenuItem, null, () => "Copy"),
                h(KozmosContextMenuSeparator),
                h(KozmosContextMenuItem, null, () => "Delete"),
              ]),
            ]),
          ],
        );
    },
  }),
};

// GAP-505: a status under each name, one step of space, 4, below it: a Tag
// stands clear of the name, and so does a line of words.
const reviewTree = (): KozmosTreeItem[] => [
  {
    id: "terminal-a",
    name: "Terminal A",
    count: 2,
    meta: h(KozmosTag, { emotion: "alert" }, () => "Changes to review"),
    children: [
      {
        id: "terminal-a-1",
        name: "Level 1",
        meta: h(KozmosTag, { emotion: "success" }, () => "Published"),
      },
      { id: "terminal-a-2", name: "Level 2", meta: "Edited two days ago" },
    ],
  },
  { id: "car-park", name: "Car park" },
];

export const MetaBelow: Story = {
  render: () => ({
    setup: () => () =>
      h(KozmosTree, {
        ariaLabel: "Buildings",
        class: "max-w-sm",
        data: reviewTree(),
        defaultExpandedIds: ["terminal-a"],
        metaPlacement: "below",
      }),
  }),
};

// Map Content's real size: 13,031 items under one level, in four sections.
// Only the rows in view are drawn.
const MAP_CONTENT_SIZES: [string, number][] = [
  ["POI", 9000],
  ["Interior asset", 3000],
  ["Structural", 1000],
  ["Virtual", 31],
];
const mapContentLarge: KozmosTreeItem[] = [
  {
    id: "level-1",
    name: "Level 1",
    count: 13031,
    children: MAP_CONTENT_SIZES.map(([section, size]) => ({
      id: section,
      name: section,
      section: true,
      count: size,
      children: Array.from({ length: size }, (_, index) => ({
        id: `${section}-${index + 1}`,
        name: `${section} ${index + 1}`,
      })),
    })),
  },
];

export const Virtualized: Story = {
  render: () => ({
    setup: () => () =>
      h("div", { class: "border bg-background", style: { width: "400px" } }, [
        h(KozmosTree, {
          ariaLabel: "Map content",
          data: mapContentLarge,
          defaultExpandedIds: ["level-1"],
          divided: true,
          selectionMode: "multiple",
          virtualized: true,
          style: { height: "480px" },
        }),
      ]),
  }),
};

// Map Content's own setup: in a panel with 16 of inline padding, divided,
// the strokes bled to the panel's edges, and only the rows in view drawn.
// The tree scrolls itself, with no sideways scroll, and its focus ring is
// drawn inside the row.
export const VirtualizedInPanel: Story = {
  render: () => ({
    setup: () => () =>
      h(
        "div",
        {
          class: "border bg-background",
          style: { width: "400px", paddingInline: "16px" },
        },
        [
          h(KozmosTree, {
            ariaLabel: "Map content",
            data: mapContentLarge,
            defaultExpandedIds: ["level-1"],
            divided: true,
            bleed: 16,
            selectionMode: "multiple",
            metaPlacement: "below",
            virtualized: true,
            style: { height: "480px" },
          }),
        ],
      ),
  }),
};

// GAP-277: Add New Access's scope picker. A checkbox on each row: checking a
// client clears its sites, and checking a site clears its client. The
// chevron sits at the row's end.
const accessScopes: KozmosTreeItem[] = [
  {
    id: "acme",
    name: "Acme Airports",
    icon: null,
    children: [
      { id: "acme-ist", name: "Istanbul Terminal 1", icon: null },
      { id: "acme-saw", name: "Sabiha Gökçen", icon: null },
      { id: "acme-esb", name: "Esenboğa", icon: null },
    ],
  },
  {
    id: "northwind",
    name: "Northwind Health",
    icon: null,
    children: [
      { id: "northwind-main", name: "Main campus", icon: null },
      { id: "northwind-east", name: "East clinic", icon: null },
    ],
  },
  { id: "contoso", name: "Contoso Retail", icon: null },
];

export const Checkable: Story = {
  render: () => ({
    setup: () => {
      const checked = ref<string[]>(["acme-saw", "contoso"]);
      return () =>
        h("div", { style: { width: "360px" } }, [
          h(KozmosTree, {
            ariaLabel: "Access scope",
            data: accessScopes,
            checkable: true,
            selectedIds: checked.value,
            "onUpdate:selectedIds": (ids: string[]) => (checked.value = ids),
            defaultExpandedIds: ["acme"],
            disclosurePosition: "end",
            divided: true,
          }),
        ]);
    },
  }),
};

// GAP-533: a client the person already has a role in cannot be checked, but
// its sites can: the row opens, and only its check is off. Contoso's role is
// checked and stays so.
const scopesWithRoles: KozmosTreeItem[] = [
  {
    ...accessScopes[0],
    checkDisabled: true,
    meta: "Has a role",
  },
  accessScopes[1],
  { ...accessScopes[2], checkDisabled: true, meta: "Has a role" },
];

export const CheckDisabled: Story = {
  render: () => ({
    setup: () => {
      const checked = ref<string[]>(["acme-saw", "contoso"]);
      return () =>
        h("div", { style: { width: "100%", maxWidth: "360px" } }, [
          h(KozmosTree, {
            ariaLabel: "Access scope",
            data: scopesWithRoles,
            checkable: true,
            selectedIds: checked.value,
            "onUpdate:selectedIds": (ids: string[]) => (checked.value = ids),
            defaultExpandedIds: ["acme"],
            disclosurePosition: "end",
            divided: true,
          }),
        ]);
    },
  }),
};
