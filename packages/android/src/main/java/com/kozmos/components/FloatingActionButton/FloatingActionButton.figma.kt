package com.kozmos.components.floatingactionbutton

import androidx.compose.runtime.Composable
import com.figma.code.connect.FigmaConnect

// TalkBack calls the control by contentDescription, as aria-label is on the
// web: without one it reads only "Button" (review round 2 of decision 261,
// fix 7). The name is the docs page's example's.
@FigmaConnect("https://figma.com/design/Yj4O8p6Y9h2Sa9zJVoAiVY?node-id=383-2459")
class KozmosFloatingActionButtonConnect {
    @Composable
    fun ComponentExample() {
        KozmosFloatingActionButton(onClick = {}, contentDescription = "Add place")
    }
}
