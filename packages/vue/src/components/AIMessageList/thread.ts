import type { InjectionKey } from "vue";
import type { AIMessageListThread } from "#kozmos-recipes";

/**
 * The thread a KozmosUserMessage tells that it was sent, as React's
 * `AIMessageListThreadContext`: KozmosAIMessageList provides it, and outside
 * one there is none. Internal: the package exports none of it.
 */
export const AIMessageListThreadKey: InjectionKey<AIMessageListThread> = Symbol(
  "KozmosAIMessageListThread",
);
