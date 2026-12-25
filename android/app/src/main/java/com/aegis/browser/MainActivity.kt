package com.aegis.browser

import android.annotation.SuppressLint
import android.app.Activity
import android.app.AlertDialog
import android.app.DownloadManager
import android.content.Context
import android.content.Intent
import android.graphics.Bitmap
import android.graphics.Color
import android.net.Uri
import android.os.Build
import android.os.Bundle
import android.os.Environment
import android.text.InputType
import android.view.Gravity
import android.view.View
import android.view.WindowInsets
import android.view.inputmethod.EditorInfo
import android.view.inputmethod.InputMethodManager
import android.webkit.CookieManager
import android.webkit.URLUtil
import android.webkit.ValueCallback
import android.webkit.WebChromeClient
import android.webkit.WebResourceRequest
import android.webkit.WebResourceResponse
import android.webkit.WebStorage
import android.webkit.WebView
import android.webkit.WebViewClient
import android.widget.Button
import android.widget.EditText
import android.widget.FrameLayout
import android.widget.LinearLayout
import android.widget.PopupMenu
import android.widget.ProgressBar
import android.widget.Toast
import java.io.ByteArrayInputStream

private const val HOME = "https://duckduckgo.com/"
private const val DESKTOP_AGENT =
    "Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/130.0.0.0 Safari/537.36"
private const val DARK_JS =
    "(function(){if(document.getElementById('aegis-dark'))return;var s=document.createElement('style');s.id='aegis-dark';" +
    "s.textContent='html{filter:invert(.92) hue-rotate(180deg)}img,video,canvas,picture{filter:invert(1) hue-rotate(180deg)}';" +
    "document.documentElement.appendChild(s)})()"

class MainActivity : Activity() {
    private class Tab(val web: WebView) {
        var desktop = false
        var blocked = 0
        lateinit var automation: Automation
        val log = ArrayDeque<String>()
    }

    private lateinit var store: Store
    private val tabs = mutableListOf<Tab>()
    private var current = 0
    private lateinit var address: EditText
    private lateinit var tabButton: Button
    private lateinit var progress: ProgressBar
    private lateinit var holder: FrameLayout
    private var fileCallback: ValueCallback<Array<Uri>>? = null

    private val tab get() = tabs[current]

    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        store = Store(this)
        setContentView(buildLayout())
        val saved = store.openTabs
        saved.forEach { addTab(it) }
        val incoming = intent?.dataString
        if (incoming != null && isWeb(incoming)) addTab(incoming) else if (tabs.isEmpty()) addTab(HOME)
    }

    override fun onNewIntent(intent: Intent) {
        super.onNewIntent(intent)
        intent.dataString?.takeIf(::isWeb)?.let { addTab(it) }
    }

    private fun isWeb(url: String) = url.startsWith("http://") || url.startsWith("https://")

    private fun dp(value: Int) = (value * resources.displayMetrics.density).toInt()

    private fun button(label: String, action: (View) -> Unit) = Button(this, null, android.R.attr.borderlessButtonStyle).apply {
        text = label
        textSize = 18f
        minWidth = 0
        minimumWidth = 0
        setPadding(0, 0, 0, 0)
        setOnClickListener(action)
    }

    private fun buildLayout(): View {
        address = EditText(this).apply {
            hint = "Search or type address"
            setSingleLine()
            textSize = 15f
            inputType = InputType.TYPE_CLASS_TEXT or InputType.TYPE_TEXT_VARIATION_URI
            imeOptions = EditorInfo.IME_ACTION_GO
            setSelectAllOnFocus(true)
            setOnEditorActionListener { _, _, _ -> open(text.toString()); true }
        }
        tabButton = button("1") { showTabs() }
        progress = ProgressBar(this, null, android.R.attr.progressBarStyleHorizontal).apply { max = 100 }
        holder = FrameLayout(this)

        val top = LinearLayout(this).apply {
            gravity = Gravity.CENTER_VERTICAL
            addView(address, LinearLayout.LayoutParams(0, dp(48), 1f))
            addView(tabButton, dp(48), dp(48))
            addView(button("⋮") { showMenu(it) }, dp(48), dp(48))
        }
        val bottom = LinearLayout(this).apply {
            val weight = LinearLayout.LayoutParams(0, dp(48), 1f)
            addView(button("←") { if (tab.web.canGoBack()) tab.web.goBack() }, weight)
            addView(button("→") { if (tab.web.canGoForward()) tab.web.goForward() }, weight)
            addView(button("⟳") { tab.web.reload() }, weight)
            addView(button("⌂") { open(HOME) }, weight)
            addView(button("▶") { showAutomation() }, weight)
        }
        return LinearLayout(this).apply {
            orientation = LinearLayout.VERTICAL
            setBackgroundColor(Color.rgb(2, 6, 23))
            addView(top)
            addView(progress, LinearLayout.LayoutParams.MATCH_PARENT, dp(3))
            addView(holder, LinearLayout.LayoutParams(LinearLayout.LayoutParams.MATCH_PARENT, 0, 1f))
            addView(bottom)
            setOnApplyWindowInsetsListener { view, insets ->
                if (Build.VERSION.SDK_INT >= 30) {
                    val i = insets.getInsets(WindowInsets.Type.systemBars() or WindowInsets.Type.ime())
                    view.setPadding(i.left, i.top, i.right, i.bottom)
                } else {
                    @Suppress("DEPRECATION")
                    view.setPadding(insets.systemWindowInsetLeft, insets.systemWindowInsetTop,
                        insets.systemWindowInsetRight, insets.systemWindowInsetBottom)
                }
                insets
            }
        }
    }

    @SuppressLint("SetJavaScriptEnabled")
    private fun addTab(url: String) {
        val web = WebView(this)
        val tab = Tab(web)
        tab.automation = Automation(web) { line ->
            tab.log.addFirst(line)
            while (tab.log.size > 50) tab.log.removeLast()
            toast(line)
        }
        web.settings.apply {
            javaScriptEnabled = true
            domStorageEnabled = true
            useWideViewPort = true
            loadWithOverviewMode = true
            builtInZoomControls = true
            displayZoomControls = false
            allowFileAccess = false
            allowContentAccess = false
        }
        CookieManager.getInstance().setAcceptThirdPartyCookies(web, false)

        web.webViewClient = object : WebViewClient() {
            override fun shouldOverrideUrlLoading(view: WebView, request: WebResourceRequest): Boolean {
                val target = request.url
                if (target.scheme == "http" || target.scheme == "https") return false
                // Hand mail, phone and map links to other apps, only after a tap.
                if (request.hasGesture() && target.scheme in setOf("mailto", "tel", "geo")) {
                    runCatching { startActivity(Intent(Intent.ACTION_VIEW, target)) }
                }
                return true
            }

            override fun shouldInterceptRequest(view: WebView, request: WebResourceRequest): WebResourceResponse? {
                if (!store.blockTrackers || request.isForMainFrame || !Blocker.blocks(request.url.host)) return null
                view.post { tab.blocked++ }
                return WebResourceResponse("text/plain", "utf-8", ByteArrayInputStream(ByteArray(0)))
            }

            override fun onPageStarted(view: WebView, url: String, favicon: Bitmap?) {
                tab.blocked = 0
                showAddress(tab, url)
            }

            override fun doUpdateVisitedHistory(view: WebView, url: String, isReload: Boolean) {
                showAddress(tab, url)
            }

            override fun onPageFinished(view: WebView, url: String) {
                if (store.darkPages) view.evaluateJavascript(DARK_JS, null)
                store.scripts.filter { it.enabled && (it.match.isBlank() || url.contains(it.match)) }
                    .forEach { view.evaluateJavascript("(function(){${it.code}\n})()", null) }
                if (isWeb(url)) {
                    val history = store.history
                    if (history.firstOrNull()?.url != url) store.history = listOf(Page(view.title ?: url, url)) + history
                }
                saveTabs()
            }
        }
        web.webChromeClient = object : WebChromeClient() {
            override fun onProgressChanged(view: WebView, value: Int) {
                if (tabs.getOrNull(current) !== tab) return
                progress.progress = value
                progress.visibility = if (value == 100) View.INVISIBLE else View.VISIBLE
            }

            override fun onShowFileChooser(view: WebView, callback: ValueCallback<Array<Uri>>, params: FileChooserParams): Boolean {
                fileCallback?.onReceiveValue(null)
                fileCallback = callback
                return runCatching { startActivityForResult(params.createIntent(), 1); true }
                    .getOrElse { fileCallback = null; false }
            }
        }
        web.setDownloadListener { link, agent, disposition, mime, _ -> confirmDownload(link, agent, disposition, mime) }

        tabs.add(tab)
        select(tabs.lastIndex)
        web.loadUrl(url)
    }

    private fun showAddress(source: Tab, url: String) {
        if (tabs.getOrNull(current) === source && !address.hasFocus()) address.setText(url)
    }

    private fun select(index: Int) {
        current = index
        holder.removeAllViews()
        holder.addView(tab.web)
        address.clearFocus()
        address.setText(tab.web.url ?: "")
        progress.visibility = View.INVISIBLE
        tabButton.text = tabs.size.toString()
    }

    private fun closeTab(index: Int) {
        val closing = tabs.removeAt(index)
        closing.automation.stop()
        holder.removeView(closing.web)
        closing.web.destroy()
        if (tabs.isEmpty()) addTab(HOME) else select((if (current > index) current - 1 else current).coerceIn(0, tabs.lastIndex))
        saveTabs()
    }

    private fun saveTabs() {
        store.openTabs = tabs.mapNotNull { it.web.url }.filter(::isWeb)
    }

    private fun open(input: String) {
        val text = input.trim()
        if (text.isEmpty()) return
        val url = when {
            isWeb(text) -> text
            text.contains('.') && !text.contains(' ') -> "https://$text"
            else -> "https://duckduckgo.com/?q=" + Uri.encode(text)
        }
        address.clearFocus()
        (getSystemService(Context.INPUT_METHOD_SERVICE) as InputMethodManager).hideSoftInputFromWindow(address.windowToken, 0)
        tab.web.loadUrl(url)
    }

    private fun toast(message: String) = Toast.makeText(this, message, Toast.LENGTH_SHORT).show()

    private fun list(title: String, labels: List<String>, pick: (Int) -> Unit): AlertDialog.Builder {
        val builder = AlertDialog.Builder(this).setTitle(title)
        if (labels.isEmpty()) builder.setMessage("Nothing here yet.")
        else builder.setItems(labels.toTypedArray()) { _, which -> pick(which) }
        return builder.setNegativeButton("Close", null)
    }

    private fun showTabs() {
        val labels = tabs.mapIndexed { i, t -> (if (i == current) "• " else "") + (t.web.title ?: "New tab") }
        list("Tabs", labels) { select(it) }
            .setPositiveButton("New tab") { _, _ -> addTab(HOME) }
            .setNeutralButton("Close current") { _, _ -> closeTab(current) }
            .show()
    }

    private fun showMenu(anchor: View) {
        val menu = PopupMenu(this, anchor)
        val items = listOf<Pair<String, () -> Unit>>(
            "Bookmark this page" to ::addBookmark,
            "Bookmarks" to { showPages("Bookmarks", store.bookmarks) { store.bookmarks = emptyList() } },
            "History" to { showPages("History", store.history) { store.history = emptyList() } },
            (if (tab.desktop) "Mobile site" else "Desktop site") to ::toggleDesktop,
            (if (store.darkPages) "Dark pages: on" else "Dark pages: off") to {
                store.darkPages = !store.darkPages
                tab.web.reload()
            },
            "Tracker blocking: ${if (store.blockTrackers) "on" else "off"} (${tab.blocked} blocked)" to {
                store.blockTrackers = !store.blockTrackers
                tab.web.reload()
            },
            "User scripts" to ::showScripts,
            "Clear browsing data" to ::confirmClear,
        )
        items.forEachIndexed { i, item -> menu.menu.add(0, i, i, item.first) }
        menu.setOnMenuItemClickListener { items[it.itemId].second(); true }
        menu.show()
    }

    private fun addBookmark() {
        val url = tab.web.url ?: return
        store.bookmarks = listOf(Page(tab.web.title ?: url, url)) + store.bookmarks.filter { it.url != url }
        toast("Bookmarked")
    }

    private fun showPages(title: String, pages: List<Page>, clear: () -> Unit) {
        list(title, pages.map { "${it.title}\n${it.url}" }) { tab.web.loadUrl(pages[it].url) }
            .setNeutralButton("Clear all") { _, _ -> clear() }
            .show()
    }

    private fun toggleDesktop() {
        tab.desktop = !tab.desktop
        tab.web.settings.userAgentString = if (tab.desktop) DESKTOP_AGENT else null
        tab.web.reload()
    }

    private fun confirmClear() {
        AlertDialog.Builder(this)
            .setTitle("Clear browsing data?")
            .setMessage("Removes history, cookies, cache and site storage. You will be signed out of websites.")
            .setPositiveButton("Clear") { _, _ ->
                store.history = emptyList()
                CookieManager.getInstance().removeAllCookies(null)
                WebStorage.getInstance().deleteAllData()
                tabs.forEach { it.web.clearCache(true); it.web.clearHistory(); it.web.clearFormData() }
                toast("Cleared")
            }
            .setNegativeButton("Cancel", null)
            .show()
    }

    private fun field(label: String, value: String, lines: Int = 1) = EditText(this).apply {
        hint = label
        setText(value)
        if (lines > 1) {
            minLines = lines
            gravity = Gravity.TOP
            inputType = InputType.TYPE_CLASS_TEXT or InputType.TYPE_TEXT_FLAG_MULTI_LINE or InputType.TYPE_TEXT_FLAG_NO_SUGGESTIONS
        }
    }

    private fun form(vararg views: View) = LinearLayout(this).apply {
        orientation = LinearLayout.VERTICAL
        setPadding(dp(20), dp(8), dp(20), 0)
        views.forEach { addView(it) }
    }

    private fun showScripts() {
        val scripts = store.scripts
        list("User scripts", scripts.map { (if (it.enabled) "✓ " else "○ ") + it.name }) { editScript(it) }
            .setPositiveButton("New") { _, _ -> editScript(-1) }
            .show()
    }

    private fun editScript(index: Int) {
        val scripts = store.scripts.toMutableList()
        val old = scripts.getOrNull(index)
        val name = field("Name", old?.name ?: "")
        val match = field("Run when address contains (blank = all)", old?.match ?: "")
        val code = field("JavaScript. Only add code you trust.", old?.code ?: "", 5)
        val dialog = AlertDialog.Builder(this)
            .setTitle(if (old == null) "New script" else "Edit script")
            .setView(form(name, match, code))
            .setPositiveButton("Save") { _, _ ->
                val script = Script(name.text.toString().ifBlank { "Script" }, match.text.toString().trim(),
                    code.text.toString(), old?.enabled ?: true)
                if (old == null) scripts.add(script) else scripts[index] = script
                store.scripts = scripts
            }
            .setNegativeButton("Cancel", null)
        if (old != null) {
            dialog.setNeutralButton("Options") { _, _ ->
                list(old.name, listOf(if (old.enabled) "Turn off" else "Turn on", "Delete")) {
                    if (it == 0) scripts[index] = old.copy(enabled = !old.enabled) else scripts.removeAt(index)
                    store.scripts = scripts
                }.show()
            }
        }
        dialog.show()
    }

    private fun showAutomation() {
        val tasks = store.tasks
        val dialog = list("Automation", tasks.map { "${it.name} (×${it.repeats})" }) { editTask(it) }
            .setPositiveButton("New") { _, _ -> editTask(-1) }
        if (tab.automation.isRunning) dialog.setNeutralButton("Stop") { _, _ -> tab.automation.stop() }
        else if (tab.log.isNotEmpty()) dialog.setNeutralButton("Log") { _, _ -> list("Log", tab.log.toList()) {}.show() }
        dialog.show()
    }

    private fun editTask(index: Int) {
        val tasks = store.tasks.toMutableList()
        val old = tasks.getOrNull(index)
        val name = field("Name", old?.name ?: "")
        val repeats = field("Rounds (1-1000)", (old?.repeats ?: 1).toString()).apply { inputType = InputType.TYPE_CLASS_NUMBER }
        val steps = field("click #button\ntype #name => Alex\nwait 1000\nread h1", old?.steps ?: "", 5)
        fun save(): Task {
            val task = Task(name.text.toString().ifBlank { "Task" }, steps.text.toString(),
                (repeats.text.toString().toIntOrNull() ?: 1).coerceIn(1, 1000))
            if (old == null) tasks.add(task) else tasks[index] = task
            store.tasks = tasks
            return task
        }
        val dialog = AlertDialog.Builder(this)
            .setTitle(if (old == null) "New task" else "Edit task")
            .setView(form(name, repeats, steps))
            .setPositiveButton("Save and run") { _, _ -> tab.automation.start(save()) }
            .setNegativeButton("Save") { _, _ -> save() }
        if (old != null) dialog.setNeutralButton("Delete") { _, _ -> tasks.removeAt(index); store.tasks = tasks }
        dialog.show()
    }

    private fun confirmDownload(link: String, agent: String, disposition: String, mime: String) {
        if (!isWeb(link)) return toast("This kind of download is not supported.")
        val file = URLUtil.guessFileName(link, disposition, mime)
        AlertDialog.Builder(this)
            .setTitle("Download file?")
            .setMessage("$file\nfrom ${Uri.parse(link).host}")
            .setPositiveButton("Download") { _, _ ->
                val request = DownloadManager.Request(Uri.parse(link))
                    .setMimeType(mime)
                    .addRequestHeader("User-Agent", agent)
                    .setNotificationVisibility(DownloadManager.Request.VISIBILITY_VISIBLE_NOTIFY_COMPLETED)
                CookieManager.getInstance().getCookie(link)?.let { request.addRequestHeader("Cookie", it) }
                // Android 9 and older would need a storage permission for the public folder.
                if (Build.VERSION.SDK_INT >= 29) request.setDestinationInExternalPublicDir(Environment.DIRECTORY_DOWNLOADS, file)
                else request.setDestinationInExternalFilesDir(this, Environment.DIRECTORY_DOWNLOADS, file)
                (getSystemService(Context.DOWNLOAD_SERVICE) as DownloadManager).enqueue(request)
                toast("Downloading $file")
            }
            .setNegativeButton("Cancel", null)
            .show()
    }

    @Deprecated("Used for the web file picker")
    override fun onActivityResult(requestCode: Int, resultCode: Int, data: Intent?) {
        if (requestCode != 1) return
        fileCallback?.onReceiveValue(WebChromeClient.FileChooserParams.parseResult(resultCode, data))
        fileCallback = null
    }

    @Deprecated("Back goes to the previous page first")
    override fun onBackPressed() {
        if (tab.web.canGoBack()) tab.web.goBack()
        else if (tabs.size > 1) closeTab(current)
        else @Suppress("DEPRECATION") super.onBackPressed()
    }

    override fun onStop() {
        super.onStop()
        saveTabs()
        CookieManager.getInstance().flush()
    }

    override fun onDestroy() {
        tabs.forEach { it.automation.stop(); it.web.destroy() }
        super.onDestroy()
    }
}
