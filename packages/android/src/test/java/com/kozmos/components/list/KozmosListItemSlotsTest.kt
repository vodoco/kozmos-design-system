package com.kozmos.components.list

import androidx.compose.foundation.layout.Column
import com.kozmos.components.checkbox.KozmosCheckbox
import com.kozmos.components.live
import com.kozmos.components.readSemantics
import com.kozmos.components.semanticsPaparazzi
import com.kozmos.components.tag.KozmosTag
import com.kozmos.components.tag.KozmosTagVariant
import com.kozmos.components.themeprovider.KozmosMaterialTheme
import androidx.compose.ui.text.font.FontWeight
import org.junit.Assert.assertEquals
import org.junit.Rule
import org.junit.Test

/**
 * `KozmosListItem`'s slots (GAP-195, decision 135): the checklist row is a
 * ListItem filled in, and TalkBack hears a tour's status with its name.
 */
class KozmosListItemSlotsTest {
    @get:Rule val paparazzi = semanticsPaparazzi()

    @Test fun theChecklistRowReadsItsStatusThenItsName() {
        val tree = paparazzi.readSemantics {
            KozmosMaterialTheme {
                KozmosList {
                    KozmosListItem(
                        text = "Explore the map",
                        description = "Pan, zoom and change levels.",
                        meta = "2 min",
                        leading = { KozmosListItemStatus(status = KozmosListItemStatusValue.Done) },
                        titleAddon = { KozmosTag(text = "Viewer", variant = KozmosTagVariant.Secondary) }
                    )
                }
            }
        }
        assertEquals(
            listOf("Done", "Explore the map", "Viewer", "Pan, zoom and change levels.", "2 min"),
            tree.merged.mapNotNull { it.words }
        )
    }

    @Test fun eachStatusIsOneNodeReadInEnglishOrTheProductsWords() {
        for ((status, words) in listOf(
            KozmosListItemStatusValue.Todo to "Not started",
            KozmosListItemStatusValue.InProgress to "In progress",
            KozmosListItemStatusValue.Done to "Done"
        )) {
            val tree = paparazzi.readSemantics { KozmosMaterialTheme { KozmosListItemStatus(status = status) } }
            assertEquals(listOf(words), tree.merged.mapNotNull { it.words })
        }
        val own = paparazzi.readSemantics {
            KozmosMaterialTheme { KozmosListItemStatus(status = KozmosListItemStatusValue.Done, label = "Terminé") }
        }
        assertEquals(listOf("Terminé"), own.merged.mapNotNull { it.words })
    }

    // Decision 244 (GAP-357): one step status for Pointr Cloud's publish
    // steps and MapScale's processing.
    @Test fun theStepStatusesAreOneNodeEachReadInEnglishOrTheProductsWords() {
        assertEquals(
            listOf("Todo", "InProgress", "Running", "Done", "Failed", "Skipped"),
            KozmosListItemStatusValue.values().map { it.name }
        )
        for ((status, words) in listOf(
            KozmosListItemStatusValue.Running to "Running",
            KozmosListItemStatusValue.Failed to "Failed",
            KozmosListItemStatusValue.Skipped to "Skipped"
        )) {
            val tree = paparazzi.readSemantics { KozmosMaterialTheme { KozmosListItemStatus(status = status) } }
            // The running arc's own "Loading" is never heard: one node.
            assertEquals(listOf(words), tree.merged.mapNotNull { it.words })
        }
        val own = paparazzi.readSemantics {
            KozmosMaterialTheme { KozmosListItemStatus(status = KozmosListItemStatusValue.Failed, label = "Échec") }
        }
        assertEquals(listOf("Échec"), own.merged.mapNotNull { it.words })
    }

    @Test fun theStepRowsReadTheirStatusThenTheirName() {
        val tree = paparazzi.readSemantics {
            KozmosMaterialTheme {
                KozmosList {
                    KozmosListItem(
                        text = "Match the records",
                        leading = { KozmosListItemStatus(status = KozmosListItemStatusValue.Running) }
                    )
                    KozmosListItem(
                        text = "Publish",
                        leading = { KozmosListItemStatus(status = KozmosListItemStatusValue.Skipped) }
                    )
                }
            }
        }
        assertEquals(
            listOf("Running", "Match the records", "Skipped", "Publish"),
            tree.merged.mapNotNull { it.words }
        )
    }

    @Test fun aRunningStepsTitleIsSemibold() {
        assertEquals(FontWeight.SemiBold, listItemTitleWeight(running = true))
        assertEquals(FontWeight.Medium, listItemTitleWeight(running = false))
    }

    /**
     * End to end: a row whose leading mark is running draws its title
     * semibold, and a to-do row beside it medium. Read off the drawn title
     * once the mark's effect has told its row, so removing the row's sink or
     * the mark's effect fails it, where [aRunningStepsTitleIsSemibold] reads
     * only the weight function.
     */
    @Test fun aRunningRowDrawsItsTitleSemibold() {
        paparazzi.live(content = {
            KozmosMaterialTheme {
                Column {
                    KozmosListItem("Matching floors", leading = { KozmosListItemStatus(status = KozmosListItemStatusValue.Running) })
                    KozmosListItem("Reading rows", leading = { KozmosListItemStatus(status = KozmosListItemStatusValue.Todo) })
                }
            }
        }) {
            frames(3)
            val titles = read().unmerged
            fun weight(title: String) = titles.first { it.texts.contains(title) }.fontWeight
            assertEquals("the running row's title", FontWeight.SemiBold, weight("Matching floors"))
            assertEquals("the to-do row's title", FontWeight.Medium, weight("Reading rows"))
        }
    }

    @Test fun everyStepMarkIs20dp() {
        val density = paparazzi.context.resources.displayMetrics.density
        for (status in KozmosListItemStatusValue.values()) {
            val tree = paparazzi.readSemantics { KozmosMaterialTheme { KozmosListItemStatus(status = status) } }
            val mark = tree.named(status.defaultLabel)
            assertEquals(20f, mark.bounds.height / density, 0.5f)
            assertEquals(20f, mark.bounds.width / density, 0.5f)
        }
    }

    @Test fun aStatusMarkIs20dp() {
        val tree = paparazzi.readSemantics {
            KozmosMaterialTheme { KozmosListItemStatus(status = KozmosListItemStatusValue.Todo) }
        }
        val density = paparazzi.context.resources.displayMetrics.density
        val mark = tree.named("Not started")
        assertEquals(20f, mark.bounds.height / density, 0.5f)
        assertEquals(20f, mark.bounds.width / density, 0.5f)
    }

    @Test fun thePersonaRowEndsWithItsCheckbox() {
        val tree = paparazzi.readSemantics {
            KozmosMaterialTheme {
                KozmosListItem(
                    text = "Visitor",
                    selected = true,
                    trailing = { KozmosCheckbox(checked = true, onCheckedChange = {}, label = "Show to Visitor") }
                )
            }
        }
        val words = tree.merged.mapNotNull { it.words }
        assertEquals("Visitor", words.first())
        assertEquals(true, words.last().contains("Show to Visitor"))
    }
}
