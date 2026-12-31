package com.kozmos.components.theme

import android.content.Context
import android.content.ContextWrapper
import android.content.SharedPreferences

/** An app's preferences, held in memory: layoutlib opens none. [files] is by name, and [opened] what was asked for. */
class MemoryPreferences {
    val files = mutableMapOf<String, Store>()
    val opened = mutableListOf<String>()

    /** [base] with these preferences for its own, in the package `com.example.guide`. */
    fun over(base: Context): Context = object : ContextWrapper(base) {
        override fun getPackageName(): String = "com.example.guide"
        override fun getSharedPreferences(name: String, mode: Int): SharedPreferences {
            opened += name
            return files.getOrPut(name) { Store() }
        }
    }

    class Store : SharedPreferences {
        val values = mutableMapOf<String, Any?>()
        val listeners = mutableListOf<SharedPreferences.OnSharedPreferenceChangeListener>()

        @Suppress("UNCHECKED_CAST")
        private fun <T> read(key: String, base: T): T = if (key in values) values[key] as T else base

        override fun getAll(): MutableMap<String, *> = values
        // As Android's: a value of another kind is a ClassCastException where it is read.
        override fun getString(key: String, base: String?): String? = if (key in values) values[key] as String? else base
        override fun getStringSet(key: String, base: MutableSet<String>?): MutableSet<String>? = read(key, base)
        override fun getInt(key: String, base: Int): Int = read(key, base)
        override fun getLong(key: String, base: Long): Long = read(key, base)
        override fun getFloat(key: String, base: Float): Float = read(key, base)
        override fun getBoolean(key: String, base: Boolean): Boolean = if (key in values) values[key] as Boolean else base
        override fun contains(key: String): Boolean = key in values
        override fun edit(): SharedPreferences.Editor = Edits(this)
        override fun registerOnSharedPreferenceChangeListener(listener: SharedPreferences.OnSharedPreferenceChangeListener) {
            listeners += listener
        }
        override fun unregisterOnSharedPreferenceChangeListener(listener: SharedPreferences.OnSharedPreferenceChangeListener) {
            listeners -= listener
        }
    }

    private class Edits(private val store: Store) : SharedPreferences.Editor {
        private val puts = mutableMapOf<String, Any?>()
        private fun put(key: String, value: Any?) = apply { puts[key] = value }
        override fun putString(key: String, value: String?) = put(key, value)
        override fun putStringSet(key: String, values: MutableSet<String>?) = put(key, values)
        override fun putInt(key: String, value: Int) = put(key, value)
        override fun putLong(key: String, value: Long) = put(key, value)
        override fun putFloat(key: String, value: Float) = put(key, value)
        override fun putBoolean(key: String, value: Boolean) = put(key, value)
        override fun remove(key: String) = apply { store.values -= key }
        override fun clear() = apply { store.values.clear() }
        override fun commit(): Boolean {
            // Told of what changed alone, as Android's.
            val changed = puts.filter { (key, value) -> key !in store.values || store.values[key] != value }
            store.values += puts
            for (key in changed.keys) store.listeners.toList().forEach { it.onSharedPreferenceChanged(store, key) }
            return true
        }
        override fun apply() {
            commit()
        }
    }
}
