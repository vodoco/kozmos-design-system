import React from "react";

/**
 * What an AIMessageList tells the turns inside it: how to bring the thread
 * to its end. UserMessage calls it once, as it is added — the visitor's own
 * message brings the thread to its end however far up they had scrolled
 * (decision 259, answered by the owner 17 Dec 2026). It does nothing while
 * the thread's `followLatest` is off, and nothing outside a thread.
 */
export interface AIMessageListThread {
  toEnd: () => void;
}

export const AIMessageListThreadContext =
  React.createContext<AIMessageListThread | null>(null);
