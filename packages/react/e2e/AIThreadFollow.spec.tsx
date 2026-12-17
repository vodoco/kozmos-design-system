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

  await expect.poll(async () => (await read()).fromEnd).toBeLessThanOrEqual(1);

  // The reader scrolls up, and the visitor sends: the thread goes to its end.
  await log.evaluate((node) => (node.scrollTop = 0));
  await component.update(
    <AIThreadFollowFixture turns={[...earlier, question]} />,
  );
  await expect.poll(async () => (await read()).fromEnd).toBeLessThanOrEqual(1);

  // A short reply follows as before: the question and the reply in view.
  await component.update(
    <AIThreadFollowFixture turns={[...earlier, question, reply(1)]} />,
  );
  await expect.poll(async () => (await read()).fromEnd).toBeLessThanOrEqual(1);
  expect((await read()).question).toBeGreaterThan(16);

  // It grows: following stops with the question 16 below the top.
  for (const sentences of [3, 6, 12, 24]) {
    await component.update(
      <AIThreadFollowFixture
        turns={[...earlier, question, reply(sentences)]}
      />,
    );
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
  await expect.poll(fromEnd).toBeLessThanOrEqual(1);

  await component.update(
    <AIThreadFollowFixture turns={[...answers, reply(6)]} />,
  );
  await expect.poll(fromEnd, "at the end, it follows").toBeLessThanOrEqual(1);

  await log.evaluate((node) => (node.scrollTop = 40));
  await component.update(
    <AIThreadFollowFixture turns={[...answers, reply(12)]} />,
  );
  await expect.poll(() => log.evaluate((node) => node.scrollTop)).toBe(40);
});
