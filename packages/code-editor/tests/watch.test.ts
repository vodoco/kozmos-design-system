import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { JsonError } from "../src/core";
import { REST_MS, watchErrors } from "../src/edit/watch";

beforeEach(() => void vi.useFakeTimers());
afterEach(() => void vi.useRealTimers());

const watched = (first: string) => {
  const shown: (JsonError | null)[] = [];
  const told: (JsonError | null)[] = [];
  const watch = watchErrors(
    first,
    (error) => shown.push(error),
    (error) => told.push(error),
  );
  return { watch, shown, told };
};
const comma = { line: 1, column: 3, kind: "missing-comma" };

describe("an error", () => {
  it("is told at once, and shown once typing rests", () => {
    const { watch, shown, told } = watched("[1]");
    watch.typed("[1 2]");
    expect(told).toEqual([comma]);
    vi.advanceTimersByTime(REST_MS - 1);
    watch.typed("[1 23]");
    vi.advanceTimersByTime(REST_MS - 1);
    expect(shown).toEqual([]);
    vi.advanceTimersByTime(1);
    expect(shown).toEqual([comma]);
    expect(told).toEqual([comma]);
  });

  it("is shown at once as the field is left", () => {
    const { watch, shown } = watched("[1]");
    watch.typed("[1 2]");
    watch.settle();
    expect(shown).toEqual([comma]);
    vi.advanceTimersByTime(REST_MS);
    expect(shown).toHaveLength(1);
  });

  it("is gone the moment it is put right", () => {
    const { watch, shown, told } = watched("[1 2]");
    watch.typed("[1, 2]");
    expect(shown).toEqual([null]);
    expect(told).toEqual([null]);
  });

  it("gives way at once, and the next one waits its turn", () => {
    const { watch, shown } = watched("[1 2,\n3 4]");
    watch.typed("[1, 2,\n3 4]");
    expect(shown).toEqual([null]);
    vi.advanceTimersByTime(REST_MS);
    expect(shown.at(-1)).toEqual({ line: 2, column: 2, kind: "missing-comma" });
  });

  it("stays, and moves with its line, as lines go in above it", () => {
    const { watch, shown } = watched("[1,\n2 3]");
    watch.typed("[1,\n\n2 3]");
    expect(shown).toEqual([{ line: 3, column: 2, kind: "missing-comma" }]);
  });

  it("of a text the app puts in is shown at once", () => {
    const { watch, shown } = watched("[1]");
    watch.settle("[1 2]");
    expect(shown).toEqual([comma]);
  });

  it("of the text it starts with is told, and not shown again", () => {
    const { watch, shown, told } = watched("[1 2]");
    watch.start();
    expect(told).toEqual([comma]);
    expect(shown).toEqual([]);
  });

  it("is not shown after the editor is gone", () => {
    const { watch, shown } = watched("[1]");
    watch.typed("[1 2]");
    watch.stop();
    vi.advanceTimersByTime(REST_MS * 2);
    expect(shown).toEqual([]);
  });
});
