package com.kozmos.components

import androidx.compose.ui.text.TextStyle
import androidx.compose.ui.text.style.TextOverflow
import com.kozmos.components.fieldwrapper.kozmosFieldLabelStyle
import com.kozmos.components.fieldwrapper.kozmosFieldMessageColor
import com.kozmos.components.fieldwrapper.kozmosFieldName
import androidx.compose.foundation.background
import androidx.compose.foundation.border
import androidx.compose.foundation.clickable
import androidx.compose.foundation.interaction.MutableInteractionSource
import androidx.compose.foundation.interaction.collectIsFocusedAsState
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material3.Icon
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.remember
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.graphics.vector.ImageVector
import androidx.compose.ui.semantics.Role
import androidx.compose.ui.semantics.clearAndSetSemantics
import androidx.compose.ui.semantics.contentDescription
import androidx.compose.ui.semantics.semantics
import androidx.compose.ui.semantics.stateDescription
import androidx.compose.ui.focus.FocusRequester
import androidx.compose.ui.focus.focusRequester
import com.kozmos.components.fieldwrapper.KozmosMixedReset
import com.kozmos.components.fieldwrapper.KozmosFieldDescription
import com.kozmos.components.fieldwrapper.KozmosFieldLabel
import com.kozmos.components.fieldwrapper.KozmosFieldState
import com.kozmos.components.fieldwrapper.KozmosMixedValue
import com.kozmos.components.fieldwrapper.kozmosUnsaidWhen
import androidx.compose.ui.unit.dp
import com.kozmos.components.icon.KozmosPointrIcons
import com.kozmos.components.input.KozmosInputStatus
import com.kozmos.components.input.fieldWords
import com.kozmos.components.surface.KozmosInk
import com.kozmos.components.fieldwrapper.kozmosFieldLook
import com.kozmos.tokens.KozmosDimensions
import com.kozmos.tokens.KozmosThemeTokens

/**
 * The field a picker opens from, drawn by Kozmos as React's pickers are
 * drawn in its FieldWrapper: the label above, a 44-high field with the
 * control radius and the input border on background/0, an icon at its start
 * and, for a date or a time, Figma's chevron at its end; the helper text
 * under it. Status colours the label, the edge and the helper, as
 * KozmosInput's does; focused, the edge is theme/600; disabled or read-only,
 * the field is background/100, and only an enabled, editable one opens.
 *
 * For TalkBack it is one control, a button named by its label, that says the
 * value it shows; the label drawn above is not read a second time.
 *
 * [panel] is drawn anchored to the field's box, the 44 row, not its label
 * or helper (decision 258): a picker's Popover opens under it. While [open],
 * the edge is theme/600, as a focused field's: focus is in the panel.
 *
 * [mixed] (GAP-153, GAP-255): the field stands for several values that
 * differ, and shows none of its own: [mixedLabel] in its place in the
 * placeholder's colour, which TalkBack says once, as the field's state, the
 * drawn words unsaid. [onResetMixed] offers [resetMixedLabel] under the field
 * once it is no longer mixed, never while it is disabled or read-only;
 * pressed, focus goes back to the field. [KozmosMixedValue] has the whole of it.
 *
 * [required] draws FieldWrapper's mark after the label and says
 * [requiredLabel] first of the field's state (decision 265, GAP-469).
 */
@Composable
internal fun KozmosPickerField(
    label: String?,
    value: String?,
    icon: ImageVector,
    onOpen: () -> Unit,
    modifier: Modifier = Modifier,
    chevron: Boolean = true,
    status: KozmosInputStatus = KozmosInputStatus.Default,
    helperText: String? = null,
    enabled: Boolean = true,
    readOnly: Boolean = false,
    mixed: Boolean = false,
    mixedLabel: String = KozmosMixedValue.LABEL,
    onResetMixed: (() -> Unit)? = null,
    resetMixedLabel: String = KozmosMixedValue.RESET_LABEL,
    // The field's own, or the caller's, as a range's one reset hands focus
    // to its start field.
    fieldFocus: FocusRequester = remember { FocusRequester() },
    open: Boolean = false,
    required: Boolean = false,
    requiredLabel: String = KozmosFieldState.REQUIRED_LABEL,
    // Whether the mark is drawn after this field's own label: a range's two
    // fields say it, and its one label above them is marked.
    marked: Boolean = required,
    // A range's two fields' labels are medium, under its own semibold one.
    labelStyle: TextStyle = kozmosFieldLabelStyle,
    // Drawn while there is no value, in the hint's colour, as every empty field's.
    hint: String? = null,
    // Told when [value] does not fit on its line.
    onOverflow: () -> Unit = {},
    // Between the label and the field.
    description: String? = null,
    // False, the label is only said, and is the hint of an empty field that
    // has none: a range's `hideFieldLabels`.
    labelShown: Boolean = true,
    panel: @Composable () -> Unit = {}
) {
    val named = kozmosFieldName(label)
    val statusColor = status.fieldWords
    val interaction = remember { MutableInteractionSource() }
    val focused by interaction.collectIsFocusedAsState()
    val shape = RoundedCornerShape(KozmosDimensions.semanticsRadiusControl)
    val look = kozmosFieldLook(enabled, readOnly, status)
    val words = hint ?: label.takeUnless { labelShown }
    val edge = when {
        status == KozmosInputStatus.Default && (focused || open) && enabled && !readOnly -> KozmosThemeTokens.primitivesColorsTheme600
        else -> look.edge
    }

    Column(
        modifier = modifier.fillMaxWidth(),
        verticalArrangement = Arrangement.spacedBy(KozmosDimensions.primitivesLayoutSpacing75)
    ) {
        if (label != null && labelShown) {
            KozmosFieldLabel(
                text = label,
                required = required && marked,
                style = labelStyle,
                // The status's text role, or the default ink at rest (decision
                // 284), disabled or not, as React's label (decision 255).
                color = statusColor ?: KozmosInk.Default,
                // The field carries this name; heard here too, it is said twice.
                modifier = Modifier.clearAndSetSemantics { }
            )
        }
        KozmosFieldDescription(description)
        // The panel anchors to the field's box, the 44 row.
        Box {
            Row(
                modifier = Modifier
                    .fillMaxWidth()
                    .height(44.dp)
                    .background(look.fill, shape)
                    .border(1.dp, edge, shape)
                    // Read-only, it shows its value and opens nothing, and is not
                    // a disabled button; disabled, it is.
                    .focusRequester(fieldFocus)
                    .then(
                        if (readOnly && enabled) {
                            Modifier
                        } else {
                            Modifier.clickable(
                                interactionSource = interaction,
                                indication = null,
                                enabled = enabled,
                                role = Role.Button,
                                onClick = onOpen
                            )
                        }
                    )
                    .semantics(mergeDescendants = true) {
                        if (named != null) contentDescription = named
                        // Required, then mixed, said as its state; the drawn
                        // words are not said again (GAP-469).
                        val said = listOfNotNull(
                            requiredLabel.takeIf { required && it.isNotBlank() },
                            mixedLabel.takeIf { mixed }
                        )
                        if (said.isNotEmpty()) stateDescription = said.joinToString(", ")
                    }
                    .padding(horizontal = KozmosDimensions.primitivesLayoutSpacing150),
                verticalAlignment = Alignment.CenterVertically,
                horizontalArrangement = Arrangement.spacedBy(KozmosDimensions.primitivesLayoutSpacing100)
            ) {
                Icon(imageVector = icon, contentDescription = null, tint = look.mark, modifier = Modifier.size(16.dp))
                if (mixed) {
                    Text(
                        text = mixedLabel,
                        style = MaterialTheme.typography.bodyMedium,
                        // The placeholder's colour, as a mixed Select's words.
                        color = look.hint,
                        maxLines = 1,
                        modifier = Modifier.weight(1f).kozmosUnsaidWhen(true)
                    )
                } else if (value != null) {
                    Text(
                        text = value,
                        style = MaterialTheme.typography.bodyMedium,
                        color = look.words,
                        maxLines = 1,
                        overflow = TextOverflow.Ellipsis,
                        onTextLayout = { if (it.hasVisualOverflow) onOverflow() },
                        modifier = Modifier.weight(1f)
                    )
                } else if (!words.isNullOrBlank()) {
                    Text(
                        text = words,
                        style = MaterialTheme.typography.bodyMedium,
                        color = look.hint,
                        maxLines = 1,
                        overflow = TextOverflow.Ellipsis,
                        // The field carries its label as its name.
                        modifier = Modifier.weight(1f).kozmosUnsaidWhen(hint == null)
                    )
                } else {
                    // No value, no words: the chevron still keeps to the end.
                    Spacer(Modifier.weight(1f))
                }
                if (chevron) {
                    // Up while the panel is open, as React's.
                    Icon(
                        if (open) KozmosPointrIcons.ChevronUp else KozmosPointrIcons.ChevronDown,
                        contentDescription = null, tint = look.mark, modifier = Modifier.size(16.dp)
                    )
                }
            }
            panel()
        }
        if (KozmosMixedValue.showsReset(mixed, onResetMixed, enabled, readOnly)) {
            KozmosMixedReset(label = resetMixedLabel, onClick = {
                // Focus goes back to the field, as on the web.
                fieldFocus.requestFocus()
                onResetMixed?.invoke()
            })
        }
        if (!helperText.isNullOrBlank()) {
            Text(
                text = helperText,
                style = MaterialTheme.typography.bodyMedium,
                // The status's text role, or the muted colour at rest,
                // disabled or not, as React's FieldWrapper draws it.
                color = kozmosFieldMessageColor(status)
            )
        }
    }
}

/**
 * What a picker's panel opens on: the field's value, or, mixed (GAP-255),
 * nothing chosen, so no one feature's value is offered as the field's.
 */
internal fun <T> pickerInitialValue(value: T?, mixed: Boolean): T? = if (mixed) null else value
