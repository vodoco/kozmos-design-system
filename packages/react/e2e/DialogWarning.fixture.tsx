import React from "react";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "../src/components/Dialog";
import { Button } from "../src/components/Button";
import { ThemeProvider } from "../src/components/ThemeProvider";

/** A warning's dialog, open (GAP-531). */
export function WarningDialog({
  dir = "ltr",
  theme = "light",
  density,
  tone = "warning",
}: {
  dir?: "ltr" | "rtl";
  theme?: "light" | "dark";
  density?: "touch" | "compact";
  tone?: "default" | "warning";
}) {
  return (
    <ThemeProvider dir={dir} theme={theme} density={density}>
      <Dialog defaultOpen>
        <DialogContent>
          <DialogHeader tone={tone} data-testid="header">
            <DialogTitle data-testid="title">
              Leave the building editor without saving your changes?
            </DialogTitle>
            <DialogDescription data-testid="description">
              Your changes to this building will be lost.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button variant="outline">Keep editing</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </ThemeProvider>
  );
}
