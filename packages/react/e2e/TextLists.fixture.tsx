import React from "react";
import { AIMessage } from "../src/components/AIMessage/AIMessage";
import { List, ListItem } from "../src/components/List/List";
import { ThemeProvider } from "../src/components/ThemeProvider/ThemeProvider";

/**
 * Lists of words (GAP-502), `width` wide. `numbers` draws a numbered list
 * whose items are the numbers it is given a start for, so every width of
 * number stands in one column.
 */
export function NumbersFixture({ dir = "ltr" }: { dir?: "ltr" | "rtl" }) {
  return (
    <ThemeProvider theme="light">
      <div data-testid="numbers" dir={dir} style={{ width: 240 }}>
        <List marker="number" start={8}>
          {Array.from({ length: 92 }, (_, i) => (
            <ListItem key={i} data-number={i + 8}>
              {i === 1
                ? "a line long enough that its words go on under themselves"
                : "x"}
            </ListItem>
          ))}
        </List>
      </div>
    </ThemeProvider>
  );
}

/** A list beside a reply's words, in each place it can stand in it. */
export function MessageListFixture({
  dir = "ltr",
  lines = 3,
  status = "complete",
}: {
  dir?: "ltr" | "rtl";
  lines?: number;
  status?: "complete" | "streaming";
}) {
  const steps = [
    "Open the map and choose the second floor of the building.",
    "Press a desk that is free.",
    "Press Book.",
    "Choose the hours you need it for, and press Done when they are right.",
  ];
  const list = (
    <List marker="number">
      {steps.slice(0, lines).map((step, i) => (
        <ListItem key={i}>
          {step}
          {i === 1 && (
            <List marker="bullet">
              <ListItem>green is free all day;</ListItem>
              <ListItem>striped is free for a part of it.</ListItem>
            </List>
          )}
        </ListItem>
      ))}
    </List>
  );
  return (
    <ThemeProvider theme="light">
      <div dir={dir} style={{ width: 288 }}>
        <AIMessage data-testid="around" status={status}>
          To book a desk:
          {list}
          It is held for fifteen minutes.
        </AIMessage>
        <AIMessage data-testid="alone">{list}</AIMessage>
        <AIMessage data-testid="words">
          It is held for fifteen minutes.
        </AIMessage>
      </div>
    </ThemeProvider>
  );
}
