package com.aegis.browser

import android.app.Activity
import android.app.AlertDialog
import android.widget.LinearLayout
import android.widget.ScrollView
import android.widget.TextView
import org.json.JSONArray
import org.json.JSONObject
import org.mozilla.geckoview.GeckoRuntime
import org.mozilla.geckoview.GeckoSession
import org.mozilla.geckoview.GeckoView
import java.net.HttpURLConnection
import java.net.URL

private const val OPENAI = "OpenAI-compatible"
private const val ANTHROPIC = "Anthropic"

/** Your own AI: either one website shown as an app, or a chat using your API key. */
class Ai(private val activity: Activity, private val runtime: GeckoRuntime, private val store: Store) {
    val layout: LinearLayout = activity.column()
    private val body = LinearLayout(activity)
    private val web = GeckoView(activity)
    private var session: GeckoSession? = null
    private val history = mutableListOf<Pair<String, String>>()
    private val transcript = TextView(activity).apply {
        textSize = 15f
        setTextIsSelectable(true)
        setPadding(activity.dp(12), activity.dp(12), activity.dp(12), activity.dp(12))
    }
    private val scroll = ScrollView(activity).apply { addView(transcript) }
    private val prompts = Prompts(activity)

    init {
        layout.addView(activity.row().apply {
            val weight = { LinearLayout.LayoutParams(0, activity.dp(48), 1f) }
            addView(activity.button("Website") { if (store.text("aiSite").isBlank()) setSite() else showSite() }, weight())
            addView(activity.button("Chat") { showChat() }, weight())
            addView(activity.button("Set up") { setup() }, weight())
        })
        layout.addView(body, LinearLayout.LayoutParams(LinearLayout.LayoutParams.MATCH_PARENT, 0, 1f))
        if (store.text("aiSite").isNotBlank()) showSite() else showChat()
    }

    private fun show(view: android.view.View) {
        body.removeAllViews()
        body.addView(view, LinearLayout.LayoutParams.MATCH_PARENT, LinearLayout.LayoutParams.MATCH_PARENT)
    }

    private fun showSite() {
        if (session == null) {
            session = GeckoSession().also {
                it.promptDelegate = prompts
                it.open(runtime)
                web.setSession(it)
                it.loadUri(store.text("aiSite"))
            }
        }
        show(web)
    }

    private fun showChat() {
        val input = activity.field("Ask something")
        val column = activity.column()
        (scroll.parent as? LinearLayout)?.removeView(scroll)
        column.addView(scroll, LinearLayout.LayoutParams(LinearLayout.LayoutParams.MATCH_PARENT, 0, 1f))
        column.addView(activity.row().apply {
            addView(input, LinearLayout.LayoutParams(0, activity.dp(48), 1f))
            addView(activity.button("Send") {
                val question = input.text.toString().trim()
                if (question.isEmpty()) return@button
                if (store.apiKey.isBlank()) return@button setup()
                input.setText("")
                ask(question)
            })
        })
        if (history.isEmpty()) transcript.text = "Tap Set up to add your API key."
        show(column)
    }

    private fun setup() {
        activity.choose("Set up", listOf("Website as an app", "API key: $OPENAI", "API key: $ANTHROPIC")) {
            if (it == 0) setSite() else setKey(if (it == 1) OPENAI else ANTHROPIC)
        }.show()
    }

    private fun setSite() {
        val url = activity.field("https://…", store.text("aiSite"))
        AlertDialog.Builder(activity).setTitle("Website address").setView(url)
            .setPositiveButton("Save") { _, _ ->
                var value = url.text.toString().trim()
                if (value.isNotEmpty() && !value.startsWith("https://")) value = "https://" + value.substringAfter("://")
                store.setText("aiSite", value)
                if (value.isNotEmpty()) { session?.loadUri(value); showSite() }
            }
            .setNegativeButton("Cancel", null).show()
    }

    private fun setKey(provider: String) {
        val same = store.text("aiProvider") == provider
        val base = activity.field("Server address", if (same) store.text("aiBase")
            else if (provider == OPENAI) "https://api.openai.com/v1" else "https://api.anthropic.com/v1")
        val model = activity.field("Model name", if (same) store.text("aiModel") else "")
        val key = activity.field("API key", if (same) store.apiKey else "", secret = true)
        AlertDialog.Builder(activity).setTitle(provider).setView(activity.column(base, model, key))
            .setPositiveButton("Save") { _, _ ->
                val address = base.text.toString().trim().trimEnd('/')
                if (!address.startsWith("https://")) return@setPositiveButton activity.toast("The address must start with https://")
                store.setText("aiProvider", provider)
                store.setText("aiBase", address)
                store.setText("aiModel", model.text.toString().trim())
                store.apiKey = key.text.toString().trim()
                history.clear()
                showChat()
            }
            .setNegativeButton("Cancel", null).show()
    }

    private fun render(waiting: Boolean) {
        transcript.text = history.joinToString("\n\n") { (role, text) -> (if (role == "user") "You: " else "AI: ") + text } +
            if (waiting) "\n\n…" else ""
        scroll.post { scroll.fullScroll(ScrollView.FOCUS_DOWN) }
    }

    private fun ask(question: String) {
        if (history.lastOrNull()?.first == "user") history.removeAt(history.lastIndex)
        history.add("user" to question)
        render(true)
        val anthropic = store.text("aiProvider") == ANTHROPIC
        val base = store.text("aiBase")
        val model = store.text("aiModel")
        val key = store.apiKey
        val messages = JSONArray(history.map { JSONObject().put("role", it.first).put("content", it.second) })
        Thread {
            val answer = runCatching { request(anthropic, base, model, key, messages) }
            activity.runOnUiThread {
                answer.onSuccess { history.add("assistant" to it); render(false) }
                    .onFailure { render(false); activity.toast("AI request failed: ${it.message}") }
            }
        }.start()
    }

    private fun request(anthropic: Boolean, base: String, model: String, key: String, messages: JSONArray): String {
        val connection = URL(base + if (anthropic) "/messages" else "/chat/completions").openConnection() as HttpURLConnection
        connection.instanceFollowRedirects = false
        connection.connectTimeout = 20_000
        connection.readTimeout = 120_000
        connection.doOutput = true
        connection.setRequestProperty("Content-Type", "application/json")
        val payload = JSONObject().put("model", model).put("messages", messages)
        if (anthropic) {
            connection.setRequestProperty("x-api-key", key)
            connection.setRequestProperty("anthropic-version", "2023-06-01")
            payload.put("max_tokens", 2048)
        } else connection.setRequestProperty("Authorization", "Bearer $key")
        connection.outputStream.use { it.write(payload.toString().toByteArray()) }
        val code = connection.responseCode
        val text = (if (code in 200..299) connection.inputStream else connection.errorStream)?.bufferedReader()?.readText() ?: ""
        check(code in 200..299) { "$code ${text.take(200)}" }
        val json = JSONObject(text)
        return if (anthropic) json.getJSONArray("content").getJSONObject(0).getString("text")
        else json.getJSONArray("choices").getJSONObject(0).getJSONObject("message").getString("content")
    }

    fun onActivityResult(resultCode: Int, data: android.content.Intent?) = prompts.onFile(resultCode, data)
}
