import React from 'react';
import { BrowserTab, AutomationBotTask } from '../../types/browser';
import { VPN_SERVERS } from '../../data/vpnServers';
import { Maximize2, Bot, Pause, Play, Shield, Globe, Power } from 'lucide-react';
import { automationEngine } from '../../utils/automationEngine';

interface MinimizedTaskbarWidgetProps {
  activeTab: BrowserTab;
  activeTask: AutomationBotTask;
  onRestore: () => void;
  onUpdateTask: (task: AutomationBotTask) => void;
}

export const MinimizedTaskbarWidget: React.FC<MinimizedTaskbarWidgetProps> = ({
  activeTab,
  activeTask,
  onRestore,
  onUpdateTask,
}) => {
  const currentServer = VPN_SERVERS.find(s => s.id === activeTab.vpn.serverId) || VPN_SERVERS[0];
  const isBotRunning = activeTask.status === 'running';

  const handleToggleBot = () => {
    if (isBotRunning) {
      automationEngine.pauseTask(activeTask);
    } else {
      automationEngine.startTask(activeTask);
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-slate-950/90 backdrop-blur-md flex flex-col justify-end p-6 select-none animate-in fade-in duration-200">
      
      {/* Background Desktop Aesthetic */}
      <div className="absolute inset-0 flex flex-col items-center justify-center pointer-events-none opacity-40">
        <div className="w-20 h-20 rounded-2xl bg-cyan-500/10 border border-cyan-500/20 flex items-center justify-center text-cyan-400 mb-3">
          <Shield className="w-10 h-10" />
        </div>
        <h2 className="text-xl font-bold tracking-tight text-slate-200">Aegis Workstation Desktop</h2>
        <p className="text-xs text-slate-400 mt-1">Application is minimized. Background automation bot is running.</p>
      </div>

      {/* Floating Minimized Taskbar Dock */}
      <div className="relative mx-auto w-full max-w-4xl bg-slate-900/95 border border-slate-700/80 rounded-2xl shadow-2xl p-4 flex flex-wrap items-center justify-between gap-4 backdrop-blur-xl">
        
        {/* Left: App Identity & Active Tab */}
        <div className="flex items-center gap-3">
          <div className="relative">
            <div className="p-2.5 rounded-xl bg-cyan-600 text-white shadow-lg shadow-cyan-900/50">
              <Shield className="w-5 h-5" />
            </div>
            {isBotRunning && (
              <span className="absolute -top-1 -right-1 w-3 h-3 bg-emerald-400 rounded-full border-2 border-slate-900 animate-ping" />
            )}
          </div>
          <div>
            <div className="flex items-center gap-2">
              <span className="font-semibold text-sm text-slate-100">Aegis Browser (Minimized)</span>
              <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-slate-800 text-slate-300 border border-slate-700">
                BACKGROUND ACTIVE
              </span>
            </div>
            <div className="text-xs text-slate-400 flex items-center gap-2 mt-0.5">
              <span className="truncate max-w-[220px] text-slate-300 font-medium">{activeTab.title}</span>
              <span>·</span>
              <span className="font-mono text-[11px] text-slate-500">{activeTab.url}</span>
            </div>
          </div>
        </div>

        {/* Center: Live Automation Bot Ticker */}
        <div className="flex items-center gap-3 px-4 py-2 bg-slate-950/80 rounded-xl border border-slate-800">
          <div className={`p-1.5 rounded-lg ${isBotRunning ? 'bg-emerald-500/10 text-emerald-400' : 'bg-slate-800 text-slate-400'}`}>
            <Bot className="w-4 h-4" />
          </div>
          <div className="text-xs">
            <div className="flex items-center gap-2">
              <span className="font-medium text-slate-200">Bot: {activeTask.title.substring(0, 22)}...</span>
              <span className={`text-[10px] font-mono font-semibold ${isBotRunning ? 'text-emerald-400 animate-pulse' : 'text-slate-500'}`}>
                {isBotRunning ? 'CLICKING IN BACKGROUND' : 'PAUSED'}
              </span>
            </div>
            <div className="text-[11px] font-mono text-slate-400 flex items-center gap-3 mt-0.5">
              <span>Clicks: <strong className="text-cyan-400 tabular-nums">{activeTask.totalClicks}</strong></span>
              <span>·</span>
              <span>Cycles: <strong className="text-emerald-400 tabular-nums">{activeTask.executionCount}</strong></span>
            </div>
          </div>

          <button
            onClick={handleToggleBot}
            className={`p-1.5 rounded-lg text-xs font-semibold transition-colors ml-1 ${
              isBotRunning 
                ? 'bg-amber-600 hover:bg-amber-500 text-white' 
                : 'bg-emerald-600 hover:bg-emerald-500 text-white'
            }`}
          >
            {isBotRunning ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
          </button>
        </div>

        {/* Right: VPN & Anti-Detect Indicators + Restore Button */}
        <div className="flex items-center gap-3">
          
          {/* Per-Tab VPN Pill */}
          <div className="hidden sm:flex items-center gap-2 px-3 py-1.5 rounded-lg bg-slate-950/60 border border-slate-800 text-xs">
            <span className="text-base">{currentServer.flag}</span>
            <div className="text-left font-mono text-[11px]">
              <div className="text-slate-300 font-medium leading-none">{currentServer.country}</div>
              <div className="text-[10px] text-slate-500 mt-0.5">{activeTab.vpn.enabled ? 'VPN On' : 'VPN Off'}</div>
            </div>
          </div>

          {/* Anti-Detect Pill */}
          <div className="hidden md:flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-slate-950/60 border border-slate-800 text-xs text-indigo-300 font-mono text-[11px]">
            <Shield className="w-3.5 h-3.5 text-indigo-400" />
            <span>ID Cloaked</span>
          </div>

          {/* Restore Window Button */}
          <button
            onClick={onRestore}
            className="px-4 py-2 bg-cyan-600 hover:bg-cyan-500 text-white text-xs font-semibold rounded-lg flex items-center gap-2 shadow-sm transition-all"
          >
            <Maximize2 className="w-3.5 h-3.5" />
            Restore Browser
          </button>
        </div>

      </div>
    </div>
  );
};
