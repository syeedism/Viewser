import React, { useState } from 'react';
import { Smartphone, Download, Check, Copy, Terminal, ExternalLink, Shield, X, Cpu, Layers } from 'lucide-react';
import { copyToClipboard } from '../../utils/clipboard';

interface ApkBuilderModalProps {
  onClose: () => void;
}

export const ApkBuilderModal: React.FC<ApkBuilderModalProps> = ({ onClose }) => {
  const [activeMethod, setActiveMethod] = useState<'capacitor' | 'bubblewrap' | 'direct'>('capacitor');
  const [copiedKey, setCopiedKey] = useState<string | null>(null);

  const handleCopy = async (text: string, key: string) => {
    await copyToClipboard(text);
    setCopiedKey(key);
    setTimeout(() => setCopiedKey(null), 2000);
  };

  const capacitorCommands = `# 1. Install Capacitor CLI & Android runtime
npm install @capacitor/core @capacitor/cli @capacitor/android

# 2. Build the production web distribution bundle
npm run build

# 3. Add Android native platform (generates native android/ folder)
npx cap add android

# 4. Sync web assets and configs into native Android project
npx cap sync

# 5. Build the Android APK directly via Gradle
cd android && ./gradlew assembleDebug

# Output APK location:
# android/app/build/outputs/apk/debug/app-debug.apk`;

  const bubblewrapCommands = `# Generate standalone Android APK using Google Bubblewrap CLI
npm install -g @bubblewrap/cli

# Initialize project using this app's manifest
bubblewrap init --manifest=https://${window.location.host}/manifest.json

# Build signed APK
bubblewrap build`;

  const androidPermissionsXml = `<!-- Add to android/app/src/main/AndroidManifest.xml inside <manifest> -->
<uses-permission android:name="android.permission.INTERNET" />
<uses-permission android:name="android.permission.ACCESS_NETWORK_STATE" />
<!-- Required for Automation Bot background execution -->
<uses-permission android:name="android.permission.WAKE_LOCK" />
<uses-permission android:name="android.permission.FOREGROUND_SERVICE" />
<uses-permission android:name="android.permission.FOREGROUND_SERVICE_DATA_SYNC" />`;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-md p-4 animate-in fade-in duration-150">
      <div className="relative w-full max-w-3xl bg-slate-900 border border-slate-700/80 rounded-2xl shadow-2xl overflow-hidden flex flex-col max-h-[92vh]">
        
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-slate-800 bg-slate-950/90">
          <div className="flex items-center gap-3">
            <div className="p-2.5 rounded-xl bg-emerald-500/10 text-emerald-400 border border-emerald-500/20">
              <Smartphone className="w-5 h-5" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h3 className="text-base font-semibold text-slate-100">
                  Android APK Package Generator
                </h3>
                <span className="text-xs px-2 py-0.5 rounded font-mono font-medium bg-emerald-950 text-emerald-300 border border-emerald-500/30">
                  STANDALONE APK
                </span>
              </div>
              <p className="text-xs text-slate-400">
                Package Aegis Browser into a full standalone Android `.apk` with background bot execution.
              </p>
            </div>
          </div>

          <button
            onClick={onClose}
            className="p-1.5 text-slate-400 hover:text-slate-100 hover:bg-slate-800 rounded-lg transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Method Switcher */}
        <div className="flex items-center px-6 border-b border-slate-800 bg-slate-950/40 gap-4 text-xs font-medium">
          <button
            onClick={() => setActiveMethod('capacitor')}
            className={`py-3 border-b-2 transition-colors flex items-center gap-1.5 ${
              activeMethod === 'capacitor'
                ? 'border-emerald-400 text-emerald-300 font-semibold'
                : 'border-transparent text-slate-400 hover:text-slate-200'
            }`}
          >
            <Cpu className="w-3.5 h-3.5" />
            Method 1: Native Capacitor APK (Recommended)
          </button>
          <button
            onClick={() => setActiveMethod('bubblewrap')}
            className={`py-3 border-b-2 transition-colors flex items-center gap-1.5 ${
              activeMethod === 'bubblewrap'
                ? 'border-emerald-400 text-emerald-300 font-semibold'
                : 'border-transparent text-slate-400 hover:text-slate-200'
            }`}
          >
            <Terminal className="w-3.5 h-3.5" />
            Method 2: Google Bubblewrap / TWA
          </button>
          <button
            onClick={() => setActiveMethod('direct')}
            className={`py-3 border-b-2 transition-colors flex items-center gap-1.5 ${
              activeMethod === 'direct'
                ? 'border-emerald-400 text-emerald-300 font-semibold'
                : 'border-transparent text-slate-400 hover:text-slate-200'
            }`}
          >
            <Download className="w-3.5 h-3.5" />
            Method 3: Direct Android WebAPK Install
          </button>
        </div>

        {/* Content Body */}
        <div className="flex-1 overflow-y-auto p-6 space-y-6">

          {/* METHOD 1: CAPACITOR */}
          {activeMethod === 'capacitor' && (
            <div className="space-y-4">
              <div className="p-4 rounded-xl bg-slate-950/80 border border-slate-800 space-y-2">
                <div className="flex items-center gap-2 text-xs font-semibold text-slate-200">
                  <Shield className="w-4 h-4 text-emerald-400" />
                  <span>How Native Capacitor Packaging Works</span>
                </div>
                <p className="text-xs text-slate-400 leading-relaxed">
                  Capacitor wraps this React/Vite app with native Android Gradle compilation. 
                  It provides full hardware access, true Android background service privileges (so the <strong>Automation Bot</strong> clicks continuously even with screen off), and outputs a standard installable <code className="text-emerald-300 font-mono">.apk</code> file.
                </p>
              </div>

              {/* Terminal Commands Card */}
              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-semibold text-slate-300 flex items-center gap-1.5">
                    <Terminal className="w-3.5 h-3.5 text-cyan-400" />
                    Terminal Build Commands
                  </span>
                  <button
                    onClick={() => handleCopy(capacitorCommands, 'cap-cmds')}
                    className="text-xs text-cyan-400 hover:text-cyan-300 flex items-center gap-1 transition-colors"
                  >
                    {copiedKey === 'cap-cmds' ? <Check className="w-3 h-3 text-emerald-400" /> : <Copy className="w-3 h-3" />}
                    {copiedKey === 'cap-cmds' ? 'Copied Commands' : 'Copy Commands'}
                  </button>
                </div>

                <pre className="p-4 rounded-xl bg-slate-950 border border-slate-800 font-mono text-xs text-cyan-300 overflow-x-auto leading-relaxed">
                  {capacitorCommands}
                </pre>
              </div>

              {/* Background Permissions Card */}
              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-semibold text-slate-300 flex items-center gap-1.5">
                    <Layers className="w-3.5 h-3.5 text-purple-400" />
                    Android Background Bot Permissions (AndroidManifest.xml)
                  </span>
                  <button
                    onClick={() => handleCopy(androidPermissionsXml, 'perms')}
                    className="text-xs text-purple-400 hover:text-purple-300 flex items-center gap-1 transition-colors"
                  >
                    {copiedKey === 'perms' ? <Check className="w-3 h-3 text-emerald-400" /> : <Copy className="w-3 h-3" />}
                    {copiedKey === 'perms' ? 'Copied XML' : 'Copy XML'}
                  </button>
                </div>

                <pre className="p-3.5 rounded-xl bg-slate-950 border border-slate-800 font-mono text-[11px] text-purple-300 overflow-x-auto">
                  {androidPermissionsXml}
                </pre>
              </div>

              {/* Output File Location */}
              <div className="p-3 bg-emerald-950/30 border border-emerald-500/30 rounded-lg text-xs text-emerald-300 font-mono flex items-center justify-between">
                <span>Output APK File:</span>
                <span className="font-bold">android/app/build/outputs/apk/debug/app-debug.apk</span>
              </div>
            </div>
          )}

          {/* METHOD 2: BUBBLEWRAP / PWABUILDER */}
          {activeMethod === 'bubblewrap' && (
            <div className="space-y-4">
              <div className="p-4 rounded-xl bg-slate-950/80 border border-slate-800 space-y-2">
                <div className="flex items-center gap-2 text-xs font-semibold text-slate-200">
                  <Terminal className="w-4 h-4 text-cyan-400" />
                  <span>Google Bubblewrap / PWABuilder (Trusted Web Activity)</span>
                </div>
                <p className="text-xs text-slate-400 leading-relaxed">
                  Google’s official <strong>Bubblewrap CLI</strong> turns your live Web App URL into a signed Android APK without needing Android Studio manually installed.
                </p>
              </div>

              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-semibold text-slate-300">Bubblewrap CLI Execution</span>
                  <button
                    onClick={() => handleCopy(bubblewrapCommands, 'bw-cmds')}
                    className="text-xs text-cyan-400 hover:text-cyan-300 flex items-center gap-1 transition-colors"
                  >
                    {copiedKey === 'bw-cmds' ? <Check className="w-3 h-3 text-emerald-400" /> : <Copy className="w-3 h-3" />}
                    Copy
                  </button>
                </div>

                <pre className="p-4 rounded-xl bg-slate-950 border border-slate-800 font-mono text-xs text-cyan-300 overflow-x-auto leading-relaxed">
                  {bubblewrapCommands}
                </pre>
              </div>

              <div className="p-4 rounded-xl bg-slate-950/60 border border-slate-800 space-y-2">
                <span className="text-xs font-semibold text-slate-200 block">Instant Web APK Builder (Zero Terminal Option)</span>
                <p className="text-xs text-slate-400">
                  You can also paste this app’s URL into <strong>PWABuilder.com</strong> (by Microsoft/Google). It verifies the manifest and generates an Android APK package ready to download in 30 seconds!
                </p>
                <a
                  href={`https://www.pwabuilder.com?url=${encodeURIComponent(window.location.origin)}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 text-xs text-cyan-400 hover:text-cyan-300 font-semibold pt-1"
                >
                  <span>Open PWABuilder with this app's URL</span>
                  <ExternalLink className="w-3.5 h-3.5" />
                </a>
              </div>
            </div>
          )}

          {/* METHOD 3: DIRECT INSTALL */}
          {activeMethod === 'direct' && (
            <div className="space-y-4">
              <div className="p-4 rounded-xl bg-slate-950/80 border border-slate-800 space-y-2">
                <div className="flex items-center gap-2 text-xs font-semibold text-slate-200">
                  <Download className="w-4 h-4 text-emerald-400" />
                  <span>Instant Installation via Android Chrome (WebAPK)</span>
                </div>
                <p className="text-xs text-slate-400 leading-relaxed">
                  Modern Android devices automatically compile web applications into genuine system <strong>WebAPKs</strong> when added to the home screen. This requires no build tools or Android SDK.
                </p>
              </div>

              <div className="p-4 rounded-xl bg-slate-950 border border-slate-800 space-y-3 text-xs">
                <span className="font-semibold text-slate-200 uppercase tracking-wider text-[11px] block">
                  3-Step Instant Install on Android Device:
                </span>
                <ol className="list-decimal list-inside space-y-2 text-slate-300 leading-relaxed">
                  <li>Open this application's URL in <strong>Google Chrome</strong> on your Android phone or tablet.</li>
                  <li>Tap the <strong>three dots (⋮)</strong> menu in the upper-right corner of Chrome.</li>
                  <li>Tap <strong>"Install App"</strong> or <strong>"Add to Home screen"</strong>.</li>
                  <li>Android will background-compile the package into a real APK with its own app icon and launch in full-screen standalone mode.</li>
                </ol>
              </div>
            </div>
          )}

        </div>

        {/* Footer */}
        <div className="px-6 py-4 border-t border-slate-800 bg-slate-950/90 flex items-center justify-between text-xs text-slate-400">
          <span className="font-mono text-slate-500">
            Package ID: com.aegis.browser · Capacitor Config Ready
          </span>
          <button
            onClick={onClose}
            className="px-4 py-2 bg-slate-800 hover:bg-slate-700 text-slate-200 rounded-lg font-medium transition-colors"
          >
            Close Guide
          </button>
        </div>

      </div>
    </div>
  );
};
