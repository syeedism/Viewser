import React, { useState, useEffect } from 'react';
import { 
  BrowserTab, BrowserExtension, AutomationBotTask, TabVpnConfig, AntiDetectProfile 
} from '../../types/browser';
import { VPN_SERVERS } from '../../data/vpnServers';
import { PRELOADED_EXTENSIONS } from '../../data/preloadedExtensions';
import { PRELOADED_TASKS } from '../../data/preloadedTasks';
import { getDefaultAntiDetectProfile } from '../../utils/fingerprintEngine';
import { automationEngine } from '../../utils/automationEngine';
import { PerTabVpnModal } from './PerTabVpnModal';
import { AntiDetectModal } from './AntiDetectModal';
import { ExtensionManagerModal } from './ExtensionManagerModal';
import { AutomationBotDrawer } from './AutomationBotDrawer';
import { AutomationScriptEditorModal } from './AutomationScriptEditorModal';
import { ApkBuilderModal } from './ApkBuilderModal';
import { MinimizedTaskbarWidget } from './MinimizedTaskbarWidget';
import { SandboxPages } from './SandboxPages';
import { 
  Plus, X, ArrowLeft, ArrowRight, RotateCw, Home, Shield, Lock, 
  Puzzle, Bot, Fingerprint, Globe, Minimize2, Square, Zap, 
  Search, Bookmark, Check, Pin, ChevronDown, Sparkles, Edit3, Smartphone
} from 'lucide-react';

export const BrowserShell: React.FC = () => {
  // Tabs State
  const [tabs, setTabs] = useState<BrowserTab[]>([
    {
      id: 'tab-1-sandbox',
      title: 'Automation Sandbox & Click Target',
      url: 'aegis://test-sandbox',
      isLoading: false,
      pinned: true,
      zoomLevel: 100,
      history: ['aegis://test-sandbox'],
      historyIndex: 0,
      createdAt: Date.now(),
      vpn: {
        enabled: true,
        serverId: 'vpn-ch-zurich',
        protocol: 'WireGuard',
        ip: '149.154.161.22',
        virtualDns: '1.1.1.1',
        killSwitch: true,
        dnsLeakShield: true,
        webrtcShield: true,
        bytesReceived: 1042300,
        bytesSent: 341200,
        connectedAt: Date.now() - 1000 * 60 * 15,
      },
      antiDetect: getDefaultAntiDetectProfile('AEGIS-HWID-CH-774A-91BC'),
    },
    {
      id: 'tab-2-audit',
      title: 'Anti-Detect & Device ID Audit',
      url: 'aegis://fingerprint-audit',
      isLoading: false,
      pinned: false,
      zoomLevel: 100,
      history: ['aegis://fingerprint-audit'],
      historyIndex: 0,
      createdAt: Date.now() - 1000 * 60,
      vpn: {
        enabled: true,
        serverId: 'vpn-is-reykjavik',
        protocol: 'WireGuard',
        ip: '185.107.56.88',
        virtualDns: '1.0.0.1',
        killSwitch: true,
        dnsLeakShield: true,
        webrtcShield: true,
        bytesReceived: 820100,
        bytesSent: 194000,
        connectedAt: Date.now() - 1000 * 60 * 8,
      },
      antiDetect: getDefaultAntiDetectProfile('AEGIS-HWID-IS-449B-201D'),
    },
    {
      id: 'tab-3-matrix',
      title: 'Per-Tab Multi-VPN Routing Matrix',
      url: 'aegis://vpn-matrix',
      isLoading: false,
      pinned: false,
      zoomLevel: 100,
      history: ['aegis://vpn-matrix'],
      historyIndex: 0,
      createdAt: Date.now() - 1000 * 30,
      vpn: {
        enabled: true,
        serverId: 'vpn-jp-tokyo',
        protocol: 'Shadowsocks',
        ip: '133.242.18.91',
        virtualDns: '8.8.8.8',
        killSwitch: false,
        dnsLeakShield: true,
        webrtcShield: true,
        bytesReceived: 412000,
        bytesSent: 89000,
        connectedAt: Date.now() - 1000 * 60 * 4,
      },
      antiDetect: getDefaultAntiDetectProfile('AEGIS-HWID-JP-332E-88F1'),
    },
  ]);

  const [activeTabId, setActiveTabId] = useState<string>('tab-1-sandbox');
  const [urlInput, setUrlInput] = useState<string>('aegis://test-sandbox');
  const [isUrlFocused, setIsUrlFocused] = useState<boolean>(false);

  // Extensions State
  const [extensions, setExtensions] = useState<BrowserExtension[]>(PRELOADED_EXTENSIONS);
  const [showExtensionModal, setShowExtensionModal] = useState(false);

  // Automation Bot State
  const [tasks, setTasks] = useState<AutomationBotTask[]>(PRELOADED_TASKS);
  const [activeTaskId, setActiveTaskId] = useState<string>(PRELOADED_TASKS[0].id);
  const [showBotDrawer, setShowBotDrawer] = useState(false);

  // Dedicated Automation Script Editor Modal State (null = new task, object = edit task, undefined = closed)
  const [editingScriptTask, setEditingScriptTask] = useState<AutomationBotTask | null | undefined>(undefined);

  // Per-Tab VPN Modal & Anti-Detect Modal State
  const [showVpnModal, setShowVpnModal] = useState(false);
  const [showAntiDetectModal, setShowAntiDetectModal] = useState(false);
  const [showApkModal, setShowApkModal] = useState(false);

  // Minimized Window State
  const [isAppMinimized, setIsAppMinimized] = useState(false);

  // Notifications or toast
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  const handleSaveScriptTask = (savedTask: AutomationBotTask, runImmediately?: boolean) => {
    setTasks(prev => {
      const exists = prev.some(t => t.id === savedTask.id);
      if (exists) {
        return prev.map(t => t.id === savedTask.id ? savedTask : t);
      }
      return [savedTask, ...prev];
    });
    setActiveTaskId(savedTask.id);
    showToast(`Automation script "${savedTask.title}" saved.`);
    if (runImmediately) {
      automationEngine.startTask(savedTask);
    }
  };

  const handleDeleteScriptTask = (taskId: string) => {
    setTasks(prev => prev.filter(t => t.id !== taskId));
    if (activeTaskId === taskId) {
      const remaining = tasks.filter(t => t.id !== taskId);
      if (remaining.length > 0) setActiveTaskId(remaining[0].id);
    }
    showToast('Automation script deleted.');
  };

  const activeTab = tabs.find(t => t.id === activeTabId) || tabs[0];
  const activeTask = tasks.find(t => t.id === activeTaskId) || tasks[0];
  const activeVpnServer = VPN_SERVERS.find(s => s.id === activeTab.vpn.serverId) || VPN_SERVERS[0];

  // Keep urlInput in sync when active tab changes
  useEffect(() => {
    if (activeTab) {
      setUrlInput(activeTab.url);
    }
  }, [activeTabId, activeTab?.url]);

  // Hook background automation runner callbacks
  useEffect(() => {
    automationEngine.setCallbacks(
      (updatedTask) => {
        setTasks(prev => prev.map(t => t.id === updatedTask.id ? updatedTask : t));
      },
      (clickedSelector) => {
        // Global click handler feedback
      }
    );
  }, []);

  const showToast = (msg: string) => {
    setToastMessage(msg);
    setTimeout(() => setToastMessage(null), 2500);
  };

  // Tab Operations
  const handleCreateNewTab = (customUrl = 'aegis://test-sandbox') => {
    // Choose next available VPN server to demonstrate per-tab isolation!
    const availableServer = VPN_SERVERS[tabs.length % VPN_SERVERS.length];
    const newTab: BrowserTab = {
      id: 'tab-' + Date.now(),
      title: customUrl.startsWith('aegis://') ? customUrl.replace('aegis://', '').toUpperCase() : 'New Tab',
      url: customUrl,
      isLoading: false,
      pinned: false,
      zoomLevel: 100,
      history: [customUrl],
      historyIndex: 0,
      createdAt: Date.now(),
      vpn: {
        enabled: true,
        serverId: availableServer.id,
        protocol: availableServer.protocols[0] || 'WireGuard',
        ip: availableServer.ip,
        virtualDns: '1.1.1.1',
        killSwitch: true,
        dnsLeakShield: true,
        webrtcShield: true,
        bytesReceived: 0,
        bytesSent: 0,
        connectedAt: Date.now(),
      },
      antiDetect: getDefaultAntiDetectProfile(),
    };

    setTabs([...tabs, newTab]);
    setActiveTabId(newTab.id);
    setUrlInput(customUrl);
  };

  const handleCloseTab = (e: React.MouseEvent, tabId: string) => {
    e.stopPropagation();
    if (tabs.length === 1) return; // Keep at least one tab
    const nextTabs = tabs.filter(t => t.id !== tabId);
    setTabs(nextTabs);
    if (activeTabId === tabId) {
      setActiveTabId(nextTabs[nextTabs.length - 1].id);
    }
  };

  const handleNavigate = (newUrl: string) => {
    let cleanUrl = newUrl.trim();
    if (!cleanUrl) return;

    if (!cleanUrl.startsWith('http://') && !cleanUrl.startsWith('https://') && !cleanUrl.startsWith('aegis://')) {
      if (cleanUrl.includes('.') && !cleanUrl.includes(' ')) {
        cleanUrl = 'https://' + cleanUrl;
      } else {
        // Search
        cleanUrl = `https://duckduckgo.com/?q=${encodeURIComponent(cleanUrl)}`;
      }
    }

    setTabs(prev => prev.map(t => {
      if (t.id === activeTabId) {
        const title = cleanUrl.startsWith('aegis://') 
          ? cleanUrl.replace('aegis://', '').replace('-', ' ').toUpperCase()
          : cleanUrl.replace(/https?:\/\//, '').split('/')[0];
        return {
          ...t,
          url: cleanUrl,
          title,
          history: [...t.history.slice(0, t.historyIndex + 1), cleanUrl],
          historyIndex: t.historyIndex + 1,
        };
      }
      return t;
    }));
    setUrlInput(cleanUrl);
  };

  const handleNavigateBack = () => {
    if (activeTab.historyIndex > 0) {
      const prevUrl = activeTab.history[activeTab.historyIndex - 1];
      setTabs(prev => prev.map(t => t.id === activeTabId ? { ...t, url: prevUrl, historyIndex: t.historyIndex - 1 } : t));
    }
  };

  const handleNavigateForward = () => {
    if (activeTab.historyIndex < activeTab.history.length - 1) {
      const nextUrl = activeTab.history[activeTab.historyIndex + 1];
      setTabs(prev => prev.map(t => t.id === activeTabId ? { ...t, url: nextUrl, historyIndex: t.historyIndex + 1 } : t));
    }
  };

  const handleReload = () => {
    setTabs(prev => prev.map(t => t.id === activeTabId ? { ...t, isLoading: true } : t));
    setTimeout(() => {
      setTabs(prev => prev.map(t => t.id === activeTabId ? { ...t, isLoading: false } : t));
      showToast('Page reloaded with clean cache.');
    }, 300);
  };

  // VPN Updates
  const handleUpdateTabVpn = (tabId: string, updates: Partial<TabVpnConfig>) => {
    setTabs(prev => prev.map(t => {
      if (t.id === tabId) {
        return {
          ...t,
          vpn: { ...t.vpn, ...updates },
        };
      }
      return t;
    }));
    showToast('Tab VPN tunnel configuration updated.');
  };

  // Anti-Detect Profile Updates
  const handleUpdateAntiDetect = (updates: Partial<AntiDetectProfile>) => {
    setTabs(prev => prev.map(t => {
      if (t.id === activeTabId) {
        return {
          ...t,
          antiDetect: { ...t.antiDetect, ...updates },
        };
      }
      return t;
    }));
    showToast('Anti-detect identity profile updated.');
  };

  // Extensions
  const handleToggleExtension = (extId: string) => {
    setExtensions(prev => prev.map(e => e.id === extId ? { ...e, enabled: !e.enabled } : e));
  };

  const handleAddExtension = (newExt: BrowserExtension) => {
    setExtensions([newExt, ...extensions]);
    showToast(`Extension "${newExt.name}" installed!`);
  };

  const handleDeleteExtension = (extId: string) => {
    setExtensions(extensions.filter(e => e.id !== extId));
    showToast('Extension removed.');
  };

  const handleRunExtensionInTab = (ext: BrowserExtension) => {
    try {
      // Execute the custom script safely
      const scriptFn = new Function(ext.contentScript);
      scriptFn();
      setExtensions(prev => prev.map(e => e.id === ext.id ? { ...e, runCount: e.runCount + 1, lastRunAt: Date.now() } : e));
      showToast(`Ran "${ext.name}" in active tab.`);
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : String(err);
      showToast(`Extension error: ${message}`);
    }
  };

  // Tasks
  const handleUpdateTask = (updatedTask: AutomationBotTask) => {
    setTasks(prev => prev.map(t => t.id === updatedTask.id ? updatedTask : t));
  };

  const handleAddNewTask = (newTask: AutomationBotTask) => {
    setTasks([newTask, ...tasks]);
    showToast(`Custom task "${newTask.title}" created.`);
  };

  // URL Submit
  const handleUrlSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setIsUrlFocused(false);
    handleNavigate(urlInput);
  };

  // Minimized Window View
  if (isAppMinimized) {
    return (
      <MinimizedTaskbarWidget
        activeTab={activeTab}
        activeTask={activeTask}
        onRestore={() => setIsAppMinimized(false)}
        onUpdateTask={handleUpdateTask}
      />
    );
  }

  return (
    <div className="flex flex-col h-screen w-screen bg-slate-950 text-slate-100 overflow-hidden select-none font-sans">
      
      {/* 1. TOP WINDOW BAR & CHROME TABS */}
      <div className="flex items-center justify-between bg-slate-950 border-b border-slate-800/80 px-3 pt-2 gap-2">
        
        {/* Left: Window Dots & App Brand Wordmark */}
        <div className="flex items-center gap-3 shrink-0 pb-2">
          {/* Mac/Workstation Window Controls */}
          <div className="flex items-center gap-1.5">
            <button 
              onClick={() => showToast('Aegis Browser Workstation is running active protection.')}
              className="w-3 h-3 rounded-full bg-red-500/80 hover:bg-red-400 transition-colors"
              title="Close window"
            />
            <button 
              onClick={() => setIsAppMinimized(true)}
              className="w-3 h-3 rounded-full bg-amber-500/80 hover:bg-amber-400 transition-colors cursor-pointer"
              title="Minimize to Desktop Taskbar (Bot keeps running in background)"
            />
            <button 
              onClick={() => showToast('Full Viewport Active')}
              className="w-3 h-3 rounded-full bg-emerald-500/80 hover:bg-emerald-400 transition-colors"
              title="Maximize"
            />
          </div>

          {/* Clean Wordmark (3-Zone Top Bar Brand Zone) */}
          <div className="flex items-center gap-2 pl-2 border-l border-slate-800">
            <Shield className="w-4 h-4 text-cyan-400" />
            <span className="text-xs font-bold tracking-tight text-slate-200">Aegis Chromium</span>
          </div>
        </div>

        {/* Center: Scrollable Multi-Tabs Strip */}
        <div className="flex-1 flex items-center gap-1 overflow-x-auto no-scrollbar max-w-4xl">
          {tabs.map((t) => {
            const isCurrent = t.id === activeTabId;
            const tabVpn = VPN_SERVERS.find(s => s.id === t.vpn.serverId) || VPN_SERVERS[0];
            return (
              <div
                key={t.id}
                onClick={() => setActiveTabId(t.id)}
                className={`group relative flex items-center gap-2 px-3 py-1.5 rounded-t-lg text-xs cursor-pointer border-t border-x transition-all max-w-[210px] min-w-[140px] truncate ${
                  isCurrent
                    ? 'bg-slate-900 border-slate-700/80 text-slate-100 shadow-sm'
                    : 'bg-slate-950/60 border-transparent text-slate-400 hover:text-slate-200 hover:bg-slate-900/40'
                }`}
              >
                {/* Per-Tab VPN Flag Indicator */}
                <span className="text-sm shrink-0" title={`Per-Tab VPN: ${tabVpn.country}`}>
                  {t.vpn.enabled ? tabVpn.flag : '🌐'}
                </span>

                {/* Tab Title */}
                <span className="truncate flex-1 font-medium">{t.title}</span>

                {/* Tab Close Button */}
                {tabs.length > 1 && (
                  <button
                    onClick={(e) => handleCloseTab(e, t.id)}
                    className="opacity-0 group-hover:opacity-100 p-0.5 rounded hover:bg-slate-800 text-slate-400 hover:text-slate-200 transition-all shrink-0"
                  >
                    <X className="w-3 h-3" />
                  </button>
                )}
              </div>
            );
          })}

          {/* New Tab Button */}
          <button
            onClick={() => handleCreateNewTab()}
            className="p-1 rounded-md text-slate-400 hover:text-cyan-300 hover:bg-slate-800/60 transition-colors shrink-0 mb-1"
            title="Open new tab (with dedicated isolated VPN tunnel)"
          >
            <Plus className="w-4 h-4" />
          </button>
        </div>

        {/* Right: Window Minimize button for easy access */}
        <div className="flex items-center gap-1.5 pb-2 shrink-0">
          <button
            onClick={() => setIsAppMinimized(true)}
            className="p-1.5 text-slate-400 hover:text-cyan-400 hover:bg-slate-900 rounded transition-colors text-xs flex items-center gap-1"
            title="Minimize app (Bot continues clicking in background)"
          >
            <Minimize2 className="w-3.5 h-3.5" />
            <span className="text-[11px] hidden sm:inline text-slate-400">Minimize</span>
          </button>
        </div>

      </div>

      {/* 2. NAVIGATION TOOLBAR & OMNIBOX */}
      <div className="flex items-center justify-between gap-3 px-4 py-2 bg-slate-900 border-b border-slate-800">
        
        {/* Navigation Buttons: Back, Forward, Reload, Home */}
        <div className="flex items-center gap-1 text-slate-400 shrink-0">
          <button
            onClick={handleNavigateBack}
            disabled={activeTab.historyIndex <= 0}
            className="p-1.5 rounded hover:bg-slate-800 hover:text-slate-200 disabled:opacity-40 disabled:hover:bg-transparent transition-colors"
            title="Back"
          >
            <ArrowLeft className="w-4 h-4" />
          </button>
          <button
            onClick={handleNavigateForward}
            disabled={activeTab.historyIndex >= activeTab.history.length - 1}
            className="p-1.5 rounded hover:bg-slate-800 hover:text-slate-200 disabled:opacity-40 disabled:hover:bg-transparent transition-colors"
            title="Forward"
          >
            <ArrowRight className="w-4 h-4" />
          </button>
          <button
            onClick={handleReload}
            className={`p-1.5 rounded hover:bg-slate-800 hover:text-slate-200 transition-colors ${activeTab.isLoading ? 'animate-spin text-cyan-400' : ''}`}
            title="Reload page"
          >
            <RotateCw className="w-4 h-4" />
          </button>
          <button
            onClick={() => handleNavigate('aegis://test-sandbox')}
            className="p-1.5 rounded hover:bg-slate-800 hover:text-slate-200 transition-colors"
            title="Aegis Home & Test Sandbox"
          >
            <Home className="w-4 h-4" />
          </button>
        </div>

        {/* Omnibox (Address & URL Bar) */}
        <div className="relative flex-1 max-w-3xl">
          <form onSubmit={handleUrlSubmit} className="relative flex items-center">
            
            {/* Security Lock / Shield Icon */}
            <div className="absolute left-3 flex items-center gap-1.5 text-xs text-slate-400 pointer-events-none">
              <Lock className="w-3.5 h-3.5 text-emerald-400" />
            </div>

            <input
              type="text"
              value={urlInput}
              onChange={(e) => setUrlInput(e.target.value)}
              onFocus={() => setIsUrlFocused(true)}
              onBlur={() => setTimeout(() => setIsUrlFocused(false), 200)}
              className="w-full bg-slate-950 border border-slate-800 rounded-lg pl-8 pr-32 py-1.5 text-xs text-slate-200 font-mono focus:outline-none focus:border-cyan-500 focus:ring-1 focus:ring-cyan-500/40 shadow-inner"
              placeholder="Search or enter web address..."
            />

            {/* Quick Badge Group inside Omnibox */}
            <div className="absolute right-2 flex items-center gap-1.5">
              
              {/* Tab VPN Badge */}
              <button
                type="button"
                onClick={() => setShowVpnModal(true)}
                className={`flex items-center gap-1 px-2 py-0.5 rounded text-[11px] font-mono transition-colors ${
                  activeTab.vpn.enabled
                    ? 'bg-emerald-950/70 text-emerald-300 border border-emerald-500/30 hover:bg-emerald-900/60'
                    : 'bg-slate-800 text-slate-400 hover:text-slate-200'
                }`}
                title="Per-Tab Dedicated VPN Settings"
              >
                <span>{activeVpnServer.flag}</span>
                <span className="hidden sm:inline font-semibold">{activeVpnServer.countryCode}</span>
                <span className="text-[10px] text-emerald-400">VPN</span>
              </button>

              {/* Anti-Detect Cloaker Badge */}
              <button
                type="button"
                onClick={() => setShowAntiDetectModal(true)}
                className={`flex items-center gap-1 px-2 py-0.5 rounded text-[11px] font-mono transition-colors ${
                  activeTab.antiDetect.enabled
                    ? 'bg-indigo-950/70 text-indigo-300 border border-indigo-500/30 hover:bg-indigo-900/60'
                    : 'bg-slate-800 text-slate-400 hover:text-slate-200'
                }`}
                title="Anti-Detect Device ID & Canvas Cloaker"
              >
                <Fingerprint className="w-3 h-3 text-indigo-400" />
                <span className="hidden sm:inline">CLOAKED</span>
              </button>
            </div>
          </form>

          {/* Omnibox Dropdown Quick Suggestions when focused */}
          {isUrlFocused && (
            <div className="absolute top-full left-0 right-0 mt-1 bg-slate-900 border border-slate-800 rounded-lg shadow-2xl p-2 z-50 text-xs font-mono space-y-1">
              <div className="text-[10px] uppercase tracking-wider text-slate-500 px-2 py-1 font-sans">
                Internal Aegis Web Environments
              </div>
              <div
                onMouseDown={() => handleNavigate('aegis://test-sandbox')}
                className="px-3 py-2 rounded hover:bg-slate-800 text-cyan-300 cursor-pointer flex items-center justify-between"
              >
                <span>🧪 aegis://test-sandbox</span>
                <span className="text-slate-500 text-[11px] font-sans">Auto-Clicker & Form Target Playground</span>
              </div>
              <div
                onMouseDown={() => handleNavigate('aegis://fingerprint-audit')}
                className="px-3 py-2 rounded hover:bg-slate-800 text-indigo-300 cursor-pointer flex items-center justify-between"
              >
                <span>🛡️ aegis://fingerprint-audit</span>
                <span className="text-slate-500 text-[11px] font-sans">Device ID & Canvas Hash Scanner</span>
              </div>
              <div
                onMouseDown={() => handleNavigate('aegis://vpn-matrix')}
                className="px-3 py-2 rounded hover:bg-slate-800 text-emerald-300 cursor-pointer flex items-center justify-between"
              >
                <span>🌐 aegis://vpn-matrix</span>
                <span className="text-slate-500 text-[11px] font-sans">Per-Tab Multi-VPN Network Map</span>
              </div>
              <div
                onMouseDown={() => handleNavigate('https://crypto-market.live')}
                className="px-3 py-2 rounded hover:bg-slate-800 text-amber-300 cursor-pointer flex items-center justify-between"
              >
                <span>📈 https://crypto-market.live</span>
                <span className="text-slate-500 text-[11px] font-sans">Simulated Market Ticker for Bot Alert</span>
              </div>
              <div
                onMouseDown={() => handleNavigate('https://news.ycombinator.com')}
                className="px-3 py-2 rounded hover:bg-slate-800 text-slate-300 cursor-pointer flex items-center justify-between"
              >
                <span>📰 https://news.ycombinator.com</span>
                <span className="text-slate-500 text-[11px] font-sans">Simulated HackerNews Feed for Scroller Bot</span>
              </div>
            </div>
          )}
        </div>

        {/* Action Controls: Extensions Modal, Automation Bot Drawer, Profile */}
        <div className="flex items-center gap-2 shrink-0">
          
          {/* Custom Extension Hub Button */}
          <button
            onClick={() => setShowExtensionModal(true)}
            className="flex items-center gap-1.5 px-2.5 py-1.5 bg-slate-800/80 hover:bg-slate-700 text-cyan-300 rounded-lg text-xs font-medium border border-slate-700/60 transition-colors"
            title="Extension Manager & Custom Extension Builder"
          >
            <Puzzle className="w-3.5 h-3.5 text-cyan-400" />
            <span className="hidden md:inline">Extensions</span>
            <span className="text-[10px] px-1.5 rounded-full bg-cyan-950 text-cyan-400 font-mono font-bold">
              {extensions.filter(e => e.enabled).length}
            </span>
          </button>

          {/* Dedicated Automation Script Editor Button */}
          <button
            onClick={() => setEditingScriptTask(activeTask)}
            className="flex items-center gap-1.5 px-2.5 py-1.5 bg-slate-800/80 hover:bg-slate-700 text-slate-200 rounded-lg text-xs font-medium border border-slate-700/60 transition-colors"
            title="Open dedicated modal to edit sequences of clicks and tasks"
          >
            <Edit3 className="w-3.5 h-3.5 text-cyan-400" />
            <span className="hidden lg:inline">Edit Script</span>
          </button>

          {/* Export Full Version APK Button */}
          <button
            onClick={() => setShowApkModal(true)}
            className="flex items-center gap-1.5 px-2.5 py-1.5 bg-slate-800/80 hover:bg-slate-700 text-emerald-300 rounded-lg text-xs font-medium border border-slate-700/60 transition-colors"
            title="Generate full version Android APK with Capacitor / Bubblewrap"
          >
            <Smartphone className="w-3.5 h-3.5 text-emerald-400" />
            <span className="hidden md:inline">Export APK</span>
          </button>

          {/* Automation Bot Trigger Button */}
          <button
            onClick={() => setShowBotDrawer(true)}
            className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold shadow-sm transition-all ${
              activeTask.status === 'running'
                ? 'bg-emerald-600 hover:bg-emerald-500 text-white animate-pulse'
                : 'bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-500 hover:to-teal-500 text-white'
            }`}
            title="Automation Bot Center"
          >
            <Bot className="w-4 h-4 fill-current" />
            <span>Bot Center</span>
            {activeTask.status === 'running' && (
              <span className="text-[10px] font-mono tabular-nums bg-emerald-950 px-1 rounded text-emerald-200">
                {activeTask.totalClicks} clicks
              </span>
            )}
          </button>

        </div>

      </div>

      {/* 3. BOOKMARKS & RAPID TARGETS BAR */}
      <div className="flex items-center gap-4 px-4 py-1.5 bg-slate-950 border-b border-slate-800/80 text-xs overflow-x-auto no-scrollbar">
        <span className="text-[11px] text-slate-500 font-semibold tracking-wider uppercase flex items-center gap-1 shrink-0">
          <Bookmark className="w-3 h-3" />
          Bookmarks:
        </span>

        <button
          onClick={() => handleNavigate('aegis://test-sandbox')}
          className="text-slate-300 hover:text-cyan-300 flex items-center gap-1.5 shrink-0 transition-colors"
        >
          <span>🧪</span>
          <span>Clicker & Form Target</span>
        </button>

        <span className="text-slate-700" aria-hidden="true">·</span>

        <button
          onClick={() => handleNavigate('aegis://fingerprint-audit')}
          className="text-slate-300 hover:text-indigo-300 flex items-center gap-1.5 shrink-0 transition-colors"
        >
          <span>🛡️</span>
          <span>Device ID & Anti-Detect Audit</span>
        </button>

        <span className="text-slate-700" aria-hidden="true">·</span>

        <button
          onClick={() => handleNavigate('aegis://vpn-matrix')}
          className="text-slate-300 hover:text-emerald-300 flex items-center gap-1.5 shrink-0 transition-colors"
        >
          <span>🌐</span>
          <span>Per-Tab VPN Matrix</span>
        </button>

        <span className="text-slate-700" aria-hidden="true">·</span>

        <button
          onClick={() => handleNavigate('https://crypto-market.live')}
          className="text-slate-300 hover:text-amber-300 flex items-center gap-1.5 shrink-0 transition-colors"
        >
          <span>📈</span>
          <span>Crypto Volatility Target</span>
        </button>

        <span className="text-slate-700" aria-hidden="true">·</span>

        <button
          onClick={() => handleNavigate('https://news.ycombinator.com')}
          className="text-slate-300 hover:text-orange-300 flex items-center gap-1.5 shrink-0 transition-colors"
        >
          <span>📰</span>
          <span>HackerNews Reader Target</span>
        </button>

        <span className="text-slate-700" aria-hidden="true">·</span>

        <button
          onClick={() => setEditingScriptTask(activeTask)}
          className="text-cyan-300 hover:text-cyan-200 font-medium flex items-center gap-1.5 shrink-0 transition-colors"
        >
          <span>⚡</span>
          <span>Bot Script Editor</span>
        </button>

        <span className="text-slate-700" aria-hidden="true">·</span>

        <button
          onClick={() => setShowApkModal(true)}
          className="text-emerald-300 hover:text-emerald-200 font-medium flex items-center gap-1.5 shrink-0 transition-colors"
        >
          <span>📱</span>
          <span>Build Android APK</span>
        </button>
      </div>

      {/* 4. MAIN BROWSER VIEWPORT */}
      <div className="flex-1 relative overflow-hidden bg-slate-950">
        
        {/* Render the Active Sandboxed Page */}
        <SandboxPages
          tab={activeTab}
          allTabs={tabs}
          activeTask={activeTask}
          onOpenVpnModal={() => setShowVpnModal(true)}
          onOpenAntiDetectModal={() => setShowAntiDetectModal(true)}
          onOpenExtensionsModal={() => setShowExtensionModal(true)}
          onOpenBotDrawer={() => setShowBotDrawer(true)}
          onOpenScriptEditor={(taskToEdit) => setEditingScriptTask(taskToEdit || activeTask)}
          onNavigateTab={handleNavigate}
        />

        {/* Global Toast Notification */}
        {toastMessage && (
          <div className="absolute bottom-6 left-6 z-50 px-4 py-2 bg-slate-900 border border-cyan-500/50 rounded-lg shadow-xl text-xs font-mono text-cyan-200 flex items-center gap-2 animate-in fade-in slide-in-from-bottom-2">
            <Sparkles className="w-3.5 h-3.5 text-cyan-400" />
            <span>{toastMessage}</span>
          </div>
        )}

      </div>

      {/* 5. MODALS AND SIDEBAR DRAWERS */}
      {showVpnModal && (
        <PerTabVpnModal
          tab={activeTab}
          onUpdateVpn={handleUpdateTabVpn}
          onClose={() => setShowVpnModal(false)}
        />
      )}

      {showAntiDetectModal && (
        <AntiDetectModal
          profile={activeTab.antiDetect}
          onUpdateProfile={handleUpdateAntiDetect}
          onClose={() => setShowAntiDetectModal(false)}
          onOpenAuditTab={() => handleNavigate('aegis://fingerprint-audit')}
        />
      )}

      {showExtensionModal && (
        <ExtensionManagerModal
          extensions={extensions}
          onToggleExtension={handleToggleExtension}
          onAddExtension={handleAddExtension}
          onDeleteExtension={handleDeleteExtension}
          onRunExtensionInTab={handleRunExtensionInTab}
          onClose={() => setShowExtensionModal(false)}
        />
      )}

      {showBotDrawer && (
        <AutomationBotDrawer
          tasks={tasks}
          activeTaskId={activeTaskId}
          onSelectTask={setActiveTaskId}
          onUpdateTask={handleUpdateTask}
          onAddNewTask={handleAddNewTask}
          onOpenScriptEditor={(taskToEdit) => setEditingScriptTask(taskToEdit || null)}
          onClose={() => setShowBotDrawer(false)}
          onMinimizeApp={() => setIsAppMinimized(true)}
          currentTabUrl={activeTab.url}
        />
      )}

      {editingScriptTask !== undefined && (
        <AutomationScriptEditorModal
          task={editingScriptTask}
          currentTabUrl={activeTab.url}
          onSaveTask={handleSaveScriptTask}
          onDeleteTask={handleDeleteScriptTask}
          onClose={() => setEditingScriptTask(undefined)}
        />
      )}

      {showApkModal && (
        <ApkBuilderModal
          onClose={() => setShowApkModal(false)}
        />
      )}

    </div>
  );
};
