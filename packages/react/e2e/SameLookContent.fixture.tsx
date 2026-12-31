import React from "react";
import { ThemeProvider } from "../src/components/ThemeProvider/ThemeProvider";
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from "../src/components/Accordion/Accordion";
import { Button } from "../src/components/Button/Button";
import { EmptyState } from "../src/components/EmptyState/EmptyState";
import { IconButton } from "../src/components/IconButton/IconButton";
import { List, ListItem, ListItemStatus } from "../src/components/List/List";
import { Navbar } from "../src/components/Navbar/Navbar";
import { NavigationItem } from "../src/components/NavigationItem/NavigationItem";
import { SettingsRow } from "../src/components/SettingsRow/SettingsRow";
import { Sidebar } from "../src/components/Sidebar/Sidebar";
import { Stepper } from "../src/components/Stepper/Stepper";
import { Switch } from "../src/components/Switch/Switch";
import { Tag } from "../src/components/Tag/Tag";
import {
  Toast,
  ToastAction,
  ToastClose,
  ToastDescription,
  ToastProvider,
  ToastTitle,
  ToastViewport,
} from "../src/components/Toast/Toast";

/** A toast with its close always shown, or with none. */
export function ToastClosePlace({
  dir,
  close = true,
  theme = "light",
  disabled,
}: {
  dir?: "ltr" | "rtl";
  close?: boolean;
  theme?: "light" | "dark";
  disabled?: boolean;
}) {
  return (
    <ThemeProvider theme={theme} dir={dir}>
      <ToastProvider duration={Infinity}>
        <Toast open tone="success" data-testid="toast">
          <div data-testid="words" style={{ flex: 1 }}>
            <ToastTitle>Location saved</ToastTitle>
            <ToastDescription>Find it in your saved places.</ToastDescription>
          </div>
          <ToastAction altText="Undo the save">Undo</ToastAction>
          {close && (
            <ToastClose
              visible="always"
              aria-label="Dismiss"
              disabled={disabled}
            />
          )}
        </Toast>
        <ToastViewport />
      </ToastProvider>
    </ThemeProvider>
  );
}

const toned = {
  title: "No map content found",
  tone: "alert",
} as const;

/** Each piece an EmptyState can end with, on a surface that shows its room. */
export function EmptyStateEnds() {
  return (
    <ThemeProvider theme="light">
      <div style={{ width: 360, padding: 16, display: "grid", gap: 8 }}>
        <EmptyState data-testid="title" {...toned} />
        <EmptyState
          data-testid="description"
          {...toned}
          description="Nothing here matches."
        />
        <EmptyState
          data-testid="list"
          {...toned}
          description="Nothing here matches."
          list={["Clear the filters"]}
        />
        <EmptyState
          data-testid="progress"
          {...toned}
          progress={{ value: 40, label: "Downloading" }}
        />
        <EmptyState
          data-testid="action"
          {...toned}
          description="Nothing here matches."
          action={<Button>Clear the filters</Button>}
        />
        <EmptyState
          data-testid="compact"
          {...toned}
          size="compact"
          description="Nothing here matches."
        />
      </div>
    </ThemeProvider>
  );
}

export function AccordionLongTitle() {
  return (
    <ThemeProvider theme="light">
      <div style={{ width: 240, padding: 16 }}>
        <Accordion type="single" collapsible>
          <AccordionItem value="hours">
            <AccordionTrigger>
              When is the visitor desk on the ground floor open
            </AccordionTrigger>
            <AccordionContent>From nine to six.</AccordionContent>
          </AccordionItem>
        </Accordion>
      </div>
    </ThemeProvider>
  );
}

export function ListRows() {
  return (
    <ThemeProvider theme="light">
      <div style={{ width: 360, padding: 16 }}>
        <List>
          <ListItem
            data-testid="two-lines"
            leading={<ListItemStatus status="done" />}
            title="Explore the map"
            description="Pan, zoom and change levels, then look for a room by its name or its number."
          />
          <ListItem
            data-testid="one-line"
            leading={<ListItemStatus status="todo" />}
            title="Explore the map"
          />
          <ListItem
            data-testid="tall-end"
            leading={<ListItemStatus status="todo" />}
            title="Explore the map"
            trailing={<Button>Start</Button>}
          />
          <ListItem
            data-testid="tag-beside"
            leading={<ListItemStatus status="done" />}
            title="Explore the map"
            titleAddon={<Tag variant="secondary">Viewer</Tag>}
            description="Pan, zoom and change levels."
          />
          <ListItem
            data-testid="help-beside"
            leading={<ListItemStatus status="todo" />}
            title="Visitor"
            titleAddon={
              <IconButton aria-label="About Visitor" size="sm" variant="ghost">
                <svg aria-hidden="true" width="16" height="16" />
              </IconButton>
            }
          />
          <SettingsRow
            data-testid="setting"
            label="Show names"
            control={<Switch />}
          />
          <ListItem data-testid="plain">
            <span>A row that is only its words</span>
          </ListItem>
        </List>
      </div>
    </ThemeProvider>
  );
}

export function NavbarEdge() {
  return (
    <ThemeProvider theme="light">
      <div style={{ height: 160, background: "white" }} data-testid="page">
        <Navbar logo={<span>Kozmos</span>} />
      </div>
    </ThemeProvider>
  );
}

const items = (placement?: "rail") => (
  <div style={{ display: "flex", flexDirection: "column" }}>
    <NavigationItem placement={placement} href="#">
      Home
    </NavigationItem>
    <NavigationItem placement={placement} href="#">
      Search
    </NavigationItem>
  </div>
);

export function SidebarEdges() {
  return (
    <ThemeProvider theme="light">
      <div style={{ display: "flex", height: 360, gap: 16 }}>
        <Sidebar data-testid="rail" variant="rail" navigation={items("rail")} />
        <Sidebar
          data-testid="rail-header"
          variant="rail"
          header={<span>PO</span>}
          navigation={items("rail")}
        />
        <Sidebar
          data-testid="expanded"
          navigation={items()}
          tools={<span>Tools</span>}
          footer={<span>Account</span>}
        />
      </div>
    </ThemeProvider>
  );
}

export function StepperLines() {
  return (
    <ThemeProvider theme="light">
      <div style={{ width: 480, padding: 16 }}>
        <Stepper steps={["Building", "Level", "Room"]} currentStep={1} />
      </div>
    </ThemeProvider>
  );
}
