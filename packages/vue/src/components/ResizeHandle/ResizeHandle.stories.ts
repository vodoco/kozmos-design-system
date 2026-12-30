import type { Meta, StoryObj } from "@storybook/vue3";
import { defineComponent, h, ref, useId, type PropType } from "vue";
import {
  KozmosResizeHandle,
  KozmosText,
  type KozmosResizeHandlePanelPlacement,
} from "../../index";

/**
 * Vue's ResizeHandle: the stories React's has, with the same names, each
 * inside the KozmosThemeProvider the Storybook's decorator gives every story.
 * test/parity draws each of React's in both and holds Vue's render to
 * React's.
 */
const meta: Meta<typeof KozmosResizeHandle> = {
  title: "Vue/Core/Layout/ResizeHandle",
  component: KozmosResizeHandle,
};

export default meta;
type Story = StoryObj<Record<string, unknown>>;

/** A side panel of a dashboard, beside its page, as wide as the handle says. */
const SidePanel = defineComponent({
  props: {
    collapsible: { type: Boolean, default: false },
    panelPlacement: {
      type: String as PropType<KozmosResizeHandlePanelPlacement>,
      default: "start",
    },
  },
  setup(props) {
    const id = useId();
    const width = ref(200);
    return () => {
      const panel = h(
        "div",
        {
          id,
          class: "shrink-0 overflow-hidden",
          hidden: width.value === 0,
          style: { width: `${width.value}px` },
        },
        [
          h("div", { class: "flex flex-col gap-2 p-4" }, [
            h(KozmosText, { weight: "semibold" }, () => "Assistant"),
            h(KozmosText, { size: "sm" }, () => "Ask about this building."),
          ]),
        ],
      );
      const handle = h(KozmosResizeHandle, {
        label: "Resize the assistant",
        "aria-controls": id,
        min: 160,
        max: 240,
        modelValue: width.value,
        "onUpdate:modelValue": (next: number) => {
          width.value = next;
        },
        collapsible: props.collapsible,
        panelPlacement: props.panelPlacement,
      });
      const page = h("div", { class: "min-w-0 flex-1 bg-muted p-4" }, [
        h(KozmosText, { size: "sm" }, () => "Terminal A, level 1"),
      ]);
      return h(
        "div",
        {
          class: "flex h-72 w-full overflow-hidden rounded-container border",
        },
        props.panelPlacement === "start"
          ? [panel, handle, page]
          : [page, handle, panel],
      );
    };
  },
});

/** Drag the panel's edge, or focus it and use the arrows, Home and End. */
export const Default: Story = {
  render: () => ({ setup: () => () => h(SidePanel) }),
};

/**
 * A panel that can be put away: drag it past half its least width, press the
 * handle or Enter. The same brings it back as wide as it was.
 */
export const Collapsible: Story = {
  render: () => ({ setup: () => () => h(SidePanel, { collapsible: true }) }),
};

/** A panel at the page's end: it grows as the handle moves to the start. */
export const PanelAtTheEnd: Story = {
  render: () => ({
    setup: () => () =>
      h(SidePanel, { collapsible: true, panelPlacement: "end" }),
  }),
};
