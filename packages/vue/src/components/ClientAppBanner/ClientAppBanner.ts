import { defineComponent, h, normalizeClass, useId, type SlotsType } from "vue";
import { XClose } from "@kozmos-ds/icons/vue";
import {
  CLIENT_APP_BANNER_ACTION_CLASS,
  CLIENT_APP_BANNER_BODY_CLASS,
  CLIENT_APP_BANNER_DESCRIPTION_CLASS,
  CLIENT_APP_BANNER_DISMISS_CLASS,
  CLIENT_APP_BANNER_DISMISS_ICON_SIZE,
  CLIENT_APP_BANNER_HEAD_CLASS,
  CLIENT_APP_BANNER_ICON_CLASS,
  CLIENT_APP_BANNER_INITIAL_CLASS,
  CLIENT_APP_BANNER_TEXT_CLASS,
  clientAppBannerClass,
  clientAppIconAria,
  clientAppInitial,
  cn,
} from "#kozmos-recipes";
import {
  KozmosAvatar,
  KozmosAvatarFallback,
  KozmosAvatarImage,
} from "../Avatar/Avatar";
import { KozmosButton } from "../Button/Button";
import { KozmosDensityScope } from "../DensityScope/DensityScope";
import { useListens } from "../FieldWrapper/fieldModel";
import { KozmosIconButton } from "../IconButton/IconButton";
import { KozmosText } from "../Text/Text";

/**
 * Vue's counterpart of React's ClientAppBanner: Express's Client App Banner
 * (GAP-127), the customer's promotion, the app's icon, name and description,
 * and one action, drawn as React's draws it from the same recipe
 * (`recipes/client-app-banner.ts`) under a touch KozmosDensityScope (decision
 * 89). Every word is the customer's, set in Pointr Cloud; Kozmos draws them.
 *
 * Made for KozmosAdaptiveMapShell's `#topBar`, which has no surface of its
 * own, so the banner brings one. It is a region named by the app, unless an
 * `aria-label` or `aria-labelledby` names it. It reads the promotion, the
 * name and the description, then the action, then dismiss. It moves no
 * focus, announces nothing and never removes itself: `dismiss` asks the
 * product to, and its button is drawn only while something listens for it.
 *
 * Without `app-icon-src`, or until it loads, the app's initial stands in for
 * the icon, as an Avatar's fallback does. The icon is decoration beside the
 * app's name unless `app-icon-alt` says something the name does not.
 */
export const KozmosClientAppBanner = defineComponent({
  name: "KozmosClientAppBanner",
  inheritAttrs: false,
  props: {
    /** The line above the app's name: "Get the app". Left out, nothing is drawn. */
    promotionText: { type: String, default: undefined },
    /** The app's name. It names the banner's region too. */
    appName: { type: String, required: true },
    /** What the app is for. Two lines at most are drawn; all of it is read. */
    description: { type: String, default: undefined },
    /** The app's icon; without one, the app's initial. */
    appIconSrc: { type: String, default: undefined },
    /** Names the icon, only when it says something the app's name does not. */
    appIconAlt: { type: String, default: undefined },
    /** The button's words, which are also its name. */
    actionLabel: { type: String, required: true },
    /** Names the dismiss button. Supply translated words. */
    dismissLabel: { type: String, default: "Dismiss" },
  },
  emits: {
    /** React's onAction: the product opens the store, or the app. */
    action: () => true,
    /** React's onDismiss: the product removes the banner. Listened for, its button is drawn. */
    dismiss: () => true,
  },
  slots: Object as SlotsType<Record<never, never>>,
  setup(props, { attrs, emit }) {
    const nameId = useId();
    const listensForDismiss = useListens("onDismiss");
    return () => {
      const { class: className, ...rest } = attrs;
      const { appIconSrc } = props;
      return h(KozmosDensityScope, { density: "touch", asChild: true }, () => [
        h(
          "section",
          {
            ...rest,
            // Named by the app, unless the product names it.
            "aria-labelledby": rest["aria-label"]
              ? rest["aria-labelledby"]
              : (rest["aria-labelledby"] ?? nameId),
            class: cn(clientAppBannerClass(), normalizeClass(className)),
          },
          [
            h("div", { class: CLIENT_APP_BANNER_BODY_CLASS }, [
              h("div", { class: CLIENT_APP_BANNER_HEAD_CLASS }, [
                h(
                  KozmosAvatar,
                  {
                    // A new icon is a new image, as React's key makes it.
                    key: appIconSrc ?? "",
                    ...clientAppIconAria(props.appIconAlt),
                    class: CLIENT_APP_BANNER_ICON_CLASS,
                  },
                  () => [
                    appIconSrc
                      ? h(KozmosAvatarImage, { alt: "", src: appIconSrc })
                      : null,
                    h(
                      KozmosAvatarFallback,
                      { class: CLIENT_APP_BANNER_INITIAL_CLASS },
                      () => clientAppInitial(props.appName),
                    ),
                  ],
                ),
                h("div", { class: CLIENT_APP_BANNER_TEXT_CLASS }, [
                  props.promotionText
                    ? h(
                        KozmosText,
                        { size: "xs", weight: "medium", color: "muted" },
                        () => props.promotionText,
                      )
                    : null,
                  h(
                    KozmosText,
                    { id: nameId, weight: "semibold" },
                    () => props.appName,
                  ),
                  props.description
                    ? h(
                        KozmosText,
                        {
                          size: "sm",
                          color: "muted",
                          class: CLIENT_APP_BANNER_DESCRIPTION_CLASS,
                        },
                        () => props.description,
                      )
                    : null,
                ]),
              ]),
              h(
                KozmosButton,
                {
                  class: CLIENT_APP_BANNER_ACTION_CLASS,
                  onClick: () => emit("action"),
                  type: "button",
                },
                () => props.actionLabel,
              ),
            ]),
            listensForDismiss()
              ? h(
                  KozmosIconButton,
                  {
                    "aria-label": props.dismissLabel,
                    class: CLIENT_APP_BANNER_DISMISS_CLASS,
                    onClick: () => emit("dismiss"),
                    type: "button",
                  },
                  () =>
                    h(XClose, {
                      "aria-hidden": "true",
                      size: CLIENT_APP_BANNER_DISMISS_ICON_SIZE,
                    }),
                )
              : null,
          ],
        ),
      ]);
    };
  },
});
