package com.kozmos.components.aicompanionpanel

import androidx.compose.runtime.Composable
import com.figma.code.connect.Figma
import com.figma.code.connect.FigmaConnect
import com.figma.code.connect.FigmaProperty
import com.figma.code.connect.FigmaType
import com.kozmos.components.aiinputbar.KozmosAIInputBar
import com.kozmos.components.aimessagelist.KozmosAIMessageList
import com.kozmos.components.icon.kozmosIconVector
import com.kozmos.components.iconbutton.KozmosIconButton
import com.kozmos.components.iconbutton.KozmosIconButtonVariant
import com.kozmos.components.notice.KozmosNotice
import com.kozmos.components.notice.KozmosNoticeTone

// The node React's AICompanionPanel.figma.tsx connects (GAP-206): Title Text
// is title, Show Close is onClose, Show Banner shows the Banner Slot, banner,
// and Show Actions the Actions Slot, actions (GAP-501); Header is
// headerVariant (GAP-506). The thread and the input are KozmosAIMessageList
// and KozmosAIInputBar instances, which show their own code. open, the focus
// callbacks and covering are behaviour.
@FigmaConnect("https://figma.com/design/Yj4O8p6Y9h2Sa9zJVoAiVY?node-id=2606-18482")
class KozmosAICompanionPanelConnect {
    @FigmaProperty(FigmaType.Text, "Title Text")
    val title: String = "Assistant"

    @FigmaProperty(FigmaType.Boolean, "Show Close")
    val showClose: Boolean = true

    @FigmaProperty(FigmaType.Boolean, "Show Banner")
    val showBanner: Boolean = false

    @FigmaProperty(FigmaType.Boolean, "Show Actions")
    val showActions: Boolean = false

    @FigmaProperty(FigmaType.Enum, "Header")
    val header: KozmosAICompanionPanelHeaderVariant = Figma.mapping(
        "Default" to KozmosAICompanionPanelHeaderVariant.Default,
        "Panel" to KozmosAICompanionPanelHeaderVariant.Panel
    )

    @Composable
    fun ComponentExample() {
        KozmosAICompanionPanel(
            open = true,
            title = title,
            onClose = if (showClose) ({}) else null,
            banner = if (showBanner) ({ KozmosNotice("Answers can be wrong.", tone = KozmosNoticeTone.Info) }) else null,
            actions = if (showActions) ({ KozmosIconButton(icon = kozmosIconVector("plus"), onClick = {}, contentDescription = "New conversation", variant = KozmosIconButtonVariant.Ghost) }) else null,
            headerVariant = header
        ) {
            KozmosAIMessageList {}
            KozmosAIInputBar(value = "", onValueChange = {}, onSubmit = {})
        }
    }
}
