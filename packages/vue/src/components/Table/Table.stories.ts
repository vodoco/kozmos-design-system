import type { Meta, StoryObj } from "@storybook/vue3";
import { h, ref } from "vue";
import {
  KozmosTable,
  KozmosTableBody,
  KozmosTableCaption,
  KozmosTableCell,
  KozmosTableHead,
  KozmosTableHeader,
  KozmosTableRow,
  KozmosTableRowSelect,
  KozmosTableSelectAll,
  type KozmosTableSortDirection,
} from "../../index";

/**
 * Vue's Table: the stories React's has, with the same names and args, each
 * drawn as React's story draws it, from Kozmos parts only, inside the
 * KozmosThemeProvider the Storybook's decorator gives every story.
 * test/parity/table.parity.spec.ts draws them in both.
 */
type Args = Record<string, unknown>;

const meta: Meta<Args> = {
  title: "Vue/Core/Data display/Table",
  component: KozmosTable,
};

export default meta;
type Story = StoryObj<Args>;

const text = (words: string) => () => words;
const head = (words: string, props: Record<string, unknown> = {}) =>
  h(KozmosTableHead, props, text(words));
const cell = (words: string, props: Record<string, unknown> = {}) =>
  h(KozmosTableCell, props, text(words));

export const Default: Story = {
  render: () => ({
    setup: () => () =>
      h(KozmosTable, null, () => [
        h(KozmosTableCaption, null, text("A list of your recent invoices.")),
        h(KozmosTableHeader, null, () =>
          h(KozmosTableRow, null, () => [
            head("Invoice", { class: "w-24" }),
            head("Status"),
            head("Method"),
            head("Amount", { class: "text-right" }),
          ]),
        ),
        h(KozmosTableBody, null, () => [
          h(KozmosTableRow, null, () => [
            cell("INV001", { class: "font-medium" }),
            cell("Paid"),
            cell("Credit Card"),
            cell("$250.00", { class: "text-right" }),
          ]),
          h(KozmosTableRow, null, () => [
            cell("INV002", { class: "font-medium" }),
            cell("Pending"),
            cell("PayPal"),
            cell("$80.00", { class: "text-right" }),
          ]),
        ]),
      ]),
  }),
};

/**
 * Decision 159: a 1px border and the control radius, 16, round the table, as
 * Figma, SwiftUI and Compose draw it. The header and rows are clipped inside
 * the frame, and the caption sits inside it, at its foot. Off by default.
 */
export const Framed: Story = {
  args: { framed: true },
  render: (args) => ({
    setup: () => () =>
      h(KozmosTable, args, () => [
        h(KozmosTableCaption, null, text("Places in this venue")),
        h(KozmosTableHeader, null, () =>
          h(KozmosTableRow, null, () => [
            head("Name"),
            head("Floor"),
            head("Visitors", { class: "text-right" }),
          ]),
        ),
        h(KozmosTableBody, null, () => [
          h(KozmosTableRow, null, () => [
            cell("Reception", { class: "font-medium" }),
            cell("Ground"),
            cell("412", { class: "text-right" }),
          ]),
          h(KozmosTableRow, { "data-state": "selected" }, () => [
            cell("Library", { class: "font-medium" }),
            cell("First"),
            cell("87", { class: "text-right" }),
          ]),
          h(KozmosTableRow, null, () => [
            cell("Roof garden", { class: "font-medium" }),
            cell("Fifth"),
            cell("35", { class: "text-right" }),
          ]),
        ]),
      ]),
  }),
};

const users = [
  { id: "ada", name: "Ada Lovelace", role: "Admin" },
  { id: "grace", name: "Grace Hopper", role: "Editor" },
  { id: "katherine", name: "Katherine Johnson", role: "Viewer" },
];

/**
 * GAP-171 (decision 209): User Management's rows, selected by pointer or by
 * Space on each row's checkbox. The header's box selects them all and is
 * mixed while some are; a status says how many are selected.
 */
export const Selectable: Story = {
  render: () => ({
    setup: () => {
      const selected = ref<string[]>(["grace"]);
      return () =>
        h(
          KozmosTable,
          {
            framed: true,
            selectable: true,
            selectedIds: selected.value,
            "onUpdate:selectedIds": (ids: string[]) => (selected.value = ids),
          },
          () => [
            h(KozmosTableHeader, null, () =>
              h(KozmosTableRow, null, () => [
                h(KozmosTableHead, null, () => h(KozmosTableSelectAll)),
                head("Name"),
                head("Role"),
              ]),
            ),
            h(KozmosTableBody, null, () =>
              users.map((user) =>
                h(KozmosTableRow, { key: user.id, rowId: user.id }, () => [
                  h(KozmosTableCell, null, () =>
                    h(KozmosTableRowSelect, { label: `Select ${user.name}` }),
                  ),
                  cell(user.name, { class: "font-medium" }),
                  cell(user.role),
                ]),
              ),
            ),
          ],
        );
    },
  }),
};

/**
 * GAP-503: `density="compact"`, for a long table beside something else. A
 * row of words is 36 where it is 52, and the words are as large. Without
 * `density` a table follows a compact KozmosThemeProvider or
 * KozmosDensityScope.
 */
export const Compact: Story = {
  render: () => ({
    setup: () => {
      const selected = ref<string[]>(["grace"]);
      return () =>
        h(
          KozmosTable,
          {
            density: "compact",
            framed: true,
            selectable: true,
            selectedIds: selected.value,
            "onUpdate:selectedIds": (ids: string[]) => (selected.value = ids),
          },
          () => [
            h(KozmosTableHeader, null, () =>
              h(KozmosTableRow, null, () => [
                h(KozmosTableHead, null, () => h(KozmosTableSelectAll)),
                head("Name"),
                head("Role"),
              ]),
            ),
            h(KozmosTableBody, null, () =>
              users.map((user) =>
                h(KozmosTableRow, { key: user.id, rowId: user.id }, () => [
                  h(KozmosTableCell, null, () =>
                    h(KozmosTableRowSelect, { label: `Select ${user.name}` }),
                  ),
                  cell(user.name, { class: "font-medium" }),
                  cell(user.role),
                ]),
              ),
            ),
          ],
        );
    },
  }),
};

const floors = [
  { name: "Ground", pois: 1204, share: "48.2%" },
  { name: "First", pois: 86, share: "3.4%" },
  { name: "Roof", pois: 3, share: "0.1%" },
];

/**
 * GAP-037 (decision 209): a header that sorts, and numbers aligned to the
 * end in tabular figures, so counts and percentages line up.
 */
export const SortableNumeric: Story = {
  render: () => ({
    setup: () => {
      const direction = ref<KozmosTableSortDirection>("descending");
      return () => {
        const sorted = [...floors].sort((a, b) =>
          direction.value === "ascending" ? a.pois - b.pois : b.pois - a.pois,
        );
        return h(KozmosTable, { framed: true }, () => [
          h(KozmosTableHeader, null, () =>
            h(KozmosTableRow, null, () => [
              head("Floor"),
              h(
                KozmosTableHead,
                {
                  numeric: true,
                  sortDirection: direction.value,
                  onSort: () =>
                    (direction.value =
                      direction.value === "ascending"
                        ? "descending"
                        : "ascending"),
                },
                text("POIs"),
              ),
              head("Share", { numeric: true }),
            ]),
          ),
          h(KozmosTableBody, null, () =>
            sorted.map((floor) =>
              h(KozmosTableRow, { key: floor.name }, () => [
                cell(floor.name, { class: "font-medium" }),
                cell(floor.pois.toLocaleString("en-US"), { numeric: true }),
                cell(floor.share, { numeric: true }),
              ]),
            ),
          ),
        ]);
      };
    },
  }),
};
