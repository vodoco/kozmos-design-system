package com.kozmos.components

import android.view.View
import android.view.accessibility.AccessibilityNodeInfo
import android.view.accessibility.AccessibilityNodeProvider
import androidx.compose.runtime.Composable
import androidx.compose.ui.platform.ViewRootForTest
import androidx.compose.ui.semantics.SemanticsNode
import androidx.compose.ui.semantics.SemanticsProperties
import androidx.compose.ui.semantics.getOrNull
import app.cash.paparazzi.Paparazzi

/**
 * One node as TalkBack is given it: the AccessibilityNodeInfo the view's node
 * provider builds for it, the virtual view [id] it has there, its parent's,
 * and Compose's own [node] where it is one. A claim about what TalkBack
 * hears reads [info]: Compose's semantics tree is not what TalkBack walks.
 * Compose 1.6 leaves a merging node's description and role out of its own
 * info once it has children, and gives each a node of its own among them, a
 * "fake" node, which is no SemanticsNode a test can walk to: [node] is null.
 */
class HeardNode(val id: Int, val info: AccessibilityNodeInfo, val parentId: Int?, val node: SemanticsNode?) {
    val text: String? get() = info.text?.toString()
    val description: String? get() = info.contentDescription?.toString()
    /** Whether TalkBack stops on it, as a line or a control of its own. */
    val isStop: Boolean get() = info.isScreenReaderFocusable
    val clicks: Boolean get() = info.actionList.any { it.id == AccessibilityNodeInfo.ACTION_CLICK }
    /** Compose's own node, or one Compose made for a merging node's description or role. */
    val isFake: Boolean get() = node == null

    /** What TalkBack reads for it alone: its description, else its words. */
    val said: String? get() = description ?: text

    override fun toString(): String =
        "${info.className}${if (isFake) " (fake)" else ""} text=$text desc=$description stop=$isStop click=$clicks error=${info.error}"
}

/** A child's virtual view id, from the info's own list: the platform keeps the getter hidden. */
private val childId = AccessibilityNodeInfo::class.java.getMethod("getChildId", Int::class.javaPrimitiveType)
private fun AccessibilityNodeInfo.childIds(): List<Int> =
    (0 until childCount).map { ((childId.invoke(this, it) as Long) ushr 32).toInt() }

/**
 * Every node TalkBack is given for [content], read once it has drawn three
 * frames: from the host view's info down, each child as the info lists it,
 * and with every node Compose makes for TalkBack alone. The list is the order
 * they are composed in; where TalkBack goes is [traversalOrder]'s to say.
 * [script] runs first, as a live test's does.
 */
fun Paparazzi.heardNodes(
    content: @Composable () -> Unit,
    script: suspend LiveSemantics.() -> Unit = {}
): List<HeardNode> {
    var heard: List<HeardNode>? = null
    live(content = content) {
        script()
        frames(3)
        val owner = (view as ViewRootForTest).semanticsOwner
        val provider = checkNotNull(view.accessibilityNodeProvider) { "Compose gave no node provider" }
        val composed = mutableMapOf<Int, SemanticsNode>()
        fun index(node: SemanticsNode) { composed[node.id] = node; node.children.forEach(::index) }
        index(owner.unmergedRootSemanticsNode)
        val nodes = mutableListOf<HeardNode>()
        fun walk(id: Int, parent: Int?) {
            val info = provider.createAccessibilityNodeInfo(id) ?: return
            // The host stands for the root node.
            val node = if (id == AccessibilityNodeProvider.HOST_VIEW_ID) owner.unmergedRootSemanticsNode else composed[id]
            nodes += HeardNode(id, info, parent, node)
            info.childIds().forEach { walk(it, id) }
        }
        walk(AccessibilityNodeProvider.HOST_VIEW_ID, null)
        heard = nodes
    }
    return checkNotNull(heard)
}

/** The nodes whose parent, as TalkBack is given them, is [parent]. */
fun List<HeardNode>.childrenOf(parent: HeardNode): List<HeardNode> =
    filter { it.parentId == parent.id }

/**
 * What TalkBack hears as it stops on [stop]: its own words or description,
 * then those of each child it does not stop on, and theirs, in order; the
 * way TalkBack speaks a control and what is drawn in it.
 */
fun List<HeardNode>.heardOn(stop: HeardNode): List<String> {
    fun under(node: HeardNode): List<String> =
        childrenOf(node).filter { !it.isStop }.flatMap { listOfNotNull(it.said) + under(it) }
    return listOfNotNull(stop.said) + under(stop)
}

/**
 * What each stop of this composition says, in the order TalkBack goes: Compose
 * tells it which one comes before which, from where they stand and from
 * `traversalIndex`, which the list of children does not show. Compose works it
 * out only while a screen reader is on, which layoutlib never is: its own
 * switch for a test says so.
 */
fun View.traversalOrder(): List<String> {
    val delegate = javaClass.getDeclaredField("composeAccessibilityDelegate").apply { isAccessible = true }.get(this)
    delegate.javaClass.getMethod("setAccessibilityForceEnabledForTesting\$ui_release", Boolean::class.javaPrimitiveType).invoke(delegate, true)
    delegate.javaClass.getDeclaredField("currentSemanticsNodesInvalidated").apply { isAccessible = true }.setBoolean(delegate, true)
    val provider = checkNotNull(accessibilityNodeProvider)
    val key = "android.view.accessibility.extra.EXTRA_DATA_TEST_TRAVERSALBEFORE_VAL"
    val names = mutableMapOf<Int, String>()
    val next = mutableMapOf<Int, Int>()
    fun walk(node: SemanticsNode) {
        val words = node.config.getOrNull(SemanticsProperties.Text)?.joinToString { it.text } ?: node.config.getOrNull(SemanticsProperties.ContentDescription)?.joinToString()
        if (words != null) names[node.id] = words
        provider.createAccessibilityNodeInfo(node.id)?.let { info ->
            provider.addExtraDataToAccessibilityNodeInfo(node.id, info, key, null)
            if (info.extras.containsKey(key)) next[node.id] = info.extras.getInt(key)
        }
        node.children.forEach(::walk)
    }
    walk((this as ViewRootForTest).semanticsOwner.rootSemanticsNode)
    val first = checkNotNull(next.keys.firstOrNull { it !in next.values }) { "no order: $names" }
    return generateSequence(first) { next[it] }.mapNotNull { names[it] }.toList()
}
