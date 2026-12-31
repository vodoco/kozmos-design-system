import { defineComponent, h, onMounted, ref } from "vue";
import { MarkerPin01 as MapPin } from "@kozmos-ds/icons/vue";
import { destinationImageClasses } from "#kozmos-recipes";

/**
 * The destination's picture beside its name, in RouteSummary and
 * ArrivalPanel: React's `DestinationImage`, from the same recipe
 * (`recipes/destination-image.ts`). Decorative, the name beside it carries
 * the place's identity; a picture that fails leaves a map pin of its size.
 * Draw it with its `src` for its key, so a new picture starts afresh.
 * Internal: the package does not export it.
 */
export const KozmosDestinationImage = defineComponent({
  name: "KozmosDestinationImage",
  props: { src: { type: String, required: true } },
  setup(props) {
    const failed = ref(false);
    const image = ref<HTMLImageElement | null>(null);
    // A picture that failed before the page hydrated fired an error nothing
    // heard: it mounts complete, with no width.
    onMounted(() => {
      if (image.value?.complete && image.value.naturalWidth === 0)
        failed.value = true;
    });
    return () =>
      h(
        "span",
        {
          "aria-hidden": "true",
          "data-destination-media": failed.value ? "fallback" : "image",
          class: destinationImageClasses.frame,
        },
        [
          failed.value
            ? h(MapPin, { class: destinationImageClasses.fallback })
            : h("img", {
                ref: image,
                src: props.src,
                alt: "",
                class: destinationImageClasses.image,
                onError: () => (failed.value = true),
              }),
        ],
      );
  },
});
