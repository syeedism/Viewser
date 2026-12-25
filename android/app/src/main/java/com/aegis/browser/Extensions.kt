package com.aegis.browser

import android.app.Activity
import android.app.AlertDialog
import android.widget.LinearLayout
import org.mozilla.geckoview.GeckoResult
import org.mozilla.geckoview.GeckoRuntime
import org.mozilla.geckoview.GeckoSession
import org.mozilla.geckoview.GeckoView
import org.mozilla.geckoview.WebExtension
import org.mozilla.geckoview.WebExtensionController

/** Installs Firefox add-ons from Mozilla's add-on store and shows their popups. */
class Extensions(private val activity: Activity, private val runtime: GeckoRuntime, private val openPage: (String) -> Unit) {
    private val controller = runtime.webExtensionController
    private val actions = mutableMapOf<String, WebExtension.Action>()

    private val popular = listOf(
        "uBlock Origin (ad blocker)" to "ublock-origin",
        "Dark Reader (dark pages)" to "darkreader",
        "Violentmonkey (user scripts)" to "violentmonkey",
        "Bitwarden (passwords)" to "bitwarden-password-manager",
        "Privacy Badger (tracker blocker)" to "privacy-badger17",
    )

    init {
        controller.promptDelegate = object : WebExtensionController.PromptDelegate {
            override fun onInstallPromptRequest(
                extension: WebExtension, permissions: Array<String>, origins: Array<String>,
                dataCollectionPermissions: Array<String>,
            ): GeckoResult<WebExtension.PermissionPromptResponse> {
                val result = GeckoResult<WebExtension.PermissionPromptResponse>()
                val wanted = (permissions + origins).joinToString("\n").ifBlank { "No special permissions" }
                AlertDialog.Builder(activity)
                    .setTitle("Add ${extension.metaData.name}?")
                    .setMessage("It asks for:\n$wanted")
                    .setCancelable(false)
                    .setPositiveButton("Add") { _, _ -> result.complete(WebExtension.PermissionPromptResponse(true, false, false)) }
                    .setNegativeButton("Cancel") { _, _ -> result.complete(WebExtension.PermissionPromptResponse(false, false, false)) }
                    .show()
                return result
            }
        }
        withInstalled { it.forEach(::watch) }
    }

    private fun withInstalled(use: (List<WebExtension>) -> Unit) {
        controller.list().accept({ list -> use((list ?: emptyList()).filter { !it.isBuiltIn }) }, { use(emptyList()) })
    }

    private fun watch(extension: WebExtension) {
        extension.setActionDelegate(object : WebExtension.ActionDelegate {
            override fun onBrowserAction(extension: WebExtension, session: GeckoSession?, action: WebExtension.Action) {
                if (session == null) actions[extension.id] = action
            }
            override fun onTogglePopup(extension: WebExtension, action: WebExtension.Action) = popup(extension)
            override fun onOpenPopup(extension: WebExtension, action: WebExtension.Action) = popup(extension)
        })
    }

    private fun popup(extension: WebExtension): GeckoResult<GeckoSession> {
        val session = GeckoSession()
        session.open(runtime)
        val view = GeckoView(activity)
        view.setSession(session)
        val box = LinearLayout(activity)
        box.addView(view, LinearLayout.LayoutParams.MATCH_PARENT, activity.dp(460))
        AlertDialog.Builder(activity).setTitle(extension.metaData.name).setView(box)
            .setNegativeButton("Close", null)
            .setOnDismissListener { view.releaseSession(); session.close() }
            .show()
        return GeckoResult.fromValue(session)
    }

    private fun install(slug: String) {
        activity.toast("Downloading…")
        controller.install("https://addons.mozilla.org/firefox/downloads/latest/$slug/latest.xpi",
            WebExtensionController.INSTALLATION_METHOD_MANAGER)
            .accept({ extension -> extension?.let { watch(it); activity.toast("${it.metaData.name} added") } },
                { error -> activity.toast("Not added: ${error?.message ?: "cancelled"}") })
    }

    fun show() = withInstalled { installed ->
        activity.choose("Extensions", installed.map { it.metaData.name ?: it.id }) { manage(installed[it]) }
            .setPositiveButton("Add") { _, _ -> add() }
            .show()
    }

    private fun add() {
        activity.choose("Add extension", popular.map { it.first }) { install(popular[it].second) }
            .setPositiveButton("Other") { _, _ -> addByName() }
            .show()
    }

    private fun addByName() {
        val input = activity.field("Add-on link from addons.mozilla.org")
        AlertDialog.Builder(activity).setTitle("Add another extension").setView(input)
            .setPositiveButton("Add") { _, _ ->
                val name = input.text.toString().trim().trimEnd('/').substringAfterLast('/')
                if (name.matches(Regex("[A-Za-z0-9._-]+"))) install(name) else activity.toast("That link was not understood")
            }
            .setNegativeButton("Cancel", null).show()
    }

    private fun manage(extension: WebExtension) {
        val options = mutableListOf<Pair<String, () -> Unit>>()
        actions[extension.id]?.let { action -> options.add("Open popup" to { action.click() }) }
        extension.metaData.optionsPageUrl?.let { url -> options.add("Settings" to { openPage(url) }) }
        options.add("Remove" to {
            controller.uninstall(extension).accept({ actions.remove(extension.id); activity.toast("Removed") },
                { activity.toast("Could not remove it") })
            Unit
        })
        activity.choose(extension.metaData.name ?: extension.id, options.map { it.first }) { options[it].second() }.show()
    }
}
