import React from "react";
import * as ToastPrimitive from "@radix-ui/react-toast";
import { cn } from "../../utils";
import {
  AlertCircle,
  AlertTriangle,
  Check,
  InfoCircle,
  XClose,
} from "@kozmos-ds/icons";
import { DensityContext } from "../../theme/density-context";
import { ThemeProviderContext } from "../../theme/theme-context";
import { useKozmosAnalytics } from "../../utils/analytics";
import type { ToastTone } from "./toast-store";
import {
  TOAST_ACTION_CLASS,
  TOAST_CLASS,
  TOAST_CLOSE_CLASS,
  TOAST_CLOSE_HOVER_CLASS,
  TOAST_CLOSE_ICON_CLASS,
  TOAST_DESCRIPTION_CLASS,
  TOAST_ICON_CLASS,
  TOAST_TITLE_CLASS,
  TOAST_VIEWPORT_CLASS,
  TOAST_WITH_ICON_CLASS,
  toastTone,
} from "../../recipes/toast";

// Each tone's icon (recipes/toast.ts names it), in the tone's text colour.
const ICONS = { Check, InfoCircle, AlertTriangle, AlertCircle } as const;

type ToastProviderProps = Omit<
  React.ComponentPropsWithoutRef<typeof ToastPrimitive.Provider>,
  "swipeDirection" | "announcerContainer"
> & {
  /**
   * The way a toast is swiped, and leaves. Defaults to the inline end, where
   * the viewport sits: `right`, or `left` under a right-to-left ThemeProvider.
   */
  swipeDirection?: ToastPrimitive.ToastProviderProps["swipeDirection"];
  /**
   * Where each toast's announcement, a hidden status, is drawn. The
   * ThemeProvider's portal by default, in its theme, as Vue's is (GAP-302);
   * the body with no ThemeProvider. Name a box of your own to put it there.
   */
  announcerContainer?: ToastPrimitive.ToastProviderProps["announcerContainer"];
};

/**
 * Radix's provider, swiping toward the inline end unless it is told, and
 * announcing each toast in the ThemeProvider's portal, in its theme, unless
 * `announcerContainer` names another box (GAP-302). Radix's own default is
 * the body, outside every Kozmos root; with no ThemeProvider it stays there.
 */
function ToastProvider({
  swipeDirection,
  announcerContainer,
  ...props
}: ToastProviderProps) {
  const theme = React.useContext(ThemeProviderContext);
  return (
    <ToastPrimitive.Provider
      swipeDirection={
        swipeDirection ?? (theme?.dir === "rtl" ? "left" : "right")
      }
      announcerContainer={
        announcerContainer ?? theme?.portalContainer ?? undefined
      }
      {...props}
    />
  );
}

const ToastViewport = React.forwardRef<
  React.ElementRef<typeof ToastPrimitive.Viewport>,
  React.ComponentPropsWithoutRef<typeof ToastPrimitive.Viewport>
>(({ className, ...props }, ref) => (
  <ToastPrimitive.Viewport
    ref={ref}
    // The density it is asked for at, wherever it is drawn: a kiosk's list is
    // larger in the portal too.
    data-kozmos-density={React.useContext(DensityContext)}
    className={cn(TOAST_VIEWPORT_CLASS, className)}
    {...props}
  />
));
ToastViewport.displayName = ToastPrimitive.Viewport.displayName;

const Toast = React.forwardRef<
  React.ElementRef<typeof ToastPrimitive.Root>,
  React.ComponentPropsWithoutRef<typeof ToastPrimitive.Root> & {
    /**
     * toast()'s tones (GAP-167), Notice's with success. A tone draws its
     * icon at the inline start, in the tone's text colour; the surface stays
     * the background. None, or `neutral`, draws no icon. It says nothing to
     * a screen reader: `type` does that (Radix's `foreground`, assertive, or
     * `background`, polite), which the Toaster sets from the tone.
     */
    tone?: ToastTone;
  }
>(({ className, tone, children, ...props }, ref) => {
  const { trackEvent } = useKozmosAnalytics();
  // Said once as the toast appears. Radix's onOpenChange tells only of one
  // closing, and the ref keeps a second run of the effect from telling again.
  const appears = props.open ?? props.defaultOpen ?? true;
  const told = React.useRef(false);
  React.useEffect(() => {
    if (appears && !told.current) trackEvent("Toast", "toast_shown");
    told.current = appears;
  }, [appears, trackEvent]);
  const [name, ink] = toastTone(tone) ?? [];
  const Icon = name && ICONS[name];

  return (
    <ToastPrimitive.Root
      ref={ref}
      // The room for the close and the space between the words and the
      // action follow the reading direction; it leaves the way it is
      // swiped (recipes/toast.ts).
      className={cn(TOAST_CLASS, Icon && TOAST_WITH_ICON_CLASS, className)}
      data-tone={tone}
      {...props}
    >
      {Icon && (
        <Icon aria-hidden="true" className={cn(TOAST_ICON_CLASS, ink)} />
      )}
      {children}
    </ToastPrimitive.Root>
  );
});
Toast.displayName = ToastPrimitive.Root.displayName;

const ToastAction = React.forwardRef<
  React.ElementRef<typeof ToastPrimitive.Action>,
  React.ComponentPropsWithoutRef<typeof ToastPrimitive.Action>
>(({ className, ...props }, ref) => (
  <ToastPrimitive.Action
    ref={ref}
    className={cn(TOAST_ACTION_CLASS, className)}
    {...props}
  />
));
ToastAction.displayName = ToastPrimitive.Action.displayName;

/**
 * When the close button shows. `hover`, the default, is only while the toast
 * is hovered or the button has focus, where the primary input can hover (on
 * a touch screen, where nothing hovers, it shows as `always` does); `always`
 * is the whole time the toast shows, so a visitor who never hovers it still sees how to close it
 * (GAP-268). SwiftUI's and Compose's toasts have no hover: their close always
 * shows, as `always` does.
 */
type ToastCloseVisibility = "hover" | "always";

type ToastCloseProps = React.ComponentPropsWithoutRef<
  typeof ToastPrimitive.Close
> & {
  /**
   * The close button's accessible name: it shows only a cross. "Dismiss
   * notification" by default, as SwiftUI's and Compose's `closeLabel`; a
   * product that translates passes its own.
   */
  "aria-label"?: string;
  /** When it shows: `hover` (the default) or `always`. */
  visible?: ToastCloseVisibility;
};

const ToastClose = React.forwardRef<
  React.ElementRef<typeof ToastPrimitive.Close>,
  ToastCloseProps
>(
  (
    {
      className,
      "aria-label": ariaLabel = "Dismiss notification",
      visible = "hover",
      ...props
    },
    ref,
  ) => (
    <ToastPrimitive.Close
      ref={ref}
      aria-label={ariaLabel}
      // At the inline end; on a hovering device, hidden at rest unless
      // `visible` is "always" (recipes/toast.ts).
      className={cn(
        TOAST_CLOSE_CLASS,
        visible === "hover" && TOAST_CLOSE_HOVER_CLASS,
        className,
      )}
      toast-close=""
      {...props}
    >
      <XClose className={TOAST_CLOSE_ICON_CLASS} />
    </ToastPrimitive.Close>
  ),
);
ToastClose.displayName = ToastPrimitive.Close.displayName;

const ToastTitle = React.forwardRef<
  React.ElementRef<typeof ToastPrimitive.Title>,
  React.ComponentPropsWithoutRef<typeof ToastPrimitive.Title>
>(({ className, ...props }, ref) => (
  <ToastPrimitive.Title
    ref={ref}
    className={cn(TOAST_TITLE_CLASS, className)}
    {...props}
  />
));
ToastTitle.displayName = ToastPrimitive.Title.displayName;

const ToastDescription = React.forwardRef<
  React.ElementRef<typeof ToastPrimitive.Description>,
  React.ComponentPropsWithoutRef<typeof ToastPrimitive.Description>
>(({ className, ...props }, ref) => (
  <ToastPrimitive.Description
    ref={ref}
    className={cn(TOAST_DESCRIPTION_CLASS, className)}
    {...props}
  />
));
ToastDescription.displayName = ToastPrimitive.Description.displayName;

type ToastProps = React.ComponentPropsWithoutRef<typeof Toast>;
type ToastActionElement = React.ReactElement<typeof ToastAction>;

export {
  ToastProvider,
  ToastViewport,
  Toast,
  ToastTitle,
  ToastDescription,
  ToastClose,
  ToastAction,
};
export type { ToastProps, ToastActionElement, ToastCloseVisibility };
