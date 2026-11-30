---
"@kozmos-ds/react": patch
---

FeedbackCard's comment box takes the field wash, `--kozmos-field-wash` (and `--kozmos-field-wash-focus` focused), as every washed field's owned rule draws it (GAP-311): it wrote black at 5 % and white at 10 % as utilities of its own, which a re-themed product could not reach. `FEEDBACK_CARD_COMMENT_CLASS` drops those four classes.
