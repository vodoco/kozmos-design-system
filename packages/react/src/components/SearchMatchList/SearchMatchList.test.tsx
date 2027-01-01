import { fireEvent, render, screen, within } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { searchMatchLetters } from "../../recipes/search-match-list";
import { AnalyticsProvider, type AnalyticsEvent } from "../../utils/analytics";
import type { POIResultListItem } from "../POIResultList";
import { SearchMatchList } from "./SearchMatchList";

const place = (
  id: string,
  name: string,
  result: Partial<POIResultListItem["result"]> = {},
): POIResultListItem => ({
  poi: { id, name, floorLabel: "Level 2", media: [], actions: [] },
  result: {
    poiId: id,
    resultIndex: 1,
    selected: false,
    featured: false,
    travelEstimate: { durationSeconds: 180, durationLabel: "3 min" },
    ...result,
  },
});
const CAFE = place("cafe", "Harbour Café");
const PARK = place("park", "Car park C", { resultIndex: 2 });

/** The letters marked in `name`, in brackets. */
const marked = (name: string, query: string) =>
  searchMatchLetters(name, query)
    .map(({ text, typed }) => (typed ? `[${text}]` : text))
    .join("");

describe("the letters typed, in a name", () => {
  it.each([
    [
      "the start of a word before the middle of one",
      "Africa Café",
      "ca",
      "Africa [Ca]fé",
    ],
    [
      "the middle of a word when no word starts so",
      "Harbour",
      "bou",
      "Har[bou]r",
    ],
    [
      "without case or marks, either way",
      "Harbour Café",
      "cafe",
      "Harbour [Café]",
    ],
    ["marks typed that the name has not", "Cafe", "café", "[Cafe]"],
    [
      "a mark that is its own character",
      "Cafe\u0301 One",
      "cafe",
      "[Cafe\u0301] One",
    ],
    ["Turkish's dotless i", "Işıklar Kapısı", "isik", "[Işık]lar Kapısı"],
    ["Turkish's dotted capital", "İptal Masası", "ip", "[İp]tal Masası"],
    ["Arabic's alef with a hamza", "قسم الأشعة", "الاش", "قسم [الأش]عة"],
    ["the whole query over its words", "Car park C", "car p", "[Car p]ark C"],
    [
      "each word when the whole is not there",
      "Harbour Café",
      "caf har",
      "[Har]bour [Caf]é",
    ],
    [
      "letters of one word once for two that overlap",
      "Harbour",
      "har harb",
      "[Harb]our",
    ],
    [
      "nothing when its category matched",
      "Harbour Café",
      "food",
      "Harbour Café",
    ],
    ["nothing when nothing is typed", "Harbour Café", "  ", "Harbour Café"],
    ["signs as they are", "Gate (B) 1.2", "(b", "Gate [(B]) 1.2"],
    ["a letter that lowers to two", "Straße 9", "stra", "[Stra]ße 9"],
    ["past a character of two units", "🏥 Hospital", "hos", "🏥 [Hos]pital"],
  ])("marks %s", (_, name, query, expected) => {
    expect(marked(name, query)).toBe(expected);
    // Nothing of the name is lost or moved.
    expect(
      searchMatchLetters(name, query)
        .map(({ text }) => text)
        .join(""),
    ).toBe(name);
  });
});

describe("SearchMatchList", () => {
  it("draws a button for each match: its name, where it is, how far", () => {
    render(
      <SearchMatchList items={[CAFE, PARK]} query="ca" onSelect={() => {}} />,
    );
    const list = screen.getByRole("list", { name: "Matches" });
    const rows = within(list).getAllByRole("button");
    expect(rows.map((row) => row.textContent)).toEqual([
      "Harbour Café Level 2 3 min",
      "Car park C Level 2 3 min",
    ]);
    expect(rows[0].querySelector("mark")).toHaveTextContent("Ca");
    expect(screen.getByRole("status")).toHaveTextContent("2 matches");
  });

  it("tells the app and the analytics which was pressed, not what was typed", () => {
    const onSelect = vi.fn();
    const dispatch = vi.fn((events: AnalyticsEvent[]) => events);
    const { unmount } = render(
      <AnalyticsProvider onDispatch={dispatch}>
        <SearchMatchList items={[CAFE, PARK]} query="car" onSelect={onSelect} />
      </AnalyticsProvider>,
    );
    fireEvent.click(screen.getByRole("button", { name: /Car park C/ }));
    unmount();
    expect(onSelect.mock.calls).toEqual([["park"]]);
    const events = dispatch.mock.calls.flatMap(([batch]) => batch);
    expect(events).toHaveLength(1);
    expect(events[0]).toMatchObject({
      component: "SearchMatchList",
      eventName: "poi_result_selected",
      properties: { poiId: "park", resultIndex: 2, featured: false },
    });
    expect(Object.keys(events[0].properties!)).toHaveLength(3);
  });

  it("draws the first of them, and keeps the room of those it has not", () => {
    const many = [CAFE, PARK, ...["a", "b", "c"].map((id) => place(id, id))];
    const { container, rerender } = render(
      <SearchMatchList items={many} query="a" onSelect={() => {}} />,
    );
    const rows = () => [
      container.querySelectorAll("button").length,
      container.querySelectorAll("li").length,
    ];
    expect(rows()).toEqual([3, 3]);
    expect(screen.getByRole("status")).toHaveTextContent("3 matches");
    rerender(<SearchMatchList items={[CAFE]} query="a" onSelect={() => {}} />);
    expect(rows()).toEqual([1, 3]);
    expect(screen.getAllByRole("listitem")).toHaveLength(1);
    expect(screen.getByRole("status")).toHaveTextContent("1 match");
    rerender(
      <SearchMatchList items={many} max={4} query="a" onSelect={() => {}} />,
    );
    expect(rows()).toEqual([4, 4]);
  });

  it("says nothing while a search runs, and says so when nothing matches", () => {
    const { container, rerender } = render(
      <SearchMatchList query=" cafq " onSelect={() => {}} />,
    );
    const root = container.firstElementChild!;
    expect(root).toHaveAttribute("aria-busy", "true");
    expect(screen.queryByRole("list")).toBeNull();
    expect(screen.getByRole("status")).toBeEmptyDOMElement();

    rerender(<SearchMatchList items={[]} query=" cafq " onSelect={() => {}} />);
    expect(root).not.toHaveAttribute("aria-busy");
    expect(screen.queryByRole("list")).toBeNull();
    expect(screen.getByRole("status")).toHaveTextContent(
      "Nothing called “cafq”. Try fewer letters.",
    );
    expect(container.querySelectorAll("li")).toHaveLength(3);

    rerender(
      <SearchMatchList
        items={[]}
        query="cafq"
        onSelect={() => {}}
        noMatchLabel={(query) => `Nichts heißt „${query}“.`}
        noMatchHint="Weniger Buchstaben versuchen."
      />,
    );
    expect(screen.getByRole("status")).toHaveTextContent(
      "Nichts heißt „cafq“. Weniger Buchstaben versuchen.",
    );

    // Nothing typed is nothing looked for.
    rerender(<SearchMatchList items={[]} query=" " onSelect={() => {}} />);
    expect(screen.getByRole("status")).toBeEmptyDOMElement();
  });

  it("takes no press on a place that cannot be reached, and says why", () => {
    const onSelect = vi.fn();
    render(
      <SearchMatchList
        items={[
          place("cafe", "Harbour Café", {
            available: false,
            unavailableReason: "Closed for repairs",
          }),
        ]}
        query="caf"
        onSelect={onSelect}
      />,
    );
    const row = screen.getByRole("button");
    expect(row).toBeDisabled();
    expect(row).toHaveTextContent("Harbour Café Closed for repairs");
    expect(row).not.toHaveTextContent("3 min");
    fireEvent.click(row);
    expect(onSelect).not.toHaveBeenCalled();
  });

  it("says a walk as its band, a unit before its floor, and a name in its language", () => {
    render(
      <SearchMatchList
        items={[
          place("cafe", "カフェ", {
            nameLanguage: "ja",
            unitLabel: "Unit 214",
            travelEstimate: {
              durationSeconds: 60,
              durationLabel: "1 min",
              band: "nearby",
            },
          }),
        ]}
        query="カ"
        onSelect={() => {}}
        travelTimeBandLabels={{ nearby: "Close by" }}
      />,
    );
    const row = screen.getByRole("button");
    expect(row).toHaveTextContent("カフェ Unit 214 · Level 2 Close by");
    expect(row.querySelector("[lang]")).toHaveAttribute("lang", "ja");
    expect(row.querySelector("[lang]")).toHaveAttribute("dir", "auto");
  });

  it("keeps the SDK's touch sizes, and hands on its ref and attributes", () => {
    const ref = vi.fn();
    const { container } = render(
      <SearchMatchList
        ref={ref}
        items={[CAFE]}
        query=""
        columns={3}
        onSelect={() => {}}
        className="mine"
        style={{ marginTop: 4 }}
        data-testid="matches"
      />,
    );
    const root = container.firstElementChild as HTMLElement;
    expect(ref).toHaveBeenCalledWith(root);
    expect(root).toHaveAttribute("data-kozmos-density", "touch");
    expect(root).toHaveAttribute("data-testid", "matches");
    expect(root).toHaveClass("mine", "kozmos-matches");
    expect(root).not.toHaveClass("kozmos-matches-ruled");
    expect(root.style.getPropertyValue("--kz-columns")).toBe("3");
    expect(root.style.marginTop).toBe("4px");
  });
});
