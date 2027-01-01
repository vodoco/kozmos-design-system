import {
  defineComponent,
  h,
  onBeforeUnmount,
  onMounted,
  ref,
  watch,
  type PropType,
  type SlotsType,
} from "vue";
import {
  INACTIVITY_PROMPT_CLASS,
  INACTIVITY_PROMPT_DESCRIPTION_CLASS,
  INACTIVITY_PROMPT_HEADER_CLASS,
  inactivityDescription,
  watchInactivity,
} from "#kozmos-recipes";
import { KozmosButton } from "../Button/Button";
import {
  KozmosDialog,
  KozmosDialogContent,
  KozmosDialogDescription,
  KozmosDialogFooter,
  KozmosDialogHeader,
  KozmosDialogTitle,
} from "../Dialog/Dialog";
import type { KozmosInactivityReason } from "./types";

/**
 * Vue's counterpart of React's InactivityPrompt, a kiosk's "Still there?":
 * when nobody has touched the screen for `after` seconds it asks, counts
 * `countdown` down, and emits `startOver`, told why. The button, Escape and a
 * press outside emit `keep` and it waits again. It is KozmosDialog with the
 * shared recipe's timing (`recipes/inactivity-prompt.ts`). Turn `enabled` off
 * on the start screen, where there is nothing to lose.
 */
export const KozmosInactivityPrompt = defineComponent({
  name: "KozmosInactivityPrompt",
  props: {
    /** Seconds without a touch, a key or a wheel before it asks. */
    after: { type: Number, default: 60 },
    /** Seconds it then waits for an answer: twenty or more (WCAG 2.2.1). */
    countdown: { type: Number, default: 20 },
    /** False on the start screen. */
    enabled: { type: Boolean, default: true },
    title: { type: String, default: "Still there?" },
    /** The words under the title, given the seconds left. */
    description: {
      type: Function as PropType<(seconds: number) => string>,
      default: inactivityDescription,
    },
    keepLabel: { type: String, default: "Continue" },
    startOverLabel: { type: String, default: "Start over" },
  },
  emits: {
    /** Put the screen back to its start. */
    startOver: (_reason: KozmosInactivityReason) => true,
    /** They are still there. */
    keep: () => true,
  },
  // It takes no content: React's takes no children. `{}` is how the contract
  // reads "no slots" (read-contract.ts); a record type reads untyped.
  // eslint-disable-next-line @typescript-eslint/no-empty-object-type
  slots: Object as SlotsType<{}>,
  setup(props, { emit }) {
    const asking = ref(false);
    /** Kept as it closes, so its words stay as they were. */
    const seconds = ref(props.countdown);
    let watching: ReturnType<typeof watchInactivity> | undefined;
    /** What had the focus as it asked, for who keeps the screen. */
    let before: HTMLElement | null = null;
    const stop = () => {
      watching?.stop();
      watching = undefined;
      asking.value = false;
    };
    onMounted(() =>
      watch(
        () => [props.enabled, props.after, props.countdown] as const,
        ([enabled, after, countdown]) => {
          stop();
          if (!enabled) return;
          watching = watchInactivity({
            after,
            countdown,
            onLeft: (left) => {
              asking.value = left !== undefined;
              if (left !== undefined) seconds.value = left;
            },
            onOver: () => {
              before = null;
              emit("startOver", "timeout");
            },
          });
        },
        { immediate: true },
      ),
    );
    onBeforeUnmount(stop);
    const keep = () => {
      watching?.keep();
      emit("keep");
    };
    /** A screen that starts over takes the focus where it wants it. */
    const startOver = () => {
      before = null;
      watching?.keep();
      emit("startOver", "pressed");
    };
    return () =>
      h(
        KozmosDialog,
        {
          open: asking.value,
          "onUpdate:open": (open: boolean) => {
            if (!open) keep();
          },
        },
        () =>
          h(
            KozmosDialogContent,
            {
              showClose: false,
              class: INACTIVITY_PROMPT_CLASS,
              onOpenAutoFocus: () => {
                before = document.activeElement as HTMLElement | null;
              },
              // The dialog's own would give it back to a screen that starts
              // over too.
              onCloseAutoFocus: (event: Event) => {
                event.preventDefault();
                before?.focus({ preventScroll: true });
              },
            },
            () => [
              h(
                KozmosDialogHeader,
                { class: INACTIVITY_PROMPT_HEADER_CLASS },
                () => [
                  h(KozmosDialogTitle, () => props.title),
                  // Read once, as the dialog opens: no reader hears every
                  // second.
                  h(
                    KozmosDialogDescription,
                    { class: INACTIVITY_PROMPT_DESCRIPTION_CLASS },
                    () => props.description(seconds.value),
                  ),
                ],
              ),
              h(KozmosDialogFooter, { layout: "stacked" }, () => [
                h(KozmosButton, { onClick: keep }, () => props.keepLabel),
                h(
                  KozmosButton,
                  {
                    variant: "outline",
                    emotion: "neutral",
                    onClick: startOver,
                  },
                  () => props.startOverLabel,
                ),
              ]),
            ],
          ),
      );
  },
});
