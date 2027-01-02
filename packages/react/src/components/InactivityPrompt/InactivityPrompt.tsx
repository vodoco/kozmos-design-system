import * as React from "react";
import {
  INACTIVITY_PROMPT_CLASS,
  INACTIVITY_PROMPT_DESCRIPTION_CLASS,
  INACTIVITY_PROMPT_HEADER_CLASS,
  inactivityDescription,
  watchInactivity,
  type InactivityReason,
} from "../../recipes/inactivity-prompt";
import { Button } from "../Button/Button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "../Dialog/Dialog";

export type { InactivityReason };

export interface InactivityPromptProps {
  /**
   * Put the screen back to its start: they pressed the button, or nobody
   * answered in time.
   */
  onStartOver: (reason: InactivityReason) => void;
  /** They are still there: the button, Escape, or a press outside. */
  onKeep?: () => void;
  /** Seconds without a touch, a key or a wheel before it asks. */
  after?: number;
  /**
   * Seconds it then waits for an answer. Twenty is the least that gives
   * everyone time to (WCAG 2.2.1).
   */
  countdown?: number;
  /** False on the start screen, where there is nothing to lose. */
  enabled?: boolean;
  title?: string;
  /** The words under the title, given the seconds left. */
  description?: (seconds: number) => string;
  keepLabel?: string;
  startOverLabel?: string;
}

/**
 * A kiosk's "Still there?": when nobody has touched the screen for a while it
 * asks, counts down, and starts over for the next person. What they typed and
 * where they were going isn't left for others to see.
 */
const InactivityPrompt: React.FC<InactivityPromptProps> = ({
  onStartOver,
  onKeep,
  after = 60,
  countdown = 20,
  enabled = true,
  title = "Still there?",
  description = inactivityDescription,
  keepLabel = "Continue",
  startOverLabel = "Start over",
}) => {
  const [asking, setAsking] = React.useState(false);
  /** Kept as it closes, so its words stay as they were. */
  const [seconds, setSeconds] = React.useState(countdown);
  const over = React.useRef(onStartOver);
  const watch = React.useRef<ReturnType<typeof watchInactivity>>();
  /** What had the focus as it asked, for who keeps the screen. */
  const before = React.useRef<HTMLElement | null>(null);
  React.useEffect(() => {
    over.current = onStartOver;
  });
  React.useEffect(() => {
    if (!enabled) return;
    const watching = watchInactivity({
      after,
      countdown,
      onLeft: (left) => {
        setAsking(left !== undefined);
        if (left !== undefined) setSeconds(left);
      },
      onOver: () => {
        before.current = null;
        over.current("timeout");
      },
    });
    watch.current = watching;
    return () => {
      watching.stop();
      setAsking(false);
    };
  }, [enabled, after, countdown]);
  const keep = () => {
    watch.current?.keep();
    onKeep?.();
  };
  /** A screen that starts over takes the focus where it wants it. */
  const startOver = () => {
    before.current = null;
    watch.current?.keep();
    onStartOver("pressed");
  };
  return (
    <Dialog
      open={asking}
      onOpenChange={(open) => {
        if (!open) keep();
      }}
    >
      <DialogContent
        showClose={false}
        className={INACTIVITY_PROMPT_CLASS}
        onOpenAutoFocus={() => {
          before.current = document.activeElement as HTMLElement | null;
        }}
        // No trigger opened it, so Dialog has nowhere to give the focus back.
        onCloseAutoFocus={() => before.current?.focus({ preventScroll: true })}
      >
        <DialogHeader className={INACTIVITY_PROMPT_HEADER_CLASS}>
          <DialogTitle>{title}</DialogTitle>
          {/* Read once, as the dialog opens: no reader hears every second. */}
          <DialogDescription className={INACTIVITY_PROMPT_DESCRIPTION_CLASS}>
            {description(seconds)}
          </DialogDescription>
        </DialogHeader>
        <DialogFooter layout="stacked">
          <Button onClick={keep}>{keepLabel}</Button>
          <Button variant="outline" emotion="neutral" onClick={startOver}>
            {startOverLabel}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
};
InactivityPrompt.displayName = "InactivityPrompt";
export { InactivityPrompt };
