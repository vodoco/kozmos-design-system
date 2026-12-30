// @vitest-environment jsdom
import { describe, expect, it, vi } from "vitest";
import * as KozmosReactDashboard from "@kozmos-ds/react/dashboard";
import { h } from "vue";
import {
  KozmosPropertyField,
  KozmosRatingEditor,
  ratingStars,
  validateRating,
  type KozmosRatingEditorValue,
} from "../../src/dashboard/index";
import {
  describedBy,
  inBoth,
  input,
  one,
  withText,
  type Pair,
} from "./dashboard";
import { typeInto } from "./mounted-both";
import {
  e,
  mountReact,
  mountVue,
  press,
  serverBoth,
  settle,
  STEPS_TIMEOUT,
  useOverlayPage,
} from "./overlays";

/**
 * RatingEditor's stories, which React's meta draws in a PropertyField, drawn
 * in both, on the server and mounted, and React's own tests
 * (RatingEditor.test.tsx), run on both: the three fields and what each edit
 * reports, the preview's stars and words, each error on its field, mixed
 * fields and their way back. Then a language with digits of its own, and
 * one in a right-to-left page.
 */
const PAIR: Pair = {
  react: KozmosReactDashboard.RatingEditor,
  vue: KozmosRatingEditor,
};
const value = (
  rating: number | null,
  max: number | null,
  count: number | null,
): KozmosRatingEditorValue => ({ rating, max, count });

const preview = () => document.querySelector(".kozmos-rating-editor-preview");
/** The stars drawn: whole filled faces, plus a half for each clipped one. */
function shown() {
  const faces = [...preview()!.firstElementChild!.children];
  expect(faces).toHaveLength(5);
  const whole = faces.filter(
    (face) =>
      face.matches("svg") && face.classList.contains("fill-data-yellow"),
  ).length;
  const halves = faces.filter((face) =>
    face.querySelector("[data-rating-half] svg.fill-data-yellow"),
  ).length;
  return whole + halves / 2;
}

const STORIES: Record<string, Record<string, unknown>> = {
  Default: { defaultValue: value(4.3, 5, 120) },
  OutOf100: { defaultValue: value(86, 100, 120) },
  Errors: { defaultValue: value(7, 5, -3) },
  Mixed: {
    defaultValue: value(null, 5, null),
    mixed: { rating: true, count: true },
  },
};

describe("KozmosRatingEditor draws what React's RatingEditor draws", () => {
  useOverlayPage();

  for (const [name, args] of Object.entries(STORIES))
    it(`${name}: in its property's frame, on the server and mounted`, async () => {
      const react = () =>
        e(
          KozmosReactDashboard.PropertyField,
          { name: "Rating", onRemove: () => {} },
          e(KozmosReactDashboard.RatingEditor, args),
        );
      const vue = () =>
        h(KozmosPropertyField, { name: "Rating", onRemove: () => {} }, () =>
          h(KozmosRatingEditor, args),
        );
      const server = await serverBoth(react(), vue);
      expect(server.react).toContain("kozmos-rating-editor");
      expect(server.vue).toBe(server.react);
      const drawn = await mountReact(react);
      expect(await mountVue(vue)).toBe(drawn);
    });

  it("edits the rating, its max and its count in three number fields", async () => {
    await inBoth(PAIR, async (page) => {
      const onValueChange = vi.fn();
      await page.mount({ onValueChange });
      expect(input("Max rating").value).toBe("5");
      await page.step(() => typeInto(input("Rating"), "4.3"));
      expect(onValueChange).toHaveBeenLastCalledWith(value(4.3, 5, null));
      await page.step(() => typeInto(input("Number of ratings"), "120"));
      expect(onValueChange).toHaveBeenLastCalledWith(value(4.3, 5, 120));
      expect(preview()!.textContent).toBe("4.3 of 5 · 120 ratings");
      // A field emptied is null, and so is the preview's number.
      await page.step(() => typeInto(input("Number of ratings"), ""));
      expect(onValueChange).toHaveBeenLastCalledWith(value(4.3, 5, null));
      expect(onValueChange).toHaveBeenCalledTimes(3);
    });
    // As an app writes it.
    const heard = vi.fn();
    await mountVue(() =>
      h(KozmosRatingEditor, {
        modelValue: value(4, 5, 1),
        "onUpdate:modelValue": heard,
      }),
    );
    typeInto(input("Rating"), "3");
    await settle();
    expect(heard.mock.calls).toEqual([[value(3, 5, 1)]]);
    // The app holds it: until it gives the new rating, the old one stands.
    expect(preview()!.textContent).toBe("4 of 5 · 1 rating");
  });

  it(
    "previews five stars to the nearest half, with the real numbers in words",
    { timeout: STEPS_TIMEOUT },
    () =>
      inBoth(PAIR, async (page) => {
        await page.mount({ value: value(4.3, 5, 120) });
        const words = withText("4.3 of 5 · 120 ratings");
        expect(words).toHaveLength(1);
        // The stars are the words' picture, hidden from a screen reader.
        expect(
          words[0].previousElementSibling!.getAttribute("aria-hidden"),
        ).toBe("true");
        expect(shown()).toBe(4.5);
        for (const [next, stars, said] of [
          [value(86, 100, 1), 4.5, "86 of 100 · 1 rating"],
          [value(3, 5, null), 3, "3 of 5"],
          // 3.3 of 6 is 2.75 stars, which rounds up to 3, not down to 2.5.
          [value(3.3, 6, null), 3, "3.3 of 6"],
          [value(3.2, 5, null), 3, "3.2 of 5"],
          [value(5, 5, null), 5, "5 of 5"],
          [value(0, 5, null), 0, "0 of 5"],
        ] as const) {
          await page.set({ value: next });
          expect(shown(), said).toBe(stars);
          expect(preview()!.textContent).toBe(said);
        }
      }),
  );

  it("rounds the preview's share to the nearest half star (decision 181)", () => {
    for (const [rating, max, stars] of [
      [4.3, 5, 4.5],
      [86, 100, 4.5],
      [3.2, 5, 3],
      [4.76, 5, 5],
      [7, 10, 3.5],
      // A half that floating point put just under: 2.75 stars is 3.
      [3.3, 6, 3],
      [0.3, 6, 0.5],
      [6.6, 12, 3],
    ]) {
      expect(ratingStars(rating, max), `${rating} of ${max}`).toBe(stars);
      expect(KozmosReactDashboard.ratingStars(rating, max)).toBe(stars);
    }
  });

  it("marks a rating above its max on both fields, each described by its message", () =>
    inBoth(PAIR, async (page) => {
      await page.mount({ value: value(7, 5, 10) });
      const invalid = (name: string) =>
        input(name).getAttribute("aria-invalid");
      expect(invalid("Rating")).toBe("true");
      expect(invalid("Max rating")).toBe("true");
      expect(describedBy(input("Rating"))).toContain(
        "Rating can't be more than the max rating, 5.",
      );
      expect(describedBy(input("Max rating"))).toContain(
        "Max rating can't be less than the rating, 7.",
      );
      expect(invalid("Number of ratings")).toBeNull();
      // No preview of a rating that cannot be.
      expect(preview()).toBeNull();
    }));

  it("takes a count only as a whole number of 0 or more", () =>
    inBoth(PAIR, async (page) => {
      const message = "Number of ratings must be a whole number, 0 or more.";
      const count = () => input("Number of ratings");
      await page.mount({ value: value(4, 5, -3) });
      expect(count().getAttribute("aria-invalid")).toBe("true");
      expect(describedBy(count())).toContain(message);
      await page.set({ value: value(4, 5, 2.5) });
      expect(describedBy(count())).toContain(message);
      await page.set({ value: value(4, 5, 0) });
      expect(count().hasAttribute("aria-invalid")).toBe(false);
    }));

  it("takes a rating with one decimal at most, and a max of 1 or more", () => {
    for (const [checked, errors] of [
      [
        value(4.35, 5, 0),
        { rating: "Rating must be 0 or more, with one decimal at most." },
      ],
      [
        value(-1, 5, 0),
        { rating: "Rating must be 0 or more, with one decimal at most." },
      ],
      [value(0.3, 5, 0), {}],
      [value(1, 0, 0), { max: "Max rating must be 1 or more." }],
      [value(100, 100, 0), {}],
      [value(null, null, null), {}],
    ] as const) {
      expect(validateRating(checked)).toEqual(errors);
      expect(KozmosReactDashboard.validateRating(checked)).toEqual(errors);
    }
  });

  it("says its errors in the product's words", () =>
    inBoth(PAIR, async (page) => {
      await page.mount({
        value: value(7, 5, 0),
        messages: { ratingAboveMax: (max: string) => `Höchstens ${max}.` },
        labels: { rating: "Bewertung" },
      });
      expect(describedBy(input("Bewertung"))).toContain("Höchstens 5.");
      // The words it was not given are its own.
      expect(describedBy(input("Max rating"))).toContain(
        "Max rating can't be less than the rating, 7.",
      );
    }));

  it("shows a mixed field's label and no number, waits to preview, and offers the way back", () =>
    inBoth(PAIR, async (page) => {
      const reset = vi.fn();
      await page.mount({ value: value(null, 5, 10), mixed: { rating: true } });
      expect(input("Rating").placeholder).toBe("Multiple values");
      expect(input("Rating").value).toBe("");
      expect(preview()).toBeNull();
      await page.set({
        value: value(4, 5, 10),
        onResetMixed: { rating: reset },
      });
      // Only the field that was mixed has a way back.
      await page.step(() => press(one("button", "Reset to multiple values")));
      expect(reset).toHaveBeenCalledTimes(1);
    }));

  it("writes the numbers in the locale's digits, in a right-to-left page too", () =>
    inBoth(PAIR, async (page) => {
      const summary = (rating: string, max: string, count: number | null) =>
        `${rating} من ${max} · ${count}`;
      await page.mount(
        { value: value(4.3, 5, 120), locale: "ar-EG", summary },
        undefined,
        { tag: "div", props: { dir: "rtl" } },
      );
      expect(preview()!.textContent).toBe("٤٫٣ من ٥ · 120");
      // In its own words, the count is written so too, and the errors.
      await page.set({ value: value(4.3, 5, 120), locale: "fa" });
      expect(preview()!.textContent).toBe("۴٫۳ of ۵ · ۱۲۰ ratings");
      await page.set({ value: value(7, 5, 1), locale: "fa" });
      expect(describedBy(input("Rating"))).toContain(
        "Rating can't be more than the max rating, ۵.",
      );
    }));
});
