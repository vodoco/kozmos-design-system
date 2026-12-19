// Textarea.mdx's Compose snippet, word for word below the package line:
// compiled here, so a renamed or removed parameter fails in this target
// rather than in a reader's project. Change the two together.
package com.kozmos.docsnippets

import androidx.compose.runtime.Composable
import com.kozmos.components.textarea.KozmosTextarea

// An outlined field three to five lines tall (minLines, maxLines), its label
// over it, which TalkBack reads right before the field, as Input's label.
// Given words, as React's error="...", it is in error: the edge is danger
// 600, the label and the words under it are the danger text role, and
// TalkBack says the words with the field. It takes no character count.
@Composable
fun VisitFeedback(feedback: String, onFeedbackChange: (String) -> Unit, problem: String?) {
    KozmosTextarea(
        value = feedback,
        onValueChange = onFeedbackChange,
        placeholder = "Tell us about your visit",
        label = "Visit feedback",
        errorMessage = problem
    )
}
