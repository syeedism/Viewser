import React from 'react';
import { VPN_SERVERS } from '../../data/vpnServers';
import { BrowserTab, VpnProtocol } from '../../types/browser';
import { Shield, Globe, Lock, Activity, Zap, Check, X, ShieldAlert, Cpu } from 'lucide-react';

interface PerTabVpnModalProps {
  tab: BrowserTab;
  onUpdateVpn: (tabId: string, updates: Partial<BrowserTab['vpn']>) => void;
  onClose: () => void;
}

export const PerTabVpnModal: React.FC<PerTabVpnModalProps> = ({ tab, onUpdateVpn, onClose }) => {
  const currentServer = VPN_SERVERS.find(s => s.id === tab.vpn.serverId) || VPN_SERVERS[0];

  const handleSelectServer = (serverId: string) => {
    const server = VPN_SERVERS.find(s => s.id === serverId);
    if (!server) return;
    onUpdateVpn(tab.id, {
      serverId,
      ip: server.ip,
      protocol: server.protocols[0] || 'WireGuard',
      connectedAt: Date.now(),
    });
  };

  const handleToggleVpn = () => {
    onUpdateVpn(tab.id, {
      enabled: !tab.vpn.enabled,
      connectedAt: !tab.vpn.enabled ? Date.now() : undefined,
    });
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 backdrop-blur-sm p-4">
      <div className="relative w-full max-w-2xl bg-slate-900 border border-slate-800 rounded-xl shadow-2xl overflow-hidden flex flex-col max-h-[90vh]">
        
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-slate-800 bg-slate-950/80">
          <div className="flex items-center gap-3">
            <div className={`p-2 rounded-lg ${tab.vpn.enabled ? 'bg-emerald-500/10 text-emerald-400 border border-emerald-500/20' : 'bg-slate-800 text-slate-400'}`}>
              <Shield className="w-5 h-5" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h3 className="text-base font-semibold text-slate-100">Per-Tab Dedicated VPN</h3>
                <span className="text-xs text-slate-400">· Tab: {tab.title.substring(0, 24)}...</span>
              </div>
              <p className="text-xs text-slate-400">Each tab operates through its own isolated virtual encrypted tunnel.</p>
            </div>
          </div>
          <button 
            onClick={onClose}
            className="p-1.5 text-slate-400 hover:text-slate-100 hover:bg-slate-800 rounded-lg transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Status Strip & Primary Switch */}
        <div className="p-6 border-b border-slate-800 bg-slate-900/50">
          <div className="flex items-center justify-between bg-slate-950/60 p-4 rounded-lg border border-slate-800/80">
            <div className="flex items-center gap-4">
              <div className="text-3xl">{currentServer.flag}</div>
              <div>
                <div className="flex items-center gap-2">
                  <span className="font-semibold text-slate-200">{currentServer.country}</span>
                  <span className="text-xs font-mono text-slate-400">({currentServer.city})</span>
                  <span className={`text-[11px] px-2 py-0.5 rounded font-medium ${tab.vpn.enabled ? 'bg-emerald-500/20 text-emerald-400 border border-emerald-500/30' : 'bg-slate-800 text-slate-400'}`}>
                    {tab.vpn.enabled ? 'CONNECTED' : 'DISCONNECTED'}
                  </span>
                </div>
                <div className="text-xs text-slate-400 mt-1 flex items-center gap-3 font-mono">
                  <span>Virtual IP: <strong className="text-slate-200">{tab.vpn.enabled ? tab.vpn.ip : 'Masked (Using ISP)'}</strong></span>
                  <span>·</span>
                  <span>Ping: <strong className="text-slate-200">{currentServer.pingMs}ms</strong></span>
                  <span>·</span>
                  <span>Protocol: <strong className="text-cyan-400">{tab.vpn.protocol}</strong></span>
                </div>
              </div>
            </div>

            <button
              onClick={handleToggleVpn}
              className={`px-5 py-2.5 rounded-lg text-sm font-semibold transition-all shadow-sm ${
                tab.vpn.enabled 
                  ? 'bg-emerald-600 hover:bg-emerald-500 text-white' 
                  : 'bg-slate-700 hover:bg-slate-600 text-slate-200'
              }`}
            >
              {tab.vpn.enabled ? 'VPN Active' : 'Enable VPN'}
            </button>
          </div>

          {/* Security Features Row */}
          <div className="grid grid-cols-3 gap-3 mt-4 text-xs">
            <label className="flex items-center justify-between p-3 rounded-lg bg-slate-950/40 border border-slate-800/60 cursor-pointer hover:bg-slate-800/40">
              <span className="flex items-center gap-2 text-slate-300">
                <Lock className="w-3.5 h-3.5 text-cyan-400" />
                Kill Switch
              </span>
              <input
                type="checkbox"
                checked={tab.vpn.killSwitch}
                onChange={(e) => onUpdateVpn(tab.id, { killSwitch: e.target.checked })}
                className="rounded border-slate-700 bg-slate-900 text-cyan-500 focus:ring-0"
              />
            </label>

            <label className="flex items-center justify-between p-3 rounded-lg bg-slate-950/40 border border-slate-800/60 cursor-pointer hover:bg-slate-800/40">
              <span className="flex items-center gap-2 text-slate-300">
                <Globe className="w-3.5 h-3.5 text-emerald-400" />
                DNS Leak Shield
              </span>
              <input
                type="checkbox"
                checked={tab.vpn.dnsLeakShield}
                onChange={(e) => onUpdateVpn(tab.id, { dnsLeakShield: e.target.checked })}
                className="rounded border-slate-700 bg-slate-900 text-emerald-500 focus:ring-0"
              />
            </label>

            <label className="flex items-center justify-between p-3 rounded-lg bg-slate-950/40 border border-slate-800/60 cursor-pointer hover:bg-slate-800/40">
              <span className="flex items-center gap-2 text-slate-300">
                <ShieldAlert className="w-3.5 h-3.5 text-amber-400" />
                WebRTC IP Cloak
              </span>
              <input
                type="checkbox"
                checked={tab.vpn.webrtcShield}
                onChange={(e) => onUpdateVpn(tab.id, { webrtcShield: e.target.checked })}
                className="rounded border-slate-700 bg-slate-900 text-amber-500 focus:ring-0"
              />
            </label>
          </div>
        </div>

        {/* Server Selection Grid */}
        <div className="flex-1 overflow-y-auto p-6">
          <div className="flex items-center justify-between mb-3">
            <h4 className="text-xs font-semibold text-slate-400 uppercase tracking-wider">Available Worldwide Relay Nodes (Free)</h4>
            <span className="text-xs text-slate-500">{VPN_SERVERS.length} Locations Ready</span>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            {VPN_SERVERS.map((server) => {
              const isSelected = tab.vpn.serverId === server.id;
              return (
                <div
                  key={server.id}
                  onClick={() => handleSelectServer(server.id)}
                  className={`p-3.5 rounded-lg border transition-all cursor-pointer flex items-center justify-between ${
                    isSelected 
                      ? 'bg-cyan-950/30 border-cyan-500/60 text-white shadow-sm' 
                      : 'bg-slate-950/30 border-slate-800/80 hover:border-slate-700 hover:bg-slate-800/30 text-slate-300'
                  }`}
                >
                  <div className="flex items-center gap-3">
                    <span className="text-2xl">{server.flag}</span>
                    <div>
                      <div className="text-sm font-medium flex items-center gap-2">
                        <span>{server.country}</span>
                        <span className="text-xs text-slate-400">· {server.city}</span>
                      </div>
                      <div className="text-[11px] text-slate-400 font-mono flex items-center gap-2 mt-0.5">
                        <span>{server.ip}</span>
                        <span>·</span>
                        <span className={server.pingMs < 30 ? 'text-emerald-400' : 'text-slate-400'}>{server.pingMs}ms</span>
                      </div>
                    </div>
                  </div>

                  <div className="flex items-center gap-2">
                    {server.isTorReady && (
                      <span className="text-[10px] bg-purple-950/60 text-purple-300 border border-purple-500/30 px-1.5 py-0.5 rounded font-mono">
                        TOR
                      </span>
                    )}
                    {isSelected && (
                      <div className="p-1 rounded-full bg-cyan-500 text-slate-950">
                        <Check className="w-3.5 h-3.5 stroke-[3]" />
                      </div>
                    )}
                  </div>
                </div>
              );
            })}
          </div>

          {/* Protocol Configuration */}
          <div className="mt-6 pt-5 border-t border-slate-800">
            <h4 className="text-xs font-semibold text-slate-400 uppercase tracking-wider mb-2">Tunnel Encryption Protocol</h4>
            <div className="flex items-center gap-2">
              {(['WireGuard', 'OpenVPN', 'Shadowsocks', 'TorMultiHop'] as VpnProtocol[]).map((proto) => (
                <button
                  key={proto}
                  onClick={() => onUpdateVpn(tab.id, { protocol: proto })}
                  className={`px-3 py-1.5 rounded text-xs font-mono font-medium transition-colors ${
                    tab.vpn.protocol === proto
                      ? 'bg-slate-800 text-cyan-400 border border-cyan-500/40'
                      : 'bg-slate-950/60 text-slate-400 hover:text-slate-200 border border-slate-800'
                  }`}
                >
                  {proto}
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* Footer */}
        <div className="px-6 py-3 border-t border-slate-800 bg-slate-950/80 flex items-center justify-between text-xs text-slate-400">
          <span className="flex items-center gap-1.5">
            <Activity className="w-3.5 h-3.5 text-emerald-400" />
            AES-256-GCM Hardware Accelerated Tunnel
          </span>
          <button
            onClick={onClose}
            className="px-4 py-1.5 bg-slate-800 hover:bg-slate-700 text-slate-200 rounded font-medium transition-colors"
          >
            Apply & Close
          </button>
        </div>

      </div>
    </div>
  );
};
