package com.kozmos.components.fieldwrapper

import androidx.compose.foundation.layout.Box
import androidx.compose.runtime.Composable
import androidx.compose.ui.Modifier
import androidx.compose.ui.layout.layout
import androidx.compose.ui.semantics.LiveRegionMode
import androidx.compose.ui.semantics.clearAndSetSemantics
import androidx.compose.ui.semantics.contentDescription
import androidx.compose.ui.semantics.liveRegion
import androidx.compose.ui.unit.Constraints
import androidx.compose.ui.unit.dp
import androidx.compose.ui.zIndex

/**
 * What a field with a list says to TalkBack, politely, as [words] come: that
 * typing left nothing (GAP-224). In the field from the start and empty, as
 * React's `FieldPopupStatus`: a live region is heard as its words change, not
 * as it arrives with them. The words the field draws are not heard for it.
 *
 * It takes no room and lies over the start of where it is put, inside the
 * field: TalkBack is told of nothing that is wholly under something else, or
 * off the screen.
 */
@Composable
internal fun KozmosFieldSays(words: String?, modifier: Modifier = Modifier) = Box(
    modifier
        .zIndex(1f)
        .layout { measurable, _ ->
            val said = measurable.measure(Constraints.fixed(1.dp.roundToPx(), 1.dp.roundToPx()))
            layout(0, 0) { said.place(0, 0) }
        }
        .clearAndSetSemantics {
            liveRegion = LiveRegionMode.Polite
            if (words != null) contentDescription = words
        }
)
