/**
 * Badge's recipe: the classes a Kozmos badge draws with, for every framework
 * that draws one. React's `Badge` and Vue's `KozmosBadge` both build their
 * element from it, so the two cannot drift. Framework-free
 * (`recipes.framework-free.test.ts`).
 */
import { cva, type VariantProps } from "class-variance-authority";

// Written out whole, for Tailwind to find.
const BADGE_ENDS = {
  default:
    "has-[>[data-slot=badge-icon]:first-child]:ps-[calc((theme(height.badge)_-_1rem)/2_-_var(--kz-badge-edge,0px))] has-[>[data-slot=badge-counter]:last-child]:pe-[calc((theme(height.badge)_-_1.25rem)/2_-_var(--kz-badge-edge,0px))]",
  sm: "has-[>[data-slot=badge-icon]:first-child]:ps-[calc((theme(height.badge-sm)_-_1rem)/2_-_var(--kz-badge-edge,0px))] has-[>[data-slot=badge-counter]:last-child]:pe-[calc((theme(height.badge-sm)_-_1.25rem)/2_-_var(--kz-badge-edge,0px))]",
  lg: "has-[>[data-slot=badge-icon]:first-child]:ps-[calc((theme(height.badge-lg)_-_1rem)/2_-_var(--kz-badge-edge,0px))] has-[>[data-slot=badge-counter]:last-child]:pe-[calc((theme(height.badge-lg)_-_1.25rem)/2_-_var(--kz-badge-edge,0px))]",
};

export const badgeVariants = cva(
  "inline-flex items-center justify-center gap-1 rounded-control text-sm font-medium focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
  {
    variants: {
      // A status, not a control (decision 93): nothing changes under the
      // pointer, so no variant has a hover state.
      variant: {
        // The theme fill and the theme foreground, the same in both themes
        // (decision 59).
        default: "bg-theme-fill text-theme-fill-foreground",
        destructive: "bg-destructive text-destructive-foreground",
        // Its edge is inside the height, so the concentric ends (below)
        // take it off their padding.
        outline: "border border-input bg-background [--kz-badge-edge:1px]",
        secondary: "bg-secondary text-secondary-foreground",
        ghost: "",
        link: "text-primary underline-offset-4",
      },
      // Chip's scale (decision 93, GAP-147): 28, 32 and 36 at touch, 20, 24
      // and 28 compact, from the density's Badge tokens. An icon Badge is
      // the default height, square.
      // A leading icon (16) and a trailing counter (20 tall) sit concentric
      // with the pill's round ends (decision 238): as far from the end as
      // from the top and bottom, (height − their height) / 2 from the outer
      // edge, at every density. The words keep the size's padding.
      size: {
        default: `h-badge px-4 ${BADGE_ENDS.default}`,
        sm: `h-badge-sm px-3 ${BADGE_ENDS.sm}`,
        lg: `h-badge-lg px-8 ${BADGE_ENDS.lg}`,
        icon: "h-badge w-badge",
      },
    },
    defaultVariants: {
      variant: "default",
      size: "default",
    },
  },
);

type BadgeVariants = VariantProps<typeof badgeVariants>;
/** The recipe's variants and sizes, as a framework's props name them. */
export type BadgeVariant = NonNullable<BadgeVariants["variant"]>;
export type BadgeSize = NonNullable<BadgeVariants["size"]>;

/** The box a Badge's icon is drawn in, hidden from assistive technology. */
export const BADGE_ICON_CLASS =
  "inline-flex h-4 w-4 shrink-0 items-center justify-center [&_svg]:h-4 [&_svg]:w-4";

/**
 * The tone of a Badge's counter: inverse on the filled variants, neutral on
 * the rest. A secondary Badge is filled too: the neutral tone is its own
 * grey in the light, where no pill showed.
 */
export function badgeCounterTone(
  variant: BadgeVariant | null | undefined,
): "inverse" | "neutral" {
  return variant === "outline" || variant === "ghost" || variant === "link"
    ? "neutral"
    : "inverse";
}

/**
 * On the default Badge, itself the theme fill, the counter inverts: the
 * theme foreground with the fill's number, in both themes, as the selected
 * level's count does (Olcay, 2026-10-07). `inverse` was the surface, black
 * in the dark.
 */
export function badgeCounterClass(
  variant: BadgeVariant | null | undefined,
): string | undefined {
  return (variant ?? "default") === "default"
    ? "bg-theme-fill-foreground text-theme-fill"
    : undefined;
}

/** Whether a Badge draws its counter: opted in, with a count, and not an icon. */
export function badgeShowsCounter(
  size: BadgeSize | null | undefined,
  showCounter: boolean | undefined,
  counter: unknown,
): boolean {
  return (
    size !== "icon" &&
    !!showCounter &&
    counter !== undefined &&
    counter !== null &&
    counter !== false
  );
}
