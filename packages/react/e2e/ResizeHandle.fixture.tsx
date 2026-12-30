import React from "react";
import { ResizeHandle } from "../src/components/ResizeHandle";
import { ThemeProvider } from "../src/components/ThemeProvider";

/** A panel, its handle and the page beside it, 600 wide (GAP-530). */
export function ResizablePanel({
  collapsible = false,
  dir = "ltr",
  panelPlacement = "start",
}: {
  collapsible?: boolean;
  dir?: "ltr" | "rtl";
  panelPlacement?: "start" | "end";
}) {
  const [width, setWidth] = React.useState(200);
  const [kept, setKept] = React.useState<number[]>([]);
  const panel = (
    <button
      data-testid="panel"
      className="shrink-0 overflow-hidden"
      hidden={width === 0}
      style={{ width }}
    />
  );
  const handle = (
    <ResizeHandle
      collapsible={collapsible}
      max={400}
      min={160}
      onValueChange={setWidth}
      onValueCommit={(next) => setKept((all) => [...all, next])}
      panelPlacement={panelPlacement}
      value={width}
    />
  );
  return (
    <ThemeProvider density="touch" dir={dir} theme="light">
      <div
        data-testid="row"
        className="flex overflow-hidden"
        style={{ width: 600, height: 300 }}
      >
        {panelPlacement === "start" && panel}
        {panelPlacement === "start" && handle}
        <button data-testid="page" className="min-w-0 flex-1" />
        {panelPlacement === "end" && handle}
        {panelPlacement === "end" && panel}
      </div>
      <output data-testid="kept">{kept.join(" ")}</output>
    </ThemeProvider>
  );
}
