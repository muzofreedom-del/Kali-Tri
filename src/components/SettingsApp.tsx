import React from 'react';
import { Moon, Sun, RotateCcw, HardDrive, Smartphone, Grid } from 'lucide-react';
import { PWAInstallButton } from './PWAInstallButton';

export type WallpaperId = 'dragon' | 'topo' | 'obsidian';

interface SettingsAppProps {
  wallpaper: WallpaperId;
  onChangeWallpaper: (wp: WallpaperId) => void;
  theme: 'dark' | 'light';
  onToggleTheme: () => void;
  gridColumns: 4 | 5;
  onChangeGridColumns: (cols: 4 | 5) => void;
  chrootMounted: boolean;
  onToggleChroot: () => void;
  onResetDefaults: () => void;
}

const WALLPAPERS: Array<{ id: WallpaperId; label: string; src: string | null }> = [
  {
    id: 'dragon',
    label: 'Kali Carbon Dragon',
    src: '/src/assets/images/kali_wallpaper_dragon_1796032646310.jpg',
  },
  {
    id: 'topo',
    label: 'Tactical Topographic',
    src: '/src/assets/images/kali_wallpaper_topo_1796032646144.jpg',
  },
  {
    id: 'obsidian',
    label: 'Matte Obsidian',
    src: null,
  },
];

export const SettingsApp: React.FC<SettingsAppProps> = ({
  wallpaper,
  onChangeWallpaper,
  theme,
  onToggleTheme,
  gridColumns,
  onChangeGridColumns,
  chrootMounted,
  onToggleChroot,
  onResetDefaults,
}) => {
  return (
    <div className="flex-1 overflow-y-auto kali-scroll bg-slate-50/95 dark:bg-[#0B0F17]/95 px-4 sm:px-6 lg:px-8 py-6">
      <div className="max-w-4xl mx-auto space-y-6">
        <div>
          <h1 className="text-xl font-semibold text-slate-900 dark:text-white">
            NetHunter &amp; Tecno Spark 40 Settings
          </h1>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
            Customize launcher appearance, ARM64 chroot state, and install to your phone home screen
          </p>
        </div>

        {/* Tecno Spark 40 Install & Hardware Card */}
        <section className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#131B26] p-5 space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="flex items-start gap-3.5">
              <div className="w-11 h-11 rounded-xl bg-[#2E86DE]/15 border border-[#2E86DE]/25 flex items-center justify-center shrink-0">
                <Smartphone className="w-5 h-5 text-[#2E86DE]" />
              </div>
              <div>
                <h2 className="text-sm font-semibold text-slate-900 dark:text-white">
                  Tecno Spark 40 Standalone Launcher
                </h2>
                <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                  Install Kali Spark as a full-screen Progressive Web App on Android HiOS.
                </p>
              </div>
            </div>
            <PWAInstallButton />
          </div>

          <div className="pt-4 border-t border-slate-100 dark:border-slate-800 grid grid-cols-1 sm:grid-cols-3 gap-4 text-xs">
            <div>
              <span className="text-slate-500 dark:text-slate-400">Device Profile</span>
              <div className="mt-1 font-mono font-medium text-slate-900 dark:text-slate-100">
                TECNO Spark 40 (aarch64)
              </div>
            </div>
            <div>
              <span className="text-slate-500 dark:text-slate-400">Kernel &amp; Chroot</span>
              <div className="mt-1 font-mono font-medium text-slate-900 dark:text-slate-100">
                6.6.30-nethunter-arm64
              </div>
            </div>
            <div>
              <span className="text-slate-500 dark:text-slate-400">Chroot Mount</span>
              <div className="mt-1">
                <button
                  type="button"
                  onClick={onToggleChroot}
                  className="inline-flex items-center gap-1.5 font-mono text-xs font-medium text-[#2E86DE] hover:underline cursor-pointer"
                >
                  <HardDrive className="w-3.5 h-3.5" />
                  <span>{chrootMounted ? 'Mounted (Tap to Unmount)' : 'Unmounted (Tap to Mount)'}</span>
                </button>
              </div>
            </div>
          </div>
        </section>

        {/* Wallpaper Picker */}
        <section className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#131B26] p-5 space-y-4">
          <h2 className="text-sm font-semibold text-slate-900 dark:text-white">
            Launcher Wallpaper
          </h2>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5">
            {WALLPAPERS.map((wp) => {
              const active = wallpaper === wp.id;
              return (
                <button
                  key={wp.id}
                  type="button"
                  onClick={() => onChangeWallpaper(wp.id)}
                  className={`rounded-xl border p-2 text-left transition-all cursor-pointer ${
                    active
                      ? 'border-[#2E86DE] ring-2 ring-[#2E86DE]/30'
                      : 'border-slate-200 dark:border-slate-800 hover:border-slate-400'
                  }`}
                >
                  <div className="h-28 rounded-lg overflow-hidden bg-[#0B0F17] mb-2">
                    {wp.src ? (
                      <img
                        src={wp.src}
                        alt={wp.label}
                        referrerPolicy="no-referrer"
                        className="w-full h-full object-cover"
                      />
                    ) : (
                      <div className="w-full h-full bg-gradient-to-br from-[#0B0F17] to-[#161F2E]" />
                    )}
                  </div>
                  <div className="px-1 py-0.5 text-xs font-medium text-slate-900 dark:text-slate-100">
                    {wp.label}
                  </div>
                </button>
              );
            })}
          </div>
        </section>

        {/* Theme & Grid Density */}
        <section className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#131B26] p-5 divide-y divide-slate-100 dark:divide-slate-800">
          <div className="pb-4 flex items-center justify-between gap-4">
            <div>
              <div className="text-sm font-semibold text-slate-900 dark:text-white">
                Interface Theme
              </div>
              <div className="text-xs text-slate-500 dark:text-slate-400">
                Switch between Kali Dark and Clean Light workspace
              </div>
            </div>
            <button
              type="button"
              onClick={onToggleTheme}
              className="min-h-[44px] px-4 rounded-xl border border-slate-300 dark:border-slate-700 text-xs font-medium text-slate-800 dark:text-slate-100 inline-flex items-center gap-2 cursor-pointer"
            >
              {theme === 'dark' ? (
                <>
                  <Moon className="w-4 h-4 text-[#2E86DE]" />
                  <span>Kali Dark</span>
                </>
              ) : (
                <>
                  <Sun className="w-4 h-4 text-amber-500" />
                  <span>Clean Light</span>
                </>
              )}
            </button>
          </div>

          <div className="py-4 flex items-center justify-between gap-4">
            <div>
              <div className="text-sm font-semibold text-slate-900 dark:text-white">
                Mobile Home Grid Columns
              </div>
              <div className="text-xs text-slate-500 dark:text-slate-400">
                Icon columns on Tecno Spark 40 portrait screen
              </div>
            </div>
            <div className="flex items-center gap-1.5">
              {([4, 5] as const).map((cols) => (
                <button
                  key={cols}
                  type="button"
                  onClick={() => onChangeGridColumns(cols)}
                  className={`min-h-[44px] px-3.5 rounded-xl text-xs font-medium inline-flex items-center gap-1.5 cursor-pointer ${
                    gridColumns === cols
                      ? 'bg-[#2E86DE] text-white'
                      : 'bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300'
                  }`}
                >
                  <Grid className="w-3.5 h-3.5" />
                  <span>{cols} Cols</span>
                </button>
              ))}
            </div>
          </div>

          <div className="pt-4 flex items-center justify-between gap-4">
            <div>
              <div className="text-sm font-semibold text-slate-900 dark:text-white">
                Reset Filesystem &amp; Launcher
              </div>
              <div className="text-xs text-slate-500 dark:text-slate-400">
                Restore default /home/kali files, pinned apps, and wallpaper
              </div>
            </div>
            <button
              type="button"
              onClick={onResetDefaults}
              className="min-h-[44px] px-4 rounded-xl border border-rose-300 dark:border-rose-900/60 text-xs font-medium text-rose-600 dark:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/40 inline-flex items-center gap-1.5 cursor-pointer"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>Reset All</span>
            </button>
          </div>
        </section>
      </div>
    </div>
  );
};
