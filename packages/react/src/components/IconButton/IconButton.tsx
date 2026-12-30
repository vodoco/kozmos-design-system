import React from "react";
import { cn } from "../../utils";
import {
  ICON_BUTTON_COUNTER_CLASS,
  iconButtonSizeClass,
  LOADING_MARK_CLASS,
} from "../../recipes/icon-button";
import { Button, type ButtonProps } from "../Button/Button";

export interface IconButtonProps extends ButtonProps {
  /**
   * A count at the button's top-end corner (GAP-197): the tours left on a
   * help button, unread notices. Drawn as a Counter in the theme fill, not a
   * Badge, which is a status (decision 93). The count is read with the
   * button's name, "Help, 3" by default, in `counterLabel`'s words when given,
   * whether the name is `aria-label`, `aria-labelledby` or the button's
   * content; the number drawn is hidden from readers, so it is not read twice.
   * Unset, no counter: pass `undefined` rather than 0 to hide it.
   */
  counter?: number;
  /**
   * What the count is read as, after the button's name: `(count) =>
   * \`${count} tours left\``, in the product's language. Defaults to the
   * number alone.
   */
  counterLabel?: (count: number) => string;
  /**
   * What stands between the button's name and its count when they are read,
   * so a screen reader pauses there: ", " by default, as English writes it;
   * a product that translates passes its own, "、" in Japanese.
   */
  counterSeparator?: string;
}

// The box is shared with Vue's KozmosCodeBlock's copy and Vue's
// KozmosIconButton, and so is the count (recipes/icon-button.ts).

const IconButton = React.forwardRef<HTMLButtonElement, IconButtonProps>(
  (
    {
      className,
      size = "icon",
      variant = "ghost",
      counter,
      counterLabel = String,
      counterSeparator = ", ",
      isLoading,
      children,
      "aria-label": label,
      "aria-labelledby": labelledBy,
      ...props
    },
    ref,
  ) => {
    const countId = React.useId();
    const said = counter === undefined ? undefined : counterLabel(counter);
    // A name from aria-labelledby wins over aria-label and the content, so
    // the hidden line joins the elements it names: the count is read there
    // too, where it was lost.
    const labelledByCount =
      said !== undefined && labelledBy
        ? `${labelledBy} ${countId}`
        : labelledBy;
    return (
      <Button
        ref={ref}
        size={size}
        variant={variant}
        isLoading={isLoading}
        aria-label={
          said && label && !labelledBy
            ? `${label}${counterSeparator}${said}`
            : label
        }
        aria-labelledby={labelledByCount}
        className={cn(
          iconButtonSizeClass(size),
          said !== undefined && "kozmos-icon-button-counted",
          className,
        )}
        {...props}
      >
        {isLoading ? (
          <span className={LOADING_MARK_CLASS}>{children}</span>
        ) : (
          children
        )}
        {said === undefined ? null : (
          <>
            {/* Counter's brand recipe at sm, without the Counter module:
                0.3 KB off every part that embeds an IconButton.
                IconButton.test.tsx holds the two equal. */}
            <span
              aria-hidden="true"
              data-slot="counter"
              className={ICON_BUTTON_COUNTER_CLASS}
            >
              {counter}
            </span>
            {/* Named by its content or by aria-labelledby, the count is
                read from here. */}
            {label && !labelledBy ? null : (
              <span
                id={countId}
                className="sr-only"
              >{`${counterSeparator}${said}`}</span>
            )}
          </>
        )}
      </Button>
    );
  },
);
IconButton.displayName = "IconButton";

export { IconButton };
