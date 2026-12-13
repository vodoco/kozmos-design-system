import figma from "@figma/code-connect";
import { ScrollArea } from "./ScrollArea";

const scrollAreaUrl =
  "https://figma.com/design/Yj4O8p6Y9h2Sa9zJVoAiVY?node-id=655-4973";

const scrollAreaProps = {
  children: figma.slot("Content Slot"),
  orientation: figma.enum("Orientation", {
    Vertical: "vertical",
    Horizontal: "horizontal",
    Both: "both",
  }),
};

// A hidden scrollbar is ScrollArea's default; Visible is hideScrollbar={false},
// written out: Code Connect writes nothing for a prop mapped to false.
figma.connect(ScrollArea, scrollAreaUrl, {
  variant: { Scrollbar: "Hidden" },
  props: scrollAreaProps,
  example: ({ children, orientation }) => (
    <ScrollArea orientation={orientation}>{children}</ScrollArea>
  ),
});

figma.connect(ScrollArea, scrollAreaUrl, {
  variant: { Scrollbar: "Visible" },
  props: scrollAreaProps,
  example: ({ children, orientation }) => (
    <ScrollArea hideScrollbar={false} orientation={orientation}>
      {children}
    </ScrollArea>
  ),
});
