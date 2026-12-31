import { cleanup, render, screen } from "@testing-library/react";
import { existsSync, readFileSync } from "node:fs";
import { resolve } from "node:path";
import postcss, { type AtRule, type Container, type Rule } from "postcss";
import { describe, expect, it } from "vitest";
import { DesignConfigProvider } from "../../context/DesignConfigContext";
import { AIMessage } from "./AIMessage";

describe("AIMessage", () => {
  it("says what it is doing until the first word, and then the words alone", () => {
    // Story 10 counts it as the first visible response, so it is drawn, in
    // the app's words, from the moment the turn is there (decision 330).
    const { rerender } = render(
      <AIMessage status="streaming" activity="Looking through this building" />,
    );
    const doing = screen.getByText("Looking through this building");
    expect(doing).toBeVisible();
    expect(doing).toHaveClass("kozmos-ai-activity");
    expect(doing).not.toHaveAttribute("aria-hidden");
    expect(screen.getByText("Assistant is replying")).toHaveClass("sr-only");

    // A template's spaces are no word yet.
    rerender(
      <AIMessage status="streaming" activity="Checking which desks are free">
        {" "}
      </AIMessage>,
    );
    expect(screen.getByText("Checking which desks are free")).toBeVisible();

    rerender(
      <AIMessage status="streaming" activity="Checking which desks are free">
        Two desks
      </AIMessage>,
    );
    expect(screen.queryByText("Checking which desks are free")).toBeNull();
    expect(screen.getByText("Two desks")).toBeVisible();
  });

  it("says Thinking where the app says nothing, drawn and not read twice", () => {
    render(<AIMessage status="streaming" />);
    const doing = screen.getByText("Thinking");
    expect(doing).toBeVisible();
    // "Assistant is replying" has just said it.
    expect(doing).toHaveAttribute("aria-hidden", "true");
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
      <AIMessage status="streaming" activity="Looking through this building" />,
    );
    expect(
      screen.getByText("Looking through this building").parentElement,
    ).toHaveTextContent(
      /^Assistant said Assistant is replying Looking through this building$/,
    );

    rerender(<AIMessage status="timedOut" />);
    expect(
      screen.getByText("The assistant did not reply in time."),
    ).toHaveTextContent(
      /^Assistant said The assistant did not reply in time\.$/,
    );
  });
});

// Decision 330: a light in the assistant's colours passes over what it is
// doing, and rests under either reduced-motion signal, the system's and
// DesignConfigProvider's `motion: "reduced"` (decision 260): plain muted
// words, still. Read from the stylesheet as built, the one a product ships,
// and resolved the way a browser's cascade does (media, @scope, importance),
// because the promise is the cascade's outcome, not any one rule. A scoped
// utility outweighs an owned rule of equal specificity, which is why a
// `motion-safe:` class or an animation on the element cannot keep it.
describe("what the assistant is doing, at rest (decisions 260 and 330)", () => {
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

  /** How an animation shorthand sets the two longhands asked about. */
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

  const ASKED = ["animation-name", "color", "background"];

  const doingUnder = (signal: Signal) => {
    cleanup();
    render(
      <DesignConfigProvider
        persistKey={null}
        config={signal === "config" ? { motion: "reduced" } : undefined}
      >
        <AIMessage
          status="streaming"
          activity="Looking through this building"
        />
      </DesignConfigProvider>,
    );
    return screen.getByText("Looking through this building");
  };

  it("passes a light over the words with no signal, and leaves them plain and still under either", () => {
    const sheet = stylesheet();
    const moving = cascade(sheet, doingUnder("none"), "none", ASKED);
    expect(moving["animation-name"]).toBe("kozmos-ai-activity");
    expect(moving.color).toMatch(/^(transparent|#0000)$/);
    // The six colours of the assistant's ring, in the ring's order.
    expect(
      [...moving.background!.matchAll(/--kozmos-ai-(\w+)/g)].map(
        ([, name]) => name,
      ),
    ).toEqual(["red", "yellow", "green", "teal", "blue", "purple"]);

    for (const signal of ["system", "config"] as const) {
      const resting = cascade(sheet, doingUnder(signal), signal, ASKED);
      expect(resting["animation-name"] ?? "none", signal).toBe("none");
      expect(resting.color, signal).toBe(
        "var(--primitives-colors-foreground-400)",
      );
      expect(resting.background ?? "none", signal).toMatch(/^(none|0 0)$/);
    }
  });
});
