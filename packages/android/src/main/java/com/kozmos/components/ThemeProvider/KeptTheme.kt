package com.kozmos.components.themeprovider

import android.content.Context
import android.content.SharedPreferences
import java.util.Locale

/**
 * What a [KozmosThemeProvider] remembers, in the app's own preferences: the
 * theme under [modeKey] as React's words, "light", "dark" and "system", and
 * the configuration under [configKey] and the name of each setting. The file
 * is the one `PreferenceManager.getDefaultSharedPreferences` opens, so a theme
 * the app has kept there already is found.
 *
 * What is found and is not one of these is left out, and a store that cannot
 * be opened, read or written is no reason not to draw.
 */
internal class KozmosKeptTheme(context: Context, private val modeKey: String?, private val configKey: String?) {
    private val store: SharedPreferences? = quietly {
        context.getSharedPreferences("${context.packageName}_preferences", Context.MODE_PRIVATE)
    }

    fun mode(): KozmosThemeMode? {
        val word = modeKey?.let { key -> quietly { store?.getString(key, null) } } ?: return null
        return KozmosThemeMode.entries.firstOrNull { it.word == word }
    }

    fun keep(mode: KozmosThemeMode) = write { if (modeKey != null) putString(modeKey, mode.word) }

    /** What was kept, over [base]. */
    fun config(base: KozmosDesignConfig): KozmosDesignConfig = KozmosDesignConfig(
        glassEnabled = setting("glassEnabled", base.glassEnabled),
        reduceMotion = setting("reduceMotion", base.reduceMotion),
        reduceTransparency = setting("reduceTransparency", base.reduceTransparency)
    )

    fun keep(config: KozmosDesignConfig) = write {
        if (configKey != null) {
            putBoolean("$configKey.glassEnabled", config.glassEnabled)
            putBoolean("$configKey.reduceMotion", config.reduceMotion)
            putBoolean("$configKey.reduceTransparency", config.reduceTransparency)
        }
    }

    /**
     * Runs [changed] whenever another provider, or the app, writes what this
     * one keeps, and once now, for what was written since it was read. Returns
     * how to stop.
     */
    fun follow(changed: () -> Unit): () -> Unit {
        // The preferences hold a listener weakly: what is returned keeps it.
        val listener = SharedPreferences.OnSharedPreferenceChangeListener { _, key ->
            if (key == modeKey || (configKey != null && key?.startsWith("$configKey.") == true)) changed()
        }
        quietly { store?.registerOnSharedPreferenceChangeListener(listener) }
        changed()
        return { quietly { store?.unregisterOnSharedPreferenceChangeListener(listener) } }
    }

    private fun setting(name: String, base: Boolean): Boolean =
        configKey?.let { key -> quietly { store?.getBoolean("$key.$name", base) } } ?: base

    private fun write(edits: SharedPreferences.Editor.() -> Unit) {
        quietly { store?.edit()?.apply(edits)?.apply() }
    }

    private val KozmosThemeMode.word: String get() = name.lowercase(Locale.ROOT)
}

/** [read], or null where the phone refuses it or what is there is of another kind. */
private fun <T> quietly(read: () -> T): T? = try {
    read()
} catch (_: RuntimeException) {
    null
}
