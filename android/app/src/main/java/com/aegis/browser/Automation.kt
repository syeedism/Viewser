package com.aegis.browser

import android.media.AudioManager
import android.media.ToneGenerator
import android.os.Handler
import android.os.Looper
import org.json.JSONObject
import org.mozilla.geckoview.GeckoRuntime
import org.mozilla.geckoview.WebExtension

/**
 * Runs steps against one browser tab. One step per line:
 *   click <selector>          type <selector> => <text>
 *   read <selector>           expect <selector>
 *   scroll <pixels>           wait <milliseconds>
 *   refresh                   open <https address>
 *   alert <text to watch for>  (beeps and ends the task when the page shows the text)
 * A step whose element is missing is reported as failed and stops the run.
 */
class Automation(runtime: GeckoRuntime, private val log: (String) -> Unit) {
    private val handler = Handler(Looper.getMainLooper())
    private var extension: WebExtension? = null
    private val waiting = mutableListOf<Tab>()
    private val ports = mutableMapOf<Tab, WebExtension.Port>()
    private var target: Tab? = null
    private var generation = 0
    private var messageId = 0
    private var reply: ((String) -> Unit)? = null
    var onPicked: (String) -> Unit = {}
    var runningName: String? = null
        private set

    init {
        runtime.webExtensionController
            .ensureBuiltIn("resource://android/assets/automation/", "automation@aegis.local")
            .accept({ built ->
                extension = built
                waiting.toList().forEach(::attach)
                waiting.clear()
            }, { log("Automation could not start: ${it?.message}") })
    }

    /** Called for every new tab, before it loads anything. */
    fun attach(tab: Tab) {
        val built = extension ?: return run { waiting.add(tab) }
        tab.session.webExtensionController.setMessageDelegate(built, object : WebExtension.MessageDelegate {
            override fun onConnect(port: WebExtension.Port) {
                ports[tab] = port
                port.setDelegate(object : WebExtension.PortDelegate {
                    override fun onPortMessage(message: Any, port: WebExtension.Port) {
                        val json = message as? JSONObject ?: return
                        if (tab !== target) return
                        if (json.has("picked")) onPicked(json.getString("picked"))
                        else if (json.optInt("id") == messageId) reply?.also { reply = null }?.invoke(json.getString("result"))
                    }
                    override fun onDisconnect(port: WebExtension.Port) {
                        if (ports[tab] === port) ports.remove(tab)
                    }
                })
            }
        }, "aegis")
    }

    fun forget(tab: Tab) {
        if (tab === target) stop()
        ports.remove(tab)
        waiting.remove(tab)
    }

    /** The next tap on the page reports the element's selector instead of clicking it. */
    fun pick(tab: Tab): Boolean {
        stop()
        target = tab
        val port = ports[tab] ?: return false
        port.postMessage(JSONObject().put("command", "pick"))
        return true
    }

    fun start(tab: Tab, task: Task) {
        stop()
        val steps = task.steps.lines().map { it.trim() }.filter { it.isNotEmpty() }
        if (steps.isEmpty()) return log("No steps to run.")
        target = tab
        runningName = task.name
        log("Started \"${task.name}\"")
        step(steps, 0, 1, task.rounds.coerceIn(1, 100_000), generation)
    }

    fun stop() {
        runningName?.let { log("Stopped \"$it\"") }
        runningName = null
        reply = null
        generation++
        handler.removeCallbacksAndMessages(null)
    }

    private fun finish(message: String) {
        runningName = null
        reply = null
        generation++
        handler.removeCallbacksAndMessages(null)
        log(message)
    }

    private fun send(command: String, arg: String, text: String, run: Int, done: (String) -> Unit, attempt: Int = 0) {
        if (run != generation) return
        val port = ports[target]
        if (port == null) {
            // The page may still be loading after a refresh or a click.
            if (attempt >= 30) return finish("Failed: the page did not become ready")
            handler.postDelayed({ send(command, arg, text, run, done, attempt + 1) }, 500)
            return
        }
        reply = done
        messageId++
        port.postMessage(JSONObject().put("id", messageId).put("command", command).put("arg", arg).put("text", text))
        val sent = messageId
        handler.postDelayed({ if (run == generation && reply != null && messageId == sent) finish("Failed: the page did not answer") }, 15_000)
    }

    private fun step(steps: List<String>, index: Int, round: Int, rounds: Int, run: Int) {
        if (run != generation) return
        if (index == steps.size) {
            if (round >= rounds) return finish("Finished $rounds round(s).")
            step(steps, 0, round + 1, rounds, run)
            return
        }
        val line = steps[index]
        val command = line.substringBefore(' ').lowercase()
        val rest = line.substringAfter(' ', "").trim()
        fun next(delay: Long) {
            handler.postDelayed({ step(steps, index + 1, round, rounds, run) }, delay)
        }
        when (command) {
            "wait" -> next((rest.toLongOrNull() ?: return finish("Failed: $line (not a number)")).coerceIn(100, 3_600_000))
            "refresh" -> { ports.remove(target); target?.session?.reload(); next(1000) }
            "open" -> {
                if (!isWeb(rest)) return finish("Failed: $line (not a web address)")
                ports.remove(target)
                target?.session?.loadUri(rest)
                next(1000)
            }
            "click", "type", "read", "expect", "scroll", "alert" -> {
                if (command == "scroll" && rest.toIntOrNull() == null) return finish("Failed: $line (not a number)")
                val arg = if (command == "type") rest.substringBefore("=>").trim() else rest
                val text = if (command == "type") rest.substringAfter("=>", "").trim() else ""
                send(if (command == "alert") "has" else command, arg, text, run, { result ->
                    when {
                        command == "alert" && result == "ok" -> {
                            ToneGenerator(AudioManager.STREAM_NOTIFICATION, 100).startTone(ToneGenerator.TONE_PROP_BEEP2, 600)
                            finish("Found \"$rest\" on the page.")
                        }
                        command == "alert" && result == "no" -> next(500)
                        result == "ok" || result.startsWith("ok:") -> {
                            if (command == "read") log("Read: " + result.removePrefix("ok:"))
                            next(if (command == "scroll") 600 else 200)
                        }
                        else -> finish("Failed: $line ($result)")
                    }
                })
            }
            else -> finish("Failed: $line (unknown command)")
        }
    }
}
