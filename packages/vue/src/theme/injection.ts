import {
  computed,
  inject,
  type ComputedRef,
  type InjectionKey,
  type Ref,
} from "vue";

/** The colour theme a provider is asked for; `system` follows the OS. */
export type KozmosTheme = "dark" | "light" | "system";
export type KozmosResolvedTheme = Exclude<KozmosTheme, "system">;
/** CSS custom properties a provider sets on its scope and its portal. */
export type KozmosThemeTokens = Record<`--${string}`, string | number>;
/**
 * How large the controls are (decision 82). `touch`, the default, keeps the
 * 44 controls products and the SDK use; `compact` is for pointer-first desktop
 * tools such as Pointr Cloud: 32, 40 and 48 buttons, 28, 32 and 40 icon
 * buttons, and 40 fields; `kiosk` is touch drawn 1.8 times as large, for a
 * public screen read from a step away. As React's `ThemeDensity`.
 */
export type KozmosDensity = "touch" | "compact" | "kiosk";
/** Overrides per theme: each provider applies the set for its own resolved theme. */
export interface KozmosThemeTokenSets {
  light?: KozmosThemeTokens;
  dark?: KozmosThemeTokens;
}

/** What a ThemeProvider gives the parts inside it, as React's ThemeProviderContext. */
export interface KozmosThemeState {
  theme: ComputedRef<KozmosTheme>;
  resolvedTheme: ComputedRef<KozmosResolvedTheme>;
  dir: ComputedRef<"ltr" | "rtl">;
  /** The overrides this provider applies: its resolved theme's set. */
  tokens: ComputedRef<KozmosThemeTokens>;
  tokenSets: ComputedRef<{ light: KozmosThemeTokens; dark: KozmosThemeTokens }>;
  /** The element the provider's portal draws into, once it is mounted. */
  portalContainer: Ref<HTMLElement | null>;
  setTheme: (theme: KozmosTheme) => void;
}

export const ThemeKey: InjectionKey<KozmosThemeState> = Symbol("KozmosTheme");
/** The density where a part renders: every ThemeProvider and DensityScope sets it. */
export const DensityKey: InjectionKey<ComputedRef<KozmosDensity>> =
  Symbol("KozmosDensity");

/**
 * The design config's reduced motion where a part renders, as React's
 * MotionContext: "reduced" under a design config that reduces motion, and
 * undefined otherwise. Every ThemeProvider marks its portal with it, so what
 * draws there stops its loops as what draws in place does (GAP-50).
 * KozmosDesignConfigProvider provides it (GAP-291).
 */
export const MotionKey: InjectionKey<ComputedRef<"reduced" | undefined>> =
  Symbol("KozmosMotion");

/**
 * The density where the caller renders, or undefined outside every provider
 * and scope. Internal, for the parts: React exports no density hook, so the
 * main entry exports none either (the API contract, test/contract).
 */
export function useKozmosDensity(): ComputedRef<KozmosDensity> | undefined {
  return inject(DensityKey, undefined);
}

/** The density of the AICompanionPanel a part renders in, if any. */
export const AssistantDensityKey: InjectionKey<ComputedRef<KozmosDensity>> =
  Symbol("KozmosAssistantDensity");

/**
 * The density a part of the assistant draws at (GAP-500), as React's
 * `useAssistantDensity`: its panel's, and touch outside one, whatever the
 * page is (decision 89), unless the product asks. `inherit` is the density
 * around it, touch where there is none.
 */
export function useAssistantDensity(
  asked: () => KozmosDensity | "inherit" | undefined = () => undefined,
): ComputedRef<KozmosDensity> {
  const around = useKozmosDensity();
  const panel = inject(AssistantDensityKey, undefined);
  return computed(() => {
    const own = asked();
    return (
      (own === "inherit" ? around?.value : (own ?? panel?.value)) ?? "touch"
    );
  });
}

/** The nearest ThemeProvider's theme, as React's `useTheme`. */
export function useTheme() {
  const state = inject(ThemeKey, undefined);
  if (!state)
    throw new Error("useTheme must be used within a KozmosThemeProvider");
  return {
    theme: state.theme,
    resolvedTheme: state.resolvedTheme,
    setTheme: state.setTheme,
  };
}

/**
 * One event a part reports, as React's `AnalyticsEvent`: what happened
 * (`eventName`), in which part (`component`), when (`timestamp`, milliseconds
 * since 1970) and anything it says of it (`properties`).
 */
export interface KozmosAnalyticsEvent {
  eventName: string;
  component: string;
  timestamp: number;
  properties?: Record<string, any>;
}

/**
 * What a KozmosAnalyticsProvider gives the parts inside it: `trackEvent`, as
 * React's AnalyticsContext, and `push`, which queues events already made.
 * The React bridge hands each bridged part's events to `push`, so native
 * and bridged parts report through one provider, in one batch (GAP-230).
 */
export interface KozmosAnalytics {
  trackEvent: (
    component: string,
    eventName: string,
    properties?: Record<string, any>,
  ) => void;
  push: (events: KozmosAnalyticsEvent[]) => void;
}

export const AnalyticsKey: InjectionKey<KozmosAnalytics> =
  Symbol("KozmosAnalytics");

/**
 * Whether a KozmosButton reports its generic `button_clicked`, as React's
 * GenericClickTracking: a part turns it off around a control whose press it
 * reports with its own event, or that React's draws without one (Dialog's
 * close). Internal: the main entry exports no key.
 */
export const GenericClickKey: InjectionKey<boolean> =
  Symbol("KozmosGenericClick");
