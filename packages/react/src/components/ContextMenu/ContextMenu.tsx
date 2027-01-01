import { createThemePortal } from "../../theme/ThemePortal";
import React from "react";
import * as ContextMenuPrimitive from "@radix-ui/react-context-menu";
import { cn } from "../../utils";
import { useTouchClicksRef } from "../../utils/touch-clicks";
import { Check, ChevronRight, Circle } from "@kozmos-ds/icons";
import { useKozmosAnalytics } from "../../utils/analytics";
import { inertOutside } from "../../utils/modal-inert";
import {
  externalItemChildren,
  menuContentClass,
  menuIndicatorClass,
  menuIndicatorItemClass,
  menuItemClass,
  menuLabelClass,
  menuSeparatorClass,
  menuShortcutClass,
  menuSubEndClass,
  menuSubIconClass,
  menuSubTriggerClass,
  type MenuItemExternalProps,
} from "../Menu/menu-parts";
import {
  openContextMenuAt,
  opensContextMenuFromKeyboard,
} from "../../recipes/menu";
import {
  createMenuHeader,
  MENU_HEADER_CLASS,
  MENU_HEADER_POPUP,
  menuHeadedContentClass,
  menuHeadedRowsClass,
} from "../../recipes/menu-header";
import { densityPlacement } from "../../recipes/kiosk";
import { DensityContext } from "../../theme/density-context";

// A context menu (GAP-155): Menu's panel and rows, opened where it is asked
// for: a right click at the pointer, a long press on touch, and the
// keyboard's context-menu key or Shift+F10 at the focused item.

// Whether the menu is modal, as Radix's `modal` says (true unless set false),
// as Menu's is.
const ContextMenuModalContext = React.createContext(false);

const ContextMenu = ({
  modal = true,
  ...props
}: ContextMenuPrimitive.ContextMenuProps) => (
  <ContextMenuModalContext.Provider value={modal}>
    <ContextMenuPrimitive.Root modal={modal} {...props} />
  </ContextMenuModalContext.Provider>
);
ContextMenu.displayName = ContextMenuPrimitive.Root.displayName;
const ContextMenuGroup = ContextMenuPrimitive.Group;
const ContextMenuPortal = createThemePortal(ContextMenuPrimitive.Portal);
const ContextMenuSub = ContextMenuPrimitive.Sub;
const ContextMenuRadioGroup = ContextMenuPrimitive.RadioGroup;

const ContextMenuTrigger = React.forwardRef<
  React.ElementRef<typeof ContextMenuPrimitive.Trigger>,
  React.ComponentPropsWithoutRef<typeof ContextMenuPrimitive.Trigger>
>(({ onKeyDown, disabled, ...props }, ref) => (
  <ContextMenuPrimitive.Trigger
    ref={ref}
    disabled={disabled}
    onKeyDown={(event) => {
      onKeyDown?.(event);
      if (
        event.defaultPrevented ||
        disabled ||
        !opensContextMenuFromKeyboard(event)
      )
        return;
      event.preventDefault();
      // Radix opens the menu at a contextmenu event's point: the item's.
      openContextMenuAt(event.target as HTMLElement);
    }}
    {...props}
  />
));
ContextMenuTrigger.displayName = ContextMenuPrimitive.Trigger.displayName;

const ContextMenuSubTrigger = React.forwardRef<
  React.ElementRef<typeof ContextMenuPrimitive.SubTrigger>,
  React.ComponentPropsWithoutRef<typeof ContextMenuPrimitive.SubTrigger> & {
    inset?: boolean;
  }
>(({ className, inset, children, ...props }, ref) => (
  <ContextMenuPrimitive.SubTrigger
    ref={ref}
    className={cn(menuSubTriggerClass, inset && "ps-8", className)}
    {...props}
  >
    {children}
    <span className={menuSubEndClass}>
      <ChevronRight className={menuSubIconClass} />
    </span>
  </ContextMenuPrimitive.SubTrigger>
));
ContextMenuSubTrigger.displayName = ContextMenuPrimitive.SubTrigger.displayName;

const ContextMenuSubContent = React.forwardRef<
  React.ElementRef<typeof ContextMenuPrimitive.SubContent>,
  // Radix 2.3.1 takes a submenu's `align`; Reka UI's, under Vue's, holds
  // it at start, so neither Kozmos takes it (a submenu opens at its start).
  Omit<
    React.ComponentPropsWithoutRef<typeof ContextMenuPrimitive.SubContent>,
    "align"
  >
>(({ className, ...props }, ref) => (
  <ContextMenuPrimitive.SubContent
    ref={ref}
    className={cn(menuContentClass, className)}
    {...densityPlacement(props, React.useContext(DensityContext))}
  />
));
ContextMenuSubContent.displayName = ContextMenuPrimitive.SubContent.displayName;

type MenuNaming = Pick<
  React.HTMLAttributes<HTMLElement>,
  "aria-label" | "aria-labelledby"
>;

/**
 * A panel's header and, under it, the rows, which are the menu (GAP-499): a
 * field in `role="menu"` is no child a menu may have.
 */
const HeadedRows = ({
  children,
  header,
  keys,
  ...naming
}: MenuNaming & {
  children?: React.ReactNode;
  header: React.ReactNode;
  keys: ReturnType<typeof createMenuHeader>;
}) => {
  const name = naming["aria-label"];
  const named = React.useRef(name);
  const [said, setSaid] = React.useState<string>();
  React.useEffect(() => {
    if (name === named.current) return;
    named.current = name;
    setSaid(keys.says(name, document));
  }, [keys, name]);
  const keyDownCapture = (event: React.KeyboardEvent<HTMLElement>) => {
    keys.keyDownCapture(event, event.currentTarget.parentElement!);
  };
  return (
    <>
      <div
        className={MENU_HEADER_CLASS}
        onClick={keys.click}
        onFocusCapture={keys.focusCapture}
        onKeyDown={keys.keyDown}
        onKeyDownCapture={keyDownCapture}
      >
        {header}
      </div>
      <div
        role="menu"
        aria-orientation="vertical"
        className={menuHeadedRowsClass}
        onKeyDownCapture={keyDownCapture}
        {...naming}
      >
        {children}
      </div>
      <div role="status" aria-live="polite" className="sr-only">
        {said}
      </div>
    </>
  );
};

const ContextMenuContent = React.forwardRef<
  React.ElementRef<typeof ContextMenuPrimitive.Content>,
  React.ComponentPropsWithoutRef<typeof ContextMenuPrimitive.Content> & {
    portalContainer?: React.ComponentPropsWithoutRef<
      typeof ContextMenuPrimitive.Portal
    >["container"];
    /**
     * What the menu acts on, above its items: a Combobox or a Select of the
     * features under the pointer (GAP-499). It takes the focus as the menu
     * opens; the down arrow goes from it to the first item and the up arrow
     * back, and choosing in it leaves the menu open. Name the menu for the
     * one chosen with `aria-label`, "Actions for Gate A12": a screen reader
     * hears the new name once.
     */
    header?: React.ReactNode;
  }
>(({ className, portalContainer, onContextMenu, header, ...props }, ref) => {
  const modal = React.useContext(ContextMenuModalContext);
  const headed = header != null && header !== false;
  const [keys] = React.useState(createMenuHeader);
  const release = React.useRef<(() => void) | undefined>();
  const unhead = React.useRef<(() => void) | undefined>();
  const contentRef = React.useCallback(
    (node: HTMLDivElement | null) => {
      release.current?.();
      // As Menu's (GAP-193): a modal menu hides the page with aria-hidden as
      // it opens; the page is made inert with it, so nothing hidden behind
      // it stays focusable.
      release.current =
        node && modal && !props.forceMount
          ? inertOutside(node, {
              mirrorAriaHidden: true,
              keep: `[data-radix-menu-content]${headed ? `, ${MENU_HEADER_POPUP}` : ""}`,
            })
          : undefined;
      unhead.current?.();
      unhead.current = node && headed ? keys.head(node) : undefined;
      if (typeof ref === "function") ref(node);
      else if (ref) ref.current = node;
    },
    [ref, modal, props.forceMount, headed, keys],
  );
  // A tap outside heard in mobile WebKit (GAP-315).
  const touchRef = useTouchClicksRef(contentRef);
  // With a header the rows are the menu, not the panel around them both.
  const { children, "aria-label": label, "aria-labelledby": by } = props;
  const headedProps = headed && {
    role: undefined,
    asChild: false,
    "aria-label": undefined,
    "aria-labelledby": undefined,
    "aria-orientation": undefined,
    children: (
      <HeadedRows
        aria-label={label}
        aria-labelledby={by}
        header={header}
        keys={keys}
      >
        {children}
      </HeadedRows>
    ),
  };
  return (
    <ContextMenuPortal container={portalContainer}>
      <ContextMenuPrimitive.Content
        ref={touchRef}
        className={cn(
          menuContentClass,
          headed && menuHeadedContentClass,
          className,
        )}
        // Chromium on Windows fires `contextmenu` on the menu key's keyup,
        // after its keydown opened this menu and moved focus into it: the
        // browser's own menu would open on top of it. Nothing in the menu
        // asks for another.
        onContextMenu={(event) => {
          onContextMenu?.(event);
          event.preventDefault();
        }}
        {...densityPlacement(props, React.useContext(DensityContext))}
        {...headedProps}
      />
    </ContextMenuPortal>
  );
});
ContextMenuContent.displayName = ContextMenuPrimitive.Content.displayName;

const ContextMenuItem = React.forwardRef<
  React.ElementRef<typeof ContextMenuPrimitive.Item>,
  React.ComponentPropsWithoutRef<typeof ContextMenuPrimitive.Item> &
    MenuItemExternalProps & {
      inset?: boolean;
    }
>(
  (
    {
      className,
      inset,
      onSelect,
      external,
      externalLabel,
      asChild,
      children,
      ...props
    },
    ref,
  ) => {
    const { trackEvent } = useKozmosAnalytics();
    return (
      <ContextMenuPrimitive.Item
        ref={ref}
        className={cn(menuItemClass, inset && "ps-8", className)}
        onSelect={(e) => {
          trackEvent("ContextMenu", "menu_item_selected");
          onSelect?.(e);
        }}
        asChild={asChild}
        {...props}
      >
        {externalItemChildren({ external, externalLabel, asChild, children })}
      </ContextMenuPrimitive.Item>
    );
  },
);
ContextMenuItem.displayName = ContextMenuPrimitive.Item.displayName;

const ContextMenuCheckboxItem = React.forwardRef<
  React.ElementRef<typeof ContextMenuPrimitive.CheckboxItem>,
  React.ComponentPropsWithoutRef<typeof ContextMenuPrimitive.CheckboxItem>
>(({ className, children, checked, ...props }, ref) => (
  <ContextMenuPrimitive.CheckboxItem
    ref={ref}
    className={cn(menuIndicatorItemClass, className)}
    checked={checked}
    {...props}
  >
    <span className={menuIndicatorClass}>
      <ContextMenuPrimitive.ItemIndicator>
        <Check className="h-4 w-4" />
      </ContextMenuPrimitive.ItemIndicator>
    </span>
    {children}
  </ContextMenuPrimitive.CheckboxItem>
));
ContextMenuCheckboxItem.displayName =
  ContextMenuPrimitive.CheckboxItem.displayName;

const ContextMenuRadioItem = React.forwardRef<
  React.ElementRef<typeof ContextMenuPrimitive.RadioItem>,
  React.ComponentPropsWithoutRef<typeof ContextMenuPrimitive.RadioItem>
>(({ className, children, ...props }, ref) => (
  <ContextMenuPrimitive.RadioItem
    ref={ref}
    className={cn(menuIndicatorItemClass, className)}
    {...props}
  >
    <span className={menuIndicatorClass}>
      <ContextMenuPrimitive.ItemIndicator>
        <Circle className="h-2 w-2 fill-current" />
      </ContextMenuPrimitive.ItemIndicator>
    </span>
    {children}
  </ContextMenuPrimitive.RadioItem>
));
ContextMenuRadioItem.displayName = ContextMenuPrimitive.RadioItem.displayName;

const ContextMenuLabel = React.forwardRef<
  React.ElementRef<typeof ContextMenuPrimitive.Label>,
  React.ComponentPropsWithoutRef<typeof ContextMenuPrimitive.Label> & {
    inset?: boolean;
  }
>(({ className, inset, ...props }, ref) => (
  <ContextMenuPrimitive.Label
    ref={ref}
    className={cn(menuLabelClass, inset && "ps-8", className)}
    {...props}
  />
));
ContextMenuLabel.displayName = ContextMenuPrimitive.Label.displayName;

const ContextMenuSeparator = React.forwardRef<
  React.ElementRef<typeof ContextMenuPrimitive.Separator>,
  React.ComponentPropsWithoutRef<typeof ContextMenuPrimitive.Separator>
>(({ className, ...props }, ref) => (
  <ContextMenuPrimitive.Separator
    ref={ref}
    className={cn(menuSeparatorClass, className)}
    {...props}
  />
));
ContextMenuSeparator.displayName = ContextMenuPrimitive.Separator.displayName;

const ContextMenuShortcut = ({
  className,
  ...props
}: React.HTMLAttributes<HTMLSpanElement>) => (
  <span className={cn(menuShortcutClass, className)} {...props} />
);
ContextMenuShortcut.displayName = "ContextMenuShortcut";

export {
  ContextMenu,
  ContextMenuTrigger,
  ContextMenuContent,
  ContextMenuItem,
  ContextMenuCheckboxItem,
  ContextMenuRadioItem,
  ContextMenuLabel,
  ContextMenuSeparator,
  ContextMenuShortcut,
  ContextMenuGroup,
  ContextMenuPortal,
  ContextMenuSub,
  ContextMenuSubContent,
  ContextMenuSubTrigger,
  ContextMenuRadioGroup,
};
