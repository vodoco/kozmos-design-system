import { cleanup, render, screen } from "@testing-library/react";
import { existsSync, readFileSync } from "node:fs";
import { resolve } from "node:path";
import postcss, { type AtRule, type Container, type Rule } from "postcss";
import { describe, expect, it } from "vitest";
import { DesignConfigProvider } from "../../context/DesignConfigContext";
import { AIMessage } from "./AIMessage";

describe("AIMessage", () => {
  it("streams an acknowledgement beside its dots, not instead of it", () => {
    // Story 10 counts a streamed acknowledgement as the first visible
    // response, so the words must show while the dots are still going.
    render(
      <AIMessage status="streaming">Looking through this building…</AIMessage>,
    );
    expect(screen.getByText("Looking through this building…")).toBeVisible();
    expect(screen.getByText("Assistant is replying")).toHaveClass("sr-only");
  });

  it("says plainly when a turn timed out", () => {
    // Story 10's ten-second stop: a thread that simply stops reads the same
    // as one still thinking.
    render(<AIMessage status="timedOut" />);
    expect(
      screen.getByText("The assistant did not reply in time."),
    ).toBeVisible();
  });

  it("carries rich content under the bubble", () => {
    render(<AIMessage actionCard={<span>rows</span>}>Found it</AIMessage>);
    expect(screen.getByText("rows")).toBeVisible();
  });

  it("tells a screen reader who is speaking, in the product's language", () => {
    // Row 61: side and fill tell an answer from a question, and a screen
    // reader hears neither. The label is read first, as the turn arrives in
    // the thread's live region and as a visitor moves back through it.
    const { rerender } = render(<AIMessage>The lift is behind you.</AIMessage>);
    const bubble = screen.getByText("The lift is behind you.");
    expect(bubble.firstChild).toBe(screen.getByText("Assistant said"));
    expect(screen.getByText("Assistant said")).toHaveClass("sr-only");

    rerender(
      <AIMessage speakerLabel="Der Assistent sagte">
        Der Aufzug ist hinter Ihnen.
      </AIMessage>,
    );
    expect(screen.getByText("Der Assistent sagte")).toHaveClass("sr-only");
    expect(screen.queryByText("Assistant said")).toBeNull();

    // A product that names the speaker where everyone can see it opts out.
    const { container } = render(
      <AIMessage speakerLabel="">Der Aufzug ist hinter Ihnen.</AIMessage>,
    );
    expect(container.querySelector(".sr-only")).toBeNull();
  });

  it("names the speaker on every turn, before a streaming turn says it is replying", () => {
    // Always there rather than added when a reply completes: the log would
    // announce a late label on its own.
    const { rerender } = render(
      <AIMessage status="streaming">Looking through this building…</AIMessage>,
    );
    expect(
      screen.getByText("Looking through this building…"),
    ).toHaveTextContent(
      /^Assistant said Assistant is replyingLooking through this building…$/,
    );

    rerender(<AIMessage status="timedOut" />);
    expect(
      screen.getByText("The assistant did not reply in time."),
    ).toHaveTextContent(
      /^Assistant said The assistant did not reply in time\.$/,
    );
  });
});

// Decision 260: the streaming dots rest under either reduced-motion signal,
// the system's and DesignConfigProvider's `motion: "reduced"`, drawn and
// still at the look SwiftUI's and Compose's rest at: 6 by 6, theme 600, full
// strength. Read from the stylesheet as built, the one a product ships, and
// resolved for each dot the way a browser's cascade does — media, @scope
// (specificity, then the nearer scope root, then source order), importance —
// because the promise is the cascade's outcome, not any one rule. A scoped
// utility outweighs an owned rule of equal specificity, which is why a
// `motion-safe:` class or `animate-pulse` on the element cannot keep it.
describe("AIMessage's streaming dots at rest (decision 260)", () => {
  const BUILT = resolve(__dirname, "../../../../styles/dist/style.css");
  type Signal = "none" | "system" | "config";
  type Weight = [number, number, number];

  const stylesheet = () => {
    if (!existsSync(BUILT))
      throw new Error(
        `${BUILT} is missing: build @kozmos-ds/styles before this test`,
      );
    return postcss.parse(readFileSync(BUILT, "utf8"));
  };

  /** A selector's specificity, for the selectors the stylesheet holds. */
  const specificity = (selector: string): Weight => {
    let text = selector.replace(/\\./g, "_");
    const weight: Weight = [0, 0, 0];
    const add = (other: Weight) => other.forEach((n, i) => (weight[i] += n));
    // :where() counts nothing; :is(), :not() and :has() their heaviest.
    text = text.replace(/:where\((?:[^()]|\([^()]*\))*\)/g, "");
    text = text.replace(
      /:(?:is|not|has)\(((?:[^()]|\([^()]*\))*)\)/g,
      (_, inner: string) => {
        const heaviest = inner
          .split(",")
          .map(specificity)
          .sort((a, b) => b[0] - a[0] || b[1] - a[1] || b[2] - a[2])[0];
        if (heaviest) add(heaviest);
        return "";
      },
    );
    text = text.replace(/\[[^\]]*\]/g, () => (weight[1]++, ""));
    text = text.replace(/::[\w-]+(\([^)]*\))?/g, () => (weight[2]++, ""));
    text = text.replace(/:[\w-]+(\([^)]*\))?/g, () => (weight[1]++, ""));
    text = text.replace(/#[\w-]+/g, () => (weight[0]++, ""));
    text = text.replace(/\.[\w-]+/g, () => (weight[1]++, ""));
    weight[2] += (text.match(/(?:^|[\s>+~])[a-zA-Z][\w-]*/g) ?? []).length;
    return weight;
  };

  /** Whether a media query holds under `signal`: only motion is asked. */
  const holds = (query: string, signal: Signal) => {
    if (/prefers-reduced-motion:\s*reduce/.test(query))
      return signal === "system";
    if (/prefers-reduced-motion:\s*no-preference/.test(query))
      return signal !== "system";
    return false;
  };

  /** How a dot's animation shorthand sets the two longhands asked about. */
  const longhands = (value: string) => {
    const tokens = value.match(/[\w.-]+\([^)]*\)|[^\s]+/g) ?? [];
    const time = /^-?[\d.]+m?s$/;
    const keyword =
      /^(?:infinite|linear|ease|ease-in|ease-out|ease-in-out|step-start|step-end|normal|reverse|alternate|alternate-reverse|forwards|backwards|both|running|paused|[\d.]+|[\w-]+\(.*\))$/;
    const times = tokens.filter((token) => time.test(token));
    return {
      "animation-name":
        tokens.find((token) => !time.test(token) && !keyword.test(token)) ??
        "none",
      "animation-delay": times[1] ?? "0s",
    };
  };

  interface Found {
    value: string;
    important: boolean;
    weight: Weight;
    proximity: number;
    order: number;
  }

  /** The value of each asked property on `element`, as the cascade decides it. */
  const cascade = (
    sheet: postcss.Root,
    element: Element,
    signal: Signal,
    asked: string[],
  ) => {
    const found = new Map<string, Found[]>();
    let order = 0;
    const declare = (property: string, entry: Found) => {
      if (!asked.includes(property)) return;
      found.set(property, [...(found.get(property) ?? []), entry]);
    };
    const within = (root: Element, end: string) => {
      for (
        let at = element.parentElement;
        at && at !== root;
        at = at.parentElement
      )
        if (at.matches(end)) return false;
      return root === element || root.contains(element);
    };
    const visit = (container: Container, root: Element | null) => {
      container.each((node) => {
        if (node.type === "atrule") {
          const at = node as AtRule;
          if (at.name === "media") {
            if (holds(at.params, signal)) visit(at, root);
          } else if (at.name === "supports") {
            visit(at, root);
          } else if (at.name === "scope") {
            const [, start, end] =
              at.params.match(/^\((.*)\)\s*to\s*\((.*)\)$/) ?? [];
            if (!start) throw new Error(`@scope ${at.params}`);
            let next: Element | null = null;
            if (start.includes(":scope")) {
              const own = start.replace(/:scope/g, "");
              if (root && (own === "" || root.matches(own))) next = root;
            } else {
              next = element.closest(start);
            }
            if (next && within(next, end)) visit(at, next);
          }
          return;
        }
        if (node.type !== "rule") return;
        const rule = node as Rule;
        order++;
        const declarations = rule.nodes.filter(
          (child) =>
            child.type === "decl" &&
            (asked.includes(child.prop) || child.prop === "animation"),
        );
        if (declarations.length === 0) return;
        for (const selector of rule.selectors) {
          if (selector.includes("::")) continue;
          let matched = false;
          try {
            matched =
              root && selector.includes(":scope")
                ? Array.from(root.querySelectorAll(selector)).includes(element)
                : element.matches(selector);
          } catch (error) {
            if ([...element.classList].some((name) => selector.includes(name)))
              throw error;
          }
          if (!matched) continue;
          let proximity = Number.POSITIVE_INFINITY;
          if (root) {
            proximity = 0;
            for (
              let at: Element | null = element;
              at && at !== root;
              at = at.parentElement
            )
              proximity++;
          }
          const weight = specificity(selector);
          for (const child of declarations) {
            if (child.type !== "decl") continue;
            const entry = {
              important: child.important,
              weight,
              proximity,
              order,
            };
            if (child.prop === "animation") {
              for (const [property, value] of Object.entries(
                longhands(child.value),
              ))
                declare(property, { ...entry, value });
            } else declare(child.prop, { ...entry, value: child.value });
          }
        }
      });
    };
    visit(sheet, null);
    const won = (a: Found, b: Found) =>
      Number(a.important) - Number(b.important) ||
      a.weight[0] - b.weight[0] ||
      a.weight[1] - b.weight[1] ||
      a.weight[2] - b.weight[2] ||
      b.proximity - a.proximity ||
      a.order - b.order;
    return Object.fromEntries(
      asked.map((property) => [
        property,
        (found.get(property) ?? []).sort(won).at(-1)?.value ?? null,
      ]),
    );
  };

  const milliseconds = (time: string) =>
    parseFloat(time) * (time.endsWith("ms") ? 1 : 1000);

  const ASKED = [
    "animation-name",
    "animation-delay",
    "opacity",
    "width",
    "height",
    "background-color",
  ];

  const dotsUnder = (signal: Signal) => {
    cleanup();
    render(
      <DesignConfigProvider
        persistKey={null}
        config={signal === "config" ? { motion: "reduced" } : undefined}
      >
        <AIMessage status="streaming">Looking through this building…</AIMessage>
      </DesignConfigProvider>,
    );
    const dots = Array.from(
      screen
        .getByText("Assistant is replying")
        .parentElement!.querySelectorAll('[aria-hidden="true"]'),
    );
    expect(dots).toHaveLength(3);
    return dots;
  };

  it("pulses them one after another with no signal, and rests them, all alike, under either", () => {
    const sheet = stylesheet();
    // The pulse: full strength to half at the beat's middle and back.
    let pulse = "";
    sheet.walkAtRules("keyframes", (at) => {
      if (at.params === "kozmos-pulse") pulse = at.toString();
    });
    expect(pulse.replace(/\s+/g, "")).toBe(
      "@keyframeskozmos-pulse{50%{opacity:.5}}",
    );

    const moving = dotsUnder("none").map((dot) =>
      cascade(sheet, dot, "none", ASKED),
    );
    expect(
      moving.map((dot) => dot["animation-name"]),
      "with no signal",
    ).toEqual(["kozmos-pulse", "kozmos-pulse", "kozmos-pulse"]);
    expect(
      moving.map((dot) => milliseconds(dot["animation-delay"] ?? "0s")),
      "each a little after the one before",
    ).toEqual([0, 150, 300]);

    for (const signal of ["system", "config"] as const) {
      const resting = dotsUnder(signal).map((dot) =>
        cascade(sheet, dot, signal, ASKED),
      );
      for (const [index, dot] of resting.entries()) {
        expect(dot["animation-name"], `${signal}: dot ${index + 1}`).toBe(
          "none",
        );
        // Drawn and still, at full strength, as the natives rest: no rule
        // takes a dot's opacity, so none is left at another strength.
        expect(dot.opacity, `${signal}: dot ${index + 1}`).toBeNull();
        expect(dot, `${signal}: dot ${index + 1}`).toMatchObject({
          width: ".375rem",
          height: ".375rem",
          "background-color": "var(--primitives-colors-theme-600)",
        });
      }
    }
  });
});
