package com.aegis.browser

import android.annotation.SuppressLint
import android.app.Activity
import android.net.Uri
import android.webkit.WebChromeClient
import android.webkit.WebResourceRequest
import android.webkit.WebResourceResponse
import android.webkit.WebView
import android.webkit.WebViewClient
import androidx.webkit.WebViewAssetLoader

/** The wallet is a page bundled inside the app. It never loads remote pages and no website can reach it. */
@SuppressLint("SetJavaScriptEnabled")
class Wallet(activity: Activity) {
    private val start = "https://appassets.androidplatform.net/assets/wallet/index.html"
    val view = WebView(activity)

    init {
        val loader = WebViewAssetLoader.Builder()
            .addPathHandler("/assets/", WebViewAssetLoader.AssetsPathHandler(activity)).build()
        view.settings.javaScriptEnabled = true
        view.settings.domStorageEnabled = true
        view.settings.allowFileAccess = false
        view.settings.allowContentAccess = false
        view.webChromeClient = WebChromeClient()
        view.webViewClient = object : WebViewClient() {
            override fun shouldInterceptRequest(v: WebView, request: WebResourceRequest): WebResourceResponse? =
                loader.shouldInterceptRequest(request.url)
            override fun shouldOverrideUrlLoading(v: WebView, request: WebResourceRequest) =
                request.url != Uri.parse(start)
        }
        view.loadUrl(start)
    }

    /** Reloading drops the unlocked keys from memory. */
    fun lock() = view.loadUrl(start)
}
