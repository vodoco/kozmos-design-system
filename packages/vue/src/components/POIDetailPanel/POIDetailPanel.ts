import {
  defineComponent,
  h,
  normalizeClass,
  onMounted,
  ref,
  shallowRef,
  useId,
  watch,
  type PropType,
  type SlotsType,
  type VNode,
} from "vue";
import type {
  POIAction,
  POIDetailsPresentation,
  POIPresentation,
  POISupplementaryAction,
} from "@kozmos-ds/product-contracts";
import {
  Bookmark,
  Heart,
  NavigationPointer01 as Navigation,
  XClose,
} from "@kozmos-ds/icons/vue";
import {
  cn,
  givenIcon,
  impliedLive,
  isPOIDetailToggle,
  POI_DETAIL_ACTIONS_CLASS,
  POI_DETAIL_AVAILABILITY_CLASS,
  POI_DETAIL_BODY_CLASS,
  POI_DETAIL_BREAKDOWN_CLASS,
  poiDetailClass,
  POI_DETAIL_COLUMNS_CLASS,
  POI_DETAIL_ESTIMATE_CLASS,
  POI_DETAIL_GO_ICON_SIZE,
  POI_DETAIL_HEADER_CLASS,
  POI_DETAIL_HEADER_ICON_SIZE,
  POI_DETAIL_HOST_ICON_CLASS,
  POI_DETAIL_IDENTITY_CLASS,
  POI_DETAIL_INTRO_CLASS,
  POI_DETAIL_LOCATION_CLASS,
  POI_DETAIL_LOGO_CLASS,
  POI_DETAIL_MAIN_CLASS,
  POI_DETAIL_MESSAGE_CLASS,
  POI_DETAIL_RESTRICTIONS_CLASS,
  POI_DETAIL_SECTION_HEADING_CLASS,
  POI_DETAIL_TITLE_CLASS,
  POI_DETAIL_WAIT_CLASS,
  poiDetailActionClass,
  poiDetailActionLook,
  poiDetailActionWords,
  poiDetailBreakdown,
  poiDetailHasBody,
  POI_DETAIL_HEADER_ACTIONS_CLASS,
  poiDetailLocation,
  poiDetailMessages,
  poiDetailRestriction,
  poiDetailSectionTag,
  poiDetailToggleLook,
  poiDetailWait,
  poiDetailWaitingName,
  revealInPOIActions,
  scrollHorizontalWithKeyboard,
} from "#kozmos-recipes";
import { KozmosButton } from "../Button/Button";
import { KozmosDensityScope } from "../DensityScope/DensityScope";
import { drawsSomething } from "../drawn";
import { useListens } from "../FieldWrapper/fieldModel";
import { KozmosHeading } from "../Heading/Heading";
import { KozmosIconButton } from "../IconButton/IconButton";
import { KozmosPOIMediaGallery } from "../POIMediaGallery/POIMediaGallery";
import {
  KozmosPOIDetailContent,
  poiDetailChips,
  poiDetailSummaryStrip,
} from "./POIDetailContent";
import type {
  KozmosPOIActionState,
  KozmosPOIDetailIcons,
  KozmosPOIDetailPresentation,
} from "./types";

const TOGGLE_ICONS = { favourite: Heart, bookmark: Bookmark };

/**
 * An action's status and alert region, mounted and empty until its message
 * goes into one (GAP-226): a region inserted with its words may not be said.
 * The role's liveness is said as well (GAP-193). A loading action's wait is
 * said in the status region too, and each phase as it changes; it is drawn
 * in the action, so hidden here.
 */
const actionMessage = (
  key: string,
  state: KozmosPOIActionState | undefined,
) => {
  const { status, alert } = poiDetailMessages(state);
  const wait = poiDetailWait(state);
  return [
    h(
      "div",
      {
        key: `${key}-status`,
        role: "status",
        "aria-live": impliedLive("status"),
      },
      [
        status ? h("p", { class: POI_DETAIL_MESSAGE_CLASS }, status) : null,
        wait ? h("p", { class: POI_DETAIL_WAIT_CLASS }, wait) : null,
      ],
    ),
    h(
      "div",
      {
        key: `${key}-alert`,
        role: "alert",
        "aria-live": impliedLive("alert"),
      },
      [alert ? h("p", { class: POI_DETAIL_MESSAGE_CLASS }, alert) : null],
    ),
  ];
};

/** The place's logo, gone once it fails to load. Keyed by its source. */
const POILogo = defineComponent({
  name: "KozmosPOILogo",
  props: {
    logo: {
      type: Object as PropType<NonNullable<POIPresentation["logo"]>>,
      required: true,
    },
  },
  setup(props) {
    const failed = ref(false);
    return () =>
      failed.value
        ? null
        : h("img", {
            alt: props.logo.alt,
            class: POI_DETAIL_LOGO_CLASS,
            src: props.logo.src,
            onError: () => {
              failed.value = true;
            },
          });
  },
});

/**
 * Vue's counterpart of React's POIDetailPanel: everything a map says about
 * one place, on a card, drawn as React's draws it from the same recipe
 * (`recipes/poi-detail-panel.ts`) under a touch KozmosDensityScope (decision
 * 89). The place's name with its favourite and bookmark toggles and its
 * close; where it is; a strip of actions, Go first with its walk or what it
 * is waiting for (decision 248), then the product's own (`hostActions`,
 * GAP-130); at most three facts; and its photos, services, groups, hours,
 * description and tags in a body that scrolls with the card. What a place
 * does not say is not drawn. `presentation="sheet"` paints no surface of its
 * own, for a card in a sheet or a side panel (GAP-083).
 *
 * The product performs every action: `action`, `supplementaryAction` and
 * `hostAction` are told which and the place's id, and `close` asks it to
 * take the panel away. The close is drawn, and the supplementary and host
 * actions are enabled, only while something listens for them, as React's
 * are for their callbacks. Each action's state says whether it is pressed,
 * disabled or loading, and its message is said in a live region.
 *
 * `icons` gives the components the host actions, services, group items and
 * tags draw for their `iconName` (decision 290): named imports from
 * `@kozmos-ds/icons/vue`, so an app bundles only the icons its places use. A
 * name not in it draws no icon.
 *
 * Another place starts at its top, with its description closed. The default
 * slot, React's `children`, is the product's own content, last in the body
 * (GAP-131). Attributes land on the `<article>`.
 */
export const KozmosPOIDetailPanel = defineComponent({
  name: "KozmosPOIDetailPanel",
  inheritAttrs: false,
  props: {
    poi: { type: Object as PropType<POIPresentation>, required: true },
    /** Additive details; basic POI consumers do not need category-specific fields. */
    details: {
      type: Object as PropType<POIDetailsPresentation>,
      default: undefined,
    },
    actionLabels: {
      type: Object as PropType<Readonly<Record<POIAction, string>>>,
      required: true,
    },
    /** Accessible name for the horizontally scrollable action group. */
    actionsLabel: { type: String, default: "Place actions" },
    actionStates: {
      type: Object as PropType<
        Partial<Record<POIAction, KozmosPOIActionState>>
      >,
      default: () => ({}),
    },
    supplementaryActionStates: {
      type: Object as PropType<
        Partial<Record<POISupplementaryAction, KozmosPOIActionState>>
      >,
      default: () => ({}),
    },
    /** A host action's state, by its `id`. */
    hostActionStates: {
      type: Object as PropType<
        Readonly<Partial<Record<string, KozmosPOIActionState>>>
      >,
      default: () => ({}),
    },
    /** The icons the place uses, by name: `@kozmos-ds/icons/vue`'s components. */
    icons: {
      type: Object as PropType<KozmosPOIDetailIcons>,
      default: undefined,
    },
    closeLabel: { type: String, default: "Close details" },
    /** Names the photos; unset, `"<name> photos"`. */
    mediaLabel: { type: String, default: undefined },
    mediaPositionLabel: {
      type: Function as PropType<(current: number, total: number) => string>,
      default: (current: number, total: number) =>
        `Image ${current} of ${total}`,
    },
    mediaPreviousLabel: {
      type: String,
      default: "Previous image",
    },
    mediaNextLabel: { type: String, default: "Next image" },
    mediaUnavailableLabel: {
      type: String,
      default: "Image unavailable",
    },
    mediaControlsLabel: { type: String, default: undefined },
    accessRestrictionsHeading: {
      type: String,
      default: "Access restrictions",
    },
    servicesHeading: { type: String, default: "Service options" },
    readMoreLabel: { type: String, default: "Read more" },
    readLessLabel: { type: String, default: "Read less" },
    tagsLabel: { type: String, default: "Tags" },
    presentation: {
      type: String as PropType<KozmosPOIDetailPresentation>,
      default: "inline",
    },
    /**
     * 2 stands what is under the place's facts, the default slot among it,
     * beside them, in a card wide enough for both: a wide kiosk's, say. The
     * name and the card's buttons stay across the top. A card with less room,
     * or larger text, keeps the one column.
     */
    columns: { type: Number as PropType<1 | 2>, default: 1 },
    titleLevel: { type: Number as PropType<2 | 3>, default: 2 },
  },
  emits: {
    /** React's onAction: one of the place's actions was pressed. */
    action: (_action: POIAction, _poiId: string) => true,
    /** React's onSupplementaryAction: unlistened for, those are disabled. */
    supplementaryAction: (_action: POISupplementaryAction, _poiId: string) =>
      true,
    /** React's onHostAction: unlistened for, the product's own are disabled. */
    hostAction: (_actionId: string, _poiId: string) => true,
    /** React's onClose: listened for, the close button is drawn. */
    close: () => true,
  },
  slots: Object as SlotsType<{
    /** The product's own content, last in the body. */
    default?: () => VNode[];
  }>,
  setup(props, { attrs, emit, slots }) {
    const titleId = useId();
    const listensForSupplementary = useListens("onSupplementaryAction");
    const listensForHost = useListens("onHostAction");
    const listensForClose = useListens("onClose");
    const root = shallowRef<HTMLElement | null>(null);
    // Preserve scroll through resize/content refresh, but a different place
    // starts at its identity. Focus remains the responsibility of the host.
    const toTop = () => {
      if (root.value) root.value.scrollTop = 0;
    };
    onMounted(toTop);
    watch(() => props.poi.id, toTop, { flush: "post" });

    /** Favourite or bookmark, in the header. */
    const toggle = (action: "favourite" | "bookmark") => {
      const state = props.actionStates[action];
      const label = props.actionLabels[action];
      return h(
        KozmosIconButton,
        {
          key: action,
          ...poiDetailToggleLook(state?.pressed),
          "aria-label":
            poiDetailWaitingName(label, poiDetailWait(state)) ?? label,
          "aria-pressed": state?.pressed ?? false,
          disabled: state?.disabled,
          isLoading: state?.loading,
          onClick: () => emit("action", action, props.poi.id),
          type: "button",
        },
        // While it loads, its spinner is in its icon's place.
        () =>
          state?.loading
            ? []
            : [
                h(TOGGLE_ICONS[action], {
                  "aria-hidden": "true",
                  size: POI_DETAIL_HEADER_ICON_SIZE,
                }),
              ],
      );
    };

    /** One of the place's own actions, Go or another, in the strip. */
    const placeAction = (
      action: POIAction,
      breakdownLabel: string | undefined,
    ) => {
      const state = props.actionStates[action];
      const label = props.actionLabels[action];
      const navigate = action === "navigate";
      const { second, name } = poiDetailActionWords({
        action,
        label,
        wait: poiDetailWait(state),
        estimate: props.details?.travelEstimate,
        breakdownLabel,
      });
      return h(
        KozmosButton,
        {
          key: action,
          class: poiDetailActionClass(navigate),
          disabled: state?.disabled,
          isLoading: state?.loading,
          onClick: () => emit("action", action, props.poi.id),
          type: "button",
          ...poiDetailActionLook(navigate),
          "aria-label": name,
        },
        () => [
          // The spinner takes the arrow's place.
          navigate && !state?.loading
            ? h(Navigation, {
                "aria-hidden": "true",
                size: POI_DETAIL_GO_ICON_SIZE,
              })
            : null,
          h("span", null, [
            label,
            second
              ? h("small", { class: POI_DETAIL_ESTIMATE_CLASS }, [" ", second])
              : null,
          ]),
        ],
      );
    };

    /** A supplementary action or one of the product's own. */
    const furtherAction = (
      key: string,
      label: string,
      state: KozmosPOIActionState | undefined,
      disabled: boolean | undefined,
      press: () => void,
      icon?: () => VNode | null,
    ) =>
      h(
        KozmosButton,
        {
          key,
          class: poiDetailActionClass(),
          ...poiDetailActionLook(),
          type: "button",
          disabled,
          isLoading: state?.loading,
          onClick: press,
          "aria-label": poiDetailWaitingName(label, poiDetailWait(state)),
        },
        () => [state?.loading ? null : icon?.(), label],
      );

    return () => {
      const { class: className, ...rest } = attrs;
      const { poi, details, icons, titleLevel } = props;
      const actions = poi.actions.filter(
        (action) => !isPOIDetailToggle(action),
      );
      const supplementary = details?.supplementaryActions ?? [];
      const hostActions = details?.hostActions ?? [];
      const breakdownLabel = poiDetailBreakdown(
        actions,
        details?.travelEstimate,
      );
      const locationLabel = poiDetailLocation(poi);
      const restriction = poiDetailRestriction(poi);
      const own = slots.default?.();
      const main = [
        h("div", { class: POI_DETAIL_LOCATION_CLASS }, [
          locationLabel ? h("p", null, locationLabel) : null,
          poi.availabilityLabel
            ? h(
                "p",
                {
                  class: POI_DETAIL_AVAILABILITY_CLASS,
                  "data-availability": poi.availability ?? "unknown",
                },
                poi.availabilityLabel,
              )
            : null,
        ]),
        poi.description
          ? h("p", { class: POI_DETAIL_INTRO_CLASS }, poi.description)
          : null,
        actions.length + supplementary.length + hostActions.length > 0
          ? h(
              "div",
              {
                // Another place's strip starts at its first action.
                key: `actions-${poi.id}`,
                class: POI_DETAIL_ACTIONS_CLASS,
                role: "group",
                "aria-label": props.actionsLabel,
                tabindex: 0,
                onKeydown: scrollHorizontalWithKeyboard,
                onFocusCapture: revealInPOIActions,
              },
              [
                actions.map((action) => placeAction(action, breakdownLabel)),
                supplementary.map(({ action, label }) => {
                  const state = props.supplementaryActionStates[action];
                  return furtherAction(
                    action,
                    label,
                    state,
                    !listensForSupplementary() || state?.disabled,
                    () => emit("supplementaryAction", action, poi.id),
                  );
                }),
                hostActions.map(({ id, label, iconName, disabled }) => {
                  const state = props.hostActionStates[id];
                  const HostIcon = givenIcon(icons, iconName);
                  return furtherAction(
                    `host-${id}`,
                    label,
                    state,
                    !listensForHost() || disabled || state?.disabled,
                    () => emit("hostAction", id, poi.id),
                    () =>
                      HostIcon
                        ? h(HostIcon, {
                            "aria-hidden": "true",
                            class: POI_DETAIL_HOST_ICON_CLASS,
                          })
                        : null,
                  );
                }),
              ],
            )
          : null,
        breakdownLabel
          ? // Said as part of Navigate's name, after its time, so hidden
            // here rather than heard twice.
            h(
              "p",
              { "aria-hidden": "true", class: POI_DETAIL_BREAKDOWN_CLASS },
              breakdownLabel,
            )
          : null,
        poi.actions.flatMap((action) =>
          actionMessage(action, props.actionStates[action]),
        ),
        supplementary.flatMap(({ action }) =>
          actionMessage(action, props.supplementaryActionStates[action]),
        ),
        hostActions.flatMap(({ id }) =>
          actionMessage(`host-${id}`, props.hostActionStates[id]),
        ),
        poiDetailSummaryStrip(details),
      ];
      const body =
        drawsSomething(own) || poiDetailHasBody(poi, details)
          ? h("div", { class: POI_DETAIL_BODY_CLASS }, [
              restriction
                ? h(
                    "section",
                    {
                      "aria-label": props.accessRestrictionsHeading,
                      class: POI_DETAIL_RESTRICTIONS_CLASS,
                    },
                    restriction,
                  )
                : null,
              h(KozmosPOIMediaGallery, {
                key: `media-${poi.id}`,
                label: props.mediaLabel ?? `${poi.name} photos`,
                media: poi.media,
                positionLabel: props.mediaPositionLabel,
                previousLabel: props.mediaPreviousLabel,
                nextLabel: props.mediaNextLabel,
                unavailableLabel: props.mediaUnavailableLabel,
                controlsLabel: props.mediaControlsLabel,
              }),
              poi.services?.length
                ? h("section", { "aria-label": props.servicesHeading }, [
                    h(
                      poiDetailSectionTag(titleLevel),
                      { class: POI_DETAIL_SECTION_HEADING_CLASS },
                      props.servicesHeading,
                    ),
                    poiDetailChips(poi.services, icons),
                  ])
                : null,
              details
                ? h(KozmosPOIDetailContent, {
                    key: `content-${poi.id}`,
                    details,
                    icons,
                    titleLevel,
                    readMoreLabel: props.readMoreLabel,
                    readLessLabel: props.readLessLabel,
                    tagsLabel: props.tagsLabel,
                  })
                : null,
              own,
            ])
          : null;
      return h(KozmosDensityScope, { density: "touch", asChild: true }, () => [
        h(
          "article",
          {
            ref: root,
            "aria-labelledby": titleId,
            class: cn(
              poiDetailClass(props.presentation),
              normalizeClass(className),
            ),
            "data-presentation": props.presentation,
            ...rest,
          },
          [
            h("header", { class: POI_DETAIL_HEADER_CLASS }, [
              h("div", { class: POI_DETAIL_IDENTITY_CLASS }, [
                poi.logo
                  ? h(POILogo, { key: poi.logo.src, logo: poi.logo })
                  : null,
                h(
                  KozmosHeading,
                  {
                    level: titleLevel,
                    class: POI_DETAIL_TITLE_CLASS,
                    id: titleId,
                  },
                  () => poi.name,
                ),
              ]),
              h("div", { class: POI_DETAIL_HEADER_ACTIONS_CLASS }, [
                poi.actions.filter(isPOIDetailToggle).map(toggle),
                listensForClose()
                  ? h(
                      KozmosIconButton,
                      {
                        ...poiDetailToggleLook(),
                        "aria-label": props.closeLabel,
                        onClick: () => emit("close"),
                        type: "button",
                      },
                      () =>
                        h(XClose, {
                          "aria-hidden": "true",
                          size: POI_DETAIL_HEADER_ICON_SIZE,
                        }),
                    )
                  : null,
              ]),
            ]),
            ...(props.columns === 2 && body
              ? [
                  h("div", { class: POI_DETAIL_COLUMNS_CLASS }, [
                    h("div", { class: POI_DETAIL_MAIN_CLASS }, main),
                    body,
                  ]),
                ]
              : [...main, body]),
          ],
        ),
      ]);
    };
  },
});
