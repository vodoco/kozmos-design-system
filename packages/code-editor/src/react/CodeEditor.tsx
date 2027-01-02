import * as React from "react";
import { Button, FieldWrapper } from "@kozmos-ds/react";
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

/** Before the first paint in the browser, and quiet on a server. */
const useLayout =
  typeof document === "undefined" ? React.useEffect : React.useLayoutEffect;

export interface CodeEditorProps extends Omit<
  React.TextareaHTMLAttributes<HTMLTextAreaElement>,
  | "autoCapitalize"
  | "autoComplete"
  | "autoCorrect"
  | "children"
  | "cols"
  | "defaultValue"
  | "maxLength"
  | "onChange"
  | "placeholder"
  | "spellCheck"
  | "value"
  | "wrap"
> {
  /** The field's name, over it. */
  label: string;
  /** Keep the label for a screen reader alone. */
  hideLabel?: boolean;
  /** A line under the label. */
  description?: React.ReactNode;
  /** The text, where the app keeps it. Line breaks come back as `\n`. */
  value?: string;
  /** The text to start from, where the editor keeps it. */
  defaultValue?: string;
  /** The text, as it is typed and as Format sets it out. */
  onChange?: (text: string) => void;
  /** The app's own error: its words take the place of the editor's. */
  error?: boolean | string;
  /** The lines it has room for at least. Default 4. */
  rows?: number;
  /** The lines it grows to before it scrolls. Default 16. */
  maxRows?: number;
  /** What the app says at the top of it: "Saved", "Saving". It is read as it changes. */
  status?: React.ReactNode;
  /** Format has set the text out. */
  onFormat?: (text: string) => void;
  /**
   * The text's first error, or null: once at the start, and as soon as it is
   * another, before the editor shows it. A text with nothing in it has none.
   */
  onCheck?: (error: JsonError | null) => void;
  /** The editor's own words, in the app's language: those left out stay English. */
  labels?: CodeEditorWords;
}

/** As React 18 and 19 both write it. */
const INERT = { inert: "inert", "aria-hidden": true } as object;
const ATTRIBUTES = {
  wrap: FIELD.wrap,
  autoComplete: FIELD.autocomplete,
  autoCapitalize: FIELD.autocapitalize,
  autoCorrect: FIELD.autocorrect,
  spellCheck: false,
  // The browser would cut what is pasted and what Format sets out at the limit,
  // and JSON cut short is none: a text too long is the app's `error`.
  maxLength: undefined,
};

/** Blocks of lines, each of which changes by itself. */
const Lines = /* @__PURE__ */ React.forwardRef<
  HTMLDivElement,
  { blocks: readonly string[] }
>(function Lines({ blocks, ...props }, ref) {
  return (
    <div ref={ref} className="kozmos-code-editor-lines" {...props}>
      {blocks.map((block, index) => (
        <div key={index}>{block}</div>
      ))}
    </div>
  );
});

/**
 * A small editor for JSON (GAP-498, decision 355): line numbers, colours by
 * kind, and the first error marked on its line and said under it. It is a
 * `<textarea>`, so typing, undo and selection are the browser's; Tab leaves it
 * as it leaves any field. Every attribute of a `<textarea>` reaches it but
 * `maxLength`, which would cut JSON short: a text too long is the app's `error`.
 * The `ref` is the `<textarea>`; `className` and `style` go to the field around it.
 */
export const CodeEditor = /* @__PURE__ */ React.forwardRef<
  HTMLTextAreaElement,
  CodeEditorProps
>(function CodeEditor(
  {
    label,
    hideLabel,
    description,
    value,
    defaultValue = "",
    onChange,
    error,
    rows = ROWS,
    maxRows = MAX_ROWS,
    status,
    onFormat,
    onCheck,
    labels,
    id,
    className,
    style,
    readOnly = false,
    disabled = false,
    required,
    onKeyDown,
    onBlur,
    "aria-describedby": callerDescribedBy,
    ...props
  },
  ref,
) {
  const ids = React.useId();
  const fieldId = id ?? `${ids}-field`;
  const [own, setOwn] = React.useState(() => plain(defaultValue));
  // Typing the app does not keep has to be drawn out again, each time.
  const [, drawAgain] = React.useReducer((count: number) => count + 1, 0);
  const text = value === undefined ? own : plain(value);
  const [shown, setShown] = React.useState(() => checkJson(text));
  const [done, setDone] = React.useState<{ what?: Done; again: number }>({
    again: 0,
  });

  const keeps = value === undefined;
  const latest = React.useRef({ keeps, onChange, onCheck, onFormat });
  useLayout(() => {
    latest.current = { keeps, onChange, onCheck, onFormat };
  });
  const [editor] = React.useState(() =>
    createEditor(text, {
      keeps: () => latest.current.keeps,
      text: (next) => {
        setOwn(next);
        drawAgain();
        latest.current.onChange?.(next);
      },
      found: (found) => latest.current.onCheck?.(found),
      shown: setShown,
      done: (what, again) => setDone({ what, again }),
      formatted: (next) => latest.current.onFormat?.(next),
    }),
  );

  const room = React.useRef<HTMLDivElement>(null);
  const field = React.useRef<HTMLTextAreaElement>(null);
  const drawn = React.useRef<HTMLDivElement>(null);
  React.useImperativeHandle(ref, () => field.current!, []);
  const [begun, begin] = React.useReducer(() => true, false);
  useLayout(begin, []);
  useLayout(() => editor.drawn(text, !disabled));
  useLayout(
    () =>
      editor.start({
        room: room.current!,
        field: field.current!,
        drawn: drawn.current!,
      }),
    [editor],
  );

  const starts = React.useMemo(() => lineStarts(text), [text]);
  const blocks = React.useMemo(() => textBlocks(text, starts), [text, starts]);
  const numbers = React.useMemo(
    () => numberBlocks(starts.length),
    [starts.length],
  );
  const words = wordsOf(labels);
  const wrong = ownError(error, shown);
  const above = wrong && linesAbove(wrong);

  const button = {
    type: "button",
    size: "sm",
    variant: "ghost",
    emotion: "neutral",
    disabled,
    // Pressed, the focus stays where it is.
    onMouseDown: (event: React.MouseEvent) => event.preventDefault(),
  } as const;

  return (
    <FieldWrapper
      className={className}
      style={style}
      label={label}
      hideLabel={hideLabel}
      description={description}
      descriptionId={`${ids}-description`}
      required={required}
      error={error || !!wrong}
      errorId={`${ids}-error`}
      inputId={fieldId}
    >
      <div
        className="kozmos-reset kozmos-code-editor-box"
        style={heights(rows, maxRows) as React.CSSProperties}
        {...boxState({ error, readOnly, disabled }, wrong)}
      >
        <div className="kozmos-reset kozmos-code-editor-bar">
          <div className="kozmos-code-editor-status" role="status">
            {status}
          </div>
          {!readOnly && (
            <Button {...button} onClick={editor.format}>
              {words.format}
            </Button>
          )}
          <Button {...button} onClick={editor.copy}>
            <span className="kozmos-code-editor-copy">
              <span data-away={done.what === "copied" ? "" : undefined}>
                {words.copy}
              </span>
              <span data-away={done.what === "copied" ? undefined : ""}>
                {words.copied}
              </span>
            </span>
          </Button>
        </div>
        {/* No stop of its own: Firefox makes one of whatever scrolls. */}
        <div
          ref={room}
          className="kozmos-code-editor-room"
          dir="ltr"
          tabIndex={-1}
        >
          <div className="kozmos-code-editor-page">
            <div className="kozmos-reset kozmos-code-editor-numbers" {...INERT}>
              <Lines blocks={numbers} />
              {wrong && (
                <div className="kozmos-code-editor-mark">
                  {above}
                  <div>{wrong.line}</div>
                </div>
              )}
            </div>
            <div className="kozmos-code-editor-sheet">
              {wrong && (
                <div className="kozmos-code-editor-mark" {...INERT}>
                  {above}
                  <div>{"\n"}</div>
                </div>
              )}
              <textarea
                {...props}
                {...ATTRIBUTES}
                ref={field}
                id={fieldId}
                className="kozmos-reset kozmos-code-editor-field"
                // Only what it starts with, in a page made on a server too. React
                // would set it again at each letter, and Safari then goes over
                // all of a long text: the editor gives the field its text.
                defaultValue={begun ? undefined : text}
                readOnly={readOnly}
                disabled={disabled}
                required={required}
                aria-invalid={!!(error || wrong)}
                aria-describedby={describedBy(
                  callerDescribedBy,
                  description != null && `${ids}-description`,
                  typeof error === "string" && error && `${ids}-error`,
                  wrong && `${ids}-wrong`,
                )}
                onChange={editor.typed}
                onKeyDown={(event) => {
                  onKeyDown?.(event);
                  editor.key(event.nativeEvent);
                }}
                onBlur={(event) => {
                  onBlur?.(event);
                  editor.left();
                }}
              />
              <Lines ref={drawn} blocks={blocks} {...INERT} />
            </div>
          </div>
        </div>
      </div>
      {/* In the page from the start, so that what comes into it is read. */}
      <p
        id={`${ids}-wrong`}
        className="kozmos-reset kozmos-code-editor-wrong"
        aria-live="polite"
      >
        {wrong && errorWords(words, wrong)}
      </p>
      <span className="kozmos-code-editor-said" role="status">
        {doneWords(words, done.what, done.again, wrong)}
      </span>
    </FieldWrapper>
  );
});
