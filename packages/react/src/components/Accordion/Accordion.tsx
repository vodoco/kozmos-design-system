import * as React from "react";
import * as AccordionPrimitive from "@radix-ui/react-accordion";
import { ChevronDown } from "@kozmos-ds/icons";
import { cn } from "../../utils";
import { useKozmosAnalytics } from "../../utils/analytics";
import { SpinnerArc } from "../Spinner/SpinnerArc";
import {
  ACCORDION_BOXED_CLASS,
  ACCORDION_DEFAULT_HEADING_LEVEL,
  ACCORDION_ITEM_CLASS,
  ACCORDION_LABEL_CLASS,
  ACCORDION_TEXT_CLASS,
  accordionBodyClass,
  accordionChevronClass,
  accordionContentClass,
  accordionHeaderClass,
  accordionSpinner,
  accordionTriggerClass,
} from "../../recipes/accordion";

interface AccordionProps {
  /**
   * How the sections are drawn. Defaults to "default", rows divided by a rule.
   * "boxed" (decision 149) draws each header as a box of its own, 8 apart: a
   * hairline while closed, and filled with theme 900 while open, with the
   * section's content in the page's flow under it. Its height is the
   * density's control height: 40 compact, 44 touch.
   */
  variant?: "default" | "boxed";
  /**
   * The level of every trigger's heading, 2 to 6 (GAP-248): an h3 by
   * default, as Radix draws it. Set it so the sections follow the page's own
   * headings: 2 under a page whose only heading is its h1. A trigger's own
   * `headingLevel` wins over it.
   */
  headingLevel?: AccordionHeadingLevel;
}

/** A heading level an Accordion's trigger can take. */
export type AccordionHeadingLevel = 2 | 3 | 4 | 5 | 6;

type AccordionRootProps = AccordionProps &
  (
    | AccordionPrimitive.AccordionSingleProps
    | AccordionPrimitive.AccordionMultipleProps
  );

/** Whether the parts sit in a boxed Accordion. */
const BoxedContext = React.createContext(false);

/** The level the Accordion gives its triggers' headings, when it gives one. */
const HeadingLevelContext = React.createContext<
  AccordionHeadingLevel | undefined
>(undefined);

const Accordion = React.forwardRef<HTMLDivElement, AccordionRootProps>(
  ({ variant, headingLevel, ...props }, ref) => {
    const { trackEvent } = useKozmosAnalytics();
    const boxed = variant === "boxed";
    // No className key at all in the default form: Radix's Slot turns an
    // undefined one into an empty class attribute.
    const form = {
      ref,
      ...(boxed && {
        className: cn(ACCORDION_BOXED_CLASS, props.className),
      }),
    };

    return (
      <BoxedContext.Provider value={boxed}>
        <HeadingLevelContext.Provider value={headingLevel}>
          {props.type === "multiple" ? (
            <AccordionPrimitive.Root
              {...props}
              {...form}
              onValueChange={(value: string[]) => {
                trackEvent("Accordion", "accordion_toggled", { value });
                props.onValueChange?.(value);
              }}
            />
          ) : (
            <AccordionPrimitive.Root
              {...props}
              {...form}
              onValueChange={(value: string) => {
                trackEvent("Accordion", "accordion_toggled", { value });
                props.onValueChange?.(value);
              }}
            />
          )}
        </HeadingLevelContext.Provider>
      </BoxedContext.Provider>
    );
  },
);
Accordion.displayName = "Accordion";

const AccordionItem = React.forwardRef<
  React.ElementRef<typeof AccordionPrimitive.Item>,
  React.ComponentPropsWithoutRef<typeof AccordionPrimitive.Item>
>(({ className, ...props }, ref) => {
  const boxed = React.useContext(BoxedContext);
  return (
    <AccordionPrimitive.Item
      ref={ref}
      className={boxed ? className : cn(ACCORDION_ITEM_CLASS, className)}
      {...props}
    />
  );
});
AccordionItem.displayName = "AccordionItem";

export interface AccordionTriggerProps extends React.ComponentPropsWithoutRef<
  typeof AccordionPrimitive.Trigger
> {
  /** The boxed form's mark at the start, drawn 20 square. */
  icon?: React.ReactNode;
  /**
   * The boxed form's small line over the title, and the product's words:
   * "Step 1/5". Read before the title, as part of the trigger's name.
   */
  label?: React.ReactNode;
  /**
   * A spinner where the chevron is, and the trigger busy to assistive
   * technology and disabled while it is set, in either form. The section's
   * content is left alone, and `disabled` here can't turn it off.
   */
  loading?: boolean;
  /**
   * This trigger's heading level, 2 to 6, over the Accordion's
   * `headingLevel` (GAP-248). An h3 when neither sets one.
   */
  headingLevel?: AccordionHeadingLevel;
}

const AccordionTrigger = React.forwardRef<
  React.ElementRef<typeof AccordionPrimitive.Trigger>,
  AccordionTriggerProps
>(
  (
    { className, children, icon, label, loading, headingLevel, ...props },
    ref,
  ) => {
    const boxed = React.useContext(BoxedContext);
    const rootLevel = React.useContext(HeadingLevelContext);
    const level = headingLevel ?? rootLevel ?? ACCORDION_DEFAULT_HEADING_LEVEL;
    const trigger = (
      <AccordionPrimitive.Trigger
        ref={ref}
        className={cn(accordionTriggerClass(boxed), className)}
        {...props}
        // Radix passes a disabled item's state as this same attribute, and
        // reads it to skip a trigger by keyboard. After the caller's props,
        // or their `disabled={false}` would make a loading section pressable.
        // Only while loading: an undefined here would clear the item's own.
        {...(loading && { disabled: true, "aria-busy": true })}
      >
        {boxed ? (
          <>
            {icon}
            <span className={ACCORDION_TEXT_CLASS}>
              {(label || label === 0) && (
                <span className={ACCORDION_LABEL_CLASS}>{label}</span>
              )}
              {/* Keeps the two lines apart in the trigger's name: WebKit runs
                  one block into the next without it. */}{" "}
              {children}
            </span>
          </>
        ) : (
          children
        )}
        {loading ? (
          <SpinnerArc
            className={accordionSpinner(boxed).className}
            size={accordionSpinner(boxed).size}
          />
        ) : (
          <ChevronDown className={accordionChevronClass(boxed)} />
        )}
      </AccordionPrimitive.Trigger>
    );
    const headerClass = accordionHeaderClass(boxed);
    if (level === 3) {
      return (
        <AccordionPrimitive.Header className={headerClass}>
          {trigger}
        </AccordionPrimitive.Header>
      );
    }
    // Radix's header is an h3; any other level is drawn as that heading, with
    // Radix's attributes on it through its Slot.
    const Heading = `h${level}` as const;
    return (
      <AccordionPrimitive.Header asChild>
        <Heading className={headerClass}>{trigger}</Heading>
      </AccordionPrimitive.Header>
    );
  },
);
AccordionTrigger.displayName = AccordionPrimitive.Trigger.displayName;

const AccordionContent = React.forwardRef<
  React.ElementRef<typeof AccordionPrimitive.Content>,
  React.ComponentPropsWithoutRef<typeof AccordionPrimitive.Content>
>(({ className, children, ...props }, ref) => {
  const boxed = React.useContext(BoxedContext);
  return (
    <AccordionPrimitive.Content
      ref={ref}
      // The boxed form holds a form: it clips only while it moves (the
      // keyframes carry the overflow), so a field's focus ring draws whole.
      className={accordionContentClass(boxed)}
      {...props}
    >
      <div className={cn(accordionBodyClass(boxed), className)}>{children}</div>
    </AccordionPrimitive.Content>
  );
});
AccordionContent.displayName = AccordionPrimitive.Content.displayName;

export { Accordion, AccordionItem, AccordionTrigger, AccordionContent };
