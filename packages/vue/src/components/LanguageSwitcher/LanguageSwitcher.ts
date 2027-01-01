import {
  computed,
  defineComponent,
  h,
  inject,
  normalizeClass,
  onUnmounted,
  ref,
  useId,
  watch,
  type PropType,
  type SlotsType,
} from "vue";
import {
  cn,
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
} from "#kozmos-recipes";
import { KozmosButton } from "../Button/Button";
import { KozmosDensityScope } from "../DensityScope/DensityScope";
import { useListens } from "../FieldWrapper/fieldModel";
import {
  KozmosSelect,
  KozmosSelectContent,
  KozmosSelectItem,
  KozmosSelectTrigger,
  KozmosSelectValue,
} from "../Select/Select";
import { ThemeKey } from "../../theme/injection";
import { injectMapPopupRegion } from "../shared/mapShell";
import type { KozmosLanguageOption } from "./types";

/**
 * Vue's counterpart of React's LanguageSwitcher: the map's language control
 * (decision 70), a KozmosSelect of the host's `languages` under a touch
 * KozmosDensityScope (decision 89), drawn from the same recipe
 * (`recipes/language-switcher.ts`). It shows the committed
 * `selected-locale` and never changes it: a choice asks the host with
 * `locale-request`, and the host applies it, or says it could not (`error`,
 * with a Retry while `retry` is listened for). `pending` keeps focus on the
 * trigger, aria-disabled, while the host applies a choice. In the map
 * shell's popup region with no room, it is unavailable. Its direction is
 * `dir`, else its KozmosThemeProvider's. As React's, it takes no attributes
 * but its class.
 */
export const KozmosLanguageSwitcher = defineComponent({
  name: "KozmosLanguageSwitcher",
  inheritAttrs: false,
  props: {
    /** The host's languages: unique, canonical BCP 47 ids, native names. */
    languages: {
      type: Array as PropType<readonly KozmosLanguageOption[]>,
      required: true,
    },
    /** The committed locale. Never changed by this control. */
    selectedLocale: { type: String, required: true },
    disabled: { type: Boolean, default: false },
    pending: { type: Boolean, default: false },
    /** A localized failure. Changes nothing committed. */
    error: { type: String, default: undefined },
    label: { type: String, default: "Language" },
    placeholder: { type: String, default: "Choose language" },
    pendingLabel: { type: String, default: "Changing language…" },
    retryLabel: { type: String, default: "Retry" },
    /** The interface's direction; else the KozmosThemeProvider's. */
    dir: { type: String as PropType<"ltr" | "rtl">, default: undefined },
    /** The control's classes, as React's `className`, beside `class`. */
    className: { type: String, default: undefined },
  },
  emits: {
    /** React's onLocaleRequest: a change asked of the host. */
    localeRequest: (_locale: string) => true,
    /** React's onRetry: drawn while it is listened for. */
    retry: () => true,
  },
  slots: Object as SlotsType<Record<never, never>>,
  setup(props, { attrs, emit }) {
    const theme = inject(ThemeKey, undefined);
    const region = injectMapPopupRegion();
    const listensRetry = useListens("onRetry");
    const id = useId();
    const open = ref(false);
    const state = computed(() =>
      languageSwitcherState({
        languages: props.languages,
        selectedLocale: props.selectedLocale,
        placeholder: props.placeholder,
        disabled: props.disabled,
        pending: props.pending,
        regionAvailable: region.value?.available,
      }),
    );
    watch(
      () => state.value.canChange,
      (canChange) => {
        if (!canChange) open.value = false;
      },
    );
    // The host took the control away with its list open, as a map that shows
    // it on a wide layout only does when a window narrows: there is no trigger
    // to go back to, and the map takes focus rather than the page.
    onUnmounted(() => {
      if (open.value && document.activeElement === document.body)
        region.value?.focusFallback();
    });
    return () => {
      const { selected, display, blocked, unavailable, canChange } =
        state.value;
      const direction = props.dir ?? theme?.dir.value ?? "ltr";
      return h(KozmosDensityScope, { density: "touch", asChild: true }, () =>
        h(
          "div",
          {
            class: cn(
              LANGUAGE_SWITCHER_CLASS,
              props.className,
              normalizeClass(attrs.class),
            ),
            dir: direction,
          },
          [
            h(
              KozmosSelect,
              {
                modelValue: props.selectedLocale,
                dir: direction,
                disabled: unavailable,
                open: open.value && canChange,
                "onUpdate:open": (next: boolean) => {
                  open.value = next && canChange;
                },
                "onUpdate:modelValue": (locale: string) => {
                  if (
                    languageSwitcherRequests(
                      props.languages,
                      locale,
                      props.selectedLocale,
                      canChange,
                    )
                  )
                    emit("localeRequest", locale);
                },
              },
              () => [
                h(
                  KozmosSelectTrigger,
                  {
                    class: LANGUAGE_SWITCHER_TRIGGER_CLASS,
                    "aria-label": `${props.label}, ${display}`,
                    "aria-busy": props.pending || undefined,
                    "aria-disabled":
                      (props.pending && !unavailable) || undefined,
                    "aria-describedby": props.error
                      ? `${id}-error`
                      : props.pending
                        ? `${id}-pending`
                        : undefined,
                  },
                  () =>
                    h(KozmosSelectValue, null, {
                      placeholder: () => props.placeholder,
                      default: () =>
                        h(
                          "bdi",
                          {
                            lang: selected?.id,
                            dir: selected?.direction ?? "auto",
                          },
                          display,
                        ),
                    }),
                ),
                h(
                  KozmosSelectContent,
                  {
                    side: "top",
                    align: "start",
                    sideOffset: 4,
                    collisionPadding: 0,
                    sticky: "partial",
                    avoidCollisions: false,
                    class: LANGUAGE_SWITCHER_CONTENT_CLASS,
                    style: LANGUAGE_SWITCHER_CONTENT_STYLE,
                    onCloseAutoFocus: (event: Event) => {
                      if (!state.value.unavailable) return;
                      event.preventDefault();
                      if (document.activeElement === document.body)
                        region.value?.focusFallback();
                    },
                  },
                  () =>
                    props.languages.map((language) =>
                      h(
                        KozmosSelectItem,
                        {
                          key: language.id,
                          value: language.id,
                          disabled: language.disabled,
                          textValue: language.label,
                          class: LANGUAGE_SWITCHER_ITEM_CLASS,
                        },
                        () =>
                          h(
                            "bdi",
                            {
                              lang: language.id,
                              dir: language.direction ?? "auto",
                            },
                            language.label,
                          ),
                      ),
                    ),
                ),
              ],
            ),
            // Mounted throughout: a live region inserted with its text is
            // often not announced. Said as well as implied by the role, so
            // an open popup keeps it visible (GAP-193).
            h(
              "p",
              {
                id: `${id}-pending`,
                role: "status",
                "aria-live": "polite",
                class: languageSwitcherPendingClass(props.pending),
              },
              props.pending ? props.pendingLabel : undefined,
            ),
            props.error
              ? h("div", { class: LANGUAGE_SWITCHER_ERROR_CLASS }, [
                  h(
                    "p",
                    {
                      id: `${id}-error`,
                      role: "alert",
                      "aria-live": "assertive",
                      class: LANGUAGE_SWITCHER_ERROR_TEXT_CLASS,
                    },
                    props.error,
                  ),
                  listensRetry()
                    ? h(
                        KozmosButton,
                        {
                          variant: "ghost",
                          disabled: blocked,
                          onClick: () => {
                            if (!blocked) emit("retry");
                          },
                        },
                        () => props.retryLabel,
                      )
                    : null,
                ])
              : null,
          ],
        ),
      );
    };
  },
});
