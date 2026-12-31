import type { ReactNode } from "react";
import { createRoot } from "react-dom/client";
import {
  AICompanionPanel,
  BottomSheet,
  BottomSheetContent,
  BottomSheetHeader,
  BottomSheetTitle,
  Button,
  Calendar,
  ColorPicker,
  Combobox,
  DensityScope,
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  Drawer,
  DrawerContent,
  DrawerHeader,
  DrawerTitle,
  FloatingActionButton,
  Icon,
  IconButton,
  Input,
  Notice,
  NumberInput,
  Pagination,
  PaginationContent,
  PaginationItem,
  PaginationLink,
  PaginationNext,
  SegmentedControl,
  SplitButton,
  Table,
  TableHead,
  TableHeader,
  TableRow,
  ThemeProvider,
  Toaster,
  ToggleButton,
  TourStep,
  WayfindingCard,
  toast,
  type ThemeDensity,
} from "@kozmos-ds/react";
import { Plus } from "@kozmos-ds/icons";

/**
 * What scripts/check-part-geometry.mjs measures, drawn by React's built
 * package: the buttons whose corner follows their size in compact (decision
 * 333), the symbols in them (decision 340), and a side drawer beside the strip
 * of page it leaves (decision 334).
 * packages/vue/test/integration/part-geometry-host.ts draws the same under the
 * same test ids. The check draws a scene at a time through `window.drawScene`.
 */
type Scene = {
  scene: string;
  density: ThemeDensity;
  dir: "ltr" | "rtl";
  side?: "left" | "right";
  dismissible?: boolean;
  width?: string;
};

const nothing = () => {};
const SIZES = ["sm", "default", "lg"] as const;
const OPTIONS = [
  { value: "map", label: "Map" },
  { value: "list", label: "List" },
];
const box = (id: string, children: ReactNode) => (
  <div data-testid={id}>{children}</div>
);

function Buttons() {
  return (
    <>
      {SIZES.map((size) => (
        <div key={size}>
          <Button data-testid={`button-${size}`} size={size}>
            Save
          </Button>
          <ToggleButton data-testid={`toggle-${size}`} size={size}>
            Labels
          </ToggleButton>
          <IconButton
            data-testid={`icon-button-${size}`}
            size={size}
            aria-label="Add"
          >
            <Plus />
          </IconButton>
          <SplitButton
            data-testid={`split-${size}`}
            size={size}
            variant="ghost"
            menuLabel="More"
            menuItems={[]}
            onMainClick={nothing}
          >
            Publish
          </SplitButton>
          <SegmentedControl
            data-testid={`segmented-${size}`}
            aria-label="View"
            size={size}
            items={OPTIONS}
            defaultValue="map"
          />
        </div>
      ))}
      <Button data-testid="button-icon" size="icon" aria-label="Add">
        <Plus />
      </Button>
      <FloatingActionButton data-testid="fab" aria-label="Add" size="sm" />
      <Pagination>
        <PaginationContent>
          <PaginationItem>
            <PaginationLink data-testid="page" href="#" isActive>
              1
            </PaginationLink>
          </PaginationItem>
          <PaginationItem>
            <PaginationNext data-testid="page-next" href="#" />
          </PaginationItem>
        </PaginationContent>
      </Pagination>
      {box(
        "notice",
        <Notice summary="Lift 2 is closed" onDismiss={nothing}>
          Use lift 3.
        </Notice>,
      )}
      <Table>
        <TableHeader>
          <TableRow>
            <TableHead data-testid="sorted" onSort={nothing}>
              Name
            </TableHead>
          </TableRow>
        </TableHeader>
      </Table>
      {box("calendar", <Calendar defaultValue="2026-12-31" />)}
      {box("colour", <ColorPicker label="Colour" defaultValue="#4135F1" />)}
      <Input
        data-testid="input"
        aria-label="Key"
        defaultValue="abc"
        action={{ kind: "copy" }}
      />
      {box(
        "combobox",
        <Combobox
          label="View"
          options={OPTIONS}
          defaultValue="map"
          clearable
        />,
      )}
      {box(
        "number",
        <NumberInput label="Capacity" defaultValue={2} showSteppers />,
      )}
    </>
  );
}

/** An app's own icon in each button: 24, as it draws itself, and a small one. */
function Symbols() {
  return (
    <>
      {SIZES.map((size) => (
        <div key={size}>
          <Button data-testid={`words-${size}`} size={size}>
            <Plus /> Save
          </Button>
          <ToggleButton data-testid={`toggle-${size}`} size={size}>
            <Plus /> Labels
          </ToggleButton>
          <SplitButton
            data-testid={`split-${size}`}
            size={size}
            menuLabel="More"
            menuItems={[]}
            onMainClick={nothing}
          >
            <Plus /> Publish
          </SplitButton>
          <IconButton
            data-testid={`icon-button-${size}`}
            size={size}
            aria-label="Add"
          >
            <Plus />
          </IconButton>
          <IconButton
            data-testid={`small-${size}`}
            size={size}
            aria-label="Add"
          >
            <Icon icon={Plus} size="xs" />
          </IconButton>
        </div>
      ))}
      <IconButton data-testid="icon-button" aria-label="Add">
        <Plus />
      </IconButton>
      <Button data-testid="button-icon" size="icon" aria-label="Add">
        <Plus />
      </Button>
    </>
  );
}

/** Decision 89: these keep touch geometry on a compact page. */
function Sdk() {
  return (
    <>
      {box("wayfinding", <WayfindingCard title="Gate 12" onClose={nothing} />)}
      {box("assistant", <AICompanionPanel open onClose={nothing} />)}
      {box(
        "assistant-inherits",
        <AICompanionPanel open density="inherit" onClose={nothing} />,
      )}
      <DensityScope density="touch">
        <IconButton data-testid="scope-touch" aria-label="Add">
          <Plus />
        </IconButton>
      </DensityScope>
      <DensityScope density="compact">
        <IconButton data-testid="scope-compact" aria-label="Add">
          <Plus />
        </IconButton>
      </DensityScope>
    </>
  );
}

function Draw({ scene, side, dismissible = true, width }: Scene) {
  switch (scene) {
    case "buttons":
      return <Buttons />;
    case "symbols":
      return <Symbols />;
    case "sdk":
      return <Sdk />;
    case "dialog":
      return (
        <Dialog open>
          <DialogContent data-testid="card">
            <DialogHeader>
              <DialogTitle>Gate 12</DialogTitle>
            </DialogHeader>
          </DialogContent>
        </Dialog>
      );
    case "sheet":
      return (
        <BottomSheet open>
          <BottomSheetContent data-testid="card">
            <BottomSheetHeader>
              <BottomSheetTitle>Gate 12</BottomSheetTitle>
            </BottomSheetHeader>
          </BottomSheetContent>
        </BottomSheet>
      );
    case "tour":
      return (
        <TourStep
          open
          data-testid="card"
          title="Gate 12"
          body="Each site is listed here."
          onClose={nothing}
          onNext={nothing}
        />
      );
    case "toast":
      return <Toaster />;
    default:
      return (
        <Drawer defaultOpen>
          <DrawerContent
            data-testid="card"
            side={side}
            className={width}
            onInteractOutside={(event) => {
              if (!dismissible) event.preventDefault();
            }}
          >
            <DrawerHeader>
              <DrawerTitle>Gate 12</DrawerTitle>
            </DrawerHeader>
          </DrawerContent>
        </Drawer>
      );
  }
}

const root = createRoot(document.getElementById("fixture")!);
let drawn = 0;
Object.assign(window, {
  drawScene(scene: Scene) {
    drawn += 1;
    root.render(
      <ThemeProvider
        key={drawn}
        theme="light"
        dir={scene.dir}
        density={scene.density}
      >
        <Draw {...scene} />
      </ThemeProvider>,
    );
  },
  showToast: () =>
    toast("Saved", {
      duration: Infinity,
      closeVisible: "always",
      action: { label: "Undo", onClick: nothing },
    }),
  clearToasts: () => toast.dismiss(),
});
