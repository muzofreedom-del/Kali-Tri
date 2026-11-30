import React, { useEffect, useState } from 'react';
import {
  Terminal,
  LayoutGrid,
  Search,
  Lock,
  FolderOpen,
  Settings,
  ArrowUpRight,
  Cpu,
  HardDrive,
  Wifi,
} from 'lucide-react';
import { KaliTool, RunnerTarget } from '../core/kaliCatalog';
import { getToolAccentClass, ToolIcon } from './ToolIcon';

interface HomeLauncherProps {
  pinnedTools: KaliTool[];
  allToolsCount: number;
  gridColumns: 4 | 5;
  monitorMode: boolean;
  wlanMac: string;
  chrootMounted: boolean;
  onLaunchTool: (tool: KaliTool) => void;
  onNavigateView: (view: 'drawer' | RunnerTarget) => void;
  onLock: () => void;
}

export const HomeLauncher: React.FC<HomeLauncherProps> = ({
  pinnedTools,
  allToolsCount,
  gridColumns,
  monitorMode,
  wlanMac,
  chrootMounted,
  onLaunchTool,
  onNavigateView,
  onLock,
}) => {
  const [now, setNow] = useState(() => new Date());
  const [quickSearch, setQuickSearch] = useState('');

  useEffect(() => {
    const timer = window.setInterval(() => setNow(new Date()), 10000);
    return () => window.clearInterval(timer);
  }, []);

  const timeStr = now.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
  const dateStr = now.toLocaleDateString([], {
    weekday: 'short',
    month: 'short',
    day: 'numeric',
  });

  const handleQuickSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onNavigateView('drawer');
  };

  const filteredPinned = quickSearch.trim()
    ? pinnedTools.filter(
        (t) =>
          t.name.toLowerCase().includes(quickSearch.toLowerCase()) ||
          t.binary.toLowerCase().includes(quickSearch.toLowerCase())
      )
    : pinnedTools;

  const mobileGridClass = gridColumns === 5 ? 'grid-cols-5 gap-2.5' : 'grid-cols-4 gap-3';

  return (
    <div className="flex-1 overflow-y-auto kali-scroll px-4 sm:px-6 lg:px-8 py-5 sm:py-7">
      <div className="max-w-6xl mx-auto grid grid-cols-1 lg:grid-cols-12 gap-5 lg:gap-6 items-start">
        {/* Left Column: Tecno Spark 40 Clock & Primary Actions */}
        <section
          aria-label="Kali NetHunter Overview"
          className="lg:col-span-5 flex flex-col gap-5"
        >
          <div className="rounded-2xl border border-slate-200/80 dark:border-slate-800/90 bg-white/85 dark:bg-[#131B26]/90 backdrop-blur-md p-5 sm:p-6 shadow-sm">
            <div className="flex items-start justify-between gap-4">
              <div>
                <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
                  Kali NetHunter 2026.2 · Tecno Spark 40
                </p>
                <div className="mt-1 font-display text-4xl sm:text-5xl font-semibold tracking-tight tabular-nums text-slate-900 dark:text-white">
                  {timeStr}
                </div>
                <p className="mt-1 text-sm text-slate-600 dark:text-slate-300">{dateStr}</p>
              </div>
              <button
                type="button"
                onClick={onLock}
                aria-label="Lock screen"
                className="min-h-[44px] min-w-[44px] rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-100/80 dark:bg-slate-900/70 flex items-center justify-center text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white hover:bg-slate-200/70 dark:hover:bg-slate-800 transition-colors cursor-pointer"
              >
                <Lock className="w-4 h-4" />
              </button>
            </div>

            <div className="mt-5 pt-4 border-t border-slate-200/80 dark:border-slate-800/80 grid grid-cols-3 gap-3 text-xs">
              <div>
                <div className="flex items-center gap-1.5 text-slate-500 dark:text-slate-400">
                  <Cpu className="w-3.5 h-3.5" />
                  <span>Arch</span>
                </div>
                <div className="mt-1 font-mono font-medium text-slate-900 dark:text-slate-100">
                  aarch64
                </div>
              </div>
              <div>
                <div className="flex items-center gap-1.5 text-slate-500 dark:text-slate-400">
                  <Wifi className="w-3.5 h-3.5" />
                  <span>Interface</span>
                </div>
                <div className="mt-1 font-mono font-medium text-slate-900 dark:text-slate-100">
                  {monitorMode ? 'wlan0mon' : 'wlan0'}
                </div>
              </div>
              <div>
                <div className="flex items-center gap-1.5 text-slate-500 dark:text-slate-400">
                  <HardDrive className="w-3.5 h-3.5" />
                  <span>Chroot</span>
                </div>
                <div className="mt-1 font-mono font-medium text-slate-900 dark:text-slate-100">
                  {chrootMounted ? 'Mounted' : 'Offline'}
                </div>
              </div>
            </div>

            <div className="mt-5 flex flex-wrap items-center gap-3">
              <button
                type="button"
                onClick={() => onNavigateView('terminal')}
                className="flex-1 min-h-[44px] px-4 py-2.5 rounded-xl bg-[#2E86DE] hover:bg-[#2573C2] text-white text-sm font-medium inline-flex items-center justify-center gap-2 transition-colors cursor-pointer whitespace-nowrap"
              >
                <Terminal className="w-4 h-4 shrink-0" />
                <span>Open Zsh Terminal</span>
              </button>
              <button
                type="button"
                onClick={() => onNavigateView('drawer')}
                className="min-h-[44px] px-4 py-2.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-900/70 hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-800 dark:text-slate-100 text-sm font-medium inline-flex items-center justify-center gap-2 transition-colors cursor-pointer whitespace-nowrap"
              >
                <LayoutGrid className="w-4 h-4 shrink-0" />
                <span>All {allToolsCount} Tools</span>
              </button>
            </div>
          </div>

          {/* Quick Spark 40 Session Info Card (Desktop left rail; moved below apps on mobile via CSS order) */}
          <div className="hidden lg:block rounded-2xl border border-slate-200/80 dark:border-slate-800/90 bg-white/80 dark:bg-[#131B26]/85 backdrop-blur-md p-4 sm:p-5">
            <div className="flex items-center justify-between gap-2">
              <h2 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                Spark 40 Network &amp; Storage
              </h2>
              <button
                type="button"
                onClick={() => onNavigateView('settings')}
                className="min-h-[44px] px-3 text-xs font-medium text-[#2E86DE] hover:underline inline-flex items-center gap-1 cursor-pointer whitespace-nowrap"
              >
                <span>Configure</span>
                <ArrowUpRight className="w-3.5 h-3.5" />
              </button>
            </div>
            <dl className="mt-3 space-y-2.5 text-xs">
              <div className="flex items-center justify-between py-1.5 border-b border-slate-200/70 dark:border-slate-800/70">
                <dt className="text-slate-500 dark:text-slate-400">Local IPv4</dt>
                <dd className="font-mono tabular-nums text-slate-900 dark:text-slate-100">
                  192.168.1.42/24
                </dd>
              </div>
              <div className="flex items-center justify-between py-1.5 border-b border-slate-200/70 dark:border-slate-800/70">
                <dt className="text-slate-500 dark:text-slate-400">WLAN MAC</dt>
                <dd className="font-mono tabular-nums text-slate-900 dark:text-slate-100">
                  {wlanMac}
                </dd>
              </div>
              <div className="flex items-center justify-between py-1">
                <dt className="text-slate-500 dark:text-slate-400">Wordlists &amp; Loot</dt>
                <dd className="font-mono text-slate-900 dark:text-slate-100">
                  /home/kali/loot
                </dd>
              </div>
            </dl>
          </div>
        </section>

        {/* Right Column: Search & Pinned Kali App Grid */}
        <section
          aria-label="Pinned Kali Tools"
          className="lg:col-span-7 flex flex-col gap-5"
        >
          <form onSubmit={handleQuickSearchSubmit} className="relative">
            <label htmlFor="home-tool-filter" className="sr-only">
              Filter pinned Kali tools
            </label>
            <Search
              className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
              aria-hidden="true"
            />
            <input
              id="home-tool-filter"
              type="search"
              value={quickSearch}
              onChange={(e) => setQuickSearch(e.target.value)}
              placeholder="Filter pinned tools..."
              className="w-full min-h-[44px] pl-10 pr-24 py-2.5 rounded-xl border border-slate-200/90 dark:border-slate-800 bg-white/85 dark:bg-[#131B26]/90 backdrop-blur-md text-sm text-slate-900 dark:text-slate-100 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-[#2E86DE]/60"
            />
            <button
              type="submit"
              className="absolute right-1.5 top-1/2 -translate-y-1/2 min-h-[36px] px-3 rounded-lg bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-xs font-medium text-slate-700 dark:text-slate-200 transition-colors cursor-pointer"
            >
              Browse All
            </button>
          </form>

          <div className="rounded-2xl border border-slate-200/80 dark:border-slate-800/90 bg-white/80 dark:bg-[#131B26]/85 backdrop-blur-md p-4 sm:p-6">
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                Pinned Launcher Apps
              </h2>
              <span className="text-xs text-slate-500 dark:text-slate-400 tabular-nums">
                {filteredPinned.length} ready
              </span>
            </div>

            {filteredPinned.length === 0 ? (
              <div className="py-10 text-center">
                <p className="text-sm text-slate-500 dark:text-slate-400">
                  No pinned tools match "{quickSearch}".
                </p>
                <button
                  type="button"
                  onClick={() => onNavigateView('drawer')}
                  className="mt-3 min-h-[44px] px-4 py-2 rounded-xl bg-[#2E86DE] text-white text-xs font-medium hover:bg-[#2573C2] cursor-pointer"
                >
                  Search Full Kali Catalog
                </button>
              </div>
            ) : (
              <div className={`grid ${mobileGridClass} sm:grid-cols-4 md:grid-cols-5 lg:grid-cols-4 gap-2 sm:gap-4`}>
                {filteredPinned.map((tool) => (
                  <button
                    key={tool.id}
                    type="button"
                    onClick={() => onLaunchTool(tool)}
                    className="group flex flex-col items-center justify-start gap-1.5 px-1 py-2 sm:p-2.5 rounded-2xl hover:bg-slate-100/80 dark:hover:bg-slate-800/60 active:scale-[0.97] transition-all min-h-[84px] cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#2E86DE]"
                  >
                    <div
                      className={`w-12 h-12 rounded-2xl border flex items-center justify-center transition-transform group-hover:-translate-y-0.5 ${getToolAccentClass(
                        tool.category
                      )}`}
                    >
                      <ToolIcon toolId={tool.id} category={tool.category} className="w-5 h-5" />
                    </div>
                    <span className="text-[11px] sm:text-xs font-medium text-slate-800 dark:text-slate-200 text-center leading-tight line-clamp-2">
                      {tool.name}
                    </span>
                  </button>
                ))}
              </div>
            )}
          </div>

          {/* Quick Workspace Shortcuts */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <button
              type="button"
              onClick={() => onNavigateView('nmap')}
              className="min-h-[56px] p-4 rounded-2xl border border-slate-200/80 dark:border-slate-800/90 bg-white/80 dark:bg-[#131B26]/85 hover:bg-slate-50 dark:hover:bg-slate-800/70 text-left flex items-center justify-between gap-3 transition-colors cursor-pointer"
            >
              <div>
                <div className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                  Port Scanner
                </div>
                <div className="text-xs text-slate-500 dark:text-slate-400">
                  Nmap 7.95 Runner
                </div>
              </div>
              <ArrowUpRight className="w-4 h-4 text-slate-400 shrink-0" />
            </button>

            <button
              type="button"
              onClick={() => onNavigateView('files')}
              className="min-h-[56px] p-4 rounded-2xl border border-slate-200/80 dark:border-slate-800/90 bg-white/80 dark:bg-[#131B26]/85 hover:bg-slate-50 dark:hover:bg-slate-800/70 text-left flex items-center justify-between gap-3 transition-colors cursor-pointer"
            >
              <div>
                <div className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                  Kali Files
                </div>
                <div className="text-xs text-slate-500 dark:text-slate-400">
                  /home/kali &amp; wordlists
                </div>
              </div>
              <FolderOpen className="w-4 h-4 text-slate-400 shrink-0" />
            </button>

            <button
              type="button"
              onClick={() => onNavigateView('settings')}
              className="min-h-[56px] p-4 rounded-2xl border border-slate-200/80 dark:border-slate-800/90 bg-white/80 dark:bg-[#131B26]/85 hover:bg-slate-50 dark:hover:bg-slate-800/70 text-left flex items-center justify-between gap-3 transition-colors cursor-pointer"
            >
              <div>
                <div className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                  Spark 40 Setup
                </div>
                <div className="text-xs text-slate-500 dark:text-slate-400">
                  Wallpaper &amp; PWA Install
                </div>
              </div>
              <Settings className="w-4 h-4 text-slate-400 shrink-0" />
            </button>
          </div>
        </section>
      </div>
    </div>
  );
};
