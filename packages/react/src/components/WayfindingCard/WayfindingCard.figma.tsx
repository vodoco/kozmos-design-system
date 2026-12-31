import figma from "@figma/code-connect";
import {
  WayfindingCard,
  WayfindingInputRow,
  type WayfindingCardProps,
} from "./WayfindingCard";

const wayfindingCardUrl =
  "https://figma.com/design/Yj4O8p6Y9h2Sa9zJVoAiVY?node-id=1340-6893";

// What the caller supplies, typed from the component's own props so the
// example type-checks against it; Code Connect renders the name as written.
declare const dismiss: NonNullable<WayfindingCardProps["onClose"]>;

figma.connect(WayfindingCard, wayfindingCardUrl, {
  imports: [
    'import { WayfindingCard, WayfindingInputRow } from "@kozmos-ds/react"',
  ],
  props: {
    title: figma.enum("Content", {
      Basic: undefined,
      Titled: figma.string("Title Text"),
    }),
    inputRow: figma.boolean("Input Row", {
      true: (
        <WayfindingInputRow
          originValue="Main entrance"
          destinationValue="Gate 42"
        />
      ),
      false: undefined,
    }),
    children: figma.string("Body Text"),
  },
  // onClose is what renders the dismiss affordance, so it pairs with Titled.
  example: ({ title, inputRow, children }) => (
    <WayfindingCard title={title} onClose={() => dismiss()}>
      {inputRow}
      {children}
    </WayfindingCard>
  ),
});
