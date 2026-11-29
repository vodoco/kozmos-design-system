import type { Meta, StoryObj } from "@storybook/vue3";
import { h } from "vue";
import {
  KozmosPagination,
  KozmosPaginationContent,
  KozmosPaginationEllipsis,
  KozmosPaginationItem,
  KozmosPaginationLink,
  KozmosPaginationNext,
  KozmosPaginationPrevious,
} from "../../index";

/**
 * Vue's Pagination: the story React's has, with its name, drawn as React's
 * story draws it, from Kozmos parts only, inside the KozmosThemeProvider
 * the Storybook's decorator gives every story.
 * test/parity/pagination.parity.spec.ts draws it in both.
 */
type Args = Record<string, unknown>;

const meta: Meta<Args> = {
  title: "Vue/Core/Layout/Pagination",
  component: KozmosPagination,
};

export default meta;
type Story = StoryObj<Args>;

const item = (...children: ReturnType<typeof h>[]) =>
  h(KozmosPaginationItem, null, () => children);

export const Default: Story = {
  render: () => ({
    setup: () => () =>
      h(KozmosPagination, null, () =>
        h(KozmosPaginationContent, null, () => [
          item(h(KozmosPaginationPrevious, { href: "#" })),
          item(h(KozmosPaginationLink, { href: "#" }, () => "1")),
          item(
            h(KozmosPaginationLink, { href: "#", isActive: true }, () => "2"),
          ),
          item(h(KozmosPaginationLink, { href: "#" }, () => "3")),
          item(h(KozmosPaginationEllipsis)),
          item(h(KozmosPaginationNext, { href: "#" })),
        ]),
      ),
  }),
};
