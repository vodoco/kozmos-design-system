import React from "react";
import type { Instruction } from "@kozmos-ds/product-contracts";
import { instructionPartClass } from "../recipes/instruction";

// The text rule moved to recipes/instruction.ts, shared with @kozmos-ds/vue's
// navigation parts: framework-free, so Vue builds it in.
export { instructionText } from "../recipes/instruction";

/** Inline fragments, not separate layout boxes: wrapping and bidi remain sentence-owned. */
export function InstructionText({ instruction }: { instruction: Instruction }) {
  if (typeof instruction === "string")
    return <React.Fragment>{instruction}</React.Fragment>;
  return (
    <React.Fragment>
      {instruction.map((part, index) => (
        <span
          key={index}
          lang={part.lang}
          className={instructionPartClass(part)}
        >
          {part.text}
        </span>
      ))}
    </React.Fragment>
  );
}
