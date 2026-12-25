export type VpnProtocol = 'WireGuard' | 'OpenVPN' | 'Shadowsocks' | 'TorMultiHop';

export interface VpnServer {
  id: string;
  name: string;
  city: string;
  country: string;
  countryCode: string;
  flag: string;
  ip: string;
  pingMs: number;
  loadPct: number;
  protocols: VpnProtocol[];
  isP2PAllowed: boolean;
  isTorReady: boolean;
}

export interface TabVpnConfig {
  enabled: boolean;
  serverId: string;
  protocol: VpnProtocol;
  ip: string;
  virtualDns: string;
  killSwitch: boolean;
  dnsLeakShield: boolean;
  webrtcShield: boolean;
  bytesReceived: number;
  bytesSent: number;
  connectedAt?: number;
}

export interface AntiDetectProfile {
  enabled: boolean;
  deviceId: string;
  customNickname?: string;
  userAgent: string;
  platform: string;
  canvasNoise: boolean;
  canvasNoiseLevel: number; // 1-10
  webglSpoofing: boolean;
  webglVendor: string;
  webglRenderer: string;
  audioJitter: boolean;
  hardwareConcurrency: number;
  deviceMemory: number;
  screenWidth: number;
  screenHeight: number;
  colorDepth: number;
  timezone: string;
  webrtcLeakShield: boolean;
  batteryApiBlock: boolean;
  fontRandomization: boolean;
}

export interface BrowserExtension {
  id: string;
  name: string;
  version: string;
  description: string;
  author: string;
  iconName: string;
  enabled: boolean;
  isCustom: boolean;
  permissions: string[];
  contentScript: string;
  injectedCss: string;
  matches: string[];
  runCount: number;
  lastRunAt?: number;
}

export type StepActionType = 
  | 'click' 
  | 'type' 
  | 'wait' 
  | 'scroll' 
  | 'extract_text' 
  | 'assert' 
  | 'refresh' 
  | 'run_script'
  | 'alert_sound';

export interface AutomationStep {
  id: string;
  type: StepActionType;
  label: string;
  targetSelector?: string;
  value?: string;
  jitterMs?: number;
  description?: string;
}

export interface AutomationLog {
  id: string;
  timestamp: number;
  stepIndex: number;
  stepLabel: string;
  status: 'info' | 'success' | 'warn' | 'error';
  message: string;
  targetSelector?: string;
}

export interface AutomationBotTask {
  id: string;
  title: string;
  description: string;
  targetDomain: string; // e.g. "aegis://test-sandbox", "all", "crypto-market"
  trigger: 'manual' | 'interval' | 'page_load';
  intervalSeconds?: number;
  status: 'idle' | 'running' | 'paused' | 'completed' | 'error';
  runInBackground: boolean; // runs even when app is minimized or tab is switched
  steps: AutomationStep[];
  currentStepIndex: number;
  executionCount: number;
  totalClicks: number;
  lastRunAt?: number;
  repeatMode: 'once' | 'loop_n' | 'infinite';
  repeatLimit?: number;
  speedMultiplier: number; // 0.5x, 1x, 2x, 5x, 10x
  logs: AutomationLog[];
}

export interface BrowserTab {
  id: string;
  title: string;
  url: string;
  favicon?: string;
  isLoading: boolean;
  vpn: TabVpnConfig;
  antiDetect: AntiDetectProfile;
  history: string[];
  historyIndex: number;
  zoomLevel: number;
  pinned: boolean;
  createdAt: number;
  customData?: Record<string, any>;
}

export interface Bookmark {
  id: string;
  title: string;
  url: string;
  iconName?: string;
}
