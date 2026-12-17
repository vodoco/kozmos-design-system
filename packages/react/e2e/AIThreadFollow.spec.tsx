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

test("a height the product gives the list still sizes the thread, with the jump control over its bottom", async ({
  mount,
}) => {
  const component = await mount(
    <AIThreadFollowFixture listClassName="h-64" turns={longThread} />,
  );
  const log = component.getByRole("log");
  const sized = await log.evaluate((node) => ({
    height: node.clientHeight,
    scrolls: node.scrollHeight > node.clientHeight,
  }));
  expect(sized).toEqual({ height: 256, scrolls: true });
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
  expect(box.y + box.height - (button.y + button.height)).toBeCloseTo(16, 0);
});

test("a width the product gives the list never takes it past its container", async ({
  mount,
}) => {
  const component = await mount(
    <AIThreadFollowFixture
      listClassName="h-64 w-80"
      turns={longThread}
      width={300}
    />,
  );
  const log = component.getByRole("log");
  expect(await log.evaluate((node) => node.offsetWidth)).toBe(300);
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
  await log.evaluate((node) => {
    node.scrollTop = 0;
  });
  await log.evaluate(
    () => new Promise((done) => requestAnimationFrame(() => done(null))),
  );
  await expect(component.getByRole("button")).toHaveCount(0);
});
