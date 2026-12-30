import React from "react";

import { Checkbox } from "../src/components/Checkbox";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
  TableRowSelect,
  TableSelectAll,
} from "../src/components/Table";
import { ThemeProvider } from "../src/components/ThemeProvider";

/**
 * A selectable table in a box of a given width, and one whose first cells
 * hold an app's own checkbox with words (GAP-601).
 */
export function SelectTables({
  width,
  dir = "ltr",
  column,
}: {
  width: number;
  dir?: "ltr" | "rtl";
  /** What an app gives the checkboxes' column, on its header. */
  column?: { className?: string; style?: React.CSSProperties };
}) {
  return (
    <ThemeProvider density="touch" theme="light">
      <div dir={dir} style={{ width }}>
        <Table data-testid="select" selectable>
          <TableHeader>
            <TableRow>
              <TableHead {...column}>
                <TableSelectAll />
              </TableHead>
              <TableHead>Place</TableHead>
              <TableHead>Floor</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {["Pharmacy", "Clinic"].map((name) => (
              <TableRow key={name} rowId={name}>
                <TableCell>
                  <TableRowSelect label={`Select ${name}`} />
                </TableCell>
                <TableCell>{name}</TableCell>
                <TableCell>Level 1</TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
        <Table data-testid="own">
          <TableBody>
            <TableRow>
              <TableCell>
                <Checkbox label="Open on Sundays" />
              </TableCell>
              <TableCell>Pharmacy</TableCell>
            </TableRow>
          </TableBody>
        </Table>
      </div>
    </ThemeProvider>
  );
}
