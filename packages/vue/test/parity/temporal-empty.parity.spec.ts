// @vitest-environment jsdom
import { describe, expect, it } from "vitest";
import * as KozmosReact from "@kozmos-ds/react";
import { h } from "vue";
import {
  KozmosDatePicker,
  KozmosDateRangePicker,
  KozmosTimePicker,
} from "../../src/index";
import { e, settle, STEPS_TIMEOUT, useOverlayPage } from "./overlays";
import { inBoth, typeValue, useEngines } from "./temporal";

/**
 * A date or time field that holds nothing is marked `data-empty`, whose
 * "dd/mm/yyyy" is in the hint's grey (GAP-580), in both frameworks: as it is
 * drawn, typed in, set by code and reset with its form. The colours are
 * measured in the browsers: EmptyTemporal.spec.tsx, and the Vue stories'
 * interactions.
 */
const inputs = () => [...document.querySelectorAll("input")];
const empty = () => inputs().map((input) => input.hasAttribute("data-empty"));

describe("an empty date or time field is marked in both", () => {
  useOverlayPage();
  useEngines();

  it(
    "as drawn, typed in, set by code and reset (GAP-580)",
    async () => {
      const range = { start: "2026-12-30", end: "" };
      const { react, vue } = await inBoth(
        () =>
          e(
            "form",
            null,
            e(KozmosReact.DatePicker, { label: "Date" }),
            e(KozmosReact.DatePicker, {
              label: "Date held",
              defaultValue: "2026-12-30",
            }),
            e(KozmosReact.TimePicker, { label: "Time" }),
            e(KozmosReact.DateRangePicker, { defaultValue: range }),
          ),
        () =>
          h("form", [
            h(KozmosDatePicker, { label: "Date" }),
            h(KozmosDatePicker, {
              label: "Date held",
              defaultValue: "2026-12-30",
            }),
            h(KozmosTimePicker, { label: "Time" }),
            h(KozmosDateRangePicker, { defaultValue: range }),
          ]),
        [
          empty,
          async () => {
            await typeValue(inputs()[0], "2026-12-31");
            await typeValue(inputs()[1], "");
            await typeValue(inputs()[4], "2026-12-31");
            return empty();
          },
          () => {
            inputs()[0].value = "";
            inputs()[2].value = "09:30";
            return empty();
          },
          async () => {
            document.querySelector("form")!.reset();
            await settle();
            return [empty(), inputs().map((input) => !input.value)];
          },
        ],
      );
      for (const { results } of [react, vue]) {
        const [, , drawn, , , typed, , , set, , , reset] = results;
        //                 Date   held   Time   start  end
        expect(drawn).toEqual([true, false, true, false, true]);
        expect(typed).toEqual([false, true, true, false, false]);
        expect(set).toEqual([true, true, false, false, false]);
        const [marked, held] = reset as [boolean[], boolean[]];
        expect(marked).toEqual(held);
        expect(marked[2]).toBe(true);
      }
    },
    STEPS_TIMEOUT,
  );
});
