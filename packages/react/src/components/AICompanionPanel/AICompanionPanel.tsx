import React from "react";
import { IconButton } from "../IconButton/IconButton";
import { Stars01, XClose } from "@kozmos-ds/icons";
import { cn } from "../../utils";
import {
  AI_COMPANION_PANEL_ACTIONS_CLASS,
  AI_COMPANION_PANEL_BANNER_CLASS,
  AI_COMPANION_PANEL_CLASS,
  AI_COMPANION_PANEL_CLOSE_CLASS,
  AI_COMPANION_PANEL_CLOSE_ICON_SIZE,
  AI_COMPANION_PANEL_CLOSE_LOOK,
  AI_COMPANION_PANEL_HEAD_CLASS,
  AI_COMPANION_PANEL_HEADER,
  AI_COMPANION_PANEL_MARK_CLASS,
  AI_COMPANION_PANEL_MARK_ICON_CLASS,
  AI_COMPANION_PANEL_TITLE_CLASS,
  focusedElement,
  openAICompanionPanel,
} from "../../recipes/ai-companion-panel";
import { Text } from "../Text";
import { MapShellPanelFillContext } from "../AdaptiveMapShell/map-shell-panel";
import { DensityScope } from "../../theme/DensityScope";
import {
  AssistantDensityContext,
  useAssistantDensity,
} from "../../theme/assistant-density";

const useLayoutEffect =
  typeof window === "undefined" ? React.useEffect : React.useLayoutEffect;

export interface AICompanionPanelProps extends Omit<
  React.HTMLAttributes<HTMLDivElement>,
  "title"
> {
  /**
   * Whether the panel is on screen. Pass it, keep the panel mounted, and turn
   * it on when the visitor opens the panel — from AISearchButton, usually:
   * that is when it takes focus. Given as `true` from the first render, the
   * panel is on screen from the start, was opened by nobody, and leaves focus
   * where it is (decision 16). Closed, it draws nothing.
   *
   * Left out, the panel is open, and mounting it is its opening, as it was
   * before `open` existed (0.5.0): it takes focus as it mounts, and hands it
   * back as it unmounts.
   */
  open?: boolean;
  title?: React.ReactNode;
  /**
   * The heading level the title takes. It follows whatever heading sits above
   * the panel: 2 where it covers the frame, as in the SDK's sheet; deeper
   * where a product puts it inside a section. It looks the same at every
   * level — the level is the document's, not the type's.
   */
  titleLevel?: 2 | 3 | 4 | 5 | 6;
  /**
   * How large the assistant's controls are (GAP-500): the panel's, its
   * thread's and its AIInputBar's, and what they open in a portal. `touch`,
   * the SDK's 44, on any page (decision 89) unless the product asks. A
   * desktop product may ask for `compact`, or for `inherit`: the page's
   * density, or the DensityScope's it is in.
   */
  density?: "touch" | "compact" | "inherit";
  /**
   * `panel` heads it as a product's own side panel is headed (GAP-506), for
   * an assistant that takes its turn with others beside a map or a page: no
   * assistant's mark, no line under the header, and the title in a level 5
   * Heading's type on `Container`'s panel inset, so the title and the close
   * stand where the other panels' do.
   */
  headerVariant?: "default" | "panel";
  /**
   * At the header's end, before the close (GAP-501), as CardHeader has it:
   * one or two ghost IconButtons or small Buttons, New conversation say.
   * They are the panel's size, and focus reaches them before the close. A
   * long title is cut short before them; with text large for the panel they
   * stand under it.
   */
  actions?: React.ReactNode;
  onClose?: () => void;
  closeLabel?: string;
  /** The thread and its input, in that order. */
  children?: React.ReactNode;
  /** Above the thread: the Story 14 notice, an offline EmptyState. */
  banner?: React.ReactNode;
  /**
   * The panel takes focus when the visitor opens it: when `open` turns true
   * after it has mounted, or, with `open` left out, as it mounts. Called
   * first: `event.preventDefault()` keeps focus where you put it instead — in
   * the field, through AIInputBar's `inputRef`. Not called for a panel
   * mounted with `open` already true, which takes no focus, nor when a part
   * inside has already taken focus, which is left alone.
   */
  onOpenAutoFocus?: (event: Event) => void;
  /**
   * The panel closes when `open` turns false or it unmounts, and hands focus
   * back to whatever had it when it opened: AISearchButton, usually. Called
   * first: `event.preventDefault()`, then focus what should have it. Not
   * called at all when the product has already put focus somewhere outside
   * the panel — that choice stands.
   */
  onCloseAutoFocus?: (event: Event) => void;
}

/**
 * The assistant surface.
 *
 * It covers the frame and leaves the search sheet untouched beneath, as the
 * prototype sheet spec describes, so closing it returns the visitor to exactly
 * the search they left.
 *
 * `onClose` is optional on purpose. Story 18 lets a host app turn the
 * assistant off, and Story 5 AC1 says the panel must tolerate AISearchButton
 * being absent — a panel that cannot be opened from a button it does not have
 * must still be closable by whatever did open it, or by nothing at all.
 *
 * It is a region named by its title, and it moves focus in and out itself
 * (row 60). Opening left focus on the button beneath, which is focus on
 * something the visitor can no longer see; closing removed whatever held it,
 * and focus fell to the page. It moves focus in only when the visitor opens
 * it (decision 16): a panel on screen from the start takes nothing from the
 * page, which may have put focus somewhere on purpose.
 *
 * While it is open, what it covers is out of reach (GAP-93): laid over the
 * box it fills, `absolute inset-0` in its positioned container, it makes the
 * rest of that box inert, and gives it back as it closes, before it hands
 * focus back. The keyboard cannot step back out of it onto controls nobody
 * can see. Placed in flow, or over part of its box, it covers nothing. It
 * measures again whenever it or that box changes size while it is open.
 */
const AICompanionPanel = React.forwardRef<
  HTMLDivElement,
  AICompanionPanelProps
>(
  (
    {
      className,
      open: openProp,
      title = "Assistant",
      titleLevel = 2,
      density: asked = "touch",
      headerVariant = "default",
      actions,
      onClose,
      closeLabel = "Close assistant",
      banner,
      children,
      onOpenAutoFocus,
      onCloseAutoFocus,
      onKeyDown,
      "aria-label": ariaLabel,
      "aria-labelledby": ariaLabelledBy,
      ...props
    },
    ref,
  ) => {
    const density = useAssistantDensity(asked);
    const open = openProp ?? true;
    const titleId = React.useId();
    const root = React.useRef<HTMLDivElement>(null);
    // Closed, there is no panel: the handle follows `open`.
    React.useImperativeHandle(ref, () => root.current!, [open]);

    // What had focus as the panel opened, read while it renders open: once it
    // commits, a part inside may already have taken focus as it mounted. Each
    // open has its own opener, so it is read again whenever `open` turns true.
    const [shown, setShown] = React.useState(() => ({
      open,
      opener: open ? focusedElement() : null,
    }));
    if (shown.open !== open)
      setShown({ open, opener: open ? focusedElement() : null });
    const { opener } = shown;
    // Whether the panel was open when it last committed. Given `open`, it
    // starts as `open`: a panel that mounts open is one nobody opened
    // (decision 16). Without it, it starts closed: the product mounts the
    // panel to open it, as 0.5.0 documented, and the mount is the opening
    // (B1). StrictMode's second run finds it open already, and opens nothing.
    const wasOpen = React.useRef(openProp === undefined ? false : open);
    // The close comes renders after the open, so it calls the handler the
    // panel has by then, not the one it opened with.
    const closeAutoFocus = React.useRef(onCloseAutoFocus);
    // It fills its panel. Beside the map, where a shell's panel hugs its
    // content, it asks the shell for the panel's whole height, so its header
    // and input stay put and only the thread scrolls (GAP-124). A sheet fitted
    // to its content measures this root unstretched.
    const claimPanelFill = React.useContext(MapShellPanelFillContext);
    useLayoutEffect(
      () =>
        open && claimPanelFill && root.current
          ? claimPanelFill(root.current)
          : undefined,
      [open, claimPanelFill],
    );
    React.useEffect(() => {
      closeAutoFocus.current = onCloseAutoFocus;
    }, [onCloseAutoFocus]);

    // `open` changing is the panel's open and close; so is unmounting open.
    React.useEffect(() => {
      // Only `open` turning true is the visitor opening it. Mounting open is
      // not, nor is StrictMode running this again as the panel mounts.
      const opened = open && !wasOpen.current;
      wasOpen.current = open;
      const node = root.current;
      if (!open || !node) return;
      const close = openAICompanionPanel(node, {
        opened,
        opener,
        onOpen: onOpenAutoFocus,
        onClose: (event) => closeAutoFocus.current?.(event),
      });
      // StrictMode's rehearsal runs this with the panel still in the
      // document. A real close has already taken it out.
      return () => close(node.isConnected);
      // `open` alone. `onOpenAutoFocus` and the opener are read at the open;
      // the close reads its handler through the ref above.
    }, [open]);

    // A surface that covers the frame has to be dismissible from the
    // keyboard, or it is a trap for anyone not using a pointer. Bound on the
    // panel rather than the document so a host that renders two of these does
    // not close both, and skipped entirely when there is nothing to close.
    //
    // The product's own handler runs first, and an Escape already handled —
    // by it, or by a part inside that dismissed something of its own and said
    // so with preventDefault() — is left alone (R2). The product's handler
    // used to replace this one, and a handled Escape closed the panel anyway.
    const handleKeyDown = (event: React.KeyboardEvent<HTMLDivElement>) => {
      onKeyDown?.(event);
      if (!onClose || event.key !== "Escape" || event.defaultPrevented) return;
      event.stopPropagation();
      onClose();
    };

    if (!open) return null;
    const header = AI_COMPANION_PANEL_HEADER[headerVariant];
    return (
      // The SDK's geometry under any density (decision 89): a compact
      // ThemeProvider leaves the panel touch, its 44 close included, unless
      // the product asks (GAP-500). Its thread and its bar follow it.
      <AssistantDensityContext.Provider value={density}>
        <DensityScope density={density} asChild>
          <div
            aria-label={ariaLabel}
            // Named by its title, so a product that translates the title has
            // translated the region. A name the product gives it outright wins.
            aria-labelledby={
              ariaLabelledBy ?? (ariaLabel ? undefined : titleId)
            }
            className={cn(AI_COMPANION_PANEL_CLASS, className)}
            onKeyDown={handleKeyDown}
            ref={root}
            role="region"
            tabIndex={-1}
            {...props}
          >
            <div className={AI_COMPANION_PANEL_HEAD_CLASS}>
              <div className={header.class}>
                {headerVariant === "default" && (
                  <span
                    aria-hidden="true"
                    className={AI_COMPANION_PANEL_MARK_CLASS}
                  >
                    <Stars01 className={AI_COMPANION_PANEL_MARK_ICON_CLASS} />
                  </span>
                )}
                {/* A heading, so a screen reader moving by headings finds the
                assistant; it was a <p>. Text, not Heading: the size is the
                header's, whatever the level. */}
                <Text
                  as={`h${titleLevel}`}
                  className={AI_COMPANION_PANEL_TITLE_CLASS}
                  id={titleId}
                  truncate
                  {...header.title}
                >
                  {title}
                </Text>
                {actions && (
                  <div
                    className={AI_COMPANION_PANEL_ACTIONS_CLASS}
                    data-slot="ai-companion-actions"
                  >
                    {actions}
                  </div>
                )}
                {onClose && (
                  <IconButton
                    aria-label={closeLabel}
                    className={AI_COMPANION_PANEL_CLOSE_CLASS}
                    onClick={onClose}
                    type="button"
                    {...AI_COMPANION_PANEL_CLOSE_LOOK}
                  >
                    <XClose
                      aria-hidden="true"
                      size={AI_COMPANION_PANEL_CLOSE_ICON_SIZE}
                    />
                  </IconButton>
                )}
              </div>
            </div>
            {banner && (
              <div
                className={AI_COMPANION_PANEL_BANNER_CLASS}
                data-slot="ai-companion-banner"
              >
                {banner}
              </div>
            )}
            {children}
          </div>
        </DensityScope>
      </AssistantDensityContext.Provider>
    );
  },
);
AICompanionPanel.displayName = "AICompanionPanel";

export { AICompanionPanel };
