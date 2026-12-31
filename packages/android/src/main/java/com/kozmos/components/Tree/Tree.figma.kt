package com.kozmos.components.tree

import androidx.compose.runtime.Composable
import com.figma.code.connect.Figma
import com.figma.code.connect.FigmaConnect
import com.figma.code.connect.FigmaProperty
import com.figma.code.connect.FigmaType

@FigmaConnect("https://figma.com/design/Yj4O8p6Y9h2Sa9zJVoAiVY?node-id=662-5094")
class KozmosTreeConnect {
    @FigmaProperty(FigmaType.Enum, "Density")
    val density: KozmosTreeDensity = Figma.mapping(
        "Default" to KozmosTreeDensity.Default,
        "Compact" to KozmosTreeDensity.Compact
    )

    @Composable
    fun ComponentExample() {
        KozmosTree(
            data = listOf(
                KozmosTreeNode(
                    id = "map-content",
                    name = "Map content",
                    children = listOf(
                        KozmosTreeNode(id = "places", name = "Places"),
                        KozmosTreeNode(id = "amenities", name = "Amenities")
                    )
                ),
                KozmosTreeNode(
                    id = "reports",
                    name = "Reports",
                    children = listOf(
                        KozmosTreeNode(id = "daily-summary", name = "Daily summary")
                    )
                )
            ),
            density = density
        )
    }
}

// The rows a designer puts in Tree's Content Slot, as Compose's KozmosTreeItem,
// Divided as a divided row (GAP-201).
@FigmaConnect("https://figma.com/design/Yj4O8p6Y9h2Sa9zJVoAiVY?node-id=684-6080")
class KozmosTreeParentItemConnect {
    @FigmaProperty(FigmaType.Text, "Label Text")
    val name: String = "Map content"

    @FigmaProperty(FigmaType.Enum, "Depth")
    val depth: Int = Figma.mapping(
        "0" to 0,
        "1" to 1,
        "2" to 2
    )

    @FigmaProperty(FigmaType.Enum, "Density")
    val density: KozmosTreeDensity = Figma.mapping(
        "Default" to KozmosTreeDensity.Default,
        "Compact" to KozmosTreeDensity.Compact
    )

    @FigmaProperty(FigmaType.Boolean, "Divided")
    val divided: Boolean = false

    // GAP-107: Meta Below draws Meta Text on a line under the label.
    @FigmaProperty(FigmaType.Boolean, "Meta Below")
    val metaBelow: Boolean = false

    @FigmaProperty(FigmaType.Text, "Meta Text")
    val metaText: String = "Changes awaiting publish"

    // GAP-277: Checkable draws the row's box and Checked its check;
    // Disclosure End puts the chevron at the row's end.
    @FigmaProperty(FigmaType.Boolean, "Checkable")
    val checkable: Boolean = false

    // GAP-533: a row that opens and cannot be checked, its box in place of
    // Checkable's.
    @FigmaProperty(FigmaType.Boolean, "Check Disabled")
    val checkDisabled: Boolean = false

    @FigmaProperty(FigmaType.Boolean, "Checked")
    val checked: Boolean = false

    @FigmaProperty(FigmaType.Boolean, "Disclosure End")
    val disclosureEnd: Boolean = false

    // Decision 211, GAP-279: Mixed is the box's dash, a parent some but not
    // all of whose rows are checked; turn Checked off and Mixed on.
    @FigmaProperty(FigmaType.Boolean, "Mixed")
    val mixed: Boolean = false

    // GAP-217: Band draws the selected and hover fills as a band across the
    // row's full width.
    @FigmaProperty(FigmaType.Enum, "RowFill")
    val rowFill: KozmosTreeRowFill = Figma.mapping(
        "Inset" to KozmosTreeRowFill.Inset,
        "Band" to KozmosTreeRowFill.Band
    )

    @Composable
    fun ComponentExample() {
        KozmosTreeItem(
            item = KozmosTreeNode(id = "row", name = name, meta = if (metaBelow) metaText else null, checkDisabled = checkDisabled),
            depth = depth,
            density = density,
            divided = divided,
            metaPlacement = if (metaBelow) KozmosTreeMetaPlacement.Below else KozmosTreeMetaPlacement.Inline,
            checked = if (checkable || checkDisabled) checked else null,
            disclosurePosition = if (disclosureEnd) KozmosTreeDisclosurePosition.End else KozmosTreeDisclosurePosition.Start,
            mixed = mixed,
            rowFill = rowFill
        )
    }
}

@FigmaConnect("https://figma.com/design/Yj4O8p6Y9h2Sa9zJVoAiVY?node-id=687-6789")
class KozmosTreeChildItemConnect {
    @FigmaProperty(FigmaType.Text, "Label Text")
    val name: String = "Place item"

    @FigmaProperty(FigmaType.Enum, "Depth")
    val depth: Int = Figma.mapping(
        "0" to 0,
        "1" to 1,
        "2" to 2
    )

    @FigmaProperty(FigmaType.Enum, "Density")
    val density: KozmosTreeDensity = Figma.mapping(
        "Default" to KozmosTreeDensity.Default,
        "Compact" to KozmosTreeDensity.Compact
    )

    @FigmaProperty(FigmaType.Boolean, "Divided")
    val divided: Boolean = false

    // GAP-107: Meta Below draws Meta Text on a line under the label.
    @FigmaProperty(FigmaType.Boolean, "Meta Below")
    val metaBelow: Boolean = false

    @FigmaProperty(FigmaType.Text, "Meta Text")
    val metaText: String = "Changes awaiting publish"

    // GAP-277: Checkable draws the row's box and Checked its check;
    // Disclosure End puts the chevron at the row's end.
    @FigmaProperty(FigmaType.Boolean, "Checkable")
    val checkable: Boolean = false

    // GAP-533: a row that opens and cannot be checked, its box in place of
    // Checkable's.
    @FigmaProperty(FigmaType.Boolean, "Check Disabled")
    val checkDisabled: Boolean = false

    @FigmaProperty(FigmaType.Boolean, "Checked")
    val checked: Boolean = false

    @FigmaProperty(FigmaType.Boolean, "Disclosure End")
    val disclosureEnd: Boolean = false

    // Decision 211, GAP-279: Mixed is the box's dash, a parent some but not
    // all of whose rows are checked; turn Checked off and Mixed on.
    @FigmaProperty(FigmaType.Boolean, "Mixed")
    val mixed: Boolean = false

    // GAP-217: Band draws the selected and hover fills as a band across the
    // row's full width.
    @FigmaProperty(FigmaType.Enum, "RowFill")
    val rowFill: KozmosTreeRowFill = Figma.mapping(
        "Inset" to KozmosTreeRowFill.Inset,
        "Band" to KozmosTreeRowFill.Band
    )

    @Composable
    fun ComponentExample() {
        KozmosTreeItem(
            item = KozmosTreeNode(id = "row", name = name, meta = if (metaBelow) metaText else null, checkDisabled = checkDisabled),
            depth = depth,
            density = density,
            divided = divided,
            metaPlacement = if (metaBelow) KozmosTreeMetaPlacement.Below else KozmosTreeMetaPlacement.Inline,
            checked = if (checkable || checkDisabled) checked else null,
            disclosurePosition = if (disclosureEnd) KozmosTreeDisclosurePosition.End else KozmosTreeDisclosurePosition.Start,
            mixed = mixed,
            rowFill = rowFill
        )
    }
}

@FigmaConnect("https://figma.com/design/Yj4O8p6Y9h2Sa9zJVoAiVY?node-id=723-8776")
class KozmosTreeItemConnect {
    @FigmaProperty(FigmaType.Text, "Label Text")
    val name: String = "Map content"

    @FigmaProperty(FigmaType.Enum, "Depth")
    val depth: Int = Figma.mapping(
        "0" to 0,
        "1" to 1,
        "2" to 2
    )

    @FigmaProperty(FigmaType.Enum, "Density")
    val density: KozmosTreeDensity = Figma.mapping(
        "Default" to KozmosTreeDensity.Default,
        "Compact" to KozmosTreeDensity.Compact
    )

    @FigmaProperty(FigmaType.Boolean, "Divided")
    val divided: Boolean = false

    // GAP-107: Meta Below draws Meta Text on a line under the label.
    @FigmaProperty(FigmaType.Boolean, "Meta Below")
    val metaBelow: Boolean = false

    @FigmaProperty(FigmaType.Text, "Meta Text")
    val metaText: String = "Changes awaiting publish"

    // GAP-277: Checkable draws the row's box and Checked its check;
    // Disclosure End puts the chevron at the row's end.
    @FigmaProperty(FigmaType.Boolean, "Checkable")
    val checkable: Boolean = false

    // GAP-533: a row that opens and cannot be checked, its box in place of
    // Checkable's.
    @FigmaProperty(FigmaType.Boolean, "Check Disabled")
    val checkDisabled: Boolean = false

    @FigmaProperty(FigmaType.Boolean, "Checked")
    val checked: Boolean = false

    @FigmaProperty(FigmaType.Boolean, "Disclosure End")
    val disclosureEnd: Boolean = false

    // Decision 211, GAP-279: Mixed is the box's dash, a parent some but not
    // all of whose rows are checked; turn Checked off and Mixed on.
    @FigmaProperty(FigmaType.Boolean, "Mixed")
    val mixed: Boolean = false

    // GAP-217: Band draws the selected and hover fills as a band across the
    // row's full width.
    @FigmaProperty(FigmaType.Enum, "RowFill")
    val rowFill: KozmosTreeRowFill = Figma.mapping(
        "Inset" to KozmosTreeRowFill.Inset,
        "Band" to KozmosTreeRowFill.Band
    )

    @Composable
    fun ComponentExample() {
        KozmosTreeItem(
            item = KozmosTreeNode(id = "row", name = name, meta = if (metaBelow) metaText else null, checkDisabled = checkDisabled),
            depth = depth,
            density = density,
            divided = divided,
            metaPlacement = if (metaBelow) KozmosTreeMetaPlacement.Below else KozmosTreeMetaPlacement.Inline,
            checked = if (checkable || checkDisabled) checked else null,
            disclosurePosition = if (disclosureEnd) KozmosTreeDisclosurePosition.End else KozmosTreeDisclosurePosition.Start,
            mixed = mixed,
            rowFill = rowFill
        )
    }
}
