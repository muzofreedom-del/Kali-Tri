import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  LayoutDashboard,
  Shield,
  Terminal,
  Monitor,
  BookOpen,
  FolderOpen,
  Settings,
  Cpu,
  Smartphone,
  ShieldAlert,
} from 'lucide-react';
import { KALI_TOOLS, KaliTool, RunnerTarget } from './core/kaliCatalog';
import { createInitialFs, FsNode, writeFileNode } from './core/virtualFs';
import { createInitialServices, setServiceState } from './core/kaliSystem';
import { ShellState } from './core/kaliShell';
import {
  checkKexVncStatus,
  collectEnvironmentStatus,
  createInitialEnvironmentStatus,
  EnvironmentStatus,
} from './core/androidEnvironment';
import { ToolboxDomain } from './core/workstationTools';
import { StatusBar } from './components/StatusBar';
import { DashboardView } from './components/DashboardView';
import { ToolboxMode, ToolboxView } from './components/ToolboxView';
import { CommandCentreView, CommandProfile } from './components/CommandCentreView';
import { PlatformHubsView } from './components/PlatformHubsView';
import { KexDesktopView } from './components/KexDesktopView';
import { LearningCentreView } from './components/LearningCentreView';
import { ToolWorkbench, WorkbenchTab } from './components/ToolWorkbench';
import { FileManagerApp } from './components/FileManagerApp';
import { SettingsApp, WallpaperId } from './components/SettingsApp';
import { SystemMonitorApp } from './components/SystemMonitorApp';
import { LockScreen } from './components/LockScreen';

type LauncherView =
  | 'dashboard'
  | 'toolbox'
  | 'command'
  | 'kex'
  | 'learn'
  | 'nethunter'
  | 'termux'
  | 'system'
  | 'files'
  | 'settings'
  | 'lock';

const STORAGE_KEY = 'kali_spark_workstation_prefs_v2';

interface StoredPrefs {
  pinnedIds: string[];
  recentToolIds: string[];
  completedLabIds: string[];
  wallpaper: WallpaperId;
  theme: 'dark' | 'light';
  gridColumns: 4 | 5;
}

const DEFAULT_PINNED_IDS = KALI_TOOLS.filter((t) => t.pinnedByDefault).map((t) => t.id);
const DEFAULT_RECENT_IDS = ['nmap-scanner', 'yara-scanner', 'adb-wireless', 'zsh-terminal'];

function loadPrefs(): StoredPrefs {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) {
      return {
        pinnedIds: DEFAULT_PINNED_IDS,
        recentToolIds: DEFAULT_RECENT_IDS,
        completedLabIds: [],
        wallpaper: 'dragon',
        theme: 'dark',
        gridColumns: 4,
      };
    }
    const parsed = JSON.parse(raw) as Partial<StoredPrefs>;
    return {
      pinnedIds:
        Array.isArray(parsed.pinnedIds) && parsed.pinnedIds.length > 0
          ? parsed.pinnedIds
          : DEFAULT_PINNED_IDS,
      recentToolIds: Array.isArray(parsed.recentToolIds)
        ? parsed.recentToolIds
        : DEFAULT_RECENT_IDS,
      completedLabIds: Array.isArray(parsed.completedLabIds) ? parsed.completedLabIds : [],
      wallpaper:
        parsed.wallpaper === 'topo' || parsed.wallpaper === 'obsidian' ? parsed.wallpaper : 'dragon',
      theme: parsed.theme === 'light' ? 'light' : 'dark',
      gridColumns: parsed.gridColumns === 5 ? 5 : 4,
    };
  } catch {
    return {
      pinnedIds: DEFAULT_PINNED_IDS,
      recentToolIds: DEFAULT_RECENT_IDS,
      completedLabIds: [],
      wallpaper: 'dragon',
      theme: 'dark',
      gridColumns: 4,
    };
  }
}

export default function App() {
  const [prefs, setPrefs] = useState<StoredPrefs>(() => loadPrefs());
  const [view, setView] = useState<LauncherView>('dashboard');
  const [toolboxMode, setToolboxMode] = useState<ToolboxMode>('catalog');
  const [toolboxDomain, setToolboxDomain] = useState<'All' | ToolboxDomain>('All');
  const [workbenchTab, setWorkbenchTab] = useState<WorkbenchTab>('nmap');
  const [commandProfile, setCommandProfile] = useState<CommandProfile>('kali');
  const [chrootMounted, setChrootMounted] = useState(true);
  const [pendingTerminalCmd, setPendingTerminalCmd] = useState<string | null>(null);
  const [env, setEnv] = useState<EnvironmentStatus>(() => createInitialEnvironmentStatus());
  // Kept in memory only (never written to localStorage)
  const [companionToken, setCompanionToken] = useState('');

  const [shellState, setShellState] = useState<ShellState>(() => ({
    cwd: '/home/kali',
    user: 'kali',
    hostname: 'kali-spark40',
    fs: createInitialFs(),
    history: ['neofetch', 'nmap -sV 192.168.1.1', 'yara --version'],
    monitorMode: false,
    wlanMac: '02:7c:4a:91:e8:30',
    services: createInitialServices(),
    installedPackages: Array.from(new Set(KALI_TOOLS.map((t) => t.packageName))),
  }));

  useEffect(() => {
    // Always maintain dark class for high-contrast black & emerald workstation readability
    document.documentElement.classList.add('dark');
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(prefs));
    } catch {
      // Ignore storage quota errors
    }
  }, [prefs]);

  const refreshEnvironment = useCallback(async () => {
    const next = await collectEnvironmentStatus(env.companion);
    setEnv(next);
  }, [env.companion]);

  useEffect(() => {
    void refreshEnvironment();
  }, []);

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    if (params.get('autostart') === '1') {
      setView('dashboard');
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

  const recordRecentTool = (toolId: string) => {
    setPrefs((prev) => ({
      ...prev,
      recentToolIds: [toolId, ...prev.recentToolIds.filter((id) => id !== toolId)].slice(0, 6),
    }));
  };

  const navigateTarget = (
    target:
      | 'dashboard'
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
  ) => {
    if (
      target === 'dashboard' ||
      target === 'toolbox' ||
      target === 'command' ||
      target === 'kex' ||
      target === 'learn' ||
      target === 'nethunter' ||
      target === 'termux' ||
      target === 'files' ||
      target === 'system' ||
      target === 'settings'
    ) {
      setView(target);
      return;
    }
    if (target === 'terminal') {
      setCommandProfile('kali');
      setView('command');
      return;
    }
    setWorkbenchTab(target);
    setToolboxMode('labs');
    setView('toolbox');
  };

  const handleLaunchTool = (tool: KaliTool) => {
    recordRecentTool(tool.id);
    if (tool.runner === 'terminal') {
      if (tool.id === 'termux-api') {
        setCommandProfile('termux');
        setView('command');
        return;
      }
      if (tool.id !== 'zsh-terminal') {
        setPendingTerminalCmd(tool.defaultCommand);
      }
      setCommandProfile('kali');
      setView('command');
    } else if (tool.runner === 'files' || tool.runner === 'system' || tool.runner === 'settings') {
      setView(tool.runner);
    } else {
      setWorkbenchTab(tool.runner);
      setToolboxMode('labs');
      setView('toolbox');
    }
  };

  const handleSelectCategory = (domain: ToolboxDomain) => {
    setToolboxDomain(domain);
    setToolboxMode('catalog');
    setView('toolbox');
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
    setCommandProfile('kali');
    setView('command');
  };

  const handleSendToCommand = (profile: CommandProfile, cmd: string) => {
    if (profile === 'kali') {
      setPendingTerminalCmd(cmd);
    }
    setCommandProfile(profile);
    setView('command');
  };

  const handleProbeKex = (port: number) => {
    const kexStatus = checkKexVncStatus(port);
    setEnv((prev) => ({
      ...prev,
      kexServer: kexStatus,
      checkedAtIso: new Date().toISOString(),
    }));
  };

  const handleCompleteLab = (moduleId: string) => {
    setPrefs((prev) => ({
      ...prev,
      completedLabIds: prev.completedLabIds.includes(moduleId)
        ? prev.completedLabIds
        : [...prev.completedLabIds, moduleId],
    }));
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
      recentToolIds: DEFAULT_RECENT_IDS,
      completedLabIds: [],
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
      history: ['neofetch', 'nmap -sV 192.168.1.1'],
      monitorMode: false,
      wlanMac: '02:7c:4a:91:e8:30',
      services: createInitialServices(),
      installedPackages: Array.from(new Set(KALI_TOOLS.map((t) => t.packageName))),
    });
  };

  const primaryNav: Array<{ id: Exclude<LauncherView, 'lock'>; label: string; icon: React.ReactNode }> = [
    { id: 'dashboard', label: 'Dashboard', icon: <LayoutDashboard className="w-5 h-5" /> },
    { id: 'toolbox', label: 'Toolbox', icon: <Shield className="w-5 h-5" /> },
    { id: 'command', label: 'Command', icon: <Terminal className="w-5 h-5" /> },
    { id: 'kex', label: 'KeX', icon: <Monitor className="w-5 h-5" /> },
    { id: 'learn', label: 'Learn', icon: <BookOpen className="w-5 h-5" /> },
  ];

  const secondaryRail: Array<{ id: Exclude<LauncherView, 'lock'>; label: string; icon: React.ReactNode }> = [
    { id: 'nethunter', label: 'NetHunter', icon: <ShieldAlert className="w-4 h-4" /> },
    { id: 'termux', label: 'Termux', icon: <Smartphone className="w-4 h-4" /> },
    { id: 'files', label: 'Files', icon: <FolderOpen className="w-4 h-4" /> },
    { id: 'system', label: 'System', icon: <Cpu className="w-4 h-4" /> },
    { id: 'settings', label: 'Settings', icon: <Settings className="w-4 h-4" /> },
  ];

  return (
    <div
      className="relative h-dvh w-full flex flex-col overflow-hidden bg-[#050708] text-slate-100"
      data-active-view={view}
    >
      {/* Top Compact Device Telemetry Bar */}
      <div className="relative z-20">
        <StatusBar
          env={env}
          monitorMode={shellState.monitorMode}
        />
      </div>

      {view === 'lock' ? (
        <LockScreen wallpaperUrl={wallpaperUrl} onUnlock={() => setView('dashboard')} />
      ) : (
        <div className="relative z-10 flex-1 flex flex-col lg:flex-row overflow-hidden">
          {/* Desktop Left Workspace Rail */}
          <aside
            aria-label="Workspace navigation"
            className="hidden lg:flex w-20 flex-col items-center justify-between py-4 border-r border-[#18222B] bg-[#0C1115] shrink-0 overflow-y-auto kali-scroll"
          >
            <div className="flex flex-col items-center gap-2 w-full px-2">
              <button
                type="button"
                onClick={() => setView('dashboard')}
                aria-label="Kali Spark Workstation Home"
                className="w-11 h-11 rounded-xl overflow-hidden border border-emerald-500/40 mb-1 cursor-pointer shrink-0"
              >
                <img
                  src="/src/assets/images/kali_avatar_dragon_1796032645600.jpg"
                  alt="Kali Dragon"
                  referrerPolicy="no-referrer"
                  className="w-full h-full object-cover"
                />
              </button>

              {primaryNav.map((item) => {
                const active = view === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => setView(item.id)}
                    aria-current={active ? 'page' : undefined}
                    className={`w-full min-h-[48px] rounded-xl flex flex-col items-center justify-center gap-1 text-[11px] font-medium transition-colors cursor-pointer ${
                      active
                        ? 'bg-emerald-600 text-white'
                        : 'text-slate-400 hover:bg-[#141C23] hover:text-white'
                    }`}
                  >
                    {item.icon}
                    <span>{item.label}</span>
                  </button>
                );
              })}
            </div>

            <div className="w-full px-2 pt-3 border-t border-[#18222B] flex flex-col gap-1.5">
              {secondaryRail.map((item) => {
                const active = view === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => setView(item.id)}
                    aria-current={active ? 'page' : undefined}
                    className={`w-full min-h-[44px] rounded-xl flex flex-col items-center justify-center gap-0.5 text-[10px] font-medium transition-colors cursor-pointer ${
                      active
                        ? 'bg-emerald-600 text-white'
                        : 'text-slate-400 hover:bg-[#141C23] hover:text-white'
                    }`}
                  >
                    {item.icon}
                    <span>{item.label}</span>
                  </button>
                );
              })}
            </div>
          </aside>

          {/* Main Active Screen */}
          <main className="flex-1 flex flex-col overflow-hidden">
            {view === 'dashboard' && (
              <DashboardView
                env={env}
                allTools={KALI_TOOLS}
                pinnedTools={pinnedTools}
                recentToolIds={prefs.recentToolIds}
                monitorMode={shellState.monitorMode}
                onLaunchTool={handleLaunchTool}
                onSelectCategory={handleSelectCategory}
                onNavigateView={navigateTarget}
                onLock={() => setView('lock')}
              />
            )}

            {view === 'toolbox' && (
              <ToolboxView
                env={env}
                selectedDomain={toolboxDomain}
                onChangeDomain={setToolboxDomain}
                mode={toolboxMode}
                onChangeMode={setToolboxMode}
                pinnedIds={prefs.pinnedIds}
                onTogglePin={handleTogglePin}
                onLaunchTool={handleLaunchTool}
                renderLabs={() => (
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
              />
            )}

            {view === 'command' && (
              <CommandCentreView
                profile={commandProfile}
                onChangeProfile={setCommandProfile}
                env={env}
                companionToken={companionToken}
                shellState={shellState}
                onUpdateShellState={setShellState}
                pendingCommand={pendingTerminalCmd}
                onConsumePendingCommand={() => setPendingTerminalCmd(null)}
                onNavigateTarget={(target) => navigateTarget(target)}
                onLock={() => setView('lock')}
                onProbeKex={handleProbeKex}
              />
            )}

            {view === 'kex' && (
              <KexDesktopView
                env={env}
                onProbeKex={handleProbeKex}
                onSendToCommand={handleSendToCommand}
              />
            )}

            {view === 'learn' && (
              <LearningCentreView
                completedIds={prefs.completedLabIds}
                onCompleteModule={handleCompleteLab}
                onTryCommand={handleRunInTerminal}
              />
            )}

            {(view === 'nethunter' || view === 'termux') && (
              <PlatformHubsView
                key={view}
                initialHub={view}
                env={env}
                companionToken={companionToken}
                onChangeCompanionToken={setCompanionToken}
                onUpdateCompanion={(nextCompanion) =>
                  setEnv((prev) => ({ ...prev, companion: nextCompanion }))
                }
                onRefreshEnv={() => void refreshEnvironment()}
                onGoToKex={() => setView('kex')}
                onGoToSystem={() => setView('system')}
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
            aria-label="Mobile workstation dock"
            className="lg:hidden h-16 px-2 border-t border-[#18222B] bg-[#0C1115]/95 backdrop-blur-md grid grid-cols-5 items-center shrink-0"
          >
            {primaryNav.map((item) => {
              const active = view === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setView(item.id)}
                  aria-current={active ? 'page' : undefined}
                  className={`min-h-[48px] rounded-xl flex flex-col items-center justify-center gap-0.5 text-[11px] font-medium transition-colors cursor-pointer ${
                    active
                      ? 'text-emerald-400'
                      : 'text-slate-400 hover:text-slate-100'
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
