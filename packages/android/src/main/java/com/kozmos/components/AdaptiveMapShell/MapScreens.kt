package com.kozmos.components.adaptivemapshell

import androidx.compose.ui.unit.Dp
import androidx.compose.ui.unit.dp

// Which screen a map shell is on, and how its sheet stands there: the web's
// `recipes/adaptive-map-layout.ts`, held to it by the table the three
// platforms share (scripts/component-looks/screens.json). Pure, so every rule
// is tested without a shell.

/**
 * The kind of screen a map shell is on, React's `MapScreen`: read from the
 * shell's own box and never from the device, so a map in part of a window is
 * read by the part it has.
 *
 * It says what a map should hold, not where its panel stands: that is
 * [KozmosAdaptiveMapLayout.presentation]. A phone's map, either way up, draws
 * no language switcher, no Exit building and no written credits; a tablet's
 * may, though its panel is a sheet too. The web's desktop and kiosk are its
 * own.
 */
enum class KozmosMapScreen {
    /** Under 600dp wide, or under 480 tall and under 1024 wide, which is a phone on its side. */
    Phone,

    /** Any other, either way up. */
    Tablet
}

/** The kind of screen a shell [width] by [height] is. */
internal fun kozmosMapScreen(width: Dp, height: Dp): KozmosMapScreen =
    if (width < 600.dp || (height < ShortScreen && width < 1024.dp)) KozmosMapScreen.Phone else KozmosMapScreen.Tablet

/** How a sheet stands across the map, React's `MapSheetStand`. */
internal enum class KozmosSheetStand {
    /** As wide as the map: on an upright phone, and on any map under 560 wide. */
    Edge,

    /** At its side of the map, which keeps the rest: on a phone on its side (decision 336). */
    Column,

    /** A phone's own width, in the middle: on a tablet (decision 337). */
    Centre
}

/** How a sheet stands on a shell [height] tall, whose map is [mapWidth] wide. */
internal fun kozmosSheetStand(screen: KozmosMapScreen, height: Dp, mapWidth: Dp): KozmosSheetStand = when {
    mapWidth < 560.dp -> KozmosSheetStand.Edge
    screen == KozmosMapScreen.Tablet -> KozmosSheetStand.Centre
    height < ShortScreen -> KozmosSheetStand.Column
    else -> KozmosSheetStand.Edge
}

/** Where a sheet is across the map, and the turn over it: from the map's own left edge. */
internal data class KozmosSheetAcross(val left: Dp, val width: Dp) {
    val right: Dp get() = left + width
}

/**
 * Where a sheet that stands like [stand] is across a map [mapWidth] wide whose
 * panel is at its right when [onRight]. [safeLeft] and [safeRight] are the
 * device's own safe areas: a column stands clear of one wider than its 48.
 */
internal fun kozmosSheetAcross(
    stand: KozmosSheetStand,
    mapWidth: Dp,
    onRight: Boolean,
    safeLeft: Dp = 0.dp,
    safeRight: Dp = 0.dp
): KozmosSheetAcross = when (stand) {
    KozmosSheetStand.Edge -> KozmosSheetAcross(0.dp, mapWidth)
    KozmosSheetStand.Column -> KozmosSheetAcross(
        if (onRight) mapWidth - maxOf(ColumnInset, safeRight) - ColumnWidth else maxOf(ColumnInset, safeLeft), ColumnWidth
    )
    KozmosSheetStand.Centre -> KozmosSheetAcross((mapWidth - PhoneWidth) / 2, PhoneWidth)
}

/**
 * Whether the corners and the controls, [widest] the widest of them, fit at
 * both sides of a tablet's sheet, on the map between [left] and [right]: they
 * stand at the map's own corners then, as if there were no sheet.
 */
internal fun KozmosSheetAcross.leavesRoomFor(widest: Dp, left: Dp, right: Dp): Boolean =
    minOf(this.left - left, right - this.right) >= widest + 32.dp

/** A screen shorter than this and no wider than a small desktop is a phone on its side. */
private val ShortScreen = 480.dp
private val ColumnInset = 48.dp
private val ColumnWidth = 353.dp

/** A phone's width: a tablet's sheet's, and the turn's over it. */
private val PhoneWidth = 402.dp
