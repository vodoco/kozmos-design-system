import {
  defineComponent,
  h,
  normalizeClass,
  type PropType,
  type SlotsType,
} from "vue";
import {
  cn,
  SIGNAL_METER_CLASS,
  SIGNAL_METER_DESCRIPTION_CLASS,
  signalMeterAria,
  signalMeterFill,
  signalMeterValue,
} from "#kozmos-recipes";
import { KozmosProgressBar } from "../Progress/ProgressBar";
import { KozmosTag } from "../Tag/Tag";
import type { KozmosEmotion } from "../Tag/types";

/**
 * Vue's counterpart of React's SignalMeter: how strongly a thing is heard now,
 * such as a beacon while a person walks towards it. One bar that fills, with
 * its reading in a Tag over it and a line of muted words under it, from the
 * recipe React draws (`recipes/signal-meter.ts`) and Progress's own bar. A
 * screen reader finds one meter that says one sentence, `value-text`, else the
 * `description`, else the `reading`, and is not told each time it changes.
 */
export const KozmosSignalMeter = defineComponent({
  name: "KozmosSignalMeter",
  inheritAttrs: false,
  props: {
    /** What is measured ("Signal strength"): the meter's name, not drawn. */
    label: { type: String, required: true },
    /** How strong it is now, 0 to 100. Out of range it is the nearer end. */
    value: { type: Number, required: true },
    /** What that strength means, in the bar and in the reading's Tag. */
    tone: { type: String as PropType<KozmosEmotion>, default: undefined },
    /** The reading itself, in a Tag over the bar: "−58 dBm". */
    reading: { type: String, default: undefined },
    /** A line of muted words under the bar. */
    description: { type: String, default: undefined },
    /** The value as a screen reader says it after `label`. */
    valueText: { type: String, default: undefined },
  },
  slots: Object as SlotsType<Record<never, never>>,
  setup(props, { attrs }) {
    return () => {
      const { class: className, ...rest } = attrs;
      const { description, label, reading, tone } = props;
      const strength = signalMeterValue(props.value);
      return h(
        "div",
        {
          class: cn(SIGNAL_METER_CLASS, normalizeClass(className)),
          ...signalMeterAria(
            label,
            strength,
            props.valueText ?? (description || reading),
          ),
          ...rest,
        },
        [
          reading
            ? h(
                KozmosTag,
                { "aria-hidden": "true", emotion: tone, variant: "secondary" },
                // "−58 dBm" runs its own way, whatever the page's.
                () => h("bdi", reading),
              )
            : null,
          h(KozmosProgressBar, {
            "aria-hidden": "true",
            fill: signalMeterFill(tone),
            percentage: strength,
            value: strength,
          }),
          description
            ? h(
                "span",
                {
                  "aria-hidden": "true",
                  class: SIGNAL_METER_DESCRIPTION_CLASS,
                },
                description,
              )
            : null,
        ],
      );
    };
  },
});
