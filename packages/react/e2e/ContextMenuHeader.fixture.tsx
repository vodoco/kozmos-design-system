import React from "react";
import { Combobox } from "../src/components/Combobox";
import {
  ContextMenu,
  ContextMenuContent,
  ContextMenuItem,
  ContextMenuSub,
  ContextMenuSubContent,
  ContextMenuSubTrigger,
  ContextMenuTrigger,
} from "../src/components/ContextMenu";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "../src/components/Select";
import { ThemeProvider } from "../src/components/ThemeProvider";

const FEATURES = [
  "Gate A12",
  "Gate A14",
  "Security desk",
  "Lift 4",
  "Stairs 2",
].map((name) => ({ label: name, value: name }));

/** A map with several features under the pointer, and their menu (GAP-499). */
export function FeatureMenu({
  few = false,
  picker = "combobox",
  modal = true,
  dir = "ltr",
  theme = "light",
  density,
}: {
  /** One feature alone, so the list is short. */
  few?: boolean;
  picker?: "combobox" | "select";
  modal?: boolean;
  dir?: "ltr" | "rtl";
  theme?: "light" | "dark";
  density?: "touch" | "compact";
}) {
  const [feature, setFeature] = React.useState("Gate A12");
  const features = few ? FEATURES.slice(0, 1) : FEATURES;
  const [log, setLog] = React.useState<string[]>([]);
  const act = (name: string) => () =>
    setLog((before) => [...before, `${name} ${feature}`]);
  return (
    <ThemeProvider dir={dir} theme={theme} density={density}>
      <ContextMenu
        modal={modal}
        onOpenChange={(open) =>
          setLog((before) => [...before, open ? "open" : "shut"])
        }
      >
        <ContextMenuTrigger asChild>
          <div
            data-testid="map"
            tabIndex={0}
            style={{ height: 120, border: "1px solid" }}
          >
            The map
          </div>
        </ContextMenuTrigger>
        <ContextMenuContent
          aria-label={`Actions for ${feature}`}
          data-testid="panel"
          header={
            picker === "combobox" ? (
              <Combobox
                aria-label="Map feature"
                clearable={false}
                options={features}
                value={feature}
                onValueChange={setFeature}
              />
            ) : (
              <Select value={feature} onValueChange={setFeature}>
                <SelectTrigger aria-label="Map feature">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {features.map(({ value }) => (
                    <SelectItem key={value} value={value}>
                      {value}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            )
          }
        >
          <ContextMenuItem onSelect={act("Edit")}>Edit</ContextMenuItem>
          <ContextMenuItem onSelect={act("Copy")}>Copy</ContextMenuItem>
          <ContextMenuSub>
            <ContextMenuSubTrigger>Move to level</ContextMenuSubTrigger>
            <ContextMenuSubContent>
              <ContextMenuItem onSelect={act("Level 1")}>
                Level 1
              </ContextMenuItem>
            </ContextMenuSubContent>
          </ContextMenuSub>
          <ContextMenuItem onSelect={act("Delete")}>Delete</ContextMenuItem>
        </ContextMenuContent>
      </ContextMenu>
      <button type="button">Beside the map</button>
      <output data-testid="log">{log.join(", ")}</output>
    </ThemeProvider>
  );
}
