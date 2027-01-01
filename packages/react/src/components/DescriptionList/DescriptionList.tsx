import React from "react";
import { cn } from "../../utils";
import { Button } from "../Button/Button";
import {
  DESCRIPTION_LIST_CLASS,
  DESCRIPTION_LIST_ITEM_CLASS,
  DESCRIPTION_LIST_LABEL_CLASS,
  DESCRIPTION_LIST_VALUE_CLASS,
  DESCRIPTION_LIST_CONTENT_CLASS,
  DESCRIPTION_LIST_ACTION_CLASS,
  DESCRIPTION_LIST_LONG_CLASS,
  DESCRIPTION_LIST_MORE_CLASS,
  watchDescriptionListWords,
  type DescriptionListLayout,
} from "../../recipes/description-list";

export type { DescriptionListLayout };

const useLayoutEffect =
  typeof window === "undefined" ? React.useEffect : React.useLayoutEffect;

export interface DescriptionListProps extends React.HTMLAttributes<HTMLDListElement> {
  /** `"stack"` (the default) or `"row"`. */
  layout?: DescriptionListLayout;
}

/**
 * A set of values each under its label, with no field chrome (GAP-221,
 * decision 199): a record's read-only view, such as MAP-619's unit for a
 * Read-Only user. A `<dl>`, each `DescriptionListItem` a `<dt>` and its
 * `<dd>`, so a screen reader hears each label with its value. Not MetaStrip,
 * which draws a few facts as tiles in a strip that scrolls sideways.
 */
const DescriptionList = React.forwardRef<
  HTMLDListElement,
  DescriptionListProps
>(({ className, layout = "stack", ...props }, ref) => (
  <dl
    ref={ref}
    data-layout={layout}
    className={cn(DESCRIPTION_LIST_CLASS, className)}
    {...props}
  />
));
DescriptionList.displayName = "DescriptionList";

export interface DescriptionListItemProps extends Omit<
  React.HTMLAttributes<HTMLDivElement>,
  "children"
> {
  /** The label, over the value: its `<dt>`. */
  label: React.ReactNode;
  /**
   * The value: words, tags (Badges or Chips) or any other part. `true` and
   * `false` are a yes or a no, written as `yesLabel` and `noLabel`.
   * `children` is the value too, where `value` is not given.
   */
  value?: React.ReactNode | boolean;
  children?: React.ReactNode;
  /**
   * A part after the value, on its line, such as an `IconButton` that
   * copies it. It is part of the `<dd>`, read after the value.
   */
  action?: React.ReactNode;
  /** The words for a `true` value: "Yes" by default. */
  yesLabel?: string;
  /** The words for a `false` value: "No" by default. */
  noLabel?: string;
  /**
   * The most lines the value shows at first, for a long one, such as a
   * record's notes (GAP-331). Where its words run past them, a link under
   * them shows the rest and folds it again; where they do not, there is
   * none. Unset, a value shows whole.
   */
  maxLines?: number;
  /** The link's words while the value is folded: "Read more" by default. */
  readMoreLabel?: string;
  /** The link's words while all of it shows: "Read less" by default. */
  readLessLabel?: string;
}

/** A value held to its first lines, and the link that shows the rest. */
function DescriptionListWords({
  children,
  maxLines,
  readLessLabel,
  readMoreLabel,
}: {
  children: React.ReactNode;
  maxLines: number;
  readLessLabel: string;
  readMoreLabel: string;
}) {
  const id = React.useId();
  const words = React.useRef<HTMLSpanElement>(null);
  const [expanded, setExpanded] = React.useState(false);
  // Held until it is read, so a long value never shows whole first.
  const [runsPast, setRunsPast] = React.useState<boolean>();
  useLayoutEffect(
    () => watchDescriptionListWords(words.current!, setRunsPast).stop,
    [children, maxLines],
  );
  return (
    <span className={DESCRIPTION_LIST_LONG_CLASS}>
      <span
        ref={words}
        id={id}
        className={DESCRIPTION_LIST_CONTENT_CLASS}
        data-clamped={!expanded && runsPast !== false ? "" : undefined}
        style={{ "--kz-lines": maxLines } as React.CSSProperties}
      >
        {children}
      </span>
      {runsPast && (
        <Button
          variant="link"
          className={DESCRIPTION_LIST_MORE_CLASS}
          aria-controls={id}
          aria-expanded={expanded}
          onClick={() => setExpanded(!expanded)}
          type="button"
        >
          {expanded ? readLessLabel : readMoreLabel}
        </Button>
      )}
    </span>
  );
}

/**
 * One label and its value (GAP-221): the label 12/16 in the muted
 * foreground over the value 14/20 in the foreground, 4 apart, with no
 * border, fill or field around them.
 */
const DescriptionListItem = React.forwardRef<
  HTMLDivElement,
  DescriptionListItemProps
>(
  (
    {
      action,
      children,
      className,
      label,
      maxLines,
      noLabel = "No",
      readLessLabel = "Read less",
      readMoreLabel = "Read more",
      value,
      yesLabel = "Yes",
      ...props
    },
    ref,
  ) => {
    const given = value === undefined ? children : value;
    const shown = given === true ? yesLabel : given === false ? noLabel : given;
    return (
      <div
        ref={ref}
        className={cn(DESCRIPTION_LIST_ITEM_CLASS, className)}
        {...props}
      >
        <dt className={DESCRIPTION_LIST_LABEL_CLASS}>{label}</dt>
        <dd className={DESCRIPTION_LIST_VALUE_CLASS}>
          {maxLines ? (
            <DescriptionListWords
              maxLines={maxLines}
              readLessLabel={readLessLabel}
              readMoreLabel={readMoreLabel}
            >
              {shown}
            </DescriptionListWords>
          ) : (
            <span className={DESCRIPTION_LIST_CONTENT_CLASS}>{shown}</span>
          )}
          {action !== undefined && action !== null && (
            <span className={DESCRIPTION_LIST_ACTION_CLASS}>{action}</span>
          )}
        </dd>
      </div>
    );
  },
);
DescriptionListItem.displayName = "DescriptionListItem";

export { DescriptionList, DescriptionListItem };
