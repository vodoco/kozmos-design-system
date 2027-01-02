package com.kozmos.components

import androidx.compose.foundation.layout.ColumnScope
import androidx.compose.foundation.text.KeyboardActions
import androidx.compose.foundation.text.KeyboardOptions
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.filled.Star
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.ui.Modifier
import com.kozmos.components.accordion.KozmosAccordion
import com.kozmos.components.accordion.KozmosAccordionContent
import com.kozmos.components.accordion.KozmosAccordionTrigger
import com.kozmos.components.accordion.KozmosAccordionVariant
import com.kozmos.components.adaptivemapshell.KozmosAdaptiveMapLayout
import com.kozmos.components.search.KozmosSearch
import com.kozmos.components.searchbar.KozmosSearchBar
import com.kozmos.components.select.KozmosSelectItem
import com.kozmos.components.slider.KozmosSlider
import com.kozmos.components.themeprovider.KozmosDesignConfig
import com.kozmos.components.themeprovider.KozmosThemeManager
import com.kozmos.components.themeprovider.KozmosThemeMode
import com.kozmos.components.themeprovider.KozmosThemeProvider
import com.kozmos.tokens.KozmosThemeTokenSets
import com.kozmos.components.radio.KozmosRadioGroup
import com.kozmos.components.listbox.KozmosListbox
import com.kozmos.components.listbox.KozmosListboxOption
import com.kozmos.components.multiselect.KozmosMultiSelect
import com.kozmos.components.adaptivemapshell.KozmosAdaptiveMapShell
import com.kozmos.components.bottomsheet.KozmosBottomSheet
import com.kozmos.components.button.KozmosButtonVariant
import com.kozmos.components.chipinput.KozmosChipInput
import com.kozmos.components.colorpicker.KozmosColorPicker
import com.kozmos.components.colorpicker.KozmosColorPickerFormat
import com.kozmos.components.colorpicker.KozmosColorPickerLabels
import com.kozmos.components.combobox.KozmosCombobox
import com.kozmos.components.combobox.KozmosComboboxLabels
import com.kozmos.components.combobox.KozmosComboboxPopupLayout
import com.kozmos.components.datepicker.KozmosDatePicker
import com.kozmos.components.daterangepicker.KozmosDateRangePicker
import com.kozmos.components.daterangepicker.KozmosDateRangeValue
import com.kozmos.components.dialog.KozmosDialog
import com.kozmos.components.dialog.KozmosDialogSize
import com.kozmos.contracts.KozmosDirectionKind
import com.kozmos.components.manoeuvrecard.KozmosManoeuvreCard
import com.kozmos.components.mapcontrolsgroup.KozmosMapControlsGroup
import com.kozmos.components.mapview.KozmosMapView
import com.kozmos.components.mapview.KozmosMapViewVariant
import com.kozmos.components.navbar.KozmosNavbar
import com.kozmos.components.navbar.KozmosNavbarNavigationAlign
import com.kozmos.components.pagination.KozmosPagination
import com.kozmos.components.adaptivemapshell.KozmosMapPanelPresentation
import com.kozmos.components.categoryfield.KozmosCategoryField
import com.kozmos.components.mapoverlay.KozmosMapOverlay
import com.kozmos.components.mapoverlay.KozmosOverlayPosition
import com.kozmos.components.poicard.KozmosPOICard
import com.kozmos.components.poidetailpanel.KozmosPOIDetailPanel
import com.kozmos.components.poidetailpanel.KozmosPOIDetailPanelPresentation
import com.kozmos.components.poiresultcard.KozmosPOIResultPresentationStyle
import com.kozmos.components.poiresultlist.KozmosPOIResultList
import com.kozmos.components.poiresultlist.KozmosPOIResultListGroup
import com.kozmos.components.poiresultlist.KozmosPOIResultListItem
import com.kozmos.components.popover.KozmosPopover
import com.kozmos.components.contextmenu.KozmosContextMenuArea
import com.kozmos.components.dialog.KozmosDialogContent
import com.kozmos.components.dialog.KozmosDialogFooterLayout
import com.kozmos.components.dialog.KozmosDialogTone
import com.kozmos.components.menu.KozmosMenuContentType
import com.kozmos.components.menu.KozmosMenuItem
import com.kozmos.components.menu.KozmosMenuContent
import com.kozmos.components.navigationitem.KozmosNavigationItem
import com.kozmos.components.navigationitem.KozmosNavigationItemBadgeVariant
import com.kozmos.components.navigationitem.KozmosNavigationItemContent
import com.kozmos.components.navigationitem.KozmosNavigationItemDensity
import com.kozmos.components.navigationitem.KozmosNavigationItemPlacement
import com.kozmos.components.navigationitem.KozmosNavigationItemState
import com.kozmos.components.rating.KozmosRating
import com.kozmos.components.rating.KozmosRatingSize
import com.kozmos.components.rating.KozmosRatingVariant
import com.kozmos.components.table.KozmosTable
import com.kozmos.components.table.KozmosTableCell
import com.kozmos.components.table.KozmosTableDensity
import com.kozmos.components.table.KozmosTableHeaderCell
import com.kozmos.components.table.KozmosTableRow
import com.kozmos.components.table.KozmosTableSelectAllCell
import com.kozmos.components.table.KozmosTableSortDirection
import com.kozmos.components.timepicker.KozmosTimePicker
import com.kozmos.components.toast.KozmosToast
import com.kozmos.components.toast.KozmosToastAction
import com.kozmos.components.toast.KozmosToastContent
import com.kozmos.components.toast.KozmosToastLive
import com.kozmos.components.toast.KozmosToastTone
import com.kozmos.components.toast.KozmosToaster
import com.kozmos.contracts.KozmosPOIDetailsPresentation
import com.kozmos.contracts.KozmosPOIPresentation
import com.kozmos.components.adaptivemapshell.KozmosDefaultPanelDetents
import com.kozmos.components.adaptivemapshell.KozmosMapPanelPlacement
import com.kozmos.components.adaptivemapshell.KozmosMapScreen
import com.kozmos.components.drawer.KozmosDrawerHeader
import com.kozmos.components.drawer.KozmosDrawer
import com.kozmos.components.drawer.KozmosDrawerContent
import com.kozmos.components.drawer.KozmosDrawerPlacement
import com.kozmos.components.drawer.KozmosDrawerSide
import com.kozmos.components.fieldwrapper.KozmosFieldWrapper
import com.kozmos.components.fieldwrapper.KozmosFormField
import com.kozmos.components.dynamicisland.KozmosDynamicIsland
import com.kozmos.components.dynamicisland.KozmosDynamicIslandState
import com.kozmos.components.input.KozmosInput
import com.kozmos.components.input.KozmosInputAction
import com.kozmos.components.fileupload.KozmosFileUpload
import com.kozmos.components.fileupload.KozmosFileUploadPreview
import com.kozmos.components.fileupload.KozmosFileUploadVariant
import com.kozmos.components.fileupload.kozmosFileUploadMaxSize
import com.kozmos.components.input.KozmosInputStatus
import com.kozmos.components.surface.KozmosSurfaceStyle
import com.kozmos.components.tree.KozmosTree
import com.kozmos.components.tree.KozmosTreeActionsVisibility
import com.kozmos.components.tree.KozmosTreeCheckRule
import com.kozmos.components.tree.KozmosTreeDisclosurePosition
import com.kozmos.components.tree.KozmosTreeMetaPlacement
import com.kozmos.components.tree.KozmosTreeRowFill
import com.kozmos.components.tree.KozmosTreeSectionRow
import com.kozmos.components.tree.KozmosTreeSelectionMode
import com.kozmos.components.tree.KozmosTreeStateLabels
import androidx.compose.foundation.lazy.rememberLazyListState
import com.kozmos.components.tree.KozmosTreeDensity
import com.kozmos.components.tree.KozmosTreeItem
import com.kozmos.components.tree.KozmosTreeNode
import com.kozmos.contracts.KozmosMapCollisionInsets
import com.kozmos.contracts.KozmosMapReadiness
import com.kozmos.components.alert.KozmosAlert
import com.kozmos.components.alert.KozmosAlertLive
import com.kozmos.components.alert.KozmosAlertStatus
import com.kozmos.components.avatar.KozmosAvatar
import com.kozmos.components.avatar.KozmosAvatarLoadingStatus
import com.kozmos.components.avatar.KozmosAvatarSize
import com.kozmos.components.clientappbanner.KozmosClientAppBanner
import com.kozmos.components.feedbackcard.KozmosFeedbackCard
import com.kozmos.components.fieldwrapper.KozmosCharacterCount
import com.kozmos.components.progress.KozmosProgress
import com.kozmos.components.progress.KozmosProgressLabelPlacement
import com.kozmos.components.progress.KozmosProgressPlacement
import com.kozmos.components.progress.KozmosProgressShape
import com.kozmos.components.progress.KozmosProgressSize
import com.kozmos.components.poimediagallery.KozmosPOIMediaGallery
import com.kozmos.components.tooltip.KozmosTooltip
import com.kozmos.components.tooltip.KozmosTooltipSide
import com.kozmos.components.tooltip.KozmosTooltipTone
import com.kozmos.components.badge.KozmosBadge
import com.kozmos.components.badge.KozmosBadgeSize
import com.kozmos.components.badge.KozmosBadgeVariant
import com.kozmos.components.bottomnavigation.KozmosBottomNavigation
import com.kozmos.components.breadcrumb.KozmosBreadcrumb
import com.kozmos.components.chip.KozmosChip
import com.kozmos.components.chip.KozmosChipGroup
import com.kozmos.components.chip.KozmosChipGroupSelectionMode
import com.kozmos.components.chip.KozmosChipSize
import com.kozmos.components.chip.KozmosChipVariant
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.Dp
import androidx.compose.ui.unit.DpRect
import com.kozmos.components.floatingactionbutton.KozmosFloatingActionButton
import com.kozmos.components.floatingactionbutton.KozmosFloatingActionButtonSize
import com.kozmos.components.floatingactionbutton.KozmosFloatingActionButtonVariant
import com.kozmos.components.button.KozmosButtonEmotion
import com.kozmos.components.iconbutton.KozmosIconButton
import com.kozmos.components.iconbutton.KozmosIconButtonSize
import com.kozmos.components.iconbutton.KozmosIconButtonVariant
import com.kozmos.components.link.KozmosLink
import com.kozmos.components.aicompanionpanel.KozmosAICompanionPanel
import com.kozmos.components.aicompanionpanel.KozmosAICompanionPanelHeaderVariant
import com.kozmos.components.aimessage.KozmosAIMessage
import com.kozmos.components.aimessage.KozmosAIMessageText
import com.kozmos.components.list.KozmosList
import com.kozmos.components.list.KozmosListItem
import com.kozmos.components.list.KozmosListMarker
import com.kozmos.contracts.KozmosAIMessageStatus
import com.kozmos.components.link.KozmosLinkVariant
import com.kozmos.components.metastrip.KozmosMetaStripItem
import com.kozmos.components.segmentedcontrol.KozmosSegmentedControl
import com.kozmos.components.segmentedcontrol.KozmosSegmentedControlItem
import com.kozmos.components.segmentedcontrol.KozmosSegmentedControlSize
import com.kozmos.components.splitbutton.KozmosSplitButton
import com.kozmos.components.button.KozmosButtonSize
import com.kozmos.components.stepper.KozmosStepper
import com.kozmos.components.stepper.KozmosStepperVariant
import com.kozmos.components.emptystate.KozmosEmptyState
import com.kozmos.components.emptystate.KozmosEmptyStateSize
import com.kozmos.components.heading.KozmosHeadingLevel
import com.kozmos.components.container.KozmosContainerInset
import com.kozmos.components.pageheader.KozmosPageHeader
import com.kozmos.components.pageheader.KozmosPageHeaderSize
import com.kozmos.components.pageheader.KozmosPageHeaderTone
import com.kozmos.components.descriptionlist.KozmosDescriptionListItem
import com.kozmos.components.locationpin.KozmosLocationPin
import com.kozmos.components.locationpin.KozmosLocationPinLabelPlacement
import com.kozmos.components.locationpin.KozmosLocationPinStatus
import com.kozmos.components.mapinfopanel.KozmosMapInfo
import com.kozmos.components.mapinfopanel.KozmosMapInfoContent
import com.kozmos.components.mapinfopanel.KozmosMapInfoTriggerPlacement
import org.junit.Test
import kotlin.time.Duration

/**
 * Every call Drawer, Tree, Input and AdaptiveMapShell took before decision
 * 134's native parameters (GAP-198, 201, 154, 123), and Drawer before its
 * `closeLabel` (GAP-372), by position, by name and with a trailing lambda,
 * beside the new ones. Nothing here runs: the target
 * fails to compile when a new parameter breaks an old call, as it did when
 * `placement` sat before the Drawer's lambdas and the shell's slots before
 * its detent callback. And the calls before decision 271's names and
 * decision 273's `dismissible` (20 Dec 2026), beside the new ones, and the
 * names before decision 274's prefix.
 */
@Suppress("unused")
class KozmosNativePropsCallFormsTest {
    @Test fun theFormsCompile() = Unit

    @Composable
    private fun ThemeForms(content: @Composable () -> Unit) {
        KozmosThemeProvider { Text("Page") }
        KozmosThemeProvider({ Text("Page") })
        KozmosThemeProvider(content)
        KozmosThemeProvider(content = content)
        KozmosThemeManager()
        KozmosThemeManager(KozmosThemeMode.DARK)
        // The new ones.
        KozmosThemeProvider(KozmosThemeMode.DARK) { Text("Page") }
        KozmosThemeProvider(KozmosThemeMode.DARK, { it.name }, "appearance", KozmosThemeTokenSets()) { Text("Page") }
        KozmosThemeProvider(initialConfig = KozmosDesignConfig(reduceMotion = true), persistKey = "design") { Text("Page") }
        KozmosThemeProvider(config = KozmosDesignConfig(false), onConfigChange = { it.copy() }, content = content)
    }

    @Composable
    private fun DrawerForms() {
        KozmosDrawer(true, {}, Modifier, KozmosDrawerSide.Right, true, { Text("Drawer") }) { Text("Page") }
        KozmosDrawer(true, {}, Modifier, KozmosDrawerSide.Right, true, { Text("Drawer") }, { Text("Page") })
        KozmosDrawer(true, {}, drawerContent = { Text("Drawer") }) { Text("Page") }
        KozmosDrawer(true, {}, "Title", Modifier, null, null, KozmosDrawerSide.Left, true) { Text("Page") }
        KozmosDrawer(true, {}, "Title", Modifier, null, null, KozmosDrawerSide.Left, true, { Text("Page") })
        KozmosDrawer(true, {}, "Title") { Text("Page") }
        KozmosDrawer(true, {}, KozmosDrawerContent("Title"), Modifier) { Text("Page") }
        KozmosDrawer(true, {}, KozmosDrawerContent("Title", null, null, KozmosDrawerSide.Right, true))
        // The new ones.
        KozmosDrawer(true, {}, placement = KozmosDrawerPlacement.Inline, label = "Panel", drawerContent = { Text("D") }) { Text("Page") }
        KozmosDrawer(true, {}, "Title", placement = KozmosDrawerPlacement.Inline) { Text("Page") }
        KozmosDrawer(true, {}, KozmosDrawerContent("Title", placement = KozmosDrawerPlacement.Inline))
        // Before closeLabel (GAP-372), by position, and with it.
        KozmosDrawer(true, {}, Modifier, KozmosDrawerSide.Right, true, KozmosDrawerPlacement.Inline, "Panel", { Text("D") }) { Text("Page") }
        KozmosDrawer(true, {}, Modifier, KozmosDrawerSide.Right, true, KozmosDrawerPlacement.Inline, "Panel", { Text("D") }, { Text("Page") })
        KozmosDrawer(true, {}, "Title", Modifier, null, null, KozmosDrawerSide.Left, true, KozmosDrawerPlacement.Fixed) { Text("Page") }
        KozmosDrawer(true, {}, "Title", Modifier, null, null, KozmosDrawerSide.Left, true, KozmosDrawerPlacement.Fixed, { Text("Page") })
        KozmosDrawer(true, {}, KozmosDrawerContent("Title", null, null, KozmosDrawerSide.Right, true, KozmosDrawerPlacement.Fixed))
        KozmosDrawer(true, {}, label = "Panel", closeLabel = "Fermer", drawerContent = { Text("D") }) { Text("Page") }
        KozmosDrawer(true, {}, Modifier, KozmosDrawerSide.Right, true, KozmosDrawerPlacement.Inline, "Panel", "Fermer", { Text("D") }) { Text("Page") }
        KozmosDrawer(true, {}, "Title", closeLabel = "Fermer") { Text("Page") }
        KozmosDrawer(true, {}, "Title", Modifier, null, null, KozmosDrawerSide.Left, true, KozmosDrawerPlacement.Fixed, "Fermer") { Text("Page") }
        KozmosDrawer(true, {}, KozmosDrawerContent("Title", closeLabel = "Fermer"))
        KozmosDrawerHeader("Title", null, true, {})
        KozmosDrawerHeader("Title", closeLabel = "Fermer", onDismissRequest = {})
    }

    @Composable
    private fun DismissibleForms() {
        // Before `dismissible` (decision 273), by position and with a trailing lambda.
        KozmosDialog({}, Modifier, KozmosDialogSize.Default) { Text("Body") }
        KozmosDialog({}, Modifier, KozmosDialogSize.Default, { Text("Body") })
        KozmosDialog({}, "Title", Modifier, null, null, null, null, true, null, null, KozmosDialogSize.Default, null, "Close")
        KozmosPopover(true, {}, Modifier) { Text("Body") }
        KozmosPopover(true, {}, Modifier, { Text("Body") })
        KozmosBottomSheet({}, Modifier) { Text("Body") }
        KozmosBottomSheet({}, Modifier, { Text("Body") })
        KozmosDrawer(true, {}, Modifier, KozmosDrawerSide.Right, true, KozmosDrawerPlacement.Fixed, "Panel", "Close", { Text("D") }, { Text("Page") })
        KozmosDrawer(true, {}, "Title", Modifier, null, null, KozmosDrawerSide.Left, true, KozmosDrawerPlacement.Fixed, "Close", { Text("Page") })
        // The new ones.
        KozmosDialog({}, dismissible = false) { Text("Body") }
        KozmosDialog({}, Modifier, KozmosDialogSize.Default, false) { Text("Body") }
        KozmosDialog({}, "Title", dismissible = false)
        KozmosPopover(true, {}, dismissible = false) { Text("Body") }
        KozmosPopover(true, {}, "Title", dismissible = false)
        KozmosBottomSheet({}, dismissible = false) { Text("Body") }
        KozmosDrawer(true, {}, dismissible = false, drawerContent = { Text("D") }) { Text("Page") }
        KozmosDrawer(true, {}, "Title", dismissible = false) { Text("Page") }
        KozmosDrawer(true, {}, KozmosDrawerContent("Title", dismissible = false))
    }

    /** Before what product teams asked for, wave R, beside the new ones. */
    @Composable
    private fun RequestedForms() {
        KozmosDialog({}, "Title", Modifier, null, null, null, null, true, null, null, KozmosDialogSize.Default, null, "Close", true)
        KozmosDialogContent("Title", null, null, null, null, true, "Close", true)
        KozmosDialogContent("Title", null, null, null, null, true, "Close", true, KozmosDialogTone.Critical, "Critical")
        KozmosRating(3, {}, Modifier, KozmosRatingVariant.Stars, 5, false, "Rating", { item, _, _ -> "$item" }, { value, _, _ -> "$value" })
        KozmosRating(3, {}, Modifier, KozmosRatingVariant.Stars, 5, false, "Rating", { item, _, _ -> "$item" }) { value, _, _ -> "$value" }
        KozmosRating(3, {}) { value, _, _ -> "$value" }
        KozmosRating(3.5f, Modifier, 5, { value, _ -> "$value" })
        KozmosRating(3.5f, Modifier, 5) { value, _ -> "$value" }
        KozmosRating(3.5f) { value, _ -> "$value" }
        KozmosTreeNode("a", "A", emptyList(), "Meta", 3, false, true, null)
        KozmosTable(Modifier, { KozmosTableRow { KozmosTableCell("Name") } }, { Text("Rows") })
        KozmosTable(Modifier, null) { Text("Rows") }
        KozmosTable(Modifier) { Text("Rows") }
        KozmosTable { Text("Rows") }
        KozmosNavigationItem(
            "Home", Modifier, KozmosNavigationItemPlacement.Side, KozmosNavigationItemDensity.Default, KozmosNavigationItemContent.Trailing,
            KozmosNavigationItemState.Default, false, true, false, {}, { Text("Icon") }, { Text("3") }, { Text("End") }
        )
        KozmosNavigationItem(
            "Home", Modifier, KozmosNavigationItemPlacement.Side, KozmosNavigationItemDensity.Default, KozmosNavigationItemContent.Trailing,
            KozmosNavigationItemState.Default, false, true, false, {}, { Text("Icon") }, { Text("3") }
        ) { Text("End") }
        KozmosNavigationItem("Home", content = KozmosNavigationItemContent.Trailing) { Text("End") }
        KozmosNavigationItem()
        val menu = KozmosMenuContent(items = emptyList())
        KozmosContextMenuArea(menu, {}, Modifier, "Show menu", "More options", { Text("Map") })
        KozmosContextMenuArea(menu, {}, Modifier, "Show menu", "More options") { Text("Map") }
        KozmosContextMenuArea(menu, {}, Modifier, "Show menu") { Text("Map") }
        KozmosContextMenuArea(menu, {}) { Text("Map") }
        // The new ones.
        KozmosDialog({}, "Title", tone = KozmosDialogTone.Warning, toneLabel = "Attention")
        KozmosDialog({}, KozmosDialogContent("Title", tone = KozmosDialogTone.Info))
        KozmosDialog({}, "Title", primaryActionText = "Delete", onPrimaryAction = {}, primaryActionVariant = KozmosButtonVariant.Destructive)
        KozmosDialogContent("Title", primaryActionText = "Delete", primaryActionVariant = KozmosButtonVariant.Destructive)
        KozmosRating(2, {}, variant = KozmosRatingVariant.Thumbs, size = KozmosRatingSize.Sm, thumbsUpFirst = true)
        KozmosRating(2, {}, Modifier, KozmosRatingVariant.Thumbs, 5, false, "Rating", { item, _, _ -> "$item" }, KozmosRatingSize.Sm, true) { value, _, _ -> "$value" }
        KozmosRating(3.5f, Modifier, 5, KozmosRatingSize.Sm) { value, _ -> "$value" }
        KozmosTreeNode("a", "A", checkDisabled = true)
        KozmosTable(density = KozmosTableDensity.Compact) { Text("Rows") }
        KozmosTable(Modifier, null, KozmosTableDensity.Compact) { Text("Rows") }
        KozmosNavigationItem("Home", badge = { Text("3") }, badgeVariant = KozmosNavigationItemBadgeVariant.Count) { Text("End") }
        KozmosContextMenuArea(menu, {}, header = { Text("Gate A12") }, menuLabel = "Actions for Gate A12") { Text("Map") }
        KozmosContextMenuArea(menu, {}, Modifier, "Show menu", "More options", { Text("Gate A12") }, "Actions for Gate A12") { Text("Map") }
    }

    /** The pin before a state's form (GAP-240), by position and with a trailing lambda, and that form. */
    @Composable
    private fun PinForms() {
        KozmosLocationPin()
        KozmosLocationPin(Modifier, "Gate 12", 3, true)
        KozmosLocationPin(
            Modifier, "Gate 12", 3, true, false, false, true, "Gate 12", KozmosLocationPinLabelPlacement.Right, {}, {}, "Open details", "Featured"
        ) { Text("Logo") }
        KozmosLocationPin(label = "Gate 12", featured = true) { Text("Logo") }
        // The new one: no state without a label.
        KozmosLocationPin("Beacon 12, installed", KozmosLocationPinStatus.Success)
        KozmosLocationPin(status = null, label = "Beacon 12", number = 12)
        KozmosLocationPin("Beacon 12, for later", KozmosLocationPinStatus.Neutral) { Text("Icon") }
    }

    /** The fields before React's options (GAP-424), by position and with a trailing lambda, and with them. */
    @Composable
    private fun FieldOptionForms() {
        KozmosFieldWrapper(Modifier, "Name", null, null, false, false, KozmosInputStatus.Default, false, null, null) { Text("Body") }
        KozmosFieldWrapper(Modifier, "Name", null, null, false, false, KozmosInputStatus.Default, false, null, null, { Text("Body") })
        KozmosFieldWrapper(Modifier, "Name") { Text("Body") }
        KozmosFormField(Modifier, "Name", null, null, false, KozmosInputStatus.Default, null, false, false, null) { Text("Body") }
        KozmosFormField(Modifier, "Name", null, null, false, KozmosInputStatus.Default, null, false, false, null, { Text("Body") })
        KozmosFormField(label = "Name", errorMessage = null) { Text("Body") }
        // The new ones.
        KozmosFieldWrapper(label = "Name", labelAction = { Text("Copy") }, group = true, count = "1/2", mixed = true, mixedLabel = "Several", onResetMixed = {}, resetMixedLabel = "Back") { Text("Body") }
        KozmosFormField(label = "Name", labelAction = { Text("Copy") }, group = true, count = "1/2", mixed = true, mixedLabel = "Several", onResetMixed = {}, resetMixedLabel = "Back") { Text("Body") }
        // Before `description` (GAP-420, GAP-463), by position, and with it.
        KozmosDatePicker(null, {}, Modifier, "Day", KozmosInputStatus.Default, null, true, false, false, "Several", null, "Back", null, null, null, null, null, null, null, "Choose", "Back", "On", false, "Required", "Choose")
        KozmosDatePicker(null, {}, description = "Ask first.")
        KozmosTimePicker(null, {}, Modifier, "Hour", KozmosInputStatus.Default, null, true, false, false, "Several", null, "Back", null, null, null, null, null, null, null, "Choose", false, "Required", "Choose")
        KozmosTimePicker(null, {}, description = "Ask first.")
        // Before `description` and `hideFieldLabels` (GAP-421), by position, and with them.
        KozmosDateRangePicker(KozmosDateRangeValue(), {}, Modifier, "Stay", "From", "To", null, true, false, KozmosInputStatus.Default, false, false, "Several", null, "Back", null, null, null, null, null, null, null, null, "Choose", "Back", "On", false, "Required")
        KozmosDateRangePicker(KozmosDateRangeValue(), {}, description = "Ask first.", hideFieldLabels = true)
        // Before React's options (GAP-416), by position, and with them.
        KozmosColorPicker("#135BEC", {}, Modifier, 100f, {}, "Brand", null, "Palette", emptyList(), KozmosColorPickerFormat.Hex, null, false, true, false, KozmosInputStatus.Default, false, "Required")
        KozmosColorPicker("#135BEC", {}, Modifier, 100f, {}, "Brand", null, "Palette", emptyList(), KozmosColorPickerFormat.Hex, null, false, true, false, KozmosInputStatus.Default, false, "Required", "Ask first.", {}, {}, "Pick one", true, "Read only")
        KozmosColorPicker("#135BEC", {}, labels = KozmosColorPickerLabels(area = "Colour"))
        KozmosColorPicker("", {}, description = "Ask first.", onFormatChange = {}, onOpenChange = {}, placeholder = "Pick one", showPickerPanel = false, readOnlyLabel = "Read only")
        // Before React's files, types and words (GAP-425), by position, and with them.
        KozmosFileUpload(Modifier, null, "Remove file", KozmosFileUploadPreview.None, "Change", null, null, KozmosFileUploadVariant.Dropzone, null, null, null, { "$it" }, { name, _ -> name }, null, null, KozmosInputStatus.Default, false, null, null, true, {})
        KozmosFileUpload(description = "Ask first.", emptyDescription = "PDF", maxSizeLabel = ::kozmosFileUploadMaxSize, accept = listOf("application/pdf"), value = emptyList(), defaultFiles = emptyList(), listLabel = "Files") {}
        // The typed text the app's (GAP-414), beside the call that leaves it to the field.
        KozmosChipInput(emptyList(), {}) { "$it is there" }
        KozmosChipInput(emptyList(), {}, "tag", {}) { "$it is there" }
        // Where the list goes (GAP-417), by each of the four.
        KozmosCombobox("", { _, _ -> }, "", {}, emptyList(), popupLayout = KozmosComboboxPopupLayout.Overlay)
        KozmosCombobox("", { _, _ -> }, "", {}, emptyList(), KozmosComboboxLabels(), popupLayout = KozmosComboboxPopupLayout.Inline)
        KozmosCombobox("", { _, _ -> }, "", {}, emptyList(), KozmosComboboxLabels(), true, popupLayout = KozmosComboboxPopupLayout.Overlay)
        KozmosCombobox("", { _, _ -> }, "", {}, emptyList(), KozmosComboboxLabels(), true, emptyList(), popupLayout = KozmosComboboxPopupLayout.Overlay)
        // A limit and a filter of the app's own (GAP-439).
        KozmosMultiSelect(emptyList(), {}, "", {}, listOf(KozmosListboxOption("a", "A")), maxSelected = 2, maxSelectedLabel = { "$it at most" }, filterOption = { option, typed -> typed in option.label })
        // Before the group's label and its error (GAP-446), by position, and with them.
        KozmosRadioGroup(Modifier, false, "Multiple values", null, "Reset", true, false, "Required", {})
        KozmosRadioGroup(label = "Floor", error = true, errorMessage = "Choose one.") {}
        // An option that cannot be chosen (GAP-451).
        KozmosSelectItem("a", "A", {}, {}, Modifier, 3, true)
        KozmosSelectItem("a", "A", {}, {}, enabled = false)
        // One value before React's options (GAP-454), by position and with its trailing words, and with them.
        KozmosSlider(50f, {}, Modifier, 0f..100f, true, true, "Volume", false, null, null)
        KozmosSlider(50f, {}, Modifier, 0f..100f, true, true, "Volume", false, null) { "$it%" }
        KozmosSlider(50f, {}) { "$it%" }
        KozmosSlider(value = 50f, onValueChange = {}, formatValue = null)
        KozmosSlider(50f, {}, Modifier, 0f..100f, true, true, "Volume", false, null, true, 5f, true, {}) { "$it%" }
        KozmosSlider(50f, {}, step = 5f, inverted = true, showValueTooltip = true, onValueCommit = { value: Float -> value.toInt() }) { "$it%" }
        // Several, and two as a range.
        KozmosSlider(listOf(20f, 80f), {}, minStepsBetweenThumbs = 2, thumbLabels = listOf("Lowest", "Highest"), onValueCommit = { it.first() }) { "$it%" }
        KozmosSlider(20f..80f, { it.start }, valueRange = 0f..100f, step = 5f, onValueCommit = { it.endInclusive })
    }

    /**
     * The names before decision 274's prefix (GAP-484, GAP-513), each kept
     * one minor as a deprecated alias or wrapper: every one must still
     * compile, by position and by name. Written in full, so the imports
     * above name no deprecated type.
     */
    @Suppress("DEPRECATION", "USELESS_CAST", "UNCHECKED_CAST")
    @Composable
    private fun DeprecatedNameForms() {
        val node: com.kozmos.components.tree.TreeNode = com.kozmos.components.tree.TreeNode("a", "A")
        com.kozmos.components.tree.TreeItem(node, 0)
        com.kozmos.components.tree.TreeItem(item = node, depth = 1, density = KozmosTreeDensity.Compact)
        com.kozmos.components.tree.TreeSectionRow("Levels")
        com.kozmos.components.tree.TreeSectionRow(name = "Levels", count = 2)
        val status: com.kozmos.components.alert.AlertStatus = com.kozmos.components.alert.AlertStatus.Info
        val badgeSize: com.kozmos.components.badge.BadgeSize = com.kozmos.components.badge.BadgeSize.Sm
        val badgeVariant: com.kozmos.components.badge.BadgeVariant = com.kozmos.components.badge.BadgeVariant.Outline
        val item: com.kozmos.components.bottomnavigation.BottomNavigationItem =
            com.kozmos.components.bottomnavigation.BottomNavigationItem("Home", Icons.Default.Star, "home")
        val chipSize: com.kozmos.components.chip.ChipSize = com.kozmos.components.chip.ChipSize.Sm
        val chipVariant: com.kozmos.components.chip.ChipVariant = com.kozmos.components.chip.ChipVariant.Brand
        val counterSize: com.kozmos.components.counter.CounterSize = com.kozmos.components.counter.CounterSize.Sm
        val counterTone: com.kozmos.components.counter.CounterTone = com.kozmos.components.counter.CounterTone.Brand
        val direction: com.kozmos.components.directionstep.DirectionType = com.kozmos.components.directionstep.DirectionType.Left
        val glass: com.kozmos.tokens.GlassEffectToken = com.kozmos.tokens.GlassEffectToken(0.5f, 20f, 1.2f, 0.02f, 0.3f, 0.1f)
        val position: com.kozmos.components.mapoverlay.OverlayPosition = com.kozmos.components.mapoverlay.OverlayPosition.TOP_START
        val segmentSize: com.kozmos.components.segmentedcontrol.SegmentedControlSize =
            com.kozmos.components.segmentedcontrol.SegmentedControlSize.Sm
        val orientation: com.kozmos.components.separator.SeparatorOrientation =
            com.kozmos.components.separator.SeparatorOrientation.Vertical
        val entries: List<com.kozmos.components.splitbutton.SplitContextMenuEntry> = listOf(
            com.kozmos.components.splitbutton.SplitContextMenuItem("Save draft") {},
            com.kozmos.components.splitbutton.SplitContextMenuItem(label = "Publish", enabled = false, onClick = {}),
            com.kozmos.components.splitbutton.SplitContextMenuSeparator
        )
        val stack: com.kozmos.components.stack.StackDirection = com.kozmos.components.stack.StackDirection.Horizontal
        val entry: com.kozmos.components.timeline.TimelineItem = com.kozmos.components.timeline.TimelineItem("09:00", "Doors", "Hall A")
        com.kozmos.components.drawer.DrawerHeader("Filters")
        com.kozmos.components.drawer.DrawerHeader(title = "Filters", description = "Levels", onDismissRequest = {})
        // Each old name is the new type, not a copy of it.
        val same: List<Any> = listOf<Any>(
            status as com.kozmos.components.alert.KozmosAlertStatus,
            badgeSize as com.kozmos.components.badge.KozmosBadgeSize,
            badgeVariant as com.kozmos.components.badge.KozmosBadgeVariant,
            item as com.kozmos.components.bottomnavigation.KozmosBottomNavigationItem,
            chipSize as com.kozmos.components.chip.KozmosChipSize,
            chipVariant as com.kozmos.components.chip.KozmosChipVariant,
            counterSize as com.kozmos.components.counter.KozmosCounterSize,
            counterTone as com.kozmos.components.counter.KozmosCounterTone,
            direction as KozmosDirectionKind,
            glass as com.kozmos.tokens.KozmosGlassEffectToken,
            position as com.kozmos.components.mapoverlay.KozmosOverlayPosition,
            segmentSize as com.kozmos.components.segmentedcontrol.KozmosSegmentedControlSize,
            orientation as com.kozmos.components.separator.KozmosSeparatorOrientation,
            entries as List<com.kozmos.components.splitbutton.KozmosSplitContextMenuEntry>,
            stack as com.kozmos.components.stack.KozmosStackDirection,
            entry as com.kozmos.components.timeline.KozmosTimelineEntry,
            node as KozmosTreeNode
        )
    }

    @Composable
    private fun RegionNameForms() {
        val poi = KozmosPOIPresentation(id = "cafe", name = "Cafe", floorId = "1", floorLabel = "Level 1")
        // Before decision 271's names, by position, the content inside the parentheses.
        KozmosMapView(Modifier, KozmosMapViewVariant.Framed, { Text("Map") })
        KozmosMapView(Modifier, KozmosMapViewVariant.Fill) { Text("Map") }
        KozmosPagination(Modifier, { Text("1") })
        KozmosPagination(Modifier) { Text("1") }
        KozmosNavbar(Modifier, true, KozmosNavbarNavigationAlign.Start, { Text("Logo") })
        KozmosManoeuvreCard(
            KozmosDirectionKind.Left, "Turn left", true, {}, Modifier, null, "Show", "Hide", "Now",
            androidx.compose.ui.unit.Dp(320f), null, null, { Text("Step") }
        )
        KozmosPOIDetailPanel(
            poi, emptyMap(), { _, _ -> }, Modifier, emptyMap(), null, "Close", null, { a, b -> "$a/$b" },
            "Access", "Services", KozmosPOIDetailPanelPresentation.Inline, KozmosPOIDetailsPresentation(),
            emptyMap(), null, "More", "Less", "Tags", "Loading", emptyMap(), null, { Text("More") }
        )
        KozmosPOIDetailPanel(
            poi, emptyMap(), { _, _ -> }, Modifier, emptyMap(), null, "Close", null, { a, b -> "$a/$b" },
            "Access", "Services", KozmosPOIDetailPanelPresentation.Inline, KozmosPOIDetailsPresentation(),
            emptyMap(), null, "More", "Less", "Tags", "Loading", emptyMap(), null, "Actions du lieu", { Text("More") }
        )
        KozmosPOIDetailPanel(poi, emptyMap(), { _, _ -> }) { Text("More") }
        KozmosDynamicIsland(Modifier, KozmosDynamicIslandState.Compact, {}, {}, {}, {}, null, null, null, null, null)
        KozmosDynamicIsland(state = KozmosDynamicIslandState.Expanded) { Text("Then the lifts") }
        KozmosToaster(Modifier, "", kotlin.time.Duration.INFINITE, 3, "Dismiss")
        KozmosMapControlsGroup(Modifier, 0f, {}, {})
        // The new ones.
        KozmosMapView(mapLabel = "Carte") { Text("Map") }
        KozmosPagination(label = "Pages") { Text("1") }
        KozmosNavbar(navigationAlign = KozmosNavbarNavigationAlign.Center, navigationLabel = "Navigation principale", navigation = { Text("Maps") })
        KozmosNavbar(navigationLabel = "Sections", navigation = { Text("Maps") })
        KozmosNavbar(Modifier, false, "Sections", { Text("Logo") })
        KozmosManoeuvreCard(KozmosDirectionKind.Left, "Turn left", true, {}, itineraryLabel = "Trajet") { Text("Step") }
        KozmosPOIDetailPanel(poi, emptyMap(), { _, _ -> }, actionsLabel = "Actions du lieu")
        KozmosToaster(label = "Notifications")
        KozmosMapControlsGroup(label = "Commandes de la carte")
        KozmosTree(listOf(KozmosTreeNode("a", "A")), label = "Arbre")
    }

    @Composable
    private fun TreeForms() {
        val data = listOf(KozmosTreeNode("a", "A"))
        KozmosTree(data, Modifier, KozmosTreeDensity.Compact)
        KozmosTree(data)
        KozmosTreeItem(data[0], 0, KozmosTreeDensity.Default)
        KozmosTreeItem(data[0], 0)
        // The new ones.
        KozmosTree(data, Modifier, KozmosTreeDensity.Default, true, androidx.compose.ui.unit.Dp(16f))
        KozmosTreeItem(data[0], 0, divided = true)
    }

    @Composable
    private fun InputForms() {
        KozmosSearch(
            "v", {}, "P", Modifier, true, true, "L", false, null, true, "Clear", false, "Required", null,
            KeyboardOptions.Default, KeyboardActions.Default, { }
        )
        KozmosSearch("v", {}) { }
        KozmosSearchBar(
            "v", {}, {}, "P", Modifier, true, false, "Read only", "Clear", false, "Required", null,
            KeyboardOptions.Default, KeyboardActions.Default, { }
        )
        KozmosSearchBar("v", {}) { }
        KozmosInput("v", {}, "Placeholder", Modifier, true, false, "Label", KozmosInputStatus.Default, false, null, null)
        KozmosInput(value = "v", onValueChange = {})
        // The new ones.
        KozmosInput("v", {}, "P", Modifier, true, true, "L", KozmosInputStatus.Default, false, null, null, KozmosInputAction.Copy())
        KozmosInput(value = "v", onValueChange = {}, action = KozmosInputAction.Toggle("Featured", Icons.Default.Star, false) {})
    }

    @Composable
    private fun ShellForms() {
        KozmosAdaptiveMapShell(
            {}, Modifier, "Map", KozmosMapReadiness.Ready, null, null, null, null, null, "Details",
            KozmosMapPanelPlacement.End, KozmosMapCollisionInsets.Zero, null, KozmosSurfaceStyle.Solid,
            KozmosDefaultPanelDetents, null, null, null, false, null, "Map controls", "Map corner controls", { _ -> }
        )
        KozmosAdaptiveMapShell(
            {}, Modifier, "Map", KozmosMapReadiness.Ready, null, null, null, null, null, "Details",
            KozmosMapPanelPlacement.End, KozmosMapCollisionInsets.Zero, null, KozmosSurfaceStyle.Solid,
            KozmosDefaultPanelDetents, null, null, null, false, null, "Map controls", "Map corner controls"
        ) { _ -> }
        KozmosAdaptiveMapShell(map = {}, controlsLabel = "Map controls") { _ -> }
        // The new ones.
        KozmosAdaptiveMapShell(
            map = {},
            status = { Text("Route updated") },
            controlsTopStart = { Text("Exit") },
            controlsTopEnd = { Text("Info") },
            topControlsLabel = "Top",
            controlsPadCamera = true
        ) { _ -> }
    }

    /** The parts before O1's options, by position and with a trailing lambda, and with them. */
    @Composable
    private fun WordAndNameForms() {
        KozmosAlert(Modifier, KozmosAlertStatus.Info) { Text("Body") }
        KozmosAlert(Modifier, KozmosAlertStatus.Info, { Text("Body") })
        KozmosAlert(live = KozmosAlertLive.Polite) { Text("Body") }
        KozmosAvatar("https://a.test/1.png", "PC", Modifier, KozmosAvatarSize.Sm)
        KozmosAvatar("https://a.test/1.png", "PC", delayMs = 300, onLoadingStatusChange = { it == KozmosAvatarLoadingStatus.Error })
        KozmosClientAppBanner("App", "Open", {}, Modifier)
        KozmosClientAppBanner("App", "Open", {}, appIconAlt = "Airport of the year")
        KozmosFeedbackCard(Modifier, KozmosSurfaceStyle.Solid, "Title", "Description", false, "Thanks") { _, _ -> }
        KozmosFeedbackCard(Modifier, KozmosSurfaceStyle.Solid, "Title", "Description", false, "Thanks", { _, _ -> })
        KozmosFeedbackCard { _, _ -> }
        KozmosFeedbackCard(
            variant = KozmosRatingVariant.Thumbs, count = KozmosCharacterCount(limit = 200),
            submitLabel = "Envoyer", submittingLabel = "Envoi", commentPlaceholder = "Dites-nous tout"
        ) { _, _ -> }
        KozmosProgress(
            0.5f, Modifier, KozmosProgressShape.Linear, KozmosProgressSize.Md, KozmosEmotion.Themed,
            KozmosProgressLabelPlacement.Center, KozmosProgressPlacement.Inline, "Progress"
        ) { Text("50%") }
        KozmosProgress(
            0.5f, Modifier, KozmosProgressShape.Linear, KozmosProgressSize.Md, KozmosEmotion.Themed,
            KozmosProgressLabelPlacement.Center, KozmosProgressPlacement.Inline, "Progress", { Text("50%") }
        )
        KozmosProgress(
            0.5f, Modifier, KozmosProgressShape.Linear, KozmosProgressSize.Md, KozmosEmotion.Themed,
            KozmosProgressLabelPlacement.Center, KozmosProgressPlacement.Inline, "Progress"
        )
        KozmosProgress(0.5f, shape = KozmosProgressShape.Circular) { Text("50%") }
        KozmosProgress(0.5f, getValueLabel = { "$it" })
        KozmosPOIMediaGallery(emptyList(), "Photos", { a, b -> "$a/$b" }, Modifier, null, 0, "Previous", "Next") { }
        KozmosPOIMediaGallery(emptyList(), "Photos", { a, b -> "$a/$b" }, Modifier, null, 0, "Previous", "Next", { })
        KozmosPOIMediaGallery(emptyList(), "Photos", { a, b -> "$a/$b" }, controlsLabel = "Changer", unavailableLabel = "Indisponible") { }
        KozmosTooltip("Words", Modifier, KozmosTooltipSide.Top, false, KozmosTooltipTone.Default) { Text("Map") }
        KozmosTooltip("Words", Modifier, KozmosTooltipSide.Top, false, KozmosTooltipTone.Default, { Text("Map") })
        KozmosTooltip("Words", onOpenChange = { }, contentDescription = "Longer words") { Text("Map") }
    }

    /** The parts before O3's options, by position and with a trailing lambda, and with them. */
    @Composable
    private fun SmallPartForms() {
        KozmosBadge("New", KozmosBadgeVariant.Default, Modifier, KozmosBadgeSize.Default, "2", true)
        KozmosBadge("New", icon = { Text("*") })
        KozmosBottomNavigation(emptyList(), "map", {}, Modifier)
        KozmosBottomNavigation(emptyList(), "map", {}, inset = true)
        KozmosBreadcrumb(listOf("Home", "Gates"), {}, Modifier)
        KozmosBreadcrumb(listOf("Home", "Gates"), {}) { Text("/") }
        KozmosChipGroup(Modifier, Dp(8f), Dp(16f)) { Text("Chips") }
        KozmosChipGroup(Modifier, Dp(8f), Dp(16f), { Text("Chips") })
        KozmosChip("Vegan", null) { }
        KozmosChip("Vegan", Modifier, KozmosChipVariant.Neutral, KozmosChipSize.Sm, true, null, true, null, null) { }
        KozmosChipGroup(selectionMode = KozmosChipGroupSelectionMode.Single, value = "t2", onValueChange = { }) {
            KozmosChip("Terminal 2", "t2", emotion = KozmosEmotion.Themed)
        }
        KozmosFloatingActionButton({}, Modifier, Icons.Default.Star, null, true, "Add", KozmosFloatingActionButtonVariant.Default, KozmosFloatingActionButtonSize.Sm)
        KozmosFloatingActionButton({}, emotion = KozmosButtonEmotion.Success, isLoading = true, loadingLabel = "Chargement")
        KozmosIconButton(Icons.Default.Star, {}, "Save", Modifier, KozmosIconButtonVariant.Ghost, KozmosIconButtonSize.Default, true, false, null, 3, { "$it" }, ", ", "Loading")
        KozmosIconButton(Icons.Default.Star, {}, "Save", emotion = KozmosButtonEmotion.Danger)
        KozmosLink("Terms", {}, Modifier, true, "open")
        KozmosLink("Terms", {}, variant = KozmosLinkVariant.Subtle)
        KozmosMetaStripItem("Rating", "4.5", true)
        KozmosMetaStripItem("Rating", "4.5") { Text("*") }
        KozmosSegmentedControl(listOf("A", "B"), 0, { })
        KozmosSegmentedControl(listOf("A", "B"), 0, { }, Modifier, KozmosSegmentedControlSize.Sm, true, false, "Label")
        KozmosSegmentedControl(listOf(KozmosSegmentedControlItem("a", "A"), KozmosSegmentedControlItem("b", "B", disabled = true)), "a", { })
        KozmosSplitButton("Save", {}, emptyList(), Modifier, null, null, "More", true) { close -> close() }
        KozmosSplitButton("Save", {}, emptyList(), Modifier, null, null, "More", true, { close -> close() })
        KozmosSplitButton("Save", {}, emptyList()) { close -> close() }
        KozmosSplitButton("Save", {}, emptyList(), variant = KozmosButtonVariant.Outline, size = KozmosButtonSize.Lg)
        KozmosStepper(listOf("One", "Two"), 0, Modifier)
        KozmosStepper(listOf("One", "Two"), 0, variant = KozmosStepperVariant.Dots, positionLabel = { step, count -> "$step/$count" })
    }

    /** The lists and menus before O4's options, by position and with a trailing lambda, and with them. */
    @Composable
    private fun ListAndMenuForms() {
        KozmosTable(header = {
            KozmosTableRow {
                KozmosTableSelectAllCell(1, 2, {}, Modifier, "All", { count, total -> "$count/$total" })
                KozmosTableSelectAllCell(1, 2, {}, Modifier, "All") { count, total -> "$count/$total" }
                KozmosTableSelectAllCell(1, 2, {}) { count, total -> "$count/$total" }
                KozmosTableSelectAllCell(1, 2, {}, Modifier, "All", false) { count, total -> "$count/$total" }
                KozmosTableHeaderCell("Floor", Modifier, 1f)
                KozmosTableHeaderCell("POIs", numeric = true, sortDirection = KozmosTableSortDirection.Descending) { }
            }
        }) {
            KozmosTableRow(Modifier, null, true, {}, "Select Ada", { KozmosTableCell("Ada", Modifier, 1f) })
            KozmosTableRow(Modifier, null, true, {}, "Select Ada") { KozmosTableCell("Ada", Modifier, 1f) }
            KozmosTableRow(Modifier, null, true, {}) { KozmosTableCell("Ada") }
            KozmosTableRow(Modifier, null) { KozmosTableCell("Ada") }
            KozmosTableRow(Modifier, null, true, {}, "Select Ada", false) { KozmosTableCell("3", numeric = true) }
        }
        val node = KozmosTreeNode("a", "A")
        KozmosTree(
            listOf(node), Modifier, KozmosTreeDensity.Default, false, Dp(0f), KozmosTreeSelectionMode.Single, emptySet(), null, KozmosTreeMetaPlacement.Inline,
            null, { _, _ -> }, rememberLazyListState(), false, KozmosTreeCheckRule.Exclusive, KozmosTreeDisclosurePosition.Start, KozmosTreeRowFill.Inset, "Tree"
        )
        KozmosTree(listOf(node), label = "Map content")
        KozmosTree(listOf(node), expandedIds = setOf("a"), onExpandedChange = { }, indent = Dp(12f), actionsVisibility = KozmosTreeActionsVisibility.Auto, renderActions = { Text(it.name) })
        KozmosTreeItem(
            node, 0, KozmosTreeDensity.Default, false, Dp(0f), KozmosTreeMetaPlacement.Inline, null, null, KozmosTreeDisclosurePosition.Start, false, KozmosTreeRowFill.Inset
        )
        KozmosTreeItem(node, 0, renderMeta = { Text(it.name) })
        KozmosTree(listOf(node), stateLabels = KozmosTreeStateLabels(expanded = "Geöffnet", collapsed = "Geschlossen"))
        KozmosTreeItem(node, 0, stateLabels = KozmosTreeStateLabels(showMenu = "Menü anzeigen"))
        KozmosTreeSectionRow("POI", Modifier, 3, 0, KozmosTreeDensity.Default)
        KozmosTreeSectionRow("POI", indent = Dp(12f))
        KozmosToast("Saved", Modifier, "In your places.", "Undo", true, { }, { }, "Close", KozmosToastTone.Success)
        KozmosToast("Saved", duration = Duration.INFINITE, live = KozmosToastLive.Polite, actionAltText = "Save it again", actionEnabled = false, closeEnabled = false)
        val saved = KozmosToastContent("Saved", null, "Undo", true, "Close", KozmosToastTone.Neutral)
        KozmosToast(saved)
        KozmosToast(saved, Modifier, { }, { })
        KozmosToast(saved, Modifier, null, null)
        KozmosToast(saved, Modifier, { }) { }
        KozmosToast(saved) { }
        KozmosToast(saved, onDismiss = { })
        KozmosToast(saved, onDismiss = { }, duration = Duration.INFINITE)
        KozmosToaster(Modifier, "", Duration.INFINITE, 3, "Close", "Notifications")
        KozmosToastAction("Undo") { }
        KozmosToastAction("Undo", { })
        KozmosToastAction(label = "Undo", onClick = { })
        KozmosToastAction("Undo")
        KozmosToastAction("Undo", { }, "Save it again", false)
        KozmosAccordion { }
        KozmosAccordion(Modifier) { }
        KozmosAccordion(Modifier, KozmosAccordionVariant.Boxed) { }
        KozmosAccordion(Modifier, KozmosAccordionVariant.Boxed, { })
        KozmosAccordion(collapsible = false) { }
        KozmosAccordionTrigger("a", null, { }, "A", Modifier, "Step 1/2", { }, false, "Loading")
        KozmosAccordionTrigger("a", "a", { }, "A", expandedLabel = "Open")
        KozmosAccordionTrigger("a", setOf("a"), { }, "A")
        KozmosAccordionContent("a", null) { }
        KozmosAccordionContent("a", null, Modifier, { })
        KozmosAccordionContent("a", setOf("a")) { }
        val rename = KozmosMenuItem("Rename", "Ctrl R", false, false, emptyList(), false, "open in your browser")
        KozmosMenuItem("Rename", "Ctrl R", false, false, listOf("Level 1"), false, "open in your browser", true, false)
        KozmosMenuItem("Rename", enabled = false, inset = true)
        KozmosMenuItem("Level 1", parent = "Move to")
        KozmosMenuContent("Place", listOf(rename), KozmosMenuContentType.Basic)
        KozmosMenuContent("Place", listOf(rename), KozmosMenuContentType.Submenu, false)
        KozmosMenuContent("Place", listOf(rename), labelInset = true, backLabel = "Zurück")
        val placeMenu = KozmosMenuContent(items = listOf(rename))
        KozmosContextMenuArea(placeMenu, { }) { }
        KozmosContextMenuArea(placeMenu, { }, Modifier, "Show menu", "More options") { }
        KozmosContextMenuArea(placeMenu, { }, Modifier, "Show menu", "More options", { }, "Actions") { }
        KozmosContextMenuArea(placeMenu, { }, enabled = false, expanded = null, onOpenChange = { }) { }
        KozmosDialog({}, "Title", footerLayout = KozmosDialogFooterLayout.Stacked)
        KozmosDialog(
            {}, "Title", Modifier, null, null, "Delete", "Keep", true, {}, {}, KozmosDialogSize.Default, null, "Close", true,
            KozmosDialogTone.Critical, "Critical", KozmosButtonVariant.Destructive
        )
        KozmosDialogContent("Title", null, null, "Delete", "Keep", true, "Close", true, KozmosDialogTone.Critical, null, KozmosButtonVariant.Destructive)
        KozmosDialogContent("Title", footerLayout = KozmosDialogFooterLayout.Stacked)
        KozmosBottomSheet({}, Modifier, { Text("Levels") })
        KozmosBottomSheet({}, Modifier, false, { Text("Levels") })
        KozmosBottomSheet({}, Modifier, true) { Text("Levels") }
        KozmosBottomSheet({}) { Text("Levels") }
        KozmosBottomSheet({}, dismissible = false) { Text("Levels") }
        KozmosBottomSheet({}, title = "Directions", label = "Directions to Gate 4", showCloseButton = true, closeLabel = "Done") { Text("Levels") }
    }
    /** The calls before a list of words and a reply that holds one (GAP-502), beside them. */
    @Composable
    private fun ListForms() {
        val slot: @Composable () -> Unit = { Text("Icon") }
        KozmosList { KozmosListItem("Row") }
        KozmosList(Modifier) { KozmosListItem("Row") }
        KozmosList(Modifier, slot)
        KozmosList(content = slot)
        KozmosList(KozmosListMarker.Number) { KozmosListItem("Step") }
        KozmosList(marker = KozmosListMarker.Number, start = 9) { KozmosListItem("Step", content = { KozmosList(KozmosListMarker.Bullet, content = slot) }) }
        KozmosListItem("Row", Modifier, false) { Text("End") }
        KozmosListItem("Row", Modifier, true, "Under", "2 min", false, slot, slot, slot, { Text("End") })
        KozmosListItem("Row", Modifier, true, "Under", "2 min", false, { Text("Mark") }, { Text("Tag") }, { Text("Meta") }) { Text("End") }
        KozmosListItem("Row", Modifier, true, "Under", "2 min", false, null, null, null, null)
        KozmosListItem("Row", leading = slot, trailing = slot)
        KozmosAIMessage()
        KozmosAIMessage { Text("Card") }
        KozmosAIMessage(null, Modifier, KozmosAIMessageStatus.TimedOut)
        KozmosAIMessage("Yes.", Modifier, KozmosAIMessageStatus.Complete, "Replying", "Late", "Said", slot, { Text("Card") })
        KozmosAIMessage("Yes.", Modifier, KozmosAIMessageStatus.Complete, "Replying", "Late", "Said", { Text("Read aloud") }) { Text("Card") }
        KozmosAIMessage("Yes.", trailing = slot) { Text("Card") }
        KozmosAIMessage({ KozmosAIMessageText("Yes.") }) { Text("Card") }
        KozmosAIMessage(activity = "Looking", status = KozmosAIMessageStatus.Streaming)
        KozmosAIMessage(null, "Looking", Modifier, KozmosAIMessageStatus.Streaming, trailing = slot) { Text("Card") }
        KozmosAIMessage({ KozmosAIMessageText("Yes.") }, "Looking", Modifier, KozmosAIMessageStatus.Streaming) { Text("Card") }
        KozmosAIMessage(content = { KozmosAIMessageText("Yes.", Modifier) }, status = KozmosAIMessageStatus.Streaming, trailing = slot)
    }

    /** The assistant's panel before its header's options (GAP-501), beside them. */
    @Composable
    private fun AssistantForms() {
        val slot: @Composable () -> Unit = { Text("Slot") }
        val thread: @Composable ColumnScope.() -> Unit = { Text("Thread") }
        KozmosAICompanionPanel { Text("Thread") }
        KozmosAICompanionPanel(content = thread)
        KozmosAICompanionPanel(Modifier, true, "Assistant", {}, "Close", { false }, { false }, slot, slot) { Text("Thread") }
        KozmosAICompanionPanel(Modifier, true, "Assistant", {}, "Close", { false }, { false }, slot, slot, thread)
        KozmosAICompanionPanel(Modifier, true, "Assistant", {}, "Close", null, null, { Text("Notice") }, { Text("Search") }, { Text("Thread") })
        KozmosAICompanionPanel(Modifier, true, "Assistant", {}, "Close") { Text("Thread") }
        KozmosAICompanionPanel(onClose = {}, actions = { Text("New") }) { Text("Thread") }
        KozmosAICompanionPanel(headerVariant = KozmosAICompanionPanelHeaderVariant.Panel) { Text("Thread") }
    }

    @Composable
    private fun PlaceForms() {
        KozmosPOICard("Cafe", Modifier, "Level 1", { Text("Bread") }, { Text("Picture") }, { Text("Go") }, {}, "Fermer")
        KozmosPOICard("Cafe", badges = { Text("Open") }, onClick = {}, selectionLabel = "Choose Cafe")
        KozmosCategoryField("Cafes", {}, Modifier, 3, null, "Effacer", { "$it" }, { Text("Icon") })
        KozmosCategoryField("Cafes", {}, Modifier, 3, null, "Effacer", { "$it" }) { Text("Icon") }
        KozmosCategoryField("Cafes", {}) { Text("Icon") }
        KozmosCategoryField("Cafes", {}, trailing = { Text("Ask") }) { Text("Icon") }
        KozmosListbox(listOf(KozmosListboxOption("a", "A")), listOf("a"), { _, _ -> }, Modifier, false, true, 200.dp, emptyList(), null, false, "a")
        val over: @Composable () -> Unit = { Text("Zoom") }
        KozmosAdaptiveMapShell(
            over, Modifier, "Map", KozmosMapReadiness.Ready, null, over, over, over, over, "Details", KozmosMapPanelPlacement.Start, KozmosMapCollisionInsets.Zero,
            {}, KozmosSurfaceStyle.Solid, KozmosDefaultPanelDetents, null, over, over, false, over, "Controls", "Corners", over, over, over, "Top corners", false, {}
        )
        KozmosAdaptiveMapShell(over, panel = over) { _ -> }
        KozmosAdaptiveMapShell(over, panel = over, panelPresentation = KozmosMapPanelPresentation.Side, onLayoutChange = {}) { _ -> }
        // A layout an app makes itself, for a preview of its own, before the screen was told (decision 336) and with it.
        val box = DpRect(0.dp, 0.dp, 390.dp, 844.dp)
        KozmosAdaptiveMapLayout(box, null, KozmosAdaptiveMapLayout.Presentation.Bottom)
        KozmosAdaptiveMapLayout(mapBounds = box, panelBounds = box, presentation = KozmosAdaptiveMapLayout.Presentation.Side, screen = KozmosMapScreen.Tablet)
        val about = KozmosMapInfoContent("About this map")
        KozmosMapInfo(false, {}, about) { Text("Map") }
        KozmosMapInfo(false, {}, about, Modifier, true, null, "Information", "Close", "Questions", "Copyright", over)
        KozmosMapInfo(false, {}, about, Modifier, true, null, "Information", "Close", "Questions", "Copyright") { Text("Map") }
        KozmosMapInfo(false, {}, about, triggerPlacement = KozmosMapInfoTriggerPlacement.Shell) { Text("Map") }
        KozmosMapOverlay(Modifier, KozmosOverlayPosition.TOP_END, over)
        KozmosMapOverlay(Modifier, KozmosOverlayPosition.TOP_END) { Text("Zoom") }
        KozmosMapOverlay { Text("Zoom") }
        KozmosMapOverlay(content = over)
        KozmosMapOverlay(collisionInsets = KozmosMapCollisionInsets(bottom = 24.0)) { Text("Zoom") }
        val results = emptyList<KozmosPOIResultListItem>()
        KozmosPOIResultList(results, "None", {}) { _, _ -> }
        KozmosPOIResultList(emptyList(), "None", {}, emptyState = { Text("None") })
        KozmosPOIResultList(results, "None", {}, Modifier, "Places", null, "Featured", null, null, emptyMap(), false, "Actions") { _, _ -> }
        KozmosPOIResultList(results, "None", {}, Modifier, "Places", null, "Featured", null, null, emptyMap(), false, "Actions", "Not listed") { _, _ -> }
        KozmosPOIResultList(results, "None", {}, Modifier, "Places", null, "Featured", null, null, emptyMap(), false, "Actions", "Not listed", KozmosPOIResultPresentationStyle.Sdk) { _, _ -> }
        KozmosPOIResultList(results, "None", {}, Modifier, "Places", null, "Featured", null, null, emptyMap(), false, "Actions", "Not listed", KozmosPOIResultPresentationStyle.Sdk, {}, "Open") { _, _ -> }
        KozmosPOIResultList(results, "None", {}, Modifier, "Places", null, "Featured", null, null, emptyMap(), false, "Actions", "Not listed", KozmosPOIResultPresentationStyle.Sdk, {}, "Open", { _, _ -> }) { _, _ -> }
        KozmosPOIResultList(results, "None", {}, presentationStyle = KozmosPOIResultPresentationStyle.Sdk, onOpen = {}, onHostAction = { _, _ -> })
        KozmosPOIResultList(results, "None", {}, header = { Text("Notice") }, scrollSelectedIntoView = true) { _, _ -> }
        KozmosPOIResultList(listOf(KozmosPOIResultListGroup("a", results)), "None", {}, showMoreLabel = { "$it" }, hideLabel = "Less", onGroupExpandedChange = { _, _ -> })
    }

    /** The parts before what product teams asked for next (GAP-326, 327, 331), by position and with a trailing lambda, and with it. */
    @Composable
    private fun ProductRequestForms() {
        val slot: @Composable () -> Unit = { Text("Slot") }
        KozmosEmptyState("None", "Try again", slot, slot, KozmosEmptyStateSize.Compact, Modifier, null, emptyList(), null, KozmosEmotion.Alert)
        KozmosEmptyState("None", titleLevel = KozmosHeadingLevel.H2)
        KozmosPageHeader("Settings", Modifier, "Words", KozmosPageHeaderTone.Default, KozmosPageHeaderSize.Lg, KozmosContainerInset.Window, slot, slot) { Text("Save") }
        KozmosPageHeader("Settings", Modifier, "Words", KozmosPageHeaderTone.Default, KozmosPageHeaderSize.Lg, KozmosContainerInset.Window, slot, slot, { Text("Save") })
        KozmosPageHeader("Settings") { Text("Save") }
        KozmosPageHeader("Settings", { Text("Draft") })
        KozmosPageHeader("Settings", slot, Modifier, "Words", KozmosPageHeaderTone.Default, KozmosPageHeaderSize.Lg, KozmosContainerInset.Window, slot, slot, { Text("Save") })
        KozmosPageHeader("Settings", { Text("Draft") }) { Text("Save") }
        KozmosPageHeader("Settings", titleAddon = slot, info = slot) { Text("Save") }
        KozmosPageHeader("Settings", leading = slot) { Text("Save") }
        KozmosPageHeader("Settings", leading = slot, titleAddon = slot, info = slot)
        KozmosDescriptionListItem("Name", "Gate A12")
        KozmosDescriptionListItem("Name", "Gate A12", Modifier, slot)
        KozmosDescriptionListItem("Name", "Gate A12") { Text("Copy") }
        KozmosDescriptionListItem("Featured", true, Modifier, "Oui", "Non", slot)
        KozmosDescriptionListItem("Tags") { Text("Food") }
        KozmosDescriptionListItem("Tags", Modifier, null, slot)
        KozmosDescriptionListItem("Notes", "Long", maxLines = 3, readMoreLabel = "Plus", readLessLabel = "Moins") { Text("Copy") }
    }
}
