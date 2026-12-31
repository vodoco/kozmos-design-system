import type { Meta, StoryObj } from "@storybook/vue3";
import { h } from "vue";
import { ChevronRight, Stars01 as Stars } from "@kozmos-ds/icons/vue";
import { KozmosButton } from "../../index";

/**
 * Vue's Button: the stories React's has, with the same names, args, layouts
 * and renders, each inside the KozmosThemeProvider the Storybook's decorator
 * gives every story at the toolbar's theme and density. test/parity draws
 * each of React's in both and holds Vue's render to React's, and
 * button.parity.spec.ts holds every button to React's server render.
 */
type Args = Record<string, unknown>;

const EMOTIONS = [
  "themed",
  "neutral",
  "success",
  "danger",
  "informative",
  "alert",
] as const;

const meta: Meta<Args> = {
  title: "Vue/Core/Actions/Button",
  component: KozmosButton,
  parameters: { layout: "centered" },
  argTypes: {
    variant: {
      control: "select",
      options: [
        "default",
        "destructive",
        "outline",
        "secondary",
        "ghost",
        "link",
        "glass",
        "subtle",
        "ai",
      ],
    },
    size: { control: "select", options: ["default", "sm", "lg", "icon"] },
    emotion: { control: "select", options: [undefined, ...EMOTIONS] },
    disabled: { control: "boolean" },
    isLoading: { control: "boolean" },
  },
  // React's `children` is Vue's default slot: the story's text, never an
  // attribute of the <button>.
  render: (args) => ({
    setup: () => () => {
      const { children, ...props } = args;
      return h(KozmosButton, props, {
        default: () => (children == null ? "" : String(children)),
      });
    },
  }),
};

export default meta;
type Story = StoryObj<Args>;

export const Default: Story = {
  args: { variant: "default", children: "Button" },
};

export const Destructive: Story = {
  args: { variant: "destructive", children: "Destructive" },
};

export const Outline: Story = {
  args: { variant: "outline", children: "Outline" },
};

export const Secondary: Story = {
  args: { variant: "secondary", children: "Secondary" },
};

export const Ghost: Story = {
  args: { variant: "ghost", children: "Ghost" },
};

export const Link: Story = {
  args: { variant: "link", children: "Link" },
};

export const Glass: Story = {
  args: { variant: "glass", children: "Glass" },
};

/**
 * The subtle variant (GAP-200, decision 135): a pale theme fill, theme 0,
 * under the theme's words, theme 600, with its own token tier. Pointr
 * Cloud's "+ Add additional field" is one, the width of its form through
 * `class="w-full"`.
 */
export const Subtle: Story = {
  parameters: { layout: "padded" },
  args: { variant: "subtle", children: "+ Add additional field" },
  render: (args) => ({
    setup: () => () => {
      const { children, ...props } = args;
      return h("div", { style: { inlineSize: "360px" } }, [
        h(KozmosButton, { ...props, class: "w-full" }, () => String(children)),
      ]);
    },
  }),
};

/**
 * The subtle Button in a destructive tone (decision 139): Pointr Cloud's
 * Delete Feature and Delete Beacon, a rose fill under red words. Every
 * emotion has its own pale fill in the subtle tier.
 */
export const SubtleEmotions: Story = {
  parameters: { layout: "padded" },
  render: () => ({
    setup: () => () =>
      h(
        "div",
        { class: "flex flex-col gap-4", style: { inlineSize: "360px" } },
        [
          h(
            KozmosButton,
            { variant: "subtle", emotion: "danger", class: "w-full" },
            () => "Delete feature",
          ),
          h(
            "div",
            { class: "flex flex-wrap items-center gap-2" },
            EMOTIONS.map((emotion) =>
              h(
                KozmosButton,
                { key: emotion, variant: "subtle", emotion },
                () => emotion,
              ),
            ),
          ),
        ],
      ),
  }),
};

const stars = (size: string) => h(Stars, { class: size });

/**
 * What calls the assistant (GAP-532): the ordinary words on no fill, in an
 * edge of AISearchButton's own colours, which stands still, with the icon in
 * the same colours. The icon is any the app has, drawn in `currentColor`; the
 * app draws nothing. Every size and state is a Button's.
 */
export const AI: Story = {
  parameters: { layout: "padded" },
  render: () => ({
    setup: () => () =>
      h("div", { class: "flex flex-col gap-4" }, [
        h("div", { class: "flex flex-wrap items-center gap-3" }, [
          h(KozmosButton, { variant: "ai", size: "sm" }, () => [
            stars("h-4 w-4"),
            "Shorten",
          ]),
          h(KozmosButton, { variant: "ai" }, () => [
            stars("h-5 w-5"),
            "Summarise",
          ]),
          h(KozmosButton, { variant: "ai", size: "lg" }, () => [
            stars("h-5 w-5"),
            "Ask the assistant",
          ]),
          h(
            KozmosButton,
            { variant: "ai", size: "icon", "aria-label": "Ask the assistant" },
            () => stars("h-5 w-5"),
          ),
        ]),
        h("div", { class: "flex flex-wrap items-center gap-3" }, [
          h(KozmosButton, { variant: "ai" }, () => [
            "Write it for me",
            h(ChevronRight, { class: "h-4 w-4" }),
          ]),
          h(KozmosButton, { variant: "ai", isLoading: true }, () => [
            stars("h-5 w-5"),
            "Writing",
          ]),
          h(KozmosButton, { variant: "ai", disabled: true }, () => [
            stars("h-5 w-5"),
            "Summarise",
          ]),
        ]),
      ]),
  }),
};

export const Loading: Story = {
  args: { isLoading: true, children: "Please wait" },
};

export const Disabled: Story = {
  args: { disabled: true, children: "Disabled" },
};

/**
 * What the button means, across the weights that carry a colour. `glass` is an
 * effect rather than a weight and takes no emotion, so it is not shown here.
 */
export const Emotions: Story = {
  parameters: { layout: "padded" },
  render: () => ({
    setup: () => () =>
      h(
        "div",
        { class: "flex flex-col gap-4" },
        (["default", "outline", "ghost"] as const).map((variant) =>
          h(
            "div",
            { key: variant, class: "flex flex-wrap items-center gap-2" },
            [
              h(
                "span",
                { class: "w-20 text-xs text-muted-foreground" },
                variant,
              ),
              ...EMOTIONS.map((emotion) =>
                h(
                  KozmosButton,
                  { key: emotion, variant, emotion },
                  () => emotion,
                ),
              ),
            ],
          ),
        ),
      ),
  }),
};
