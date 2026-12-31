import { test, expect } from "@playwright/experimental-ct-react";
import React from "react";
import {
  AIThreadFollowFixture,
  type FollowTurn,
} from "./AIThreadFollow.fixture";

// Decisions 259 and 262 in a browser's own layout: the unit tests give the
// thread its geometry, this measures it.
const earlier: FollowTurn[] = Array.from({ length: 8 }, (_, i) =>
  i % 3 === 0
    ? { key: `q${i}`, who: "visitor", words: `Question ${i}` }
    : {
        key: `a${i}`,
        who: "assistant",
        words: `Answer ${i}: Boots is on Level 1, past the food court.`,
      },
);
const question: FollowTurn = {
  key: "sent",
  who: "visitor",
  words: "Is it step free?",
};
const reply = (sentences: number): FollowTurn => ({
  key: "reply",
  who: "assistant",
  words: "Yes, by the north entrance, past the lifts. ".repeat(sentences),
});

/** The thread's height, to wait on an update having reached the page. */
const height = (log: import("@playwright/test").Locator) =>
  log.evaluate((node) => node.scrollHeight);

test("a sent question is read from the top: a long reply is followed until it reaches the top, then grows below", async ({
  mount,
}) => {
  const component = await mount(<AIThreadFollowFixture turns={earlier} />);
  const log = component.getByRole("log");
  const read = () =>
    log.evaluate((node) => {
      const sent = node.querySelector('[data-key="sent"]');
      return {
        fromEnd: node.scrollHeight - node.clientHeight - node.scrollTop,
        // The question's top, below the top of the thread's view.
        question: sent
          ? sent.getBoundingClientRect().top - node.getBoundingClientRect().top
          : null,
      };
    });
  /** Updates the thread and waits until the page holds the update. */
  const update = async (turns: FollowTurn[]) => {
    const before = await height(log);
    await component.update(<AIThreadFollowFixture turns={turns} />);
    await expect.poll(() => height(log)).toBeGreaterThan(before);
  };

  await expect.poll(async () => (await read()).fromEnd).toBeLessThanOrEqual(1);

  // The reader scrolls up, and the visitor sends: the thread goes to its end.
  await log.evaluate((node) => (node.scrollTop = 0));
  await expect.poll(() => log.evaluate((node) => node.scrollTop)).toBe(0);
  await update([...earlier, question]);
  await expect.poll(async () => (await read()).fromEnd).toBeLessThanOrEqual(1);

  // A short reply follows as before: the question and the reply in view.
  await update([...earlier, question, reply(1)]);
  await expect.poll(async () => (await read()).fromEnd).toBeLessThanOrEqual(1);
  expect((await read()).question).toBeGreaterThan(16);

  // It grows: following stops with the question 16 below the top.
  for (const sentences of [3, 6, 12, 24]) {
    await update([...earlier, question, reply(sentences)]);
    await expect
      .poll(async () => (await read()).question)
      .toBeGreaterThanOrEqual(15.5);
  }
  const stopped = await read();
  expect(stopped.question).toBeCloseTo(16, 0);
  expect(
    stopped.fromEnd,
    "the rest of the reply is below the fold",
  ).toBeGreaterThan(100);
});

test("a question and its whole answer arriving together are read from the question", async ({
  mount,
}) => {
  const component = await mount(<AIThreadFollowFixture turns={earlier} />);
  const log = component.getByRole("log");
  const before = await height(log);
  await component.update(
    <AIThreadFollowFixture turns={[...earlier, question, reply(24)]} />,
  );
  await expect.poll(() => height(log)).toBeGreaterThan(before);
  const top = () =>
    log.evaluate(
      (node) =>
        node.querySelector('[data-key="sent"]')!.getBoundingClientRect().top -
        node.getBoundingClientRect().top,
    );
  await expect.poll(top).toBeCloseTo(16, 0);
});

// With no visitor's message in view (decision 259 alone): the assistant's
// turns only.
const answers = earlier.filter((turn) => turn.who === "assistant");

test("a reader who scrolled up keeps their place as a reply grows, and a reader at the end follows it", async ({
  mount,
}) => {
  const turns = [
    ...answers,
    { key: "reply", who: "assistant", words: "Yes." } as FollowTurn,
  ];
  const component = await mount(<AIThreadFollowFixture turns={turns} />);
  const log = component.getByRole("log");
  const fromEnd = () =>
    log.evaluate(
      (node) => node.scrollHeight - node.clientHeight - node.scrollTop,
    );
  const update = async (next: FollowTurn[]) => {
    const before = await height(log);
    await component.update(<AIThreadFollowFixture turns={next} />);
    await expect.poll(() => height(log)).toBeGreaterThan(before);
  };
  await expect.poll(fromEnd).toBeLessThanOrEqual(1);

  await update([...answers, reply(6)]);
  await expect.poll(fromEnd, "at the end, it follows").toBeLessThanOrEqual(1);

  await log.evaluate((node) => (node.scrollTop = 40));
  await expect.poll(() => log.evaluate((node) => node.scrollTop)).toBe(40);
  await log.evaluate(
    () => new Promise((done) => requestAnimationFrame(() => done(null))),
  );
  await update([...answers, reply(12)]);
  expect(await log.evaluate((node) => node.scrollTop)).toBe(40);
});

test("a reader who moves up from the end by a few pixels keeps their place as the reply grows", async ({
  mount,
}) => {
  const component = await mount(
    <AIThreadFollowFixture turns={[...answers, reply(6)]} />,
  );
  const log = component.getByRole("log");
  const fromEnd = () =>
    log.evaluate(
      (node) => node.scrollHeight - node.clientHeight - node.scrollTop,
    );
  await expect.poll(fromEnd).toBeLessThanOrEqual(1);
  // 5 up, as a slow drag starts: reported to the thread as a scroll.
  const place = await log.evaluate((node) => {
    node.scrollTop -= 5;
    return node.scrollTop;
  });
  await expect.poll(() => log.evaluate((node) => node.scrollTop)).toBe(place);
  await log.evaluate(
    () => new Promise((done) => requestAnimationFrame(() => done(null))),
  );
  const before = await height(log);
  await component.update(
    <AIThreadFollowFixture turns={[...answers, reply(7)]} />,
  );
  await expect.poll(() => height(log)).toBeGreaterThan(before);
  expect(await log.evaluate((node) => node.scrollTop)).toBe(place);
});

// Decision 261: the jump control, measured in the browser's own layout.
const longThread = [...answers, reply(8)];

for (const dir of ["ltr", "rtl"] as const)
  for (const theme of ["light", "dark"] as const)
    test(`the jump control floats centred over the thread's bottom, inside its box, at least 44 square (${dir}, ${theme})`, async ({
      mount,
    }) => {
      const component = await mount(
        <AIThreadFollowFixture dir={dir} theme={theme} turns={longThread} />,
      );
      const log = component.getByRole("log");
      const jump = component.getByRole("button", { name: "Jump to latest" });
      await expect(jump, "at the end").toHaveCount(0);
      await log.evaluate((node) => {
        node.scrollTop = 0;
      });
      await expect(jump).toBeVisible();
      const [box, button] = await Promise.all([
        log.boundingBox(),
        jump.boundingBox(),
      ]);
      if (!box || !button) throw new Error("not laid out");
      expect(button.width).toBeGreaterThanOrEqual(44);
      expect(button.height).toBeGreaterThanOrEqual(44);
      expect(
        Math.abs(button.x + button.width / 2 - (box.x + box.width / 2)),
      ).toBeLessThanOrEqual(1);
      expect(box.y + box.height - (button.y + button.height)).toBeCloseTo(
        16,
        0,
      );
      // Neutral, not the theme's call to action: Button's secondary fill,
      // painted, and not the primary's.
      expect(await jump.getAttribute("class")).toContain(
        "kozmos-button-secondary",
      );
      const fill = await jump.evaluate((node) => {
        // A default Button beside it: the theme-filled call to action.
        const probe = document.createElement("button");
        probe.className = node.className.replace(
          "kozmos-button-secondary",
          "kozmos-button-default",
        );
        node.parentElement!.append(probe);
        const primary = getComputedStyle(probe).backgroundColor;
        probe.remove();
        return { own: getComputedStyle(node).backgroundColor, primary };
      });
      expect(fill.own).not.toBe("rgba(0, 0, 0, 0)");
      expect(fill.own).not.toBe(fill.primary);
    });

// Review round 2, fix 3: the product's classes and style place the thread's
// box, as they placed the list itself before decision 261, and the log fills
// that box with its own. In each frame: the log's size, whether it scrolls,
// and the jump control centred over its bottom.
const placements: Array<{
  name: string;
  frame: React.CSSProperties;
  listClassName: string;
  expected: { x?: number; width: number; height: number };
}> = [
  {
    name: "h-full in a block 300 tall",
    frame: { width: 360, height: 300 },
    listClassName: "h-full",
    expected: { width: 360, height: 300 },
  },
  {
    name: "absolute inset-0 in a positioned box 300 tall",
    frame: { width: 360, height: 300, position: "relative" },
    listClassName: "absolute inset-0",
    expected: { width: 360, height: 300 },
  },
  {
    name: "h-64 in a block",
    frame: { width: 360 },
    listClassName: "h-64",
    expected: { width: 360, height: 256 },
  },
  {
    // The box grows into a flex column's room (flex-1), as the list did:
    // flex-none holds the height the product gives it.
    name: "h-64 flex-none in a column 600 tall",
    frame: {
      width: 360,
      height: 600,
      display: "flex",
      flexDirection: "column",
    },
    listClassName: "h-64 flex-none",
    expected: { width: 360, height: 256 },
  },
  {
    name: "w-64 in a column 300 wide",
    frame: {
      width: 300,
      height: 300,
      display: "flex",
      flexDirection: "column",
    },
    listClassName: "w-64",
    expected: { width: 256, height: 300 },
  },
  {
    name: "w-80 max-w-full in a column 300 wide",
    frame: {
      width: 300,
      height: 300,
      display: "flex",
      flexDirection: "column",
    },
    listClassName: "w-80 max-w-full",
    expected: { width: 300, height: 300 },
  },
  {
    name: "col-start-2 in a grid",
    frame: {
      width: 360,
      height: 300,
      display: "grid",
      gridTemplateColumns: "100px 1fr",
      gridTemplateRows: "300px",
    },
    listClassName: "col-start-2",
    expected: { x: 100, width: 260, height: 300 },
  },
];

for (const { name, frame, listClassName, expected } of placements)
  test(`the product's classes place the thread: ${name}`, async ({ mount }) => {
    const component = await mount(
      <AIThreadFollowFixture
        frame={frame}
        listClassName={listClassName}
        turns={longThread}
      />,
    );
    const log = component.getByRole("log");
    const sized = await log.evaluate((node) => {
      const own = node.getBoundingClientRect();
      const frame = node.closest("[dir]")!.getBoundingClientRect();
      return {
        x: Math.round(own.x - frame.x),
        width: Math.round(own.width),
        height: Math.round(own.height),
        scrolls: node.scrollHeight > node.clientHeight,
      };
    });
    expect(sized).toEqual({ x: 0, ...expected, scrolls: true });
    await log.evaluate((node) => {
      node.scrollTop = 0;
    });
    const jump = component.getByRole("button", { name: "Jump to latest" });
    await expect(jump).toBeVisible();
    const [box, button] = await Promise.all([
      log.boundingBox(),
      jump.boundingBox(),
    ]);
    if (!box || !button) throw new Error("not laid out");
    expect(
      Math.abs(button.x + button.width / 2 - (box.x + box.width / 2)),
    ).toBeLessThanOrEqual(1);
    expect(box.y + box.height - (button.y + button.height)).toBeCloseTo(16, 0);
  });

// The box takes the room a flex column leaves it, as the list did (a basis
// of 0): a long thread never takes a sibling's own height, even from one
// that clips what it holds, nor a flex-1 sibling's share of the room.
const neighbours: Array<{
  name: string;
  before?: React.CSSProperties;
  after?: React.CSSProperties;
  expected: { before?: number; thread: number; after: number };
}> = [
  {
    name: "a header that clips keeps its height",
    before: { overflow: "hidden" },
    after: {},
    expected: { before: 60, thread: 460, after: 80 },
  },
  {
    name: "a flex-1 sibling keeps its share",
    after: { flex: "1 1 0%" },
    expected: { thread: 300, after: 300 },
  },
];

for (const { name, before, after, expected } of neighbours)
  test(`in a column 600 tall, a long thread leaves its neighbours their room: ${name}`, async ({
    mount,
  }) => {
    const component = await mount(
      <AIThreadFollowFixture
        after={after}
        before={before}
        height={600}
        turns={[...longThread, ...longThread].map((turn, i) => ({
          ...turn,
          key: `${turn.key}-${i}`,
        }))}
      />,
    );
    const log = component.getByRole("log");
    const sizes = await log.evaluate((node) => {
      const frame = node.closest("[dir]")!;
      const height = (child: Element | null) =>
        child ? Math.round(child.getBoundingClientRect().height) : undefined;
      return {
        before: height(frame.querySelector('[data-sibling="before"]')),
        thread: height(node),
        after: height(frame.querySelector('[data-sibling="after"]'))!,
        scrolls: node.scrollHeight > node.clientHeight,
      };
    });
    expect(sizes).toEqual({ ...expected, scrolls: true });
  });

test("the product's hidden class hides the thread's box, which takes no room", async ({
  mount,
  page,
}) => {
  // The product's own utility: Kozmos's stylesheet emits no `hidden`.
  await page.addStyleTag({ content: ".hidden { display: none; }" });
  const component = await mount(
    <AIThreadFollowFixture listClassName="hidden" turns={longThread} />,
  );
  // Hidden, it has no role to find it by.
  const log = component.locator('[role="log"]');
  await expect(log).toBeHidden();
  expect(
    await log.evaluate((node) => {
      const frame = node.closest("[dir]")!;
      return [...frame.children].map(
        (child) => child.getBoundingClientRect().height,
      );
    }),
  ).toEqual([0]);
  await expect(component.getByRole("button")).toHaveCount(0);
});

test("the jump control keeps its place and a 44 target at the largest text", async ({
  mount,
  page,
}) => {
  await page.evaluate(() => {
    document.documentElement.style.fontSize = "200%";
  });
  const component = await mount(
    <AIThreadFollowFixture height={500} turns={longThread} />,
  );
  const log = component.getByRole("log");
  // The thread has opened at its end before the reader moves.
  await expect.poll(() => distanceToEnd(log)).toBeLessThanOrEqual(1);
  const jump = component.getByRole("button", { name: "Jump to latest" });
  await log.evaluate((node) => {
    node.scrollTop = 0;
  });
  await expect(jump).toBeVisible();
  const [box, button] = await Promise.all([
    log.boundingBox(),
    jump.boundingBox(),
  ]);
  if (!box || !button) throw new Error("not laid out");
  expect(button.width).toBeGreaterThanOrEqual(44);
  expect(button.y).toBeGreaterThanOrEqual(box.y);
  expect(button.y + button.height).toBeLessThanOrEqual(box.y + box.height);
  await page.evaluate(() => {
    document.documentElement.style.fontSize = "";
  });
});

for (const motion of ["reduce", "no-preference"] as const)
  test(`activated from the keyboard, the jump control lands at the end, hands focus to the thread, and following resumes (motion: ${motion})`, async ({
    mount,
    page,
  }) => {
    await page.emulateMedia({ reducedMotion: motion });
    const component = await mount(<AIThreadFollowFixture turns={longThread} />);
    const log = component.getByRole("log");
    const jump = component.getByRole("button", { name: "Jump to latest" });
    const fromEnd = () =>
      log.evaluate(
        (node) => node.scrollHeight - node.clientHeight - node.scrollTop,
      );
    await log.evaluate((node) => {
      node.scrollTop = 0;
    });
    await expect(jump).toBeVisible();
    // Something new below the reader: the dot, and its words.
    const before = await height(log);
    await component.update(
      <AIThreadFollowFixture
        turns={[...longThread, { ...reply(2), key: "news" }]}
      />,
    );
    await expect.poll(() => height(log)).toBeGreaterThan(before);
    await expect(jump).toHaveAccessibleDescription("New messages below");
    await jump.focus();
    await page.keyboard.press("Enter");
    await expect(log).toBeFocused();
    if (motion === "reduce")
      // At once: no frame of an animated scroll in between.
      expect(await fromEnd()).toBeLessThanOrEqual(1);
    await expect.poll(fromEnd).toBeLessThanOrEqual(1);
    await expect(jump).toHaveCount(0);
    const landed = await height(log);
    await component.update(
      <AIThreadFollowFixture
        turns={[
          ...longThread,
          { ...reply(2), key: "news" },
          { ...reply(3), key: "more" },
        ]}
      />,
    );
    await expect.poll(() => height(log)).toBeGreaterThan(landed);
    await expect.poll(fromEnd, "following again").toBeLessThanOrEqual(1);
  });

test("jumpToLatest off draws no control", async ({ mount }) => {
  const component = await mount(
    <AIThreadFollowFixture jumpToLatest={false} turns={longThread} />,
  );
  const log = component.getByRole("log");
  // The thread has opened at its end before the reader moves.
  await expect.poll(() => distanceToEnd(log)).toBeLessThanOrEqual(1);
  await log.evaluate((node) => {
    node.scrollTop = 0;
  });
  await log.evaluate(
    () => new Promise((done) => requestAnimationFrame(() => done(null))),
  );
  await expect(component.getByRole("button")).toHaveCount(0);
});

// Review round 2, fix 1: activating the control is the reader choosing the
// end. It releases decision 262's hold, and following never writes the
// position while the jump animates, so a reply streaming on is not cut
// short at its question.
test("activated as a reply streams under the question it holds, the jump control lands at the end, and the thread follows on", async ({
  mount,
  page,
}) => {
  await page.emulateMedia({ reducedMotion: "no-preference" });
  const component = await mount(
    <AIThreadFollowFixture
      stream={{ from: 2, to: 44 }}
      turns={[...earlier, question]}
    />,
  );
  const log = component.getByRole("log");
  const jump = component.getByRole("button", { name: "Jump to latest" });
  const fromEnd = () =>
    log.evaluate(
      (node) => node.scrollHeight - node.clientHeight - node.scrollTop,
    );
  // Held: the question 16 below the top, the reply growing below the fold.
  await expect(jump).toBeVisible();
  expect(
    await log.evaluate(
      (node) =>
        node.querySelector('[data-key="sent"]')!.getBoundingClientRect().top -
        node.getBoundingClientRect().top,
    ),
  ).toBeCloseTo(16, 0);
  await jump.click();
  await expect(page.locator("[data-streamed]")).toHaveCount(1);
  await expect.poll(fromEnd).toBeLessThanOrEqual(1);
  await expect(jump).toHaveCount(0);
});

// Round 6: a move up is judged from the furthest down the reader has been
// at the end, which the jump's way down raises: a reader moving up on its
// way, from where it has brought them, stops it, and the thread's growth
// then keeps their place.
test("a reader who moves up while the jump control's scroll is on its way stops it, and keeps their place as the last turn grows", async ({
  mount,
  page,
}) => {
  await page.emulateMedia({ reducedMotion: "no-preference" });
  const component = await mount(<AIThreadFollowFixture turns={longThread} />);
  const log = component.getByRole("log");
  const jump = component.getByRole("button", { name: "Jump to latest" });
  await expect.poll(() => distanceToEnd(log)).toBeLessThanOrEqual(1);
  // Activated, and caught on its way once it has come 120 down: the reader
  // moves 30 up, which ends the browser's scroll there. A slow machine's one
  // frame can carry it to its end (Linux WebKit, two runs in five): there it
  // is caught again.
  let place = 0;
  await expect(async () => {
    await log.evaluate((node) => {
      node.scrollTop = 0;
    });
    await expect(jump).toBeVisible();
    await frames(log);
    const caught = await log.evaluate(async (node) => {
      const frame = () =>
        new Promise((done) => requestAnimationFrame(() => done(null)));
      const [control] = node.ownerDocument.querySelectorAll("button");
      control.click();
      while (node.scrollTop < 120) await frame();
      node.scrollTop -= 30;
      await frame();
      await frame();
      return {
        place: node.scrollTop,
        fromEnd: node.scrollHeight - node.clientHeight - node.scrollTop,
      };
    });
    expect(caught.fromEnd, "on its way").toBeGreaterThan(100);
    place = caught.place;
  }).toPass({ timeout: 10_000 });
  await frames(log);
  expect(await log.evaluate((node) => node.scrollTop), "stopped").toBe(place);

  const before = await height(log);
  await growTurn(log, -1);
  await expect.poll(() => height(log)).toBeGreaterThan(before + 200);
  await frames(log);
  expect(
    await log.evaluate((node) => node.scrollTop),
    "the reader kept their place",
  ).toBe(place);
  await expect(jump).toHaveAccessibleDescription("New messages below");
});

// Review round 2, fix 2: a keyboard reaches the thread, to scroll it (the
// site's GAP-83).
test("the thread is a Tab stop of its own, its ring following the corners the product gives its box", async ({
  mount,
  page,
}) => {
  const component = await mount(
    <AIThreadFollowFixture
      lead
      listClassName="border border-border rounded-container"
      turns={longThread}
    />,
  );
  await component.getByRole("button", { name: "Before" }).focus();
  await page.keyboard.press("Tab");
  const log = component.getByRole("log");
  await expect(log).toBeFocused();
  const corners = await log.evaluate((node) => [
    getComputedStyle(node.parentElement!).borderTopLeftRadius,
    getComputedStyle(node).borderTopLeftRadius,
    getComputedStyle(node).borderBottomRightRadius,
  ]);
  expect(corners[0]).not.toBe("0px");
  expect(corners.slice(1)).toEqual([corners[0], corners[0]]);
});

// Review round 2, fix 4: only the last turn, added below or growing, is
// news. Older history inserted above, an earlier turn growing, and the
// thread rewrapping as its box narrows are not.
test("older history above, an earlier turn growing, and the thread rewrapping bring no news; a turn below does", async ({
  mount,
}) => {
  const component = await mount(<AIThreadFollowFixture turns={longThread} />);
  const log = component.getByRole("log");
  const jump = component.getByRole("button", { name: "Jump to latest" });
  const dot = jump.locator('span[aria-hidden="true"]');
  const older = (count: number): FollowTurn[] =>
    Array.from({ length: count }, (_, i) => ({
      key: `older${i}`,
      who: "assistant",
      words: `Older ${i}: the lifts are past the food court.`,
    }));
  /** Updates the thread, and waits for it and its observers to have run. */
  const update = async (turns: FollowTurn[], width?: number): Promise<void> => {
    const before = await height(log);
    await component.update(
      <AIThreadFollowFixture turns={turns} width={width} />,
    );
    await expect.poll(() => height(log)).toBeGreaterThan(before);
    await log.evaluate(
      () =>
        new Promise((done) =>
          requestAnimationFrame(() => requestAnimationFrame(() => done(null))),
        ),
    );
  };
  // The thread has opened at its end before the reader moves.
  await expect.poll(() => distanceToEnd(log)).toBeLessThanOrEqual(1);
  await log.evaluate((node) => {
    node.scrollTop = 0;
  });
  await expect(jump).toBeVisible();

  await update([...older(2), ...longThread]);
  await expect(dot, "older history above a reader at the top").toHaveCount(0);

  await log.evaluate((node) => {
    node.scrollTop = 120;
  });
  await expect.poll(() => log.evaluate((node) => node.scrollTop)).toBe(120);
  await update([...older(4), ...longThread]);
  await expect(dot, "older history above a reader mid-thread").toHaveCount(0);

  const grown = [
    ...older(4),
    { ...longThread[0], words: `${longThread[0].words} `.repeat(4) },
    ...longThread.slice(1),
  ];
  await update(grown);
  await expect(dot, "an earlier turn growing").toHaveCount(0);

  await update(grown, 240);
  await expect(dot, "the thread rewrapping as its box narrows").toHaveCount(0);

  await update([...grown, { ...reply(2), key: "news" }], 240);
  await expect(dot, "a turn added below").toHaveCount(1);
  await expect(jump).toHaveAccessibleDescription("New messages below");
});

/**
 * Older turns loaded above, an earlier turn growing or going: whatever changes
 * above what the reader reads, what they read stays where it is (GAP-393). A
 * reader of history is at the very top, where no browser keeps their place.
 */
test.describe("a reader away from the end reads on as the thread changes above them", () => {
  const history = (count: number): FollowTurn[] =>
    Array.from({ length: count }, (_, i) => ({
      key: `history${count - i}`,
      who: i % 2 ? "visitor" : "assistant",
      words: `History ${count - i}: the lifts are past the food court, by the north entrance.`,
    }));
  const loading: FollowTurn = {
    key: "loading",
    who: "assistant",
    words: "Loading earlier messages",
  };
  /** Where a turn's words are drawn, from the top of the log's window. */
  const at = (log: import("@playwright/test").Locator, words: string) =>
    log.evaluate((node, words) => {
      const turn = [...node.children].find((c) =>
        c.textContent?.includes(words),
      )!;
      return (
        turn.getBoundingClientRect().top - node.getBoundingClientRect().top
      );
    }, words);
  const settled = (log: import("@playwright/test").Locator) =>
    log.evaluate(
      () =>
        new Promise((done) =>
          requestAnimationFrame(() =>
            requestAnimationFrame(() =>
              requestAnimationFrame(() => done(null)),
            ),
          ),
        ),
    );
  // One that is in the thread once, and in view at the top and mid-thread.
  const marked = longThread.map((turn, i) =>
    i === 2 ? { ...turn, words: "The one they read. " + turn.words } : turn,
  );
  const read = "The one they read.";

  for (const from of ["the very top", "part way down"] as const)
    test(`from ${from}`, async ({ mount }) => {
      const component = await mount(<AIThreadFollowFixture turns={marked} />);
      const log = component.getByRole("log");
      const show = async (turns: FollowTurn[], width?: number) => {
        await component.update(
          <AIThreadFollowFixture turns={turns} width={width} />,
        );
        await settled(log);
      };
      await expect.poll(() => distanceToEnd(log)).toBeLessThanOrEqual(1);
      await log.evaluate(
        (node, top) => {
          node.scrollTop = top;
        },
        from === "the very top" ? 0 : 40,
      );
      await settled(log);
      const place = await at(log, read);
      expect(place).toBeGreaterThan(-20);
      expect(place).toBeLessThan(300);

      // A row that says older turns are on their way, then the turns in its
      // place: the row itself is what is at the top of the view.
      await show([loading, ...marked]);
      expect(await at(log, read)).toBeCloseTo(place, 0);
      await log.evaluate((node, top) => {
        node.scrollTop = top;
      }, 0);
      await settled(log);
      const beside = await at(log, read);
      await show([...history(6), ...marked]);
      expect(await at(log, read)).toBeCloseTo(beside, 0);
      await show([...history(12), ...marked]);
      expect(await at(log, read)).toBeCloseTo(beside, 0);

      // An earlier turn out of view growing by its box alone, and going.
      await growTurn(log, 0);
      await settled(log);
      expect(await at(log, read)).toBeCloseTo(beside, 0);
      await show([...history(3), ...marked]);
      expect(await at(log, read)).toBeCloseTo(beside, 0);

      // None of it is news, and the reader is still their own: a reply added
      // below moves nothing.
      const jump = component.getByRole("button", { name: "Jump to latest" });
      await expect(jump).toBeVisible();
      await expect(jump.locator('span[aria-hidden="true"]')).toHaveCount(0);
      await show([...history(3), ...marked, { ...reply(2), key: "below" }]);
      expect(await at(log, read)).toBeCloseTo(beside, 0);
    });

  test("a reader at the end stays there as older turns come", async ({
    mount,
  }) => {
    const component = await mount(<AIThreadFollowFixture turns={marked} />);
    const log = component.getByRole("log");
    await expect.poll(() => distanceToEnd(log)).toBeLessThanOrEqual(1);
    await component.update(
      <AIThreadFollowFixture turns={[...history(6), ...marked]} />,
    );
    await settled(log);
    expect(await distanceToEnd(log)).toBeLessThanOrEqual(1);
    // And follows on.
    await component.update(
      <AIThreadFollowFixture
        turns={[...history(6), ...marked, { ...reply(2), key: "below" }]}
      />,
    );
    await expect.poll(() => distanceToEnd(log)).toBeLessThanOrEqual(1);
  });

  // The scroll's own event can come before the growth is reported, and the
  // place it records is the one after both.
  test("an earlier turn growing in the frame the reader scrolls in", async ({
    mount,
  }) => {
    const component = await mount(<AIThreadFollowFixture turns={marked} />);
    const log = component.getByRole("log");
    await expect.poll(() => distanceToEnd(log)).toBeLessThanOrEqual(1);
    await log.evaluate((node) => {
      node.scrollTop = 120;
    });
    await settled(log);
    const place = await at(log, read);
    await log.evaluate((node) => {
      node.scrollTop -= 10;
      (node.firstElementChild as HTMLElement).style.paddingTop = "90px";
      node.dispatchEvent(new Event("scroll"));
    });
    await settled(log);
    expect(await at(log, read)).toBeCloseTo(place + 10, 0);
  });

  // A visitor's message in history taller than the thread was stands below
  // where the thread ended, and is not sent for that.
  test("history taller than the thread is not a message sent", async ({
    mount,
  }) => {
    const short = marked.slice(0, 5);
    const component = await mount(<AIThreadFollowFixture turns={short} />);
    const log = component.getByRole("log");
    await expect.poll(() => distanceToEnd(log)).toBeLessThanOrEqual(1);
    await log.evaluate((node) => {
      node.scrollTop = 0;
    });
    await settled(log);
    expect(await distanceToEnd(log)).toBeGreaterThan(16);
    const [place, tall] = [await at(log, read), await height(log)];
    await component.update(
      <AIThreadFollowFixture turns={[...history(30), ...short]} />,
    );
    await settled(log);
    expect(await height(log)).toBeGreaterThan(2 * tall);
    expect(await at(log, read)).toBeCloseTo(place, 0);
    // One sent with it is.
    await component.update(
      <AIThreadFollowFixture turns={[...history(60), ...short, question]} />,
    );
    await expect.poll(() => distanceToEnd(log)).toBeLessThanOrEqual(1);
  });

  test("followLatest off, the thread moves nothing: the product does", async ({
    mount,
  }) => {
    const component = await mount(
      <AIThreadFollowFixture turns={marked} followLatest={false} />,
    );
    const log = component.getByRole("log");
    await settled(log);
    await component.update(
      <AIThreadFollowFixture
        turns={[...history(6), ...marked]}
        followLatest={false}
      />,
    );
    await settled(log);
    expect(await log.evaluate((node) => node.scrollTop)).toBe(0);
  });
});

// Round 3: a turn can grow with nothing the thread's MutationObserver hears:
// a class or style changing, an image loading, a font swapping. Each turn's
// box is watched.
/** Waits two frames: a ResizeObserver has reported what changed before them. */
const frames = (log: import("@playwright/test").Locator) =>
  log.evaluate(
    () =>
      new Promise((done) =>
        requestAnimationFrame(() => requestAnimationFrame(() => done(null))),
      ),
  );
/** Grows the thread's turn `index` (the last, -1) by `by`, by its style alone. */
const growTurn = (
  log: import("@playwright/test").Locator,
  index: number,
  by = 240,
) =>
  log.evaluate(
    (node, [index, by]) => {
      const turns = [...node.children] as HTMLElement[];
      turns.at(index)!.style.paddingBottom = `${by}px`;
    },
    [index, by],
  );
const distanceToEnd = (log: import("@playwright/test").Locator) =>
  log.evaluate(
    (node) => node.scrollHeight - node.clientHeight - node.scrollTop,
  );

test("a reader at the end follows the last turn growing by a style change alone", async ({
  mount,
}) => {
  const component = await mount(<AIThreadFollowFixture turns={longThread} />);
  const log = component.getByRole("log");
  await expect.poll(() => distanceToEnd(log)).toBeLessThanOrEqual(1);
  const before = await height(log);
  await growTurn(log, -1);
  await expect.poll(() => height(log)).toBeGreaterThan(before + 200);
  await expect.poll(() => distanceToEnd(log)).toBeLessThanOrEqual(1);
  await expect(component.getByRole("button")).toHaveCount(0);
});

test("a reader at the end follows the last turn growing as an image in it loads", async ({
  mount,
  page,
}) => {
  // The image's response is held until the turn has mounted and settled.
  let release: () => void = () => {};
  const held = new Promise<void>((done) => (release = done));
  await page.route("**/late-turn.svg", async (route) => {
    await held;
    await route.fulfill({
      contentType: "image/svg+xml",
      body: '<svg xmlns="http://www.w3.org/2000/svg" width="40" height="240"/>',
    });
  });
  const component = await mount(
    <AIThreadFollowFixture image="/late-turn.svg" turns={longThread} />,
  );
  const log = component.getByRole("log");
  await expect.poll(() => distanceToEnd(log)).toBeLessThanOrEqual(1);
  await frames(log);
  const before = await height(log);
  release();
  await expect
    .poll(() =>
      log.evaluate((node) => node.querySelector("img")!.naturalHeight),
    )
    .toBe(240);
  await expect.poll(() => height(log)).toBeGreaterThan(before + 200);
  await expect.poll(() => distanceToEnd(log)).toBeLessThanOrEqual(1);
  await expect(component.getByRole("button")).toHaveCount(0);
});

test("away from the end, the last turn growing by a style change brings the dot; an earlier turn growing or the thread narrowing does not", async ({
  mount,
}) => {
  const component = await mount(<AIThreadFollowFixture turns={longThread} />);
  const log = component.getByRole("log");
  const jump = component.getByRole("button", { name: "Jump to latest" });
  const dot = jump.locator('span[aria-hidden="true"]');
  // The thread has opened at its end before the reader moves.
  await expect.poll(() => distanceToEnd(log)).toBeLessThanOrEqual(1);
  await log.evaluate((node) => {
    node.scrollTop = 40;
  });
  await expect(jump).toBeVisible();

  let before = await height(log);
  await growTurn(log, 0);
  await expect.poll(() => height(log)).toBeGreaterThan(before + 200);
  await frames(log);
  await expect(dot, "an earlier turn growing").toHaveCount(0);

  before = await height(log);
  await component.update(
    <AIThreadFollowFixture turns={longThread} width={240} />,
  );
  await expect.poll(() => height(log)).toBeGreaterThan(before);
  await frames(log);
  await expect(dot, "the thread narrowing").toHaveCount(0);

  const place = await log.evaluate((node) => node.scrollTop);
  await growTurn(log, -1);
  // The turn is below the fold: its growth paints nothing, and Linux WebKit
  // runs no rendering update for that, so its ResizeObserver reports it
  // only once a frame is asked for (round 5).
  await frames(log);
  await expect(dot, "the last turn growing").toHaveCount(1);
  await expect(jump).toHaveAccessibleDescription("New messages below");
  expect(await log.evaluate((node) => node.scrollTop)).toBe(place);
});

test("away from the end, the last turn growing in the frame the reader scrolls still brings the dot", async ({
  mount,
}) => {
  const component = await mount(<AIThreadFollowFixture turns={longThread} />);
  const log = component.getByRole("log");
  const jump = component.getByRole("button", { name: "Jump to latest" });
  const dot = jump.locator('span[aria-hidden="true"]');
  await expect.poll(() => distanceToEnd(log)).toBeLessThanOrEqual(1);
  await log.evaluate((node) => {
    node.scrollTop = 40;
  });
  await expect(jump).toBeVisible();
  await frames(log);
  // The scroll event comes before the ResizeObserver in the frame: what the
  // scroll records must not hide the growth from it.
  await log.evaluate((node) => {
    ([...node.children] as HTMLElement[]).at(-1)!.style.paddingBottom = "240px";
    node.scrollTop += 10;
  });
  await frames(log);
  await expect(dot).toHaveCount(1);
  expect(await log.evaluate((node) => node.scrollTop)).toBe(50);
});

test("with a question in view, the last turn growing by a style change still stops with the question 16 below the top", async ({
  mount,
}) => {
  const component = await mount(
    <AIThreadFollowFixture turns={[...earlier, question, reply(1)]} />,
  );
  const log = component.getByRole("log");
  const top = () =>
    log.evaluate(
      (node) =>
        node.querySelector('[data-key="sent"]')!.getBoundingClientRect().top -
        node.getBoundingClientRect().top,
    );
  await expect.poll(() => distanceToEnd(log)).toBeLessThanOrEqual(1);
  expect(await top()).toBeGreaterThan(16);
  await growTurn(log, -1, 400);
  await expect.poll(top).toBeCloseTo(16, 0);
  expect(await distanceToEnd(log), "the rest below the fold").toBeGreaterThan(
    100,
  );
});

// Round 6: a slow drag moves the thread less than a pixel a scroll event
// where the browser reads its place in fractions: a page zoomed to 200% (the
// zoom here) at a device pixel ratio of 2 reads half pixels in Chromium and
// Firefox. At a ratio of 2 alone, every engine here reads whole pixels.
// WebKit reads whole pixels even zoomed, and moves a whole pixel a scroll,
// which the thread counted before round 6 too: it passes in WebKit without
// the fix, so only Chromium's run shows a half-pixel drag leaving the end.
test.describe("at a device pixel ratio of 2", () => {
  test.use({ deviceScaleFactor: 2 });

  test("a slow drag up from the end, half a pixel a scroll, leaves it: the reader keeps their place as the last turn grows, and the control shows", async ({
    mount,
    browserName,
  }) => {
    const component = await mount(
      <AIThreadFollowFixture
        frame={{
          width: 360,
          height: 300,
          display: "flex",
          flexDirection: "column",
          zoom: 2,
        }}
        turns={longThread}
      />,
    );
    const log = component.getByRole("log");
    const jump = component.getByRole("button", { name: "Jump to latest" });
    await expect.poll(() => distanceToEnd(log)).toBeLessThanOrEqual(1);
    await frames(log);
    // Half a pixel up a scroll, one a frame, each reported to the thread
    // before the next, until the reader is 20 from the end.
    const moves = await log.evaluate(async (node) => {
      const moved: number[] = [];
      while (node.scrollHeight - node.clientHeight - node.scrollTop < 20) {
        const from = node.scrollTop;
        node.scrollTop = from - 0.5;
        await new Promise((done) =>
          requestAnimationFrame(() => requestAnimationFrame(() => done(null))),
        );
        moved.push(from - node.scrollTop);
        if (moved.length > 80) break;
      }
      return moved;
    });
    expect(
      [...new Set(moves)],
      "each scroll moved the reader as far as the browser reads",
    ).toEqual([browserName === "webkit" ? 1 : 0.5]);
    await expect(jump, "20 from the end").toBeVisible();
    const place = await log.evaluate((node) => node.scrollTop);

    const before = await height(log);
    await growTurn(log, -1);
    await expect.poll(() => height(log)).toBeGreaterThan(before + 200);
    await frames(log);
    expect(
      await log.evaluate((node) => node.scrollTop),
      "the reader kept their place",
    ).toBe(place);
    await expect(jump).toHaveAccessibleDescription("New messages below");
  });
});
