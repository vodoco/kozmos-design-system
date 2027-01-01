import * as React from "react";
import { useDirection } from "@radix-ui/react-direction";
import { Check, ChevronDown } from "@kozmos-ds/icons";
import { findTreeItem, treeAncestorIds } from "../../recipes/tree";
import {
  openTreeSelect,
  opensTreeSelect,
  TREE_SELECT_CHECK_CLASS,
  TREE_SELECT_COLLISION_PADDING,
  TREE_SELECT_NATIVE_CLASS,
  TREE_SELECT_PANEL_CLASS,
  TREE_SELECT_PANEL_STYLE,
  TREE_SELECT_PATH_CLASS,
  TREE_SELECT_READ_ONLY_CLASS,
  TREE_SELECT_ROOM_STYLE,
  TREE_SELECT_ROW_END_CLASS,
  TREE_SELECT_SEPARATOR,
  treeSelectChooses,
  treeSelectPath,
  treeSelectPathDir,
  treeSelectRows,
} from "../../recipes/tree-select";
import {
  SELECT_ICON_CLASS,
  SELECT_ITEM_CHECK_SLOT_CLASS,
  SELECT_TRIGGER_CLASS,
  SELECT_TRIGGER_ERROR_CLASS,
} from "../../recipes/select";
import { cn, mergeAriaIds } from "../../utils";
import { useKozmosAnalytics } from "../../utils/analytics";
import { FieldWrapper } from "../FieldWrapper";
import { Popover, PopoverContent, PopoverTrigger } from "../Popover/Popover";
import { Tree, type TreeItem } from "../Tree/Tree";

export interface TreeSelectProps extends Omit<
  React.ButtonHTMLAttributes<HTMLButtonElement>,
  "children" | "defaultValue" | "onChange" | "type" | "value"
> {
  /**
   * The tree, as Tree's `data`. A row's icon is drawn when the item has one.
   * A `name` that is not plain text needs a `textValue`, which the path shows.
   */
  data: TreeItem[];
  /** The chosen item's `id`, or `""` for none. */
  value?: string;
  defaultValue?: string;
  /** A row was chosen: its `id`, and the item. */
  onValueChange?: (value: string, item: TreeItem) => void;
  /**
   * Only a row with no rows under it can be chosen: a press on a parent opens
   * and closes it. By default every row can be, and a parent opens by its
   * arrow.
   */
  leavesOnly?: boolean;
  /** Shown while nothing is chosen. */
  placeholder?: string;
  label?: string;
  description?: React.ReactNode;
  error?: boolean | string;
  required?: boolean;
  /** The choice can be read and not changed: the list does not open. */
  readOnly?: boolean;
  open?: boolean;
  defaultOpen?: boolean;
  onOpenChange?: (open: boolean) => void;
  wrapperClassName?: string;
}

/** A row's end: the item's meta, then the check, or its place. */
const rowEnd = (meta: TreeItem["meta"]): TreeItem["meta"] =>
  function RowEnd(context) {
    return (
      <span className={TREE_SELECT_ROW_END_CLASS}>
        {typeof meta === "function" ? meta(context) : meta}
        <span
          data-slot="tree-select-check"
          className={SELECT_ITEM_CHECK_SLOT_CLASS}
        >
          {context.selected && (
            <Check aria-hidden="true" className={TREE_SELECT_CHECK_CLASS} />
          )}
        </span>
      </span>
    );
  };

/**
 * A field that picks one item of a tree (GAP-322): Select's field, showing
 * the path to the choice, and a Tree in the panel it opens. It opens at the
 * choice, with its branch open; the arrows move through the rows, right and
 * left open and close a branch, letters find a row, Enter chooses and Escape
 * closes, with focus back on the field.
 */
const TreeSelect = React.forwardRef<HTMLButtonElement, TreeSelectProps>(
  (
    {
      className,
      data,
      value,
      defaultValue = "",
      onValueChange,
      leavesOnly = false,
      placeholder = "Select option",
      label,
      description,
      error,
      required,
      readOnly = false,
      disabled,
      open: openProp,
      defaultOpen = false,
      onOpenChange,
      wrapperClassName,
      id,
      name,
      form,
      onKeyDown,
      "aria-label": ariaLabel,
      "aria-describedby": callerDescribedBy,
      "aria-invalid": callerInvalid,
      ...props
    },
    ref,
  ) => {
    const { trackEvent } = useKozmosAnalytics();
    const ownId = React.useId();
    const fieldId = id ?? ownId;
    const treeId = `${ownId}-tree`;
    const errorId = `${ownId}-error`;
    const descriptionId = `${ownId}-description`;
    const dir = useDirection();
    const [held, setHeld] = React.useState(defaultValue);
    const chosen = value ?? held;
    const [opened, setOpened] = React.useState(defaultOpen);
    const locked = Boolean(disabled || readOnly);
    // Made disabled or read-only, it closes, and stays closed when it is free.
    if (locked && opened) setOpened(false);
    const open = !locked && (openProp ?? opened);
    const setOpen = (next: boolean) => {
      if (locked) return;
      setOpened(next);
      onOpenChange?.(next);
    };
    const field = React.useRef<HTMLButtonElement | null>(null);
    const setField = React.useCallback(
      (node: HTMLButtonElement | null) => {
        field.current = node;
        if (typeof ref === "function") ref(node);
        else if (ref) ref.current = node;
      },
      [ref],
    );
    const path = React.useMemo(
      () => treeSelectPath(data, chosen),
      [data, chosen],
    );
    const rows = React.useMemo(() => treeSelectRows(data, rowEnd), [data]);
    const settle = React.useRef<() => void>();
    React.useEffect(
      () => (open ? () => settle.current?.() : undefined),
      [open],
    );
    const choose = (chosenId: string) => {
      const item = findTreeItem(data, chosenId);
      if (!item || !treeSelectChooses(item, leavesOnly)) return;
      // The choice it has already is no change, as Select's is none.
      if (item.id !== chosen) {
        setHeld(item.id);
        trackEvent("TreeSelect", "option_selected", { value: item.id });
        onValueChange?.(item.id, item);
      }
      setOpen(false);
    };

    return (
      <FieldWrapper
        className={wrapperClassName}
        description={description}
        descriptionId={descriptionId}
        error={error}
        errorId={errorId}
        inputId={fieldId}
        label={label}
        required={required}
      >
        {/* Modal, as Select's list is. */}
        <Popover open={open} onOpenChange={setOpen} modal>
          <PopoverTrigger asChild>
            <button
              ref={setField}
              id={fieldId}
              {...props}
              type="button"
              role="combobox"
              disabled={disabled}
              aria-label={ariaLabel}
              aria-haspopup="tree"
              aria-controls={open ? treeId : undefined}
              aria-required={required || undefined}
              aria-readonly={readOnly || undefined}
              aria-invalid={!!error || callerInvalid}
              aria-describedby={mergeAriaIds(
                callerDescribedBy,
                description ? descriptionId : undefined,
                typeof error === "string" && error ? errorId : undefined,
              )}
              data-placeholder={path.length ? undefined : ""}
              className={cn(
                SELECT_TRIGGER_CLASS,
                readOnly && !disabled && TREE_SELECT_READ_ONLY_CLASS,
                !!error && SELECT_TRIGGER_ERROR_CLASS,
                className,
              )}
              onKeyDown={(event) => {
                onKeyDown?.(event);
                if (event.defaultPrevented || !opensTreeSelect(event.key))
                  return;
                event.preventDefault();
                setOpen(true);
              }}
            >
              {path.length ? (
                <bdi dir={dir} style={TREE_SELECT_ROOM_STYLE}>
                  <bdi
                    dir={treeSelectPathDir(dir)}
                    className={TREE_SELECT_PATH_CLASS}
                  >
                    <bdi dir={dir}>
                      {path.map((words, index) => (
                        <React.Fragment key={index}>
                          {index > 0 && (
                            <>
                              {" "}
                              <span aria-hidden="true">
                                {TREE_SELECT_SEPARATOR}
                              </span>{" "}
                            </>
                          )}
                          <bdi>{words}</bdi>
                        </React.Fragment>
                      ))}
                    </bdi>
                  </bdi>
                </bdi>
              ) : (
                <span>{placeholder}</span>
              )}
              <ChevronDown aria-hidden="true" className={SELECT_ICON_CLASS} />
            </button>
          </PopoverTrigger>
          <PopoverContent
            role="presentation"
            className={TREE_SELECT_PANEL_CLASS}
            align="start"
            collisionPadding={TREE_SELECT_COLLISION_PADDING}
            style={TREE_SELECT_PANEL_STYLE}
            onOpenAutoFocus={(event) => {
              event.preventDefault();
              settle.current = openTreeSelect(
                event.currentTarget as HTMLElement,
              );
            }}
          >
            <Tree
              id={treeId}
              ariaLabel={label ?? ariaLabel ?? placeholder}
              data={rows}
              density="compact"
              activationMode={leavesOnly ? "select-toggle" : "select"}
              // The tab stop it starts with, and the choice it shows.
              defaultSelectedId={chosen || undefined}
              selectedId={chosen}
              defaultExpandedIds={treeAncestorIds(data, chosen)}
              onSelectionChange={(item) => choose(item.id)}
            />
          </PopoverContent>
        </Popover>
        {name ? (
          <select
            aria-hidden="true"
            tabIndex={-1}
            name={name}
            form={form}
            required={required}
            disabled={disabled}
            className={TREE_SELECT_NATIVE_CLASS}
            onFocus={() => field.current?.focus()}
          >
            <option value={path.length ? chosen : ""}>{path.join(" ")}</option>
          </select>
        ) : null}
      </FieldWrapper>
    );
  },
);
TreeSelect.displayName = "TreeSelect";

export { TreeSelect };
