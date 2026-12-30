import {
  defineComponent,
  h,
  normalizeClass,
  type SlotsType,
  type VNode,
} from "vue";
import {
  cn,
  POI_CARD_ACTIONS_CLASS,
  POI_CARD_BADGES_CLASS,
  POI_CARD_CLASS,
  poiCardDescriptionClass,
  POI_CARD_IMAGE_CLASS,
  POI_CARD_IMAGE_FRAME_CLASS,
  POI_CARD_PADDING,
  POI_CARD_SELECT_CLASS,
  POI_CARD_SUBTITLE_CLASS,
  POI_CARD_TITLE_CLASS,
  POI_CARD_TITLES_CLASS,
  poiCardHeaderClass,
} from "#kozmos-recipes";
import { useKozmosAnalytics } from "../AnalyticsProvider/AnalyticsProvider";
import {
  KozmosCard,
  KozmosCardContent,
  KozmosCardFooter,
  KozmosCardHeader,
} from "../Card/Card";
import { KozmosDensityScope } from "../DensityScope/DensityScope";
import { KozmosHeading } from "../Heading/Heading";
import { KozmosText } from "../Text/Text";
import { useListens } from "../FieldWrapper/fieldModel";
import { drawn } from "../drawn";

/**
 * Vue's counterpart of React's POICard: a place's quick card, an `article`
 * on a Card under a touch KozmosDensityScope (decision 89), drawn from the
 * same recipe (`recipes/poi-card.ts`): an optional hero image, the title
 * (a level-3 heading), the subtitle, the `badges` and `description` slots,
 * then the `actions` slot in the card's footer.
 *
 * With a `click` listener (React's `onClick`), the card's identity, all but
 * its actions, is one button named by `selection-label`, and each press is
 * reported to the nearest KozmosAnalyticsProvider as `poi_selected` with
 * the title and subtitle before the listener hears it, as React's does.
 * Attributes land on the card; an app's `role` wins. React's `children` is
 * never drawn, so the default slot is declared and not drawn, as React's is.
 */
export const KozmosPOICard = defineComponent({
  name: "KozmosPOICard",
  inheritAttrs: false,
  props: {
    imageUrl: { type: String, default: undefined },
    /** The hero image's text alternative; the title unless given. */
    imageAlt: { type: String, default: undefined },
    title: { type: String, required: true },
    subtitle: { type: String, default: undefined },
    selectionLabel: { type: String, default: undefined },
  },
  emits: {
    /** React's onClick: the card's identity was pressed. */
    click: (_event: MouseEvent) => true,
  },
  slots: Object as SlotsType<{
    description?: () => VNode[];
    badges?: () => VNode[];
    actions?: () => VNode[];
    default?: () => VNode[];
  }>,
  setup(props, { attrs, emit, slots }) {
    const { trackEvent } = useKozmosAnalytics();
    const selectable = useListens("onClick");
    return () => {
      const { class: className, ...rest } = attrs;
      const description = drawn(slots.description?.());
      const badges = drawn(slots.badges?.());
      const actions = drawn(slots.actions?.());
      const identity = [
        props.imageUrl
          ? h("div", { class: POI_CARD_IMAGE_FRAME_CLASS }, [
              h("img", {
                alt: props.imageAlt ?? props.title,
                class: POI_CARD_IMAGE_CLASS,
                src: props.imageUrl,
              }),
            ])
          : null,
        h(
          KozmosCardHeader,
          { class: poiCardHeaderClass(!!(description || actions)) },
          () => [
            h("div", { class: POI_CARD_TITLES_CLASS }, [
              h(
                KozmosHeading,
                { class: POI_CARD_TITLE_CLASS, level: 3 },
                () => props.title,
              ),
              props.subtitle
                ? h(
                    KozmosText,
                    { class: POI_CARD_SUBTITLE_CLASS },
                    () => props.subtitle,
                  )
                : null,
            ]),
            badges ? h("div", { class: POI_CARD_BADGES_CLASS }, badges) : null,
          ],
        ),
        description
          ? h(
              KozmosCardContent,
              { class: poiCardDescriptionClass(!!actions) },
              () => description,
            )
          : null,
      ];
      return h(KozmosDensityScope, { density: "touch", asChild: true }, () => [
        h(
          KozmosCard,
          {
            class: cn(POI_CARD_CLASS, normalizeClass(className)),
            padding: POI_CARD_PADDING,
            role: "article",
            ...rest,
          },
          () => [
            selectable()
              ? h(
                  "button",
                  {
                    "aria-label": props.selectionLabel,
                    class: POI_CARD_SELECT_CLASS,
                    type: "button",
                    onClick: (event: MouseEvent) => {
                      trackEvent("POICard", "poi_selected", {
                        title: props.title,
                        subtitle: props.subtitle,
                      });
                      emit("click", event);
                    },
                  },
                  identity,
                )
              : h("div", null, identity),
            actions
              ? h(
                  KozmosCardFooter,
                  { class: POI_CARD_ACTIONS_CLASS },
                  () => actions,
                )
              : null,
          ],
        ),
      ]);
    };
  },
});
