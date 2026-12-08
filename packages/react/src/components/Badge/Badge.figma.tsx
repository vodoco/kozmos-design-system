import figma from "@figma/code-connect";
import { Badge } from "./Badge";

const badgeUrl =
  "https://figma.com/design/Yj4O8p6Y9h2Sa9zJVoAiVY?node-id=78-246";

const badgeProps = {
  variant: figma.enum("Variant", {
    Default: "default",
    Destructive: "destructive",
    Outline: "outline",
    Secondary: "secondary",
    Ghost: "ghost",
    Link: "link",
  }),
  size: figma.enum("Size", {
    Default: "default",
    Small: "sm",
    Large: "lg",
    Icon: "icon",
  }),
  children: figma.string("Label Text"),
  icon: figma.instance("Icon"),
};

// Decision 238: a Badge with its counter is its own variant, Counter=True,
// whose end sits the counter concentric with the round end.
figma.connect(Badge, badgeUrl, {
  variant: { Counter: "False" },
  props: badgeProps,
  example: ({ variant, size, children, icon }) => (
    <Badge variant={variant} size={size} icon={icon}>
      {children}
    </Badge>
  ),
});

figma.connect(Badge, badgeUrl, {
  variant: { Counter: "True" },
  props: {
    ...badgeProps,
    counter: figma.nestedProps("Counter", {
      text: figma.string("Counter Text"),
    }),
  },
  example: ({ variant, size, children, counter, icon }) => (
    <Badge
      variant={variant}
      size={size}
      counter={counter.text}
      icon={icon}
      showCounter
    >
      {children}
    </Badge>
  ),
});
