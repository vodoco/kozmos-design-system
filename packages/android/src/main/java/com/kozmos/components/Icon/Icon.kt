package com.kozmos.components.icon

import androidx.compose.foundation.layout.size
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.automirrored.filled.ArrowBack
import androidx.compose.material.icons.automirrored.filled.ArrowForward
import androidx.compose.material.icons.automirrored.filled.KeyboardArrowLeft
import androidx.compose.material.icons.automirrored.filled.KeyboardArrowRight
import androidx.compose.material.icons.automirrored.filled.ShowChart
import androidx.compose.material.icons.filled.AccessTime
import androidx.compose.material.icons.filled.Add
import androidx.compose.material.icons.filled.BluetoothDisabled
import androidx.compose.material.icons.filled.Business
import androidx.compose.material.icons.filled.CalendarToday
import androidx.compose.material.icons.filled.Check
import androidx.compose.material.icons.filled.Close
import androidx.compose.material.icons.filled.Delete
import androidx.compose.material.icons.filled.DirectionsBus
import androidx.compose.material.icons.filled.Download
import androidx.compose.material.icons.filled.Edit
import androidx.compose.material.icons.filled.Explore
import androidx.compose.material.icons.filled.FileUpload
import androidx.compose.material.icons.filled.Home
import androidx.compose.material.icons.filled.Info
import androidx.compose.material.icons.filled.KeyboardArrowDown
import androidx.compose.material.icons.filled.KeyboardArrowUp
import androidx.compose.material.icons.filled.Lock
import androidx.compose.material.icons.filled.Map
import androidx.compose.material.icons.filled.Menu
import androidx.compose.material.icons.filled.Notifications
import androidx.compose.material.icons.filled.Person
import androidx.compose.material.icons.filled.PersonAddAlt
import androidx.compose.material.icons.filled.Place
import androidx.compose.material.icons.filled.QrCode2
import androidx.compose.material.icons.filled.Remove
import androidx.compose.material.icons.filled.Route
import androidx.compose.material.icons.filled.Search
import androidx.compose.material.icons.filled.Settings
import androidx.compose.material.icons.filled.Upload
import androidx.compose.material.icons.filled.Warning
import androidx.compose.material.icons.filled.Wifi
import androidx.compose.material3.Icon
import androidx.compose.material3.LocalContentColor
import androidx.compose.runtime.Composable
import androidx.compose.ui.Modifier
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.vector.ImageVector
import androidx.compose.ui.unit.Dp
import androidx.compose.ui.unit.dp
import com.kozmos.tokens.KozmosThemeTokens
import com.kozmos.utils.KozmosNavigationGlyphs

enum class KozmosIconSize(val dp: Dp) {
    Xs(12.dp),
    Sm(16.dp),
    Md(20.dp),
    Lg(24.dp),
    Xl(32.dp)
}

enum class KozmosIconColor {
    Default,
    Muted,
    Primary,
    Destructive
}

@Composable
fun KozmosIcon(
    name: String = "home-line",
    modifier: Modifier = Modifier,
    size: KozmosIconSize = KozmosIconSize.Md,
    color: KozmosIconColor = KozmosIconColor.Default,
    contentDescription: String? = null
) {
    Icon(
        imageVector = resolveIconVector(name),
        contentDescription = contentDescription,
        tint = resolveIconTint(color),
        modifier = modifier.size(size.dp)
    )
}

/** The web registry's aliases are generated, so a platform cannot keep a list of its own. */
private fun resolveIconName(name: String): String = KozmosIconAliases.resolve(name)

internal fun resolveIconVector(rawName: String): ImageVector = knownIconVector(rawName) ?: Icons.Default.Info

/**
 * The glyph a Kozmos icon name draws, or null for a name the registry does
 * not know. [KozmosIcon] stands an info glyph in for an unknown name; a part
 * whose icons are decorative extras beside a label, as the details card's
 * chips are, draws none instead, as the web does.
 *
 * Every name the web registry knows draws here: a name this mapping has no
 * Material or wayfinding glyph for draws Pointr's own outline from
 * [KozmosPointrIcons], generated from packages/icons by
 * scripts/generate-native-icons.mjs. IconNamesTest holds Compose to the web
 * registry's names.
 */
internal fun knownIconVector(rawName: String): ImageVector? {
    val name = resolveIconName(rawName)
    return when (name) {
        "activity" -> Icons.AutoMirrored.Filled.ShowChart
        "alert-circle" -> Icons.Default.Info
        "alert-triangle" -> Icons.Default.Warning
        "arrow-down-right" -> KozmosPointrGlyphs.ArrowDownRight
        "arrow-left" -> Icons.AutoMirrored.Filled.ArrowBack
        "arrow-right" -> Icons.AutoMirrored.Filled.ArrowForward
        "arrow-up-right" -> KozmosPointrGlyphs.ArrowUpRight
        "bell-01" -> Icons.Default.Notifications
        "bluetooth-off" -> Icons.Default.BluetoothDisabled
        "building-01" -> Icons.Default.Business
        "bus" -> Icons.Default.DirectionsBus
        "calendar" -> Icons.Default.CalendarToday
        "check" -> Icons.Default.Check
        "chevron-down" -> Icons.Default.KeyboardArrowDown
        "chevron-left" -> Icons.AutoMirrored.Filled.KeyboardArrowLeft
        "chevron-right" -> Icons.AutoMirrored.Filled.KeyboardArrowRight
        "chevron-up" -> Icons.Default.KeyboardArrowUp
        "clock" -> Icons.Default.AccessTime
        "compass-01" -> Icons.Default.Explore
        "download-01" -> Icons.Default.Download
        "edit-01" -> Icons.Default.Edit
        "home-line" -> Icons.Default.Home
        "info-circle" -> Icons.Default.Info
        "lock-01" -> Icons.Default.Lock
        "log-in-01" -> KozmosPointrGlyphs.LogIn01
        "log-out-01" -> KozmosPointrGlyphs.LogOut01
        "map-01" -> Icons.Default.Map
        "marker-pin-01" -> Icons.Default.Place
        "menu-01" -> Icons.Default.Menu
        "minus" -> Icons.Default.Remove
        "navigation-pointer-01" -> KozmosNavigationGlyphs.NavigationPointer01
        "plus" -> Icons.Default.Add
        "qr-code-01" -> Icons.Default.QrCode2
        "route" -> Icons.Default.Route
        "scan" -> Icons.Default.Search
        "search-md" -> Icons.Default.Search
        "settings-01" -> Icons.Default.Settings
        "trash-01" -> Icons.Default.Delete
        "upload-01" -> Icons.Default.Upload
        "user-01" -> Icons.Default.Person
        "users-01" -> Icons.Default.PersonAddAlt
        "wifi" -> Icons.Default.Wifi
        "x-close" -> Icons.Default.Close
        // Pointr's wayfinding artwork from Pointr Maps - Express, filled, by
        // the kebab case of the names @kozmos-ds/icons exports it under; the
        // SwiftUI KozmosIcon accepts the same names. The directions draw
        // fifteen: the first ten, and hard-left, hard-right, turn-back,
        // follow-the-line and arriving for the turns, turning back, walking
        // and the destination.
        "elevator-up" -> KozmosNavigationGlyphs.ElevatorUp
        "elevator-down" -> KozmosNavigationGlyphs.ElevatorDown
        "stairs-up" -> KozmosNavigationGlyphs.StairsUp
        "stairs-down" -> KozmosNavigationGlyphs.StairsDown
        "escalator-up" -> KozmosNavigationGlyphs.EscalatorUp
        "escalator-down" -> KozmosNavigationGlyphs.EscalatorDown
        "ramp-up" -> KozmosNavigationGlyphs.RampUp
        "ramp-down" -> KozmosNavigationGlyphs.RampDown
        "route-enter" -> KozmosNavigationGlyphs.RouteEnter
        "route-exit" -> KozmosNavigationGlyphs.RouteExit
        "elevator-up-and-down" -> KozmosNavigationGlyphs.ElevatorUpAndDown
        "escalator-no-direction" -> KozmosNavigationGlyphs.EscalatorNoDirection
        "stairs-no-direction" -> KozmosNavigationGlyphs.StairsNoDirection
        "ramp-no-direction" -> KozmosNavigationGlyphs.RampNoDirection
        "route-entrance-exit" -> KozmosNavigationGlyphs.RouteEntranceExit
        "hard-left" -> KozmosNavigationGlyphs.HardLeft
        "hard-right" -> KozmosNavigationGlyphs.HardRight
        "turn-back" -> KozmosNavigationGlyphs.TurnBack
        "follow-the-line" -> KozmosNavigationGlyphs.FollowTheLine
        "arriving" -> KozmosNavigationGlyphs.Arriving
        "custom-transition" -> KozmosNavigationGlyphs.CustomTransition
        "security-control" -> KozmosNavigationGlyphs.SecurityControl
        "shuttle" -> KozmosNavigationGlyphs.Shuttle
        // Decision 237: the route marker's walk cycle and the step-free wheelchair.
        "walk-cycle1" -> KozmosNavigationGlyphs.WalkCycle1
        "walk-cycle2" -> KozmosNavigationGlyphs.WalkCycle2
        "walk-cycle3" -> KozmosNavigationGlyphs.WalkCycle3
        "walk-cycle4" -> KozmosNavigationGlyphs.WalkCycle4
        "walk-cycle5" -> KozmosNavigationGlyphs.WalkCycle5
        "walk-cycle6" -> KozmosNavigationGlyphs.WalkCycle6
        "walk-cycle7" -> KozmosNavigationGlyphs.WalkCycle7
        "walk-cycle8" -> KozmosNavigationGlyphs.WalkCycle8
        "wheelchair-accessible" -> KozmosNavigationGlyphs.WheelchairAccessible
        else -> KozmosPointrIcons.named(name)
    }
}

/** The colour [color] draws an icon in; internal so the muted contrast test reads it. */
@Composable
internal fun resolveIconTint(color: KozmosIconColor): Color = when (color) {
    KozmosIconColor.Default -> LocalContentColor.current
    KozmosIconColor.Muted -> KozmosThemeTokens.primitivesColorsForeground400
    // An icon on a surface is theme/600, as React's text-primary is (decision 59).
    KozmosIconColor.Primary -> KozmosThemeTokens.primitivesColorsTheme600
    KozmosIconColor.Destructive -> KozmosThemeTokens.primitivesColorsEmotionalDanger600
}
