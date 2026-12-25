import React, { useState } from 'react';
import { BrowserExtension } from '../../types/browser';
import { Puzzle, Plus, Trash2, Check, X, Code, FileText, Download, Upload, Shield, Play, Layers } from 'lucide-react';

interface ExtensionManagerModalProps {
  extensions: BrowserExtension[];
  onToggleExtension: (id: string) => void;
  onAddExtension: (extension: BrowserExtension) => void;
  onDeleteExtension: (id: string) => void;
  onRunExtensionInTab: (extension: BrowserExtension) => void;
  onClose: () => void;
}

export const ExtensionManagerModal: React.FC<ExtensionManagerModalProps> = ({
  extensions,
  onToggleExtension,
  onAddExtension,
  onDeleteExtension,
  onRunExtensionInTab,
  onClose,
}) => {
  const [activeTab, setActiveTab] = useState<'installed' | 'create'>('installed');

  // Custom Extension Form State
  const [name, setName] = useState('');
  const [version, setVersion] = useState('1.0.0');
  const [description, setDescription] = useState('');
  const [author, setAuthor] = useState('Custom Author');
  const [matches, setMatches] = useState('*');
  const [selectedPermissions, setSelectedPermissions] = useState<string[]>(['activeTab', 'scripting']);
  const [contentScript, setContentScript] = useState(`// Custom Extension Content Script
(function() {
  console.log('[Custom Extension] Running on: ' + window.location.href);
  
  // Example: Highlight page headings or inject custom helper
  const headings = document.querySelectorAll('h1, h2');
  console.log('[Custom Extension] Found ' + headings.length + ' headings.');
})();`);
  const [injectedCss, setInjectedCss] = useState(`/* Custom Injected CSS */
.custom-extension-highlight {
  outline: 2px solid #06b6d4 !important;
}`);
  const [formError, setFormError] = useState<string | null>(null);
  const [installedSuccess, setInstalledSuccess] = useState(false);

  const availablePermissions = ['activeTab', 'scripting', 'storage', 'cookies', 'webRequest', 'alarms'];

  const handleTogglePerm = (perm: string) => {
    if (selectedPermissions.includes(perm)) {
      setSelectedPermissions(selectedPermissions.filter(p => p !== perm));
    } else {
      setSelectedPermissions([...selectedPermissions, perm]);
    }
  };

  const handleCreateExtension = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) {
      setFormError('Extension name is required.');
      return;
    }

    const newExt: BrowserExtension = {
      id: 'custom-ext-' + Date.now(),
      name: name.trim(),
      version: version.trim() || '1.0.0',
      description: description.trim() || 'User-installed custom extension script.',
      author: author.trim() || 'Me',
      iconName: 'Code',
      enabled: true,
      isCustom: true,
      permissions: selectedPermissions,
      contentScript,
      injectedCss,
      matches: matches.split(',').map(m => m.trim()).filter(Boolean),
      runCount: 0,
      lastRunAt: Date.now(),
    };

    onAddExtension(newExt);
    setInstalledSuccess(true);
    setTimeout(() => {
      setInstalledSuccess(false);
      setActiveTab('installed');
      // Reset form
      setName('');
      setDescription('');
    }, 900);
  };

  const loadPresetTemplate = (type: 'adblock' | 'dark' | 'autoclick' | 'sniffer') => {
    if (type === 'adblock') {
      setName('Smart Popup Neutralizer');
      setDescription('Hides intrusive floating banners and newsletter subscription prompts.');
      setContentScript(`// Smart Popup Neutralizer
(function() {
  const popupSelectors = ['.newsletter-modal', '.exit-intent', '[id*="subscribe-popup"]'];
  popupSelectors.forEach(sel => {
    document.querySelectorAll(sel).forEach(el => el.remove());
  });
  console.log('[Neutralizer] Scanned and removed overlay popups.');
})();`);
      setInjectedCss(`.popup-modal, .newsletter-bar { display: none !important; }`);
    } else if (type === 'dark') {
      setName('Midnight Glass Reader');
      setDescription('Injects sleek obsidian dark styling into bright surfaces.');
      setContentScript(`// Midnight Glass Theme Injector
document.documentElement.classList.add('midnight-glass-theme');
console.log('[Midnight Glass] Theme injected.');`);
      setInjectedCss(`html.midnight-glass-theme { filter: invert(0.9) hue-rotate(180deg); }`);
    } else if (type === 'autoclick') {
      setName('Instant Element Selector Helper');
      setDescription('Highlights buttons on alt-click and copies their CSS selector to clipboard.');
      setContentScript(`// Selector Copy Helper
document.addEventListener('click', (e) => {
  if (e.altKey) {
    e.preventDefault();
    const selector = e.target.id ? '#' + e.target.id : '.' + Array.from(e.target.classList).join('.');
    console.log('[Selector Helper] Selected element: ' + selector);
    navigator.clipboard.writeText(selector);
  }
});`);
      setInjectedCss(`button:hover { outline: 1px dotted #38bdf8; }`);
    } else if (type === 'sniffer') {
      setName('DOM Mutation & Storage Sniffer');
      setDescription('Logs LocalStorage writes and DOM node changes in real time.');
      setContentScript(`// Storage Sniffer
const origSetItem = localStorage.setItem;
localStorage.setItem = function(key, val) {
  console.log('[Sniffer] LocalStorage write: ' + key, val);
  return origSetItem.apply(this, arguments);
};`);
      setInjectedCss(``);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 backdrop-blur-sm p-4">
      <div className="relative w-full max-w-3xl bg-slate-900 border border-slate-800 rounded-xl shadow-2xl overflow-hidden flex flex-col max-h-[90vh]">
        
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-slate-800 bg-slate-950/80">
          <div className="flex items-center gap-3">
            <div className="p-2 rounded-lg bg-cyan-500/10 text-cyan-400 border border-cyan-500/20">
              <Puzzle className="w-5 h-5" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h3 className="text-base font-semibold text-slate-100">Extension Manager & Custom Builder</h3>
                <span className="text-xs text-slate-400">· {extensions.length} Extensions</span>
              </div>
              <p className="text-xs text-slate-400">Install, configure, or code your own custom content scripts and ad-blockers.</p>
            </div>
          </div>
          <button 
            onClick={onClose}
            className="p-1.5 text-slate-400 hover:text-slate-100 hover:bg-slate-800 rounded-lg transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Tab Switcher */}
        <div className="flex items-center px-6 border-b border-slate-800 bg-slate-950/40 gap-4 text-xs font-medium">
          <button
            onClick={() => setActiveTab('installed')}
            className={`py-3 border-b-2 transition-colors ${
              activeTab === 'installed'
                ? 'border-cyan-400 text-cyan-300 font-semibold'
                : 'border-transparent text-slate-400 hover:text-slate-200'
            }`}
          >
            Installed Extensions ({extensions.length})
          </button>
          <button
            onClick={() => setActiveTab('create')}
            className={`py-3 border-b-2 transition-colors flex items-center gap-1.5 ${
              activeTab === 'create'
                ? 'border-cyan-400 text-cyan-300 font-semibold'
                : 'border-transparent text-slate-400 hover:text-slate-200'
            }`}
          >
            <Plus className="w-3.5 h-3.5" />
            Add Custom Extension
          </button>
        </div>

        {/* Tab 1: Installed Extensions */}
        {activeTab === 'installed' && (
          <div className="flex-1 overflow-y-auto p-6 space-y-4">
            <div className="flex items-center justify-between text-xs text-slate-400 pb-1">
              <span>Manage active scripts and extensions running inside tabs.</span>
              <button
                onClick={() => setActiveTab('create')}
                className="text-cyan-400 hover:text-cyan-300 flex items-center gap-1 transition-colors"
              >
                <Plus className="w-3.5 h-3.5" />
                Code New Extension
              </button>
            </div>

            <div className="space-y-3">
              {extensions.map((ext) => (
                <div
                  key={ext.id}
                  className={`p-4 rounded-lg border transition-all ${
                    ext.enabled
                      ? 'bg-slate-950/40 border-slate-800 hover:border-slate-700'
                      : 'bg-slate-950/20 border-slate-800/40 opacity-70'
                  }`}
                >
                  <div className="flex items-start justify-between gap-4">
                    <div className="flex items-start gap-3">
                      <div className="p-2.5 rounded-lg bg-slate-900 border border-slate-800 text-cyan-400">
                        <Code className="w-4 h-4" />
                      </div>
                      <div>
                        <div className="flex items-center gap-2">
                          <h4 className="text-sm font-semibold text-slate-100">{ext.name}</h4>
                          <span className="text-[11px] font-mono text-slate-400">v{ext.version}</span>
                          {ext.isCustom && (
                            <span className="text-[10px] px-1.5 py-0.5 rounded bg-cyan-950/80 text-cyan-400 border border-cyan-500/30">
                              Custom Script
                            </span>
                          )}
                        </div>
                        <p className="text-xs text-slate-400 mt-1 max-w-xl">{ext.description}</p>
                        
                        <div className="flex flex-wrap items-center gap-3 mt-2 text-[11px] text-slate-500 font-mono">
                          <span>By: {ext.author}</span>
                          <span>·</span>
                          <span>Executions: {ext.runCount}</span>
                          <span>·</span>
                          <span>Permissions: {ext.permissions.join(', ')}</span>
                        </div>
                      </div>
                    </div>

                    <div className="flex items-center gap-2 shrink-0">
                      <button
                        onClick={() => onRunExtensionInTab(ext)}
                        title="Execute content script in active tab"
                        className="px-2.5 py-1.5 bg-slate-800 hover:bg-slate-700 text-slate-300 rounded text-xs flex items-center gap-1 transition-colors"
                      >
                        <Play className="w-3 h-3 text-emerald-400" />
                        Run
                      </button>

                      <button
                        onClick={() => onToggleExtension(ext.id)}
                        className={`px-3 py-1.5 rounded text-xs font-medium transition-colors ${
                          ext.enabled
                            ? 'bg-cyan-600 hover:bg-cyan-500 text-white'
                            : 'bg-slate-800 hover:bg-slate-700 text-slate-400'
                        }`}
                      >
                        {ext.enabled ? 'Enabled' : 'Disabled'}
                      </button>

                      {ext.isCustom && (
                        <button
                          onClick={() => onDeleteExtension(ext.id)}
                          className="p-1.5 text-slate-500 hover:text-red-400 hover:bg-slate-800 rounded transition-colors"
                          title="Remove custom extension"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      )}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Tab 2: Create Custom Extension */}
        {activeTab === 'create' && (
          <form onSubmit={handleCreateExtension} className="flex-1 overflow-y-auto p-6 space-y-4">
            {/* Quick Templates */}
            <div className="p-3 bg-slate-950/60 rounded-lg border border-slate-800/80">
              <span className="text-[11px] font-semibold text-slate-400 uppercase tracking-wider block mb-2">
                Quick Starter Presets
              </span>
              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={() => loadPresetTemplate('adblock')}
                  className="px-2.5 py-1 text-xs bg-slate-900 hover:bg-slate-800 text-slate-300 border border-slate-700 rounded transition-colors"
                >
                  Popup Neutralizer
                </button>
                <button
                  type="button"
                  onClick={() => loadPresetTemplate('dark')}
                  className="px-2.5 py-1 text-xs bg-slate-900 hover:bg-slate-800 text-slate-300 border border-slate-700 rounded transition-colors"
                >
                  Midnight Glass Theme
                </button>
                <button
                  type="button"
                  onClick={() => loadPresetTemplate('autoclick')}
                  className="px-2.5 py-1 text-xs bg-slate-900 hover:bg-slate-800 text-slate-300 border border-slate-700 rounded transition-colors"
                >
                  Click Selector Helper
                </button>
                <button
                  type="button"
                  onClick={() => loadPresetTemplate('sniffer')}
                  className="px-2.5 py-1 text-xs bg-slate-900 hover:bg-slate-800 text-slate-300 border border-slate-700 rounded transition-colors"
                >
                  DOM Storage Sniffer
                </button>
              </div>
            </div>

            {formError && (
              <div className="p-3 bg-red-950/40 border border-red-500/40 rounded text-xs text-red-300">
                {formError}
              </div>
            )}

            {/* Basic Info */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
              <div>
                <label className="block text-slate-400 mb-1">Extension Name *</label>
                <input
                  type="text"
                  required
                  placeholder="e.g. My Custom Automation Helper"
                  value={name}
                  onChange={(e) => {
                    setName(e.target.value);
                    setFormError(null);
                  }}
                  className="w-full bg-slate-950 border border-slate-800 rounded px-3 py-2 text-slate-200 focus:outline-none focus:border-cyan-500"
                />
              </div>

              <div>
                <label className="block text-slate-400 mb-1">Version & Author</label>
                <div className="grid grid-cols-2 gap-2">
                  <input
                    type="text"
                    placeholder="1.0.0"
                    value={version}
                    onChange={(e) => setVersion(e.target.value)}
                    className="w-full bg-slate-950 border border-slate-800 rounded px-3 py-2 text-slate-200 font-mono text-xs focus:outline-none focus:border-cyan-500"
                  />
                  <input
                    type="text"
                    placeholder="Author Name"
                    value={author}
                    onChange={(e) => setAuthor(e.target.value)}
                    className="w-full bg-slate-950 border border-slate-800 rounded px-3 py-2 text-slate-200 text-xs focus:outline-none focus:border-cyan-500"
                  />
                </div>
              </div>
            </div>

            <div>
              <label className="block text-slate-400 text-xs mb-1">Description</label>
              <input
                type="text"
                placeholder="What does this extension do?"
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                className="w-full bg-slate-950 border border-slate-800 rounded px-3 py-2 text-xs text-slate-200 focus:outline-none focus:border-cyan-500"
              />
            </div>

            {/* Permissions */}
            <div>
              <label className="block text-slate-400 text-xs mb-1.5">Manifest Permissions</label>
              <div className="flex flex-wrap gap-2 text-xs">
                {availablePermissions.map((perm) => {
                  const isChecked = selectedPermissions.includes(perm);
                  return (
                    <button
                      type="button"
                      key={perm}
                      onClick={() => handleTogglePerm(perm)}
                      className={`px-2.5 py-1 rounded border text-[11px] font-mono transition-colors ${
                        isChecked
                          ? 'bg-cyan-950/60 border-cyan-500/50 text-cyan-300'
                          : 'bg-slate-950/40 border-slate-800 text-slate-500 hover:text-slate-300'
                      }`}
                    >
                      {perm}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Content Script JS Code */}
            <div>
              <div className="flex items-center justify-between mb-1">
                <label className="text-xs text-slate-400 flex items-center gap-1.5">
                  <Code className="w-3.5 h-3.5 text-cyan-400" />
                  Content Script (JavaScript)
                </label>
                <span className="text-[11px] font-mono text-slate-500">Runs in tab DOM sandbox</span>
              </div>
              <textarea
                rows={6}
                value={contentScript}
                onChange={(e) => setContentScript(e.target.value)}
                className="w-full bg-slate-950 border border-slate-800 rounded p-3 font-mono text-xs text-cyan-200 focus:outline-none focus:border-cyan-500 leading-relaxed"
                spellCheck={false}
              />
            </div>

            {/* Injected CSS */}
            <div>
              <div className="flex items-center justify-between mb-1">
                <label className="text-xs text-slate-400 flex items-center gap-1.5">
                  <FileText className="w-3.5 h-3.5 text-pink-400" />
                  Injected CSS Stylesheet (Optional)
                </label>
                <span className="text-[11px] font-mono text-slate-500">Injected into document head</span>
              </div>
              <textarea
                rows={3}
                value={injectedCss}
                onChange={(e) => setInjectedCss(e.target.value)}
                className="w-full bg-slate-950 border border-slate-800 rounded p-3 font-mono text-xs text-pink-200 focus:outline-none focus:border-cyan-500 leading-relaxed"
                spellCheck={false}
              />
            </div>

            {/* Submit */}
            <div className="pt-2 flex items-center justify-end gap-3">
              <button
                type="button"
                onClick={() => setActiveTab('installed')}
                className="px-4 py-2 bg-slate-800 hover:bg-slate-700 text-slate-300 text-xs rounded transition-colors"
              >
                Cancel
              </button>
              <button
                type="submit"
                className={`px-5 py-2 text-xs font-semibold rounded text-white transition-all flex items-center gap-1.5 ${
                  installedSuccess ? 'bg-emerald-600' : 'bg-cyan-600 hover:bg-cyan-500'
                }`}
              >
                {installedSuccess ? (
                  <>
                    <Check className="w-4 h-4" />
                    Extension Installed!
                  </>
                ) : (
                  <>
                    <Plus className="w-4 h-4" />
                    Install Custom Extension
                  </>
                )}
              </button>
            </div>
          </form>
        )}

        {/* Footer */}
        <div className="px-6 py-3 border-t border-slate-800 bg-slate-950/80 flex items-center justify-between text-xs text-slate-500">
          <span>Aegis Manifest v3 Extension Engine Sandbox</span>
          <button
            onClick={onClose}
            className="px-4 py-1.5 bg-slate-800 hover:bg-slate-700 text-slate-300 rounded transition-colors"
          >
            Close
          </button>
        </div>

      </div>
    </div>
  );
};
