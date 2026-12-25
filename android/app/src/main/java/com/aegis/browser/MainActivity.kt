package com.aegis.browser

import android.app.Activity
import android.content.Intent
import android.graphics.Color
import android.os.Build
import android.os.Bundle
import android.view.View
import android.view.WindowInsets
import android.view.WindowManager
import android.widget.FrameLayout
import android.widget.LinearLayout
import android.widget.ScrollView
import org.mozilla.geckoview.ContentBlocking
import org.mozilla.geckoview.GeckoRuntime
import org.mozilla.geckoview.GeckoRuntimeSettings

private enum class Section { WEB, WALLET, PAINT, AI, BOT }

class MainActivity : Activity() {
    lateinit var extensions: Extensions
    private lateinit var store: Store
    private lateinit var browser: Browser
    private val painter by lazy { Painter(this) }
    private var wallet: Wallet? = null
    private var ai: Ai? = null
    private lateinit var automation: Automation
    private lateinit var bot: Bot
    private var section = Section.WEB
    private lateinit var holder: FrameLayout
    private lateinit var sidebar: LinearLayout
    private var ready = false

    companion object {
        private var runtime: GeckoRuntime? = null
    }

    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        store = Store(this)
        val engine = runtime ?: GeckoRuntime.create(applicationContext, GeckoRuntimeSettings.Builder()
            .contentBlocking(ContentBlocking.Settings.Builder()
                .antiTracking(ContentBlocking.AntiTracking.DEFAULT)
                .enhancedTrackingProtectionLevel(ContentBlocking.EtpLevel.DEFAULT)
                .build())
            .build()).also { runtime = it }

        holder = FrameLayout(this)
        sidebar = column()
        setContentView(row().apply {
            setBackgroundColor(BACKGROUND)
            addView(ScrollView(this@MainActivity).apply { setBackgroundColor(PANEL); addView(sidebar) },
                dp(56), LinearLayout.LayoutParams.MATCH_PARENT)
            addView(holder, LinearLayout.LayoutParams(0, LinearLayout.LayoutParams.MATCH_PARENT, 1f))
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
        })

        automation = Automation(engine) { bot.log(it) }
        browser = Browser(this, engine, store, { automation.attach(it) }) { if (ready) drawSidebar() }
        browser.onClose = { automation.forget(it) }
        bot = Bot(this, { automation }, store, { browser.tab }) { show(Section.WEB) }
        extensions = Extensions(this, engine) { show(Section.WEB); browser.add(it) }
        val saved = store.openTabs
        saved.forEach { browser.add(it) }
        val incoming = intent?.dataString?.takeIf(::isWeb)
        if (incoming != null) browser.add(incoming) else if (browser.tabs.isEmpty()) browser.add(HOME)
        ready = true
        show(Section.WEB)
    }

    override fun onNewIntent(intent: Intent) {
        super.onNewIntent(intent)
        intent.dataString?.takeIf(::isWeb)?.let { show(Section.WEB); browser.add(it) }
    }

    private fun show(next: Section) {
        if (section == Section.WALLET && next != Section.WALLET) wallet?.lock()
        section = next
        holder.removeAllViews()
        val view: View = when (next) {
            Section.WEB -> browser.layout
            Section.WALLET -> (wallet ?: Wallet(this).also { wallet = it }).view
            Section.PAINT -> painter.layout
            Section.AI -> (ai ?: Ai(this, runtime!!, store).also { ai = it }).layout
            Section.BOT -> bot.layout
        }
        holder.addView(view)
        // No screenshots or screen recording while keys may be on screen.
        if (next == Section.WALLET) window.addFlags(WindowManager.LayoutParams.FLAG_SECURE)
        else window.clearFlags(WindowManager.LayoutParams.FLAG_SECURE)
        drawSidebar()
    }

    private fun drawSidebar() {
        sidebar.removeAllViews()
        fun item(label: String, selected: Boolean, action: () -> Unit) = button(label) { action() }.also {
            it.textSize = 11f
            it.setTextColor(if (selected) ACCENT else Color.LTGRAY)
            sidebar.addView(it, dp(56), dp(58))
        }
        item("👛\nWallet", section == Section.WALLET) { show(Section.WALLET) }
        item("✍️\nPaint", section == Section.PAINT) { show(Section.PAINT) }
        item("✨\nAI", section == Section.AI) { show(Section.AI) }
        item("🤖\nBot", section == Section.BOT) { show(Section.BOT) }
        sidebar.addView(View(this).apply { setBackgroundColor(Color.DKGRAY) }, dp(56), dp(1))
        browser.tabs.forEachIndexed { index, tab ->
            val label = "${index + 1}\n" + tab.title.take(7)
            item(label, section == Section.WEB && index == browser.current) {
                show(Section.WEB)
                browser.select(index)
            }.apply {
                maxLines = 2
                setOnLongClickListener { browser.close(index); true }
            }
        }
        item("＋\nTab", false) { show(Section.WEB); browser.add(HOME) }
    }

    @Deprecated("Used for web file pickers")
    override fun onActivityResult(requestCode: Int, resultCode: Int, data: Intent?) {
        if (requestCode != PICK_FILE) return
        browser.onActivityResult(resultCode, data)
        ai?.onActivityResult(resultCode, data)
    }

    @Deprecated("Back goes to the previous page first")
    override fun onBackPressed() {
        if (section != Section.WEB) show(Section.WEB)
        else if (browser.tab.canBack) browser.tab.session.goBack()
        else @Suppress("DEPRECATION") super.onBackPressed()
    }

    override fun onStop() {
        super.onStop()
        browser.save()
        wallet?.lock()
    }

    override fun onDestroy() {
        automation.stop()
        browser.tabs.forEach { it.session.close() }
        super.onDestroy()
    }
}
