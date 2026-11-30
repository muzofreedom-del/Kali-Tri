import React, { useMemo, useState } from 'react';
import { Cpu, Server, Package, Search, Play, Square, Check, Download } from 'lucide-react';
import { KALI_TOOLS } from '../core/kaliCatalog';
import { KaliService } from '../core/kaliSystem';

interface SystemMonitorAppProps {
  services: KaliService[];
  installedPackages: string[];
  onToggleService: (name: string) => void;
  onTogglePackage: (pkgName: string) => void;
}

export const SystemMonitorApp: React.FC<SystemMonitorAppProps> = ({
  services,
  installedPackages,
  onToggleService,
  onTogglePackage,
}) => {
  const [tab, setTab] = useState<'services' | 'htop' | 'apt'>('services');
  const [pkgQuery, setPkgQuery] = useState('');

  const uniquePackages = useMemo(() => {
    const map = new Map<string, { packageName: string; version: string; summary: string }>();
    for (const t of KALI_TOOLS) {
      if (!map.has(t.packageName)) {
        map.set(t.packageName, {
          packageName: t.packageName,
          version: t.version,
          summary: t.summary,
        });
      }
    }
    const q = pkgQuery.trim().toLowerCase();
    return Array.from(map.values()).filter(
      (p) =>
        !q ||
        p.packageName.toLowerCase().includes(q) ||
        p.summary.toLowerCase().includes(q)
    );
  }, [pkgQuery]);

  const cpuCores = [
    { core: 'CPU0 (A76)', pct: 24 },
    { core: 'CPU1 (A76)', pct: 18 },
    { core: 'CPU2 (A55)', pct: 14 },
    { core: 'CPU3 (A55)', pct: 11 },
    { core: 'CPU4 (A55)', pct: 16 },
    { core: 'CPU5 (A55)', pct: 9 },
    { core: 'CPU6 (A55)', pct: 12 },
    { core: 'CPU7 (A55)', pct: 8 },
  ];

  const activeSockets = services.filter((s) => s.running && s.port !== null);

  return (
    <div className="flex-1 flex flex-col overflow-hidden bg-slate-50/95 dark:bg-[#0B0F17]/95">
      <div className="px-4 sm:px-6 lg:px-8 pt-4 pb-3 border-b border-slate-200 dark:border-slate-800 shrink-0">
        <div className="max-w-6xl mx-auto">
          <h1 className="text-lg sm:text-xl font-semibold text-slate-900 dark:text-white">
            Kali System, Daemons &amp; APT Manager
          </h1>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
            Tecno Spark 40 ARM64 Chroot · Synced live with terminal service, ss, and apt commands
          </p>

          <div className="mt-3 flex items-center gap-1.5 overflow-x-auto kali-scroll" role="tablist">
            {[
              { id: 'services', label: 'Services & Ports', icon: <Server className="w-4 h-4" /> },
              { id: 'htop', label: 'htop Monitor', icon: <Cpu className="w-4 h-4" /> },
              { id: 'apt', label: `APT Packages (${installedPackages.length})`, icon: <Package className="w-4 h-4" /> },
            ].map((item) => (
              <button
                key={item.id}
                type="button"
                role="tab"
                aria-selected={tab === item.id}
                onClick={() => setTab(item.id as typeof tab)}
                className={`min-h-[42px] px-3.5 py-2 rounded-xl text-xs font-medium inline-flex items-center gap-2 whitespace-nowrap shrink-0 cursor-pointer ${
                  tab === item.id
                    ? 'bg-[#2E86DE] text-white'
                    : 'bg-slate-200/70 dark:bg-slate-800/80 text-slate-700 dark:text-slate-300'
                }`}
              >
                {item.icon}
                <span>{item.label}</span>
              </button>
            ))}
          </div>
        </div>
      </div>

      <div className="flex-1 overflow-y-auto kali-scroll px-4 sm:px-6 lg:px-8 py-5">
        <div className="max-w-6xl mx-auto space-y-5">
          {tab === 'services' && (
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
              <div className="lg:col-span-7 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#131B26] divide-y divide-slate-100 dark:divide-slate-800">
                {services.map((svc) => (
                  <div key={svc.name} className="p-4 flex items-center justify-between gap-4">
                    <div className="min-w-0">
                      <div className="flex items-center gap-2">
                        <span className="font-mono text-sm font-semibold text-slate-900 dark:text-white">
                          {svc.name}
                        </span>
                        <span
                          className={`text-xs font-mono ${
                            svc.running ? 'text-emerald-500' : 'text-slate-400'
                          }`}
                        >
                          {svc.running ? `Active (PID ${svc.pid})` : 'Stopped'}
                        </span>
                      </div>
                      <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                        {svc.description}
                        {svc.port ? ` · Port ${svc.port}/${svc.protocol}` : ''}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => onToggleService(svc.name)}
                      className={`min-h-[42px] px-3.5 rounded-xl text-xs font-medium inline-flex items-center gap-1.5 shrink-0 cursor-pointer ${
                        svc.running
                          ? 'border border-slate-300 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800'
                          : 'bg-[#2E86DE] hover:bg-[#2573C2] text-white'
                      }`}
                    >
                      {svc.running ? <Square className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
                      <span>{svc.running ? 'Stop' : 'Start'}</span>
                    </button>
                  </div>
                ))}
              </div>

              <div className="lg:col-span-5 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#131B26] p-4 sm:p-5">
                <h2 className="text-xs font-semibold text-slate-900 dark:text-white mb-3">
                  Listening Sockets (ss -tulnp)
                </h2>
                {activeSockets.length === 0 ? (
                  <p className="text-xs text-slate-500">No network daemons listening.</p>
                ) : (
                  <div className="space-y-2 font-mono text-xs">
                    {activeSockets.map((s) => (
                      <div
                        key={s.name}
                        className="p-3 rounded-xl bg-slate-50 dark:bg-[#0B0F17] border border-slate-200 dark:border-slate-800 flex items-center justify-between"
                      >
                        <span className="text-emerald-500">
                          0.0.0.0:{s.port}/{s.protocol}
                        </span>
                        <span className="text-slate-700 dark:text-slate-300">
                          {s.name} (pid={s.pid})
                        </span>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          )}

          {tab === 'htop' && (
            <div className="space-y-5">
              <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#131B26] p-4 sm:p-5">
                <h2 className="text-xs font-semibold text-slate-900 dark:text-white mb-4">
                  MediaTek Helio ARM64 Core Utilization (Tecno Spark 40)
                </h2>
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
                  {cpuCores.map((c) => (
                    <div
                      key={c.core}
                      className="p-3 rounded-xl bg-slate-50 dark:bg-[#0B0F17] border border-slate-200 dark:border-slate-800"
                    >
                      <div className="flex justify-between text-xs font-mono mb-1.5">
                        <span className="text-slate-600 dark:text-slate-400">{c.core}</span>
                        <span className="tabular-nums text-slate-900 dark:text-white">{c.pct}%</span>
                      </div>
                      <div className="h-2 rounded-full bg-slate-200 dark:bg-slate-800 overflow-hidden">
                        <div className="h-full bg-[#2E86DE] rounded-full" style={{ width: `${c.pct}%` }} />
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#131B26] p-4">
                  <div className="text-xs text-slate-500">Memory (LPDDR4X)</div>
                  <div className="mt-1 font-mono text-lg font-semibold tabular-nums text-slate-900 dark:text-white">
                    2.84 GiB / 7.68 GiB
                  </div>
                </div>
                <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#131B26] p-4">
                  <div className="text-xs text-slate-500">Swap / ZRAM</div>
                  <div className="mt-1 font-mono text-lg font-semibold tabular-nums text-slate-900 dark:text-white">
                    180 MiB / 4.00 GiB
                  </div>
                </div>
              </div>
            </div>
          )}

          {tab === 'apt' && (
            <div className="space-y-4">
              <div className="relative">
                <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  type="search"
                  aria-label="Search Kali APT packages"
                  value={pkgQuery}
                  onChange={(e) => setPkgQuery(e.target.value)}
                  placeholder="Search kali-rolling arm64 packages..."
                  className="w-full min-h-[44px] pl-10 pr-4 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#131B26] text-sm text-slate-900 dark:text-slate-100"
                />
              </div>

              <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#131B26] divide-y divide-slate-100 dark:divide-slate-800">
                {uniquePackages.map((pkg) => {
                  const isInstalled = installedPackages.includes(pkg.packageName);
                  return (
                    <div key={pkg.packageName} className="p-4 flex items-center justify-between gap-4">
                      <div className="min-w-0">
                        <div className="font-mono text-sm font-semibold text-slate-900 dark:text-white">
                          {pkg.packageName} <span className="text-xs font-normal text-slate-500">v{pkg.version}</span>
                        </div>
                        <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5 line-clamp-1">
                          {pkg.summary}
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() => onTogglePackage(pkg.packageName)}
                        className={`min-h-[42px] px-3.5 rounded-xl text-xs font-medium inline-flex items-center gap-1.5 shrink-0 cursor-pointer ${
                          isInstalled
                            ? 'border border-emerald-500/40 text-emerald-500 hover:bg-emerald-500/10'
                            : 'bg-[#2E86DE] hover:bg-[#2573C2] text-white'
                        }`}
                      >
                        {isInstalled ? <Check className="w-3.5 h-3.5" /> : <Download className="w-3.5 h-3.5" />}
                        <span>{isInstalled ? 'Installed' : 'Install'}</span>
                      </button>
                    </div>
                  );
                })}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
