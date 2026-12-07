import {
  defineComponent,
  h,
  onBeforeUnmount,
  onMounted,
  ref,
  watch,
  type SlotsType,
} from "vue";
import {
  NAVIGATION_ANNOUNCER_CLASS,
  nextNavigationAnnouncement,
} from "#kozmos-recipes";
import { useKozmosAnalytics } from "../AnalyticsProvider/AnalyticsProvider";
import { KozmosDensityScope } from "../DensityScope/DensityScope";

/**
 * Vue's counterpart of React's NavigationAnnouncer: a structurally
 * invisible assertive live region (`role="alert"`) that reads each new
 * wayfinding instruction to VoiceOver and TalkBack, without changing what
 * is drawn. It draws the `<div>` React's draws from the same recipe
 * (`recipes/navigation-announcer.ts`), under a touch KozmosDensityScope
 * (decision 89).
 *
 * The region is drawn empty, and the message goes in once it is mounted, as
 * React's effect puts it there: a region that is in the page before its
 * words change is one a screen reader hears. Each new active message is said
 * once and reported (`A11y` `navigation_announced`); the region empties when
 * guidance stops. Like React's, it takes no attributes.
 */
export const KozmosNavigationAnnouncer = defineComponent({
  name: "KozmosNavigationAnnouncer",
  inheritAttrs: false,
  props: {
    message: { type: String, required: true },
    isActive: { type: Boolean, default: true },
  },
  // It takes no content: React's takes no node. `{}` is how the contract
  // reads "no slots" (read-contract.ts); a record type reads untyped.
  // eslint-disable-next-line @typescript-eslint/no-empty-object-type
  slots: Object as SlotsType<{}>,
  setup(props) {
    const { trackEvent } = useKozmosAnalytics();
    const announcement = ref("");
    let last = "";
    const update = () => {
      const next = nextNavigationAnnouncement(
        props.message,
        props.isActive,
        last,
      );
      last = next.text;
      announcement.value = next.text;
      if (next.announce !== null)
        trackEvent("A11y", "navigation_announced", { message: next.announce });
    };
    // React fills the region in a passive effect, a task after the empty
    // region is in the page: the first fill waits a task too, so assistive
    // technology meets the region before its words, in both.
    let first: ReturnType<typeof setTimeout> | undefined;
    onMounted(() => {
      first = setTimeout(update, 0);
    });
    onBeforeUnmount(() => clearTimeout(first));
    watch(() => [props.message, props.isActive], update);
    return () =>
      h(
        KozmosDensityScope,
        { density: "touch", asChild: true },
        {
          default: () => [
            h(
              "div",
              {
                class: NAVIGATION_ANNOUNCER_CLASS,
                "aria-live": "assertive",
                "aria-atomic": "true",
                role: "alert",
              },
              announcement.value,
            ),
          ],
        },
      );
  },
});
