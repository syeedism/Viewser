package com.aegis.browser

import android.os.Handler
import android.os.Looper
import android.webkit.WebView
import org.json.JSONObject

/**
 * Runs a list of steps against one page. One step per line:
 *   click <selector>          type <selector> => <text>
 *   read <selector>           expect <selector>
 *   scroll <pixels>           wait <milliseconds>
 * A step that cannot find its element is reported as failed and stops the run.
 */
class Automation(private val web: WebView, private val log: (String) -> Unit) {
    private val handler = Handler(Looper.getMainLooper())
    private var running = false
    private var generation = 0

    val isRunning get() = running

    fun start(task: Task) {
        stop()
        val steps = task.steps.lines().map { it.trim() }.filter { it.isNotEmpty() }
        if (steps.isEmpty()) return log("No steps to run.")
        running = true
        log("Started \"${task.name}\"")
        step(steps, 0, 1, task.repeats.coerceIn(1, 1000), generation)
    }

    fun stop() {
        if (running) log("Stopped.")
        running = false
        generation++
        handler.removeCallbacksAndMessages(null)
    }

    private fun step(steps: List<String>, index: Int, round: Int, rounds: Int, run: Int) {
        if (run != generation) return
        if (index == steps.size) {
            if (round >= rounds) {
                running = false
                return log("Finished $rounds round(s).")
            }
            return step(steps, 0, round + 1, rounds, run)
        }
        val line = steps[index]
        val command = line.substringBefore(' ').lowercase()
        val rest = line.substringAfter(' ', "").trim()
        fun next(delay: Long) {
            handler.postDelayed({ step(steps, index + 1, round, rounds, run) }, delay)
        }
        fun fail(reason: String) {
            running = false
            log("Failed: $line ($reason)")
        }
        when (command) {
            "wait" -> next((rest.toLongOrNull() ?: return fail("not a number")).coerceIn(100, 600_000))
            "scroll" -> {
                val pixels = rest.toIntOrNull() ?: return fail("not a number")
                web.evaluateJavascript("window.scrollBy(0, $pixels)") { log("OK: $line"); next(600) }
            }
            "click", "type", "read", "expect" -> {
                val selector = if (command == "type") rest.substringBefore("=>").trim() else rest
                val text = rest.substringAfter("=>", "").trim()
                val action = when (command) {
                    "click" -> "el.click();"
                    // The native setter makes frameworks such as React notice the change.
                    "type" -> "var p = el.tagName === 'TEXTAREA' ? HTMLTextAreaElement.prototype : HTMLInputElement.prototype;" +
                        "Object.getOwnPropertyDescriptor(p, 'value').set.call(el, ${JSONObject.quote(text)});" +
                        "el.dispatchEvent(new Event('input', {bubbles: true}));" +
                        "el.dispatchEvent(new Event('change', {bubbles: true}));"
                    "read" -> "return 'ok:' + (el.innerText || el.value || '').slice(0, 200);"
                    else -> ""
                }
                val js = "(function(){try{var el = document.querySelector(${JSONObject.quote(selector)});" +
                    "if (!el) return 'element not found';$action return 'ok';}catch(e){return String(e.message)}})()"
                web.evaluateJavascript(js) { raw ->
                    if (run != generation) return@evaluateJavascript
                    val result = JSONObject("{\"v\":$raw}").optString("v")
                    if (result == "ok" || result.startsWith("ok:")) {
                        log("OK: $line" + result.removePrefix("ok").replaceFirst(":", " -> "))
                        next(600)
                    } else fail(result)
                }
            }
            else -> fail("unknown command")
        }
    }
}
