import React from "react";
import type { Meta, StoryObj } from "@storybook/react";
import { AIMessage } from "../AIMessage";
import { UserMessage } from "../UserMessage";
import { AIMessageList } from "./AIMessageList";

const meta = {
  id: "product-sdk-aimessagelist",
  title: "SDK/Assistant/AIMessageList",
  component: AIMessageList,
  parameters: { layout: "centered" },
} satisfies Meta<typeof AIMessageList>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {
  args: {
    className: "h-64 w-80 border border-border rounded-container",
    children: (
      <>
        <AIMessage>Hello! What are you looking for?</AIMessage>
        <UserMessage>Somewhere quiet to work.</UserMessage>
      </>
    ),
  },
};

const conversation = [
  <AIMessage key="hello">Hello! What are you looking for?</AIMessage>,
  <UserMessage key="quiet">Somewhere quiet to work.</UserMessage>,
  <AIMessage key="library">
    The library on Level 2 has desks by the windows and is quiet until 18:00.
    The café beside it is busier but has power at every table.
  </AIMessage>,
  <UserMessage key="route">How do I get there?</UserMessage>,
  <AIMessage key="lift">
    Take the lift by the north entrance to Level 2, turn left, and follow the
    signs for the library. It is about three minutes from here.
  </AIMessage>,
];

/**
 * A reader who scrolled back up the thread (decision 261), and, with `news`,
 * a reply that arrived below them since.
 */
function ScrolledUp({ news = false }: { news?: boolean }) {
  const log = React.useRef<HTMLDivElement>(null);
  const [turns, setTurns] = React.useState(conversation);
  React.useEffect(() => {
    if (log.current) log.current.scrollTop = 0;
    if (news)
      setTurns((now) => [
        ...now,
        <AIMessage key="hours">
          The library is open until 20:00 today.
        </AIMessage>,
      ]);
  }, [news]);
  // Sized by its container, as a panel sizes it: the control centres in the
  // space the list takes. A thread that scrolls takes the keyboard's focus,
  // as the site's assistant does: its turns hold nothing focusable.
  return (
    <div className="flex h-64 w-80 max-w-full flex-col">
      <AIMessageList
        className="border border-border rounded-container"
        ref={log}
        tabIndex={0}
      >
        {turns}
      </AIMessageList>
    </div>
  );
}

/**
 * Decision 261: scrolled up from the end, the thread floats "Jump to latest"
 * over its bottom — the small FloatingActionButton, neutral, with an arrow
 * down. Activated, it scrolls to the end and following resumes.
 */
export const JumpToLatest: Story = {
  render: () => <ScrolledUp />,
};

/**
 * Something new has arrived below the reader: the control carries
 * FloorSelector's dot (decision 38) and, to assistive technology, "New
 * messages below".
 */
export const JumpToLatestNewActivity: Story = {
  render: () => <ScrolledUp news />,
};

/** Right to left: the control stays centred, the dot at its top end. */
export const JumpToLatestRightToLeft: Story = {
  render: () => (
    <div dir="rtl">
      <ScrolledUp news />
    </div>
  ),
};
