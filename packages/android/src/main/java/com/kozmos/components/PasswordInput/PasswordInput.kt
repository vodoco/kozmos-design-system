package com.kozmos.components.passwordinput

import androidx.compose.foundation.text.KeyboardActions
import com.kozmos.components.fieldwrapper.KozmosFieldLabel
import com.kozmos.components.fieldwrapper.rememberKozmosHeldText

import com.kozmos.components.fieldwrapper.kozmosFieldLabelColor
import com.kozmos.components.fieldwrapper.kozmosFieldMessageColor
import androidx.compose.ui.semantics.semantics
import com.kozmos.components.fieldwrapper.kozmosFieldState
import com.kozmos.components.fieldwrapper.KozmosFieldState
import androidx.compose.foundation.background
import androidx.compose.foundation.border
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.fillMaxHeight
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.foundation.text.BasicTextField
import androidx.compose.foundation.text.KeyboardOptions
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.filled.Visibility
import androidx.compose.material.icons.filled.VisibilityOff
import androidx.compose.material3.Icon
import androidx.compose.material3.IconButton
import androidx.compose.material3.IconButtonDefaults
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.saveable.rememberSaveable
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.graphics.SolidColor
import androidx.compose.ui.text.input.KeyboardType
import androidx.compose.ui.text.input.PasswordVisualTransformation
import androidx.compose.ui.text.input.VisualTransformation
import androidx.compose.ui.unit.dp
import com.kozmos.components.input.KozmosInputStatus
import com.kozmos.components.input.fieldEdge
import com.kozmos.components.input.fieldWords
import com.kozmos.components.surface.KozmosInk
import com.kozmos.tokens.KozmosDimensions
import com.kozmos.tokens.KozmosThemeTokens

@Composable
fun KozmosPasswordInput(
    value: String,
    onValueChange: (String) -> Unit,
    modifier: Modifier = Modifier,
    label: String? = null,
    placeholder: String = "",
    enabled: Boolean = true,
    readOnly: Boolean = false,
    status: KozmosInputStatus = KozmosInputStatus.Default,
    error: Boolean = false,
    helperText: String? = null,
    errorMessage: String? = null,
    visible: Boolean? = null,
    defaultVisible: Boolean = false,
    showToggle: Boolean = true,
    showPasswordLabel: String = "Show password",
    hidePasswordLabel: String = "Hide password",
    /** Said as a read-only field's state (GAP-235); a product that translates passes its own. */
    readOnlyLabel: String = KozmosFieldState.READ_ONLY_LABEL,
    /**
     * Called by the toggle with the state it asks for, [visible] held or not
     * (GAP-485): a caller holding [visible] sets it from here.
     */
    onVisibleChange: ((Boolean) -> Unit)? = null,
    /** Said "Required" in the field's state, the mark after the label (decision 265, GAP-469). */
    required: Boolean = false,
    requiredLabel: String = KozmosFieldState.REQUIRED_LABEL,
    /** At most this many characters, typed or pasted, as the browser's `maxlength` (GAP-471). */
    maxLength: Int? = null,
    /**
     * The keyboard (GAP-473): React's `inputMode` is its `keyboardType`,
     * `autoCapitalize` its `capitalization`, `enterKeyHint` its `imeAction`.
     * It stays a password's keyboard: a number pad becomes the number
     * password pad, any other the password keyboard.
     */
    keyboardOptions: KeyboardOptions = KeyboardOptions.Default,
    keyboardActions: KeyboardActions = KeyboardActions.Default
) {
    var internalVisible by rememberSaveable { mutableStateOf(defaultVisible) }
    val isVisible = visible ?: internalVisible
    val effectiveStatus = if (error) KozmosInputStatus.Error else status
    val supportingText = errorMessage ?: helperText
    val fieldShape = RoundedCornerShape(KozmosDimensions.semanticsRadiusControl)
    val statusColor = effectiveStatus.fieldWords
    val borderColor = effectiveStatus.fieldEdge ?: KozmosThemeTokens.semanticsBorderInput
    val fieldBackground = if (!enabled || readOnly) {
        KozmosThemeTokens.primitivesColorsBackground100
    } else {
        KozmosThemeTokens.primitivesColorsBackground0
    }
    // The typed value: plain, as at rest, in every status (decision 255); the
    // label and the message carry the status.
    val textColor = when {
        !enabled -> KozmosThemeTokens.primitivesColorsForeground500
        else -> KozmosInk.Default
    }
    val placeholderColor = when {
        !enabled -> KozmosThemeTokens.primitivesColorsForeground500
        else -> KozmosThemeTokens.primitivesColorsForeground400
    }
    // The message keeps the status, or foreground/400 at rest, disabled or
    // not, as React's FieldWrapper draws it: only the field dims.
    val helperColor = kozmosFieldMessageColor(effectiveStatus)
    // The show and hide toggle: foreground 400 in every status, an action
    // icon, as React's is (decision 255).
    val toggleColor = when {
        !enabled || readOnly -> KozmosThemeTokens.primitivesColorsForeground500
        else -> KozmosThemeTokens.primitivesColorsForeground400
    }

    Column(
        modifier = modifier.fillMaxWidth(),
        verticalArrangement = Arrangement.spacedBy(KozmosDimensions.primitivesLayoutSpacing75)
    ) {
        if (label != null) {
            KozmosFieldLabel(
                text = label,
                required = required,
                // The status's text role, or the words' colour at rest,
                // disabled or not, as React's label (decision 255).
                color = kozmosFieldLabelColor(effectiveStatus)
            )
        }

        Row(
            modifier = Modifier
                .fillMaxWidth()
                .height(44.dp)
                .background(fieldBackground, fieldShape)
                .border(1.dp, borderColor, fieldShape),
            verticalAlignment = Alignment.CenterVertically
        ) {
            // At most `maxLength` characters (GAP-471), held with its caret and
            // what a keyboard is composing.
            val held = rememberKozmosHeldText(value, maxLength, onValueChange)
            BasicTextField(
                value = held.value,
                // At most `maxLength` characters (GAP-471): a refused
                // keystroke reaches no one.
                onValueChange = held.onValueChange,
                enabled = enabled,
                readOnly = readOnly,
                singleLine = true,
                textStyle = MaterialTheme.typography.bodyMedium.copy(color = textColor),
                cursorBrush = SolidColor(KozmosThemeTokens.primitivesColorsTheme600),
                keyboardOptions = kozmosPasswordKeyboard(keyboardOptions),
                keyboardActions = keyboardActions,
                visualTransformation = if (isVisible) {
                    VisualTransformation.None
                } else {
                    PasswordVisualTransformation()
                },
                // Read only and in error, said on the field itself (GAP-235,
                // GAP-236).
                modifier = Modifier
                    .weight(1f)
                    .fillMaxHeight()
                    .semantics {
                        kozmosFieldState(
                            readOnly = readOnly,
                            readOnlyLabel = readOnlyLabel,
                            inError = effectiveStatus == KozmosInputStatus.Error,
                            errorMessage = errorMessage,
                            required = required,
                            requiredLabel = requiredLabel
                        )
                    },
                decorationBox = { innerTextField ->
                    Box(
                        modifier = Modifier
                            .fillMaxWidth()
                            .fillMaxHeight()
                            .padding(
                                start = KozmosDimensions.primitivesLayoutSpacing150,
                                end = if (showToggle) 0.dp else KozmosDimensions.primitivesLayoutSpacing150
                            ),
                        contentAlignment = Alignment.CenterStart
                    ) {
                        if (value.isEmpty()) {
                            Text(
                                text = placeholder,
                                style = MaterialTheme.typography.bodyMedium,
                                color = placeholderColor
                            )
                        }
                        innerTextField()
                    }
                }
            )

            if (showToggle) {
                IconButton(
                    // The other state, asked for (GAP-485): held by the
                    // caller, theirs to set from `onVisibleChange`.
                    onClick = {
                        val next = !isVisible
                        if (visible == null) internalVisible = next
                        onVisibleChange?.invoke(next)
                    },
                    enabled = enabled && !readOnly,
                    modifier = Modifier.size(44.dp),
                    colors = IconButtonDefaults.iconButtonColors(
                        contentColor = toggleColor,
                        disabledContentColor = KozmosThemeTokens.primitivesColorsForeground500
                    )
                ) {
                    Icon(
                        imageVector = if (isVisible) Icons.Default.VisibilityOff else Icons.Default.Visibility,
                        contentDescription = if (isVisible) hidePasswordLabel else showPasswordLabel,
                        modifier = Modifier.size(18.dp)
                    )
                }
            }
        }

        if (!supportingText.isNullOrBlank()) {
            Text(
                text = supportingText,
                style = MaterialTheme.typography.bodyMedium,
                color = helperColor
            )
        }
    }
}

/**
 * The caller's keyboard, kept a password's (GAP-473): a number pad becomes
 * the number password pad, any other the password keyboard, so what is typed
 * is never suggested or learnt.
 */
internal fun kozmosPasswordKeyboard(options: KeyboardOptions): KeyboardOptions =
    options.copy(
        keyboardType = when (options.keyboardType) {
            KeyboardType.Number, KeyboardType.NumberPassword -> KeyboardType.NumberPassword
            else -> KeyboardType.Password
        }
    )
