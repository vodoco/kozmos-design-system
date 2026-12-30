// Select.mdx's Compose snippet ("Words in error"), word for word below the package line:
// compiled here, so a renamed or removed parameter fails in this target
// rather than in a reader's project. Change the two together.
package com.kozmos.docsnippets

import androidx.compose.material3.ExperimentalMaterial3Api
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import com.kozmos.components.select.KozmosSelect
import com.kozmos.components.select.KozmosSelectItem
import com.kozmos.components.select.KozmosSelectTrigger

// Given words, the trigger is in error: its edge is danger 600, and the
// words are drawn under it in the danger text role and said as its error.
// error = true is the look alone, as React's error={true}.
@OptIn(ExperimentalMaterial3Api::class)
@Composable
fun FloorChoice(floor: String?, onFloorChange: (String) -> Unit, problem: String?) {
    var expanded by remember { mutableStateOf(false) }
    KozmosSelect(
        expanded = expanded,
        onExpandedChange = { expanded = it },
        trigger = {
            KozmosSelectTrigger(value = floor, placeholder = "Choose a floor", errorMessage = problem)
        }
    ) {
        listOf("Level 1", "Level 2").forEach { option ->
            KozmosSelectItem(
                value = option,
                label = option,
                onValueChange = onFloorChange,
                onDismissRequest = { expanded = false },
                selected = option == floor
            )
        }
    }
}
