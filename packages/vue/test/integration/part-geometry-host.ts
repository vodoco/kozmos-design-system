import { createApp, h, shallowRef, type VNode } from "vue";
import {
  KozmosAICompanionPanel,
  KozmosBottomSheet,
  KozmosBottomSheetContent,
  KozmosBottomSheetHeader,
  KozmosBottomSheetTitle,
  KozmosButton,
  KozmosCalendar,
  KozmosColorPicker,
  KozmosCombobox,
  KozmosDensityScope,
  KozmosDialog,
  KozmosDialogContent,
  KozmosDialogHeader,
  KozmosDialogTitle,
  KozmosDrawer,
  KozmosDrawerContent,
  KozmosDrawerHeader,
  KozmosDrawerTitle,
  KozmosFloatingActionButton,
  KozmosIcon,
  KozmosIconButton,
  KozmosInput,
  KozmosNotice,
  KozmosNumberInput,
  KozmosPagination,
  KozmosPaginationContent,
  KozmosPaginationItem,
  KozmosPaginationLink,
  KozmosPaginationNext,
  KozmosSegmentedControl,
  KozmosSplitButton,
  KozmosTable,
  KozmosTableHead,
  KozmosTableHeader,
  KozmosTableRow,
  KozmosThemeProvider,
  KozmosToaster,
  KozmosToggleButton,
  KozmosTourStep,
  KozmosWayfindingCard,
  toast,
} from "@kozmos-ds/vue";
import { Plus } from "@kozmos-ds/icons/vue";

/**
 * What packages/react/tests/integration/part-geometry.fixture.tsx draws,
 * drawn by the built `@kozmos-ds/vue`, under the same test ids, so
 * scripts/check-part-geometry.mjs reads both with one list. A part added to
 * one is added to the other.
 */
type Scene = {
  scene: string;
  density: "touch" | "compact";
  dir: "ltr" | "rtl";
  side?: "left" | "right";
  dismissible?: boolean;
  width?: string;
};
type Drawn = VNode | VNode[];

const nothing = () => {};
const OPTIONS = [
  { value: "map", label: "Map" },
  { value: "list", label: "List" },
];
const box = (id: string, child: VNode) =>
  h("div", { "data-testid": id }, [child]);
const plus = () => h(Plus);

const buttons = (): Drawn => [
  ...(["sm", "default", "lg"] as const).map((size) =>
    h("div", { key: size }, [
      h(KozmosButton, { "data-testid": `button-${size}`, size }, () => "Save"),
      h(
        KozmosToggleButton,
        { "data-testid": `toggle-${size}`, size },
        () => "Labels",
      ),
      h(
        KozmosIconButton,
        { "data-testid": `icon-button-${size}`, size, "aria-label": "Add" },
        plus,
      ),
      h(
        KozmosSplitButton,
        {
          "data-testid": `split-${size}`,
          size,
          variant: "ghost",
          menuLabel: "More",
          menuItems: [],
        },
        () => "Publish",
      ),
      h(KozmosSegmentedControl, {
        "data-testid": `segmented-${size}`,
        "aria-label": "View",
        size,
        items: OPTIONS,
        defaultValue: "map",
      }),
    ]),
  ),
  h(
    KozmosButton,
    { "data-testid": "button-icon", size: "icon", "aria-label": "Add" },
    plus,
  ),
  h(KozmosFloatingActionButton, {
    "data-testid": "fab",
    "aria-label": "Add",
    size: "sm",
  }),
  h(KozmosPagination, () =>
    h(KozmosPaginationContent, () => [
      h(KozmosPaginationItem, () =>
        h(
          KozmosPaginationLink,
          { "data-testid": "page", href: "#", isActive: true },
          () => "1",
        ),
      ),
      h(KozmosPaginationItem, () =>
        h(KozmosPaginationNext, { "data-testid": "page-next", href: "#" }),
      ),
    ]),
  ),
  box(
    "notice",
    h(
      KozmosNotice,
      { onDismiss: nothing },
      { summary: () => "Lift 2 is closed", default: () => "Use lift 3." },
    ),
  ),
  h(KozmosTable, () =>
    h(KozmosTableHeader, () =>
      h(KozmosTableRow, () =>
        h(
          KozmosTableHead,
          { "data-testid": "sorted", onSort: nothing },
          () => "Name",
        ),
      ),
    ),
  ),
  box("calendar", h(KozmosCalendar, { defaultValue: "2026-12-31" })),
  box(
    "colour",
    h(KozmosColorPicker, { label: "Colour", defaultValue: "#4135F1" }),
  ),
  h(KozmosInput, {
    "data-testid": "input",
    "aria-label": "Key",
    defaultValue: "abc",
    action: { kind: "copy" },
  }),
  box(
    "combobox",
    h(KozmosCombobox, {
      label: "View",
      options: OPTIONS,
      defaultValue: "map",
      clearable: true,
    }),
  ),
  box(
    "number",
    h(KozmosNumberInput, {
      label: "Capacity",
      defaultValue: 2,
      showSteppers: true,
    }),
  ),
];

/** An app's own icon in each button: 24, as it draws itself, and a small one. */
const symbols = (): Drawn => [
  ...(["sm", "default", "lg"] as const).map((size) =>
    h("div", { key: size }, [
      h(KozmosButton, { "data-testid": `words-${size}`, size }, () => [
        plus(),
        "Save",
      ]),
      h(KozmosToggleButton, { "data-testid": `toggle-${size}`, size }, () => [
        plus(),
        "Labels",
      ]),
      h(
        KozmosSplitButton,
        {
          "data-testid": `split-${size}`,
          size,
          menuLabel: "More",
          menuItems: [],
        },
        () => [plus(), "Publish"],
      ),
      h(
        KozmosIconButton,
        { "data-testid": `icon-button-${size}`, size, "aria-label": "Add" },
        plus,
      ),
      h(
        KozmosIconButton,
        { "data-testid": `small-${size}`, size, "aria-label": "Add" },
        () => h(KozmosIcon, { icon: Plus, size: "xs" }),
      ),
    ]),
  ),
  h(
    KozmosIconButton,
    { "data-testid": "icon-button", "aria-label": "Add" },
    plus,
  ),
  h(
    KozmosButton,
    { "data-testid": "button-icon", size: "icon", "aria-label": "Add" },
    plus,
  ),
];

/** Decision 89: these keep touch geometry on a compact page. */
const sdk = (): Drawn => [
  box(
    "wayfinding",
    h(KozmosWayfindingCard, { title: "Gate 12", onClose: nothing }),
  ),
  box("assistant", h(KozmosAICompanionPanel, { open: true, onClose: nothing })),
  box(
    "assistant-inherits",
    h(KozmosAICompanionPanel, {
      open: true,
      density: "inherit",
      onClose: nothing,
    }),
  ),
  ...(["touch", "compact"] as const).map((density) =>
    h(KozmosDensityScope, { density }, () =>
      h(
        KozmosIconButton,
        { "data-testid": `scope-${density}`, "aria-label": "Add" },
        plus,
      ),
    ),
  ),
];

function draw({ scene, side, dismissible = true, width }: Scene): Drawn {
  switch (scene) {
    case "buttons":
      return buttons();
    case "symbols":
      return symbols();
    case "sdk":
      return sdk();
    case "dialog":
      return h(KozmosDialog, { open: true }, () =>
        h(KozmosDialogContent, { "data-testid": "card" }, () =>
          h(KozmosDialogHeader, () => h(KozmosDialogTitle, () => "Gate 12")),
        ),
      );
    case "sheet":
      return h(KozmosBottomSheet, { open: true }, () =>
        h(KozmosBottomSheetContent, { "data-testid": "card" }, () =>
          h(KozmosBottomSheetHeader, () =>
            h(KozmosBottomSheetTitle, () => "Gate 12"),
          ),
        ),
      );
    case "tour":
      return h(
        KozmosTourStep,
        {
          open: true,
          "data-testid": "card",
          onClose: nothing,
          onNext: nothing,
        },
        { title: () => "Gate 12", body: () => "Each site is listed here." },
      );
    case "toast":
      return h(KozmosToaster);
    default:
      return h(KozmosDrawer, { defaultOpen: true }, () =>
        h(
          KozmosDrawerContent,
          {
            "data-testid": "card",
            side,
            class: width,
            onInteractOutside: (event: Event) => {
              if (!dismissible) event.preventDefault();
            },
          },
          () =>
            h(KozmosDrawerHeader, () => h(KozmosDrawerTitle, () => "Gate 12")),
        ),
      );
  }
}

const shown = shallowRef<(Scene & { key: number }) | null>(null);
let drawn = 0;
Object.assign(window, {
  drawScene(scene: Scene) {
    drawn += 1;
    shown.value = { ...scene, key: drawn };
  },
  showToast: () =>
    toast("Saved", {
      duration: Infinity,
      closeVisible: "always",
      action: { label: "Undo", onClick: nothing },
    }),
  clearToasts: () => toast.dismiss(),
});

createApp({
  render() {
    const scene = shown.value;
    return (
      scene &&
      h(
        KozmosThemeProvider,
        {
          key: scene.key,
          theme: "light",
          dir: scene.dir,
          density: scene.density,
        },
        () => draw(scene),
      )
    );
  },
}).mount("#fixture");
