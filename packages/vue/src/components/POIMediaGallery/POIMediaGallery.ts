import {
  defineComponent,
  getCurrentInstance,
  h,
  normalizeClass,
  onBeforeUnmount,
  onMounted,
  ref,
  shallowRef,
  useId,
  watch,
  type PropType,
  type SlotsType,
  type VNode,
} from "vue";
import type { POIMediaPresentation } from "@kozmos-ds/product-contracts";
import { ChevronLeft, ChevronRight } from "@kozmos-ds/icons/vue";
import {
  alignPOIMediaImage,
  cn,
  nearestPOIMediaImage,
  POI_MEDIA_GALLERY_ARROW_CLASS,
  POI_MEDIA_GALLERY_CLASS,
  POI_MEDIA_GALLERY_CONTROLS_CLASS,
  POI_MEDIA_GALLERY_IMAGE_CLASS,
  POI_MEDIA_GALLERY_ITEM_CLASS,
  POI_MEDIA_GALLERY_LIST_CLASS,
  POI_MEDIA_GALLERY_POSITION_CLASS,
  POI_MEDIA_GALLERY_TOOLBAR_CLASS,
  POI_MEDIA_GALLERY_UNAVAILABLE_CLASS,
  poiMediaBoundedIndex,
  poiMediaKeyIndex,
  poiMediaUnavailableName,
  watchPOIMediaStrip,
} from "#kozmos-recipes";
import { KozmosDensityScope } from "../DensityScope/DensityScope";
import { KozmosIconButton } from "../IconButton/IconButton";

/**
 * One photo, or, once it fails to load, the words that say so in its place,
 * named for what it showed. Keyed by its source, so a new photo is tried
 * afresh. Internal, as React's MediaImage is.
 */
const MediaImage = defineComponent({
  name: "KozmosPOIMediaImage",
  props: {
    item: { type: Object as PropType<POIMediaPresentation>, required: true },
    eager: { type: Boolean, required: true },
    unavailableLabel: { type: String, required: true },
  },
  setup(props) {
    const failed = ref(false);
    return () =>
      failed.value
        ? h(
            "div",
            {
              class: POI_MEDIA_GALLERY_UNAVAILABLE_CLASS,
              role: "img",
              "aria-label": poiMediaUnavailableName(
                props.item.alt,
                props.unavailableLabel,
              ),
            },
            props.unavailableLabel,
          )
        : h("img", {
            alt: props.item.alt,
            class: POI_MEDIA_GALLERY_IMAGE_CLASS,
            loading: props.eager ? "eager" : "lazy",
            src: props.item.src,
            onError: () => {
              failed.value = true;
            },
          });
  },
});

/**
 * Vue's counterpart of React's POIMediaGallery: a place's photos in a strip
 * that scrolls sideways, one at a time, drawn as React's draws it from the
 * same recipe (`recipes/poi-media-gallery.ts`) under a touch
 * KozmosDensityScope (decision 89). Above the strip, its position said
 * politely ("2 of 5", `positionLabel`) and, with more than one photo, the
 * previous and next buttons, each disabled at its end. The strip is one
 * focus stop: the arrows move a photo at a time, in the reading direction,
 * Home and End to either end; a scroll that lands on a photo makes it the
 * current one, and a photo that fails to load says `unavailableLabel` in its
 * place. With no photos it draws nothing.
 *
 * `v-model:activeIndex` is React's `activeIndex` with
 * `onActiveIndexChange`, as the bridge bound it: bound with a listener the
 * gallery only asks for a photo, starting from `defaultActiveIndex` while
 * the model is unset; given the index alone it shows that one; unbound it
 * keeps its own, from `defaultActiveIndex`. A change is told only when
 * there is one; a press on the photo already current scrolls back to it.
 *
 * React's `children` is never drawn, so the default slot is declared and
 * not drawn, as React's is. Attributes land on the `<section>`.
 */
export const KozmosPOIMediaGallery = defineComponent({
  name: "KozmosPOIMediaGallery",
  inheritAttrs: false,
  props: {
    media: {
      type: Array as PropType<readonly POIMediaPresentation[]>,
      required: true,
    },
    label: { type: String, required: true },
    /** The photo shown: `v-model:activeIndex`. */
    activeIndex: { type: Number, default: undefined },
    defaultActiveIndex: { type: Number, default: 0 },
    previousLabel: { type: String, default: "Previous image" },
    nextLabel: { type: String, default: "Next image" },
    /** Names the buttons' group; unset, `"<label> controls"`, as React's. */
    controlsLabel: { type: String, default: undefined },
    unavailableLabel: { type: String, default: "Image unavailable" },
    /** What the counter says, given the photo's place and the count. */
    positionLabel: {
      type: Function as PropType<(current: number, total: number) => string>,
      required: true,
    },
  },
  emits: {
    /** React's onActiveIndexChange: `v-model:activeIndex`. */
    "update:activeIndex": (_index: number) => true,
  },
  slots: Object as SlotsType<{
    /** React's `children`, which its gallery never draws. */
    default?: () => VNode[];
  }>,
  setup(props, { attrs, emit }) {
    const instance = getCurrentInstance();
    // The bridge's binding, as Vue's defineModel binds a model: bound with
    // a listener, the model is the parent's even while it is unset, which
    // then shows `defaultActiveIndex`.
    const bound = () => {
      const given = instance?.vnode.props ?? {};
      return (
        ("activeIndex" in given || "active-index" in given) &&
        !!(given["onUpdate:activeIndex"] ?? given["onUpdate:active-index"])
      );
    };
    const given = () =>
      props.activeIndex ?? (bound() ? props.defaultActiveIndex : undefined);
    const controlled = () => given() !== undefined;
    const internalIndex = ref(props.defaultActiveIndex);
    // Where the last scroll landed, a new one each time, as React's state.
    const observation = shallowRef({ index: 0 });
    const list = ref<HTMLUListElement | null>(null);
    const currentIndex = () =>
      poiMediaBoundedIndex(
        controlled() ? (given() as number) : internalIndex.value,
        props.media.length,
      );
    let latestIndex = currentIndex();
    let scrollSource: "native" | "command" | null = null;
    const mediaKey = () => JSON.stringify(props.media.map((item) => item.id));
    let previousMedia = "";
    const galleryId = useId();

    // After each draw that moves the photo, as React's layout effect.
    const align = () => {
      const index = currentIndex();
      latestIndex = index;
      if (!controlled() && internalIndex.value !== index)
        internalIndex.value = index;
      // Natural scrolling updates both indices together; do not fight the
      // gesture. Buttons, an external controlled value, or a rejected
      // controlled request leave them different and require alignment.
      if (
        scrollSource !== "native" ||
        index !== observation.value.index ||
        previousMedia !== mediaKey()
      )
        alignPOIMediaImage(list.value, index);
      scrollSource = null;
      previousMedia = mediaKey();
    };
    // The strip's size and direction keep the photo in place.
    let unwatchStrip: (() => void) | undefined;
    const watchStrip = () => {
      unwatchStrip?.();
      unwatchStrip = undefined;
      const strip = list.value;
      if (!strip || typeof ResizeObserver === "undefined") return;
      unwatchStrip = watchPOIMediaStrip(strip, () => latestIndex);
    };
    onMounted(() => {
      align();
      watchStrip();
    });
    watch(
      [
        currentIndex,
        observation,
        mediaKey,
        controlled,
        () => internalIndex.value,
      ],
      align,
      { flush: "post" },
    );
    watch(() => props.media.length > 0, watchStrip, { flush: "post" });
    onBeforeUnmount(() => unwatchStrip?.());

    const selectIndex = (
      index: number,
      source: "native" | "command" = "command",
    ) => {
      const current = currentIndex();
      const next = poiMediaBoundedIndex(index, props.media.length);
      if (next === current) {
        if (source === "command") alignPOIMediaImage(list.value, current);
        return;
      }
      scrollSource = source;
      if (!controlled()) internalIndex.value = next;
      emit("update:activeIndex", next);
    };

    const onScroll = () => {
      const strip = list.value;
      if (!strip) return;
      const nearest = nearestPOIMediaImage(strip);
      // An acknowledgement of our own alignment must not schedule another;
      // a fresh observation lets a controlled parent reject the same index
      // more than once.
      if (nearest !== currentIndex()) {
        observation.value = { index: nearest };
        selectIndex(nearest, "native");
      }
    };

    const onKeydown = (event: KeyboardEvent) => {
      const next = poiMediaKeyIndex(event, currentIndex(), props.media.length);
      if (next !== null) {
        event.preventDefault();
        selectIndex(next);
      }
    };

    return () => {
      const { class: className, ...rest } = attrs;
      const { media } = props;
      if (media.length === 0) return null;
      const index = currentIndex();
      const arrow = (
        Icon: typeof ChevronLeft,
        name: string,
        disabled: boolean,
        to: number,
      ) =>
        h(
          KozmosIconButton,
          {
            "aria-controls": galleryId,
            "aria-label": name,
            variant: "outline",
            emotion: "neutral",
            disabled,
            onClick: () => selectIndex(to),
            type: "button",
          },
          {
            default: () => [
              h(Icon, {
                "aria-hidden": "true",
                class: POI_MEDIA_GALLERY_ARROW_CLASS,
                size: 20,
              }),
            ],
          },
        );
      return h(
        KozmosDensityScope,
        { density: "touch", asChild: true },
        {
          default: () => [
            h(
              "section",
              {
                "aria-label": props.label,
                class: cn(POI_MEDIA_GALLERY_CLASS, normalizeClass(className)),
                ...rest,
              },
              [
                h("div", { class: POI_MEDIA_GALLERY_TOOLBAR_CLASS }, [
                  h(
                    "p",
                    {
                      "aria-live": "polite",
                      "aria-atomic": "true",
                      class: POI_MEDIA_GALLERY_POSITION_CLASS,
                    },
                    props.positionLabel(index + 1, media.length),
                  ),
                  media.length > 1
                    ? h(
                        "div",
                        {
                          "aria-label":
                            props.controlsLabel ?? `${props.label} controls`,
                          class: POI_MEDIA_GALLERY_CONTROLS_CLASS,
                          role: "group",
                        },
                        [
                          arrow(
                            ChevronLeft,
                            props.previousLabel,
                            index === 0,
                            index - 1,
                          ),
                          arrow(
                            ChevronRight,
                            props.nextLabel,
                            index === media.length - 1,
                            index + 1,
                          ),
                        ],
                      )
                    : null,
                ]),
                h(
                  "ul",
                  {
                    tabindex: 0,
                    "aria-label": props.label,
                    ref: list,
                    id: galleryId,
                    class: POI_MEDIA_GALLERY_LIST_CLASS,
                    onScroll,
                    onKeydown,
                  },
                  media.map((item, position) =>
                    h(
                      "li",
                      {
                        class: POI_MEDIA_GALLERY_ITEM_CLASS,
                        "data-active": position === index || undefined,
                        "aria-current": position === index ? "true" : undefined,
                        key: item.id,
                      },
                      [
                        h(MediaImage, {
                          key: item.src,
                          item,
                          eager: position === index,
                          unavailableLabel: props.unavailableLabel,
                        }),
                      ],
                    ),
                  ),
                ),
              ],
            ),
          ],
        },
      );
    };
  },
});
