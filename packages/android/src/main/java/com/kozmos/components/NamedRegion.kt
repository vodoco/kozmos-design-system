package com.kozmos.components

import androidx.compose.ui.Modifier
import androidx.compose.ui.semantics.contentDescription
import androidx.compose.ui.semantics.isTraversalGroup
import androidx.compose.ui.semantics.semantics

/**
 * A region or group named as React's `<nav aria-label>`, `role="group"` and
 * `role="region"` are (decision 271, the owner's ruling of 20 Dec 2026;
 * GAP-472): a traversal group whose description is [label], its children
 * still nodes of their own, each with its own actions, walked as one stretch.
 * As AdaptiveMapShell names its control regions.
 *
 * Compose 1.6 has no landmark or container title: its accessibility delegate
 * never sets Android 14's `AccessibilityNodeInfo.setContainerTitle`. The name
 * is the node's content description, and that makes the group a TalkBack
 * stop that says it, Android's nearest thing to a landmark (decision 285):
 * TalkBack focuses a node that is neither focusable nor clickable when it has
 * text, a content description among it, and no focusable ancestor
 * (`AccessibilityNodeInfoUtils.shouldFocusNode`, google/talkback). Two
 * exceptions are TalkBack's: a node with children and the window's bounds,
 * as a map that fills the screen has, is never a stop; and a node that is
 * also a collection, as the tree is, counts as having no text, its name
 * said as focus enters the collection instead. A null or empty label leaves
 * the node unnamed.
 */
internal fun Modifier.kozmosNamedRegion(label: String?): Modifier =
    if (label.isNullOrEmpty()) {
        this
    } else {
        semantics {
            contentDescription = label
            isTraversalGroup = true
        }
    }
