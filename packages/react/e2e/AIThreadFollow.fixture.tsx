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
 * UserMessages, the rest AIMessages. Decisions 259, 261 and 262, in a
 * browser, in either theme and direction.
 */
export function AIThreadFollowFixture({
  turns,
  height = 300,
  followLatest,
  jumpToLatest,
  theme = "light",
  dir = "ltr",
  listClassName,
  width = 360,
}: {
  turns: FollowTurn[];
  height?: number;
  followLatest?: boolean;
  jumpToLatest?: boolean;
  theme?: "light" | "dark";
  dir?: "ltr" | "rtl";
  /** Sized by the product's classes on the list, in a plain block. */
  listClassName?: string;
  width?: number;
}) {
  return (
    <ThemeProvider theme={theme}>
      <div
        dir={dir}
        style={
          listClassName
            ? { width }
            : { width, height, display: "flex", flexDirection: "column" }
        }
      >
        <AIMessageList
          className={listClassName}
          followLatest={followLatest}
          jumpToLatest={jumpToLatest}
        >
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
