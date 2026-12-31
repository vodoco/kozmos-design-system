import { h, type VNode } from "vue";
import type { Instruction } from "@kozmos-ds/product-contracts";
import { instructionPartClass } from "#kozmos-recipes";

/**
 * An instruction's words, as React's `InstructionText` draws them: the text,
 * or one inline span a part, each in its own language and a secondary one
 * quiet. Inline, not boxes of their own: wrapping and direction stay the
 * sentence's. The text rule is `recipes/instruction.ts`.
 */
export const instructionSpans = (instruction: Instruction): string | VNode[] =>
  typeof instruction === "string"
    ? instruction
    : instruction.map((part, index) => {
        // No `class` at all where there is none: on the server Vue writes an
        // undefined one as an empty attribute.
        const className = instructionPartClass(part);
        return h(
          "span",
          {
            key: index,
            lang: part.lang,
            ...(className && { class: className }),
          },
          part.text,
        );
      });
