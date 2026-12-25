package com.aegis.browser

/** Small built-in list of ad and tracker domains. Not a replacement for a full filter list. */
object Blocker {
    private val domains = setOf(
        "doubleclick.net", "googlesyndication.com", "googleadservices.com", "google-analytics.com",
        "googletagmanager.com", "googletagservices.com", "adservice.google.com", "adnxs.com",
        "scorecardresearch.com", "quantserve.com", "outbrain.com", "taboola.com", "criteo.com",
        "criteo.net", "amazon-adsystem.com", "hotjar.com", "mixpanel.com", "popads.net",
        "popcash.net", "propellerads.com", "rubiconproject.com", "pubmatic.com", "openx.net",
        "moatads.com", "adsafeprotected.com", "connect.facebook.net", "analytics.tiktok.com",
    )

    fun blocks(host: String?): Boolean {
        val h = host?.lowercase() ?: return false
        return domains.any { h == it || h.endsWith(".$it") }
    }
}
