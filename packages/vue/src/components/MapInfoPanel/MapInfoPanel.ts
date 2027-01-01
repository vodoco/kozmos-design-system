import {
  defineComponent,
  h,
  inject,
  isRef,
  normalizeClass,
  useId,
  type PropType,
  type SlotsType,
  type VNode,
} from "vue";
import { XClose } from "@kozmos-ds/icons/vue";
import {
  cn,
  MAP_INFO_ANSWER_CLASS,
  MAP_INFO_BRAND_CLASS,
  MAP_INFO_CLOSE_CLASS,
  MAP_INFO_CLOSE_ICON_SIZE,
  MAP_INFO_CLOSE_LOOK,
  MAP_INFO_CREDITS_CLASS,
  MAP_INFO_EXTRA_CLASS,
  MAP_INFO_FAQ_CLASS,
  MAP_INFO_FOOTER_CLASS,
  MAP_INFO_HEADING_CLASS,
  MAP_INFO_INTRODUCTION_CLASS,
  MAP_INFO_LINKS_CLASS,
  MAP_INFO_PANEL_CLASS,
  MAP_INFO_QUESTION_CLASS,
  MAP_INFO_SECTION_HEADING_CLASS,
  MAP_INFO_TITLE_CLASS,
  MAP_INFO_VERSION_CLASS,
  mapInfoHasFooter,
  mapInfoHref,
} from "#kozmos-recipes";
import {
  KozmosAccordion,
  KozmosAccordionContent,
  KozmosAccordionItem,
  KozmosAccordionTrigger,
} from "../Accordion/Accordion";
import { KozmosButton } from "../Button/Button";
import { KozmosDensityScope } from "../DensityScope/DensityScope";
import { drawsSomething } from "../drawn";
import { KozmosLink } from "../Link/Link";
import { MapInfoDialogTitleKey } from "./mapInfoTitle";
import type {
  KozmosMapInfoCloseButtonRef,
  KozmosMapInfoContent,
  KozmosMapInfoEntry,
} from "./types";

/** Hands the close button on, to whichever of the three the product gave. */
function give(
  target: KozmosMapInfoCloseButtonRef | undefined,
  button: HTMLButtonElement | null,
) {
  if (typeof target === "function") target(button);
  else if (target && !isRef(target) && "current" in target)
    target.current = button;
  else if (target)
    (target as { value: HTMLButtonElement | null }).value = button;
}

/**
 * Vue's counterpart of React's MapInfoPanel: what a map says about itself,
 * drawn as React's draws it from the same recipe
 * (`recipes/map-info-panel.ts`) under a touch KozmosDensityScope (decision
 * 89). A title, an introduction, questions and answers in a KozmosAccordion
 * that opens one at a time, then the credits, the links and the versions,
 * each drawn only when `content` holds any. A credit's or link's words lead
 * somewhere only when its `href` is a safe web, mail or phone link.
 *
 * Every word is the product's, in `content`: no HTML, no provider inferred,
 * no legal copy and no version of Kozmos's own. `#brand` draws approved
 * artwork above the title and `#extra` the product's own content at the
 * panel's foot; a slot that draws nothing leaves its box out.
 *
 * It is a region named by its title, until KozmosMapInfo draws it in its
 * dialog, which the same title then names. Its close button emits `close`;
 * `close-button-ref` hands that button to a product that has to focus it.
 * `v-model:expandedFAQ` is React's `expandedFAQ` with `onExpandedFAQChange`:
 * the open question's id, or `""` for none; unset, the panel keeps its own.
 *
 * React's `children` is never drawn, so the default slot is declared and not
 * drawn, as React's is. Attributes land on the `<section>`.
 */
export const KozmosMapInfoPanel = defineComponent({
  name: "KozmosMapInfoPanel",
  inheritAttrs: false,
  props: {
    content: {
      type: Object as PropType<KozmosMapInfoContent>,
      required: true,
    },
    closeLabel: { type: String, default: "Close information" },
    faqLabel: { type: String, default: "Frequently asked questions" },
    copyrightLabel: { type: String, default: "Copyright" },
    /** The open question's id: `v-model:expandedFAQ`. */
    expandedFAQ: { type: String, default: undefined },
    /** The close button itself, for a product that has to focus it. */
    closeButtonRef: {
      type: [Function, Object] as PropType<KozmosMapInfoCloseButtonRef>,
      default: undefined,
    },
    /** The title's id, which names the region. */
    titleId: { type: String, default: undefined },
  },
  emits: {
    /** React's onExpandedFAQChange: the question opened, or `""`. */
    "update:expandedFAQ": (_id: string) => true,
    /** React's onClose: the close button was pressed. */
    close: () => true,
  },
  slots: Object as SlotsType<{
    /** Approved artwork; the product names a meaningful logo itself. */
    brand?: () => VNode[];
    /**
     * The product's own content, last in the panel, at its foot: on a kiosk a
     * `KozmosScanCard` that opens this map on the visitor's phone. Web only
     * (decision 354).
     */
    extra?: () => VNode[];
    /** React's `children`, which its panel never draws. */
    default?: () => VNode[];
  }>,
  setup(props, { attrs, emit, slots }) {
    const generatedId = useId();
    const DialogTitle = inject(MapInfoDialogTitleKey, undefined);
    const setCloseButton = (instance: unknown) => {
      const element = (instance as { $el?: unknown } | null)?.$el;
      give(
        props.closeButtonRef,
        element instanceof HTMLElement ? (element as HTMLButtonElement) : null,
      );
    };
    const entry = (item: KozmosMapInfoEntry) => {
      const href = mapInfoHref(item.href);
      return h("li", { key: item.id }, [
        href
          ? h(KozmosLink, { href }, () => item.label)
          : h("span", null, item.label),
      ]);
    };
    return () => {
      const { class: className, ...rest } = attrs;
      const { content } = props;
      const headingId = props.titleId ?? generatedId;
      const heading = () =>
        h(
          "h2",
          // Inside the dialog its title gives the id.
          {
            ...(DialogTitle ? {} : { id: headingId }),
            class: MAP_INFO_TITLE_CLASS,
          },
          content.title,
        );
      const brand = slots.brand?.();
      const extra = slots.extra?.();
      return h(KozmosDensityScope, { density: "touch", asChild: true }, () => [
        h(
          "section",
          {
            class: cn(MAP_INFO_PANEL_CLASS, normalizeClass(className)),
            "aria-labelledby": DialogTitle ? undefined : headingId,
            ...rest,
          },
          [
            h("div", { class: MAP_INFO_CLOSE_CLASS }, [
              h(
                KozmosButton,
                {
                  ref: setCloseButton,
                  ...MAP_INFO_CLOSE_LOOK,
                  "aria-label": props.closeLabel,
                  onClick: () => emit("close"),
                },
                () =>
                  h(XClose, {
                    "aria-hidden": "true",
                    size: MAP_INFO_CLOSE_ICON_SIZE,
                  }),
              ),
            ]),
            h("div", { class: MAP_INFO_HEADING_CLASS }, [
              drawsSomething(brand)
                ? h("div", { class: MAP_INFO_BRAND_CLASS }, brand)
                : null,
              DialogTitle ? h(DialogTitle, null, heading) : heading(),
            ]),
            content.introduction
              ? h(
                  "p",
                  { class: MAP_INFO_INTRODUCTION_CLASS },
                  content.introduction,
                )
              : null,
            content.faqs?.length
              ? h("div", { class: MAP_INFO_FAQ_CLASS }, [
                  h(
                    "h3",
                    { class: MAP_INFO_SECTION_HEADING_CLASS },
                    props.faqLabel,
                  ),
                  h(
                    KozmosAccordion,
                    {
                      type: "single",
                      collapsible: true,
                      modelValue: props.expandedFAQ,
                      "onUpdate:modelValue": (id: string | string[]) =>
                        emit("update:expandedFAQ", id as string),
                    },
                    () =>
                      content.faqs!.map((faq) =>
                        h(
                          KozmosAccordionItem,
                          { key: faq.id, value: faq.id },
                          () => [
                            h(
                              KozmosAccordionTrigger,
                              { class: MAP_INFO_QUESTION_CLASS },
                              () => faq.question,
                            ),
                            h(
                              KozmosAccordionContent,
                              { class: MAP_INFO_ANSWER_CLASS },
                              () => faq.answer,
                            ),
                          ],
                        ),
                      ),
                  ),
                ])
              : null,
            mapInfoHasFooter(content)
              ? h("footer", { class: MAP_INFO_FOOTER_CLASS }, [
                  content.credits?.length
                    ? h("div", null, [
                        h(
                          "h3",
                          { class: MAP_INFO_SECTION_HEADING_CLASS },
                          props.copyrightLabel,
                        ),
                        h(
                          "ul",
                          { class: MAP_INFO_CREDITS_CLASS },
                          content.credits.map(entry),
                        ),
                      ])
                    : null,
                  content.links?.length
                    ? h(
                        "ul",
                        { class: MAP_INFO_LINKS_CLASS },
                        content.links.map(entry),
                      )
                    : null,
                  // Text nodes as React's `{label}: {value}` lays them out.
                  content.versions?.map((version) =>
                    h("p", { key: version.id, class: MAP_INFO_VERSION_CLASS }, [
                      version.label,
                      ": ",
                      version.value,
                    ]),
                  ),
                ])
              : null,
            drawsSomething(extra)
              ? h("div", { class: MAP_INFO_EXTRA_CLASS }, extra)
              : null,
          ],
        ),
      ]);
    };
  },
});
