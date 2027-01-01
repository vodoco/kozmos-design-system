package com.kozmos.components.routinginputgroup

import androidx.compose.foundation.background
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.width
import androidx.compose.runtime.Composable
import androidx.compose.runtime.CompositionLocalProvider
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.setValue
import androidx.compose.ui.Modifier
import androidx.compose.ui.platform.LocalDensity
import androidx.compose.ui.platform.LocalLayoutDirection
import androidx.compose.ui.unit.Density
import androidx.compose.ui.unit.Dp
import androidx.compose.ui.unit.LayoutDirection
import androidx.compose.ui.unit.dp
import com.kozmos.components.listbox.KozmosListboxOption
import com.kozmos.components.motion.LocalKozmosAnimatorScale
import com.kozmos.components.routesetuppanel.KozmosRouteSetupPanel
import com.kozmos.components.routesummary.KozmosRoutePresentation
import com.kozmos.components.surface.KozmosSurfaceStyle
import com.kozmos.components.themeprovider.KozmosMaterialTheme
import com.kozmos.tokens.KozmosThemeTokens
import com.kozmos.tokens.LocalKozmosUseDarkTokens

private class Place(val id: String, val name: String, val floor: String, val adds: String? = null)

private val Places = listOf(
    Place("door-6", "Door 6", "Ground floor"),
    Place("coffee", "Coffee", "Ground floor", "+1 min"),
    Place("pharmacy", "Pharmacy", "Ground floor", "+2 min"),
    Place("library", "Library", "Level 2", "+3 min"),
    Place("dining-hall", "Dining Hall", "Level 2"),
    Place("lecture-theatre", "Lecture theatre", "Level 1")
)

/** The same route in Arabic: its places, and every word of the parts. */
private val Arabic = mapOf(
    "Door 6" to "الباب ٦", "Coffee" to "مقهى", "Pharmacy" to "صيدلية", "Library" to "المكتبة", "Dining Hall" to "قاعة الطعام",
    "Lecture theatre" to "قاعة المحاضرات", "Ground floor" to "الطابق الأرضي", "Level 1" to "الطابق ١", "Level 2" to "الطابق ٢",
    "On your way" to "في طريقك", "+1 min" to "+١ د", "+2 min" to "+٢ د", "+3 min" to "+٣ د",
    "Directions" to "الاتجاهات", "Add a stop" to "إضافة محطة", "Show route" to "عرض المسار", "Close directions" to "إغلاق"
)

internal val ArabicRouteLabels = KozmosRoutePlaceLabels(
    point = { index, count -> if (index == 0) "من" else if (index == count - 1) "إلى" else if (count > 3) "محطة ${"٠١٢٣٤٥"[index]}" else "محطة" },
    swap = "تبديل النقاط", addPoint = "إضافة محطة", removePoint = { "إزالة ${it.value}" }, cancelEdit = "إلغاء",
    movePoint = { "نقل ${it.value}" }, moveUp = "تحريك لأعلى", moveDown = "تحريك لأسفل"
)

internal const val LongPlace = "International departures assistance and special services desk"

private fun point(id: String, place: String) = Places.single { it.id == place }.let { KozmosRoutePoint(id, it.name, description = it.floor) }

/**
 * A small app's side of choosing a route's points, as React's
 * `RoutingInputGroup.fixtures.ts`: what it holds, and what it does when the
 * group asks. Everything asked is in [asked], in order.
 */
internal class HeldRoute(vararg stops: String) {
    var points by mutableStateOf(listOf(point("from", "door-6")) + stops.mapIndexed { index, place -> point("stop-${index + 1}", place) } + point("to", "dining-hall"))
    var editing by mutableStateOf<String?>(null)
    var query by mutableStateOf("")
    /** An app that says no: it hears a move, and does not make it. */
    var refuses = false
    val asked = mutableListOf<String>()

    val names get() = points.map { it.value }

    /** On the way while nothing is typed, then what is called that. */
    val options: List<KozmosListboxOption> get() {
        val words = query.trim().lowercase()
        return Places.filter { if (words.isEmpty()) it.adds != null else words in it.name.lowercase() }
            .map { KozmosListboxOption(it.id, it.name, it.floor, trailing = it.adds, group = if (words.isEmpty()) "On your way" else null) }
    }

    fun edit(id: String) { asked += "edit $id"; editing = id; query = "" }
    fun type(words: String) { asked += "type $words"; query = words }
    fun choose(id: String, place: String) { asked += "choose $place"; points = points.map { if (it.id == id) point(id, place) else it }; editing = null; query = "" }
    /** A stop that never had a place goes with its search. */
    fun cancel(id: String) { asked += "cancel $id"; points = points.filter { it.id != id || it.value.isNotEmpty() }; editing = null; query = "" }
    fun swap() { asked += "swap"; points = points.reversed() }
    fun add() {
        asked += "add"
        val id = generateSequence(1) { it + 1 }.map { "stop-$it" }.first { id -> points.none { it.id == id } }
        points = points.dropLast(1) + KozmosRoutePoint(id, "") + points.last()
        editing = id
        query = ""
    }
    fun remove(id: String) { asked += "remove $id"; points = points.filter { it.id != id } }
    fun move(id: String, index: Int) {
        asked += "move $id to $index"
        if (!refuses) points = points.filter { it.id != id }.toMutableList().apply { add(index, points.single { it.id == id }) }
    }
}

/** The group over a [HeldRoute], in the words of the app's language. */
@Composable
internal fun HeldRouteGroup(
    route: HeldRoute,
    modifier: Modifier = Modifier,
    presentation: KozmosRoutePresentation = KozmosRoutePresentation.Hosted,
    surface: KozmosSurfaceStyle = KozmosSurfaceStyle.Solid,
    arabic: Boolean = false,
    status: String? = null
) {
    fun say(words: String) = if (arabic) Arabic[words] ?: words else words
    KozmosRoutingInputGroup(
        points = route.points.map { it.copy(value = say(it.value), description = it.description?.let(::say), placeholder = if (arabic) "ابحث عن محطة" else null) },
        onPointChange = { _, words -> route.type(words) },
        onEditPoint = route::edit,
        modifier = modifier,
        labels = if (arabic) ArabicRouteLabels else KozmosRoutePlaceLabels(),
        surface = surface,
        presentation = presentation,
        editingPointId = route.editing,
        query = route.query,
        options = route.options.map { it.copy(label = say(it.label), description = it.description?.let(::say), trailing = it.trailing?.let(::say), group = it.group?.let(::say)) },
        onSelectPlace = { id, place -> route.choose(id, place.value) },
        onCancelEdit = route::cancel,
        statusText = status,
        onSwap = route::swap,
        onAddPoint = route::add,
        onRemovePoint = route::remove,
        onMovePoint = route::move
    )
}

/** The route in the panel a phone's sheet holds, 20 in from its edges, as the web's fixture has it. */
@Composable
internal fun RouteSheet(
    route: HeldRoute,
    width: Dp = 360.dp,
    dark: Boolean = false,
    arabic: Boolean = false,
    fontScale: Float = 1f,
    animatorScale: Float = 0f,
    inset: Dp = 20.dp,
    status: String? = null
) = CompositionLocalProvider(
    LocalKozmosUseDarkTokens provides dark,
    LocalKozmosAnimatorScale provides animatorScale,
    LocalLayoutDirection provides if (arabic) LayoutDirection.Rtl else LayoutDirection.Ltr,
    LocalDensity provides Density(LocalDensity.current.density, fontScale)
) {
    KozmosMaterialTheme {
        Box(Modifier.width(width).background(KozmosThemeTokens.primitivesColorsBackground0).padding(inset)) {
            fun say(words: String) = if (arabic) Arabic.getValue(words) else words
            val edited = route.points.find { it.id == route.editing }
            KozmosRouteSetupPanel(
                ready = route.points.all { it.value.isNotEmpty() },
                onContinue = if (edited != null) null else ({ route.asked += "show" }),
                onClose = {},
                title = say(if (edited != null && edited.value.isEmpty()) "Add a stop" else "Directions"),
                continueLabel = say("Show route"),
                closeLabel = say("Close directions")
            ) { HeldRouteGroup(route, arabic = arabic, status = status) }
        }
    }
}
