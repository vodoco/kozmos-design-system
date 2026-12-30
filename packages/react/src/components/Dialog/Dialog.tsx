import { createThemePortal } from "../../theme/ThemePortal";
import * as React from "react";
import * as DialogPrimitive from "@radix-ui/react-dialog";
import { Slottable } from "@radix-ui/react-slot";
import {
  AlertCircle,
  AlertTriangle,
  Check,
  InfoCircle,
  XClose,
} from "@kozmos-ds/icons";

import { cn } from "../../utils";
import {
  OverlayContainerContext,
  useOverlayContainer,
} from "../../theme/overlay-container";
import { useKozmosAnalytics } from "../../utils/analytics";
import {
  DIALOG_CLOSE_CLASS,
  DIALOG_CONTENT_CLASS,
  DIALOG_DESCRIPTION_CLASS,
  DIALOG_FOOTER_CLASS,
  DIALOG_MEDIA_CLASS,
  DIALOG_OVERLAY_CLASS,
  DIALOG_TITLE_MARK_CLASS,
  DIALOG_TITLE_TONE_CLASS,
  dialogContentSizeClass,
  dialogFooterLayoutClass,
  dialogHeaderClass,
  dialogTitleClass,
  dialogTone,
  dialogToneWords,
  type DialogHeaderTone,
} from "../../recipes/dialog";
import {
  MODAL_CLOSE_ICON_CLASS,
  MODAL_CLOSE_NAME_CLASS,
} from "../../recipes/drawer";

const Dialog: React.FC<
  React.ComponentPropsWithoutRef<typeof DialogPrimitive.Root>
> = ({ onOpenChange, ...props }) => {
  const { trackEvent } = useKozmosAnalytics();
  return (
    <DialogPrimitive.Root
      onOpenChange={(open) => {
        trackEvent("Dialog", open ? "dialog_opened" : "dialog_closed");
        onOpenChange?.(open);
      }}
      {...props}
    />
  );
};
Dialog.displayName = "Dialog";

const DialogTrigger = DialogPrimitive.Trigger;

const DialogPortal = createThemePortal(DialogPrimitive.Portal);

const DialogClose = DialogPrimitive.Close;

const DialogOverlay = React.forwardRef<
  React.ElementRef<typeof DialogPrimitive.Overlay>,
  React.ComponentPropsWithoutRef<typeof DialogPrimitive.Overlay>
>(({ className, ...props }, ref) => (
  <DialogPrimitive.Overlay
    ref={ref}
    className={cn(DIALOG_OVERLAY_CLASS, className)}
    {...props}
  />
));
DialogOverlay.displayName = DialogPrimitive.Overlay.displayName;

/**
 * Whether the dialog draws its close, for its title: the title keeps room for
 * the close at its end only while it is drawn (decision 245). True outside a
 * DialogContent, as the title always kept that room.
 */
const DialogCloseShownContext = React.createContext(true);

/** How large a dialog is. */
export type DialogContentSize = "default" | "full";

const DialogContent = React.forwardRef<
  React.ElementRef<typeof DialogPrimitive.Content>,
  Omit<
    React.ComponentPropsWithoutRef<typeof DialogPrimitive.Content>,
    "deferPointerDownOutside"
  > & {
    /**
     * The close's name, read by a screen reader: "Close dialog" by default,
     * as Drawer's is "Close drawer" (decision 245), on every platform.
     * Localize it here.
     */
    closeLabel?: string;
    portalContainer?: React.ComponentPropsWithoutRef<
      typeof DialogPrimitive.Portal
    >["container"];
    /**
     * `default`: at most 512 wide and as tall as its content, 16 from the
     * window's edges. `full`: the window less 16 on each side (decision 202,
     * GAP-259), for media shown large; the first child (the header) keeps its
     * height, the second takes the rest, and a footer after it keeps its own.
     */
    size?: DialogContentSize;
    /**
     * Draws the close in the corner, as DrawerContent's `showClose` does
     * (decision 245, GAP-360). True by default. False, for a dialog its own
     * buttons close (a confirmation's Cancel and Keep it): no close is drawn,
     * the title takes the full width, and Escape and a DialogClose in the
     * footer still close it.
     */
    showClose?: boolean;
  }
>(
  (
    {
      className,
      children,
      portalContainer,
      closeLabel = "Close dialog",
      size = "default",
      showClose = true,
      ...props
    },
    ref,
  ) => {
    // A Backdrop rendered inside is drawn in this content, not beside it,
    // where the modal would make it inert (OverlayContainerContext).
    const [contentRef, container] = useOverlayContainer(ref);
    return (
      <DialogPortal container={portalContainer}>
        <DialogOverlay />
        <DialogPrimitive.Content
          ref={contentRef}
          data-size={size}
          className={cn(
            DIALOG_CONTENT_CLASS,
            dialogContentSizeClass(size),
            className,
          )}
          {...props}
        >
          <OverlayContainerContext.Provider value={container}>
            <DialogCloseShownContext.Provider value={showClose}>
              {children}
            </DialogCloseShownContext.Provider>
          </OverlayContainerContext.Provider>
          {showClose ? (
            // Drawer's borderless grey close (decision 245), centred on the
            // title's first line, 44 tall, at any density (decision 82): 24
            // from the top at 44, 30 at 32.
            <DialogPrimitive.Close className={DIALOG_CLOSE_CLASS}>
              <XClose aria-hidden="true" className={MODAL_CLOSE_ICON_CLASS} />
              <span className={MODAL_CLOSE_NAME_CLASS}>{closeLabel}</span>
            </DialogPrimitive.Close>
          ) : null}
        </DialogPrimitive.Content>
      </DialogPortal>
    );
  },
);
DialogContent.displayName = DialogPrimitive.Content.displayName;

// Each status's mark (recipes/dialog.ts names it), in the status's ink.
const MARKS = { AlertCircle, AlertTriangle, Check, InfoCircle } as const;

/**
 * A status's mark and its word, for the title in its header: the title is the
 * dialog's name, so a screen reader hears the word as the dialog opens
 * (GAP-531).
 */
const DialogToneContext = React.createContext<
  { mark: keyof typeof MARKS; label: string } | undefined
>(undefined);

export type { DialogHeaderTone };

export interface DialogHeaderProps extends React.HTMLAttributes<HTMLDivElement> {
  /**
   * An illustration or a photo above the title (decision 195, GAP-214), 16
   * over it. Decorative, hidden from assistive technology, unless
   * `mediaLabel` names it.
   */
  media?: React.ReactNode;
  /** The media's name, read as one image. Without it the media is decorative. */
  mediaLabel?: string;
  /**
   * The media reaches the dialog's edges and top corners, past its padding,
   * clipped by the dialog's corner; the header must then be the dialog's
   * first child. The close keeps its place in the corner, over the media, on
   * the dialog's surface so it reads over a picture. Defaults to false:
   * inside the padding.
   */
  mediaBleed?: boolean;
  /**
   * The status the dialog is about (GAP-531): `warning` for what may be lost,
   * such as changes that are not saved, `critical` for what cannot be undone,
   * `success` and `info`. A tint of the status's colour fades out behind the
   * title, and its mark stands before it. The header is then the dialog's
   * first child, and the DialogTitle the header's own. `default`, the plain
   * header, without it.
   */
  tone?: DialogHeaderTone;
  /**
   * The status in words, read before the title as part of the dialog's name:
   * "Warning", "Critical", "Success" or "Information" by default. Localize it
   * here.
   */
  toneLabel?: string;
}

const DialogHeader = ({
  className,
  media,
  mediaLabel,
  mediaBleed = false,
  tone = "default",
  toneLabel,
  children,
  ...props
}: DialogHeaderProps) => {
  const status = dialogTone(tone);
  const mark = status?.[0];
  const label = toneLabel ?? status?.[1];
  const marked = React.useMemo(
    () => (mark && label !== undefined ? { mark, label } : undefined),
    [mark, label],
  );
  return (
    <div className={cn(dialogHeaderClass(tone), className)} {...props}>
      {media !== undefined && media !== null && media !== false ? (
        <div
          className={DIALOG_MEDIA_CLASS}
          data-bleed={mediaBleed ? "" : undefined}
          {...(mediaLabel
            ? { role: "img", "aria-label": mediaLabel }
            : { "aria-hidden": true })}
        >
          {media}
        </div>
      ) : null}
      <DialogToneContext.Provider value={marked}>
        {children}
      </DialogToneContext.Provider>
    </div>
  );
};
DialogHeader.displayName = "DialogHeader";

const DialogFooter = ({
  className,
  layout = "responsive",
  ...props
}: React.HTMLAttributes<HTMLDivElement> & {
  /** `responsive` is a row at the end, which stacks when its labels do not fit; put the main action last. `stacked` fills the width and keeps DOM, reading and visual order aligned; put the recommended action first. */
  layout?: "responsive" | "stacked";
}) => (
  <div
    data-layout={layout}
    className={cn(
      DIALOG_FOOTER_CLASS,
      dialogFooterLayoutClass(layout),
      className,
    )}
    {...props}
  />
);
DialogFooter.displayName = "DialogFooter";

const DialogTitle = React.forwardRef<
  React.ElementRef<typeof DialogPrimitive.Title>,
  React.ComponentPropsWithoutRef<typeof DialogPrimitive.Title>
>(({ className, children, ...props }, ref) => {
  // Room for the close at its end only while the close is drawn.
  const closeShown = React.useContext(DialogCloseShownContext);
  const status = React.useContext(DialogToneContext);
  const Mark = status && MARKS[status.mark];
  return (
    <DialogPrimitive.Title
      ref={ref}
      className={cn(dialogTitleClass(closeShown), className)}
      {...props}
    >
      {Mark ? (
        <Mark aria-hidden="true" className={DIALOG_TITLE_MARK_CLASS} />
      ) : null}
      {status ? (
        <span className={DIALOG_TITLE_TONE_CLASS}>
          {dialogToneWords(status.label)}
        </span>
      ) : null}
      <Slottable>{children}</Slottable>
    </DialogPrimitive.Title>
  );
});
DialogTitle.displayName = DialogPrimitive.Title.displayName;

const DialogDescription = React.forwardRef<
  React.ElementRef<typeof DialogPrimitive.Description>,
  React.ComponentPropsWithoutRef<typeof DialogPrimitive.Description>
>(({ className, ...props }, ref) => (
  <DialogPrimitive.Description
    ref={ref}
    className={cn(DIALOG_DESCRIPTION_CLASS, className)}
    {...props}
  />
));
DialogDescription.displayName = DialogPrimitive.Description.displayName;

export {
  Dialog,
  DialogPortal,
  DialogOverlay,
  DialogClose,
  DialogTrigger,
  DialogContent,
  DialogHeader,
  DialogFooter,
  DialogTitle,
  DialogDescription,
};
