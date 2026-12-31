import figma from "@figma/code-connect";
import { Tag } from "./Tag";

const tagUrl =
  "https://figma.com/design/Yj4O8p6Y9h2Sa9zJVoAiVY?node-id=728-6184";

const tagProps = {
  variant: figma.enum("Variant", {
    Default: "default",
    Secondary: "secondary",
    Destructive: "destructive",
    Outline: "outline",
  }),
  // GAP-380: it decides the colour of every filled variant, so Figma draws it
  // on Default and Outline. None is a tag in its variant's colours.
  emotion: figma.enum("Emotion", {
    None: undefined,
    Themed: "themed",
    Neutral: "neutral",
    Success: "success",
    Danger: "danger",
    Informative: "informative",
    Alert: "alert",
  }),
  children: figma.string("Label Text"),
};

figma.connect(Tag, tagUrl, {
  variant: { Removable: "False" },
  props: tagProps,
  example: ({ children, emotion, variant }) => (
    <Tag emotion={emotion} variant={variant}>
      {children}
    </Tag>
  ),
});

figma.connect(Tag, tagUrl, {
  variant: { Removable: "True" },
  props: tagProps,
  example: ({ children, emotion, variant }) => (
    <Tag emotion={emotion} onRemove={() => {}} variant={variant}>
      {children}
    </Tag>
  ),
});
