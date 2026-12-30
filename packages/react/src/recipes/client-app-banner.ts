import { surfaceClass } from "./surface";

/**
 * ClientAppBanner's recipe: its classes and its own rules, for every
 * framework that draws one. React's `ClientAppBanner` and Vue's
 * `KozmosClientAppBanner` draw from it. The layout is owned CSS
 * (`owned-client-app-banner.css`); the utilities here say under `@scope`
 * what an owned rule says without it, over a part's own size. Framework-free
 * (`recipes.framework-free.test.ts`).
 */

/** The banner, a `<section>` on the page's surface, before a caller's classes. */
export const clientAppBannerClass = (): string =>
  `${surfaceClass("solid")} kozmos-client-app-banner`;
/** The icon and the words, then the action, on one line while they fit. */
export const CLIENT_APP_BANNER_BODY_CLASS = "kozmos-client-app-banner-body";
export const CLIENT_APP_BANNER_HEAD_CLASS = "kozmos-client-app-banner-head";
export const CLIENT_APP_BANNER_TEXT_CLASS = "kozmos-client-app-banner-text";
export const CLIENT_APP_BANNER_DESCRIPTION_CLASS =
  "kozmos-client-app-banner-description";
export const CLIENT_APP_BANNER_ACTION_CLASS = "kozmos-client-app-banner-action";
/**
 * Over the Avatar's own 40 circle: 48 at every text size, as on SwiftUI and
 * Compose.
 */
export const CLIENT_APP_BANNER_ICON_CLASS =
  "kozmos-client-app-banner-icon h-[48px] w-[48px] rounded-control border border-border";
export const CLIENT_APP_BANNER_INITIAL_CLASS =
  "kozmos-client-app-banner-initial rounded-control kozmos-text-lg kozmos-text-semibold";
/** The 44 target at every text size, as on SwiftUI. */
export const CLIENT_APP_BANNER_DISMISS_CLASS =
  "kozmos-client-app-banner-dismiss h-[44px] w-[44px]";
export const CLIENT_APP_BANNER_DISMISS_ICON_SIZE = 20;
/** What the dismiss button says unless the product gives its own word. */
export const CLIENT_APP_BANNER_DISMISS_LABEL = "Dismiss";

/** The app's first letter, whole even when it is two code units. */
export const clientAppInitial = (appName: string): string =>
  Array.from(appName.trim())[0]?.toLocaleUpperCase() ?? "";

/**
 * The icon's own attributes. Named, the icon is one image whether it has
 * loaded or not: the initial standing in for it is not read as a letter.
 * Unnamed, it is decoration beside the app's name.
 */
export const clientAppIconAria = (
  alt: string | undefined,
): {
  "aria-hidden": true | undefined;
  "aria-label": string | undefined;
  role: "img" | undefined;
} => ({
  "aria-hidden": alt ? undefined : true,
  "aria-label": alt || undefined,
  role: alt ? "img" : undefined,
});
