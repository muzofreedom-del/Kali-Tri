import React, { useState } from 'react';
import {
  Terminal,
  Monitor,
  Smartphone,
  History,
  BookText,
  Copy,
  Check,
  ShieldAlert,
  Play,
  ExternalLink,
  X,
} from 'lucide-react';
import { ShellState } from '../core/kaliShell';
import { RunnerTarget } from '../core/kaliCatalog';
import {
  dispatchTermuxRunCommand,
  EnvironmentStatus,
  executeCompanionCommand,
  launchNativeAndroidPackage,
} from '../core/androidEnvironment';
import { assessCommandSafety } from '../core/workstationTools';
import { TerminalApp } from './TerminalApp';

export type CommandProfile = 'kali' | 'termux' | 'kex';

interface CommandCentreViewProps {
  profile: CommandProfile;
  onChangeProfile: (p: CommandProfile) => void;
  env: EnvironmentStatus;
  companionToken: string;
  shellState: ShellState;
  onUpdateShellState: (next: ShellState) => void;
  pendingCommand: string | null;
  onConsumePendingCommand: () => void;
  onNavigateTarget: (target: RunnerTarget) => void;
  onLock: () => void;
  onProbeKex: (port: number) => void;
}

const TERMUX_PRESETS = [
  { label: 'Device Info', cmd: 'uname -a', desc: 'Print Android kernel & ARM64 architecture' },
  { label: 'Battery Status', cmd: 'termux-battery-status', desc: 'Query hardware battery via Termux:API' },
  { label: 'Wi-Fi Info', cmd: 'termux-wifi-connectioninfo', desc: 'Inspect active SSID, BSSID, and link speed' },
  { label: 'Bootstrap NetHunter', cmd: 'nethunter', desc: 'Attach to Kali NetHunter Rootless session' },
  { label: 'Install Core Pack', cmd: 'pkg install nmap hydra dnsutils tshark', desc: 'Install primary rootless CLI tools' },
];

const KEX_PRESETS = [
  { label: 'Start KeX Window', cmd: 'nethunter kex', desc: 'Start NetHunter KeX VNC server' },
  { label: 'KeX Status', cmd: 'nethunter kex status', desc: 'Check active VNC PID and display port' },
  { label: 'Stop KeX Server', cmd: 'nethunter kex stop', desc: 'Gracefully terminate KeX session' },
  { label: 'Rootless VNC :1', cmd: 'vncserver :1 -geometry 1600x720 -localhost yes', desc: 'Bind VNC to loopback port 5901' },
];

export const CommandCentreView: React.FC<CommandCentreViewProps> = ({
  profile,
  onChangeProfile,
  env,
  companionToken,
  shellState,
  onUpdateShellState,
  pendingCommand,
  onConsumePendingCommand,
  onNavigateTarget,
  onLock,
  onProbeKex,
}) => {
  const [termuxCmd, setTermuxCmd] = useState('termux-battery-status');
  const [kexCmd, setKexCmd] = useState('nethunter kex status');
  const [externalHistory, setExternalHistory] = useState<string[]>([
    'termux-battery-status',
    'pkg update',
    'nethunter kex status',
  ]);
  const [execLog, setExecLog] = useState<Array<{ time: string; target: string; command: string; status: string }>>([]);
  const [showDocs, setShowDocs] = useState(false);
  const [showHistory, setShowHistory] = useState(false);
  const [copiedCmd, setCopiedCmd] = useState<string | null>(null);
  const [confirmRequest, setConfirmRequest] = useState<{
    profile: 'termux' | 'kex';
    command: string;
    method: 'termux-intent' | 'companion';
    reason: string;
    executable: string;
    args: string[];
  } | null>(null);
  const [dispatchError, setDispatchError] = useState<string | null>(null);

  const copyCommand = async (key: string, text: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedCmd(key);
      window.setTimeout(() => setCopiedCmd(null), 1500);
    } catch {
      // Ignore
    }
  };

  const recordLog = (target: string, command: string, status: string) => {
    const time = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' });
    setExecLog((prev) => [{ time, target, command, status }, ...prev.slice(0, 14)]);
    setExternalHistory((prev) => (prev[0] === command ? prev : [command, ...prev.slice(0, 19)]));
  };

  const requestExternalDispatch = (
    targetProfile: 'termux' | 'kex',
    command: string,
    method: 'termux-intent' | 'companion'
  ) => {
    setDispatchError(null);
    const safety = assessCommandSafety(command, targetProfile);
    if (!safety.allowed) {
      setDispatchError(safety.reason);
      return;
    }
    if (method === 'companion' && !env.companion.connected) {
      setDispatchError('Loopback companion is not connected. Verify connection in Termux Hub first or copy the command.');
      return;
    }
    setConfirmRequest({
      profile: targetProfile,
      command: command.trim(),
      method,
      reason: safety.reason,
      executable: safety.executable,
      args: safety.args,
    });
  };

  const confirmAndRunExternal = async () => {
    if (!confirmRequest) return;
    const req = confirmRequest;
    setConfirmRequest(null);

    if (req.method === 'termux-intent') {
      const res = dispatchTermuxRunCommand(req.executable, req.args, false);
      recordLog('Termux RUN_COMMAND Intent', req.command, res.message);
    } else {
      const res = await executeCompanionCommand(
        env.companion.url,
        companionToken,
        req.profile,
        req.command
      );
      recordLog('Authenticated Companion', req.command, res.output);
    }
  };

  const executionStatusLabel =
    profile === 'kali'
      ? 'Interactive Local NetHunter Sandbox (Virtual FS)'
      : env.companion.connected
      ? `Companion Verified (${env.companion.url})`
      : env.runtimeMode === 'android-apk'
      ? 'Android Native Intent Ready (Requires Confirmation)'
      : 'Browser Preview — Copy Commands or Connect Companion';

  return (
    <div className="flex-1 flex flex-col overflow-hidden bg-[#050708]">
      {/* Profile Tabs & Execution Status Header */}
      <div className="px-4 sm:px-6 lg:px-8 pt-3.5 pb-3 border-b border-[#18222B] shrink-0">
        <div className="max-w-7xl mx-auto space-y-2.5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h1 className="text-lg sm:text-xl font-semibold text-white">Unified Command Centre</h1>
              <p className="text-xs text-slate-400">
                Execution status: <span className="text-emerald-400 font-medium">{executionStatusLabel}</span>
              </p>
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setShowHistory((h) => !h)}
                className={`min-h-[38px] px-3 rounded-lg border text-xs font-medium inline-flex items-center gap-1.5 cursor-pointer ${
                  showHistory
                    ? 'border-emerald-500 text-emerald-300 bg-emerald-950/30'
                    : 'border-[#18222B] bg-[#0C1115] text-slate-300'
                }`}
              >
                <History className="w-3.5 h-3.5" />
                <span>History</span>
              </button>
              <button
                type="button"
                onClick={() => setShowDocs((d) => !d)}
                className={`min-h-[38px] px-3 rounded-lg border text-xs font-medium inline-flex items-center gap-1.5 cursor-pointer ${
                  showDocs
                    ? 'border-emerald-500 text-emerald-300 bg-emerald-950/30'
                    : 'border-[#18222B] bg-[#0C1115] text-slate-300'
                }`}
              >
                <BookText className="w-3.5 h-3.5" />
                <span>Docs</span>
              </button>
            </div>
          </div>

          <div className="flex items-center gap-1.5 overflow-x-auto kali-scroll" role="tablist" aria-label="Terminal profiles">
            {[
              { id: 'kali' as const, label: 'Kali Terminal', icon: <Terminal className="w-4 h-4" /> },
              { id: 'termux' as const, label: 'Termux Terminal', icon: <Smartphone className="w-4 h-4" /> },
              { id: 'kex' as const, label: 'KeX Desktop Launcher', icon: <Monitor className="w-4 h-4" /> },
            ].map((tab) => (
              <button
                key={tab.id}
                type="button"
                role="tab"
                aria-selected={profile === tab.id}
                onClick={() => {
                  onChangeProfile(tab.id);
                  setDispatchError(null);
                }}
                className={`min-h-[40px] px-3.5 rounded-lg text-xs font-semibold inline-flex items-center gap-2 whitespace-nowrap shrink-0 cursor-pointer ${
                  profile === tab.id
                    ? 'bg-emerald-600 text-white'
                    : 'bg-[#0C1115] border border-[#18222B] text-slate-300 hover:border-emerald-500/40'
                }`}
              >
                {tab.icon}
                <span>{tab.label}</span>
              </button>
            ))}
          </div>

          {showDocs && (
            <div className="rounded-xl border border-[#18222B] bg-[#0C1115] p-3.5 text-xs text-slate-300 space-y-1">
              <div className="font-semibold text-white">Security &amp; Profile Documentation</div>
              <p className="text-slate-400">
                <strong className="text-emerald-400">Kali Terminal</strong> runs an in-memory ARM64 Zsh sandbox synced with Kali Files and System Services.{' '}
                <strong className="text-emerald-400">Termux Terminal</strong> and <strong className="text-emerald-400">KeX Launcher</strong> validate single commands, block shell chaining operators (`;`, `&&`, `|`), and require explicit confirmation before invoking Android Intents or your authenticated loopback companion.
              </p>
            </div>
          )}

          {showHistory && (
            <div className="rounded-xl border border-[#18222B] bg-[#0C1115] p-3.5 space-y-2">
              <div className="text-xs font-semibold text-white">Recent Commands</div>
              <div className="flex flex-wrap gap-1.5">
                {Array.from(new Set([...shellState.history.slice(-6).reverse(), ...externalHistory.slice(0, 6)])).map((cmd) => (
                  <button
                    key={cmd}
                    type="button"
                    onClick={() => {
                      if (profile === 'termux') setTermuxCmd(cmd);
                      else if (profile === 'kex') setKexCmd(cmd);
                      else copyCommand(`hist-${cmd}`, cmd);
                    }}
                    className="px-2.5 py-1.5 rounded-lg border border-[#1E2B36] bg-[#050708] font-mono text-xs text-emerald-400 hover:border-emerald-500/50 cursor-pointer"
                  >
                    {cmd}
                  </button>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Active Profile Workspace */}
      {profile === 'kali' ? (
        <TerminalApp
          shellState={shellState}
          onUpdateShellState={onUpdateShellState}
          pendingCommand={pendingCommand}
          onConsumePendingCommand={onConsumePendingCommand}
          onNavigateTarget={onNavigateTarget}
          onLock={onLock}
        />
      ) : (
        <div className="flex-1 overflow-y-auto kali-scroll px-4 sm:px-6 lg:px-8 py-5">
          <div className="max-w-5xl mx-auto space-y-5">
            {dispatchError && (
              <div
                role="alert"
                className="rounded-xl border border-rose-500/40 bg-rose-950/25 px-4 py-3 text-xs text-rose-200 flex items-center justify-between gap-3"
              >
                <span>{dispatchError}</span>
                <button
                  type="button"
                  onClick={() => setDispatchError(null)}
                  className="text-rose-300 hover:underline shrink-0 cursor-pointer"
                >
                  Dismiss
                </button>
              </div>
            )}

            <div className="rounded-xl border border-[#18222B] bg-[#0C1115] p-5 space-y-4">
              <div className="flex items-center justify-between gap-2">
                <h2 className="text-sm font-semibold text-white">
                  {profile === 'termux' ? 'Termux Command Profile (Android 16)' : 'KeX VNC Launcher Profile'}
                </h2>
                <div className="flex items-center gap-2">
                  {profile === 'kex' && (
                    <button
                      type="button"
                      onClick={() => onProbeKex(env.kexServer.port)}
                      className="min-h-[36px] px-3 rounded-lg border border-[#1E2B36] text-xs text-emerald-400 hover:border-emerald-500/40 cursor-pointer"
                    >
                      Verify VNC :{env.kexServer.port}
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => {
                      const pkg = profile === 'termux' ? 'com.termux' : 'com.offsec.nethunter.kex';
                      const res = launchNativeAndroidPackage(pkg);
                      recordLog('Android Intent', `Launch ${pkg}`, res.message);
                    }}
                    className="min-h-[36px] px-3 rounded-lg border border-[#1E2B36] text-xs text-slate-200 hover:border-emerald-500/40 inline-flex items-center gap-1.5 cursor-pointer"
                  >
                    <ExternalLink className="w-3.5 h-3.5" />
                    <span>{profile === 'termux' ? 'Open Termux' : 'Open KeX Client'}</span>
                  </button>
                </div>
              </div>

              <div>
                <label htmlFor="ext-cmd-input" className="block text-xs text-slate-400 mb-1.5">
                  Single Validated Command (Confirmation required before external execution)
                </label>
                <div className="flex flex-col sm:flex-row gap-2">
                  <input
                    id="ext-cmd-input"
                    type="text"
                    value={profile === 'termux' ? termuxCmd : kexCmd}
                    onChange={(e) =>
                      profile === 'termux' ? setTermuxCmd(e.target.value) : setKexCmd(e.target.value)
                    }
                    className="flex-1 min-h-[44px] px-3.5 rounded-xl border border-[#1E2B36] bg-[#050708] font-mono text-xs sm:text-sm text-emerald-400 focus:outline-none focus:ring-1 focus:ring-emerald-500"
                  />
                  <button
                    type="button"
                    onClick={() =>
                      copyCommand('main-ext', profile === 'termux' ? termuxCmd : kexCmd)
                    }
                    className="min-h-[44px] px-3.5 rounded-xl border border-[#1E2B36] bg-[#050708] text-xs font-medium text-slate-200 inline-flex items-center justify-center gap-1.5 cursor-pointer"
                  >
                    {copiedCmd === 'main-ext' ? (
                      <Check className="w-4 h-4 text-emerald-400" />
                    ) : (
                      <Copy className="w-4 h-4" />
                    )}
                    <span>{copiedCmd === 'main-ext' ? 'Copied' : 'Copy'}</span>
                  </button>
                </div>
              </div>

              <div className="flex flex-wrap gap-2.5">
                <button
                  type="button"
                  onClick={() =>
                    requestExternalDispatch(
                      profile,
                      profile === 'termux' ? termuxCmd : kexCmd,
                      'termux-intent'
                    )
                  }
                  className="min-h-[44px] px-4 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-semibold inline-flex items-center gap-2 cursor-pointer"
                >
                  <Play className="w-3.5 h-3.5" />
                  <span>Dispatch via Termux Intent</span>
                </button>
                <button
                  type="button"
                  onClick={() =>
                    requestExternalDispatch(
                      profile,
                      profile === 'termux' ? termuxCmd : kexCmd,
                      'companion'
                    )
                  }
                  className="min-h-[44px] px-4 rounded-xl border border-[#1E2B36] bg-[#050708] hover:border-emerald-500/40 text-xs font-medium text-emerald-400 inline-flex items-center gap-2 cursor-pointer"
                >
                  <ShieldAlert className="w-3.5 h-3.5" />
                  <span>Run via Authenticated Companion</span>
                </button>
              </div>
            </div>

            {/* Preset Commands for this Profile */}
            <div className="rounded-xl border border-[#18222B] bg-[#0C1115] p-5 space-y-3">
              <h3 className="text-xs font-semibold text-white">
                {profile === 'termux' ? 'Verified Termux Presets' : 'KeX Desktop Presets'}
              </h3>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                {(profile === 'termux' ? TERMUX_PRESETS : KEX_PRESETS).map((preset) => (
                  <div
                    key={preset.label}
                    className="rounded-lg border border-[#18222B] bg-[#050708] p-3 flex items-center justify-between gap-3"
                  >
                    <div className="min-w-0">
                      <div className="text-xs font-semibold text-white">{preset.label}</div>
                      <code className="font-mono text-xs text-emerald-400 block truncate">{preset.cmd}</code>
                      <div className="text-[11px] text-slate-400 mt-0.5">{preset.desc}</div>
                    </div>
                    <div className="flex items-center gap-1.5 shrink-0">
                      <button
                        type="button"
                        onClick={() => copyCommand(preset.label, preset.cmd)}
                        aria-label={`Copy ${preset.label}`}
                        className="min-h-[36px] min-w-[36px] rounded-lg border border-[#1E2B36] flex items-center justify-center text-slate-300 hover:text-emerald-400 cursor-pointer"
                      >
                        {copiedCmd === preset.label ? (
                          <Check className="w-3.5 h-3.5 text-emerald-400" />
                        ) : (
                          <Copy className="w-3.5 h-3.5" />
                        )}
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          profile === 'termux' ? setTermuxCmd(preset.cmd) : setKexCmd(preset.cmd)
                        }
                        className="min-h-[36px] px-2.5 rounded-lg bg-[#141C23] hover:bg-emerald-600 text-xs text-slate-200 hover:text-white cursor-pointer"
                      >
                        Load
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* Execution Audit Log */}
            <div className="rounded-xl border border-[#18222B] bg-[#0C1115] p-5 space-y-2.5">
              <h3 className="text-xs font-semibold text-white">Execution Status Log</h3>
              {execLog.length === 0 ? (
                <p className="text-xs text-slate-400">
                  No external intents dispatched yet. Commands require confirmation and run only inside Android APK or connected companion.
                </p>
              ) : (
                <div className="divide-y divide-[#18222B] font-mono text-xs">
                  {execLog.map((entry, idx) => (
                    <div key={`${entry.time}-${idx}`} className="py-2 space-y-0.5">
                      <div className="text-slate-400">
                        [{entry.time}] {entry.target} · <span className="text-emerald-400">{entry.command}</span>
                      </div>
                      <div className="text-slate-200">{entry.status}</div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Explicit Confirmation Modal for External / Sensitive Command Execution */}
      {confirmRequest && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="confirm-cmd-title"
          className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm flex items-center justify-center p-4"
        >
          <div className="w-full max-w-md rounded-2xl border border-[#1E2B36] bg-[#0C1115] p-5 space-y-4">
            <div className="flex items-start justify-between gap-3">
              <div>
                <h2 id="confirm-cmd-title" className="text-base font-semibold text-white">
                  Confirm Command Dispatch
                </h2>
                <p className="text-xs text-slate-400 mt-0.5">
                  Target: {confirmRequest.method === 'termux-intent' ? 'Termux RUN_COMMAND Intent' : 'Authenticated Loopback Companion'}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setConfirmRequest(null)}
                aria-label="Cancel confirmation"
                className="min-h-[36px] min-w-[36px] rounded-lg flex items-center justify-center text-slate-400 hover:text-white cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="rounded-lg border border-[#18222B] bg-[#050708] p-3 font-mono text-xs text-emerald-400 break-all">
              {confirmRequest.command}
            </div>

            <p className="text-xs text-slate-300 leading-relaxed">{confirmRequest.reason}</p>

            <div className="flex items-center justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setConfirmRequest(null)}
                className="min-h-[42px] px-4 rounded-xl border border-[#1E2B36] text-xs font-medium text-slate-300 hover:text-white cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={confirmAndRunExternal}
                className="min-h-[42px] px-4 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-xs font-semibold text-white cursor-pointer"
              >
                Confirm &amp; Dispatch
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
