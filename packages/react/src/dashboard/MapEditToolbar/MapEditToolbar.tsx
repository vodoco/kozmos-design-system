import React from "react";
import { clsx } from "clsx";
import { DotsHorizontal, type KozmosIconComponent } from "@kozmos-ds/icons";
import { Surface } from "../../components/Surface/Surface";
import { ToggleButton } from "../../components/ToggleButton/ToggleButton";
import { Button } from "../../components/Button/Button";
import { Separator } from "../../components/Separator/Separator";
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from "../../components/Tooltip/Tooltip";
import {
  Menu,
  MenuCheckboxItem,
  MenuContent,
  MenuItem,
  MenuSeparator,
  MenuTrigger,
} from "../../components/Menu/Menu";
import {
  MAP_EDIT_TOOLBAR_MORE as MORE,
  mapEditToolbarCount,
  mapEditToolbarExplained as explained,
  mapEditToolbarFind,
  mapEditToolbarHeld,
  mapEditToolbarHint,
  mapEditToolbarMove,
  mapEditToolbarSignature,
  mapEditToolbarSplit,
  mapEditToolbarStops,
  mapEditToolbarTabStop,
  mapEditToolbarWidths,
} from "../recipes/map-edit-toolbar";

/** What a tool or an action shows and says. */
interface MapEditToolbarControl {
  /** The product's id for it: what `value`, `onValueChange` and `onAction` carry. */
  id: string;
  /** The words under the icon, and its accessible name. */
  label: string;
  /** A named export of `@kozmos-ds/icons` (decision 121), drawn at 24. */
  icon: KozmosIconComponent;
  /**
   * Unavailable now. As every Kozmos button, a disabled item is skipped by
   * the keyboard and the pointer. It is drawn as Pointr Cloud draws it, its
   * words and icon lighter (foreground 500, still 3:1) with no fill: the toolbar is decision
   * 197's exception to the disabled fill (decision 226).
   */
  disabled?: boolean;
  /**
   * Why a disabled item is unavailable ("Select two areas to merge them"),
   * decision 217 (GAP-284). With it, the disabled item stays in the arrow-key
   * order and under the pointer, says so with `aria-disabled` rather than
   * `disabled`, does nothing when pressed, and shows the reason as its
   * tooltip and accessible description. It is drawn as any disabled item
   * (decision 226). Without it a disabled item is skipped and shows
   * nothing. Read only with `disabled`; in the More menu it is a disabled
   * entry, as any.
   */
  disabledReason?: string;
  /**
   * More than the label says, shown on hover and keyboard focus ("Double
   * click to finish drawing"). Leave it unset where it would repeat the
   * label: the label is always drawn. A disabled item shows none; one with
   * a `disabledReason` shows the reason instead.
   */
  tooltip?: string;
}

/**
 * A tool: a mode the map is in while it is chosen (Polygon, Adjust, Split).
 * One tool at most is chosen at a time; it is a ToggleButton, pressed.
 */
export interface MapEditToolbarTool extends MapEditToolbarControl {
  type: "tool";
}

/** An action: done once when pressed (Undo, Clear, Straighten). */
export interface MapEditToolbarAction extends MapEditToolbarControl {
  type: "action";
}

/** A line between two groups of items. */
export interface MapEditToolbarDivider {
  type: "divider";
}

export type MapEditToolbarItem =
  | MapEditToolbarTool
  | MapEditToolbarAction
  | MapEditToolbarDivider;

export interface MapEditToolbarProps extends Omit<
  React.HTMLAttributes<HTMLDivElement>,
  "defaultValue" | "onChange" | "children"
> {
  /** The toolbar's accessible name ("Geometry tools"). */
  label: string;
  /**
   * The items, in reading order: tools, actions and dividers. The product
   * decides which show in each mode; the toolbar draws them.
   */
  items: MapEditToolbarItem[];
  /** The chosen tool's id, or null for none. Controlled. */
  value?: string | null;
  /** The tool chosen at first, uncontrolled. */
  defaultValue?: string | null;
  /**
   * A tool was pressed: its id, or null when the chosen tool was pressed
   * again and let go. A controlled toolbar that must always have a tool
   * keeps its value.
   */
  onValueChange?: (value: string | null) => void;
  /** An action was pressed: its id. */
  onAction?: (id: string) => void;
  /**
   * Drawn in the card before the items, outside their arrow-key order: the
   * GeoJSON field of Cloud's JSON mode. Give it a label of its own.
   */
  field?: React.ReactNode;
  /** The overflow menu's button's label. */
  moreLabel?: string;
  /**
   * The id of one item whose tooltip is shown open, with no pointer or focus
   * on it (GAP-328): its `disabledReason` while it is disabled, else its
   * `tooltip`. For a reason that is needed at once, as after a press.
   * Escape puts it away until another id is given. An item with neither, or
   * one in the More menu, shows nothing.
   */
  openTooltip?: string | null;
}

/**
 * One item of a toolbar, as a ref, for a TourStep's `target` or `anchor` or a
 * Backdrop's `target` to point at (GAP-328), with no looking in the page:
 * `target={mapEditToolbarItem(toolbar, "merge")}`, where `toolbar` is the ref
 * given to the MapEditToolbar. It is read as the toolbar stands: while the
 * item is in the More menu it is the More button, and with no such item it is
 * nothing.
 */
export function mapEditToolbarItem(
  toolbar: React.RefObject<Element | null>,
  id: string,
): React.RefObject<HTMLElement> {
  return {
    get current() {
      return mapEditToolbarFind(toolbar.current, id);
    },
  };
}

/** An item and its tooltip: on hover and focus, or held open (GAP-328). */
function ItemTooltip({
  held,
  hint,
  children,
}: {
  held: boolean;
  hint: React.ReactNode;
  children: React.ReactElement;
}) {
  const [open, setOpen] = React.useState(false);
  const [away, setAway] = React.useState(false);
  React.useEffect(() => setAway(false), [held]);
  return (
    <Tooltip open={open || (held && !away)} onOpenChange={setOpen}>
      <TooltipTrigger asChild>{children}</TooltipTrigger>
      <TooltipContent onEscapeKeyDown={() => setAway(true)}>
        {hint}
      </TooltipContent>
    </Tooltip>
  );
}

// Layout effects measure before the frame paints; on a server there is no
// frame, and React 18 warns on each one it meets.
const useLayoutEffect =
  typeof window === "undefined" ? React.useEffect : React.useLayoutEffect;

/**
 * Pointr Cloud's map edit toolbar (CLOUD-UI-005): the one part behind its
 * seven geometry toolbars. A card on the map (radius 16, padding 6 and 8,
 * 60 tall) of 56 × 48 items, each a 24 icon over an 11/14 label: tools,
 * ToggleButtons with one at most pressed (decision 151), actions, and
 * dividers. The product decides which items each mode shows.
 *
 * It is one tab stop (role="toolbar"): the arrow keys move between its
 * items in the writing direction, and Home and End go to the first and the
 * last. On a map too narrow for it, the items that do not fit go, from the
 * end, into a More menu, never off-screen.
 *
 * A Dashboard module (decision 183): import it from
 * `@kozmos-ds/react/dashboard`, with `@kozmos-ds/react/dashboard.css` after
 * the package's style.css.
 */
const MapEditToolbar = React.forwardRef<HTMLDivElement, MapEditToolbarProps>(
  (
    {
      className,
      label,
      items,
      value: valueProp,
      defaultValue = null,
      onValueChange,
      onAction,
      field,
      moreLabel = "More",
      openTooltip,
      ...props
    },
    ref,
  ) => {
    const [uncontrolled, setUncontrolled] = React.useState<string | null>(
      defaultValue,
    );
    const value = valueProp !== undefined ? valueProp : uncontrolled;
    const choose = (id: string, pressed: boolean) => {
      const next = pressed ? id : null;
      if (valueProp === undefined) setUncontrolled(next);
      onValueChange?.(next);
    };

    // --- Overflow -------------------------------------------------------
    const frame = React.useRef<HTMLDivElement>(null);
    const card = React.useRef<HTMLDivElement | null>(null);
    const strip = React.useRef<HTMLDivElement>(null);
    const fieldBox = React.useRef<HTMLDivElement>(null);
    const [shown, setShown] = React.useState(items.length);
    // Each item's width, read while every item is drawn: the items are a
    // fixed size, so a narrower map needs no new reading.
    const widths = React.useRef<number[] | null>(null);

    const signature = mapEditToolbarSignature(items);
    const latest = React.useRef(items);
    latest.current = items;

    const fit = React.useCallback(() => {
      const box = frame.current;
      const row = strip.current;
      if (!box || !card.current || !row || !widths.current) return;
      setShown(
        mapEditToolbarCount(latest.current, widths.current, {
          frame: box,
          card: card.current,
          row,
          field: fieldBox.current,
        }),
      );
    }, []);

    // New items: draw them all, read their widths before the frame paints,
    // then fit.
    useLayoutEffect(() => {
      widths.current = null;
      setShown(latest.current.length);
    }, [signature]);
    useLayoutEffect(() => {
      const row = strip.current;
      if (widths.current || !row || shown !== items.length) return;
      widths.current = mapEditToolbarWidths(row, items.length);
      fit();
    });
    // The field takes room from the items, which measure nothing of their own:
    // they are fitted again as it appears or goes, before the frame paints,
    // and as it or the map changes size (GAP-576).
    const hasField = Boolean(field);
    useLayoutEffect(() => {
      fit();
      const box = frame.current;
      if (!box || typeof ResizeObserver === "undefined") return;
      const observer = new ResizeObserver(() => fit());
      observer.observe(box);
      if (fieldBox.current) observer.observe(fieldBox.current);
      return () => observer.disconnect();
    }, [fit, hasField]);

    const { visible, hidden, overflowing } = mapEditToolbarSplit(items, shown);

    // --- Roving focus ---------------------------------------------------
    const stops = mapEditToolbarStops(visible, overflowing);
    const [focusId, setFocusId] = React.useState<string | null>(null);
    const tabStop = mapEditToolbarTabStop(stops, focusId, value);
    const nodes = React.useRef(new Map<string, HTMLElement>());
    const hintId = React.useId();
    const register = (id: string) => (node: HTMLElement | null) => {
      if (node) nodes.current.set(id, node);
      else nodes.current.delete(id);
    };

    const onKeyDown = (event: React.KeyboardEvent<HTMLDivElement>) => {
      const current = stops.find(
        (id) => nodes.current.get(id) === event.target,
      );
      if (current === undefined) return;
      const next = mapEditToolbarMove(event.key, stops, current, strip.current);
      if (next === null) return;
      event.preventDefault();
      setFocusId(next);
      nodes.current.get(next)?.focus();
    };

    const control = (item: MapEditToolbarTool | MapEditToolbarAction) => {
      const Glyph = item.icon;
      const inert = explained(item);
      const hint = mapEditToolbarHint(item);
      const described = Boolean(hint);
      const content = (
        <>
          <Glyph
            aria-hidden="true"
            focusable="false"
            width={24}
            height={24}
            className="kozmos-map-edit-toolbar-icon"
          />
          <span className="kozmos-map-edit-toolbar-label">{item.label}</span>
          {described ? (
            // The tooltip's words, always the button's description: Radix
            // describes a trigger by its tooltip only while it is open.
            // Hidden, so no part of the name or the layout.
            <span id={`${hintId}-${item.id}`} hidden>
              {hint}
            </span>
          ) : null}
        </>
      );
      const shared = {
        ref: register(item.id),
        className: "kozmos-map-edit-toolbar-item",
        // With a reason it stays focusable: unavailable, said, not removed.
        disabled: item.disabled && !inert,
        "aria-disabled": inert ? ("true" as const) : undefined,
        tabIndex: tabStop === item.id ? 0 : -1,
        onFocus: () => setFocusId(item.id),
        "data-item": item.id,
        "aria-describedby": described ? `${hintId}-${item.id}` : undefined,
      };
      const button =
        item.type === "tool" ? (
          <ToggleButton
            {...shared}
            pressed={value === item.id}
            onPressedChange={(pressed) => {
              if (!inert) choose(item.id, pressed);
            }}
          >
            {content}
          </ToggleButton>
        ) : (
          <Button
            {...shared}
            variant="ghost"
            onClick={() => {
              if (!inert) onAction?.(item.id);
            }}
          >
            {content}
          </Button>
        );
      if (!described) return button;
      // The button is the trigger: a pressed tool's look reads aria-pressed,
      // which the trigger's data-state leaves alone (GAP-261).
      return (
        <ItemTooltip held={openTooltip === item.id} hint={hint}>
          {button}
        </ItemTooltip>
      );
    };

    return (
      <div ref={frame} className="kozmos-map-edit-toolbar-frame">
        <TooltipProvider>
          <Surface
            ref={(node) => {
              card.current = node;
              if (typeof ref === "function") ref(node);
              else if (ref) ref.current = node;
            }}
            role="toolbar"
            aria-label={label}
            aria-orientation="horizontal"
            className={clsx("kozmos-map-edit-toolbar", className)}
            {...props}
          >
            {hasField ? (
              <div ref={fieldBox} className="kozmos-map-edit-toolbar-field">
                {field}
              </div>
            ) : null}
            <div
              ref={strip}
              className="kozmos-map-edit-toolbar-items"
              onKeyDown={onKeyDown}
            >
              {visible.map((item, index) =>
                item.type === "divider" ? (
                  <Separator
                    key={`divider-${index}`}
                    orientation="vertical"
                    className="kozmos-map-edit-toolbar-divider"
                  />
                ) : (
                  <React.Fragment key={item.id}>{control(item)}</React.Fragment>
                ),
              )}
              {overflowing ? (
                <Menu>
                  <MenuTrigger asChild>
                    <Button
                      ref={register(MORE)}
                      variant="ghost"
                      className="kozmos-map-edit-toolbar-item"
                      tabIndex={tabStop === MORE ? 0 : -1}
                      onFocus={() => setFocusId(MORE)}
                      data-item="more"
                      data-items={mapEditToolbarHeld(hidden)}
                    >
                      <DotsHorizontal
                        aria-hidden="true"
                        focusable="false"
                        width={24}
                        height={24}
                        className="kozmos-map-edit-toolbar-icon"
                      />
                      <span className="kozmos-map-edit-toolbar-label">
                        {moreLabel}
                      </span>
                    </Button>
                  </MenuTrigger>
                  <MenuContent align="end" side="top">
                    {hidden.map((item, index) => {
                      if (item.type === "divider")
                        return <MenuSeparator key={`divider-${index}`} />;
                      const Glyph = item.icon;
                      const words = (
                        <>
                          <Glyph
                            aria-hidden="true"
                            focusable="false"
                            width={16}
                            height={16}
                            className="kozmos-map-edit-toolbar-menu-icon"
                          />
                          {item.label}
                        </>
                      );
                      return item.type === "tool" ? (
                        <MenuCheckboxItem
                          key={item.id}
                          checked={value === item.id}
                          disabled={item.disabled}
                          onCheckedChange={(checked) =>
                            choose(item.id, checked === true)
                          }
                        >
                          {words}
                        </MenuCheckboxItem>
                      ) : (
                        <MenuItem
                          key={item.id}
                          disabled={item.disabled}
                          onSelect={() => onAction?.(item.id)}
                        >
                          {words}
                        </MenuItem>
                      );
                    })}
                  </MenuContent>
                </Menu>
              ) : null}
            </div>
          </Surface>
        </TooltipProvider>
      </div>
    );
  },
);
MapEditToolbar.displayName = "MapEditToolbar";

export { MapEditToolbar };
