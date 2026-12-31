import {
  computed,
  defineComponent,
  h,
  normalizeClass,
  onActivated,
  onDeactivated,
  onMounted,
  onUnmounted,
  onUpdated,
  provide,
  useId,
  watch,
  type PropType,
  type SlotsType,
  type VNode,
} from "vue";
import { Stars01, XClose } from "@kozmos-ds/icons/vue";
import {
  AI_COMPANION_PANEL_ACTIONS_CLASS,
  AI_COMPANION_PANEL_BANNER_CLASS,
  AI_COMPANION_PANEL_CLASS,
  AI_COMPANION_PANEL_CLOSE_CLASS,
  AI_COMPANION_PANEL_CLOSE_ICON_SIZE,
  AI_COMPANION_PANEL_CLOSE_LOOK,
  AI_COMPANION_PANEL_HEAD_CLASS,
  AI_COMPANION_PANEL_HEADER,
  AI_COMPANION_PANEL_MARK_CLASS,
  AI_COMPANION_PANEL_MARK_ICON_CLASS,
  AI_COMPANION_PANEL_TITLE_CLASS,
  cn,
  focusedElement,
  openAICompanionPanel,
} from "#kozmos-recipes";
import { KozmosDensityScope } from "../DensityScope/DensityScope";
import { drawsSomething } from "../drawn";
import { useListens } from "../FieldWrapper/fieldModel";
import { KozmosIconButton } from "../IconButton/IconButton";
import { callAll } from "../shared/listeners";
import {
  injectMapShellPanelFill,
  type MapShellPanelFill,
} from "../shared/mapShell";
import { KozmosText } from "../Text/Text";
import {
  AssistantDensityKey,
  useAssistantDensity,
} from "../../theme/injection";

/**
 * Vue's counterpart of React's AICompanionPanel: the assistant's surface, a
 * region named by its title that covers the frame it is laid over, drawn
 * from the same recipe (`recipes/ai-companion-panel.ts`) under a
 * KozmosDensityScope, touch (decision 89) unless `density` asks for another
 * (GAP-500), which its thread and its bar follow. The default slot is the
 * thread and its
 * input; `#banner` stands above them, and `#title` is the title's words,
 * "Assistant" when it draws nothing. `#actions` stands at the header's end,
 * before the close (GAP-501).
 *
 * Keep it mounted and turn `open` on when the visitor opens it: it takes
 * focus then, unless a part inside already has, and hands it back as it
 * closes to what had it, unless the product has put it somewhere outside.
 * `open` true from the start takes nothing (decision 16); left out, mounting
 * the panel is its opening. `open-auto-focus` and `close-auto-focus` are
 * told first, and `event.preventDefault()` leaves focus to the product.
 *
 * What it covers is inert while it is open (GAP-93), by the recipe React's
 * uses. In a `<Transition>` that keeps a closed panel drawn as it leaves,
 * what it covered is given back and focus handed on as it closes, not once
 * it has gone. In a map shell's panel it asks for the panel's whole height,
 * so only the thread scrolls (GAP-124).
 *
 * Listening for `close` draws the close button and closes on Escape, as
 * React's does for `onClose`; an Escape the app's `keydown` or a part inside
 * has prevented is left alone. Every other attribute and listener lands on
 * the region.
 */
export const KozmosAICompanionPanel = defineComponent({
  name: "KozmosAICompanionPanel",
  inheritAttrs: false,
  props: {
    /** Whether it is on screen; left out, it is, and mounting opens it. */
    open: { type: Boolean, default: undefined },
    /** The heading level the title takes; it looks the same at each. */
    titleLevel: { type: Number as PropType<2 | 3 | 4 | 5 | 6>, default: 2 },
    closeLabel: { type: String, default: "Close assistant" },
    /**
     * How large the assistant's controls are (GAP-500), its thread's and its
     * AIInputBar's with them; `inherit` follows the page or the scope it is
     * in.
     */
    density: {
      type: String as PropType<"touch" | "compact" | "inherit">,
      default: "touch",
    },
    /**
     * `panel` heads it as a product's own side panel is headed (GAP-506): no
     * mark, no line, and the title where theirs stands, in their type.
     */
    headerVariant: {
      type: String as PropType<"default" | "panel">,
      default: "default",
    },
  },
  emits: {
    /** React's onClose: listening for it draws the close button. */
    close: () => true,
    /** React's onOpenAutoFocus: prevented, focus is the product's to place. */
    openAutoFocus: (_event: Event) => true,
    /** React's onCloseAutoFocus: prevented, focus is the product's to place. */
    closeAutoFocus: (_event: Event) => true,
  },
  slots: Object as SlotsType<{
    /** The thread and its input, in that order. */
    default?: () => VNode[];
    /** The title's words, as React's `title`. */
    title?: () => VNode[];
    /** At the header's end, before the close: New conversation, say. */
    actions?: () => VNode[];
    /** Above the thread: a notice, an offline EmptyState. */
    banner?: () => VNode[];
  }>,
  setup(props, { attrs, emit, slots }) {
    const titleId = useId();
    const closes = useListens("onClose");
    const density = useAssistantDensity(() => props.density);
    provide(AssistantDensityKey, density);
    const isOpen = computed(() => props.open ?? true);
    let root: HTMLElement | null = null;
    const setRoot = (node: unknown) => {
      root = node as HTMLElement | null;
    };

    // What had focus as the panel opened, read before it draws: once it has,
    // a part inside may have taken focus as it mounted.
    let opener = isOpen.value ? focusedElement() : null;
    watch(isOpen, (open) => {
      opener = open ? focusedElement() : null;
    });

    // It fills its panel: beside the map, where a shell's panel hugs its
    // content, it asks the shell for the whole height (GAP-124).
    const claim = injectMapShellPanelFill();
    let claimed: MapShellPanelFill | null = null;
    let unfill: (() => void) | undefined;
    const fill = (open: boolean) => {
      const next = open && root ? claim.value : null;
      if (next === claimed) return;
      unfill?.();
      claimed = next;
      unfill = next && root ? next(root) : undefined;
    };
    watch(claim, () => fill(isOpen.value), { flush: "post" });

    // Given `open`, a panel that mounts open is one nobody opened (decision
    // 16). Without it, the mount is the opening (B1).
    const mountsOpen = () => props.open ?? false;
    let wasOpen = mountsOpen();
    let close: (() => void) | undefined;
    // Drawn as it is now: after every part inside has mounted, since one may
    // take focus as it does.
    const settle = (open: boolean) => {
      fill(open);
      const opened = open && !wasOpen;
      wasOpen = open;
      if (!open) {
        close?.();
        close = undefined;
      } else if (root && !close)
        close = openAICompanionPanel(root, {
          opened,
          opener,
          onOpen: (event) => emit("openAutoFocus", event),
          onClose: (event) => emit("closeAutoFocus", event),
        });
    };
    onMounted(() => settle(isOpen.value));
    onUpdated(() => settle(isOpen.value));
    onUnmounted(() => settle(false));
    // Kept alive but out of the page, it is closed, and what it covered given
    // back; its return is a mount. The first is the mount itself.
    onDeactivated(() => settle(false));
    onActivated(() => {
      if (close) return;
      opener = isOpen.value ? focusedElement() : null;
      wasOpen = mountsOpen();
      settle(isOpen.value);
    });

    return () => {
      if (!isOpen.value) return null;
      const {
        class: className,
        onKeydown,
        "aria-label": label,
        "aria-labelledby": labelledBy,
        ...rest
      } = attrs;
      const scope = { density: density.value, asChild: true };
      return h(KozmosDensityScope, scope, () => {
        const banner = slots.banner?.();
        const actions = slots.actions?.();
        const header = AI_COMPANION_PANEL_HEADER[props.headerVariant];
        return [
          h(
            "div",
            {
              "aria-label": label,
              // A name the product gives it outright wins over its title.
              "aria-labelledby": labelledBy ?? (label ? undefined : titleId),
              class: cn(AI_COMPANION_PANEL_CLASS, normalizeClass(className)),
              role: "region",
              tabindex: -1,
              ...rest,
              // On the panel, not the document, so two of them do not close
              // on one Escape; the app's own listener first (R2).
              onKeydown: (event: KeyboardEvent) => {
                callAll(onKeydown, event);
                if (
                  !closes() ||
                  event.key !== "Escape" ||
                  event.defaultPrevented
                )
                  return;
                event.stopPropagation();
                emit("close");
              },
              ref: setRoot,
            },
            [
              h("div", { class: AI_COMPANION_PANEL_HEAD_CLASS }, [
                h("div", { class: header.class }, [
                  props.headerVariant === "default"
                    ? h(
                        "span",
                        {
                          "aria-hidden": "true",
                          class: AI_COMPANION_PANEL_MARK_CLASS,
                        },
                        [
                          h(Stars01, {
                            class: AI_COMPANION_PANEL_MARK_ICON_CLASS,
                          }),
                        ],
                      )
                    : null,
                  h(
                    KozmosText,
                    {
                      as: `h${props.titleLevel}`,
                      class: AI_COMPANION_PANEL_TITLE_CLASS,
                      id: titleId,
                      truncate: true,
                      ...header.title,
                    },
                    () => {
                      const title = slots.title?.();
                      return drawsSomething(title) ? title : "Assistant";
                    },
                  ),
                  drawsSomething(actions)
                    ? h(
                        "div",
                        {
                          class: AI_COMPANION_PANEL_ACTIONS_CLASS,
                          "data-slot": "ai-companion-actions",
                        },
                        actions,
                      )
                    : null,
                  closes()
                    ? h(
                        KozmosIconButton,
                        {
                          "aria-label": props.closeLabel,
                          class: AI_COMPANION_PANEL_CLOSE_CLASS,
                          onClick: () => emit("close"),
                          type: "button",
                          ...AI_COMPANION_PANEL_CLOSE_LOOK,
                        },
                        () =>
                          h(XClose, {
                            "aria-hidden": "true",
                            size: AI_COMPANION_PANEL_CLOSE_ICON_SIZE,
                          }),
                      )
                    : null,
                ]),
              ]),
              drawsSomething(banner)
                ? h(
                    "div",
                    {
                      class: AI_COMPANION_PANEL_BANNER_CLASS,
                      "data-slot": "ai-companion-banner",
                    },
                    banner,
                  )
                : null,
              slots.default?.(),
            ],
          ),
        ];
      });
    };
  },
});
