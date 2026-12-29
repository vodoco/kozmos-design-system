import React from "react";
import { ThemeProvider } from "../src/components/ThemeProvider/ThemeProvider";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "../src/components/Dialog/Dialog";
import { Input } from "../src/components/Input/Input";
import { SearchBar } from "../src/components/SearchBar/SearchBar";

/** An open dialog with its close. */
export const OpenDialog = () => (
  <ThemeProvider theme="light">
    <Dialog open>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Delete this level?</DialogTitle>
          <DialogDescription>
            Its places and routes go with it.
          </DialogDescription>
        </DialogHeader>
      </DialogContent>
    </Dialog>
  </ThemeProvider>
);

/** The map's search field over an ordinary one. */
export const Fields = () => (
  <ThemeProvider theme="light">
    <div style={{ width: 360, padding: 16 }}>
      <SearchBar aria-label="Search" value="Coffee" onChange={() => {}} />
      <Input aria-label="Name" defaultValue="Coffee" />
    </div>
  </ThemeProvider>
);
