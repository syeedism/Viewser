package com.aegis.browser

import android.content.Context
import android.security.keystore.KeyGenParameterSpec
import android.security.keystore.KeyProperties
import android.util.Base64
import org.json.JSONArray
import org.json.JSONObject
import java.security.KeyStore
import javax.crypto.Cipher
import javax.crypto.KeyGenerator
import javax.crypto.SecretKey
import javax.crypto.spec.GCMParameterSpec

data class Page(val title: String, val url: String)
data class Task(val name: String, val steps: String, val rounds: Int)

class Store(context: Context) {
    private val prefs = context.getSharedPreferences("aegis", Context.MODE_PRIVATE)

    private fun <T> read(key: String, map: (JSONObject) -> T): List<T> =
        JSONArray(prefs.getString(key, "[]")).let { a -> List(a.length()) { map(a.getJSONObject(it)) } }

    private fun write(key: String, items: List<JSONObject>) =
        prefs.edit().putString(key, JSONArray(items).toString()).apply()

    var bookmarks: List<Page>
        get() = read("bookmarks") { Page(it.getString("title"), it.getString("url")) }
        set(value) = write("bookmarks", value.map { JSONObject().put("title", it.title).put("url", it.url) })

    var tasks: List<Task>
        get() = read("tasks") { Task(it.getString("name"), it.getString("steps"), it.getInt("rounds")) }
        set(value) = write("tasks", value.map { JSONObject().put("name", it.name).put("steps", it.steps).put("rounds", it.rounds) })

    var openTabs: List<String>
        get() = JSONArray(prefs.getString("tabs", "[]")).let { a -> List(a.length()) { a.getString(it) } }
        set(value) = prefs.edit().putString("tabs", JSONArray(value).toString()).apply()

    fun text(key: String) = prefs.getString(key, "") ?: ""
    fun setText(key: String, value: String) = prefs.edit().putString(key, value).apply()

    /** The AI API key is encrypted with a key that never leaves the Android Keystore. */
    var apiKey: String
        get() = runCatching {
            val data = Base64.decode(text("apiKey"), Base64.NO_WRAP)
            val cipher = Cipher.getInstance("AES/GCM/NoPadding")
            cipher.init(Cipher.DECRYPT_MODE, keystoreKey(), GCMParameterSpec(128, data, 0, 12))
            String(cipher.doFinal(data, 12, data.size - 12))
        }.getOrDefault("")
        set(value) {
            val cipher = Cipher.getInstance("AES/GCM/NoPadding")
            cipher.init(Cipher.ENCRYPT_MODE, keystoreKey())
            setText("apiKey", Base64.encodeToString(cipher.iv + cipher.doFinal(value.toByteArray()), Base64.NO_WRAP))
        }

    private fun keystoreKey(): SecretKey {
        val store = KeyStore.getInstance("AndroidKeyStore").apply { load(null) }
        (store.getKey("aegis", null) as SecretKey?)?.let { return it }
        return KeyGenerator.getInstance(KeyProperties.KEY_ALGORITHM_AES, "AndroidKeyStore").run {
            init(KeyGenParameterSpec.Builder("aegis", KeyProperties.PURPOSE_ENCRYPT or KeyProperties.PURPOSE_DECRYPT)
                .setBlockModes(KeyProperties.BLOCK_MODE_GCM)
                .setEncryptionPaddings(KeyProperties.ENCRYPTION_PADDING_NONE)
                .build())
            generateKey()
        }
    }
}
