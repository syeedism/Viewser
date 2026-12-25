package com.aegis.browser

import android.app.Activity
import android.app.AlertDialog
import android.content.Intent
import org.mozilla.geckoview.GeckoResult
import org.mozilla.geckoview.GeckoSession
import org.mozilla.geckoview.GeckoSession.PromptDelegate
import org.mozilla.geckoview.GeckoSession.PromptDelegate.PromptResponse

const val PICK_FILE = 1

/** Gecko has no built-in dialogs, so alerts, drop-downs and file pickers are provided here. */
class Prompts(private val activity: Activity) : PromptDelegate {
    private var filePrompt: PromptDelegate.FilePrompt? = null
    private var fileResult: GeckoResult<PromptResponse>? = null

    private fun dialog(dismiss: () -> PromptResponse, build: (AlertDialog.Builder, (PromptResponse) -> Unit) -> Unit): GeckoResult<PromptResponse> {
        val result = GeckoResult<PromptResponse>()
        var done = false
        val finish: (PromptResponse) -> Unit = { if (!done) { done = true; result.complete(it) } }
        val builder = AlertDialog.Builder(activity)
        build(builder, finish)
        builder.setOnDismissListener { if (!done) finish(dismiss()) }.show()
        return result
    }

    override fun onAlertPrompt(session: GeckoSession, prompt: PromptDelegate.AlertPrompt): GeckoResult<PromptResponse> =
        dialog({ prompt.dismiss() }) { b, _ -> b.setMessage(prompt.message).setPositiveButton("OK", null) }

    override fun onButtonPrompt(session: GeckoSession, prompt: PromptDelegate.ButtonPrompt): GeckoResult<PromptResponse> =
        dialog({ prompt.dismiss() }) { b, finish ->
            b.setMessage(prompt.message)
                .setPositiveButton("OK") { _, _ -> finish(prompt.confirm(PromptDelegate.ButtonPrompt.Type.POSITIVE)) }
                .setNegativeButton("Cancel") { _, _ -> finish(prompt.confirm(PromptDelegate.ButtonPrompt.Type.NEGATIVE)) }
        }

    override fun onTextPrompt(session: GeckoSession, prompt: PromptDelegate.TextPrompt): GeckoResult<PromptResponse> {
        val input = activity.field("", prompt.defaultValue ?: "")
        return dialog({ prompt.dismiss() }) { b, finish ->
            b.setMessage(prompt.message).setView(input)
                .setPositiveButton("OK") { _, _ -> finish(prompt.confirm(input.text.toString())) }
        }
    }

    override fun onChoicePrompt(session: GeckoSession, prompt: PromptDelegate.ChoicePrompt): GeckoResult<PromptResponse> {
        val choices = prompt.choices.flatMap { it.items?.toList() ?: listOf(it) }.filter { !it.separator && !it.disabled }
        val labels = choices.map { it.label }.toTypedArray()
        return dialog({ prompt.dismiss() }) { b, finish ->
            if (prompt.type == PromptDelegate.ChoicePrompt.Type.MULTIPLE) {
                val checked = BooleanArray(choices.size) { choices[it].selected }
                b.setMultiChoiceItems(labels, checked) { _, i, value -> checked[i] = value }
                    .setPositiveButton("OK") { _, _ ->
                        finish(prompt.confirm(choices.filterIndexed { i, _ -> checked[i] }.toTypedArray()))
                    }
            } else {
                b.setItems(labels) { _, i -> finish(prompt.confirm(choices[i])) }
            }
        }
    }

    override fun onFilePrompt(session: GeckoSession, prompt: PromptDelegate.FilePrompt): GeckoResult<PromptResponse> {
        onFile(Activity.RESULT_CANCELED, null)
        filePrompt = prompt
        val result = GeckoResult<PromptResponse>()
        fileResult = result
        val intent = Intent(Intent.ACTION_GET_CONTENT).setType("*/*").addCategory(Intent.CATEGORY_OPENABLE)
        if (runCatching { activity.startActivityForResult(intent, PICK_FILE) }.isFailure) onFile(Activity.RESULT_CANCELED, null)
        return result
    }

    fun onFile(resultCode: Int, data: Intent?) {
        val prompt = filePrompt ?: return
        val uri = data?.data
        fileResult?.complete(if (resultCode == Activity.RESULT_OK && uri != null) prompt.confirm(activity, uri) else prompt.dismiss())
        filePrompt = null
        fileResult = null
    }
}
