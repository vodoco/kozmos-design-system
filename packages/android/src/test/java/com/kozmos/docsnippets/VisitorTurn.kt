// UserMessage.mdx's Compose snippet ("Implementation"), word for word below
// the package line: compiled here, so a renamed or removed parameter fails in
// this target rather than in a reader's project. Change the two together.
package com.kozmos.docsnippets

import androidx.compose.runtime.Composable
import com.kozmos.components.usermessage.KozmosUserMessage

@Composable
fun VisitorTurn() {
    KozmosUserMessage("Wo ist der Aufzug?", speakerLabel = "Sie sagten")
}
