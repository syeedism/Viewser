package com.aegis.browser

import android.app.Activity
import android.app.AlertDialog
import android.content.ContentValues
import android.content.Intent
import android.net.Uri
import android.os.Build
import android.os.Environment
import android.provider.MediaStore
import android.view.inputmethod.EditorInfo
import android.view.inputmethod.InputMethodManager
import android.webkit.URLUtil
import android.widget.EditText
import android.widget.LinearLayout
import org.mozilla.geckoview.AllowOrDeny
import org.mozilla.geckoview.GeckoResult
import org.mozilla.geckoview.GeckoRuntime
import org.mozilla.geckoview.GeckoSession
import org.mozilla.geckoview.GeckoSessionSettings
import org.mozilla.geckoview.GeckoView
import org.mozilla.geckoview.WebResponse
import java.io.File

const val HOME = "https://duckduckgo.com/"

class Tab(val session: GeckoSession) {
    var url = ""
    var title = "New tab"
    var canBack = false
    var canForward = false
    var desktop = false
}

fun isWeb(url: String) = url.startsWith("http://") || url.startsWith("https://")

class Browser(
    private val activity: Activity,
    private val runtime: GeckoRuntime,
    private val store: Store,
    private val prepare: (Tab) -> Unit,
    private val changed: () -> Unit,
) {
    val tabs = mutableListOf<Tab>()
    var current = 0
        private set
    val tab get() = tabs[current]
    var onClose: (Tab) -> Unit = {}
    private val prompts = Prompts(activity)
    private val view = GeckoView(activity)
    private val address: EditText = activity.field("Search or type address").apply {
        imeOptions = EditorInfo.IME_ACTION_GO
        setSelectAllOnFocus(true)
        setOnEditorActionListener { _, _, _ -> open(text.toString()); true }
    }

    val layout: LinearLayout = activity.column().apply {
        addView(activity.row().apply {
            addView(address, LinearLayout.LayoutParams(0, activity.dp(48), 1f))
            addView(activity.button("⋮") { menu() }, activity.dp(44), activity.dp(48))
        })
        addView(view, LinearLayout.LayoutParams(LinearLayout.LayoutParams.MATCH_PARENT, 0, 1f))
        addView(activity.row().apply {
            val weight = LinearLayout.LayoutParams(0, activity.dp(44), 1f)
            addView(activity.button("←") { if (tab.canBack) tab.session.goBack() }, weight)
            addView(activity.button("→") { if (tab.canForward) tab.session.goForward() }, weight)
            addView(activity.button("⟳") { tab.session.reload() }, weight)
            addView(activity.button("⌂") { tab.session.loadUri(HOME) }, weight)
        })
    }

    private fun newSession() = GeckoSession(GeckoSessionSettings.Builder().useTrackingProtection(true).build())

    private fun attach(session: GeckoSession): Tab {
        val tab = Tab(session)
        prepare(tab)
        session.promptDelegate = prompts
        session.navigationDelegate = object : GeckoSession.NavigationDelegate {
            override fun onLocationChange(
                session: GeckoSession, url: String?,
                perms: MutableList<GeckoSession.PermissionDelegate.ContentPermission>, hasUserGesture: Boolean,
            ) {
                tab.url = url ?: ""
                showAddress()
                save()
            }
            override fun onCanGoBack(session: GeckoSession, canGoBack: Boolean) { tab.canBack = canGoBack }
            override fun onCanGoForward(session: GeckoSession, canGoForward: Boolean) { tab.canForward = canGoForward }
            override fun onLoadRequest(session: GeckoSession, request: GeckoSession.NavigationDelegate.LoadRequest): GeckoResult<AllowOrDeny>? {
                val uri = Uri.parse(request.uri)
                if (uri.scheme !in setOf("mailto", "tel", "geo")) return null
                if (request.hasUserGesture) runCatching { activity.startActivity(Intent(Intent.ACTION_VIEW, uri)) }
                return GeckoResult.fromValue(AllowOrDeny.DENY)
            }
            override fun onNewSession(session: GeckoSession, uri: String): GeckoResult<GeckoSession> {
                // Gecko opens the returned session itself.
                val child = attach(newSession())
                tabs.add(child)
                view.post { select(tabs.indexOf(child)) }
                return GeckoResult.fromValue(child.session)
            }
        }
        session.contentDelegate = object : GeckoSession.ContentDelegate {
            override fun onTitleChange(session: GeckoSession, title: String?) {
                tab.title = title?.ifBlank { null } ?: "New tab"
                changed()
            }
            override fun onCloseRequest(session: GeckoSession) { close(tabs.indexOf(tab)) }
            override fun onExternalResponse(session: GeckoSession, response: WebResponse) { confirmDownload(response) }
        }
        return tab
    }

    fun add(url: String) {
        val tab = attach(newSession())
        tab.session.open(runtime)
        tabs.add(tab)
        select(tabs.lastIndex)
        tab.session.loadUri(url)
    }

    fun select(index: Int) {
        if (index !in tabs.indices) return
        current = index
        if (view.session !== tab.session) {
            view.session?.let { runtime.webExtensionController.setTabActive(it, false) }
            view.releaseSession()
            view.setSession(tab.session)
            runtime.webExtensionController.setTabActive(tab.session, true)
        }
        address.clearFocus()
        showAddress()
        changed()
    }

    fun close(index: Int) {
        if (index !in tabs.indices) return
        val closing = tabs.removeAt(index)
        onClose(closing)
        if (view.session === closing.session) view.releaseSession()
        closing.session.close()
        if (tabs.isEmpty()) add(HOME)
        else select((if (current > index) current - 1 else current).coerceIn(0, tabs.lastIndex))
        save()
    }

    private fun showAddress() {
        if (tabs.isNotEmpty() && !address.hasFocus()) address.setText(tab.url)
    }

    fun save() {
        store.openTabs = tabs.map { it.url }.filter(::isWeb)
    }

    fun open(input: String) {
        val text = input.trim()
        if (text.isEmpty()) return
        val url = when {
            isWeb(text) || text.startsWith("about:") -> text
            text.contains('.') && !text.contains(' ') -> "https://$text"
            else -> "https://duckduckgo.com/?q=" + Uri.encode(text)
        }
        address.clearFocus()
        activity.getSystemService(InputMethodManager::class.java).hideSoftInputFromWindow(address.windowToken, 0)
        tab.session.loadUri(url)
    }

    private fun menu() {
        val items = listOf<Pair<String, () -> Unit>>(
            "Extensions" to { (activity as MainActivity).extensions.show() },
            "Bookmark this page" to {
                if (isWeb(tab.url)) {
                    store.bookmarks = listOf(Page(tab.title, tab.url)) + store.bookmarks.filter { it.url != tab.url }
                    activity.toast("Bookmarked")
                }
            },
            "Bookmarks" to {
                val pages = store.bookmarks
                activity.choose("Bookmarks", pages.map { "${it.title}\n${it.url}" }) { tab.session.loadUri(pages[it].url) }
                    .setNeutralButton("Clear all") { _, _ -> store.bookmarks = emptyList() }.show()
                Unit
            },
            (if (tab.desktop) "Mobile site" else "Desktop site") to {
                tab.desktop = !tab.desktop
                tab.session.settings.userAgentMode = if (tab.desktop) GeckoSessionSettings.USER_AGENT_MODE_DESKTOP
                    else GeckoSessionSettings.USER_AGENT_MODE_MOBILE
                tab.session.reload()
            },
            "Close this tab" to { close(current) },
        )
        activity.choose("Browser", items.map { it.first }) { items[it].second() }.show()
    }

    private fun confirmDownload(response: WebResponse) {
        val body = response.body ?: return
        val name = URLUtil.guessFileName(response.uri, response.headers["content-disposition"], response.headers["content-type"])
        AlertDialog.Builder(activity)
            .setTitle("Download file?")
            .setMessage("$name\nfrom ${Uri.parse(response.uri).host}")
            .setPositiveButton("Download") { _, _ ->
                Thread {
                    val result = runCatching {
                        body.use { input ->
                            if (Build.VERSION.SDK_INT >= 29) {
                                val values = ContentValues().apply { put(MediaStore.Downloads.DISPLAY_NAME, name) }
                                val target = activity.contentResolver.insert(MediaStore.Downloads.EXTERNAL_CONTENT_URI, values)!!
                                activity.contentResolver.openOutputStream(target)!!.use { input.copyTo(it) }
                            } else {
                                val folder = activity.getExternalFilesDir(Environment.DIRECTORY_DOWNLOADS)
                                File(folder, File(name).name).outputStream().use { input.copyTo(it) }
                            }
                        }
                    }
                    activity.runOnUiThread { activity.toast(if (result.isSuccess) "Saved $name" else "Download failed") }
                }.start()
            }
            .setNegativeButton("Cancel") { _, _ -> runCatching { body.close() } }
            .setCancelable(false)
            .show()
    }

    fun onActivityResult(resultCode: Int, data: Intent?) = prompts.onFile(resultCode, data)
}
