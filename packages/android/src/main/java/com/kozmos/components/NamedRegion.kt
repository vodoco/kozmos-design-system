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
 * never sets Android 14's `AccessibilityNodeInfo.setContainerTitle`, so the
 * name is in the node TalkBack is given, where accessibility services and
 * tests read it, and the group is not one TalkBack stops on. A null or empty
 * label leaves the node unnamed.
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
