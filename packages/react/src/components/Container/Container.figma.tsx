import figma from "@figma/code-connect";
import { Container } from "./Container";

const containerUrl =
  "https://figma.com/design/Yj4O8p6Y9h2Sa9zJVoAiVY?node-id=170-1034";

const containerProps = {
  inset: figma.enum("Inset", {
    Window: "window",
    Panel: "panel",
  }),
  block: figma.enum("Block", {
    None: undefined,
    Small: "sm",
    Medium: "md",
    Large: "lg",
  }),
  children: figma.slot("Content Slot"),
};

// Centered is Container's default; not centered is centered={false},
// written out: Code Connect writes nothing for a prop mapped to false.
figma.connect(Container, containerUrl, {
  variant: { Centered: "True" },
  props: containerProps,
  example: ({ inset, block, children }) => (
    <Container inset={inset} block={block}>
      {children}
    </Container>
  ),
});

figma.connect(Container, containerUrl, {
  variant: { Centered: "False" },
  props: containerProps,
  example: ({ inset, block, children }) => (
    <Container centered={false} inset={inset} block={block}>
      {children}
    </Container>
  ),
});
