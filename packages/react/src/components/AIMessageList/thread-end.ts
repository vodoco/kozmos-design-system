import React from "react";

/**
 * What an AIMessageList tells the turns inside it. UserMessage calls `sent`
 * with its own element as it is added, before the page is drawn:
 *
 * - a message the visitor sends brings the thread to its end, however far up
 *   they had scrolled (decision 259, answered by the owner 17 Dec 2026), or
 *   to the message 16 below the top, whichever is higher up (decision 262);
 * - only a message added below the turns that were there is sent: one
 *   inserted above them (older history) or mounted again where one was (a
 *   key changed) is not;
 * - the visitor's lowest message is the one the thread holds in view as it
 *   follows a reply, so a long reply is read from its question (decision
 *   262). The thread reads where each element is when it needs to.
 *
 * `sent` returns what to call as the message leaves the thread. Outside a
 * thread there is none.
 */
export interface AIMessageListThread {
  sent: (message: HTMLElement) => () => void;
}

export const AIMessageListThreadContext =
  React.createContext<AIMessageListThread | null>(null);
