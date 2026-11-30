import React, { useEffect, useState } from 'react';
import { Wifi, WifiOff, BatteryCharging, Radio } from 'lucide-react';
import { useOnlineStatus } from '../hooks/usePWAInstall';

interface StatusBarProps {
  monitorMode: boolean;
  chrootMounted: boolean;
}

export const StatusBar: React.FC<StatusBarProps> = ({ monitorMode, chrootMounted }) => {
  const isOnline = useOnlineStatus();
  const [now, setNow] = useState(() => new Date());

  useEffect(() => {
    const timer = window.setInterval(() => setNow(new Date()), 15000);
    return () => window.clearInterval(timer);
  }, []);

  const timeStr = now.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });

  return (
    <div
      className="h-7 px-4 flex items-center justify-between text-xs font-medium bg-slate-100/90 dark:bg-[#0B0F17]/90 text-slate-700 dark:text-slate-300 border-b border-slate-200/80 dark:border-slate-800/80 backdrop-blur-md select-none shrink-0"
      aria-label="Device status bar"
    >
      <div className="flex items-center gap-2 min-w-0">
        <span className="font-mono tabular-nums font-semibold text-slate-900 dark:text-slate-100">
          {timeStr}
        </span>
        <span aria-hidden="true" className="text-slate-400 dark:text-slate-600">
          ·
        </span>
        <span className="truncate">Tecno Spark 40</span>
        <span className="hidden sm:inline text-slate-400 dark:text-slate-600" aria-hidden="true">
          ·
        </span>
        <span className="hidden sm:inline text-slate-500 dark:text-slate-400 truncate">
          {chrootMounted ? 'ARM64 Chroot Active' : 'Chroot Unmounted'}
        </span>
      </div>

      <div className="flex items-center gap-3 shrink-0 font-mono tabular-nums">
        {monitorMode && (
          <span className="inline-flex items-center gap-1 text-[#2E86DE] font-semibold">
            <Radio className="w-3.5 h-3.5" />
            <span>wlan0mon</span>
          </span>
        )}
        <span className="inline-flex items-center gap-1">
          {isOnline ? (
            <Wifi className="w-3.5 h-3.5 text-slate-700 dark:text-slate-300" />
          ) : (
            <WifiOff className="w-3.5 h-3.5 text-amber-500" />
          )}
          <span className="hidden sm:inline">{isOnline ? 'wlan0' : 'Offline'}</span>
        </span>
        <span className="inline-flex items-center gap-1">
          <BatteryCharging className="w-3.5 h-3.5 text-emerald-500" />
          <span>87%</span>
        </span>
      </div>
    </div>
  );
};
