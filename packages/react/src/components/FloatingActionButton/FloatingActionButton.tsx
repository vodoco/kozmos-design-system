import React from "react";
import { Plus } from "@kozmos-ds/icons";
import { cn } from "../../utils";
import { Button, type ButtonProps } from "../Button/Button";
import {
  FLOATING_ACTION_BUTTON_PLUS_CLASS,
  floatingActionButtonClass,
} from "../../recipes/floating-action-button";
import { LOADING_MARK_CLASS } from "../../recipes/icon-button";

export interface FloatingActionButtonProps extends ButtonProps {
  placement?: "inline" | "fixed";
}

const FloatingActionButton = React.forwardRef<
  HTMLButtonElement,
  FloatingActionButtonProps
>(
  (
    {
      className,
      size = "icon",
      variant = "default",
      placement = "inline",
      isLoading,
      children,
      ...props
    },
    ref,
  ) => {
    return (
      <Button
        ref={ref}
        variant={variant}
        size={size}
        isLoading={isLoading}
        className={cn(floatingActionButtonClass(size, placement), className)}
        {...props}
      >
        {isLoading ? (
          <span className={LOADING_MARK_CLASS}>{children}</span>
        ) : (
          children || <Plus className={FLOATING_ACTION_BUTTON_PLUS_CLASS} />
        )}
      </Button>
    );
  },
);
FloatingActionButton.displayName = "FloatingActionButton";

export { FloatingActionButton };
