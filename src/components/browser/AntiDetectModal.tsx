import React, { useState } from 'react';
import { AntiDetectProfile } from '../../types/browser';
import { generateRandomDeviceId, USER_AGENT_PRESETS } from '../../utils/fingerprintEngine';
import { copyToClipboard } from '../../utils/clipboard';
import { Fingerprint, Cpu, Shield, RefreshCw, EyeOff, Layers, Volume2, Monitor, X, Check, Lock } from 'lucide-react';

interface AntiDetectModalProps {
  profile: AntiDetectProfile;
  onUpdateProfile: (updates: Partial<AntiDetectProfile>) => void;
  onClose: () => void;
  onOpenAuditTab?: () => void;
}

export const AntiDetectModal: React.FC<AntiDetectModalProps> = ({
  profile,
  onUpdateProfile,
  onClose,
  onOpenAuditTab,
}) => {
  const [copied, setCopied] = useState(false);

  const handleCopyDeviceId = async () => {
    await copyToClipboard(profile.deviceId);
    setCopied(true);
    setTimeout(() => setCopied(false), 1500);
  };

  const handleRegenerateDeviceId = () => {
    const newId = generateRandomDeviceId();
    onUpdateProfile({ deviceId: newId });
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 backdrop-blur-sm p-4">
      <div className="relative w-full max-w-2xl bg-slate-900 border border-slate-800 rounded-xl shadow-2xl overflow-hidden flex flex-col max-h-[90vh]">
        
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-slate-800 bg-slate-950/80">
          <div className="flex items-center gap-3">
            <div className="p-2 rounded-lg bg-indigo-500/10 text-indigo-400 border border-indigo-500/20">
              <Fingerprint className="w-5 h-5" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h3 className="text-base font-semibold text-slate-100">Anti-Detect & Fingerprint Cloaker</h3>
                <span className="text-xs px-2 py-0.5 rounded font-mono font-medium bg-emerald-500/20 text-emerald-400 border border-emerald-500/30">
                  {profile.enabled ? 'SHIELD ACTIVE' : 'UNMASKED'}
                </span>
              </div>
              <p className="text-xs text-slate-400">Neutralizes Canvas, WebGL, AudioContext, and Hardware ID tracking across all websites.</p>
            </div>
          </div>
          <button 
            onClick={onClose}
            className="p-1.5 text-slate-400 hover:text-slate-100 hover:bg-slate-800 rounded-lg transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Content Body */}
        <div className="flex-1 overflow-y-auto p-6 space-y-6">

          {/* Master Shield Toggle */}
          <div className="flex items-center justify-between bg-slate-950/70 p-4 rounded-lg border border-slate-800">
            <div>
              <div className="text-sm font-semibold text-slate-200">Global Anti-Fingerprinting Shield</div>
              <div className="text-xs text-slate-400 mt-0.5">Scrambles all entropy markers used by online tracking databases.</div>
            </div>
            <button
              onClick={() => onUpdateProfile({ enabled: !profile.enabled })}
              className={`px-4 py-2 rounded-lg text-xs font-semibold transition-all ${
                profile.enabled 
                  ? 'bg-indigo-600 hover:bg-indigo-500 text-white shadow-sm' 
                  : 'bg-slate-800 text-slate-400 hover:text-slate-200'
              }`}
            >
              {profile.enabled ? 'Enabled' : 'Disabled'}
            </button>
          </div>

          {/* Device ID / Machine Identifier Cloaking */}
          <div className="bg-slate-950/40 border border-slate-800 rounded-lg p-4 space-y-3">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold text-slate-300 uppercase tracking-wider flex items-center gap-1.5">
                <Cpu className="w-3.5 h-3.5 text-indigo-400" />
                Virtual Machine & Device ID Cloak
              </span>
              <button
                onClick={handleRegenerateDeviceId}
                className="text-xs text-indigo-400 hover:text-indigo-300 flex items-center gap-1 transition-colors"
              >
                <RefreshCw className="w-3 h-3" />
                Regenerate Random ID
              </button>
            </div>

            <div className="flex items-center gap-2">
              <input
                type="text"
                readOnly
                value={profile.deviceId}
                className="flex-1 bg-slate-900 border border-slate-800 rounded px-3 py-2 text-xs font-mono text-cyan-300 focus:outline-none"
              />
              <button
                onClick={handleCopyDeviceId}
                className="px-3 py-2 bg-slate-800 hover:bg-slate-700 text-slate-200 rounded text-xs transition-colors flex items-center gap-1"
              >
                {copied ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : 'Copy'}
              </button>
            </div>
            <p className="text-[11px] text-slate-500">
              Websites attempting to read system hardware IDs, MAC addresses, or native UUIDs will receive this persistent synthetic identifier.
            </p>
          </div>

          {/* Core Fingerprint Scrambling Grid */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            
            {/* Canvas Noise */}
            <div className="p-4 rounded-lg bg-slate-950/40 border border-slate-800 space-y-2">
              <div className="flex items-center justify-between">
                <span className="text-xs font-medium text-slate-200 flex items-center gap-1.5">
                  <Layers className="w-3.5 h-3.5 text-pink-400" />
                  Canvas Noise Injection
                </span>
                <input
                  type="checkbox"
                  checked={profile.canvasNoise}
                  onChange={(e) => onUpdateProfile({ canvasNoise: e.target.checked })}
                  className="rounded border-slate-700 bg-slate-900 text-indigo-500 focus:ring-0"
                />
              </div>
              <p className="text-[11px] text-slate-400">
                Poisons canvas 2D data with subtle sub-pixel variations to make your render hash unique per website.
              </p>
              {profile.canvasNoise && (
                <div className="pt-2 flex items-center justify-between text-xs text-slate-400">
                  <span>Noise Variance:</span>
                  <input
                    type="range"
                    min="1"
                    max="10"
                    value={profile.canvasNoiseLevel}
                    onChange={(e) => onUpdateProfile({ canvasNoiseLevel: parseInt(e.target.value, 10) })}
                    className="w-28 accent-indigo-500"
                  />
                  <span className="font-mono text-indigo-300">±{profile.canvasNoiseLevel}px</span>
                </div>
              )}
            </div>

            {/* WebGL & GPU Masking */}
            <div className="p-4 rounded-lg bg-slate-950/40 border border-slate-800 space-y-2">
              <div className="flex items-center justify-between">
                <span className="text-xs font-medium text-slate-200 flex items-center gap-1.5">
                  <EyeOff className="w-3.5 h-3.5 text-cyan-400" />
                  WebGL GPU Masking
                </span>
                <input
                  type="checkbox"
                  checked={profile.webglSpoofing}
                  onChange={(e) => onUpdateProfile({ webglSpoofing: e.target.checked })}
                  className="rounded border-slate-700 bg-slate-900 text-indigo-500 focus:ring-0"
                />
              </div>
              <p className="text-[11px] text-slate-400">
                Spoofs UNMASKED_VENDOR_WEBGL and UNMASKED_RENDERER_WEBGL strings to generic high-volume GPUs.
              </p>
              <div className="text-[11px] font-mono text-slate-400 truncate">
                GPU: <span className="text-cyan-300">{profile.webglRenderer.substring(0, 28)}...</span>
              </div>
            </div>

            {/* AudioContext Jitter */}
            <div className="p-4 rounded-lg bg-slate-950/40 border border-slate-800 space-y-2">
              <div className="flex items-center justify-between">
                <span className="text-xs font-medium text-slate-200 flex items-center gap-1.5">
                  <Volume2 className="w-3.5 h-3.5 text-amber-400" />
                  AudioContext Acoustic Jitter
                </span>
                <input
                  type="checkbox"
                  checked={profile.audioJitter}
                  onChange={(e) => onUpdateProfile({ audioJitter: e.target.checked })}
                  className="rounded border-slate-700 bg-slate-900 text-indigo-500 focus:ring-0"
                />
              </div>
              <p className="text-[11px] text-slate-400">
                Randomizes dynamic audio oscillator decay and dynamics compressor frequencies to prevent sound-card tracing.
              </p>
            </div>

            {/* WebRTC IP Protection */}
            <div className="p-4 rounded-lg bg-slate-950/40 border border-slate-800 space-y-2">
              <div className="flex items-center justify-between">
                <span className="text-xs font-medium text-slate-200 flex items-center gap-1.5">
                  <Shield className="w-3.5 h-3.5 text-emerald-400" />
                  WebRTC Local IP Shield
                </span>
                <input
                  type="checkbox"
                  checked={profile.webrtcLeakShield}
                  onChange={(e) => onUpdateProfile({ webrtcLeakShield: e.target.checked })}
                  className="rounded border-slate-700 bg-slate-900 text-indigo-500 focus:ring-0"
                />
              </div>
              <p className="text-[11px] text-slate-400">
                Blocks STUN/ICE requests from revealing local network IP ranges (e.g., 192.168.1.x).
              </p>
            </div>
          </div>

          {/* User-Agent & Hardware Profile */}
          <div className="p-4 rounded-lg bg-slate-950/40 border border-slate-800 space-y-3">
            <span className="text-xs font-semibold text-slate-300 uppercase tracking-wider flex items-center gap-1.5">
              <Monitor className="w-3.5 h-3.5 text-indigo-400" />
              Spoofed Browser & Hardware Profile
            </span>

            <div className="space-y-2">
              {USER_AGENT_PRESETS.map((preset, idx) => {
                const isSelected = profile.userAgent === preset.ua;
                return (
                  <div
                    key={idx}
                    onClick={() => onUpdateProfile({
                      userAgent: preset.ua,
                      platform: preset.platform,
                      webglRenderer: preset.vendor,
                    })}
                    className={`p-2.5 rounded border text-xs cursor-pointer transition-all flex items-center justify-between ${
                      isSelected
                        ? 'bg-indigo-950/30 border-indigo-500/60 text-indigo-200'
                        : 'bg-slate-900/40 border-slate-800/80 hover:bg-slate-800/40 text-slate-400'
                    }`}
                  >
                    <div>
                      <div className="font-medium text-slate-200">{preset.name}</div>
                      <div className="text-[10px] font-mono text-slate-500 truncate mt-0.5 max-w-lg">{preset.ua}</div>
                    </div>
                    {isSelected && <Check className="w-4 h-4 text-indigo-400 shrink-0" />}
                  </div>
                );
              })}
            </div>

            <div className="grid grid-cols-2 gap-3 pt-2 text-xs">
              <div className="flex items-center justify-between p-2 rounded bg-slate-900 border border-slate-800">
                <span className="text-slate-400">CPU Concurrency:</span>
                <select
                  value={profile.hardwareConcurrency}
                  onChange={(e) => onUpdateProfile({ hardwareConcurrency: parseInt(e.target.value, 10) })}
                  className="bg-slate-950 text-slate-200 rounded px-2 py-0.5 border border-slate-700 text-xs"
                >
                  <option value={4}>4 Cores</option>
                  <option value={8}>8 Cores (Default)</option>
                  <option value={16}>16 Cores</option>
                </select>
              </div>

              <div className="flex items-center justify-between p-2 rounded bg-slate-900 border border-slate-800">
                <span className="text-slate-400">Device RAM:</span>
                <select
                  value={profile.deviceMemory}
                  onChange={(e) => onUpdateProfile({ deviceMemory: parseInt(e.target.value, 10) })}
                  className="bg-slate-950 text-slate-200 rounded px-2 py-0.5 border border-slate-700 text-xs"
                >
                  <option value={8}>8 GB</option>
                  <option value={16}>16 GB (Recommended)</option>
                  <option value={32}>32 GB</option>
                </select>
              </div>
            </div>
          </div>

        </div>

        {/* Footer */}
        <div className="px-6 py-3 border-t border-slate-800 bg-slate-950/80 flex items-center justify-between text-xs">
          {onOpenAuditTab ? (
            <button
              onClick={() => {
                onOpenAuditTab();
                onClose();
              }}
              className="text-indigo-400 hover:text-indigo-300 font-medium flex items-center gap-1.5"
            >
              <Fingerprint className="w-3.5 h-3.5" />
              Open Live Fingerprint Audit Tab →
            </button>
          ) : (
            <span className="text-slate-500">Protection active in real time</span>
          )}

          <button
            onClick={onClose}
            className="px-4 py-1.5 bg-slate-800 hover:bg-slate-700 text-slate-200 rounded font-medium transition-colors"
          >
            Done
          </button>
        </div>

      </div>
    </div>
  );
};
