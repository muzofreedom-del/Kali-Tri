import React, { useEffect, useState } from 'react';
import { LockOpen, Shield } from 'lucide-react';

interface LockScreenProps {
  wallpaperUrl: string | null;
  onUnlock: () => void;
}

export const LockScreen: React.FC<LockScreenProps> = ({ wallpaperUrl, onUnlock }) => {
  const [now, setNow] = useState(() => new Date());

  useEffect(() => {
    const id = window.setInterval(() => setNow(new Date()), 10000);
    return () => window.clearInterval(id);
  }, []);

  const timeStr = now.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
  const dateStr = now.toLocaleDateString([], {
    weekday: 'long',
    month: 'short',
    day: 'numeric',
  });

  return (
    <div className="relative flex-1 flex flex-col items-center justify-between px-6 py-12 overflow-hidden bg-[#050708] text-slate-100">
      {wallpaperUrl && (
        <img
          src={wallpaperUrl}
          alt="Kali Spark wallpaper"
          referrerPolicy="no-referrer"
          className="absolute inset-0 w-full h-full object-cover opacity-55 pointer-events-none"
        />
      )}
      <div className="absolute inset-0 bg-gradient-to-b from-[#050708]/75 via-[#050708]/40 to-[#050708]/90 pointer-events-none" />

      <div className="relative z-10 flex flex-col items-center text-center mt-6">
        <div className="w-16 h-16 rounded-2xl overflow-hidden border border-slate-700/80 shadow-lg bg-[#111827] mb-6 flex items-center justify-center">
          <img
            src="/src/assets/images/kali_avatar_dragon_1796032645600.jpg"
            alt="Kali Dragon Emblem"
            referrerPolicy="no-referrer"
            className="w-full h-full object-cover"
          />
        </div>
        <div className="font-display text-6xl sm:text-7xl font-semibold tracking-tight tabular-nums text-white">
          {timeStr}
        </div>
        <div className="mt-2 text-sm sm:text-base text-slate-300 font-medium">{dateStr}</div>
        <div className="mt-4 flex items-center gap-2 text-xs text-slate-400">
          <span>Kali NetHunter 2026.2</span>
          <span aria-hidden="true">·</span>
          <span>Tecno Spark 40</span>
        </div>
      </div>

      <div className="relative z-10 w-full max-w-xs flex flex-col items-center gap-3 mb-4">
        <button
          type="button"
          onClick={onUnlock}
          className="w-full min-h-[48px] px-6 py-3 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-medium text-sm flex items-center justify-center gap-2 shadow-lg transition-colors cursor-pointer"
        >
          <LockOpen className="w-4 h-4" />
          <span>Unlock Kali Launcher</span>
        </button>
        <div className="flex items-center gap-1.5 text-xs text-slate-400">
          <Shield className="w-3.5 h-3.5 text-slate-400" />
          <span>Encrypted ARM64 Workspace</span>
        </div>
      </div>
    </div>
  );
};
