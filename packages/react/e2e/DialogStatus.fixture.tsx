import React from "react";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  type DialogHeaderTone,
} from "../src/components/Dialog";
import { Button } from "../src/components/Button";
import { ThemeProvider } from "../src/components/ThemeProvider";

/** A dialog about a status, open (GAP-531, decision 323). */
export function StatusDialog({
  dir = "ltr",
  theme = "light",
  density,
  tone = "warning",
  title = "Leave without saving?",
  described = "within",
  media = false,
}: {
  dir?: "ltr" | "rtl";
  theme?: "light" | "dark";
  density?: "touch" | "compact";
  tone?: DialogHeaderTone;
  title?: string;
  /** Where the description stands: in the header, or a section after it. */
  described?: "within" | "after";
  media?: boolean;
}) {
  const description = (
    <DialogDescription data-testid="description">
      Your changes to this building will be lost.
    </DialogDescription>
  );
  return (
    <ThemeProvider dir={dir} theme={theme} density={density}>
      <Dialog defaultOpen>
        <DialogContent>
          <DialogHeader
            tone={tone}
            media={media ? <svg width="40" height="40" /> : undefined}
          >
            <DialogTitle data-testid="title">{title}</DialogTitle>
            {described === "within" ? description : null}
          </DialogHeader>
          {described === "after" ? description : null}
          <DialogFooter>
            <Button variant="outline">Keep editing</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </ThemeProvider>
  );
}
