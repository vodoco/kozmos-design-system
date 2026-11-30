import React, { useState } from "react";
import { cn } from "../../utils";
import type { SurfaceVariant } from "../../recipes/surface";
import {
  FEEDBACK_CARD_COMMENT_CLASS,
  FEEDBACK_CARD_DESCRIPTION_CLASS,
  FEEDBACK_CARD_FORM_CLASS,
  FEEDBACK_CARD_HEADING_CLASS,
  FEEDBACK_CARD_QUESTION_CLASS,
  FEEDBACK_CARD_RATING_CLASS,
  FEEDBACK_CARD_SUBMIT_CLASS,
  FEEDBACK_CARD_SUCCESS_CLASS,
  FEEDBACK_CARD_SUCCESS_HEADING_CLASS,
  FEEDBACK_CARD_SUCCESS_ICON_CLASS,
  FEEDBACK_CARD_SUCCESS_MARK_CLASS,
  feedbackCardClass,
} from "../../recipes/feedback-card";
import { Button } from "../Button";
import { CheckCircle } from "@kozmos-ds/icons";
import { Rating, type RatingVariant } from "../Rating";
import { Textarea } from "../Textarea";
import type { CharacterCount } from "../FieldWrapper/characterCount";
import { useKozmosAnalytics } from "../../utils/analytics";
import { WithoutGenericClick } from "../../utils/generic-click";

/**
 * FeedbackCard draws its own content, so it takes no `children`: they were
 * taken and never drawn (GAP-310).
 */
export interface FeedbackCardProps extends Omit<
  React.HTMLAttributes<HTMLDivElement>,
  "children"
> {
  /** What the card sits on: solid by default, glass where the product asks for it. */
  surface?: SurfaceVariant;
  title?: string;
  description?: string;
  onSubmitFeedback?: (rating: number, comment: string) => void;
  isSubmitting?: boolean;
  successMessage?: string;
  /**
   * The scale. `thumbs` is the two-option form the Express Maps prompt uses —
   * "Are you enjoying this?" is a yes or a no, not a mark out of five.
   */
  variant?: RatingVariant;
  /** A character count on the comment, with the product's own limits. */
  count?: CharacterCount;
  /**
   * The words on the controls. They were fixed English inside the component,
   * so a visitor reading Arabic or Japanese got "Submit Feedback" whatever
   * the interface language — the same defect the search row had.
   */
  submitLabel?: string;
  submittingLabel?: string;
  commentPlaceholder?: string;
  /**
   * The heading level the card's title takes. A card can be a section of a
   * page or the whole of a dialog, and the level has to follow whatever
   * heading sits above it.
   */
  titleLevel?: 2 | 3 | 4 | 5 | 6;
}

const FeedbackCard = React.forwardRef<HTMLDivElement, FeedbackCardProps>(
  (
    {
      className,
      surface = "solid",
      title = "Rate your experience",
      description = "How was your navigation today?",
      onSubmitFeedback,
      isSubmitting = false,
      successMessage = "Thank you for the feedback!",
      variant = "stars",
      count,
      submitLabel = "Submit Feedback",
      submittingLabel = "Submitting...",
      commentPlaceholder = "Tell us more about your experience...",
      titleLevel = 3,
      ...props
    },
    ref,
  ) => {
    const { trackEvent } = useKozmosAnalytics();
    const [rating, setRating] = useState<number>(0);
    const [comment, setComment] = useState("");
    const [submitted, setSubmitted] = useState(false);
    const Heading = `h${titleLevel}` as "h3";
    // Submit leaves the page with the form: focus it held, or focus that was
    // nowhere, moves to the thanks, so a screen reader reads it and the
    // keyboard stays in the card (GAP-309). Focus elsewhere stays there.
    const thanksRef = React.useRef<HTMLHeadingElement>(null);
    const focusThanks = React.useRef(false);

    const handleSubmit = (event: React.MouseEvent<HTMLButtonElement>) => {
      const active = event.currentTarget.ownerDocument.activeElement;
      focusThanks.current =
        !active ||
        active === event.currentTarget ||
        active === event.currentTarget.ownerDocument.body;
      trackEvent("FeedbackCard", "feedback_submitted", { rating });
      onSubmitFeedback?.(rating, comment);
      setSubmitted(true);
    };

    React.useEffect(() => {
      if (!submitted || !focusThanks.current) return;
      focusThanks.current = false;
      thanksRef.current?.focus();
    }, [submitted]);

    return (
      <div
        ref={ref}
        className={cn(feedbackCardClass(surface), className)}
        {...props}
      >
        {submitted ? (
          <div className={FEEDBACK_CARD_SUCCESS_CLASS}>
            {/* The success tokens, not Tailwind's palette. This was
                bg-green-100 / dark:bg-green-900-30, which compile to a fixed
                rgb(220 252 231): a product that re-themed Kozmos got Tailwind
                green here and nowhere else. The mark was the emoji 🎉, which
                a screen reader reads as "party popper" and which renders as
                whatever the platform's font decides. */}
            <div className={FEEDBACK_CARD_SUCCESS_MARK_CLASS}>
              <CheckCircle
                aria-hidden="true"
                className={FEEDBACK_CARD_SUCCESS_ICON_CLASS}
              />
            </div>
            <Heading
              ref={thanksRef}
              tabIndex={-1}
              className={FEEDBACK_CARD_SUCCESS_HEADING_CLASS}
            >
              {successMessage}
            </Heading>
          </div>
        ) : (
          <>
            <div className={FEEDBACK_CARD_QUESTION_CLASS}>
              <Heading className={FEEDBACK_CARD_HEADING_CLASS}>{title}</Heading>
              <p className={FEEDBACK_CARD_DESCRIPTION_CLASS}>{description}</p>
            </div>

            <div className={FEEDBACK_CARD_RATING_CLASS}>
              <Rating
                onChange={(val) => setRating(val)}
                value={rating}
                variant={variant}
              />
            </div>

            <div className={FEEDBACK_CARD_FORM_CLASS}>
              {/* The control radius and the standard focus ring, as every
                  field has. Until 2026-09-22 this was rounded-panel (24) with
                  ring-0, as the routing fields were: no visible focus. */}
              <Textarea
                count={count}
                placeholder={commentPlaceholder}
                value={comment}
                onChange={(e) => setComment(e.target.value)}
                // On a wash with no edge (recipes/feedback-card.ts).
                className={FEEDBACK_CARD_COMMENT_CLASS}
              />
              <WithoutGenericClick>
                <Button
                  className={FEEDBACK_CARD_SUBMIT_CLASS}
                  disabled={rating === 0 || isSubmitting}
                  onClick={handleSubmit}
                >
                  {isSubmitting ? submittingLabel : submitLabel}
                </Button>
              </WithoutGenericClick>
            </div>
          </>
        )}
      </div>
    );
  },
);

FeedbackCard.displayName = "FeedbackCard";

export { FeedbackCard };
