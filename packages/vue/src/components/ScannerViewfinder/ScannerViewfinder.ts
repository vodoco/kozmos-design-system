import { defineComponent, type SlotsType, type VNode } from "vue";
import { VIEWFINDER_SCAN_SIZE } from "#kozmos-recipes";
import { viewfinderChrome, viewfinderProps } from "./viewfinder-chrome";

/**
 * Vue's counterpart of React's ScannerViewfinder: what is drawn over a camera
 * while a person scans a code. Its picture is dimmed but for a clear square
 * 250 wide, with a close button and a title over it, and a card with a hint
 * and one action at its foot. It fills the box it is put in.
 *
 * It draws and does nothing else. Your app asks for the camera, puts its
 * picture in the default slot, reads the code and says when it has one.
 */
export const KozmosScannerViewfinder = defineComponent({
  name: "KozmosScannerViewfinder",
  inheritAttrs: false,
  props: {
    ...viewfinderProps,
    /** Your scanner has read a code: the square's edge turns green, with a
     *  tick in its middle. Change the hint with it, so it is said too. */
    detected: { type: Boolean, default: undefined },
  },
  emits: {
    /** The close button is pressed. */
    close: () => true,
  },
  slots: Object as SlotsType<{
    /** The camera's picture, a `<video>` you start and stop. It fills the
     *  part. */
    default?: () => VNode[];
    /** One way on without the camera, under the hint: a link Button such as
     *  "Enter a code instead". */
    action?: () => VNode[];
  }>,
  setup(props, { attrs, emit, slots }) {
    return () =>
      viewfinderChrome(props, attrs, {
        size: VIEWFINDER_SCAN_SIZE,
        onClose: () => emit("close"),
        feed: slots.default?.(),
        detected: props.detected,
        action: slots.action?.(),
      });
  },
});
