import React from "react";
import {
  ChevronLeft,
  ChevronRight,
  DotsHorizontal as MoreHorizontal,
} from "@kozmos-ds/icons";
import { cn } from "../../utils";
import { type ButtonProps, buttonVariants } from "../Button/Button";
import { useKozmosAnalytics } from "../../utils/analytics";
import {
  PAGINATION_CHEVRON_CLASS,
  PAGINATION_CLASS,
  PAGINATION_CONTENT_CLASS,
  PAGINATION_ELLIPSIS_CLASS,
  PAGINATION_ELLIPSIS_ICON_CLASS,
  PAGINATION_ELLIPSIS_TEXT,
  PAGINATION_ITEM_CLASS,
  PAGINATION_NEXT_CLASS,
  PAGINATION_PREVIOUS_CLASS,
  PAGINATION_STEP_SIZE,
  paginationLinkClass,
  paginationLinkVariant,
} from "../../recipes/pagination";

type PaginationProps = React.ComponentProps<"nav"> & {
  /**
   * The navigation landmark's accessible name. "pagination" by default; a
   * product that translates passes its own.
   */
  "aria-label"?: string;
};

const Pagination = ({
  className,
  "aria-label": ariaLabel = "pagination",
  ...props
}: PaginationProps) => (
  <nav
    role="navigation"
    aria-label={ariaLabel}
    className={cn(PAGINATION_CLASS, className)}
    {...props}
  />
);
Pagination.displayName = "Pagination";

const PaginationContent = React.forwardRef<
  HTMLUListElement,
  React.ComponentProps<"ul">
>(({ className, ...props }, ref) => (
  <ul
    ref={ref}
    className={cn(PAGINATION_CONTENT_CLASS, className)}
    {...props}
  />
));
PaginationContent.displayName = "PaginationContent";

const PaginationItem = React.forwardRef<
  HTMLLIElement,
  React.ComponentProps<"li">
>(({ className, ...props }, ref) => (
  <li ref={ref} className={cn(PAGINATION_ITEM_CLASS, className)} {...props} />
));
PaginationItem.displayName = "PaginationItem";

type PaginationLinkProps = {
  isActive?: boolean;
} & Pick<ButtonProps, "size"> &
  React.ComponentProps<"a">;

const PaginationLink = ({
  className,
  isActive,
  size = "icon",
  onClick,
  ...props
}: PaginationLinkProps) => {
  const { trackEvent } = useKozmosAnalytics();
  return (
    <a
      aria-current={isActive ? "page" : undefined}
      className={cn(
        buttonVariants({ variant: paginationLinkVariant(isActive), size }),
        paginationLinkClass(isActive),
        className,
      )}
      onClick={(e) => {
        trackEvent("Pagination", "page_changed");
        onClick?.(e);
      }}
      {...props}
    />
  );
};
PaginationLink.displayName = "PaginationLink";

type PaginationPreviousProps = Omit<
  React.ComponentProps<typeof PaginationLink>,
  "size"
> & {
  /**
   * The word drawn beside the chevron. "Previous" by default; a product that
   * translates passes its own, and an `aria-label` in the same language.
   */
  label?: string;
  /**
   * The link's accessible name, which a screen reader says in place of
   * `label`. "Go to previous page" by default; a product that translates
   * passes its own, one that contains `label`'s word.
   */
  "aria-label"?: string;
};

const PaginationPrevious = ({
  className,
  label = "Previous",
  "aria-label": ariaLabel = "Go to previous page",
  ...props
}: PaginationPreviousProps) => (
  <PaginationLink
    aria-label={ariaLabel}
    className={cn(PAGINATION_PREVIOUS_CLASS, className)}
    {...props}
    // As tall as the page links at either density (decision 82): 44 in
    // touch, 32 in compact; the end keeps the default size's 16. After the
    // app's props: a step has the one size (GAP-488).
    size={PAGINATION_STEP_SIZE}
  >
    <ChevronLeft className={PAGINATION_CHEVRON_CLASS} />
    <span>{label}</span>
  </PaginationLink>
);
PaginationPrevious.displayName = "PaginationPrevious";

type PaginationNextProps = Omit<
  React.ComponentProps<typeof PaginationLink>,
  "size"
> & {
  /**
   * The word drawn beside the chevron. "Next" by default; a product that
   * translates passes its own, and an `aria-label` in the same language.
   */
  label?: string;
  /**
   * The link's accessible name, which a screen reader says in place of
   * `label`. "Go to next page" by default; a product that translates passes
   * its own, one that contains `label`'s word.
   */
  "aria-label"?: string;
};

const PaginationNext = ({
  className,
  label = "Next",
  "aria-label": ariaLabel = "Go to next page",
  ...props
}: PaginationNextProps) => (
  <PaginationLink
    aria-label={ariaLabel}
    className={cn(PAGINATION_NEXT_CLASS, className)}
    {...props}
    // As tall as the page links (decision 82); the start keeps 16.
    size={PAGINATION_STEP_SIZE}
  >
    <span>{label}</span>
    <ChevronRight className={PAGINATION_CHEVRON_CLASS} />
  </PaginationLink>
);
PaginationNext.displayName = "PaginationNext";

const PaginationEllipsis = ({
  className,
  ...props
}: React.ComponentProps<"span">) => (
  // The mark is hidden and the words are not: hidden whole, the words meant
  // for a screen reader were hidden from it too (GAP-305).
  <span className={cn(PAGINATION_ELLIPSIS_CLASS, className)} {...props}>
    <MoreHorizontal
      aria-hidden="true"
      className={PAGINATION_ELLIPSIS_ICON_CLASS}
    />
    <span className="sr-only">{PAGINATION_ELLIPSIS_TEXT}</span>
  </span>
);
PaginationEllipsis.displayName = "PaginationEllipsis";

export {
  Pagination,
  PaginationContent,
  PaginationLink,
  PaginationItem,
  PaginationPrevious,
  PaginationNext,
  PaginationEllipsis,
};
