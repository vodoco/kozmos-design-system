// @vitest-environment jsdom
import { describe, expect, it } from "vitest";
import * as React from "react";
import * as KozmosReact from "@kozmos-ds/react";
import { h, ref } from "vue";
import { KozmosSaveLocationCard, KozmosThemeProvider } from "../../src/index";
import { button, e, press, STEPS_TIMEOUT, useOverlayPage } from "./overlays";
import { renderBoth } from "./render";
import { stepsBoth } from "./steps-both";

/**
 * SaveLocationCard in both: its stories are drawn from their args
 * (stories.parity.spec.ts); here, its route and note buttons drawn only
 * while saved and listened for (React's: while their callbacks are given),
 * each surface and an app's own attributes, on a server; and, mounted, what
 * React's tests cover (SaveLocationCard.test.tsx): each press heard once
 * and in its order with what it reports, `save_toggled` with the state
 * asked for, `route_requested`, the note's as the Button's own
 * `button_clicked`, and no form submitted.
 */
const both = (
  props: Record<string, unknown>,
  vueProps: Record<string, unknown> = props,
) =>
  renderBoth({
    react: KozmosReact.ThemeProvider,
    vue: KozmosThemeProvider,
    children: [
      {
        react: KozmosReact.SaveLocationCard,
        vue: KozmosSaveLocationCard,
        props,
        vueProps,
      },
    ],
  });
const noop = () => {};

useOverlayPage();

describe("KozmosSaveLocationCard draws what React's SaveLocationCard draws", () => {
  it.each<[string, Record<string, unknown>, (string | RegExp)[]]>([
    ["nothing given: its own words", {}, ["Mark My Car", "Save Location"]],
    ["saved, with no listener: one button", { isSaved: true }, ["Remove"]],
    [
      "saved, its route listened for",
      { isSaved: true, onRouteToLocation: noop },
      ["Guide Me"],
    ],
    [
      "saved, its note listened for",
      { isSaved: true, onEditNote: noop },
      ["Edit location note"],
    ],
    [
      "not saved: neither, though both are listened for",
      { onRouteToLocation: noop, onEditNote: noop },
      ["Save Location"],
    ],
    [
      "glass, in the app's words",
      {
        surface: "glass",
        title: "Masam",
        description: "Kat 2",
        isSaved: true,
      },
      ["kozmos-muted-text"],
    ],
  ])("%s", async (_name, props, shows) => {
    const { react, vue } = await both(props);
    for (const what of shows) expect(react).toMatch(what);
    expect(vue).toBe(react);
  });

  it("an app's own attributes, on the card", async () => {
    const own = { id: "car", role: "group", "aria-label": "My car" };
    const { react, vue } = await both(
      { ...own, className: "w-[360px]" },
      { ...own, class: "w-[360px]" },
    );
    expect(react).toContain('aria-label="My car"');
    expect(vue).toBe(react);
  });
});

describe(
  "KozmosSaveLocationCard's presses, as React's",
  { timeout: STEPS_TIMEOUT },
  () => {
    it("each is heard once with its report, and no form is submitted", async () => {
      const { react, vue } = await stepsBoth({
        react: (hear) => () => {
          const [saved, setSaved] = React.useState(false);
          return e(
            "form",
            { onSubmit: () => hear("submit") },
            e(KozmosReact.SaveLocationCard, {
              isSaved: saved,
              onSaveToggle: () => {
                hear("save toggle");
                setSaved(!saved);
              },
              onRouteToLocation: () => hear("route"),
              onEditNote: () => hear("note"),
            }),
          );
        },
        vue: (hear) => {
          const saved = ref(false);
          return () =>
            h("form", { onSubmit: () => hear("submit") }, [
              h(KozmosSaveLocationCard, {
                isSaved: saved.value,
                onSaveToggle: () => {
                  hear("save toggle");
                  saved.value = !saved.value;
                },
                onRouteToLocation: () => hear("route"),
                onEditNote: () => hear("note"),
              }),
            ]);
        },
        steps: [
          () => press(button("Save Location")!),
          () => press(button("Guide Me")!),
          () => press(button("Edit location note")!),
          () => press(button("Remove Location")!),
        ],
      });
      expect(react.heard).toEqual([
        "save toggle",
        "route",
        "note",
        "save toggle",
      ]);
      expect(
        react.events.map(({ component, eventName, properties }) => [
          component,
          eventName,
          ...(component === "SaveLocationCard" ? [properties] : []),
        ]),
      ).toEqual([
        ["SaveLocationCard", "save_toggled", { isSaved: true }],
        ["SaveLocationCard", "route_requested", {}],
        ["Button", "button_clicked"],
        ["SaveLocationCard", "save_toggled", { isSaved: false }],
      ]);
      expect(react.drawn[0]).not.toContain("Guide Me");
      expect(react.drawn[4]).not.toContain("Guide Me");
      expect(vue).toEqual(react);
    });

    it("a press with nothing listening reports as React's", async () => {
      const { react, vue } = await stepsBoth({
        react: () => () => e(KozmosReact.SaveLocationCard),
        vue: () => () => h(KozmosSaveLocationCard),
        steps: [() => press(button("Save Location")!)],
      });
      expect(react.events).toHaveLength(1);
      expect(vue).toEqual(react);
    });

    it("its buttons come and go with their listeners", async () => {
      const { react, vue } = await stepsBoth({
        react: () => () => {
          const [listens, setListens] = React.useState(false);
          return e(
            "div",
            null,
            e(KozmosReact.SaveLocationCard, {
              isSaved: true,
              ...(listens ? { onRouteToLocation: noop, onEditNote: noop } : {}),
            }),
            e("button", { onClick: () => setListens(!listens) }, "Listen"),
          );
        },
        vue: () => {
          const listens = ref(false);
          return () =>
            h("div", [
              h(KozmosSaveLocationCard, {
                isSaved: true,
                ...(listens.value
                  ? { onRouteToLocation: noop, onEditNote: noop }
                  : {}),
              }),
              h(
                "button",
                { onClick: () => (listens.value = !listens.value) },
                "Listen",
              ),
            ]);
        },
        steps: [() => press(button("Listen")!), () => press(button("Listen")!)],
      });
      expect(
        react.drawn.map(
          (html) =>
            html.includes("Guide Me") && html.includes("Edit location note"),
        ),
      ).toEqual([false, true, false]);
      expect(vue).toEqual(react);
    });
  },
);
