// LocationPin.mdx's Compose snippet ("Implementation"), word for word below the package line:
// compiled here, so a renamed or removed parameter fails in this target
// rather than in a reader's project. Change the two together.
package com.kozmos.docsnippets

import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.runtime.Composable
import androidx.compose.ui.Modifier
import androidx.compose.ui.geometry.Offset
import androidx.compose.ui.unit.round
import com.kozmos.components.locationpin.KozmosLocationPin
import com.kozmos.components.locationpin.KozmosLocationPinMove
import com.kozmos.components.locationpin.KozmosLocationPinStatus
import com.kozmos.components.locationpin.kozmosLocationPinAt

// A result's marker, numbered as its card's tab and filled when the result is
// selected; a second tap opens its details. Only results on the level in view
// get a marker: the level switcher counts the rest.
@Composable
fun ResultPin(
    name: String,
    number: Int,
    isSelected: Boolean,
    onSelect: () -> Unit,
    onOpen: () -> Unit
) {
    KozmosLocationPin(
        label = "$number, $name",
        number = number,
        selected = isSelected,
        onClick = onSelect,
        onOpen = onOpen
    )
}

// A thing with a state, such as a beacon: its label says the state in words.
// Chosen, it is the numbered pin.
@Composable
fun BeaconPin(
    number: Int,
    isInstalled: Boolean,
    isSelected: Boolean,
    onSelect: () -> Unit
) {
    KozmosLocationPin(
        label = if (isInstalled) "Beacon $number, installed" else "Beacon $number, skipped",
        status = if (isInstalled) KozmosLocationPinStatus.Success else KozmosLocationPinStatus.Neutral,
        number = number,
        selected = isSelected,
        onClick = onSelect
    )
}

// Where it stood before a new plan moved it: put the move before the pins.
// Both points are pixels from the map's top left, as the map projects them.
@Composable
fun MovedBeacon(old: Offset, now: Offset) {
    Box(Modifier.fillMaxSize()) {
        KozmosLocationPinMove(from = old, to = now, label = "Beacon 7, its old place")
        KozmosLocationPin(
            label = "Beacon 7, moved",
            number = 7,
            selected = true,
            modifier = Modifier.kozmosLocationPinAt { now.round() }
        )
    }
}
