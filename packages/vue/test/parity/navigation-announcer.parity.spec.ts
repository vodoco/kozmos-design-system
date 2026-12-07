// @vitest-environment jsdom
import { describe, expect, it } from "vitest";
import * as React from "react";
import { act } from "react";
import * as KozmosReact from "@kozmos-ds/react";
import { h, reactive } from "vue";
import {
  KozmosAnalyticsProvider,
  KozmosNavigationAnnouncer,
  KozmosThemeProvider,
  type KozmosAnalyticsEvent,
} from "../../src/index";
import {
  body,
  e,
  mountReact,
  mountVue,
  read,
  settle,
  STEPS_TIMEOUT,
  useOverlayPage,
} from "./overlays";
import { renderBoth } from "./render";

/**
 * What the stories parity check cannot draw from its args, drawn in both:
 * React's Default draws the region in an AnalyticsProvider beside the
 * message, hidden from assistive technology. Then the edges React's tests
 * cover (NavigationAnnouncer.test.tsx), mounted, since the region fills
 * after it is in the page: an assertive, atomic alert, drawn empty on the
 * server and filled once mounted; each new active message said once and
 * reported once (`A11y` `navigation_announced`), the same message not said
 * again while it stands, the region emptied when guidance stops or has no
 * message, and said again when guidance resumes. No attribute lands, in
 * either: React's takes none.
 */
const reactStory = (args: { message: string; isActive?: boolean }) =>
  e(
    KozmosReact.AnalyticsProvider,
    null,
    e(
      "div",
      {
        className:
          "rounded-control border border-border bg-background p-4 text-sm text-muted-foreground",
      },
      e(KozmosReact.NavigationAnnouncer, args),
      e("span", { "aria-hidden": "true" }, args.message),
    ),
  );
const vueStory = (args: { message: string; isActive?: boolean }) =>
  h(KozmosAnalyticsProvider, null, () => [
    h(
      "div",
      {
        class:
          "rounded-control border border-border bg-background p-4 text-sm text-muted-foreground",
      },
      [
        h(KozmosNavigationAnnouncer, args),
        h("span", { "aria-hidden": "true" }, args.message),
      ],
    ),
  ]);

describe("KozmosNavigationAnnouncer draws what React's NavigationAnnouncer draws", () => {
  useOverlayPage();

  it("Default: draws what React's story draws, and says its message once mounted", async () => {
    const args = { message: "Proceed to gate A", isActive: true };
    const server = await renderBoth({
      react: KozmosReact.ThemeProvider,
      vue: KozmosThemeProvider,
      children: [{ react: () => reactStory(args), vue: () => vueStory(args) }],
    });
    // On the server the region is empty: it fills once in the page.
    expect(server.react).toMatch(/role="alert">\n\s*<span aria-hidden/);
    expect(server.vue).toBe(server.react);
    const react = await mountReact(() => reactStory(args));
    const vue = await mountVue(() => vueStory(args));
    expect(react).toMatch(/role="alert">\n\s*"Proceed to gate A"/);
    expect(vue).toBe(react);
  });

  it(
    "says each new active message once, reports it once, and empties when guidance stops",
    { timeout: STEPS_TIMEOUT },
    async () => {
      const STEPS: { message: string; isActive?: boolean }[] = [
        { message: "Proceed to gate A" },
        { message: "Turn left at the café" },
        // The same message again: nothing new is said.
        { message: "Turn left at the café" },
        { message: "Turn left at the café", isActive: false },
        // Active again: the same message is said again.
        { message: "Turn left at the café", isActive: true },
        { message: "" },
        { message: "Arrive at gate A", isActive: true },
      ];
      const region = () => document.querySelector('[role="alert"]')!.outerHTML;

      const reactEvents: KozmosAnalyticsEvent[] = [];
      let setReact: (args: {
        message: string;
        isActive?: boolean;
      }) => void = () => {};
      function Host() {
        const [args, setArgs] = React.useState(STEPS[0]);
        setReact = setArgs;
        return e(KozmosReact.NavigationAnnouncer, args);
      }
      await mountReact(() => e(Host), reactEvents);
      const reactSeen = [region()];
      for (const step of STEPS.slice(1)) {
        await act(async () => setReact({ ...step }));
        await settle();
        reactSeen.push(region());
      }
      const reactHeard = read(reactEvents);

      const vueEvents: KozmosAnalyticsEvent[] = [];
      const args = reactive<{ message: string; isActive?: boolean }>({
        ...STEPS[0],
      });
      await mountVue(
        () =>
          h(KozmosNavigationAnnouncer, {
            message: args.message,
            isActive: args.isActive,
          }),
        vueEvents,
      );
      const vueSeen = [region()];
      for (const step of STEPS.slice(1)) {
        args.message = step.message;
        args.isActive = step.isActive;
        await settle();
        vueSeen.push(region());
      }
      expect(reactSeen[0]).toContain('aria-live="assertive"');
      expect(reactSeen[0]).toContain('aria-atomic="true"');
      expect(reactSeen[3]).toContain("></div>");
      expect(reactHeard.map((event) => event.properties)).toEqual([
        { message: "Proceed to gate A" },
        { message: "Turn left at the café" },
        { message: "Turn left at the café" },
        { message: "Arrive at gate A" },
      ]);
      expect(vueSeen).toEqual(reactSeen);
      expect(read(vueEvents)).toEqual(reactHeard);
    },
  );

  it("draws nothing for an inactive message, and takes no attributes", async () => {
    const props = {
      message: "Proceed to gate A",
      isActive: false,
      id: "kozmos-parity",
      class: "kozmos-parity",
      "data-parity": "",
    };
    const react = await mountReact(() =>
      e(KozmosReact.NavigationAnnouncer, props as never),
    );
    const vue = await mountVue(() => h(KozmosNavigationAnnouncer, props));
    expect(react).not.toContain("kozmos-parity");
    expect(react).not.toContain("Proceed");
    expect(vue).toBe(react);
    expect(body()).toBe(vue);
  });
});
