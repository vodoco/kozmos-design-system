/**
 * Alert's recipe: the classes a Kozmos alert, its title and its description
 * draw with, for every framework that draws them. React's `Alert`,
 * `AlertTitle` and `AlertDescription` and Vue's `KozmosAlert`,
 * `KozmosAlertTitle` and `KozmosAlertDescription` build their elements from
 * it; its `live` is `LIVE_ROLES` (`live-region.ts`). Framework-free
 * (`recipes.framework-free.test.ts`).
 */
import { cva, type VariantProps } from "class-variance-authority";

export const alertVariants = cva(
  // A description straight after the icon, with no title, is centred on the
  // icon by a margin of -2 above and below it: its 20 line then runs 14 to 34,
  // around the 16 icon's 16 to 32, and the alert's space is 14 above the words
  // and 14 below them. It was lifted 3 with a transform, which moves the
  // drawing but not the box, so the words had 13 above and 19 below (GAP-269).
  // Beside a title it is the icon that moves, 2 down, onto the middle of the
  // title's 20 line. The icon is 16 whatever it is given as, 8 before the
  // words: a larger one met them.
  // The icon and the room for it are at the inline start: they were left-4
  // and pl-7, so right to left the icon stayed at the left.
  "relative w-full rounded-container border p-4 [&>svg~*]:ps-6 [&>svg+div]:-my-0.5 [&>svg]:absolute [&>svg]:size-4 [&>svg]:start-4 [&>svg]:top-4 [&>svg]:text-foreground [&>svg:not(:has(+div))]:top-[1.125rem]",
  {
    variants: {
      // A status's border is its emotion at 50% in light and dark alike
      // (decision 230), as Notice's is: one token in both themes. Dark drew
      // it at full strength.
      variant: {
        default: "bg-background text-foreground",
        destructive:
          "border-destructive/50 text-destructive-text [&>svg]:text-destructive-text",
        success:
          "border-success/50 text-success-text [&>svg]:text-success-text",
        warning:
          "border-warning/50 text-warning-text [&>svg]:text-warning-text",
        info: "border-info/50 text-info-text [&>svg]:text-info-text",
      },
    },
    defaultVariants: {
      variant: "default",
    },
  },
);

/** The recipe's variants, as a framework's props name them. */
export type AlertVariant = NonNullable<
  VariantProps<typeof alertVariants>["variant"]
>;

/**
 * Whether a screen reader should interrupt for this alert, and how hard.
 *
 * `off` is no live region at all, which is right for a notice that is simply
 * part of the page — "View only. Only Dashboard admins can change these
 * settings." That is the default because it is what this component is used
 * for, and because it is what SwiftUI and Compose already do: neither native
 * Alert announces anything.
 *
 * `polite` is `role="status"`: a notice that appeared in response to something
 * the visitor did, read when the reader next pauses.
 *
 * `assertive` is `role="alert"`, which interrupts whatever is being read. Only
 * for something that has just gone wrong and cannot wait.
 */
export type AlertLiveness = "off" | "polite" | "assertive";

/**
 * The title's heading level, or `none` for a `<p>`: an alert's title labels
 * a notice, it does not open a section of the document.
 */
export type AlertTitleLevel = 2 | 3 | 4 | 5 | 6 | "none";

// `text-sm` explicitly: the reset makes every heading `font-size: inherit`,
// so without a size the title is as large as the text round the alert. It is
// Figma's 14 on 20 medium (decision 300), told from the description by weight.
export const ALERT_TITLE_CLASS = "kozmos-own-spacing mb-1 text-sm font-medium";

export const ALERT_DESCRIPTION_CLASS = "text-sm [&_p]:leading-relaxed";
