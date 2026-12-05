import type {
  Instruction,
  InstructionPart,
} from "@kozmos-ds/product-contracts";

/** For non-rendered consumers only; rendering must retain each part's language. */
export function instructionText(instruction: Instruction): string {
  return typeof instruction === "string"
    ? instruction
    : instruction.map((part) => part.text).join("");
}

/**
 * The class an instruction part's span wears: a secondary part reads in the
 * regular weight and the muted colour. Shared with @kozmos-ds/vue's
 * DirectionStep, ManoeuvreCard and Itinerary, which draw the same spans.
 */
export function instructionPartClass(
  part: Pick<InstructionPart, "role">,
): string | undefined {
  return part.role === "secondary"
    ? "font-normal kozmos-muted-text"
    : undefined;
}
