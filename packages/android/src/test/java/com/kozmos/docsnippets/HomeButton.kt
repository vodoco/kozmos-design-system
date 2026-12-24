// IconButton.mdx's Compose snippet, word for word below the package line:
// compiled here, so a renamed or removed parameter fails in this target
// rather than in a reader's project. Change the two together.
package com.kozmos.docsnippets

import androidx.compose.runtime.Composable
import com.kozmos.components.icon.kozmosIconVector
import com.kozmos.components.iconbutton.KozmosIconButton

// An action with no words of its own. The icon is an ImageVector: a Kozmos
// icon's, which kozmosIconVector gives by its name, or your own.
// contentDescription is what TalkBack says, as aria-label is on the web.
@Composable
fun HomeButton(goHome: () -> Unit) {
    KozmosIconButton(
        icon = kozmosIconVector("home-line"),
        onClick = goHome,
        contentDescription = "Home"
    )
}
