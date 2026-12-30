import { createRoot } from "react-dom/client";
import {
  AdaptiveMapShell,
  AICompanionPanel,
  AIInputBar,
  AIMessage,
  AIMessageList,
  ThemeProvider,
  UserMessage,
  type PanelDetent,
} from "@kozmos-ds/react";

type Config = {
  /** What the sheet holds: the assistant, which fills its panel, or a list. */
  content: "assistant" | "list";
  /** A second detent, so the sheet draws its grip. */
  grip: boolean;
  rtl: boolean;
  /** The assistant's conversation, in question-and-answer turns. */
  turns?: number;
  /** The assistant's header alone: no thread and no input. */
  bare?: boolean;
  /** The product's classes on the thread. */
  threadClassName?: string;
  /** A reply after the last turn, which grows the thread with no send. */
  more?: boolean;
  /**
   * The product's own list in the assistant, in place of its thread: a
   * column item that grows, with a height of its own (256), holding `rows`.
   */
  list?: boolean;
  /**
   * The product's own list in place of the thread, with a percentage basis
   * (`flex: 1 1 0%`), and a row of chips first that scrolls sideways.
   */
  chips?: boolean;
  /**
   * Each answer ends in a row of 40 boxes, 48 wide and 6 tall, that wraps:
   * how many lines it takes follows the answer's width alone, whatever the
   * font draws its words at.
   */
  boxes?: boolean;
  /** The shell's width; 390 unless a check moves it. */
  width?: number;
  /** The list's rows, `rowHeight` each: 40px unless a check moves it. */
  rows?: number;
  rowHeight?: number;
  /** With the grip, the second detent is `collapsed` in place of `large`. */
  collapses?: boolean;
  /** The detent the sheet is asked for; `content` unless a check moves it. */
  detent?: PanelDetent;
  /** A fresh shell for each value: the same value keeps the shell mounted. */
  instance: string;
};
declare global {
  interface Window {
    renderFittedSheet: (config: Config) => void;
  }
}
const root = createRoot(document.getElementById("root")!);
window.renderFittedSheet = ({
  content,
  grip,
  rtl,
  turns = 1,
  bare = false,
  threadClassName,
  more = false,
  list = false,
  chips = false,
  boxes = false,
  width = 390,
  rows = 3,
  rowHeight = 40,
  collapses = false,
  detent = "content",
  instance,
}) =>
  root.render(
    <ThemeProvider dir={rtl ? "rtl" : "ltr"} defaultTheme="light">
      <AdaptiveMapShell
        key={instance}
        style={{ width, height: 800 }}
        map={<div>Map</div>}
        panelLabel="Fitted sheet"
        panelPresentation="bottom"
        panelDetents={
          grip
            ? collapses
              ? ["collapsed", "content"]
              : ["content", "large"]
            : ["content"]
        }
        panelDetent={detent}
        panel={
          content === "assistant" ? (
            <AICompanionPanel open title="Assistant" onClose={() => {}}>
              {bare ? null : (
                <>
                  {chips ? (
                    <div
                      data-product-list
                      style={{
                        flex: "1 1 0%",
                        minHeight: 0,
                        overflowY: "auto",
                      }}
                    >
                      <div
                        data-chips
                        style={{ overflowX: "auto", whiteSpace: "nowrap" }}
                      >
                        {Array.from({ length: 30 }, (_, i) => (
                          <span
                            key={i}
                            style={{ display: "inline-block", width: 64 }}
                          >
                            Chip {i + 1}
                          </span>
                        ))}
                      </div>
                      {Array.from({ length: rows }, (_, i) => (
                        <div key={i} style={{ height: 40 }}>
                          Result {i + 1}
                        </div>
                      ))}
                    </div>
                  ) : list ? (
                    <ul
                      data-product-list
                      style={{
                        margin: 0,
                        padding: 0,
                        flexGrow: 1,
                        minHeight: 0,
                        height: 256,
                        overflowY: "auto",
                      }}
                    >
                      {Array.from({ length: rows }, (_, i) => (
                        <li key={i} style={{ height: 40, listStyle: "none" }}>
                          Result {i + 1}
                        </li>
                      ))}
                    </ul>
                  ) : (
                    <AIMessageList className={threadClassName}>
                      {Array.from({ length: turns }, (_, i) => [
                        <UserMessage key={`u${i}`}>
                          Where is gate {i + 1}?
                        </UserMessage>,
                        <AIMessage key={`a${i}`}>
                          Gate {i + 1} is past security, on the left, about four
                          minutes from here.
                          {boxes ? (
                            <span
                              aria-hidden="true"
                              style={{ display: "flex", flexWrap: "wrap" }}
                            >
                              {Array.from({ length: 40 }, (_, box) => (
                                <span
                                  key={box}
                                  style={{ width: 48, height: 6 }}
                                />
                              ))}
                            </span>
                          ) : null}
                        </AIMessage>,
                      ])}
                      {more ? (
                        <AIMessage key="more">
                          And the fast lane starts just after the bookshop, if
                          you have a boarding pass with priority on it. The
                          queue there is usually under five minutes, even at
                          this hour, and the gate is a short walk beyond it.
                        </AIMessage>
                      ) : null}
                    </AIMessageList>
                  )}
                  <AIInputBar
                    value=""
                    onValueChange={() => {}}
                    onSubmit={() => {}}
                  />
                </>
              )}
            </AICompanionPanel>
          ) : (
            <ul data-fitted-list style={{ margin: 0, padding: 0 }}>
              {Array.from({ length: rows }, (_, i) => (
                <li key={i} style={{ height: rowHeight, listStyle: "none" }}>
                  Result {i + 1}
                </li>
              ))}
            </ul>
          )
        }
      />
    </ThemeProvider>,
  );
