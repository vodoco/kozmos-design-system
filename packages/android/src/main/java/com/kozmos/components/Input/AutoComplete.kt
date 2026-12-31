package com.kozmos.components.input

import android.view.View
import androidx.compose.runtime.Composable
import androidx.compose.runtime.DisposableEffect
import androidx.compose.runtime.getValue
import androidx.compose.runtime.remember
import androidx.compose.runtime.rememberUpdatedState
import androidx.compose.ui.ExperimentalComposeUiApi
import androidx.compose.ui.Modifier
import androidx.compose.ui.autofill.AutofillNode
import androidx.compose.ui.autofill.AutofillType
import androidx.compose.ui.focus.onFocusChanged
import androidx.compose.ui.geometry.Offset
import androidx.compose.ui.layout.boundsInWindow
import androidx.compose.ui.layout.onGloballyPositioned
import androidx.compose.ui.platform.LocalAutofill
import androidx.compose.ui.platform.LocalAutofillTree
import androidx.compose.ui.platform.LocalView

/**
 * What a field holds, for the phone to offer what it has saved (GAP-474):
 * React's `autoComplete`, each entry the browser's token of its name,
 * [CurrentPassword] for `current-password`. A field that says nothing is
 * offered nothing, so there is no entry for the browser's `off`.
 */
enum class KozmosAutoComplete {
    Name,
    GivenName,
    AdditionalName,
    FamilyName,
    Email,
    Username,
    CurrentPassword,
    NewPassword,

    /** A code sent to the phone, by SMS. */
    OneTimeCode,
    Tel,
    StreetAddress,

    /** The state, province or region. */
    AddressLevel1,

    /** The city or town. */
    AddressLevel2,
    PostalCode,
    CountryName
}

@OptIn(ExperimentalComposeUiApi::class)
internal val KozmosAutoComplete.type: AutofillType
    get() = when (this) {
        KozmosAutoComplete.Name -> AutofillType.PersonFullName
        KozmosAutoComplete.GivenName -> AutofillType.PersonFirstName
        KozmosAutoComplete.AdditionalName -> AutofillType.PersonMiddleName
        KozmosAutoComplete.FamilyName -> AutofillType.PersonLastName
        KozmosAutoComplete.Email -> AutofillType.EmailAddress
        KozmosAutoComplete.Username -> AutofillType.Username
        KozmosAutoComplete.CurrentPassword -> AutofillType.Password
        KozmosAutoComplete.NewPassword -> AutofillType.NewPassword
        KozmosAutoComplete.OneTimeCode -> AutofillType.SmsOtpCode
        KozmosAutoComplete.Tel -> AutofillType.PhoneNumber
        KozmosAutoComplete.StreetAddress -> AutofillType.AddressStreet
        KozmosAutoComplete.AddressLevel1 -> AutofillType.AddressRegion
        KozmosAutoComplete.AddressLevel2 -> AutofillType.AddressLocality
        KozmosAutoComplete.PostalCode -> AutofillType.PostalCode
        KozmosAutoComplete.CountryName -> AutofillType.AddressCountry
    }

/**
 * Tells the phone that this text field holds [what], while it [takes] an
 * edit: focused, it is offered what is saved for it, and [onFill] is given
 * what the visitor picks. Fields on one screen are filled together, a user
 * name and its password.
 *
 * Compose UI 1.6's own, experimental and so kept in here: it offers, and
 * does not ask to save what was typed, which its `ContentType`, from 1.8,
 * does.
 */
@OptIn(ExperimentalComposeUiApi::class)
@Composable
internal fun Modifier.kozmosAutofill(what: KozmosAutoComplete?, takes: Boolean, onFill: (String) -> Unit): Modifier {
    if (what == null) return this
    val autofill = LocalAutofill.current
    val tree = LocalAutofillTree.current
    val view = LocalView.current
    val fill by rememberUpdatedState(onFill)
    val node = remember(what) { AutofillNode(listOf(what.type), onFill = { fill(it) }) }
    if (takes) {
        DisposableEffect(tree, autofill, node) {
            tree += node
            onDispose {
                tree.children.remove(node.id)
                autofill?.cancelAutofillForNode(node)
            }
        }
    }
    return onGloballyPositioned { node.boundingBox = it.boundsInWindow().translate(view.windowOnScreen()) }
        .onFocusChanged {
            when {
                !it.isFocused -> autofill?.cancelAutofillForNode(node)
                takes && node.boundingBox != null -> autofill?.requestAutofillForNode(node)
            }
        }
}

/** Where this view's window is on the screen, which is where the phone puts its offer from: a dialog's is not at the corner. */
private fun View.windowOnScreen(): Offset {
    val screen = IntArray(2).also(::getLocationOnScreen)
    val window = IntArray(2).also(::getLocationInWindow)
    return Offset((screen[0] - window[0]).toFloat(), (screen[1] - window[1]).toFloat())
}
