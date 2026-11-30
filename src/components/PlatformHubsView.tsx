import React, { useState } from 'react';
import {
  ShieldAlert,
  Terminal,
  Copy,
  Check,
  ExternalLink,
  RefreshCw,
  CheckCircle2,
  Lock,
  Smartphone,
  Server,
} from 'lucide-react';
import {
  dispatchTermuxRunCommand,
  EnvironmentStatus,
  launchNativeAndroidPackage,
  probeCompanionBridge,
} from '../core/androidEnvironment';

interface PlatformHubsViewProps {
  initialHub: 'nethunter' | 'termux';
  env: EnvironmentStatus;
  companionToken: string;
  onChangeCompanionToken: (token: string) => void;
  onUpdateCompanion: (next: EnvironmentStatus['companion']) => void;
  onRefreshEnv: () => void;
  onGoToKex: () => void;
  onGoToSystem: () => void;
}

const TERMUX_COMPANION_SCRIPT = `#!/usr/bin/env python3
# Localhost-only authenticated Termux/NetHunter Companion for Kali Spark
import http.server, json, os, shutil, subprocess

TOKEN = os.environ.get("KALI_SPARK_TOKEN", "change-me-local-token")
ALLOWLIST = {"uname", "id", "nmap", "dig", "whois", "pkg", "nethunter", "termux-battery-status"}

class Handler(http.server.BaseHTTPRequestHandler):
    def _auth(self):
        return self.headers.get("Authorization") == f"Bearer {TOKEN}"
    def _cors(self):
        self.send_header("Access-Control-Allow-Origin", "https://appassets.androidplatform.net")
        self.send_header("Access-Control-Allow-Headers", "Authorization, Content-Type")
    def do_OPTIONS(self):
        self.send_response(204); self._cors(); self.end_headers()
    def do_GET(self):
        if not self._auth():
            self.send_response(401); self._cors(); self.end_headers(); return
        bins = [b for b in ["nmap","ffuf","gobuster","sqlmap","hydra","john","tshark","yara","jadx","adb"] if shutil.which(b)]
        body = json.dumps({"binaries": bins, "chrootReady": os.path.exists("/data/local/nhsystem")}).encode()
        self.send_response(200); self._cors(); self.send_header("Content-Type","application/json"); self.end_headers(); self.wfile.write(body)

http.server.HTTPServer(("127.0.0.1", 8742), Handler).serve_forever()`;

export const PlatformHubsView: React.FC<PlatformHubsViewProps> = ({
  initialHub,
  env,
  companionToken,
  onChangeCompanionToken,
  onUpdateCompanion,
  onRefreshEnv,
  onGoToKex,
  onGoToSystem,
}) => {
  const [hub, setHub] = useState<'nethunter' | 'termux'>(initialHub);
  const [nhInstallMode, setNhInstallMode] = useState<'rootless' | 'rooted'>('rootless');
  const [companionUrl, setCompanionUrl] = useState(env.companion.url || 'http://127.0.0.1:8742');
  const [probing, setProbing] = useState(false);
  const [copiedKey, setCopiedKey] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<string | null>(null);

  const copyCmd = async (key: string, text: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedKey(key);
      window.setTimeout(() => setCopiedKey(null), 1600);
    } catch {
      // Ignore
    }
  };

  const handleLaunchIntent = (pkg: string) => {
    const res = launchNativeAndroidPackage(pkg);
    setFeedback(res.message);
  };

  const handleVerifyCompanion = async (e: React.FormEvent) => {
    e.preventDefault();
    setProbing(true);
    const next = await probeCompanionBridge(companionUrl, companionToken);
    onUpdateCompanion(next);
    setProbing(false);
  };

  const handleTestTermuxRun = () => {
    const res = dispatchTermuxRunCommand('uname', ['-a'], false);
    setFeedback(res.message);
  };

  const rootLabel =
    env.rootStatus === 'detected'
      ? 'Root Binary Detected (su / Magisk / KernelSU)'
      : env.rootStatus === 'not-detected'
      ? 'Not Rooted (Standard TECNO Android 16 Security)'
      : 'Not Verified (Browser Preview — Install APK to Probe Device)';

  return (
    <div className="flex-1 overflow-y-auto kali-scroll px-4 sm:px-6 lg:px-8 py-5 sm:py-7 bg-[#050708]">
      <div className="max-w-6xl mx-auto space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h1 className="text-xl sm:text-2xl font-semibold text-white">
              Android Platform Integrations
            </h1>
            <p className="text-xs sm:text-sm text-slate-400 mt-1">
              Honest device environment detection, NetHunter Rootless/Rooted setup, and secure Termux bridge for TECNO Android 16
            </p>
          </div>
          <button
            type="button"
            onClick={onRefreshEnv}
            className="min-h-[44px] px-4 rounded-xl border border-[#1E2B36] bg-[#0C1115] hover:border-emerald-500/40 text-xs font-medium text-emerald-400 inline-flex items-center gap-2 self-start cursor-pointer"
          >
            <RefreshCw className="w-4 h-4" />
            <span>Re-scan Android Environment</span>
          </button>
        </div>

        {/* Hub Switcher */}
        <div className="flex items-center gap-2 border-b border-[#18222B] pb-3" role="tablist">
          <button
            type="button"
            role="tab"
            aria-selected={hub === 'nethunter'}
            onClick={() => setHub('nethunter')}
            className={`min-h-[42px] px-4 rounded-xl text-xs font-semibold inline-flex items-center gap-2 cursor-pointer ${
              hub === 'nethunter'
                ? 'bg-emerald-600 text-white'
                : 'bg-[#0C1115] border border-[#18222B] text-slate-300'
            }`}
          >
            <ShieldAlert className="w-4 h-4" />
            <span>Kali NetHunter Hub</span>
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={hub === 'termux'}
            onClick={() => setHub('termux')}
            className={`min-h-[42px] px-4 rounded-xl text-xs font-semibold inline-flex items-center gap-2 cursor-pointer ${
              hub === 'termux'
                ? 'bg-emerald-600 text-white'
                : 'bg-[#0C1115] border border-[#18222B] text-slate-300'
            }`}
          >
            <Terminal className="w-4 h-4" />
            <span>Termux &amp; Companion Hub</span>
          </button>
        </div>

        {feedback && (
          <div
            role="status"
            className="rounded-xl border border-[#1E2B36] bg-[#0C1115] px-4 py-3 text-xs text-slate-200 flex items-center justify-between gap-3"
          >
            <span>{feedback}</span>
            <button
              type="button"
              onClick={() => setFeedback(null)}
              className="text-emerald-400 hover:underline shrink-0 cursor-pointer"
            >
              Dismiss
            </button>
          </div>
        )}

        {hub === 'nethunter' ? (
          <div className="space-y-5">
            {/* Root Detection & Environment Status */}
            <section className="grid grid-cols-1 lg:grid-cols-12 gap-5">
              <div className="lg:col-span-6 rounded-xl border border-[#18222B] bg-[#0C1115] p-5 space-y-3">
                <div className="flex items-center justify-between">
                  <h2 className="text-sm font-semibold text-white">Device Root &amp; NetHunter Status</h2>
                  <Lock className="w-4 h-4 text-emerald-400" />
                </div>
                <p className="text-xs text-slate-300">{rootLabel}</p>
                <p className="text-xs text-slate-400">
                  Kali Spark never assumes root access. Standard TECNO Android 16 units should use{' '}
                  <strong className="text-emerald-400">NetHunter Rootless</strong> unless bootloader unlock &amp; custom kernel are explicitly flashed.
                </p>

                <dl className="pt-3 border-t border-[#18222B] space-y-2 text-xs">
                  <div className="flex justify-between">
                    <dt className="text-slate-400">NetHunter App</dt>
                    <dd className="font-mono text-slate-200">
                      {env.packages.nethunter === 'installed'
                        ? 'Installed'
                        : env.packages.nethunter === 'not-installed'
                        ? 'Not Installed'
                        : 'Unverified (Web Preview)'}
                    </dd>
                  </div>
                  <div className="flex justify-between">
                    <dt className="text-slate-400">NetHunter Store</dt>
                    <dd className="font-mono text-slate-200">
                      {env.packages.nethunterStore === 'installed'
                        ? 'Installed'
                        : env.packages.nethunterStore === 'not-installed'
                        ? 'Not Installed'
                        : 'Unverified (Web Preview)'}
                    </dd>
                  </div>
                  <div className="flex justify-between">
                    <dt className="text-slate-400">KeX Client</dt>
                    <dd className="font-mono text-slate-200">
                      {env.packages.kex === 'installed'
                        ? 'Installed'
                        : env.packages.kex === 'not-installed'
                        ? 'Not Installed'
                        : 'Unverified (Web Preview)'}
                    </dd>
                  </div>
                </dl>

                <div className="pt-2 flex flex-wrap gap-2">
                  <button
                    type="button"
                    onClick={() => handleLaunchIntent('com.offsec.nethunter')}
                    className="min-h-[42px] px-3.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-xs font-medium text-white inline-flex items-center gap-1.5 cursor-pointer"
                  >
                    <ExternalLink className="w-3.5 h-3.5" />
                    <span>Launch NetHunter</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => handleLaunchIntent('com.offsec.nethunter.store')}
                    className="min-h-[42px] px-3.5 rounded-lg border border-[#1E2B36] bg-[#050708] text-xs text-slate-200 hover:border-emerald-500/40 inline-flex items-center gap-1.5 cursor-pointer"
                  >
                    <ExternalLink className="w-3.5 h-3.5" />
                    <span>Launch NH Store</span>
                  </button>
                  <button
                    type="button"
                    onClick={onGoToKex}
                    className="min-h-[42px] px-3.5 rounded-lg border border-[#1E2B36] bg-[#050708] text-xs text-emerald-400 hover:border-emerald-500/40 cursor-pointer"
                  >
                    KeX Setup Guide
                  </button>
                </div>
              </div>

              {/* Rootless vs Rooted Installation Guide */}
              <div className="lg:col-span-6 rounded-xl border border-[#18222B] bg-[#0C1115] p-5 space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <h2 className="text-sm font-semibold text-white">NetHunter Installation Guide</h2>
                  <div className="flex flex-wrap items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => setNhInstallMode('rootless')}
                      className={`min-h-[36px] px-3 rounded-lg text-xs font-medium whitespace-nowrap cursor-pointer ${
                        nhInstallMode === 'rootless'
                          ? 'bg-emerald-600 text-white'
                          : 'bg-[#050708] border border-[#1E2B36] text-slate-300'
                      }`}
                    >
                      Rootless (Recommended)
                    </button>
                    <button
                      type="button"
                      onClick={() => setNhInstallMode('rooted')}
                      className={`min-h-[36px] px-3 rounded-lg text-xs font-medium whitespace-nowrap cursor-pointer ${
                        nhInstallMode === 'rooted'
                          ? 'bg-emerald-600 text-white'
                          : 'bg-[#050708] border border-[#1E2B36] text-slate-300'
                      }`}
                    >
                      Rooted (Kernel)
                    </button>
                  </div>
                </div>

                {nhInstallMode === 'rootless' ? (
                  <div className="space-y-2.5 text-xs text-slate-300">
                    <p className="text-slate-400">
                      Runs full Kali ARM64 user-space on stock unrooted TECNO Android 16 via Termux proot:
                    </p>
                    {[
                      {
                        k: 'nh-1',
                        label: '1. Install Termux & NetHunter Store from F-Droid / store.nethunter.com',
                        cmd: 'termux-setup-storage && pkg update -y && pkg install -y wget',
                      },
                      {
                        k: 'nh-2',
                        label: '2. Fetch official NetHunter Rootless installer',
                        cmd: 'wget -O install-nethunter-termux https://offs.ec/2MceZWr && chmod +x install-nethunter-termux',
                      },
                      {
                        k: 'nh-3',
                        label: '3. Install ARM64 rootfs and start Kali shell',
                        cmd: './install-nethunter-termux && nethunter',
                      },
                    ].map((step) => (
                      <div key={step.k} className="rounded-lg border border-[#18222B] bg-[#050708] p-3 space-y-1">
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-slate-300">{step.label}</span>
                          <button
                            type="button"
                            onClick={() => copyCmd(step.k, step.cmd)}
                            className="text-emerald-400 hover:underline inline-flex items-center gap-1 shrink-0 cursor-pointer"
                          >
                            {copiedKey === step.k ? <Check className="w-3 h-3" /> : <Copy className="w-3 h-3" />}
                            <span>{copiedKey === step.k ? 'Copied' : 'Copy'}</span>
                          </button>
                        </div>
                        <code className="block font-mono text-emerald-400 break-all">{step.cmd}</code>
                      </div>
                    ))}
                  </div>
                ) : (
                  <div className="space-y-3 text-xs text-slate-300">
                    <p className="text-amber-300">
                      Compatibility check: Most MediaTek/TECNO stock Android 16 bootloaders do not have official pre-built NetHunter kernels. Only proceed on unlocked devices with verified Magisk/KernelSU boot images.
                    </p>
                    <ul className="space-y-1.5 text-slate-400 list-disc pl-4">
                      <li>Verify bootloader unlock state and stock boot.img backup before patching with Magisk.</li>
                      <li>Install NetHunter Store APK (`com.offsec.nethunter.store`), then NetHunter Rooted Chroot Manager.</li>
                      <li>For external Wi-Fi monitor mode or USB HID, kernel must include mac80211 injection &amp; ConfigFS HID patches.</li>
                    </ul>
                  </div>
                )}
              </div>
            </section>

            {/* Kali Package Management Quick Sheet */}
            <section className="rounded-xl border border-[#18222B] bg-[#0C1115] p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div className="space-y-1">
                <h2 className="text-sm font-semibold text-white">Kali APT &amp; Daemon Management</h2>
                <p className="text-xs text-slate-400">
                  Update kali-rolling ARM64 tools (`sudo apt update && sudo apt install -y kali-linux-nethunter`) or manage local workstation services.
                </p>
              </div>
              <div className="flex items-center gap-2 shrink-0">
                <button
                  type="button"
                  onClick={() => copyCmd('apt-full', 'sudo apt update && sudo apt full-upgrade -y')}
                  className="min-h-[42px] px-3.5 rounded-lg border border-[#1E2B36] bg-[#050708] text-xs font-mono text-slate-200 inline-flex items-center gap-1.5 cursor-pointer"
                >
                  {copiedKey === 'apt-full' ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
                  <span>{copiedKey === 'apt-full' ? 'Copied' : 'Copy apt upgrade'}</span>
                </button>
                <button
                  type="button"
                  onClick={onGoToSystem}
                  className="min-h-[42px] px-3.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-xs font-medium text-white cursor-pointer"
                >
                  Open System &amp; APT
                </button>
              </div>
            </section>
          </div>
        ) : (
          <div className="space-y-5">
            {/* Termux & Termux:API Status + Authenticated Loopback Companion */}
            <section className="grid grid-cols-1 lg:grid-cols-12 gap-5">
              <div className="lg:col-span-6 rounded-xl border border-[#18222B] bg-[#0C1115] p-5 space-y-4">
                <div className="flex items-center justify-between">
                  <h2 className="text-sm font-semibold text-white">Termux &amp; Termux:API Integration</h2>
                  <Smartphone className="w-4 h-4 text-emerald-400" />
                </div>

                <dl className="space-y-2 text-xs">
                  <div className="flex justify-between">
                    <dt className="text-slate-400">Termux App (F-Droid / GitHub)</dt>
                    <dd className="font-mono text-slate-200">
                      {env.packages.termux === 'installed'
                        ? 'Installed (com.termux)'
                        : env.packages.termux === 'not-installed'
                        ? 'Not Installed'
                        : 'Unverified (Web Preview)'}
                    </dd>
                  </div>
                  <div className="flex justify-between">
                    <dt className="text-slate-400">Termux:API Add-on</dt>
                    <dd className="font-mono text-slate-200">
                      {env.packages.termuxApi === 'installed'
                        ? 'Installed (com.termux.api)'
                        : env.packages.termuxApi === 'not-installed'
                        ? 'Not Installed'
                        : 'Unverified (Web Preview)'}
                    </dd>
                  </div>
                </dl>

                <div className="rounded-lg border border-amber-500/30 bg-amber-950/20 p-3 text-xs text-amber-200">
                  Install Termux and Termux:API strictly from F-Droid or GitHub Releases — the legacy Google Play build is unmaintained and incompatible with modern repositories.
                </div>

                <div className="space-y-2">
                  {[
                    {
                      k: 't-pkg',
                      label: 'Bootstrap Termux Storage & Core Security Pack',
                      cmd: 'termux-setup-storage && pkg update -y && pkg install -y termux-api nmap hydra dnsutils tshark python android-tools',
                    },
                    {
                      k: 't-ext',
                      label: 'Enable Termux RUN_COMMAND Bridge (~/.termux/termux.properties)',
                      cmd: 'mkdir -p ~/.termux && echo "allow-external-apps=true" >> ~/.termux/termux.properties && termux-reload-settings',
                    },
                  ].map((item) => (
                    <div key={item.k} className="rounded-lg border border-[#18222B] bg-[#050708] p-3 space-y-1">
                      <div className="flex items-center justify-between gap-2 text-xs">
                        <span className="text-slate-300">{item.label}</span>
                        <button
                          type="button"
                          onClick={() => copyCmd(item.k, item.cmd)}
                          className="text-emerald-400 hover:underline inline-flex items-center gap-1 shrink-0 cursor-pointer"
                        >
                          {copiedKey === item.k ? <Check className="w-3 h-3" /> : <Copy className="w-3 h-3" />}
                          <span>{copiedKey === item.k ? 'Copied' : 'Copy'}</span>
                        </button>
                      </div>
                      <code className="block font-mono text-xs text-emerald-400 break-all">{item.cmd}</code>
                    </div>
                  ))}
                </div>

                <div className="flex flex-wrap gap-2">
                  <button
                    type="button"
                    onClick={() => handleLaunchIntent('com.termux')}
                    className="min-h-[42px] px-3.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-xs font-medium text-white inline-flex items-center gap-1.5 cursor-pointer"
                  >
                    <ExternalLink className="w-3.5 h-3.5" />
                    <span>Launch Termux</span>
                  </button>
                  <button
                    type="button"
                    onClick={handleTestTermuxRun}
                    className="min-h-[42px] px-3.5 rounded-lg border border-[#1E2B36] bg-[#050708] text-xs text-slate-200 hover:border-emerald-500/40 cursor-pointer"
                  >
                    Test RUN_COMMAND (uname -a)
                  </button>
                </div>
              </div>

              {/* Authenticated Local Companion */}
              <div className="lg:col-span-6 rounded-xl border border-[#18222B] bg-[#0C1115] p-5 space-y-4">
                <div className="flex items-center justify-between">
                  <h2 className="text-sm font-semibold text-white">
                    Authenticated Local Companion Daemon
                  </h2>
                  <Server className="w-4 h-4 text-emerald-400" />
                </div>

                <p className="text-xs text-slate-400 leading-relaxed">
                  A browser or WebView cannot directly run OS shell binaries. To inspect real Termux binaries and execute allowlisted commands safely, run a loopback companion inside Termux with a session Bearer token (kept only in memory, never saved to disk).
                </p>

                <form onSubmit={handleVerifyCompanion} className="space-y-3">
                  <div>
                    <label htmlFor="companion-url" className="block text-xs text-slate-400 mb-1">
                      Loopback Companion Endpoint (127.0.0.1 / localhost only)
                    </label>
                    <input
                      id="companion-url"
                      type="url"
                      value={companionUrl}
                      onChange={(e) => setCompanionUrl(e.target.value)}
                      className="w-full min-h-[42px] px-3 rounded-lg border border-[#1E2B36] bg-[#050708] font-mono text-xs text-white"
                    />
                  </div>
                  <div>
                    <label htmlFor="companion-token" className="block text-xs text-slate-400 mb-1">
                      Session Bearer Token (In-Memory Only)
                    </label>
                    <input
                      id="companion-token"
                      type="password"
                      value={companionToken}
                      onChange={(e) => onChangeCompanionToken(e.target.value)}
                      placeholder="Enter token matching KALI_SPARK_TOKEN"
                      className="w-full min-h-[42px] px-3 rounded-lg border border-[#1E2B36] bg-[#050708] font-mono text-xs text-white"
                    />
                  </div>
                  <button
                    type="submit"
                    disabled={probing}
                    className="min-h-[44px] px-4 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-xs font-semibold text-white cursor-pointer disabled:opacity-60"
                  >
                    {probing ? 'Probing Loopback...' : 'Verify Companion Connection'}
                  </button>
                </form>

                <div className="rounded-lg border border-[#18222B] bg-[#050708] p-3 text-xs space-y-1">
                  <div className="flex items-center justify-between">
                    <span className="text-slate-400">Companion Status</span>
                    <span className={env.companion.connected ? 'text-emerald-400 font-medium' : 'text-amber-400 font-medium'}>
                      {env.companion.connected
                        ? `Connected (${env.companion.availableBinaries.length} binaries verified)`
                        : 'Disconnected — Not Verified'}
                    </span>
                  </div>
                  {env.companion.lastError && (
                    <p className="text-rose-400">{env.companion.lastError}</p>
                  )}
                </div>

                <div className="rounded-lg border border-[#18222B] bg-[#050708] p-3 space-y-2">
                  <div className="flex items-center justify-between text-xs">
                    <span className="text-slate-300 font-medium">companion.py (Termux Helper)</span>
                    <button
                      type="button"
                      onClick={() => copyCmd('comp-py', TERMUX_COMPANION_SCRIPT)}
                      className="text-emerald-400 hover:underline inline-flex items-center gap-1 cursor-pointer"
                    >
                      {copiedKey === 'comp-py' ? <Check className="w-3 h-3" /> : <Copy className="w-3 h-3" />}
                      <span>{copiedKey === 'comp-py' ? 'Copied Script' : 'Copy Script'}</span>
                    </button>
                  </div>
                  <pre className="font-mono text-[11px] text-slate-400 max-h-28 overflow-y-auto kali-scroll whitespace-pre-wrap">
                    {TERMUX_COMPANION_SCRIPT}
                  </pre>
                </div>
              </div>
            </section>

            {/* Termux:API Hardware Commands */}
            <section className="rounded-xl border border-[#18222B] bg-[#0C1115] p-5 space-y-3">
              <h2 className="text-sm font-semibold text-white">Termux:API Quick Commands</h2>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                {[
                  { id: 'ta-batt', title: 'Battery Telemetry', cmd: 'termux-battery-status' },
                  { id: 'ta-wifi', title: 'Wi-Fi Connection Info', cmd: 'termux-wifi-connectioninfo' },
                  { id: 'ta-net', title: 'Telephony / SIM Info', cmd: 'termux-telephony-deviceinfo' },
                ].map((c) => (
                  <div key={c.id} className="rounded-lg border border-[#18222B] bg-[#050708] p-3 flex items-center justify-between gap-2">
                    <div className="min-w-0">
                      <div className="text-xs font-medium text-white">{c.title}</div>
                      <code className="font-mono text-xs text-emerald-400 truncate block">{c.cmd}</code>
                    </div>
                    <button
                      type="button"
                      onClick={() => copyCmd(c.id, c.cmd)}
                      aria-label={`Copy ${c.title}`}
                      className="min-h-[36px] min-w-[36px] rounded-lg border border-[#1E2B36] flex items-center justify-center text-slate-300 hover:text-emerald-400 shrink-0 cursor-pointer"
                    >
                      {copiedKey === c.id ? <CheckCircle2 className="w-4 h-4 text-emerald-400" /> : <Copy className="w-4 h-4" />}
                    </button>
                  </div>
                ))}
              </div>
            </section>
          </div>
        )}
      </div>
    </div>
  );
};
