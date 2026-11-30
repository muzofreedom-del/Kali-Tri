import React, { useEffect, useState } from 'react';
import { Wifi, WifiOff, BatteryCharging, Battery, Radio, ShieldCheck } from 'lucide-react';
import { EnvironmentStatus } from '../core/androidEnvironment';

interface StatusBarProps {
  monitorMode: boolean;
  env: EnvironmentStatus;
}

export const StatusBar: React.FC<StatusBarProps> = ({ monitorMode, env }) => {
  const [now, setNow] = useState(() => new Date());

  useEffect(() => {
    const timer = window.setInterval(() => setNow(new Date()), 15000);
    return () => window.clearInterval(timer);
  }, []);

  const timeStr = now.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
  const battPct = env.telemetry.batteryPct;

  return (
    <div
      className="h-7 px-3 sm:px-4 flex items-center justify-between text-xs font-medium bg-[#050708] text-slate-300 border-b border-emerald-950/70 select-none shrink-0"
      aria-label="Device status bar"
    >
      <div className="flex items-center gap-2 min-w-0">
        <span className="font-mono tabular-nums font-semibold text-emerald-400">
          {timeStr}
        </span>
        <span aria-hidden="true" className="text-slate-600">
          ·
        </span>
        <span className="truncate text-slate-200">{env.telemetry.deviceModel}</span>
        <span className="hidden sm:inline text-slate-600" aria-hidden="true">
          ·
        </span>
        <span className="hidden sm:inline text-slate-400 truncate">
          {env.runtimeMode === 'android-apk' ? 'Android Native Bridge' : 'Web Preview'}
        </span>
      </div>

      <div className="flex items-center gap-3 shrink-0 font-mono tabular-nums">
        {env.companion.connected && (
          <span className="inline-flex items-center gap-1 text-emerald-400">
            <ShieldCheck className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">Companion</span>
          </span>
        )}
        {monitorMode && (
          <span className="inline-flex items-center gap-1 text-amber-400 font-semibold">
            <Radio className="w-3.5 h-3.5" />
            <span>wlan0mon</span>
          </span>
        )}
        <span className="inline-flex items-center gap-1">
          {env.telemetry.isOnline ? (
            <Wifi className="w-3.5 h-3.5 text-emerald-400" />
          ) : (
            <WifiOff className="w-3.5 h-3.5 text-amber-400" />
          )}
          <span className="hidden sm:inline">{env.telemetry.networkType}</span>
        </span>
        <span className="inline-flex items-center gap-1 text-slate-300">
          {env.telemetry.isCharging ? (
            <BatteryCharging className="w-3.5 h-3.5 text-emerald-400" />
          ) : (
            <Battery className="w-3.5 h-3.5 text-slate-400" />
          )}
          <span>{battPct !== null ? `${battPct}%` : 'N/A'}</span>
        </span>
      </div>
    </div>
  );
};
