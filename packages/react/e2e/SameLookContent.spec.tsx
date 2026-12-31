import { test, expect } from "@playwright/experimental-ct-react";
import type { Locator } from "@playwright/test";
import React from "react";
import { apart, boxOf, coloursAt, wordLines } from "./drawn";
import {
  AccordionLongTitle,
  EmptyStateEnds,
  ListRows,
  NavbarEdge,
  SidebarEdges,
  StepperLines,
  ToastClosePlace,
} from "./SameLookContent.fixture";

// The content parts whose web drawing was at fault when the web, iPhone and
// Android were compared (Olcay, 2026-12-24), each read from what is drawn.

type Box = Awaited<ReturnType<typeof boxOf>>;
const middle = (box: Pick<Box, "top" | "bottom">) => (box.top + box.bottom) / 2;

/** A toast slides in: it is measured once it stands still. */
const atRest = (toast: Locator) =>
  toast.evaluate((element) =>
    Promise.all(element.getAnimations().map((slide) => slide.finished)).then(
      () => undefined,
    ),
  );

// The close was in the toast's top corner; Figma's and the phones' is in the
// row, level with the words and the action.
for (const dir of ["ltr", "rtl"] as const)
  test(`${dir}: a Toast's close is in its row, clear of the action`, async ({
    mount,
    page,
  }) => {
    await mount(<ToastClosePlace dir={dir} />);
    await atRest(page.getByTestId("toast"));
    const toast = await boxOf(page.getByTestId("toast"));
    const button = page.getByRole("button", { name: "Dismiss" });
    const close = await boxOf(button);
    const action = await boxOf(page.getByRole("button", { name: "Undo" }));
    const icon = await boxOf(page.getByTestId("toast").locator("> svg"));
    const cross = await boxOf(button.locator("svg"));
    expect(Math.abs(middle(close) - middle(toast))).toBeLessThanOrEqual(0.5);
    expect(Math.abs(middle(action) - middle(toast))).toBeLessThanOrEqual(0.5);
    const [room, gap, start] =
      dir === "ltr"
        ? [
            toast.right - cross.right,
            close.left - action.right,
            icon.left - toast.left,
          ]
        : [
            cross.left - toast.left,
            action.left - close.right,
            toast.right - icon.right,
          ];
    // The cross stands as far in as the tone's icon at the other end, 24 from
    // the toast's edge as Figma's and the phones' does.
    expect(room).toBeCloseTo(24, 1);
    expect(start).toBeCloseTo(24, 1);
    expect(gap).toBeGreaterThanOrEqual(8);
    // Its 44 target is inside the toast, round the cross.
    for (const [dx, dy] of [
      [0, 0],
      [0, -21],
      [0, 21],
      [-21, 0],
      [21, 0],
    ])
      expect(
        await page.evaluate(
          ([x, y]) =>
            document
              .elementFromPoint(x, y)
              ?.closest("button")
              ?.getAttribute("aria-label"),
          [(close.left + close.right) / 2 + dx, middle(close) + dy],
        ),
        `${dx}, ${dy}`,
      ).toBe("Dismiss");
  });

test("a Toast with no close ends as far in as it starts", async ({
  mount,
  page,
}) => {
  await mount(<ToastClosePlace close={false} />);
  await atRest(page.getByTestId("toast"));
  const toast = await boxOf(page.getByTestId("toast"));
  const action = await boxOf(page.getByRole("button", { name: "Undo" }));
  const icon = await boxOf(page.getByTestId("toast").locator("> svg"));
  expect(toast.right - action.right).toBeCloseTo(24, 1);
  expect(icon.left - toast.left).toBeCloseTo(24, 1);
});

test("a Toast has 24 over its words and under them, and its cross is every close's grey, disabled too", async ({
  mount,
  page,
}) => {
  for (const [theme, grey] of [
    ["light", "rgb(93, 98, 111)"],
    ["dark", null],
  ] as const)
    for (const disabled of [false, true]) {
      const mounted = await mount(
        <ToastClosePlace theme={theme} disabled={disabled} />,
      );
      await atRest(page.getByTestId("toast"));
      const toast = await boxOf(page.getByTestId("toast"));
      const words = await boxOf(page.getByTestId("words"));
      expect(words.top - toast.top).toBeCloseTo(24, 1);
      expect(toast.bottom - words.bottom).toBeCloseTo(24, 1);
      const close = page.getByRole("button", { name: "Dismiss" });
      const description = page
        .getByTestId("words")
        .getByText("Find it in your saved places.");
      const muted = await description.evaluate(
        (e) => getComputedStyle(e).color,
      );
      if (grey) expect(muted).toBe(grey);
      await expect(close, `${theme}, ${disabled}`).toHaveCSS("color", muted);
      await mounted.unmount();
    }
});

// Its last piece kept the margin it has above another, so there was 16 more
// room under the last line than above the first.
test("an EmptyState has the same room under its last piece as over its first", async ({
  mount,
}) => {
  const component = await mount(<EmptyStateEnds />);
  for (const last of [
    "title",
    "description",
    "list",
    "progress",
    "action",
    "compact",
  ]) {
    const state = component.getByTestId(last);
    const box = await boxOf(state);
    const children = state.locator("> *");
    const first = await boxOf(children.first());
    const end = await boxOf(children.last());
    expect
      .soft(box.bottom - end.bottom, last)
      .toBeCloseTo(first.top - box.top, 0);
  }
});

// A trigger is a button, whose words the browser centres.
test("an Accordion's title of two lines starts at the start", async ({
  mount,
}) => {
  const component = await mount(<AccordionLongTitle />);
  const trigger = component.getByRole("button");
  const lines = await wordLines(trigger);
  expect(lines.length).toBeGreaterThan(1);
  const { left } = await boxOf(trigger);
  for (const line of lines) expect(line.left - left).toBeLessThan(2);
});

// "Centred on the title's line" (decision 135): the row's own utility centred
// the mark on the whole row, 21 under a title with two lines beneath it.
test("a ListItem's mark is level with its title, and short words with the row", async ({
  mount,
}) => {
  const component = await mount(<ListRows />);
  const parts = async (row: Locator) => ({
    row: await boxOf(row),
    title: (await wordLines(row.locator('[data-slot="title"]')))[0],
  });
  for (const id of [
    "two-lines",
    "one-line",
    "tall-end",
    "tag-beside",
    "help-beside",
  ]) {
    const row = component.getByTestId(id);
    const { row: box, title } = await parts(row);
    const mark = await boxOf(
      row.locator('[data-slot="leading"] [data-status]'),
    );
    expect
      .soft(Math.abs(middle(mark) - middle(title)), id)
      .toBeLessThanOrEqual(1);
    if (id !== "two-lines" && id !== "tag-beside")
      expect(Math.abs(middle(title) - middle(box)), id).toBeLessThanOrEqual(1);
  }
  const end = await boxOf(
    component.getByTestId("tall-end").getByRole("button"),
  );
  const tall = await boxOf(component.getByTestId("tall-end"));
  expect(Math.abs(middle(end) - middle(tall))).toBeLessThanOrEqual(1);

  const setting = component.getByTestId("setting");
  const { row, title } = await parts(setting);
  const control = await boxOf(setting.getByRole("switch"));
  expect(Math.abs(middle(control) - middle(row))).toBeLessThanOrEqual(1);
  expect(Math.abs(middle(title) - middle(control))).toBeLessThanOrEqual(1);
  expect(row.right - control.right).toBeCloseTo(16, 0);

  // The gaps between the three, and a row with no slots, stay as they were.
  const first = component.getByTestId("tall-end");
  const mark = await boxOf(first.locator('[data-slot="leading"]'));
  const words = await boxOf(first.locator('[data-slot="title"]'));
  expect(words.left - mark.right).toBeCloseTo(12, 0);
  const plain = component.getByTestId("plain");
  expect(
    Math.abs(middle((await wordLines(plain))[0]) - middle(await boxOf(plain))),
  ).toBeLessThanOrEqual(1);
});

// Figma's and the phones' bar has its line and nothing under it.
test("a Navbar draws its line and no shadow under it", async ({ mount }) => {
  const component = await mount(<NavbarEdge />);
  const page = component.getByTestId("page");
  const bar = await boxOf(page.locator("> *").first());
  const line = bar.bottom - (await boxOf(page)).top;
  const [edge, ...under] = await coloursAt(page, [
    [200, line - 0.5],
    [200, line + 0.5],
    [200, line + 1.5],
    [200, line + 3.5],
  ]);
  expect(apart(edge, [199, 202, 209])).toBeLessThan(6);
  for (const colour of under) expect(colour).toEqual([255, 255, 255]);
});

test("a rail's first item is 24 from its top, 16 under a header", async ({
  mount,
}) => {
  const component = await mount(<SidebarEdges />);
  const firstItem = async (id: string) =>
    (await boxOf(component.getByTestId(id).getByRole("link").first())).top;
  const rail = await boxOf(component.getByTestId("rail"));
  expect((await firstItem("rail")) - rail.top).toBeCloseTo(24, 0);
  const headed = component.getByTestId("rail-header");
  const header = await boxOf(headed.locator('[data-slot="sidebar-header"]'));
  expect(header.top - (await boxOf(headed)).top).toBeCloseTo(24, 0);
  expect((await firstItem("rail-header")) - header.bottom).toBeCloseTo(16, 0);
});

test("a Sidebar's footer has no line over it, and its tools keep theirs", async ({
  mount,
}) => {
  const component = await mount(<SidebarEdges />);
  const expanded = component.getByTestId("expanded");
  const box = await boxOf(expanded);
  const footer = await boxOf(expanded.locator('[data-slot="sidebar-footer"]'));
  const tools = await boxOf(expanded.locator('[data-slot="sidebar-tools"]'));
  const [overFooter, overTools, surface] = await coloursAt(expanded, [
    [box.width / 2, footer.top - box.top + 0.5],
    [box.width / 2, tools.top - box.top + 0.5],
    [box.width / 2, 8],
  ]);
  expect(apart(overFooter, surface), "over the footer").toBeLessThan(3);
  expect(apart(overTools, surface), "over the tools").toBeGreaterThan(20);
});

// The line was centred on circle and label together, 12 under the circles.
test("a Stepper's lines run through the middle of its circles", async ({
  mount,
}) => {
  const component = await mount(<StepperLines />);
  const circles = await Promise.all(
    ["2", "3"].map((n) => boxOf(component.getByText(n, { exact: true }))),
  );
  const lines = component.locator(".flex-1");
  await expect(lines).toHaveCount(2);
  for (const line of await lines.all())
    for (const circle of circles)
      expect(Math.abs(middle(await boxOf(line)) - middle(circle))).toBeLessThan(
        0.6,
      );
});
