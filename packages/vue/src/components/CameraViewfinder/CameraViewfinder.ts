import { defineComponent, h, type SlotsType, type VNode } from "vue";
import {
  VIEWFINDER_PHOTO_SIZE,
  VIEWFINDER_SHUTTER,
  VIEWFINDER_SHUTTER_DISC,
  VIEWFINDER_SHUTTER_RING,
  VIEWFINDER_WORDS,
} from "#kozmos-recipes";
import { KozmosButton } from "../Button/Button";
import {
  viewfinderChrome,
  viewfinderProps,
} from "../ScannerViewfinder/viewfinder-chrome";
import { spinnerArc } from "../Spinner/SpinnerArc";
import { KozmosText } from "../Text/Text";

/**
 * Vue's counterpart of React's CameraViewfinder: what is drawn over a camera
 * while a person takes a photo. Its picture is dimmed but for a clear square
 * 326 wide, with a close button and a title over it, and at its foot a card
 * with a hint and the shutter. It fills the box it is put in.
 *
 * It draws and does nothing else. Your app asks for the camera, puts its
 * picture in the default slot, and takes the photo on `shutter`.
 */
export const KozmosCameraViewfinder = defineComponent({
  name: "KozmosCameraViewfinder",
  inheritAttrs: false,
  props: {
    ...viewfinderProps,
    /** The shutter's words, under it and its name: "Take the photo". */
    shutterLabel: { type: String, required: true },
    /** Your app is taking the picture: the shutter turns an arc and emits no
     *  second press. It keeps focus. */
    busy: { type: Boolean, default: undefined },
  },
  emits: {
    /** The close button is pressed. */
    close: () => true,
    /** The shutter is pressed: take the picture. */
    shutter: () => true,
  },
  slots: Object as SlotsType<{
    /** The camera's picture, a `<video>` you start and stop. It fills the
     *  part. */
    default?: () => VNode[];
  }>,
  setup(props, { attrs, emit, slots }) {
    return () =>
      viewfinderChrome(props, attrs, {
        size: VIEWFINDER_PHOTO_SIZE,
        onClose: () => emit("close"),
        feed: slots.default?.(),
        shutter: h("div", { style: VIEWFINDER_SHUTTER }, [
          h(
            KozmosButton,
            {
              type: "button",
              variant: "ghost",
              // No size of a button's own: 72 under any density. React's takes
              // null for that; Vue's type doesn't name it.
              size: null as unknown as undefined,
              "aria-label": props.shutterLabel,
              "aria-busy": props.busy || undefined,
              "aria-disabled": props.busy || undefined,
              onClick: () => {
                if (!props.busy) emit("shutter");
              },
              style: VIEWFINDER_SHUTTER_RING,
            },
            () =>
              h(
                "span",
                { style: VIEWFINDER_SHUTTER_DISC },
                props.busy ? [spinnerArc({ size: 32 })] : undefined,
              ),
          ),
          // The button's name already says it.
          h(
            KozmosText,
            {
              size: "sm",
              align: "center",
              "aria-hidden": "true",
              style: VIEWFINDER_WORDS,
            },
            () => props.shutterLabel,
          ),
        ]),
      });
  },
});
