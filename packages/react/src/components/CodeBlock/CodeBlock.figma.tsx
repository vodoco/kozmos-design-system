import figma from "@figma/code-connect";
import { CodeBlock } from "./CodeBlock";

/**
 * Figma Code Connect: CodeBlock (GAP-216, decision 225)
 * @url https://figma.com/design/Yj4O8p6Y9h2Sa9zJVoAiVY?node-id=2572-68538
 *
 * Overflow=Wrap is wrap, the default; Scroll is wrap={false}. Copy is
 * copyable. `label` names the region and is the product's.
 */
const codeBlockUrl =
  "https://figma.com/design/Yj4O8p6Y9h2Sa9zJVoAiVY?node-id=2572-68538";

const codeBlockProps = {
  code: figma.string("Code Text"),
  copyable: figma.boolean("Copy", { true: true, false: undefined }),
};

// Overflow Wrap is CodeBlock's default; Scroll is wrap={false}, written out:
// Code Connect writes nothing for a prop mapped to false.
figma.connect(CodeBlock, codeBlockUrl, {
  variant: { Overflow: "Wrap" },
  props: codeBlockProps,
  example: ({ code, copyable }) => (
    <CodeBlock code={code} copyable={copyable} label="Merged unit" />
  ),
});

figma.connect(CodeBlock, codeBlockUrl, {
  variant: { Overflow: "Scroll" },
  props: codeBlockProps,
  example: ({ code, copyable }) => (
    <CodeBlock
      code={code}
      copyable={copyable}
      label="Merged unit"
      wrap={false}
    />
  ),
});
