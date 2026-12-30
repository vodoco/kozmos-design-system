import type { Meta, StoryObj } from "@storybook/vue3";
import { defineComponent, h, onMounted, ref } from "vue";
import {
  KozmosAIMessage,
  KozmosAIMessageList,
  KozmosUserMessage,
} from "../../index";

/**
 * Vue's AIMessageList: the stories React's has, with the same names and
 * args, each drawn as React's story draws it, inside the
 * KozmosThemeProvider the Storybook's decorator gives every story.
 * test/parity draws each of React's in both and holds Vue's render to
 * React's.
 */
type Args = Record<string, unknown>;

const meta: Meta<Args> = {
  title: "Vue/SDK/Assistant/AIMessageList",
  component: KozmosAIMessageList,
  parameters: { layout: "centered" },
};

export default meta;
type Story = StoryObj<Args>;

const assistant = (words: string, key?: string) =>
  h(KozmosAIMessage, { key }, () => words);
const visitor = (words: string, key?: string) =>
  h(KozmosUserMessage, { key }, () => words);

export const Default: Story = {
  // React's `children`, two turns, is the default slot below.
  args: { className: "h-64 w-80 border border-border rounded-container" },
  render: ({ className, ...args }) => ({
    setup: () => () =>
      h(KozmosAIMessageList, { ...args, class: className }, () => [
        assistant("Hello! What are you looking for?"),
        visitor("Somewhere quiet to work."),
      ]),
  }),
};

/**
 * A reader who scrolled back up the thread (decision 261), and, with `news`,
 * a reply that arrived below them since.
 */
const ScrolledUp = defineComponent({
  props: { news: { type: Boolean, default: false } },
  setup(props) {
    const list = ref<{ $el: HTMLElement } | null>(null);
    const arrived = ref(false);
    onMounted(() => {
      // The list's element is its log, as React's ref is.
      if (list.value) list.value.$el.scrollTop = 0;
      if (props.news) arrived.value = true;
    });
    // Sized by its container, as a panel sizes it: the control centres in
    // the space the list takes. The product's classes draw the thread's box.
    return () =>
      h("div", { class: "flex h-64 w-80 max-w-full flex-col" }, [
        h(
          KozmosAIMessageList,
          {
            class: "border border-border rounded-container",
            ref: list as never,
          },
          () => [
            assistant("Hello! What are you looking for?", "hello"),
            visitor("Somewhere quiet to work.", "quiet"),
            assistant(
              "The library on Level 2 has desks by the windows and is quiet until 18:00. The café beside it is busier but has power at every table.",
              "library",
            ),
            visitor("How do I get there?", "route"),
            assistant(
              "Take the lift by the north entrance to Level 2, turn left, and follow the signs for the library. It is about three minutes from here.",
              "lift",
            ),
            arrived.value
              ? assistant("The library is open until 20:00 today.", "hours")
              : null,
          ],
        ),
      ]);
  },
});

/**
 * Decision 261: scrolled up from the end, the thread floats "Jump to latest"
 * over its bottom: the small KozmosFloatingActionButton, neutral, with an
 * arrow down. Activated, it scrolls to the end and following resumes.
 */
export const JumpToLatest: Story = {
  render: () => ({ setup: () => () => h(ScrolledUp) }),
};

/**
 * Something new has arrived below the reader: the control carries
 * KozmosFloorSelector's dot (decision 38) and, to assistive technology, "New
 * messages below".
 */
export const JumpToLatestNewActivity: Story = {
  render: () => ({ setup: () => () => h(ScrolledUp, { news: true }) }),
};

/** Right to left: the control stays centred, the dot at its top end. */
export const JumpToLatestRightToLeft: Story = {
  render: () => ({
    setup: () => () =>
      h("div", { dir: "rtl" }, [h(ScrolledUp, { news: true })]),
  }),
};
