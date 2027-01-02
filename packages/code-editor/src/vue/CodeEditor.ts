import { KozmosButton, KozmosFieldWrapper } from "@kozmos-ds/vue";
import {
  computed,
  defineComponent,
  h,
  nextTick,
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
import {
  checkJson,
  errorWords,
  lineStarts,
  numberBlocks,
  plain,
  textBlocks,
  wordsOf,
  type CodeEditorWords,
  type JsonError,
} from "../core";
import {
  boxState,
  createEditor,
  describedBy,
  doneWords,
  FIELD,
  heights,
  linesAbove,
  MAX_ROWS,
  ownError,
  ROWS,
  type Done,
} from "../edit";

const INERT = { inert: true, "aria-hidden": "true" } as const;

/** Blocks of lines, each of which changes by itself. */
const lines = (blocks: readonly string[], props: object = {}) =>
  h(
    "div",
    { class: "kozmos-code-editor-lines", ...props },
    blocks.map((block, index) => h("div", { key: index }, block)),
  );

/**
 * A small editor for JSON (GAP-498, decision 355): line numbers, colours by
 * kind, and the first error marked on its line and said under it. React's
 * `CodeEditor` draws the same elements. It is a `<textarea>`, so typing, undo
 * and selection are the browser's; Tab leaves it as it leaves any field.
 * `v-model` is its text; without one it starts with `default-value` and keeps
 * what is typed. `class` and `style` go to the field around it, every other
 * attribute and listener to the `<textarea>`.
 */
export const KozmosCodeEditor = /* @__PURE__ */ defineComponent({
  name: "KozmosCodeEditor",
  inheritAttrs: false,
  props: {
    /** The text, `v-model`: React's `value`. Line breaks come back as `\n`. */
    modelValue: { type: String, default: undefined },
    /** The text to start from, where the editor keeps it. */
    defaultValue: { type: String, default: "" },
    /** The field's name, over it. */
    label: { type: String, required: true },
    /** Keep the label for a screen reader alone. */
    hideLabel: { type: Boolean, default: false },
    /** A line under the label. The `#description` slot takes its place. */
    description: { type: String, default: undefined },
    /** The app's own error: its words take the place of the editor's. */
    error: {
      type: [String, Boolean] as PropType<boolean | string>,
      default: undefined,
    },
    readOnly: { type: Boolean, default: false },
    disabled: { type: Boolean, default: false },
    required: { type: Boolean, default: false },
    /** The lines it has room for at least. */
    rows: { type: Number, default: ROWS },
    /** The lines it grows to before it scrolls. */
    maxRows: { type: Number, default: MAX_ROWS },
    /** What the app says at the top of it: "Saved". The `#status` slot takes its place. */
    status: { type: String, default: undefined },
    /** The editor's own words, in the app's language: those left out stay English. */
    labels: {
      type: Object as PropType<CodeEditorWords>,
      default: undefined,
    },
    id: { type: String, default: undefined },
  },
  emits: {
    /** The text, as it is typed and as Format sets it out: React's `onChange`. */
    "update:modelValue": (_text: string) => true,
    /** Format has set the text out: React's `onFormat`. */
    format: (_text: string) => true,
    /**
     * The text's first error, or null: once at the start, and as soon as it is
     * another, before the editor shows it. React's `onCheck`.
     */
    check: (_error: JsonError | null) => true,
  },
  slots: Object as SlotsType<{
    /** A line under the label. */
    description?: () => VNode[];
    /** What the app says at the top of it. It is read as it changes. */
    status?: () => VNode[];
  }>,
  setup(props, { attrs, slots, emit }) {
    const ids = useId();
    const own = ref(plain(props.defaultValue));
    const text = computed(() =>
      props.modelValue === undefined ? own.value : plain(props.modelValue),
    );
    const shown = shallowRef(checkJson(text.value));
    const done = shallowRef<{ what?: Done; again: number }>({ again: 0 });
    const room = shallowRef<HTMLElement>();
    const field = shallowRef<HTMLTextAreaElement>();
    const drawn = shallowRef<HTMLElement>();

    const draw = () => editor.drawn(text.value, !props.disabled);
    const editor = createEditor(text.value, {
      keeps: () => props.modelValue === undefined,
      text: (next) => {
        own.value = next;
        emit("update:modelValue", next);
        // A model that stays as it was is put back in the field.
        void nextTick(draw);
      },
      found: (found) => emit("check", found),
      shown: (error) => {
        shown.value = error;
      },
      done: (what, again) => {
        done.value = { what, again };
      },
      formatted: (next) => emit("format", next),
    });
    let stop: (() => void) | undefined;
    onMounted(() => {
      stop = editor.start({
        room: room.value!,
        field: field.value!,
        drawn: drawn.value!,
      });
      draw();
    });
    onBeforeUnmount(() => stop?.());
    watch([text, () => props.disabled], draw, { flush: "post" });

    const starts = computed(() => lineStarts(text.value));
    const count = computed(() => starts.value.length);
    const blocks = computed(() => textBlocks(text.value, starts.value));
    const numbers = computed(() => numberBlocks(count.value));
    const words = computed(() => wordsOf(props.labels));
    const first = text.value;

    return () => {
      const {
        class: className,
        style,
        onKeydown,
        onBlur,
        "aria-describedby": callerDescribedBy,
        ...rest
      } = attrs;
      const { error, disabled, required, label } = props;
      // `readonly`, as Textarea takes it, or `read-only`.
      const readOnly =
        props.readOnly ||
        ![undefined, null, false].includes(attrs.readonly as false);
      const fieldId = props.id ?? `${ids}-field`;
      const wrong = ownError(error, shown.value);
      const above = wrong && linesAbove(wrong);
      const described =
        slots.description ??
        (props.description ? () => [props.description] : undefined);
      const copied = done.value.what === "copied";
      const button = {
        type: "button",
        size: "sm",
        variant: "ghost",
        emotion: "neutral",
        disabled,
        // Pressed, the focus stays where it is.
        onMousedown: (event: Event) => event.preventDefault(),
      } as const;

      return h(
        KozmosFieldWrapper,
        {
          class: className,
          style: style as string | undefined,
          label,
          hideLabel: props.hideLabel,
          descriptionId: `${ids}-description`,
          required,
          error: error || !!wrong,
          errorId: `${ids}-error`,
          inputId: fieldId,
        },
        {
          ...(described ? { description: described as () => VNode[] } : {}),
          default: () => [
            h(
              "div",
              {
                class: "kozmos-reset kozmos-code-editor-box",
                style: heights(props.rows, props.maxRows),
                ...boxState({ error, readOnly, disabled }, wrong),
              },
              [
                h("div", { class: "kozmos-reset kozmos-code-editor-bar" }, [
                  h(
                    "div",
                    { class: "kozmos-code-editor-status", role: "status" },
                    slots.status?.() ?? props.status,
                  ),
                  readOnly
                    ? null
                    : h(
                        KozmosButton,
                        { ...button, onClick: editor.format },
                        () => words.value.format,
                      ),
                  h(KozmosButton, { ...button, onClick: editor.copy }, () => [
                    h("span", { class: "kozmos-code-editor-copy" }, [
                      h(
                        "span",
                        { "data-away": copied ? "" : undefined },
                        words.value.copy,
                      ),
                      h(
                        "span",
                        { "data-away": copied ? undefined : "" },
                        words.value.copied,
                      ),
                    ]),
                  ]),
                ]),
                // No stop of its own: Firefox makes one of whatever scrolls.
                h(
                  "div",
                  {
                    ref: room,
                    class: "kozmos-code-editor-room",
                    dir: "ltr",
                    tabindex: -1,
                  },
                  h("div", { class: "kozmos-code-editor-page" }, [
                    h(
                      "div",
                      {
                        class: "kozmos-reset kozmos-code-editor-numbers",
                        ...INERT,
                      },
                      [
                        lines(numbers.value),
                        wrong &&
                          h("div", { class: "kozmos-code-editor-mark" }, [
                            above,
                            h("div", String(wrong.line)),
                          ]),
                      ],
                    ),
                    h("div", { class: "kozmos-code-editor-sheet" }, [
                      wrong &&
                        h(
                          "div",
                          { class: "kozmos-code-editor-mark", ...INERT },
                          [above, h("div", "\n")],
                        ),
                      h(
                        "textarea",
                        {
                          ...rest,
                          ...FIELD,
                          // The browser would cut JSON short at it: a text too
                          // long is the app's `error`.
                          maxlength: undefined,
                          maxLength: undefined,
                          ref: field,
                          id: fieldId,
                          class: "kozmos-reset kozmos-code-editor-field",
                          readonly: readOnly,
                          disabled,
                          required,
                          "aria-invalid": String(!!(error || wrong)),
                          "aria-describedby": describedBy(
                            callerDescribedBy as string | undefined,
                            described && `${ids}-description`,
                            typeof error === "string" &&
                              error &&
                              `${ids}-error`,
                            wrong && `${ids}-wrong`,
                          ),
                          onInput: [editor.typed, rest.onInput]
                            .flat()
                            .filter(Boolean),
                          onKeydown: [
                            ...[onKeydown].flat().filter(Boolean),
                            editor.key,
                          ],
                          onBlur: [
                            ...[onBlur].flat().filter(Boolean),
                            editor.left,
                          ],
                        },
                        // What it starts with: the editor gives it its text after.
                        first,
                      ),
                      lines(blocks.value, { ref: drawn, ...INERT }),
                    ]),
                  ]),
                ),
              ],
            ),
            // In the page from the start, so that what comes into it is read.
            h(
              "p",
              {
                id: `${ids}-wrong`,
                class: "kozmos-reset kozmos-code-editor-wrong",
                "aria-live": "polite",
              },
              wrong ? errorWords(words.value, wrong) : undefined,
            ),
            h(
              "span",
              { class: "kozmos-code-editor-said", role: "status" },
              doneWords(words.value, done.value.what, done.value.again, wrong),
            ),
          ],
        },
      );
    };
  },
});
