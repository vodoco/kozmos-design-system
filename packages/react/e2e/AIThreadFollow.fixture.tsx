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

/** The sentence a streamed reply repeats as it grows. */
export const SENTENCE = "Yes, by the north entrance, past the lifts. ";

/**
 * A thread `height` tall, 360 wide, of `turns`: the visitor's turns are
 * UserMessages, the rest AIMessages. Decisions 259, 261 and 262, in a
 * browser, in either theme and direction.
 *
 * `frame` replaces the container's style, for a list a product places with
 * its own classes (`listClassName`). `stream` adds a last reply that grows
 * by a sentence every 50ms, from `from` sentences to `to`, as an assistant
 * streams one; the container carries `data-streamed` once it has finished.
 * `lead` puts a button before the thread, to Tab from. `image` puts an
 * image at the end of the last turn, which grows the turn as it loads.
 * `before` and `after` put a product's own boxes beside the thread in its
 * container, with their style: one 60 tall before it, one 80 after.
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
  frame,
  stream,
  lead,
  image,
  before,
  after,
}: {
  turns: FollowTurn[];
  height?: number;
  followLatest?: boolean;
  jumpToLatest?: boolean;
  theme?: "light" | "dark";
  dir?: "ltr" | "rtl";
  /** The product's classes on the list. */
  listClassName?: string;
  width?: number;
  frame?: React.CSSProperties;
  stream?: { from: number; to: number };
  lead?: boolean;
  image?: string;
  before?: React.CSSProperties;
  after?: React.CSSProperties;
}) {
  const [sentences, setSentences] = React.useState(stream?.from ?? 0);
  React.useEffect(() => {
    if (!stream) return;
    const timer = window.setInterval(
      () =>
        setSentences((count) => {
          if (count + 1 >= stream.to) window.clearInterval(timer);
          return Math.min(count + 1, stream.to);
        }),
      50,
    );
    return () => window.clearInterval(timer);
    // Once, as it mounts: the stream runs on its own clock.
  }, []);
  const all = stream
    ? [
        ...turns,
        {
          key: "streamed",
          who: "assistant",
          words: SENTENCE.repeat(sentences),
        } as FollowTurn,
      ]
    : turns;
  return (
    <ThemeProvider theme={theme}>
      {lead ? <button type="button">Before</button> : null}
      <div
        data-streamed={stream && sentences >= stream.to ? "" : undefined}
        dir={dir}
        style={
          frame ?? {
            width,
            height,
            display: "flex",
            flexDirection: "column",
          }
        }
      >
        {before ? (
          <div data-sibling="before" style={before}>
            <div style={{ height: 60 }} />
          </div>
        ) : null}
        <AIMessageList
          className={listClassName}
          followLatest={followLatest}
          jumpToLatest={jumpToLatest}
        >
          {all.map((turn, i) =>
            turn.who === "visitor" ? (
              <UserMessage data-key={turn.key} key={turn.key}>
                {turn.words}
              </UserMessage>
            ) : (
              <AIMessage data-key={turn.key} key={turn.key}>
                {turn.words}
                {image && i === all.length - 1 ? (
                  <img alt="" src={image} style={{ display: "block" }} />
                ) : null}
              </AIMessage>
            ),
          )}
        </AIMessageList>
        {after ? (
          <div data-sibling="after" style={after}>
            <div style={{ height: 80 }} />
          </div>
        ) : null}
      </div>
    </ThemeProvider>
  );
}
