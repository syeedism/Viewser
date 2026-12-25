import React, { useState, useEffect, useRef } from 'react';
import { BrowserTab, AutomationBotTask } from '../../types/browser';
import { VPN_SERVERS } from '../../data/vpnServers';
import { 
  computeCanvasFingerprint, computeWebGLFingerprint, computeAudioFingerprint 
} from '../../utils/fingerprintEngine';
import { 
  Shield, Fingerprint, Globe, Cpu, CheckCircle2, AlertCircle, 
  Layers, Volume2, RefreshCw, Send, Sparkles, TrendingUp, DollarSign, 
  ExternalLink, MousePointer, ShieldCheck, Zap, Edit3
} from 'lucide-react';

interface SandboxPagesProps {
  tab: BrowserTab;
  allTabs: BrowserTab[];
  activeTask: AutomationBotTask;
  onOpenVpnModal: () => void;
  onOpenAntiDetectModal: () => void;
  onOpenExtensionsModal: () => void;
  onOpenBotDrawer: () => void;
  onOpenScriptEditor: (task?: AutomationBotTask) => void;
  onNavigateTab: (url: string) => void;
}

export const SandboxPages: React.FC<SandboxPagesProps> = ({
  tab,
  allTabs,
  activeTask,
  onOpenVpnModal,
  onOpenAntiDetectModal,
  onOpenExtensionsModal,
  onOpenBotDrawer,
  onOpenScriptEditor,
  onNavigateTab,
}) => {
  // Playground state for aegis://test-sandbox
  const [clickCount, setClickCount] = useState(0);
  const [lastClickedTime, setLastClickedTime] = useState<string | null>(null);
  const [leadName, setLeadName] = useState('');
  const [leadEmail, setLeadEmail] = useState('');
  const [agreeTerms, setAgreeTerms] = useState(false);
  const [submissions, setSubmissions] = useState<Array<{ name: string; email: string; time: string }>>([
    { name: 'Initial Sandbox User', email: 'user@aegis.dev', time: '10:00:00 AM' }
  ]);

  // Crypto ticker live simulation
  const [cryptoPrice, setCryptoPrice] = useState(64250.80);
  const [cryptoDelta, setCryptoDelta] = useState('+2.4%');

  // Canvas Fingerprint live probe
  const [canvasHash, setCanvasHash] = useState('0x00000000');
  const [webglInfo, setWebglInfo] = useState({ vendor: '', renderer: '', hash: '' });
  const [audioInfo, setAudioInfo] = useState({ frequencySum: 0, hash: '' });
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  // Update canvas & fingerprint diagnostics when tab or anti-detect changes
  useEffect(() => {
    const canvasRes = computeCanvasFingerprint(tab.antiDetect);
    setCanvasHash(canvasRes.hash);

    const webglRes = computeWebGLFingerprint(tab.antiDetect);
    setWebglInfo(webglRes);

    const audioRes = computeAudioFingerprint(tab.antiDetect);
    setAudioInfo(audioRes);

    // Draw on the visible canvas
    if (canvasRef.current) {
      const ctx = canvasRef.current.getContext('2d');
      if (ctx) {
        ctx.clearRect(0, 0, canvasRef.current.width, canvasRef.current.height);
        ctx.fillStyle = '#0f172a';
        ctx.fillRect(0, 0, canvasRef.current.width, canvasRef.current.height);
        
        ctx.fillStyle = '#38bdf8';
        ctx.font = '13px monospace';
        ctx.fillText('Aegis Shield Canvas Probe', 10, 22);

        ctx.fillStyle = '#f43f5e';
        ctx.fillRect(10, 32, 45, 12);
        ctx.fillStyle = '#10b981';
        ctx.fillRect(60, 32, 45, 12);
        ctx.fillStyle = '#a855f7';
        ctx.fillRect(110, 32, 45, 12);

        if (tab.antiDetect.enabled && tab.antiDetect.canvasNoise) {
          ctx.fillStyle = '#e2e8f0';
          ctx.fillText(`Noise: ±${tab.antiDetect.canvasNoiseLevel}px [POISONED]`, 10, 60);
        } else {
          ctx.fillStyle = '#94a3b8';
          ctx.fillText('Unprotected Raw Canvas', 10, 60);
        }
      }
    }
  }, [tab.antiDetect, tab.url]);

  // Handle synthetic click events dispatched to document
  useEffect(() => {
    const handleBotClick = (e: Event) => {
      const customEvent = e as CustomEvent;
      if (customEvent.detail?.selector === '#target-click-box') {
        setClickCount(c => c + 1);
        setLastClickedTime(new Date().toLocaleTimeString());
      }
    };
    window.addEventListener('aegis:bot:click', handleBotClick);
    return () => window.removeEventListener('aegis:bot:click', handleBotClick);
  }, []);

  // Price fluctuation effect
  useEffect(() => {
    const interval = setInterval(() => {
      setCryptoPrice(prev => {
        const change = (Math.random() - 0.48) * 12.5;
        return Number((prev + change).toFixed(2));
      });
    }, 2500);
    return () => clearInterval(interval);
  }, []);

  const handleManualTargetClick = () => {
    setClickCount(c => c + 1);
    setLastClickedTime(new Date().toLocaleTimeString());
  };

  const handleFormSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!leadName || !leadEmail) return;
    setSubmissions([
      { name: leadName, email: leadEmail, time: new Date().toLocaleTimeString() },
      ...submissions.slice(0, 9)
    ]);
    setLeadName('');
    setLeadEmail('');
    setAgreeTerms(false);
  };

  const currentVpnServer = VPN_SERVERS.find(s => s.id === tab.vpn.serverId) || VPN_SERVERS[0];

  // Route 1: Target Sandbox & Automation Playground
  if (tab.url === 'aegis://test-sandbox' || tab.url.includes('test-sandbox')) {
    return (
      <div className="h-full overflow-y-auto bg-slate-950 p-6 space-y-6 select-text text-slate-100">
        
        {/* Top Hero Banner */}
        <div className="bg-slate-900 border border-slate-800 rounded-xl p-6 relative overflow-hidden">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
            <div>
              <div className="flex items-center gap-2">
                <span className="text-xs font-mono font-semibold text-cyan-400 bg-cyan-950/60 border border-cyan-500/30 px-2 py-0.5 rounded">
                  TARGET TEST ENVIRONMENT
                </span>
                <span className="text-xs text-slate-400">· Domain: aegis://test-sandbox</span>
              </div>
              <h1 className="text-xl font-bold text-slate-100 mt-2">
                Automation Bot & Anti-Detect Sandbox Target
              </h1>
              <p className="text-xs text-slate-400 mt-1 max-w-2xl">
                This live target page demonstrates automated button clicking, form auto-submitting, 
                and anti-detect canvas/device ID cloaking. All elements below are wired for the bot.
              </p>
            </div>

            <div className="flex items-center gap-2 shrink-0">
              <button
                onClick={() => onOpenScriptEditor(activeTask)}
                className="px-3.5 py-2 bg-slate-800 hover:bg-slate-700 text-cyan-300 rounded-lg text-xs font-semibold flex items-center gap-1.5 border border-slate-700 transition-all shadow-sm"
                title="Open dedicated modal to edit sequences of clicks and tasks"
              >
                <Edit3 className="w-3.5 h-3.5 text-cyan-400" />
                Edit Bot Script
              </button>
              <button
                onClick={onOpenBotDrawer}
                className="px-4 py-2 bg-emerald-600 hover:bg-emerald-500 text-white rounded-lg text-xs font-semibold flex items-center gap-2 shadow-sm transition-all"
              >
                <Zap className="w-3.5 h-3.5 fill-current" />
                Launch Automation Bot
              </button>
              <button
                onClick={onOpenAntiDetectModal}
                className="px-4 py-2 bg-slate-800 hover:bg-slate-700 text-slate-200 rounded-lg text-xs font-semibold flex items-center gap-2 border border-slate-700 transition-all"
              >
                <Fingerprint className="w-3.5 h-3.5 text-indigo-400" />
                Configure Fingerprint
              </button>
            </div>
          </div>
        </div>

        {/* 2-Column Grid: Auto-Clicker Target + Automated Form */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">

          {/* Card 1: Interactive Target Clicker Box */}
          <div className="bg-slate-900/80 border border-slate-800 rounded-xl p-6 space-y-4">
            <div className="flex items-center justify-between">
              <div>
                <h3 className="text-sm font-semibold text-slate-100 flex items-center gap-2">
                  <MousePointer className="w-4 h-4 text-cyan-400" />
                  Auto-Clicker Primary Target
                </h3>
                <p className="text-xs text-slate-400 mt-0.5">Target selector: <code className="text-cyan-300 font-mono">#target-click-box</code></p>
              </div>
              <div className="text-right">
                <span className="text-[10px] uppercase tracking-wider text-slate-400 block">Total Registered</span>
                <span id="click-score-display" className="text-2xl font-bold font-mono text-cyan-400 tabular-nums">
                  {clickCount}
                </span>
              </div>
            </div>

            {/* The Target Click Box */}
            <div className="p-8 rounded-xl bg-slate-950 border border-slate-800 flex flex-col items-center justify-center text-center space-y-3">
              <button
                id="target-click-box"
                onClick={handleManualTargetClick}
                className="w-full max-w-sm py-5 px-6 rounded-xl bg-gradient-to-r from-cyan-600 to-blue-600 hover:from-cyan-500 hover:to-blue-500 text-white font-bold text-base shadow-lg shadow-cyan-950/40 active:scale-95 transition-all cursor-pointer flex items-center justify-center gap-2"
              >
                <Sparkles className="w-5 h-5 text-cyan-200" />
                <span>Claim Target Reward & Click</span>
              </button>
              
              <div className="text-xs text-slate-400 flex items-center gap-3 font-mono mt-2">
                <span>Last Click: <strong className="text-slate-200">{lastClickedTime || 'None yet'}</strong></span>
                <span>·</span>
                <span>Bot Speed: <strong className="text-emerald-400">{activeTask.speedMultiplier}x</strong></span>
              </div>
            </div>

            <div className="text-xs text-slate-400 bg-slate-950/50 p-3 rounded-lg border border-slate-800/80">
              💡 <strong>Automation Note:</strong> Open the Automation Bot drawer and start the preloaded "Perpetual Auto-Clicker". It will click this button indefinitely, even if you minimize Aegis or switch tabs!
            </div>
          </div>

          {/* Card 2: Automated Form Auto-Filler Target */}
          <div className="bg-slate-900/80 border border-slate-800 rounded-xl p-6 space-y-4">
            <div className="flex items-center justify-between">
              <div>
                <h3 className="text-sm font-semibold text-slate-100 flex items-center gap-2">
                  <Send className="w-4 h-4 text-emerald-400" />
                  Automated Form Submitter Target
                </h3>
                <p className="text-xs text-slate-400 mt-0.5">Targets: <code className="text-emerald-300 font-mono">#input-user-name, #btn-submit-registration</code></p>
              </div>
              <span className="text-xs px-2 py-0.5 rounded bg-emerald-950/60 text-emerald-400 border border-emerald-500/30 font-mono">
                {submissions.length} Submissions
              </span>
            </div>

            <form onSubmit={handleFormSubmit} className="space-y-3">
              <div>
                <label className="block text-xs text-slate-400 mb-1">Full Name</label>
                <input
                  id="input-user-name"
                  type="text"
                  placeholder="e.g. John Doe"
                  value={leadName}
                  onChange={(e) => setLeadName(e.target.value)}
                  className="w-full bg-slate-950 border border-slate-800 rounded px-3 py-2 text-xs text-slate-200 focus:outline-none focus:border-cyan-500"
                />
              </div>

              <div>
                <label className="block text-xs text-slate-400 mb-1">Email Address</label>
                <input
                  id="input-user-email"
                  type="email"
                  placeholder="e.g. john@example.com"
                  value={leadEmail}
                  onChange={(e) => setLeadEmail(e.target.value)}
                  className="w-full bg-slate-950 border border-slate-800 rounded px-3 py-2 text-xs text-slate-200 focus:outline-none focus:border-cyan-500"
                />
              </div>

              <div className="flex items-center justify-between pt-1">
                <label className="flex items-center gap-2 text-xs text-slate-400 cursor-pointer">
                  <input
                    id="input-agree-terms"
                    type="checkbox"
                    checked={agreeTerms}
                    onChange={(e) => setAgreeTerms(e.target.checked)}
                    className="rounded border-slate-700 bg-slate-950 text-emerald-500 focus:ring-0"
                  />
                  <span>Agree to automated testing terms</span>
                </label>

                <button
                  id="btn-submit-registration"
                  type="submit"
                  className="px-4 py-2 bg-emerald-600 hover:bg-emerald-500 text-white rounded text-xs font-semibold transition-colors shadow-sm"
                >
                  Submit Form
                </button>
              </div>
            </form>

            {/* Recent Submissions List */}
            <div className="pt-2">
              <span className="text-[11px] font-semibold text-slate-400 uppercase tracking-wider block mb-1.5">
                Recent Submitted Entries
              </span>
              <div className="max-h-24 overflow-y-auto space-y-1 text-[11px] font-mono">
                {submissions.map((sub, idx) => (
                  <div key={idx} className="flex items-center justify-between p-1.5 rounded bg-slate-950/60 border border-slate-800 text-slate-300">
                    <span>{sub.name} &lt;{sub.email}&gt;</span>
                    <span className="text-slate-500">{sub.time}</span>
                  </div>
                ))}
              </div>
            </div>
          </div>

        </div>

        {/* Live Fingerprint & Hardware Identity Verification Card */}
        <div className="bg-slate-900/80 border border-slate-800 rounded-xl p-6 space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-slate-800 pb-3">
            <div>
              <h3 className="text-sm font-semibold text-slate-100 flex items-center gap-2">
                <Fingerprint className="w-4 h-4 text-indigo-400" />
                Live Fingerprint & Device ID Cloaker Test
              </h3>
              <p className="text-xs text-slate-400 mt-0.5">What websites inspect when this page requests your identity.</p>
            </div>

            <div className="flex items-center gap-3">
              <span className={`text-xs px-2.5 py-1 rounded font-mono font-medium ${
                tab.antiDetect.enabled
                  ? 'bg-emerald-500/20 text-emerald-400 border border-emerald-500/30'
                  : 'bg-red-500/20 text-red-400 border border-red-500/30'
              }`}>
                {tab.antiDetect.enabled ? '100% CLOAKED (Anti-Detect Active)' : 'UNMASKED (Raw Hardware)'}
              </span>
              <button
                onClick={() => onNavigateTab('aegis://fingerprint-audit')}
                className="text-xs text-cyan-400 hover:text-cyan-300 font-medium flex items-center gap-1"
              >
                Full Diagnostic Audit →
              </button>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-4 gap-4 text-xs font-mono">
            
            {/* Device ID */}
            <div className="p-3 bg-slate-950/70 rounded-lg border border-slate-800 space-y-1">
              <div className="text-[10px] text-slate-400 uppercase tracking-wider font-sans">Virtual Device ID</div>
              <div className="text-cyan-300 font-semibold truncate">{tab.antiDetect.deviceId}</div>
              <div className="text-[10px] text-slate-500">Persistent machine UUID</div>
            </div>

            {/* Canvas Hash */}
            <div className="p-3 bg-slate-950/70 rounded-lg border border-slate-800 space-y-1">
              <div className="text-[10px] text-slate-400 uppercase tracking-wider font-sans">Canvas Fingerprint Hash</div>
              <div className="text-pink-300 font-semibold">{canvasHash}</div>
              <div className="text-[10px] text-slate-500">
                {tab.antiDetect.canvasNoise ? 'Scrambled with sub-pixel noise' : 'Unprotected'}
              </div>
            </div>

            {/* WebGL Mask */}
            <div className="p-3 bg-slate-950/70 rounded-lg border border-slate-800 space-y-1">
              <div className="text-[10px] text-slate-400 uppercase tracking-wider font-sans">GPU / WebGL Vendor</div>
              <div className="text-emerald-300 font-semibold truncate">{webglInfo.renderer}</div>
              <div className="text-[10px] text-slate-500">Hardware masking active</div>
            </div>

            {/* AudioContext Jitter */}
            <div className="p-3 bg-slate-950/70 rounded-lg border border-slate-800 space-y-1">
              <div className="text-[10px] text-slate-400 uppercase tracking-wider font-sans">AudioContext Frequency</div>
              <div className="text-amber-300 font-semibold">{audioInfo.frequencySum.toFixed(6)} Hz</div>
              <div className="text-[10px] text-slate-500">{audioInfo.hash}</div>
            </div>

          </div>

          {/* Visual Canvas Render Probe */}
          <div className="flex flex-col sm:flex-row items-center justify-between gap-4 p-3 bg-slate-950 rounded-lg border border-slate-800/80">
            <div className="flex items-center gap-4">
              <canvas ref={canvasRef} width={240} height={70} className="rounded border border-slate-800 bg-slate-900 shrink-0" />
              <div className="text-xs text-slate-400">
                <div className="font-semibold text-slate-200">HTML5 Canvas Target Render Buffer</div>
                <div className="text-[11px] text-slate-500 mt-0.5">
                  The canvas above is rendered in memory. If Canvas Noise is enabled, anti-detect injects mathematical entropy into each color channel.
                </div>
              </div>
            </div>

            <button
              onClick={onOpenAntiDetectModal}
              className="px-3 py-1.5 bg-slate-800 hover:bg-slate-700 text-slate-300 rounded text-xs whitespace-nowrap transition-colors"
            >
              Modify Cloak Profile
            </button>
          </div>
        </div>

      </div>
    );
  }

  // Route 2: aegis://fingerprint-audit
  if (tab.url === 'aegis://fingerprint-audit') {
    return (
      <div className="h-full overflow-y-auto bg-slate-950 p-6 space-y-6 select-text text-slate-100">
        <div className="flex items-center justify-between border-b border-slate-800 pb-4">
          <div>
            <div className="flex items-center gap-2">
              <Fingerprint className="w-5 h-5 text-indigo-400" />
              <h1 className="text-lg font-bold text-slate-100">Anti-Detect & Device ID Diagnostic Audit</h1>
            </div>
            <p className="text-xs text-slate-400 mt-1">Full-spectrum diagnostic of all browser fingerprinting vectors and hardware telemetry.</p>
          </div>

          <button
            onClick={onOpenAntiDetectModal}
            className="px-4 py-2 bg-indigo-600 hover:bg-indigo-500 text-white rounded-lg text-xs font-semibold shadow-sm transition-all"
          >
            Adjust Cloaking Settings
          </button>
        </div>

        {/* Shield Status Gauge */}
        <div className="p-6 rounded-xl bg-gradient-to-r from-indigo-950/40 via-slate-900 to-slate-900 border border-indigo-500/30 flex flex-col md:flex-row items-center justify-between gap-6">
          <div className="flex items-center gap-4">
            <div className="w-16 h-16 rounded-2xl bg-indigo-500/10 border border-indigo-500/20 flex items-center justify-center text-indigo-400 text-2xl font-bold">
              100%
            </div>
            <div>
              <div className="flex items-center gap-2">
                <span className="text-base font-bold text-slate-100">High-Entropy Privacy Shield Rating</span>
                <span className="text-xs bg-emerald-500/20 text-emerald-400 px-2 py-0.5 rounded font-mono font-medium">PASS</span>
              </div>
              <p className="text-xs text-slate-400 mt-1">
                Your device hardware ID, Canvas signature, WebGL context, and AudioContext hash are completely decoupled from your physical hardware.
              </p>
            </div>
          </div>

          <div className="flex items-center gap-3 font-mono text-xs text-slate-400 shrink-0">
            <span>Machine UUID: <strong className="text-cyan-400">{tab.antiDetect.deviceId}</strong></span>
          </div>
        </div>

        {/* Detailed Audit Table */}
        <div className="border border-slate-800 rounded-xl overflow-hidden bg-slate-900/50">
          <table className="w-full text-xs text-left">
            <thead className="bg-slate-950/80 border-b border-slate-800 text-slate-400 uppercase text-[10px] tracking-wider font-semibold">
              <tr>
                <th className="px-4 py-3">Tracking Vector</th>
                <th className="px-4 py-3">Physical Machine State</th>
                <th className="px-4 py-3">Cloaked Identity (Presented to Web)</th>
                <th className="px-4 py-3 text-right">Protection Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800/60 font-mono text-slate-300">
              <tr>
                <td className="px-4 py-3 font-medium text-slate-200 font-sans flex items-center gap-2">
                  <Cpu className="w-3.5 h-3.5 text-indigo-400" />
                  Device ID & Machine UUID
                </td>
                <td className="px-4 py-3 text-slate-500">Physical Motherboard UUID</td>
                <td className="px-4 py-3 text-cyan-300">{tab.antiDetect.deviceId}</td>
                <td className="px-4 py-3 text-right text-emerald-400 font-semibold font-sans">CLOAKED</td>
              </tr>
              <tr>
                <td className="px-4 py-3 font-medium text-slate-200 font-sans flex items-center gap-2">
                  <Layers className="w-3.5 h-3.5 text-pink-400" />
                  HTML5 Canvas Hash
                </td>
                <td className="px-4 py-3 text-slate-500">Fixed OS Antialiasing Hash</td>
                <td className="px-4 py-3 text-pink-300">{canvasHash} (Scrambled ±{tab.antiDetect.canvasNoiseLevel}px)</td>
                <td className="px-4 py-3 text-right text-emerald-400 font-semibold font-sans">POISONED</td>
              </tr>
              <tr>
                <td className="px-4 py-3 font-medium text-slate-200 font-sans flex items-center gap-2">
                  <Globe className="w-3.5 h-3.5 text-cyan-400" />
                  WebGL GPU Renderer
                </td>
                <td className="px-4 py-3 text-slate-500">Real GPU Driver String</td>
                <td className="px-4 py-3 text-emerald-300 truncate max-w-xs">{webglInfo.renderer}</td>
                <td className="px-4 py-3 text-right text-emerald-400 font-semibold font-sans">SPOOFED</td>
              </tr>
              <tr>
                <td className="px-4 py-3 font-medium text-slate-200 font-sans flex items-center gap-2">
                  <Volume2 className="w-3.5 h-3.5 text-amber-400" />
                  AudioContext Acoustic Jitter
                </td>
                <td className="px-4 py-3 text-slate-500">Fixed Soundcard Resonator</td>
                <td className="px-4 py-3 text-amber-300">{audioInfo.frequencySum.toFixed(6)} Hz ({audioInfo.hash})</td>
                <td className="px-4 py-3 text-right text-emerald-400 font-semibold font-sans">JITTERED</td>
              </tr>
              <tr>
                <td className="px-4 py-3 font-medium text-slate-200 font-sans flex items-center gap-2">
                  <ShieldCheck className="w-3.5 h-3.5 text-blue-400" />
                  WebRTC Local IP Leak
                </td>
                <td className="px-4 py-3 text-slate-500">Private LAN IP (192.168.x.x)</td>
                <td className="px-4 py-3 text-blue-300">STUN/ICE Discovery Blocked</td>
                <td className="px-4 py-3 text-right text-emerald-400 font-semibold font-sans">SHIELDED</td>
              </tr>
              <tr>
                <td className="px-4 py-3 font-medium text-slate-200 font-sans flex items-center gap-2">
                  <Cpu className="w-3.5 h-3.5 text-purple-400" />
                  Hardware Concurrency & RAM
                </td>
                <td className="px-4 py-3 text-slate-500">Physical Core Count</td>
                <td className="px-4 py-3 text-purple-300">{tab.antiDetect.hardwareConcurrency} Cores · {tab.antiDetect.deviceMemory} GB RAM</td>
                <td className="px-4 py-3 text-right text-emerald-400 font-semibold font-sans">NORMALIZED</td>
              </tr>
            </tbody>
          </table>
        </div>
      </div>
    );
  }

  // Route 3: aegis://vpn-matrix
  if (tab.url === 'aegis://vpn-matrix') {
    return (
      <div className="h-full overflow-y-auto bg-slate-950 p-6 space-y-6 select-text text-slate-100">
        <div className="flex items-center justify-between border-b border-slate-800 pb-4">
          <div>
            <div className="flex items-center gap-2">
              <Globe className="w-5 h-5 text-cyan-400" />
              <h1 className="text-lg font-bold text-slate-100">Per-Tab Multi-VPN Routing Matrix</h1>
            </div>
            <p className="text-xs text-slate-400 mt-1">
              Facility 3 in action: Every open tab runs on its own isolated encrypted VPN tunnel and unique IP address.
            </p>
          </div>

          <button
            onClick={onOpenVpnModal}
            className="px-4 py-2 bg-cyan-600 hover:bg-cyan-500 text-white rounded-lg text-xs font-semibold shadow-sm transition-all"
          >
            Configure Tab VPN
          </button>
        </div>

        {/* Open Tabs Matrix Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {allTabs.map((t) => {
            const srv = VPN_SERVERS.find(s => s.id === t.vpn.serverId) || VPN_SERVERS[0];
            const isCurrent = t.id === tab.id;
            return (
              <div
                key={t.id}
                className={`p-4 rounded-xl border transition-all ${
                  isCurrent
                    ? 'bg-slate-900 border-cyan-500/50 ring-1 ring-cyan-500/30'
                    : 'bg-slate-900/60 border-slate-800'
                }`}
              >
                <div className="flex items-center justify-between mb-3">
                  <div className="flex items-center gap-2 truncate">
                    <span className="text-2xl">{srv.flag}</span>
                    <div className="truncate">
                      <div className="font-semibold text-xs text-slate-200 truncate">{t.title}</div>
                      <div className="text-[11px] font-mono text-slate-500 truncate">{t.url}</div>
                    </div>
                  </div>
                  {isCurrent && (
                    <span className="text-[10px] px-1.5 py-0.5 rounded bg-cyan-950 text-cyan-400 border border-cyan-500/30 font-mono">
                      ACTIVE
                    </span>
                  )}
                </div>

                <div className="p-2.5 rounded bg-slate-950 border border-slate-800/80 font-mono text-[11px] space-y-1 text-slate-400">
                  <div className="flex justify-between">
                    <span>Tunnel Server:</span>
                    <strong className="text-slate-200">{srv.country}</strong>
                  </div>
                  <div className="flex justify-between">
                    <span>Virtual IP:</span>
                    <strong className="text-cyan-400">{t.vpn.enabled ? t.vpn.ip : 'Disabled'}</strong>
                  </div>
                  <div className="flex justify-between">
                    <span>Protocol:</span>
                    <span className="text-purple-400">{t.vpn.protocol}</span>
                  </div>
                  <div className="flex justify-between">
                    <span>Latency:</span>
                    <span className="text-emerald-400">{srv.pingMs}ms</span>
                  </div>
                </div>

                <div className="mt-3 flex items-center justify-between text-xs">
                  <span className={`text-[11px] font-medium ${t.vpn.enabled ? 'text-emerald-400' : 'text-slate-500'}`}>
                    ● {t.vpn.enabled ? 'VPN Connected' : 'VPN Inactive'}
                  </span>
                  <button
                    onClick={onOpenVpnModal}
                    className="text-cyan-400 hover:text-cyan-300 font-medium text-[11px]"
                  >
                    Change Node →
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    );
  }

  // Route 4: Live Crypto Terminal
  if (tab.url.includes('crypto-market')) {
    return (
      <div className="h-full overflow-y-auto bg-slate-950 p-6 space-y-6 select-text text-slate-100">
        <div className="flex items-center justify-between border-b border-slate-800 pb-4">
          <div className="flex items-center gap-3">
            <div className="p-2 rounded-lg bg-emerald-500/10 text-emerald-400 border border-emerald-500/20">
              <TrendingUp className="w-5 h-5" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h1 className="text-base font-bold text-slate-100">CryptoLive Quantitative Exchange</h1>
                <span className="text-xs bg-emerald-500/20 text-emerald-400 px-2 py-0.5 rounded font-mono">LIVE FEED</span>
              </div>
              <p className="text-xs text-slate-400 mt-0.5">High-frequency market prices for automation bot price alert probers.</p>
            </div>
          </div>

          <button
            onClick={onOpenBotDrawer}
            className="px-3.5 py-2 bg-emerald-600 hover:bg-emerald-500 text-white rounded text-xs font-semibold flex items-center gap-1.5"
          >
            <Zap className="w-3.5 h-3.5 fill-current" />
            Hook Price Watcher Bot
          </button>
        </div>

        {/* Ticker Display Target */}
        <div className="p-6 rounded-xl bg-slate-900 border border-slate-800 flex items-center justify-between">
          <div>
            <span className="text-xs font-semibold text-slate-400 uppercase tracking-wider block">BTC / USD Spot</span>
            <div id="live-asset-price" className="text-3xl font-bold font-mono text-cyan-400 mt-1 tabular-nums">
              ${cryptoPrice.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
            </div>
            <div className="text-xs text-emerald-400 font-mono mt-1">{cryptoDelta} 24h Volatility</div>
          </div>

          <div className="text-right text-xs font-mono text-slate-400 space-y-1">
            <div>Target ID: <code className="text-cyan-300">#live-asset-price</code></div>
            <div>Order Book: <span className="text-emerald-400">8,412.50 Filled</span></div>
            <div>Liquidity: <span className="text-slate-300">$142.8M Tier 1</span></div>
          </div>
        </div>
      </div>
    );
  }

  // Route 5: Simulated Tech News
  if (tab.url.includes('ycombinator') || tab.url.includes('news')) {
    return (
      <div className="h-full overflow-y-auto bg-slate-950 p-6 space-y-4 select-text text-slate-100">
        <div className="bg-[#ff6600]/10 border border-[#ff6600]/30 rounded-lg p-3 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <span className="w-5 h-5 bg-[#ff6600] text-black font-bold flex items-center justify-center text-xs rounded">Y</span>
            <span className="font-bold text-sm text-[#ff6600]">Hacker News (Simulated Automation Target)</span>
          </div>
          <span className="text-xs text-slate-400 font-mono">Target: Infinite Scroller & Upvote Bot</span>
        </div>

        <div className="space-y-3 font-mono text-xs">
          {[
            { id: '1', title: 'Aegis: Next-Gen Privacy Browser with Per-Tab Dedicated VPN', points: 412, author: 'cyber_sec', time: '2 hours ago' },
            { id: '2', title: 'Why Canvas Fingerprinting Fails Against Deterministic Sub-pixel Noise', points: 289, author: 'crypto_dev', time: '4 hours ago' },
            { id: '3', title: 'Automating Headless Workflows in the Background Without Window Focus', points: 195, author: 'bot_architect', time: '6 hours ago' },
            { id: '4', title: 'Zero-Knowledge Multi-Hop Circuits: Performance Benchmarks in 2026', points: 341, author: 'tor_advocate', time: '8 hours ago' },
            { id: '5', title: 'WebExtensions Manifest v3: Injecting Dynamic Content Scripts', points: 154, author: 'ext_developer', time: '9 hours ago' },
          ].map((item, idx) => (
            <div key={item.id} className="p-3 rounded bg-slate-900 border border-slate-800/80 flex items-start gap-3">
              <span className="text-slate-500 w-4">{idx + 1}.</span>
              <button
                id={`upvote-btn-${item.id}`}
                onClick={() => setClickCount(c => c + 1)}
                className="p-1 rounded hover:bg-slate-800 text-slate-400 hover:text-emerald-400 cursor-pointer"
                title="Upvote target for bot"
              >
                ▲
              </button>
              <div>
                <a href="#item" className="text-slate-200 hover:text-cyan-400 font-medium font-sans text-sm">
                  {item.title}
                </a>
                <div className="text-[11px] text-slate-500 mt-1">
                  {item.points} points by {item.author} {item.time} · 68 comments
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>
    );
  }

  // Fallback: Real Web Frame / Reader
  return (
    <div className="h-full flex flex-col bg-slate-950">
      <div className="p-3 bg-slate-900 border-b border-slate-800 flex items-center justify-between text-xs">
        <div className="flex items-center gap-2">
          <Globe className="w-4 h-4 text-cyan-400" />
          <span className="font-mono text-slate-300 truncate max-w-md">{tab.url}</span>
        </div>
        <div className="flex items-center gap-3 text-slate-400">
          <span>VPN: <strong className="text-emerald-400">{currentVpnServer.country}</strong></span>
          <span>·</span>
          <span>Shield: <strong className="text-indigo-400">Active</strong></span>
        </div>
      </div>

      <div className="flex-1 p-6 flex flex-col items-center justify-center text-center">
        <div className="w-16 h-16 rounded-2xl bg-cyan-500/10 border border-cyan-500/20 flex items-center justify-center text-cyan-400 mb-4">
          <ShieldCheck className="w-8 h-8" />
        </div>
        <h2 className="text-lg font-bold text-slate-100">Protected Navigation Frame</h2>
        <p className="text-xs text-slate-400 max-w-md mt-1">
          Navigated to <code className="text-cyan-300 font-mono">{tab.url}</code> via {currentVpnServer.country} VPN relay.
        </p>

        <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
          <button
            onClick={() => onNavigateTab('aegis://test-sandbox')}
            className="px-4 py-2 bg-cyan-600 hover:bg-cyan-500 text-white rounded-lg text-xs font-semibold shadow-sm transition-all"
          >
            Open Live Sandbox Playground
          </button>
          <button
            onClick={() => onNavigateTab('aegis://fingerprint-audit')}
            className="px-4 py-2 bg-slate-800 hover:bg-slate-700 text-slate-200 rounded-lg text-xs font-semibold border border-slate-700 transition-all"
          >
            Audit Fingerprint & Device ID
          </button>
        </div>
      </div>
    </div>
  );
};
