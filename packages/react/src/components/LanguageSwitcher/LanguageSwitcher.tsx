import React from "react";
import { cn } from "../../utils";
import { ThemeProviderContext } from "../../theme/theme-context";
import { MapPopupRegionContext } from "../AdaptiveMapShell/map-popup-region";
import { Button } from "../Button";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "../Select";
import { DensityScope } from "../../theme/DensityScope";
import {
  LANGUAGE_SWITCHER_CLASS,
  LANGUAGE_SWITCHER_CONTENT_CLASS,
  LANGUAGE_SWITCHER_CONTENT_STYLE,
  LANGUAGE_SWITCHER_ERROR_CLASS,
  LANGUAGE_SWITCHER_ERROR_TEXT_CLASS,
  LANGUAGE_SWITCHER_ITEM_CLASS,
  LANGUAGE_SWITCHER_TRIGGER_CLASS,
  languageSwitcherPendingClass,
  languageSwitcherRequests,
  languageSwitcherState,
} from "../../recipes/language-switcher";

/** A host-supported language. IDs must be unique, nonempty canonical BCP 47 tags. */
export interface LanguageOption {
  id: string;
  /** Native language name, not a flag or a translated country name. */
  label: string;
  /** Direction of this name only; the host commits the application direction. */
  direction?: "ltr" | "rtl";
  disabled?: boolean;
}

export interface LanguageSwitcherProps {
  languages: readonly LanguageOption[];
  /** Committed app/SDK locale. Never optimistically changed by this control. */
  selectedLocale: string;
  /** Requests a change; the host owns async application, rollback and persistence. */
  onLocaleRequest: (locale: string) => void;
  disabled?: boolean;
  pending?: boolean;
  /** Localized failure message. Does not change the committed selection. */
  error?: string;
  onRetry?: () => void;
  label?: string;
  placeholder?: string;
  pendingLabel?: string;
  retryLabel?: string;
  /** Interface direction; otherwise inherited from ThemeProvider. */
  dir?: "ltr" | "rtl";
  className?: string;
}

/**
 * The map's language control, on the web and, for large-screen apps, as
 * SwiftUI's and Compose's KozmosLanguageSwitcher (decision 70); on phones the
 * SDK hides it.
 */
export const LanguageSwitcher = React.forwardRef<
  HTMLButtonElement,
  LanguageSwitcherProps
>(
  (
    {
      languages,
      selectedLocale,
      onLocaleRequest,
      disabled = false,
      pending = false,
      error,
      onRetry,
      label = "Language",
      placeholder = "Choose language",
      pendingLabel = "Changing language…",
      retryLabel = "Retry",
      dir,
      className,
    },
    ref,
  ) => {
    const theme = React.useContext(ThemeProviderContext);
    const region = React.useContext(MapPopupRegionContext);
    const direction = dir ?? theme?.dir ?? "ltr";
    const [open, setOpen] = React.useState(false);
    const id = React.useId();
    const box = React.useRef<HTMLDivElement>(null);
    // Unavailable: nothing to choose or nowhere to show it. Pending is not
    // unavailable: the trigger keeps focus while the host applies the choice
    // (recipes/language-switcher.ts).
    const { selected, display, blocked, unavailable, canChange } =
      languageSwitcherState({
        languages,
        selectedLocale,
        placeholder,
        disabled,
        pending,
        regionAvailable: region?.available,
      });
    React.useEffect(() => {
      if (!canChange) setOpen(false);
    }, [canChange]);

    return (
      // The SDK's touch geometry under any density (decision 89).
      <DensityScope density="touch" asChild>
        <div
          ref={box}
          className={cn(LANGUAGE_SWITCHER_CLASS, className)}
          dir={direction}
        >
          <Select
            value={selectedLocale}
            dir={direction}
            disabled={unavailable}
            open={open && canChange}
            onOpenChange={(next) => setOpen(next && canChange)}
            onValueChange={(locale) => {
              if (
                languageSwitcherRequests(
                  languages,
                  locale,
                  selectedLocale,
                  canChange,
                )
              ) {
                onLocaleRequest(locale);
              }
            }}
          >
            <SelectTrigger
              ref={ref}
              // Pending looks as unavailable as disabled did, though it keeps focus.
              className={LANGUAGE_SWITCHER_TRIGGER_CLASS}
              aria-label={`${label}, ${display}`}
              aria-busy={pending || undefined}
              aria-disabled={(pending && !unavailable) || undefined}
              aria-describedby={
                error ? `${id}-error` : pending ? `${id}-pending` : undefined
              }
            >
              <SelectValue placeholder={placeholder}>
                <bdi lang={selected?.id} dir={selected?.direction ?? "auto"}>
                  {display}
                </bdi>
              </SelectValue>
            </SelectTrigger>
            <SelectContent
              side="top"
              align="start"
              sideOffset={4}
              collisionPadding={0}
              // Straight above the trigger, over the side panel and anything
              // else, as the Web SDK opens it (decision 77, GAP-122). It used to
              // keep to the map's popup region, which put it beside a side
              // panel, half way up the map.
              sticky="partial"
              // Never flipped below: a long list stays above and scrolls in the
              // room there (its maxHeight is the available height).
              avoidCollisions={false}
              className={LANGUAGE_SWITCHER_CONTENT_CLASS}
              style={LANGUAGE_SWITCHER_CONTENT_STYLE}
              onCloseAutoFocus={(event) => {
                // No trigger to go back to: it is unavailable, or the host
                // took the control away with its list open, as a map that
                // shows it on a wide layout only does when a window narrows.
                // The map takes focus rather than the page.
                if (unavailable || !box.current) {
                  event.preventDefault();
                  if (document.activeElement === document.body)
                    region?.focusFallback();
                }
              }}
            >
              {languages.map((language) => (
                <SelectItem
                  key={language.id}
                  value={language.id}
                  disabled={language.disabled}
                  textValue={language.label}
                  className={LANGUAGE_SWITCHER_ITEM_CLASS}
                >
                  <bdi lang={language.id} dir={language.direction ?? "auto"}>
                    {language.label}
                  </bdi>
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
          {/* Mounted throughout: a live region inserted with its text is often not announced. */}
          <p
            id={`${id}-pending`}
            role="status"
            // Said as well as implied by the role, so this list's own Select
            // and any other open popup keep it visible (GAP-193).
            aria-live="polite"
            className={languageSwitcherPendingClass(pending)}
          >
            {pending ? pendingLabel : null}
          </p>
          {error && (
            <div className={LANGUAGE_SWITCHER_ERROR_CLASS}>
              <p
                id={`${id}-error`}
                role="alert"
                aria-live="assertive"
                className={LANGUAGE_SWITCHER_ERROR_TEXT_CLASS}
              >
                {error}
              </p>
              {onRetry && (
                <Button
                  variant="ghost"
                  disabled={blocked}
                  onClick={() => {
                    if (!blocked) onRetry();
                  }}
                >
                  {retryLabel}
                </Button>
              )}
            </div>
          )}
        </div>
      </DensityScope>
    );
  },
);
LanguageSwitcher.displayName = "LanguageSwitcher";
