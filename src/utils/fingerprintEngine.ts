import { AntiDetectProfile } from '../types/browser';

export const USER_AGENT_PRESETS = [
  {
    name: 'Chrome 130 on Windows 11 (Standard Enterprise)',
    ua: 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/130.0.0.0 Safari/537.36',
    platform: 'Win32',
    vendor: 'Google Inc. (NVIDIA GeForce RTX 4070 Direct3D11)',
  },
  {
    name: 'Safari 18 on macOS Sonoma (Apple Silicon)',
    ua: 'Mozilla/5.0 (Macintosh; Intel Mac OS X 14_6_1) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.0 Safari/605.1.15',
    platform: 'MacIntel',
    vendor: 'Apple Inc. (Apple M3 Max GPU)',
  },
  {
    name: 'Firefox 131 on Ubuntu Linux (Hardened)',
    ua: 'Mozilla/5.0 (X11; Ubuntu; Linux x86_64; rv:131.0) Gecko/20100101 Firefox/131.0',
    platform: 'Linux x86_64',
    vendor: 'Mesa/X.org (Mesa AMD Radeon RX 7900 XTX)',
  },
  {
    name: 'Chrome 130 on macOS (Silicon Stealth)',
    ua: 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/130.0.0.0 Safari/537.36',
    platform: 'MacIntel',
    vendor: 'Apple Inc. (Apple M2 Pro)',
  },
];

export function generateRandomDeviceId(): string {
  const parts = [
    'AEGIS',
    Math.random().toString(36).substring(2, 6).toUpperCase(),
    Math.random().toString(36).substring(2, 6).toUpperCase(),
    Math.random().toString(36).substring(2, 6).toUpperCase(),
    Math.random().toString(36).substring(2, 6).toUpperCase(),
  ];
  return parts.join('-');
}

export function getDefaultAntiDetectProfile(overrideDeviceId?: string): AntiDetectProfile {
  return {
    enabled: true,
    deviceId: overrideDeviceId || generateRandomDeviceId(),
    customNickname: 'Phantom Shield Zero',
    userAgent: USER_AGENT_PRESETS[0].ua,
    platform: USER_AGENT_PRESETS[0].platform,
    canvasNoise: true,
    canvasNoiseLevel: 3,
    webglSpoofing: true,
    webglVendor: 'Google Inc. (NVIDIA)',
    webglRenderer: 'ANGLE (NVIDIA, NVIDIA GeForce RTX 4070 Direct3D11 vs_5_0 ps_5_0, D3D11)',
    audioJitter: true,
    hardwareConcurrency: 8,
    deviceMemory: 16,
    screenWidth: 1920,
    screenHeight: 1080,
    colorDepth: 24,
    timezone: 'UTC',
    webrtcLeakShield: true,
    batteryApiBlock: true,
    fontRandomization: true,
  };
}

// Generate deterministic or scrambled Canvas hash
export function computeCanvasFingerprint(profile: AntiDetectProfile): {
  dataUrl: string;
  hash: string;
  samplePixels: string;
} {
  const canvas = document.createElement('canvas');
  canvas.width = 240;
  canvas.height = 60;
  const ctx = canvas.getContext('2d');
  
  if (!ctx) {
    return { dataUrl: '', hash: '0x00000000', samplePixels: 'N/A' };
  }

  // Draw complex canvas fingerprint target
  ctx.textBaseline = 'top';
  ctx.font = '14px Arial';
  ctx.textBaseline = 'alphabetic';
  ctx.fillStyle = '#f60';
  ctx.fillRect(125, 1, 62, 20);
  ctx.fillStyle = '#069';
  ctx.fillText('AegisBrowser,🛡️! 123.45', 2, 15);
  ctx.fillStyle = 'rgba(102, 204, 0, 0.7)';
  ctx.fillText('AegisBrowser,🛡️! 123.45', 4, 17);

  // Apply canvas noise injection if anti-detect is enabled
  if (profile.enabled && profile.canvasNoise) {
    const imgData = ctx.getImageData(0, 0, canvas.width, canvas.height);
    const pixels = imgData.data;
    // Inject deterministic micro-noise keyed to deviceId
    const noiseSeed = hashString(profile.deviceId + profile.canvasNoiseLevel);
    for (let i = 0; i < pixels.length; i += 4) {
      if (pixels[i + 3] > 0) { // non-transparent
        const jitter = ((noiseSeed + i) % 7) - 3;
        pixels[i] = Math.max(0, Math.min(255, pixels[i] + jitter));
        pixels[i + 1] = Math.max(0, Math.min(255, pixels[i + 1] + jitter));
        pixels[i + 2] = Math.max(0, Math.min(255, pixels[i + 2] + jitter));
      }
    }
    ctx.putImageData(imgData, 0, 0);
  }

  const dataUrl = canvas.toDataURL();
  const hash = '0x' + hashString(dataUrl).toString(16).padStart(8, '0');
  const samplePixels = dataUrl.substring(22, 52) + '...';

  return { dataUrl, hash, samplePixels };
}

// Compute WebGL Fingerprint
export function computeWebGLFingerprint(profile: AntiDetectProfile): {
  vendor: string;
  renderer: string;
  hash: string;
} {
  const vendor = profile.enabled && profile.webglSpoofing ? profile.webglVendor : 'Authentic Hardware Vendor';
  const renderer = profile.enabled && profile.webglSpoofing ? profile.webglRenderer : 'Native Hardware GPU Rasterizer';
  const hash = '0x' + hashString(vendor + renderer + (profile.enabled ? profile.deviceId : 'raw')).toString(16).padStart(8, '0');
  return { vendor, renderer, hash };
}

// Compute AudioContext Fingerprint
export function computeAudioFingerprint(profile: AntiDetectProfile): {
  frequencySum: number;
  hash: string;
} {
  const baseFreq = 124.043475;
  const jitter = profile.enabled && profile.audioJitter ? ((hashString(profile.deviceId) % 100) / 1000) : 0;
  const finalFreq = baseFreq + jitter;
  const hash = '0x' + hashString('audio_' + finalFreq.toFixed(6)).toString(16).padStart(8, '0');
  return { frequencySum: finalFreq, hash };
}

// Simple fast string hashing
export function hashString(str: string): number {
  let hash = 0;
  for (let i = 0; i < str.length; i++) {
    const char = str.charCodeAt(i);
    hash = ((hash << 5) - hash) + char;
    hash |= 0; // Convert to 32bit integer
  }
  return Math.abs(hash);
}
