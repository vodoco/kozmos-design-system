import { render, screen } from "@testing-library/react";
import {
  Table,
  TableBody,
  TableCaption,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "./Table";
import { describe, it, expect } from "vitest";

describe("Table", () => {
  it("renders correctly", () => {
    render(
      <Table>
        <TableHeader>
          <TableRow>
            <TableHead>Header</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          <TableRow>
            <TableCell>Cell</TableCell>
          </TableRow>
        </TableBody>
      </Table>,
    );
    expect(screen.getByRole("table")).toBeInTheDocument();
    expect(screen.getByText("Header")).toBeInTheDocument();
    expect(screen.getByText("Cell")).toBeInTheDocument();
  });
  // GAP-503: the density is the table's own when given, on the box round it,
  // and the stylesheet's nearest density mark otherwise. The browser test
  // (e2e/TableDensity.spec.tsx) measures the rows.
  it("marks its own density, and none when it follows the one it is in", () => {
    const { rerender } = render(<Table density="compact" />);
    const scroller = () => screen.getByRole("table").parentElement;
    expect(scroller()).toHaveClass("kozmos-table");
    expect(scroller()).toHaveAttribute("data-density", "compact");
    expect(screen.getByRole("table")).not.toHaveAttribute("density");
    rerender(<Table density="default" />);
    expect(scroller()).toHaveAttribute("data-density", "default");
    rerender(<Table />);
    expect(scroller()).not.toHaveAttribute("data-density");
  });

  // Decision 159: `framed` draws a border and the control radius round the
  // scroller, which clips the header and rows; off, nothing changes.
  const framedTable = (framed?: boolean) =>
    render(
      <Table framed={framed}>
        <TableCaption>Places</TableCaption>
        <TableHeader>
          <TableRow>
            <TableHead>Name</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          <TableRow>
            <TableCell>Reception</TableCell>
          </TableRow>
        </TableBody>
      </Table>,
    );

  it("framed draws a border and the control radius round the scroller, which clips the rows", () => {
    framedTable(true);
    const table = screen.getByRole("table");
    const frame = table.parentElement as HTMLElement;
    expect(frame).toHaveClass(
      "rounded-control",
      "border",
      "border-border",
      "overflow-auto",
    );
    // The caption sits inside the frame, so it keeps a gap above the border.
    expect(table).toHaveClass("[&>caption]:mb-4");
    expect(table).not.toHaveAttribute("framed");
  });

  it("is not framed by default, so existing tables do not change", () => {
    framedTable();
    const table = screen.getByRole("table");
    const frame = table.parentElement as HTMLElement;
    expect(frame).not.toHaveClass("rounded-control");
    expect(frame).not.toHaveClass("border");
    expect(table).not.toHaveClass("[&>caption]:mb-4");
  });
});
