package com.kozmos.components.colorpicker

import android.view.KeyEvent
import android.view.MotionEvent
import android.view.View
import android.view.ViewGroup
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.width
import androidx.compose.foundation.layout.wrapContentSize
import androidx.compose.runtime.Composable
import androidx.compose.runtime.CompositionLocalProvider
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.geometry.Offset
import androidx.compose.ui.geometry.Rect
import androidx.compose.ui.platform.LocalDensity
import androidx.compose.ui.platform.LocalLayoutDirection
import androidx.compose.ui.platform.ViewRootForTest
import androidx.compose.ui.unit.LayoutDirection
import androidx.compose.ui.unit.dp
import com.kozmos.components.LiveSemantics
import com.kozmos.components.ReadNode
import com.kozmos.components.readSemanticsOf
import com.kozmos.components.themeprovider.KozmosMaterialTheme
import com.kozmos.providers.LocalKozmosAnalytics

/** An app that holds an open picker's colour and opacity, and what it and its analytics are told. */
internal class PickerBench {
    var value by mutableStateOf("#135BEC")
    var alpha by mutableStateOf(100f)
    var format by mutableStateOf(KozmosColorPickerFormat.Hsl)
    var enabled by mutableStateOf(true)
    var readOnly by mutableStateOf(false)
    var takes: (String) -> Unit = { value = it }
    val told = mutableListOf<String>()
    val alphas = mutableListOf<Float>()
    val events = mutableListOf<Pair<String, Any?>>()
    var density = 1f

    /** The window the picker is in, where that is not the page's. */
    var window: View? = null

    fun start(colour: String) {
        value = colour
        listOf(told, alphas, events).forEach { it.clear() }
    }

    /** 338 wide, its square 312 by 144. */
    @Composable
    fun Picker(rtl: Boolean = false, presets: List<String> = listOf("#000000", "#1492A6"), panel: Boolean = true) {
        density = LocalDensity.current.density
        CompositionLocalProvider(
            LocalLayoutDirection provides if (rtl) LayoutDirection.Rtl else LayoutDirection.Ltr,
            LocalKozmosAnalytics provides { event ->
                if (event.eventName == "color_changed") events += event.component to event.properties?.get("value")
            }
        ) {
            KozmosMaterialTheme {
                Box(Modifier.wrapContentSize(Alignment.TopStart).width(338.dp)) {
                    KozmosColorPicker(
                        value, { told += it; takes(it) }, alpha = alpha, onAlphaChange = { alphas += it; alpha = it }, format = format,
                        presets = presets, defaultExpanded = true, enabled = enabled, readOnly = readOnly, showPickerPanel = panel
                    )
                }
            }
        }
    }

    /** The bottom sheet's window. */
    fun LiveSemantics.sheet(): View {
        val found = mutableListOf<View>()
        fun walk(view: View, inside: Boolean) {
            if (inside && view is ViewRootForTest) found += view
            val sheet = inside || view.javaClass.name == "androidx.compose.material3.ModalBottomSheetWindow"
            if (view is ViewGroup) for (index in 0 until view.childCount) walk(view.getChildAt(index), sheet)
        }
        walk(view.rootView, false)
        return found.single()
    }

    private fun LiveSemantics.nodes() = window?.let { readSemanticsOf(it) } ?: read()
    fun LiveSemantics.named(name: String): ReadNode = checkNotNull(nodes().merged.firstOrNull { it.description == name }) { "nothing is named \"$name\"" }
    fun LiveSemantics.square(): ReadNode = named("Choose saturation and lightness")

    /** What each of the panel's boxes shows. */
    fun LiveSemantics.boxes(): List<String?> = nodes().merged.filter { it.description?.endsWith(" value") == true }.map { it.editableText }
    /** The colour in the field above the panel. */
    fun LiveSemantics.above(): String = nodes().unmerged.flatMap { it.texts }.first { it.startsWith("#") }

    private var time = 1_000L

    /** A finger at a point of the square's box, in shares of it. */
    fun LiveSemantics.at(x: Float, y: Float, box: Rect = square().frame) = Offset(box.left + box.width * x, box.top + box.height * y)

    fun LiveSemantics.send(action: Int, at: Offset, more: Offset? = null) {
        val on = window ?: view
        on.setLayerType(View.LAYER_TYPE_SOFTWARE, null)
        (on.parent as? View)?.setLayerType(View.LAYER_TYPE_SOFTWARE, null)
        time += 16
        val fingers = listOfNotNull(at, more)
        on.dispatchTouchEvent(
            MotionEvent.obtain(
                1_000L, time, action, fingers.size,
                Array(fingers.size) { index -> MotionEvent.PointerProperties().apply { id = index; toolType = MotionEvent.TOOL_TYPE_FINGER } },
                Array(fingers.size) { index -> MotionEvent.PointerCoords().apply { x = fingers[index].x; y = fingers[index].y; pressure = 1f; size = 1f } },
                0, 0, 1f, 1f, 0, 0, android.view.InputDevice.SOURCE_TOUCHSCREEN, 0
            )
        )
    }

    /** Down, by way of each point in eight moves, and up. */
    suspend fun LiveSemantics.drag(from: Offset, to: Offset = from, then: Offset = to) {
        val through = listOf(from, to, then).distinct().let { if (then == from && to != from) it + then else it }
        send(MotionEvent.ACTION_DOWN, through.first())
        frames(1)
        for ((here, there) in through.zipWithNext()) for (step in 1..8) {
            send(MotionEvent.ACTION_MOVE, here + (there - here) * (step / 8f))
            frames(1)
        }
        send(MotionEvent.ACTION_UP, through.last())
        frames(3)
    }

    /** Whether each key was taken. */
    suspend fun LiveSemantics.key(vararg codes: Int, shift: Boolean = false): List<Boolean> = codes.map { code ->
        val taken = listOf(KeyEvent.ACTION_DOWN, KeyEvent.ACTION_UP).map {
            view.dispatchKeyEvent(KeyEvent(time, time, it, code, 0, if (shift) KeyEvent.META_SHIFT_ON or KeyEvent.META_SHIFT_LEFT_ON else 0))
        }
        frames(3)
        taken.first()
    }

    suspend fun LiveSemantics.focus(name: String) {
        view.requestFocus()
        checkNotNull(named(name).requestFocus) { "\"$name\" takes no focus" }()
        frames(3)
    }

    /** The keyboard's whole text for a box, as if typed over what is there. */
    suspend fun LiveSemantics.type(name: String, text: String) {
        checkNotNull(named(name).setText) { "\"$name\" is not typed in" }(text)
        frames(3)
    }
}
