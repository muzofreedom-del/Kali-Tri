import React, { useEffect, useState } from 'react';
import {
  Terminal,
  ShieldAlert,
  Monitor,
  Smartphone,
  HardDrive,
  Battery,
  Wifi,
  Lock,
  ArrowUpRight,
  FolderOpen,
  Settings,
  Cpu,
  Radar,
  Globe,
  KeyRound,
  Binary,
  Bug,
} from 'lucide-react';
import { EnvironmentStatus } from '../core/androidEnvironment';
import { evaluateToolAvailability, KaliTool, RunnerTarget } from '../core/kaliCatalog';
import { ToolboxDomain } from '../core/workstationTools';
import { getToolAccentClass, ToolIcon } from './ToolIcon';

interface DashboardViewProps {
  env: EnvironmentStatus;
  allTools: KaliTool[];
  pinnedTools: KaliTool[];
  recentToolIds: string[];
  monitorMode: boolean;
  onLaunchTool: (tool: KaliTool) => void;
  onSelectCategory: (domain: ToolboxDomain) => void;
  onNavigateView: (
    view:
      | 'toolbox'
      | 'command'
      | 'kex'
      | 'learn'
      | 'nethunter'
      | 'termux'
      | 'files'
      | 'system'
      | 'settings'
      | RunnerTarget
  ) => void;
  onLock: () => void;
}

const DOMAIN_META: Array<{ domain: ToolboxDomain; subtitle: string; icon: React.ReactNode }> = [
  { domain: 'Network', subtitle: 'Nmap, Netcat, DNS, TShark', icon: <Radar className="w-4 h-4 text-emerald-400" /> },
  { domain: 'Web', subtitle: 'Burp, ZAP, FFuf, SQLmap', icon: <Globe className="w-4 h-4 text-emerald-400" /> },
  { domain: 'Wireless', subtitle: 'Aircrack-ng, Wi-Fi, HID', icon: <Wifi className="w-4 h-4 text-emerald-400" /> },
  { domain: 'Password', subtitle: 'John, Hashcat, Hydra', icon: <KeyRound className="w-4 h-4 text-emerald-400" /> },
  { domain: 'Forensics', subtitle: 'Sleuth Kit, Binwalk, EXIF', icon: <Binary className="w-4 h-4 text-emerald-400" /> },
  { domain: 'Malware', subtitle: 'YARA, ClamAV, JADX', icon: <Bug className="w-4 h-4 text-emerald-400" /> },
  { domain: 'Android', subtitle: 'ADB, APKTool, Permissions', icon: <Smartphone className="w-4 h-4 text-emerald-400" /> },
];

export const DashboardView: React.FC<DashboardViewProps> = ({
  env,
  allTools,
  pinnedTools,
  recentToolIds,
  monitorMode,
  onLaunchTool,
  onSelectCategory,
  onNavigateView,
  onLock,
}) => {
  const [now, setNow] = useState(() => new Date());

  useEffect(() => {
    const timer = window.setInterval(() => setNow(new Date()), 10000);
    return () => window.clearInterval(timer);
  }, []);

  const timeStr = now.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
  const dateStr = now.toLocaleDateString([], { weekday: 'short', month: 'short', day: 'numeric' });

  const verifiedReadyTools = allTools.filter((t) => evaluateToolAvailability(t, env).ready);
  const recentTools = recentToolIds
    .map((id) => allTools.find((t) => t.id === id))
    .filter((t): t is KaliTool => Boolean(t));

  const nethunterText =
    env.packages.nethunter === 'installed'
      ? 'Installed (Intent Ready)'
      : env.packages.nethunter === 'not-installed'
      ? 'Not Installed'
      : 'Unverified (Web Preview)';

  const termuxText =
    env.companion.connected
      ? 'Companion Connected'
      : env.packages.termux === 'installed'
      ? 'Installed (Run Companion to Verify)'
      : env.packages.termux === 'not-installed'
      ? 'Not Installed'
      : 'Unverified (Web Preview)';

  const kexText =
    env.kexServer.state === 'running'
      ? `Running (:${env.kexServer.port})`
      : env.kexServer.state === 'stopped'
      ? `Stopped (:${env.kexServer.port})`
      : 'Not Verified';

  const rootText =
    env.rootStatus === 'detected'
      ? 'Root Binary Detected'
      : env.rootStatus === 'not-detected'
      ? 'Unrooted (Rootless Mode)'
      : 'Root: Unverified (APK Probes su)';

  return (
    <div className="flex-1 overflow-y-auto kali-scroll px-4 sm:px-6 lg:px-8 py-5 sm:py-6">
      <div className="max-w-7xl mx-auto space-y-5">
        {/* Top Hero Row: Device Header & Connection Status Matrix */}
        <section
          aria-label="Cybersecurity Workstation Dashboard"
          className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-stretch"
        >
          <div className="lg:col-span-5 rounded-2xl border border-[#18222B] bg-[#0C1115]/95 backdrop-blur-md p-5 flex flex-col justify-between gap-4">
            <div className="flex items-start justify-between gap-3">
              <div>
                <p className="text-xs text-slate-400">
                  {env.telemetry.deviceModel} · Android {env.telemetry.androidRelease} · {env.telemetry.abi}
                </p>
                <div className="mt-1 font-display text-3xl sm:text-4xl font-semibold tabular-nums text-white">
                  {timeStr}
                </div>
                <p className="text-xs text-slate-400 mt-0.5">{dateStr}</p>
              </div>
              <button
                type="button"
                onClick={onLock}
                aria-label="Lock workstation screen"
                className="min-h-[44px] min-w-[44px] rounded-xl border border-[#1E2B36] bg-[#050708] flex items-center justify-center text-slate-300 hover:text-emerald-400 hover:border-emerald-500/40 cursor-pointer"
              >
                <Lock className="w-4 h-4" />
              </button>
            </div>

            {/* Hardware & Network Telemetry */}
            <div className="grid grid-cols-3 gap-3 pt-3 border-t border-[#18222B] text-xs">
              <div>
                <div className="flex items-center gap-1 text-slate-400">
                  <Battery className="w-3.5 h-3.5 text-emerald-400" />
                  <span>Battery</span>
                </div>
                <div className="mt-1 font-mono font-semibold text-white tabular-nums">
                  {env.telemetry.batteryPct !== null
                    ? `${env.telemetry.batteryPct}%${env.telemetry.isCharging ? ' ⚡' : ''}`
                    : 'N/A (Web)'}
                </div>
              </div>
              <div>
                <div className="flex items-center gap-1 text-slate-400">
                  <HardDrive className="w-3.5 h-3.5 text-emerald-400" />
                  <span>Storage</span>
                </div>
                <div className="mt-1 font-mono font-semibold text-white tabular-nums">
                  {env.telemetry.storageFreeGb !== null && env.telemetry.storageTotalGb !== null
                    ? `${env.telemetry.storageFreeGb}/${env.telemetry.storageTotalGb}GB`
                    : 'APK Required'}
                </div>
              </div>
              <div>
                <div className="flex items-center gap-1 text-slate-400">
                  <Wifi className="w-3.5 h-3.5 text-emerald-400" />
                  <span>Network</span>
                </div>
                <div className="mt-1 font-mono font-semibold text-white truncate">
                  {monitorMode ? 'wlan0mon' : env.telemetry.networkType}
                </div>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2.5">
              <button
                type="button"
                onClick={() => onNavigateView('command')}
                className="flex-1 min-h-[44px] px-4 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs sm:text-sm font-semibold inline-flex items-center justify-center gap-2 cursor-pointer whitespace-nowrap"
              >
                <Terminal className="w-4 h-4 shrink-0" />
                <span>Command Centre</span>
              </button>
              <button
                type="button"
                onClick={() => onNavigateView('toolbox')}
                className="min-h-[44px] px-4 rounded-xl border border-[#1E2B36] bg-[#050708] hover:border-emerald-500/40 text-slate-100 text-xs sm:text-sm font-medium inline-flex items-center justify-center gap-2 cursor-pointer whitespace-nowrap"
              >
                <span>Toolbox ({allTools.length})</span>
              </button>
            </div>
          </div>

          {/* Real Connection Status Cards (No Fake Active Claims!) */}
          <div className="lg:col-span-7 grid grid-cols-1 sm:grid-cols-2 gap-3.5">
            <button
              type="button"
              onClick={() => onNavigateView('nethunter')}
              className="rounded-2xl border border-[#18222B] bg-[#0C1115]/95 hover:border-emerald-500/40 p-4 text-left flex flex-col justify-between gap-2 transition-colors cursor-pointer"
            >
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs text-slate-400">Kali NetHunter</span>
                <ShieldAlert className="w-4 h-4 text-emerald-400" />
              </div>
              <div className="text-sm font-semibold text-white">{nethunterText}</div>
              <div className="text-xs text-slate-400 font-mono">{rootText}</div>
            </button>

            <button
              type="button"
              onClick={() => onNavigateView('termux')}
              className="rounded-2xl border border-[#18222B] bg-[#0C1115]/95 hover:border-emerald-500/40 p-4 text-left flex flex-col justify-between gap-2 transition-colors cursor-pointer"
            >
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs text-slate-400">Termux &amp; Termux:API</span>
                <Terminal className="w-4 h-4 text-emerald-400" />
              </div>
              <div className="text-sm font-semibold text-white">{termuxText}</div>
              <div className="text-xs text-slate-400 font-mono">
                {env.packages.termuxApi === 'installed'
                  ? 'Termux:API Ready'
                  : env.packages.termuxApi === 'not-installed'
                  ? 'Termux:API Missing'
                  : 'Loopback Companion Ready'}
              </div>
            </button>

            <button
              type="button"
              onClick={() => onNavigateView('kex')}
              className="rounded-2xl border border-[#18222B] bg-[#0C1115]/95 hover:border-emerald-500/40 p-4 text-left flex flex-col justify-between gap-2 transition-colors cursor-pointer"
            >
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs text-slate-400">KeX Desktop (VNC)</span>
                <Monitor className="w-4 h-4 text-emerald-400" />
              </div>
              <div className="text-sm font-semibold text-white">{kexText}</div>
              <div className="text-xs text-slate-400">Tap to verify port 5901 &amp; launch</div>
            </button>

            <button
              type="button"
              onClick={() => onNavigateView('toolbox')}
              className="rounded-2xl border border-[#18222B] bg-[#0C1115]/95 hover:border-emerald-500/40 p-4 text-left flex flex-col justify-between gap-2 transition-colors cursor-pointer"
            >
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs text-slate-400">Verified Ready Tools</span>
                <Cpu className="w-4 h-4 text-emerald-400" />
              </div>
              <div className="text-sm font-semibold text-white tabular-nums">
                {verifiedReadyTools.length} Verified / {allTools.length} Cataloged
              </div>
              <div className="text-xs text-slate-400">
                Built-in labs ready offline · CLI tools require APK/Companion
              </div>
            </button>
          </div>
        </section>

        {/* Recently Used Tools */}
        {recentTools.length > 0 && (
          <section aria-label="Recently used tools" className="rounded-2xl border border-[#18222B] bg-[#0C1115]/95 p-4 sm:p-5">
            <div className="flex items-center justify-between mb-3">
              <h2 className="text-sm font-semibold text-white">Recently Used Tools</h2>
              <span className="text-xs text-slate-400 tabular-nums">{recentTools.length} recent</span>
            </div>
            <div className="flex items-center gap-2.5 overflow-x-auto kali-scroll pb-1">
              {recentTools.map((tool) => (
                <button
                  key={tool.id}
                  type="button"
                  onClick={() => onLaunchTool(tool)}
                  className="min-h-[44px] px-3.5 py-2 rounded-xl border border-[#1E2B36] bg-[#050708] hover:border-emerald-500/40 flex items-center gap-2.5 shrink-0 cursor-pointer"
                >
                  <ToolIcon toolId={tool.id} category={tool.category} className="w-4 h-4 text-emerald-400" />
                  <span className="text-xs font-medium text-slate-100 whitespace-nowrap">{tool.name}</span>
                </button>
              ))}
            </div>
          </section>
        )}

        {/* Quick Access to Cybersecurity Categories */}
        <section aria-label="Cybersecurity Categories" className="space-y-3">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-semibold text-white">Cybersecurity Categories</h2>
            <button
              type="button"
              onClick={() => onNavigateView('toolbox')}
              className="text-xs font-medium text-emerald-400 hover:underline inline-flex items-center gap-1 cursor-pointer"
            >
              <span>View Full Toolbox</span>
              <ArrowUpRight className="w-3.5 h-3.5" />
            </button>
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-7 gap-3">
            {DOMAIN_META.map((item) => (
              <button
                key={item.domain}
                type="button"
                onClick={() => onSelectCategory(item.domain)}
                className="min-h-[82px] p-3.5 rounded-xl border border-[#18222B] bg-[#0C1115]/95 hover:border-emerald-500/50 text-left flex flex-col justify-between gap-2 transition-colors cursor-pointer"
              >
                {item.icon}
                <div>
                  <div className="text-xs font-semibold text-white">{item.domain}</div>
                  <div className="text-[11px] text-slate-400 line-clamp-1">{item.subtitle}</div>
                </div>
              </button>
            ))}
          </div>
        </section>

        {/* Pinned Workstation Apps & Utilities */}
        <section aria-label="Pinned Launcher Tools" className="grid grid-cols-1 lg:grid-cols-12 gap-5">
          <div className="lg:col-span-8 rounded-2xl border border-[#18222B] bg-[#0C1115]/95 p-4 sm:p-5">
            <div className="flex items-center justify-between mb-3.5">
              <h2 className="text-sm font-semibold text-white">Pinned Launcher Utilities</h2>
              <span className="text-xs text-slate-400 tabular-nums">{pinnedTools.length} pinned</span>
            </div>
            <div className="grid grid-cols-4 sm:grid-cols-6 gap-2.5 sm:gap-3">
              {pinnedTools.map((tool) => (
                <button
                  key={tool.id}
                  type="button"
                  onClick={() => onLaunchTool(tool)}
                  className="group flex flex-col items-center justify-start gap-1.5 px-1 py-2 rounded-xl hover:bg-[#141C23] active:scale-[0.97] transition-all min-h-[82px] cursor-pointer"
                >
                  <div
                    className={`w-11 h-11 rounded-xl border flex items-center justify-center ${getToolAccentClass(
                      tool.category
                    )}`}
                  >
                    <ToolIcon toolId={tool.id} category={tool.category} className="w-5 h-5" />
                  </div>
                  <span className="text-[11px] font-medium text-slate-200 text-center leading-tight line-clamp-2">
                    {tool.name}
                  </span>
                </button>
              ))}
            </div>
          </div>

          <div className="lg:col-span-4 flex flex-col gap-3">
            <button
              type="button"
              onClick={() => onNavigateView('files')}
              className="min-h-[64px] p-4 rounded-2xl border border-[#18222B] bg-[#0C1115]/95 hover:border-emerald-500/40 text-left flex items-center justify-between gap-3 cursor-pointer"
            >
              <div>
                <div className="text-sm font-semibold text-white">Kali Files (/home/kali)</div>
                <div className="text-xs text-slate-400">Browse scripts, wordlists &amp; loot</div>
              </div>
              <FolderOpen className="w-4 h-4 text-emerald-400 shrink-0" />
            </button>

            <button
              type="button"
              onClick={() => onNavigateView('system')}
              className="min-h-[64px] p-4 rounded-2xl border border-[#18222B] bg-[#0C1115]/95 hover:border-emerald-500/40 text-left flex items-center justify-between gap-3 cursor-pointer"
            >
              <div>
                <div className="text-sm font-semibold text-white">Services, Sockets &amp; APT</div>
                <div className="text-xs text-slate-400">Manage SSH, PostgreSQL, Tor &amp; packages</div>
              </div>
              <Cpu className="w-4 h-4 text-emerald-400 shrink-0" />
            </button>

            <button
              type="button"
              onClick={() => onNavigateView('settings')}
              className="min-h-[64px] p-4 rounded-2xl border border-[#18222B] bg-[#0C1115]/95 hover:border-emerald-500/40 text-left flex items-center justify-between gap-3 cursor-pointer"
            >
              <div>
                <div className="text-sm font-semibold text-white">Workstation Settings</div>
                <div className="text-xs text-slate-400">Wallpaper, PWA install &amp; reset</div>
              </div>
              <Settings className="w-4 h-4 text-emerald-400 shrink-0" />
            </button>
          </div>
        </section>
      </div>
    </div>
  );
};
