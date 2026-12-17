import React from "react";

/**
 * What an AIMessageList tells the turns inside it. UserMessage calls `sent`
 * once, as it is added, with its own element:
 *
 * - the visitor's own message brings the thread to its end however far up
 *   they had scrolled (decision 259, answered by the owner 17 Dec 2026);
 * - while it is in view, following never moves it above the top of the
 *   thread's view, less the thread's top padding, so a long reply is read
 *   from its question (decision 262). The thread reads where the element is
 *   each time it follows.
 *
 * `sent` returns what to call as the message leaves the thread. It does
 * nothing while the thread's `followLatest` is off, and nothing outside a
 * thread.
 */
export interface AIMessageListThread {
  sent: (message: HTMLElement) => () => void;
}

export const AIMessageListThreadContext =
  React.createContext<AIMessageListThread | null>(null);
