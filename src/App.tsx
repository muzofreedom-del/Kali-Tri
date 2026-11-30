import React, { useEffect, useMemo, useState } from 'react';
import { Home, Terminal, LayoutGrid, Radar, FolderOpen, Settings, Cpu } from 'lucide-react';
import { KALI_TOOLS, KaliTool, RunnerTarget } from './core/kaliCatalog';
import { createInitialFs, FsNode, writeFileNode } from './core/virtualFs';
import { createInitialServices, setServiceState } from './core/kaliSystem';
import { ShellState } from './core/kaliShell';
import { StatusBar } from './components/StatusBar';
import { HomeLauncher } from './components/HomeLauncher';
import { AppDrawer } from './components/AppDrawer';
import { TerminalApp } from './components/TerminalApp';
import { ToolWorkbench, WorkbenchTab } from './components/ToolWorkbench';
import { FileManagerApp } from './components/FileManagerApp';
import { SettingsApp, WallpaperId } from './components/SettingsApp';
import { SystemMonitorApp } from './components/SystemMonitorApp';
import { LockScreen } from './components/LockScreen';

type LauncherView = 'home' | 'drawer' | 'terminal' | 'tools' | 'system' | 'files' | 'settings' | 'lock';

const STORAGE_KEY = 'kali_spark_40_prefs_v1';

interface StoredPrefs {
  pinnedIds: string[];
  wallpaper: WallpaperId;
  theme: 'dark' | 'light';
  gridColumns: 4 | 5;
}

const DEFAULT_PINNED_IDS = KALI_TOOLS.filter((t) => t.pinnedByDefault).map((t) => t.id);

function loadPrefs(): StoredPrefs {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) {
      return {
        pinnedIds: DEFAULT_PINNED_IDS,
        wallpaper: 'dragon',
        theme: 'dark',
        gridColumns: 4,
      };
    }
    const parsed = JSON.parse(raw) as Partial<StoredPrefs>;
    return {
      pinnedIds: Array.isArray(parsed.pinnedIds) && parsed.pinnedIds.length > 0
        ? parsed.pinnedIds
        : DEFAULT_PINNED_IDS,
      wallpaper: parsed.wallpaper === 'topo' || parsed.wallpaper === 'obsidian' ? parsed.wallpaper : 'dragon',
      theme: parsed.theme === 'light' ? 'light' : 'dark',
      gridColumns: parsed.gridColumns === 5 ? 5 : 4,
    };
  } catch {
    return {
      pinnedIds: DEFAULT_PINNED_IDS,
      wallpaper: 'dragon',
      theme: 'dark',
      gridColumns: 4,
    };
  }
}

export default function App() {
  const [prefs, setPrefs] = useState<StoredPrefs>(() => loadPrefs());
  const [view, setView] = useState<LauncherView>('home');
  const [workbenchTab, setWorkbenchTab] = useState<WorkbenchTab>('nmap');
  const [chrootMounted, setChrootMounted] = useState(true);
  const [pendingTerminalCmd, setPendingTerminalCmd] = useState<string | null>(null);
  const [shellState, setShellState] = useState<ShellState>(() => ({
    cwd: '/home/kali',
    user: 'kali',
    hostname: 'kali-spark40',
    fs: createInitialFs(),
    history: ['neofetch', 'nmap -sV 192.168.1.1'],
    monitorMode: false,
    wlanMac: '02:7c:4a:91:e8:30',
    services: createInitialServices(),
    installedPackages: Array.from(new Set(KALI_TOOLS.map((t) => t.packageName))),
  }));

  useEffect(() => {
    const rootEl = document.documentElement;
    if (prefs.theme === 'dark') {
      rootEl.classList.add('dark');
    } else {
      rootEl.classList.remove('dark');
    }
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(prefs));
    } catch {
      // Ignore storage quota errors
    }
  }, [prefs]);

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    if (params.get('autostart') === '1') {
      setView('home');
    }
  }, []);

  const pinnedTools = useMemo(
    () => KALI_TOOLS.filter((t) => prefs.pinnedIds.includes(t.id)),
    [prefs.pinnedIds]
  );

  const wallpaperUrl =
    prefs.wallpaper === 'dragon'
      ? '/src/assets/images/kali_wallpaper_dragon_1796032646310.jpg'
      : prefs.wallpaper === 'topo'
      ? '/src/assets/images/kali_wallpaper_topo_1796032646144.jpg'
      : null;

  const navigateRunnerTarget = (target: RunnerTarget | 'drawer') => {
    if (target === 'drawer') {
      setView('drawer');
    } else if (target === 'terminal') {
      setView('terminal');
    } else if (target === 'files') {
      setView('files');
    } else if (target === 'system') {
      setView('system');
    } else if (target === 'settings') {
      setView('settings');
    } else {
      setWorkbenchTab(target);
      setView('tools');
    }
  };

  const handleLaunchTool = (tool: KaliTool) => {
    if (tool.runner === 'terminal') {
      if (tool.id !== 'zsh-terminal') {
        setPendingTerminalCmd(tool.defaultCommand);
      }
      setView('terminal');
    } else {
      navigateRunnerTarget(tool.runner);
    }
  };

  const handleTogglePin = (toolId: string) => {
    setPrefs((prev) => {
      const exists = prev.pinnedIds.includes(toolId);
      return {
        ...prev,
        pinnedIds: exists
          ? prev.pinnedIds.filter((id) => id !== toolId)
          : [...prev.pinnedIds, toolId],
      };
    });
  };

  const handleRunInTerminal = (command: string) => {
    setPendingTerminalCmd(command);
    setView('terminal');
  };

  const handleUpdateFs = (nextFs: FsNode) => {
    setShellState((prev) => ({ ...prev, fs: nextFs }));
  };

  const handleSaveFileFromTool = (absPath: string, content: string) => {
    setShellState((prev) => {
      const { nextRoot } = writeFileNode(prev.fs, absPath, content, prev.user);
      return { ...prev, fs: nextRoot };
    });
  };

  const handleToggleService = (name: string) => {
    setShellState((prev) => {
      const curr = prev.services.find((s) => s.name === name);
      if (!curr) return prev;
      const { next } = setServiceState(prev.services, name, !curr.running);
      return { ...prev, services: next };
    });
  };

  const handleTogglePackage = (pkgName: string) => {
    setShellState((prev) => {
      const exists = prev.installedPackages.includes(pkgName);
      return {
        ...prev,
        installedPackages: exists
          ? prev.installedPackages.filter((p) => p !== pkgName)
          : [...prev.installedPackages, pkgName],
      };
    });
  };

  const handleResetDefaults = () => {
    setPrefs({
      pinnedIds: DEFAULT_PINNED_IDS,
      wallpaper: 'dragon',
      theme: 'dark',
      gridColumns: 4,
    });
    setChrootMounted(true);
    setShellState({
      cwd: '/home/kali',
      user: 'kali',
      hostname: 'kali-spark40',
      fs: createInitialFs(),
      history: ['neofetch'],
      monitorMode: false,
      wlanMac: '02:7c:4a:91:e8:30',
      services: createInitialServices(),
      installedPackages: Array.from(new Set(KALI_TOOLS.map((t) => t.packageName))),
    });
  };

  const navItems: Array<{ id: Exclude<LauncherView, 'lock'>; label: string; icon: React.ReactNode }> = [
    { id: 'home', label: 'Home', icon: <Home className="w-5 h-5" /> },
    { id: 'drawer', label: 'Apps', icon: <LayoutGrid className="w-5 h-5" /> },
    { id: 'terminal', label: 'Terminal', icon: <Terminal className="w-5 h-5" /> },
    { id: 'tools', label: 'Toolkit', icon: <Radar className="w-5 h-5" /> },
    { id: 'files', label: 'Files', icon: <FolderOpen className="w-5 h-5" /> },
  ];

  return (
    <div
      className="relative h-dvh w-full flex flex-col overflow-hidden bg-slate-100 dark:bg-[#0B0F17] text-slate-900 dark:text-slate-100"
      data-active-view={view}
    >
      {/* Wallpaper Backdrop Layer (Home & Lock) */}
      {view === 'home' && wallpaperUrl && (
        <div className="absolute inset-0 pointer-events-none z-0">
          <img
            src={wallpaperUrl}
            alt=""
            referrerPolicy="no-referrer"
            className="w-full h-full object-cover opacity-35 dark:opacity-55"
          />
          <div className="absolute inset-0 bg-gradient-to-b from-slate-100/70 via-slate-100/50 to-slate-100/90 dark:from-[#0B0F17]/65 dark:via-[#0B0F17]/40 dark:to-[#0B0F17]/90" />
        </div>
      )}

      {/* Top Compact Device Status Bar */}
      <div className="relative z-20">
        <StatusBar monitorMode={shellState.monitorMode} chrootMounted={chrootMounted} />
      </div>

      {view === 'lock' ? (
        <LockScreen wallpaperUrl={wallpaperUrl} onUnlock={() => setView('home')} />
      ) : (
        <div className="relative z-10 flex-1 flex flex-col lg:flex-row overflow-hidden">
          {/* Desktop Left Workspace Rail */}
          <aside
            aria-label="Workspace navigation"
            className="hidden lg:flex w-20 flex-col items-center justify-between py-5 border-r border-slate-200/80 dark:border-slate-800/90 bg-white/85 dark:bg-[#0F1520]/90 backdrop-blur-md shrink-0"
          >
            <div className="flex flex-col items-center gap-3 w-full px-2">
              <button
                type="button"
                onClick={() => setView('home')}
                aria-label="Kali Spark Home"
                className="w-11 h-11 rounded-xl overflow-hidden border border-slate-300 dark:border-slate-700 mb-2 cursor-pointer"
              >
                <img
                  src="/src/assets/images/kali_avatar_dragon_1796032645600.jpg"
                  alt="Kali Dragon"
                  referrerPolicy="no-referrer"
                  className="w-full h-full object-cover"
                />
              </button>

              {navItems.map((item) => {
                const active = view === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => setView(item.id)}
                    aria-current={active ? 'page' : undefined}
                    className={`w-full min-h-[52px] rounded-xl flex flex-col items-center justify-center gap-1 text-[11px] font-medium transition-colors cursor-pointer ${
                      active
                        ? 'bg-[#2E86DE] text-white'
                        : 'text-slate-600 dark:text-slate-400 hover:bg-slate-200/70 dark:hover:bg-slate-800 hover:text-slate-900 dark:hover:text-white'
                    }`}
                  >
                    {item.icon}
                    <span>{item.label}</span>
                  </button>
                );
              })}
            </div>

            <div className="w-full px-2 flex flex-col gap-2">
              <button
                type="button"
                onClick={() => setView('system')}
                aria-current={view === 'system' ? 'page' : undefined}
                className={`w-full min-h-[52px] rounded-xl flex flex-col items-center justify-center gap-1 text-[11px] font-medium transition-colors cursor-pointer ${
                  view === 'system'
                    ? 'bg-[#2E86DE] text-white'
                    : 'text-slate-600 dark:text-slate-400 hover:bg-slate-200/70 dark:hover:bg-slate-800 hover:text-slate-900 dark:hover:text-white'
                }`}
              >
                <Cpu className="w-5 h-5" />
                <span>System</span>
              </button>
              <button
                type="button"
                onClick={() => setView('settings')}
                aria-current={view === 'settings' ? 'page' : undefined}
                className={`w-full min-h-[52px] rounded-xl flex flex-col items-center justify-center gap-1 text-[11px] font-medium transition-colors cursor-pointer ${
                  view === 'settings'
                    ? 'bg-[#2E86DE] text-white'
                    : 'text-slate-600 dark:text-slate-400 hover:bg-slate-200/70 dark:hover:bg-slate-800 hover:text-slate-900 dark:hover:text-white'
                }`}
              >
                <Settings className="w-5 h-5" />
                <span>Settings</span>
              </button>
            </div>
          </aside>

          {/* Main Active Screen */}
          <main className="flex-1 flex flex-col overflow-hidden">
            {view === 'home' && (
              <HomeLauncher
                pinnedTools={pinnedTools}
                allToolsCount={KALI_TOOLS.length}
                gridColumns={prefs.gridColumns}
                monitorMode={shellState.monitorMode}
                wlanMac={shellState.wlanMac}
                chrootMounted={chrootMounted}
                onLaunchTool={handleLaunchTool}
                onNavigateView={navigateRunnerTarget}
                onLock={() => setView('lock')}
              />
            )}

            {view === 'drawer' && (
              <AppDrawer
                pinnedIds={prefs.pinnedIds}
                onTogglePin={handleTogglePin}
                onLaunchTool={handleLaunchTool}
              />
            )}

            {view === 'terminal' && (
              <TerminalApp
                shellState={shellState}
                onUpdateShellState={setShellState}
                pendingCommand={pendingTerminalCmd}
                onConsumePendingCommand={() => setPendingTerminalCmd(null)}
                onNavigateTarget={(target) => navigateRunnerTarget(target)}
                onLock={() => setView('lock')}
              />
            )}

            {view === 'tools' && (
              <ToolWorkbench
                activeTab={workbenchTab}
                onChangeTab={setWorkbenchTab}
                fs={shellState.fs}
                monitorMode={shellState.monitorMode}
                wlanMac={shellState.wlanMac}
                onToggleMonitorMode={() =>
                  setShellState((prev) => ({ ...prev, monitorMode: !prev.monitorMode }))
                }
                onUpdateMac={(newMac) =>
                  setShellState((prev) => ({ ...prev, wlanMac: newMac }))
                }
                onSaveFile={handleSaveFileFromTool}
                onRunInTerminal={handleRunInTerminal}
              />
            )}

            {view === 'system' && (
              <SystemMonitorApp
                services={shellState.services}
                installedPackages={shellState.installedPackages}
                onToggleService={handleToggleService}
                onTogglePackage={handleTogglePackage}
              />
            )}

            {view === 'files' && (
              <FileManagerApp fs={shellState.fs} onUpdateFs={handleUpdateFs} />
            )}

            {view === 'settings' && (
              <SettingsApp
                wallpaper={prefs.wallpaper}
                onChangeWallpaper={(wp) => setPrefs((p) => ({ ...p, wallpaper: wp }))}
                theme={prefs.theme}
                onToggleTheme={() =>
                  setPrefs((p) => ({ ...p, theme: p.theme === 'dark' ? 'light' : 'dark' }))
                }
                gridColumns={prefs.gridColumns}
                onChangeGridColumns={(cols) => setPrefs((p) => ({ ...p, gridColumns: cols }))}
                chrootMounted={chrootMounted}
                onToggleChroot={() => setChrootMounted((c) => !c)}
                onResetDefaults={handleResetDefaults}
              />
            )}
          </main>

          {/* Mobile Thumb-Zone Bottom Dock (64px + 28px status bar = 92px < 15% of 844px) */}
          <nav
            aria-label="Mobile launcher dock"
            className="lg:hidden h-16 px-2 border-t border-slate-200/80 dark:border-slate-800/90 bg-white/90 dark:bg-[#0F1520]/95 backdrop-blur-md grid grid-cols-5 items-center shrink-0"
          >
            {navItems.map((item) => {
              const active = view === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setView(item.id)}
                  aria-current={active ? 'page' : undefined}
                  className={`min-h-[48px] rounded-xl flex flex-col items-center justify-center gap-0.5 text-[11px] font-medium transition-colors cursor-pointer ${
                    active
                      ? 'text-[#2E86DE]'
                      : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100'
                  }`}
                >
                  {item.icon}
                  <span>{item.label}</span>
                </button>
              );
            })}
          </nav>
        </div>
      )}
    </div>
  );
}
