import React from "react";
import * as Dialog from "@radix-ui/react-dialog";
import { InfoCircle } from "@kozmos-ds/icons";
import { MapControlButton } from "../MapControlButton";
import { DensityScope } from "../../theme/DensityScope";
import { createThemePortal } from "../../theme/ThemePortal";
import { cn } from "../../utils";
import { MapInfoTriggerContext } from "../AdaptiveMapShell/map-shell-presentation";
import {
  MAP_INFO_BACKDROP_CLASS,
  MAP_INFO_DIALOG_CLASS,
  MAP_INFO_HOST_CLASS,
  MAP_INFO_MAP_CLASS,
  MAP_INFO_TRIGGER_CLASS,
  mapInfoEscapeIsTheMaps,
  mapInfoFocusIsElsewhere,
  mapInfoPresentation,
  watchMapInfoWidth,
} from "../../recipes/map-info-panel";
import { MapInfoPanel, type MapInfoPanelProps } from "./MapInfoPanel";
import { MapInfoDialogTitle } from "./map-info-title";

const Portal = createThemePortal(Dialog.Portal);
const DialogHeading = ({ children }: { children: React.ReactElement }) => (
  <Dialog.Title asChild>{children}</Dialog.Title>
);
const useLayoutEffect =
  typeof window === "undefined" ? React.useEffect : React.useLayoutEffect;
export interface MapInfoProps extends Omit<
  MapInfoPanelProps,
  | "onClose"
  | "closeButtonRef"
  | "titleId"
  | "expandedFAQ"
  | "onExpandedFAQChange"
> {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  /** The existing map shell. Kept mounted when Info opens, closes or changes presentation. */
  children: React.ReactNode;
  triggerLabel?: string;
  /**
   * Where the button that opens the information stands: `overlay`, over the
   * top end corner of whatever map is inside, or `shell`, in the top end
   * corner of the AdaptiveMapShell inside, under what its `controlsTopEnd`
   * holds, so that neither covers the other.
   * @default "overlay"
   */
  triggerPlacement?: "overlay" | "shell";
  /** Hide the capability without hiding map content. */
  available?: boolean;
}

/**
 * Non-modal logical-end panel on wide hosts; full-viewport modal on compact
 * hosts. On a wide kiosk the panel is modal at the end, over a dimmed map.
 */
export const MapInfo = React.forwardRef<HTMLDivElement, MapInfoProps>(
  (
    {
      open,
      onOpenChange,
      children,
      triggerLabel = "Information",
      triggerPlacement = "overlay",
      available = true,
      className,
      style,
      ...panelProps
    },
    ref,
  ) => {
    const root = React.useRef<HTMLDivElement>(null);
    const trigger = React.useRef<HTMLButtonElement>(null);
    const close = React.useRef<HTMLButtonElement>(null);
    const pane = React.useRef<HTMLDivElement>(null);
    const [wide, setWide] = React.useState(false);
    const [kiosk, setKiosk] = React.useState(false);
    const modal = !wide || kiosk;
    const [faq, setFAQ] = React.useState("");
    const shown = open && available;
    const inShell = triggerPlacement === "shell";
    React.useImperativeHandle(ref, () => root.current!, []);
    useLayoutEffect(
      () =>
        watchMapInfoWidth(root.current!, (isWide, isKiosk) => {
          setWide(isWide);
          setKiosk(isKiosk);
        }),
      [],
    );
    const opener = available ? (
      // In the shell it keeps its place while the information is open, so
      // that what stands round it does not move and focus can come back.
      <div
        {...(inShell
          ? { style: { visibility: shown ? "hidden" : undefined } }
          : { className: MAP_INFO_TRIGGER_CLASS, hidden: shown })}
      >
        <Dialog.Trigger asChild>
          <MapControlButton
            ref={trigger}
            icon={<InfoCircle />}
            label={triggerLabel}
          />
        </Dialog.Trigger>
      </div>
    ) : null;
    return (
      <Dialog.Root open={shown} onOpenChange={onOpenChange} modal={modal}>
        {/* The SDK's touch geometry under any density, the map shell in
            it and the pane it opens included (decision 89). */}
        <DensityScope density="touch" asChild>
          <div
            ref={root}
            tabIndex={-1}
            className={cn(MAP_INFO_HOST_CLASS, className)}
            style={style}
            data-info-open={shown}
            data-info-presentation={mapInfoPresentation(wide)}
          >
            <MapInfoTriggerContext.Provider value={inShell ? opener : null}>
              <div className={MAP_INFO_MAP_CLASS}>{children}</div>
            </MapInfoTriggerContext.Provider>
            {!inShell && opener}
            <Portal container={wide ? root.current : undefined}>
              {modal && (
                <Dialog.Overlay
                  className={MAP_INFO_BACKDROP_CLASS}
                  data-presentation={mapInfoPresentation(wide)}
                />
              )}
              <Dialog.Content
                ref={pane}
                className={MAP_INFO_DIALOG_CLASS}
                data-presentation={mapInfoPresentation(wide)}
                aria-modal={modal || undefined}
                aria-describedby={undefined}
                onOpenAutoFocus={(event) => {
                  event.preventDefault();
                  close.current?.focus();
                }}
                onCloseAutoFocus={(event) => {
                  event.preventDefault();
                  if (mapInfoFocusIsElsewhere()) return;
                  (trigger.current ?? root.current)?.focus();
                }}
                onEscapeKeyDown={(event) => {
                  if (mapInfoEscapeIsTheMaps(!modal, pane.current))
                    event.preventDefault();
                }}
                onInteractOutside={(event) => {
                  if (!modal) event.preventDefault();
                }}
              >
                <MapInfoDialogTitle.Provider value={DialogHeading}>
                  <MapInfoPanel
                    {...panelProps}
                    closeButtonRef={close}
                    expandedFAQ={faq}
                    onExpandedFAQChange={setFAQ}
                    onClose={() => onOpenChange(false)}
                  />
                </MapInfoDialogTitle.Provider>
              </Dialog.Content>
            </Portal>
          </div>
        </DensityScope>
      </Dialog.Root>
    );
  },
);
MapInfo.displayName = "MapInfo";
