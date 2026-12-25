package com.aegis.browser

import android.content.Context
import org.json.JSONArray
import org.json.JSONObject

data class Page(val title: String, val url: String)
data class Script(val name: String, val match: String, val code: String, val enabled: Boolean)
data class Task(val name: String, val steps: String, val repeats: Int)

/** Everything the app remembers between launches, kept in private preferences. */
class Store(context: Context) {
    private val prefs = context.getSharedPreferences("aegis", Context.MODE_PRIVATE)

    private fun <T> read(key: String, map: (JSONObject) -> T): MutableList<T> {
        val array = JSONArray(prefs.getString(key, "[]"))
        return MutableList(array.length()) { map(array.getJSONObject(it)) }
    }

    private fun <T> write(key: String, items: List<T>, map: (T) -> JSONObject) {
        prefs.edit().putString(key, JSONArray(items.map(map)).toString()).apply()
    }

    private fun page(o: JSONObject) = Page(o.getString("title"), o.getString("url"))
    private fun json(p: Page) = JSONObject().put("title", p.title).put("url", p.url)

    var bookmarks: List<Page>
        get() = read("bookmarks", ::page)
        set(value) = write("bookmarks", value, ::json)

    var history: List<Page>
        get() = read("history", ::page)
        set(value) = write("history", value.take(300), ::json)

    var scripts: List<Script>
        get() = read("scripts") { Script(it.getString("name"), it.getString("match"), it.getString("code"), it.getBoolean("enabled")) }
        set(value) = write("scripts", value) {
            JSONObject().put("name", it.name).put("match", it.match).put("code", it.code).put("enabled", it.enabled)
        }

    var tasks: List<Task>
        get() = read("tasks") { Task(it.getString("name"), it.getString("steps"), it.getInt("repeats")) }
        set(value) = write("tasks", value) {
            JSONObject().put("name", it.name).put("steps", it.steps).put("repeats", it.repeats)
        }

    var openTabs: List<String>
        get() = JSONArray(prefs.getString("tabs", "[]")).let { a -> List(a.length()) { a.getString(it) } }
        set(value) = prefs.edit().putString("tabs", JSONArray(value).toString()).apply()

    var blockTrackers: Boolean
        get() = prefs.getBoolean("block", true)
        set(value) = prefs.edit().putBoolean("block", value).apply()

    var darkPages: Boolean
        get() = prefs.getBoolean("dark", false)
        set(value) = prefs.edit().putBoolean("dark", value).apply()
}
