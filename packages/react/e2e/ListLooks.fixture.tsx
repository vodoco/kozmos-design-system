import React from "react";
import { InfoCircle } from "@kozmos-ds/icons";
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from "../src/components/Accordion";
import { Alert, AlertDescription, AlertTitle } from "../src/components/Alert";
import { BottomNavigation } from "../src/components/BottomNavigation";
import {
  BottomSheet,
  BottomSheetContent,
  BottomSheetTitle,
} from "../src/components/BottomSheet";
import {
  Breadcrumb,
  BreadcrumbItem,
  BreadcrumbLink,
  BreadcrumbList,
  BreadcrumbPage,
  BreadcrumbSeparator,
} from "../src/components/Breadcrumb";
import { Button } from "../src/components/Button";
import {
  ContextMenu,
  ContextMenuContent,
  ContextMenuSub,
  ContextMenuSubTrigger,
  ContextMenuTrigger,
} from "../src/components/ContextMenu";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "../src/components/Dialog";
import {
  Menu,
  MenuContent,
  MenuSub,
  MenuSubTrigger,
  MenuTrigger,
} from "../src/components/Menu";
import {
  Pagination,
  PaginationContent,
  PaginationEllipsis,
  PaginationItem,
  PaginationLink,
  PaginationPrevious,
} from "../src/components/Pagination";
import { IconButton } from "../src/components/IconButton";
import { Stepper } from "../src/components/Stepper";
import {
  Tabs,
  TabsContent,
  TabsList,
  TabsTrigger,
} from "../src/components/Tabs";
import { ThemeProvider } from "../src/components/ThemeProvider";
import {
  Timeline,
  TimelineDescription,
  TimelineItem,
  TimelineTime,
  TimelineTitle,
} from "../src/components/Timeline";
import {
  Toast,
  ToastAction,
  ToastDescription,
  Toaster,
  ToastProvider,
  ToastTitle,
  ToastViewport,
  toast as showToast,
} from "../src/components/Toast";
import { Tree } from "../src/components/Tree";

type Theme = "light" | "dark";
type Dir = "ltr" | "rtl";

const alert = () => (
  <Alert>
    <InfoCircle aria-hidden />
    <AlertTitle>Level 3 is closed</AlertTitle>
    <AlertDescription>It opens again on Monday.</AlertDescription>
  </Alert>
);

const accordion = (state: string) => (
  <Accordion type="single" defaultValue={state === "answer" ? "a" : undefined}>
    <AccordionItem value="a" disabled={state === "disabled"}>
      <AccordionTrigger loading={state === "loading"}>
        When is the desk open?
      </AccordionTrigger>
      <AccordionContent>From nine to six.</AccordionContent>
    </AccordionItem>
  </Accordion>
);

const pagination = (state: string) => {
  const off = state === "disabled" ? { "aria-disabled": true } : {};
  return (
    <Pagination>
      <PaginationContent data-testid="pages">
        <PaginationItem>
          <PaginationPrevious href="#p" {...off} />
        </PaginationItem>
        <PaginationItem>
          <PaginationLink href="#1" {...off}>
            1
          </PaginationLink>
        </PaginationItem>
        <PaginationItem>
          <PaginationLink href="#2" isActive>
            2
          </PaginationLink>
        </PaginationItem>
        <PaginationItem>
          <PaginationEllipsis />
        </PaginationItem>
      </PaginationContent>
    </Pagination>
  );
};

const timeline = (state: string) => (
  <Timeline density={state === "compact" ? "compact" : undefined}>
    {["Created", "Reviewed", "Published"].map((title, index) => (
      <TimelineItem key={title}>
        {state !== "no time" && <TimelineTime>1{index}:00</TimelineTime>}
        <TimelineTitle>{title}</TimelineTitle>
        <TimelineDescription>A line about it.</TimelineDescription>
      </TimelineItem>
    ))}
  </Timeline>
);

const tabs = () => (
  <Tabs defaultValue="map">
    <TabsList>
      <TabsTrigger value="map">Map</TabsTrigger>
      <TabsTrigger value="directions">Directions</TabsTrigger>
      <TabsTrigger value="saved">Saved</TabsTrigger>
    </TabsList>
    <TabsContent value="map">The map</TabsContent>
  </Tabs>
);

const toast = () => (
  <ToastProvider duration={Infinity}>
    <Toast open data-testid="toast">
      <div>
        <ToastTitle>Location saved</ToastTitle>
        <ToastDescription>Find it in your saved places.</ToastDescription>
      </div>
      <ToastAction altText="Undo the save">Undo</ToastAction>
    </Toast>
    <ToastViewport />
  </ToastProvider>
);

const dialog = (state: string) => (
  <Dialog open>
    <DialogContent>
      <DialogHeader>
        <DialogTitle>Delete this map?</DialogTitle>
        <DialogDescription>It cannot be brought back.</DialogDescription>
      </DialogHeader>
      <DialogFooter data-testid="footer">
        <Button variant="outline">
          {state === "long labels"
            ? "Keep it and go back to the list"
            : "Keep it"}
        </Button>
        <Button>
          {state === "long labels" ? "Delete it and every pin on it" : "Delete"}
        </Button>
      </DialogFooter>
    </DialogContent>
  </Dialog>
);

const tree = (state: string) => (
  <Tree
    ariaLabel="Levels"
    density={state === "compact" ? "compact" : undefined}
    data={[
      { id: "a", name: "Level 1" },
      { id: "b", name: "Level 2" },
    ]}
  />
);

/** Each part of the table, in one of its states there. */
const DRAW: Record<string, (state: string) => React.ReactNode> = {
  Alert: alert,
  "Alert description": alert,
  Accordion: accordion,
  "Accordion answer": () => accordion("answer"),
  "Pagination page": pagination,
  "Pagination previous": pagination,
  "Pagination more pages": pagination,
  "Stepper line": () => (
    <Stepper steps={["Building", "Level", "Room"]} currentStep={1} />
  ),
  Timeline: timeline,
  "Timeline dot": timeline,
  "Timeline line": timeline,
  "Timeline time": timeline,
  "Timeline title": timeline,
  "Timeline description": timeline,
  Tabs: tabs,
  Toast: toast,
  "Dialog footer": dialog,
  "Tree row": tree,
};

export function ListLook({
  part,
  state,
  theme,
  tokens,
  dir,
}: {
  part: string;
  state: string;
  theme: Theme;
  tokens?: Record<string, string>;
  dir?: Dir;
}) {
  return (
    <ThemeProvider theme={theme} tokens={tokens as never} dir={dir}>
      <div
        data-testid="look"
        style={{
          padding: 16,
          background: "var(--primitives-colors-background-0)",
        }}
      >
        {DRAW[part]?.(state)}
      </div>
    </ThemeProvider>
  );
}

/** Every page Pagination draws, with one that cannot be pressed. */
export function PageLinks({ density }: { density?: "touch" | "compact" }) {
  return (
    <ThemeProvider theme="light" density={density}>
      <div style={{ padding: 16 }}>{pagination("rest")}</div>
    </ThemeProvider>
  );
}

/** A list of tabs beside another thing, and one whose tabs do not fit. */
export function TabRows({ dir }: { dir?: Dir }) {
  const list = (id: string, names: string[]) => (
    <Tabs defaultValue={names[0]}>
      <TabsList data-testid={id}>
        {names.map((name) => (
          <TabsTrigger key={name} value={name}>
            {name}
          </TabsTrigger>
        ))}
      </TabsList>
    </Tabs>
  );
  return (
    <ThemeProvider theme="light" dir={dir}>
      <div data-testid="room" style={{ padding: 16 }}>
        {list("fits", ["Map", "Directions", "Saved"])}
        {/* Two fit at their own width and not at one width for both. */}
        {list("uneven", ["All", "Accessible parking spaces and lifts"])}
        {list("long", ["Overview", "Structural", "Departments", "Accessible"])}
        <div data-testid="row" style={{ display: "flex", gap: 8 }}>
          {list("beside", ["List", "Map"])}
          <Button>Filter</Button>
        </div>
        {/* A caller's own grid, two to a row. */}
        <Tabs defaultValue="1">
          <TabsList data-testid="grid" className="grid h-auto grid-cols-2">
            {["1", "2", "3", "4"].map((name) => (
              <TabsTrigger key={name} value={name}>
                {name}
              </TabsTrigger>
            ))}
          </TabsList>
        </Tabs>
      </div>
    </ThemeProvider>
  );
}

/** `toast()`'s toasts, shown one after another, over what a phone has there. */
export function PhoneToasts({
  over,
  dir,
  count = 2,
}: {
  over?: "bar" | "sheet";
  dir?: Dir;
  count?: number;
}) {
  React.useEffect(() => {
    for (let index = 1; index <= count; index += 1)
      showToast(`Toast ${index}`, { action: { label: "Undo" } });
    return () => showToast.dismiss();
  }, [count]);
  return (
    <ThemeProvider theme="light" dir={dir}>
      {over === "bar" && (
        <BottomNavigation
          items={[
            { label: "Map", icon: <InfoCircle />, active: true },
            { label: "Saved", icon: <InfoCircle /> },
          ]}
        />
      )}
      {over === "sheet" && (
        <BottomSheet open>
          <BottomSheetContent>
            <BottomSheetTitle>Choose a level</BottomSheetTitle>
            <div style={{ height: 240 }} />
          </BottomSheetContent>
        </BottomSheet>
      )}
      <Toaster duration={Infinity} limit={count} />
    </ThemeProvider>
  );
}

/** Lines and dots that are fills, which forced colours paint over. */
export function FilledMarks() {
  return (
    <ThemeProvider theme="light">
      <div style={{ width: 360, padding: 16 }}>
        <div data-testid="stepper">
          <Stepper steps={["Building", "Level", "Room"]} currentStep={1} />
        </div>
        <div data-testid="timeline">{timeline("rest")}</div>
        <div data-testid="accordion">{accordion("disabled")}</div>
      </div>
    </ThemeProvider>
  );
}

/** A long tree that draws only the rows in view. */
export function LongTree({ density }: { density: "default" | "compact" }) {
  return (
    <ThemeProvider theme="light">
      <Tree
        ariaLabel="Rooms"
        virtualized
        density={density}
        style={{ height: 440 }}
        data={Array.from({ length: 200 }, (_, index) => ({
          id: `room-${index}`,
          name: `Room ${index + 1}`,
        }))}
      />
    </ThemeProvider>
  );
}

/**
 * Two rows, the first with two actions: Kozmos's own small icon buttons, or an
 * app's own of 28 (GAP-607).
 */
export function TreeWithActions({
  density,
  compactPage,
  own,
  dir,
}: {
  density: "default" | "compact";
  compactPage?: boolean;
  own?: boolean;
  dir?: Dir;
}) {
  return (
    <ThemeProvider
      theme="light"
      density={compactPage ? "compact" : undefined}
      dir={dir}
    >
      <Tree
        ariaLabel="Levels"
        density={density}
        actionsVisibility="always"
        data={[
          { id: "a", name: "Level 1", meta: "Draft" },
          { id: "b", name: "Level 2" },
        ]}
        renderActions={({ item }) =>
          item.id === "a" &&
          ["Edit", "Delete"].map((name) =>
            own ? (
              <button
                key={name}
                type="button"
                aria-label={name}
                style={{ width: 28, height: 28 }}
              />
            ) : (
              <IconButton key={name} aria-label={name} size="sm">
                <InfoCircle aria-hidden />
              </IconButton>
            ),
          )
        }
      />
    </ThemeProvider>
  );
}

/** A trail of three. */
export function Trail({ dir }: { dir: "ltr" | "rtl" }) {
  return (
    <ThemeProvider theme="light" dir={dir}>
      <Breadcrumb>
        <BreadcrumbList>
          <BreadcrumbItem>
            <BreadcrumbLink href="#venues">Venues</BreadcrumbLink>
          </BreadcrumbItem>
          <BreadcrumbSeparator />
          <BreadcrumbItem>
            <BreadcrumbPage>Settings</BreadcrumbPage>
          </BreadcrumbItem>
        </BreadcrumbList>
      </Breadcrumb>
    </ThemeProvider>
  );
}

/** An open menu whose widest row opens another. */
export function MenuInAMenu({
  dir,
  context,
  disabled,
}: {
  dir: "ltr" | "rtl";
  context?: true;
  disabled?: true;
}) {
  return (
    <ThemeProvider theme="light" dir={dir}>
      {context ? (
        <ContextMenu dir={dir}>
          <ContextMenuTrigger>Level 1</ContextMenuTrigger>
          <ContextMenuContent>
            <ContextMenuSub>
              <ContextMenuSubTrigger disabled={disabled}>
                Move this place to a level
              </ContextMenuSubTrigger>
            </ContextMenuSub>
          </ContextMenuContent>
        </ContextMenu>
      ) : (
        <Menu open dir={dir}>
          <MenuTrigger>Level 1</MenuTrigger>
          <MenuContent>
            <MenuSub>
              <MenuSubTrigger disabled={disabled}>
                Move this place to a level
              </MenuSubTrigger>
            </MenuSub>
          </MenuContent>
        </Menu>
      )}
    </ThemeProvider>
  );
}
