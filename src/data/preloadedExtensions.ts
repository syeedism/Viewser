import { BrowserExtension } from '../types/browser';

export const PRELOADED_EXTENSIONS: BrowserExtension[] = [
  {
    id: 'ext-ublock-lite',
    name: 'uBlock Privacy Shield',
    version: '1.5.0',
    description: 'High-performance ad, popup, and tracker blocker with zero-memory footprint.',
    author: 'Aegis Security Labs',
    iconName: 'ShieldCheck',
    enabled: true,
    isCustom: false,
    permissions: ['webRequest', 'declarativeNetRequest', 'storage'],
    contentScript: `// Aegis uBlock Shield Content Script
(function() {
  const blockedCountKey = '__aegis_blocked_count';
  const removeAds = () => {
    const adSelectors = [
      '.ad-banner', '.sponsored-post', '.popup-overlay', 
      'iframe[src*="doubleclick"]', 'div[id*="google_ads"]',
      '.adsbygoogle', '[data-ad-unit]'
    ];
    let count = 0;
    adSelectors.forEach(sel => {
      document.querySelectorAll(sel).forEach(el => {
        el.style.display = 'none';
        count++;
      });
    });
    if (count > 0) {
      console.log('[uBlock Shield] Blocked ' + count + ' trackers & ads on this page.');
    }
  };
  removeAds();
  setInterval(removeAds, 2000);
})();`,
    injectedCss: `
/* Aegis uBlock Anti-Ad Injected Styles */
.ad-slot, .sponsored-content, [class*="ad-banner"], [id*="ad-container"] {
  display: none !important;
  visibility: hidden !important;
  height: 0 !important;
}
`,
    matches: ['*'],
    runCount: 42,
    lastRunAt: Date.now() - 1000 * 60 * 5,
  },
  {
    id: 'ext-dark-reader',
    name: 'Dark Reader Pro',
    version: '4.9.68',
    description: 'Inverts bright colors and generates smooth, eye-pleasing dark mode stylesheets.',
    author: 'Alexander Shutov',
    iconName: 'Moon',
    enabled: true,
    isCustom: false,
    permissions: ['activeTab', 'scripting'],
    contentScript: `// Dark Reader Content Injector
(function() {
  document.documentElement.classList.add('aegis-dark-reader-active');
  console.log('[Dark Reader Pro] High-contrast night profile enabled.');
})();`,
    injectedCss: `
/* Dark Reader Pro High-Performance Dark Filter */
html.aegis-dark-reader-active {
  filter: contrast(1.05) brightness(0.95);
}
`,
    matches: ['*'],
    runCount: 18,
    lastRunAt: Date.now() - 1000 * 60 * 12,
  },
  {
    id: 'ext-userscript-runner',
    name: 'Violentmonkey Script Hub',
    version: '2.14.0',
    description: 'Execute custom Greasemonkey/Tampermonkey userscripts directly on any loaded webpage.',
    author: 'Violentmonkey Team',
    iconName: 'Code',
    enabled: true,
    isCustom: false,
    permissions: ['scripting', 'storage', 'cookies'],
    contentScript: `// Violentmonkey UserScript Engine
(function() {
  window.__aegis_userscript_runtime = {
    GM_getValue: (key, def) => localStorage.getItem(key) || def,
    GM_setValue: (key, val) => localStorage.setItem(key, val),
    GM_notification: (msg) => console.log('[UserScript Hub]', msg)
  };
  console.log('[Violentmonkey] Userscript runtime attached to window context.');
})();`,
    injectedCss: '',
    matches: ['*'],
    runCount: 29,
    lastRunAt: Date.now() - 1000 * 60 * 2,
  },
  {
    id: 'ext-selector-inspector',
    name: 'Element Selector Sniffer',
    version: '1.2.1',
    description: 'Hover any button or link to instantly extract its CSS selector for the automation bot.',
    author: 'Automation Guild',
    iconName: 'Crosshair',
    enabled: true,
    isCustom: false,
    permissions: ['activeTab'],
    contentScript: `// Selector Inspector for Automation Bot
(function() {
  window.__aegis_inspect_mode = true;
  console.log('[Selector Sniffer] Ready to inspect automation click targets.');
})();`,
    injectedCss: `
/* Inspector hover outline */
.aegis-bot-target-hover {
  outline: 2px dashed #38bdf8 !important;
  cursor: crosshair !important;
}
`,
    matches: ['*'],
    runCount: 57,
    lastRunAt: Date.now() - 1000 * 30,
  },
  {
    id: 'ext-cookie-vault',
    name: 'Cookie Sanitizer & Vault',
    version: '3.0.4',
    description: 'Sandboxes session cookies and strips third-party cross-site trackers.',
    author: 'Privacy Foundation',
    iconName: 'Cookie',
    enabled: true,
    isCustom: false,
    permissions: ['cookies', 'storage'],
    contentScript: `// Cookie Vault Sanitizer
(function() {
  console.log('[Cookie Vault] Third-party storage isolated & verified.');
})();`,
    injectedCss: '',
    matches: ['*'],
    runCount: 15,
    lastRunAt: Date.now() - 1000 * 60 * 60,
  },
];
