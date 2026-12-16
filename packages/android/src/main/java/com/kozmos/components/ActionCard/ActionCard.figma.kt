package com.kozmos.components.actioncard

import androidx.compose.runtime.Composable
import com.figma.code.connect.Figma
import com.figma.code.connect.FigmaConnect
import com.figma.code.connect.FigmaProperty
import com.figma.code.connect.FigmaType

// The node React's ActionCard.figma.tsx connects (GAP-206): Content is title,
// Titled giving it (Title Text) and Basic leaving it out. The Content Slot is
// the turn's rich content, the product's results, in content.
@FigmaConnect("https://figma.com/design/Yj4O8p6Y9h2Sa9zJVoAiVY?node-id=2606-18496")
class KozmosActionCardConnect {
    @FigmaProperty(FigmaType.Text, "Title Text")
    val titleText: String = "2 results"

    @FigmaProperty(FigmaType.Enum, "Content")
    val titled: Boolean = Figma.mapping(
        "Titled" to true,
        "Basic" to false
    )

    @Composable
    fun ComponentExample() {
        KozmosActionCard(title = if (titled) titleText else null) {
            // The product's results: a KozmosPOIResultList, as Agentic Search draws it.
        }
    }
}
