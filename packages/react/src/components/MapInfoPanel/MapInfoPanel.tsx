import React from "react";
import { XClose } from "@kozmos-ds/icons";
import {
  Accordion,
  AccordionItem,
  AccordionTrigger,
  AccordionContent,
} from "../Accordion";
import { Button } from "../Button";
import { Link } from "../Link";
import {
  MAP_INFO_ANSWER_CLASS,
  MAP_INFO_BRAND_CLASS,
  MAP_INFO_CLOSE_CLASS,
  MAP_INFO_CLOSE_ICON_SIZE,
  MAP_INFO_CLOSE_LOOK,
  MAP_INFO_CREDITS_CLASS,
  MAP_INFO_EXTRA_CLASS,
  MAP_INFO_FAQ_CLASS,
  MAP_INFO_FOOTER_CLASS,
  MAP_INFO_HEADING_CLASS,
  MAP_INFO_INTRODUCTION_CLASS,
  MAP_INFO_LINKS_CLASS,
  MAP_INFO_PANEL_CLASS,
  MAP_INFO_QUESTION_CLASS,
  MAP_INFO_SECTION_HEADING_CLASS,
  MAP_INFO_TITLE_CLASS,
  MAP_INFO_VERSION_CLASS,
  mapInfoHasFooter,
  mapInfoHref,
} from "../../recipes/map-info-panel";
import { cn } from "../../utils";
import { MapInfoDialogTitle } from "./map-info-title";
import { DensityScope } from "../../theme/DensityScope";

export interface MapInfoEntry {
  id: string;
  label: string;
  href?: string;
}
export interface MapInfoFAQ {
  id: string;
  question: string;
  answer: string;
}
export interface MapInfoVersion {
  id: string;
  label: string;
  value: string;
}
/** Localized, host-owned content. No HTML, provider inference, legal copy or version defaults. */
export interface MapInfoContent {
  title: string;
  introduction?: string;
  faqs?: readonly MapInfoFAQ[];
  credits?: readonly MapInfoEntry[];
  links?: readonly MapInfoEntry[];
  versions?: readonly MapInfoVersion[];
}

export interface MapInfoPanelProps extends Omit<
  React.HTMLAttributes<HTMLElement>,
  "content" | "title"
> {
  content: MapInfoContent;
  /** Optional approved artwork. Caller supplies an accessible label for meaningful logos. */
  brand?: React.ReactNode;
  /**
   * The product's own content, last in the panel, at its foot: on a kiosk a
   * `ScanCard` that opens this map on the visitor's phone. Web only
   * (decision 354).
   */
  extra?: React.ReactNode;
  onClose: () => void;
  closeLabel?: string;
  faqLabel?: string;
  copyrightLabel?: string;
  /** Optional controlled FAQ ID, retained by MapInfo across presentation changes. */
  expandedFAQ?: string;
  onExpandedFAQChange?: (id: string) => void;
  closeButtonRef?: React.Ref<HTMLButtonElement>;
  titleId?: string;
}

export const MapInfoPanel = React.forwardRef<HTMLElement, MapInfoPanelProps>(
  (
    {
      content,
      brand,
      extra,
      onClose,
      closeLabel = "Close information",
      faqLabel = "Frequently asked questions",
      copyrightLabel = "Copyright",
      expandedFAQ,
      onExpandedFAQChange,
      closeButtonRef,
      titleId,
      className,
      ...props
    },
    ref,
  ) => {
    const generatedId = React.useId();
    const headingId = titleId ?? generatedId;
    const DialogTitle = React.useContext(MapInfoDialogTitle);
    const heading = (
      <h2
        // Inside the dialog its title gives the id; even an undefined id here
        // would override it.
        {...(DialogTitle ? {} : { id: headingId })}
        className={MAP_INFO_TITLE_CLASS}
      >
        {content.title}
      </h2>
    );
    const entry = (item: MapInfoEntry) => {
      const href = mapInfoHref(item.href);
      return href ? (
        <Link href={href}>{item.label}</Link>
      ) : (
        <span>{item.label}</span>
      );
    };
    return (
      // The SDK's touch geometry under any density (decision 89).
      <DensityScope density="touch" asChild>
        <section
          ref={ref}
          className={cn(MAP_INFO_PANEL_CLASS, className)}
          aria-labelledby={DialogTitle ? undefined : headingId}
          {...props}
        >
          <div className={MAP_INFO_CLOSE_CLASS}>
            <Button
              ref={closeButtonRef}
              {...MAP_INFO_CLOSE_LOOK}
              aria-label={closeLabel}
              onClick={onClose}
            >
              <XClose aria-hidden="true" size={MAP_INFO_CLOSE_ICON_SIZE} />
            </Button>
          </div>
          <div className={MAP_INFO_HEADING_CLASS}>
            {brand != null && (
              <div className={MAP_INFO_BRAND_CLASS}>{brand}</div>
            )}
            {DialogTitle ? <DialogTitle>{heading}</DialogTitle> : heading}
          </div>
          {content.introduction && (
            <p className={MAP_INFO_INTRODUCTION_CLASS}>
              {content.introduction}
            </p>
          )}
          {!!content.faqs?.length && (
            <div className={MAP_INFO_FAQ_CLASS}>
              <h3 className={MAP_INFO_SECTION_HEADING_CLASS}>{faqLabel}</h3>
              <Accordion
                type="single"
                collapsible
                value={expandedFAQ}
                onValueChange={onExpandedFAQChange}
              >
                {content.faqs.map((faq) => (
                  <AccordionItem key={faq.id} value={faq.id}>
                    <AccordionTrigger className={MAP_INFO_QUESTION_CLASS}>
                      {faq.question}
                    </AccordionTrigger>
                    <AccordionContent className={MAP_INFO_ANSWER_CLASS}>
                      {faq.answer}
                    </AccordionContent>
                  </AccordionItem>
                ))}
              </Accordion>
            </div>
          )}
          {mapInfoHasFooter(content) && (
            <footer className={MAP_INFO_FOOTER_CLASS}>
              {!!content.credits?.length && (
                <div>
                  <h3 className={MAP_INFO_SECTION_HEADING_CLASS}>
                    {copyrightLabel}
                  </h3>
                  <ul className={MAP_INFO_CREDITS_CLASS}>
                    {content.credits.map((item) => (
                      <li key={item.id}>{entry(item)}</li>
                    ))}
                  </ul>
                </div>
              )}
              {!!content.links?.length && (
                <ul className={MAP_INFO_LINKS_CLASS}>
                  {content.links.map((item) => (
                    <li key={item.id}>{entry(item)}</li>
                  ))}
                </ul>
              )}
              {content.versions?.map((version) => (
                <p key={version.id} className={MAP_INFO_VERSION_CLASS}>
                  {version.label}: {version.value}
                </p>
              ))}
            </footer>
          )}
          {extra != null && <div className={MAP_INFO_EXTRA_CLASS}>{extra}</div>}
        </section>
      </DensityScope>
    );
  },
);
MapInfoPanel.displayName = "MapInfoPanel";
