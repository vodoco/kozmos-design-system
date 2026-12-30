import React from "react";

import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
  TableRowSelect,
  TableSelectAll,
  type TableDensity,
} from "../src/components/Table";
import { ThemeProvider } from "../src/components/ThemeProvider";
import { DensityScope } from "../src/theme/DensityScope";

/** A table of words and one that is selected and sorted (GAP-503). */
export function DenseTables({
  provider,
  scope,
  density,
}: {
  provider: "touch" | "compact";
  scope?: "touch" | "compact";
  density?: TableDensity;
}) {
  const tables = (
    <div style={{ width: 343 }}>
      <Table data-testid="words" density={density}>
        <TableHeader>
          <TableRow>
            <TableHead>Place</TableHead>
            <TableHead>Change</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          <TableRow>
            <TableCell>Pharmacy</TableCell>
            <TableCell>Opening hours</TableCell>
          </TableRow>
          <TableRow>
            <TableCell className="p-1">Clinic</TableCell>
            <TableCell className="p-1">Name</TableCell>
          </TableRow>
        </TableBody>
      </Table>
      <Table data-testid="controls" density={density} selectable>
        <TableHeader>
          <TableRow>
            <TableHead>
              <TableSelectAll />
            </TableHead>
            <TableHead sortDirection="none" onSort={() => undefined}>
              Place
            </TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {["Pharmacy", "Clinic", "Ward"].map((name) => (
            <TableRow key={name} rowId={name}>
              <TableCell>
                <TableRowSelect label={`Select ${name}`} />
              </TableCell>
              <TableCell>{name}</TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
    </div>
  );
  return (
    <ThemeProvider density={provider} theme="light">
      {scope ? <DensityScope density={scope}>{tables}</DensityScope> : tables}
    </ThemeProvider>
  );
}
