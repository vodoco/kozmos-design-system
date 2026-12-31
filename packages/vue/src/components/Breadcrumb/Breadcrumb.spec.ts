// @vitest-environment jsdom
import { expect, it } from "vitest";
import { createApp, h, nextTick, ref } from "vue";
import { KozmosBreadcrumb, KozmosBreadcrumbSeparator } from "./Breadcrumb";

/**
 * What Vue adds to React's Breadcrumb: `separator` is a slot of the trail's,
 * drawn in its separators, so it has to follow the app there.
 * breadcrumb.parity.spec.ts holds the drawing to React's.
 */
it("the trail's separator follows the app: none, a mark, another, and none again (GAP-596)", async () => {
  const mark = ref<string | null>(null);
  const app = createApp(() =>
    h(KozmosBreadcrumb, null, {
      ...(mark.value === null ? {} : { separator: () => mark.value }),
      default: () => h(KozmosBreadcrumbSeparator),
    }),
  );
  const host = document.createElement("div");
  app.mount(host);
  const drawn = async () => {
    await nextTick();
    const li = host.querySelector("li")!;
    return li.querySelector("svg") ? "a chevron" : li.textContent;
  };
  expect(await drawn()).toBe("a chevron");
  mark.value = "/";
  expect(await drawn()).toBe("/");
  mark.value = "·";
  expect(await drawn()).toBe("·");
  mark.value = null;
  expect(await drawn()).toBe("a chevron");
  expect(host.querySelector("nav")!.getAttributeNames()).toEqual([
    "aria-label",
  ]);
  app.unmount();
});
