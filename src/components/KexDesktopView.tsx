import React, { useState } from 'react';
import {
  Monitor,
  RefreshCw,
  Copy,
  Check,
  ExternalLink,
  AlertTriangle,
  ShieldCheck,
  Terminal,
} from 'lucide-react';
import {
  EnvironmentStatus,
  launchNativeAndroidPackage,
} from '../core/androidEnvironment';
import {
  buildKexLaunchCommand,
  KEX_RESOLUTIONS,
} from '../core/workstationTools';

interface KexDesktopViewProps {
  env: EnvironmentStatus;
  onProbeKex: (port: number) => void;
  onSendToCommand: (profile: 'kali' | 'termux' | 'kex', cmd: string) => void;
}

export const KexDesktopView: React.FC<KexDesktopViewProps> = ({
  env,
  onProbeKex,
  onSendToCommand,
}) => {
  const [selectedResId, setSelectedResId] = useState(KEX_RESOLUTIONS[0].id);
  const [port, setPort] = useState(env.kexServer.port || 5901);
  const [localhostOnly, setLocalhostOnly] = useState(true);
  const [mode, setMode] = useState<'window' | 'rootless-vnc'>('rootless-vnc');
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [launchFeedback, setLaunchFeedback] = useState<string | null>(null);

  const selectedRes = KEX_RESOLUTIONS.find((r) => r.id === selectedResId) ?? KEX_RESOLUTIONS[0];
  const generatedStartCmd = buildKexLaunchCommand({
    mode,
    geometry: selectedRes.geometry,
    dpi: selectedRes.dpi,
    localhostOnly,
  });

  const copyText = async (id: string, text: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedId(id);
      window.setTimeout(() => setCopiedId(null), 1600);
    } catch {
      // Ignore
    }
  };

  const handleLaunchKexApp = () => {
    const res = launchNativeAndroidPackage('com.offsec.nethunter.kex');
    setLaunchFeedback(res.message);
  };

  const statusTone =
    env.kexServer.state === 'running'
      ? 'text-emerald-400'
      : env.kexServer.state === 'stopped'
      ? 'text-rose-400'
      : 'text-amber-400';

  const statusText =
    env.kexServer.state === 'running'
      ? `Running on 127.0.0.1:${env.kexServer.port}`
      : env.kexServer.state === 'stopped'
      ? `Stopped (Port ${env.kexServer.port} Refused)`
      : 'Not Verified (Browser Mode)';

  return (
    <div className="flex-1 overflow-y-auto kali-scroll px-4 sm:px-6 lg:px-8 py-5 sm:py-7 bg-[#050708]">
      <div className="max-w-6xl mx-auto space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h1 className="text-xl sm:text-2xl font-semibold text-white">
              NetHunter KeX Desktop Manager
            </h1>
            <p className="text-xs sm:text-sm text-slate-400 mt-1">
              Full XFCE Kali graphical desktop over VNC for TECNO Android 16 · Never reports running without verification
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => onProbeKex(port)}
              className="min-h-[44px] px-4 rounded-xl border border-[#1E2B36] bg-[#0C1115] hover:border-emerald-500/50 text-xs font-medium text-emerald-400 inline-flex items-center gap-2 cursor-pointer"
            >
              <RefreshCw className="w-4 h-4" />
              <span>Verify Server Status</span>
            </button>
            <button
              type="button"
              onClick={handleLaunchKexApp}
              className="min-h-[44px] px-4 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-xs font-semibold text-white inline-flex items-center gap-2 cursor-pointer"
            >
              <ExternalLink className="w-4 h-4" />
              <span>Launch KeX Client</span>
            </button>
          </div>
        </div>

        {launchFeedback && (
          <div
            role="status"
            className="rounded-xl border border-[#1E2B36] bg-[#0C1115] px-4 py-3 text-xs text-slate-200 flex items-center justify-between gap-3"
          >
            <span>{launchFeedback}</span>
            <button
              type="button"
              onClick={() => setLaunchFeedback(null)}
              className="text-emerald-400 hover:underline shrink-0 cursor-pointer"
            >
              Dismiss
            </button>
          </div>
        )}

        {/* Honest Server Status + Connection Details */}
        <section className="grid grid-cols-1 lg:grid-cols-12 gap-5">
          <div className="lg:col-span-5 rounded-xl border border-[#18222B] bg-[#0C1115] p-5 space-y-4">
            <div className="flex items-start justify-between gap-3">
              <div>
                <div className="text-xs text-slate-400">VNC Server Status</div>
                <div className={`mt-1 text-base font-semibold ${statusTone}`}>{statusText}</div>
              </div>
              <Monitor className="w-5 h-5 text-emerald-400 shrink-0" />
            </div>

            <p className="text-xs text-slate-400 leading-relaxed">{env.kexServer.detail}</p>

            <dl className="pt-3 border-t border-[#18222B] space-y-2 text-xs">
              <div className="flex justify-between">
                <dt className="text-slate-400">KeX Android Client</dt>
                <dd className="font-mono text-slate-200">
                  {env.packages.kex === 'installed'
                    ? 'Installed (com.offsec.nethunter.kex)'
                    : env.packages.kex === 'not-installed'
                    ? 'Not Installed'
                    : 'Unverified in Browser'}
                </dd>
              </div>
              <div className="flex justify-between">
                <dt className="text-slate-400">VNC Endpoint</dt>
                <dd className="font-mono text-emerald-400 tabular-nums">127.0.0.1:{port}</dd>
              </div>
              <div className="flex justify-between">
                <dt className="text-slate-400">Last Probe</dt>
                <dd className="font-mono text-slate-300 tabular-nums">
                  {env.kexServer.checkedAt ?? 'Never probed'}
                </dd>
              </div>
            </dl>
          </div>

          {/* Display Resolution & Start Generator */}
          <div className="lg:col-span-7 rounded-xl border border-[#18222B] bg-[#0C1115] p-5 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 className="text-sm font-semibold text-white">
                Display Resolution &amp; Start Command Builder
              </h2>
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => setMode('rootless-vnc')}
                  className={`min-h-[36px] px-3 rounded-lg text-xs font-medium cursor-pointer ${
                    mode === 'rootless-vnc'
                      ? 'bg-emerald-600 text-white'
                      : 'bg-[#050708] border border-[#1E2B36] text-slate-300'
                  }`}
                >
                  Rootless TigerVNC
                </button>
                <button
                  type="button"
                  onClick={() => setMode('window')}
                  className={`min-h-[36px] px-3 rounded-lg text-xs font-medium cursor-pointer ${
                    mode === 'window'
                      ? 'bg-emerald-600 text-white'
                      : 'bg-[#050708] border border-[#1E2B36] text-slate-300'
                  }`}
                >
                  NetHunter CLI
                </button>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              {KEX_RESOLUTIONS.map((res) => {
                const active = res.id === selectedResId;
                return (
                  <button
                    key={res.id}
                    type="button"
                    onClick={() => setSelectedResId(res.id)}
                    className={`p-3 rounded-lg border text-left transition-colors cursor-pointer ${
                      active
                        ? 'border-emerald-500 bg-emerald-950/25'
                        : 'border-[#1E2B36] bg-[#050708] hover:border-slate-600'
                    }`}
                  >
                    <div className="text-xs font-semibold text-white">{res.label}</div>
                    <div className="font-mono text-xs text-emerald-400 mt-0.5 tabular-nums">
                      {res.geometry} · {res.dpi} DPI
                    </div>
                  </button>
                );
              })}
            </div>

            <div className="flex flex-wrap items-center justify-between gap-3 text-xs">
              <label className="inline-flex items-center gap-2 text-slate-300 cursor-pointer">
                <input
                  type="checkbox"
                  checked={localhostOnly}
                  onChange={(e) => setLocalhostOnly(e.target.checked)}
                  className="accent-emerald-500 w-4 h-4"
                />
                <span>Bind strictly to 127.0.0.1 (-localhost yes, recommended on public Wi-Fi)</span>
              </label>

              <div className="flex items-center gap-2">
                <label htmlFor="kex-port-select" className="text-slate-400">
                  VNC Port
                </label>
                <select
                  id="kex-port-select"
                  value={port}
                  onChange={(e) => setPort(Number(e.target.value))}
                  className="min-h-[36px] px-2.5 rounded-lg border border-[#1E2B36] bg-[#050708] font-mono text-xs text-white"
                >
                  <option value={5901}>5901 (:1)</option>
                  <option value={5902}>5902 (:2)</option>
                  <option value={5900}>5900 (:0)</option>
                </select>
              </div>
            </div>

            <div className="rounded-lg border border-[#1E2B36] bg-[#050708] p-3 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <code className="font-mono text-xs text-emerald-400 break-all">{generatedStartCmd}</code>
              <div className="flex items-center gap-2 shrink-0">
                <button
                  type="button"
                  onClick={() => copyText('start-cmd', generatedStartCmd)}
                  className="min-h-[38px] px-3 rounded-lg border border-[#1E2B36] text-xs text-slate-200 hover:border-emerald-500/40 inline-flex items-center gap-1.5 cursor-pointer"
                >
                  {copiedId === 'start-cmd' ? (
                    <Check className="w-3.5 h-3.5 text-emerald-400" />
                  ) : (
                    <Copy className="w-3.5 h-3.5" />
                  )}
                  <span>{copiedId === 'start-cmd' ? 'Copied' : 'Copy'}</span>
                </button>
                <button
                  type="button"
                  onClick={() => onSendToCommand('kex', generatedStartCmd)}
                  className="min-h-[38px] px-3 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-xs font-medium text-white inline-flex items-center gap-1.5 cursor-pointer"
                >
                  <Terminal className="w-3.5 h-3.5" />
                  <span>Command Centre</span>
                </button>
              </div>
            </div>
          </div>
        </section>

        {/* Installation, Start/Stop & Connection Guidance */}
        <section className="grid grid-cols-1 lg:grid-cols-2 gap-5">
          <div className="rounded-xl border border-[#18222B] bg-[#0C1115] p-5 space-y-3">
            <h2 className="text-sm font-semibold text-white">
              Installation &amp; Start / Stop Reference
            </h2>
            {[
              {
                id: 'inst',
                title: '1. Install KeX inside NetHunter',
                cmd: 'sudo apt update && sudo apt install -y kali-win-kex tigervnc-standalone-server dbus-x11',
              },
              {
                id: 'passwd',
                title: '2. Set VNC Password (First Run)',
                cmd: 'nethunter kex passwd',
              },
              {
                id: 'status',
                title: '3. Check Server Status',
                cmd: 'nethunter kex status',
              },
              {
                id: 'stop',
                title: '4. Cleanly Stop KeX Server',
                cmd: 'nethunter kex stop && vncserver -kill :1',
              },
            ].map((item) => (
              <div key={item.id} className="rounded-lg border border-[#18222B] bg-[#050708] p-3 space-y-1.5">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-medium text-slate-300">{item.title}</span>
                  <button
                    type="button"
                    onClick={() => copyText(item.id, item.cmd)}
                    className="text-xs text-emerald-400 hover:underline inline-flex items-center gap-1 cursor-pointer"
                  >
                    {copiedId === item.id ? <Check className="w-3 h-3" /> : <Copy className="w-3 h-3" />}
                    <span>{copiedId === item.id ? 'Copied' : 'Copy'}</span>
                  </button>
                </div>
                <code className="block font-mono text-xs text-emerald-400 break-all">{item.cmd}</code>
              </div>
            ))}
          </div>

          {/* Connection Guidance & TECNO Android 16 Troubleshooting */}
          <div className="rounded-xl border border-[#18222B] bg-[#0C1115] p-5 space-y-4">
            <h2 className="text-sm font-semibold text-white">
              TECNO Android 16 Troubleshooting
            </h2>

            <div className="space-y-3 text-xs text-slate-300">
              <div className="rounded-lg border border-[#18222B] bg-[#050708] p-3 space-y-1.5">
                <div className="font-semibold text-amber-400 flex items-center gap-1.5">
                  <AlertTriangle className="w-3.5 h-3.5" />
                  <span>Signal 9 / Phantom Process Killer Fix (Android 12–16)</span>
                </div>
                <p className="text-slate-400">
                  Android 16 aggressively kills background proot/KeX processes once child processes exceed 32. Run via Wireless ADB:
                </p>
                <div className="flex items-center justify-between gap-2 pt-1">
                  <code className="font-mono text-[11px] text-emerald-400 break-all">
                    adb shell &quot;/system/bin/device_config put activity_manager max_phantom_processes 2147483647&quot;
                  </code>
                  <button
                    type="button"
                    onClick={() =>
                      copyText(
                        'phantom',
                        'adb shell "/system/bin/device_config put activity_manager max_phantom_processes 2147483647"'
                      )
                    }
                    className="text-xs text-emerald-400 hover:underline shrink-0 cursor-pointer"
                  >
                    {copiedId === 'phantom' ? 'Copied' : 'Copy'}
                  </button>
                </div>
              </div>

              <div className="rounded-lg border border-[#18222B] bg-[#050708] p-3 space-y-1">
                <div className="font-semibold text-white flex items-center gap-1.5">
                  <ShieldCheck className="w-3.5 h-3.5 text-emerald-400" />
                  <span>Connecting in KeX Client</span>
                </div>
                <p className="text-slate-400">
                  Open the NetHunter KeX Android app → Host: <code className="text-emerald-400">127.0.0.1</code> → Port:{' '}
                  <code className="text-emerald-400">{port}</code> → Username: <code className="text-emerald-400">kali</code> → Enter the VNC password set by <code className="text-emerald-400">nethunter kex passwd</code>.
                </p>
              </div>

              <div className="rounded-lg border border-[#18222B] bg-[#050708] p-3 space-y-1">
                <div className="font-semibold text-white">Gray / Black Screen on Connect</div>
                <p className="text-slate-400">
                  Remove stale X locks inside Kali before restarting: <code className="text-emerald-400">rm -f /tmp/.X1-lock /tmp/.X11-unix/X1</code> and ensure <code className="text-emerald-400">dbus-x11</code> is installed.
                </p>
              </div>
            </div>
          </div>
        </section>
      </div>
    </div>
  );
};
