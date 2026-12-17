import React from "react";
import { ThemeProvider } from "../src/components/ThemeProvider/ThemeProvider";
import { AIMessageList } from "../src/components/AIMessageList/AIMessageList";
import { AIMessage } from "../src/components/AIMessage/AIMessage";
import { UserMessage } from "../src/components/UserMessage/UserMessage";

export type FollowTurn = {
  key: string;
  who: "visitor" | "assistant";
  words: string;
};

/**
 * A thread `height` tall, 360 wide, of `turns`: the visitor's turns are
 * UserMessages, the rest AIMessages. Decisions 259 and 262, in a browser.
 */
export function AIThreadFollowFixture({
  turns,
  height = 300,
  followLatest,
}: {
  turns: FollowTurn[];
  height?: number;
  followLatest?: boolean;
}) {
  return (
    <ThemeProvider theme="light">
      <div
        style={{ width: 360, height, display: "flex", flexDirection: "column" }}
      >
        <AIMessageList followLatest={followLatest}>
          {turns.map((turn) =>
            turn.who === "visitor" ? (
              <UserMessage data-key={turn.key} key={turn.key}>
                {turn.words}
              </UserMessage>
            ) : (
              <AIMessage data-key={turn.key} key={turn.key}>
                {turn.words}
              </AIMessage>
            ),
          )}
        </AIMessageList>
      </div>
    </ThemeProvider>
  );
}
