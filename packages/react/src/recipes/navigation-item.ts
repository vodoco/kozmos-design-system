/**
 * NavigationItem's recipe: the classes a Kozmos navigation item and the
 * spans inside it draw with, and how it decides what it shows, for every
 * framework that draws one. React's `NavigationItem` and Vue's
 * `KozmosNavigationItem` build their elements from it. Framework-free
 * (`recipes.framework-free.test.ts`).
 */
import { cva, type VariantProps } from "class-variance-authority";
import { cn } from "../utils";

export const navigationItemVariants = cva(
  "group/navigation-item relative min-w-0 select-none rounded-control font-medium outline-none ring-offset-background transition-colors focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2",
  {
    variants: {
      placement: {
        top: "inline-flex items-center justify-center gap-2 whitespace-nowrap",
        side: "flex w-full items-center justify-start gap-2 text-start",
        // Decision 42: the dashboard side menu's item. It fills its rail, a
        // 96px one, and grows with its label: 16px by 8px of padding, a 24px
        // icon 6px above an 11px regular label on 14px lines, up to two (76px
        // tall, 90 with two lines). It is square, so its selected bar runs the
        // whole height of its inline end, and it rings its focus inside
        // itself, because a rail scrolls and would clip a ring drawn outside.
        // It has no compact size: `density` sizes top and side items only.
        rail: "flex w-full flex-col items-center justify-center gap-1.5 rounded-none px-2 py-4 text-center text-[11px] font-normal focus-visible:ring-inset focus-visible:ring-offset-0",
      },
      density: {
        default: "",
        compact: "",
      },
      // The assistant's place (GAP-529): its icon, and a rail's selected bar,
      // in AISearchButton's colours. All else is as the item's.
      variant: {
        default: "",
        ai: "kozmos-navigation-item-ai",
      },
      state: {
        default:
          "text-foreground hover:bg-hover-fill/70 hover:text-foreground active:bg-hover-fill",
        hover: "bg-hover-fill/70 text-foreground",
        // A named exception (contrast-contract.json's hoverFillExceptions):
        // selected keeps muted, as its theme 600 label reads 3.83:1 on the
        // dark hover fill: the owner's ruling of 9 Nov (decision 173).
        selected: "bg-muted text-primary",
        focus: "text-foreground ring-2 ring-ring ring-offset-2",
        disabled:
          "pointer-events-none cursor-not-allowed text-disabled-foreground",
      },
    },
    compoundVariants: [
      {
        placement: "top",
        density: "default",
        className: "min-h-11 px-3 py-2 text-sm",
      },
      {
        placement: "top",
        density: "compact",
        className: "min-h-11 px-2.5 py-1.5 text-sm",
      },
      {
        placement: "side",
        density: "default",
        className: "min-h-11 px-3 py-2 text-sm",
      },
      {
        placement: "side",
        density: "compact",
        className: "min-h-11 px-2.5 py-1.5 text-sm",
      },
      // A rail item at rest is the muted foreground. Selected, it is primary
      // on theme/0, the lightest theme step (the dashboard's tint, a pair the
      // contrast contract holds at 4.5:1 in both themes), with no grey fill;
      // its bar is drawn by the item itself.
      {
        placement: "rail",
        state: "default",
        className: "text-muted-foreground",
      },
      {
        placement: "rail",
        state: "selected",
        className: "bg-[var(--primitives-colors-theme-0)]",
      },
      {
        placement: "rail",
        state: "focus",
        className: "text-muted-foreground ring-inset ring-offset-0",
      },
      // At rest a rail item is already the disabled foreground's grey, so
      // disabled it is the next paler one (decision 301).
      {
        placement: "rail",
        state: "disabled",
        className: "text-[color:var(--primitives-colors-foreground-500)]",
      },
    ],
    defaultVariants: {
      placement: "side",
      density: "default",
      state: "default",
      variant: "default",
    },
  },
);

type NavigationItemVariants = VariantProps<typeof navigationItemVariants>;
/** Where an item sits: a top bar, a side list or a rail. */
export type NavigationItemPlacementValue = NonNullable<
  NavigationItemVariants["placement"]
>;
/** How roomy a top or side item is. */
export type NavigationItemDensityValue = NonNullable<
  NavigationItemVariants["density"]
>;
/** Whose place an item is: any other's, or the assistant's (GAP-529). */
export type NavigationItemVariantValue = NonNullable<
  NavigationItemVariants["variant"]
>;
/** The state an item is drawn in. */
export type NavigationItemStateValue = NonNullable<
  NavigationItemVariants["state"]
>;
/** What an item shows beside its label. */
export type NavigationItemContentValue =
  | "label"
  | "icon-label"
  | "icon-only"
  | "badge"
  | "trailing";
/** How an item draws its badge: a pill after its label, or on its icon. */
export type NavigationItemBadgeVariantValue = "pill" | "count" | "dot";

/**
 * The state an item is drawn in: disabled first, forced by `state` or by
 * the `disabled` prop, then a forced `state` (selected, then focus), then
 * `selected` and `focusVisible`, then a forced hover.
 */
export function navigationItemVisualState({
  disabled = false,
  focusVisible,
  selected,
  state,
}: {
  /** The `disabled` prop: drawn as `state="disabled"` is, over selected (GAP-303). */
  disabled?: boolean;
  focusVisible: boolean;
  selected: boolean;
  state: NavigationItemStateValue;
}): NavigationItemStateValue {
  if (state === "disabled" || disabled) return "disabled";
  if (state === "selected" || selected) return "selected";
  if (state === "focus" || focusVisible) return "focus";
  return state === "hover" ? "hover" : "default";
}

/**
 * What an item shows when its `content` is not given: trailing content, a
 * badge, an icon beside its label, or its label alone, the first it has.
 */
export function navigationItemContent(
  content: NavigationItemContentValue | undefined,
  has: { badge: boolean; icon: boolean; trailing: boolean },
): NavigationItemContentValue {
  return (
    content ??
    (has.trailing
      ? "trailing"
      : has.badge
        ? "badge"
        : has.icon
          ? "icon-label"
          : "label")
  );
}

/** The icon's box: 24 on a rail, 20 elsewhere. */
export const navigationItemIconClass = (rail: boolean) =>
  cn(
    "flex shrink-0 items-center justify-center text-current",
    rail ? "h-6 w-6" : "h-5 w-5",
  );

/**
 * The label. A rail is narrow on purpose, and truncating there loses the
 * word rather than shortening it: "Overvi…", "Wayfin…". A label wraps to two
 * lines instead, as the Cloud Dashboard wraps "SDK Configuration", and the
 * item grows to hold them. Elsewhere the row is wide and a single truncated
 * line is the right compromise.
 */
export const navigationItemLabelClass = (rail: boolean) =>
  cn(
    "min-w-0",
    rail
      ? "line-clamp-2 max-w-full text-balance leading-[14px]"
      : "flex-1 truncate",
  );

/** The badge's pill, at the row's end but on a rail. */
export const navigationItemBadgeClass = (rail: boolean) =>
  cn(
    "inline-flex shrink-0 items-center justify-center rounded-pill border border-border bg-background px-1.5 text-xs leading-5 text-foreground",
    rail ? "" : "ml-auto",
  );

/**
 * The badge on a rail item's icon (GAP-504), hung from its corner by the
 * start edge: a longer count grows away from the icon, never over it, so 3,
 * 12 and 99+ all cover the same 8 by 8 of its 24. A count is Counter's brand
 * pill at sm, written out as IconButton's is; a dot is 8. Disabled, each is
 * the grey (decision 301). Forced colours drop a fill, so owned CSS draws
 * them there (.kozmos-navigation-item-mark).
 */
export const navigationItemMarkClass = (dot: boolean, disabled: boolean) =>
  cn(
    "kozmos-navigation-item-mark pointer-events-none absolute rounded-pill",
    dot
      ? "-end-0.5 -top-0.5 h-2 w-2"
      : "-top-2.5 start-4 inline-flex h-[18px] min-w-[18px] items-center justify-center whitespace-nowrap px-[5px] text-[11px] font-semibold leading-none tabular-nums",
    dot
      ? disabled
        ? "bg-current"
        : "bg-theme-fill"
      : disabled
        ? "bg-disabled text-disabled-foreground"
        : "bg-theme-fill text-theme-fill-foreground",
  );

/**
 * What stands between an item's label and a badge on its icon when they are
 * read, so a screen reader pauses there, as IconButton's count has it.
 */
export const NAVIGATION_ITEM_MARK_SEPARATOR = ", ";

/** The trailing content, at the row's end but on a rail. */
export const navigationItemTrailingClass = (rail: boolean) =>
  cn(
    "flex shrink-0 items-center justify-center text-muted-foreground",
    rail ? "" : "ml-auto",
  );

/**
 * The selected rail item's 2px bar, down its inline end: the right in LTR,
 * the left in RTL.
 */
export const NAVIGATION_ITEM_INDICATOR_CLASS =
  "pointer-events-none absolute inset-y-0 end-0 w-0.5 bg-primary";
