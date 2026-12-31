import React from "react";
import type { AIMessageListThread } from "../../recipes/ai-message-list";

/** The thread a UserMessage tells that it was sent (`AIMessageListThread`). */
export const AIMessageListThreadContext =
  React.createContext<AIMessageListThread | null>(null);
