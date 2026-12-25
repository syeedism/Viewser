package com.aegis.browser

import android.app.Activity
import android.app.AlertDialog
import android.text.InputType
import android.view.Gravity
import android.widget.LinearLayout
import android.widget.ScrollView
import android.widget.TextView

/** The automation tab: ready-made tools and custom tasks, all run on the current browser tab. */
class Bot(
    private val activity: Activity,
    private val automation: () -> Automation,
    private val store: Store,
    private val currentTab: () -> Tab,
    private val showBrowser: () -> Unit,
) {
    private val logView = TextView(activity).apply { setTextIsSelectable(true); setPadding(activity.dp(12), activity.dp(8), activity.dp(12), activity.dp(8)) }
    private val lines = ArrayDeque<String>()

    val layout = ScrollView(activity).apply {
        addView(activity.column().apply {
            fun tool(label: String, action: () -> Unit) = addView(activity.button(label) { action() }.apply {
                gravity = Gravity.START or Gravity.CENTER_VERTICAL
            }, LinearLayout.LayoutParams.MATCH_PARENT, activity.dp(52))
            tool("👆  Auto clicker") { clicker() }
            tool("↕️  Auto scroll / swipe") { scroller() }
            tool("🔄  Auto refresh") { refresher() }
            tool("⌨️  Form filler") { filler() }
            tool("🔔  Page watcher") { watcher() }
            tool("🧩  My tasks") { tasks() }
            tool("⏹  Stop") { automation().stop() }
            addView(logView)
        })
    }

    fun log(line: String) {
        lines.addFirst(line)
        while (lines.size > 100) lines.removeLast()
        logView.text = lines.joinToString("\n")
        if (!layout.isShown) activity.toast(line)
    }

    private fun number(label: String, value: Int) = activity.field(label, value.toString()).apply { inputType = InputType.TYPE_CLASS_NUMBER }

    private fun form(title: String, fields: List<android.view.View>, start: () -> Unit) {
        AlertDialog.Builder(activity).setTitle(title).setView(activity.column(*fields.toTypedArray()))
            .setPositiveButton("Start") { _, _ -> start() }
            .setNegativeButton("Cancel", null).show()
    }

    private fun run(task: Task) {
        showBrowser()
        automation().start(currentTab(), task)
    }

    private fun label(text: String) = TextView(activity).apply { this.text = text; setPadding(activity.dp(4), activity.dp(8), 0, 0) }

    /** Lets the user tap an element on the page, then continues with its selector. */
    private fun pickElement(then: (String) -> Unit) {
        showBrowser()
        automation().onPicked = { selector -> automation().onPicked = {}; then(selector) }
        if (automation().pick(currentTab())) activity.toast("Tap the button or field on the page")
        else activity.toast("Open a website first, or reload the page and try again")
    }

    private fun clicker() = pickElement { selector ->
        val every = number("Milliseconds between clicks", 1000)
        val times = number("Number of clicks", 50)
        form("Auto clicker", listOf(label("Target: $selector"), label("Milliseconds between clicks"), every, label("Number of clicks"), times)) {
            val delay = (every.text.toString().toIntOrNull() ?: 1000).coerceAtLeast(100)
            run(Task("Auto clicker", "click $selector\nwait $delay", times.text.toString().toIntOrNull() ?: 1))
        }
    }

    private fun scroller() {
        val pixels = activity.field("Pixels (negative goes up)", "600")
        val every = number("Milliseconds between swipes", 1500)
        val times = number("Number of swipes", 50)
        form("Auto scroll", listOf(label("Pixels per swipe (negative goes up)"), pixels, label("Milliseconds between"), every, label("Times"), times)) {
            run(Task("Auto scroll", "scroll ${pixels.text}\nwait ${every.text}", times.text.toString().toIntOrNull() ?: 1))
        }
    }

    private fun refresher() {
        val every = number("Seconds", 30)
        val times = number("Times", 20)
        form("Auto refresh", listOf(label("Seconds between reloads"), every, label("Times"), times)) {
            val delay = (every.text.toString().toLongOrNull() ?: 30).coerceAtLeast(5) * 1000
            run(Task("Auto refresh", "wait $delay\nrefresh", times.text.toString().toIntOrNull() ?: 1))
        }
    }

    private fun filler() = pickElement { selector ->
        val text = activity.field("Text to type")
        form("Form filler", listOf(label("Field: $selector"), text)) {
            run(Task("Form filler", "type $selector => ${text.text}", 1))
        }
    }

    private fun watcher() {
        val text = activity.field("Words to watch for")
        val every = number("Seconds", 30)
        form("Page watcher", listOf(text, label("Reload every (seconds)"), every)) {
            val delay = (every.text.toString().toLongOrNull() ?: 30).coerceAtLeast(5) * 1000
            if (text.text.isNotBlank()) run(Task("Page watcher", "wait 2000\nalert ${text.text}\nwait $delay\nrefresh", 100_000))
        }
    }

    private fun tasks() {
        val tasks = store.tasks
        activity.choose("My tasks", tasks.map { "${it.name} (×${it.rounds})" }) { edit(it) }
            .setPositiveButton("New") { _, _ -> edit(-1) }.show()
    }

    private fun edit(index: Int) {
        val tasks = store.tasks.toMutableList()
        val old = tasks.getOrNull(index)
        val name = activity.field("Name", old?.name ?: "")
        val rounds = number("Rounds", old?.rounds ?: 1)
        val steps = activity.field("click #button\ntype #name => Alex\nwait 1000", old?.steps ?: "").apply {
            isSingleLine = false
            minLines = 5
            gravity = Gravity.TOP
            inputType = InputType.TYPE_CLASS_TEXT or InputType.TYPE_TEXT_FLAG_MULTI_LINE or InputType.TYPE_TEXT_FLAG_NO_SUGGESTIONS
        }
        fun save(): Task {
            val task = Task(name.text.toString().ifBlank { "Task" }, steps.text.toString(), rounds.text.toString().toIntOrNull() ?: 1)
            if (old == null) tasks.add(task) else tasks[index] = task
            store.tasks = tasks
            return task
        }
        val dialog = AlertDialog.Builder(activity).setTitle(if (old == null) "New task" else "Edit task")
            .setView(activity.column(name, rounds, steps))
            .setPositiveButton("Save and run") { _, _ -> run(save()) }
            .setNegativeButton("Save") { _, _ -> save() }
        if (old != null) dialog.setNeutralButton("Delete") { _, _ -> tasks.removeAt(index); store.tasks = tasks }
        dialog.show()
    }
}
