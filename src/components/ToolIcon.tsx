import React from 'react';
import {
  Radar,
  Globe,
  ShieldAlert,
  Database,
  KeyRound,
  Wifi,
  Cpu,
  Flame,
  Activity,
  Terminal,
  Binary,
  Settings,
  FolderOpen,
  Usb,
  Lock,
  Smartphone,
  Bug,
} from 'lucide-react';
import { KaliCategory } from '../core/kaliCatalog';

interface ToolIconProps {
  toolId: string;
  category: Exclude<KaliCategory, 'All'>;
  className?: string;
}

export const ToolIcon: React.FC<ToolIconProps> = ({ toolId, category, className = 'w-5 h-5' }) => {
  if (toolId === 'zsh-terminal') return <Terminal className={className} />;
  if (toolId === 'files-app') return <FolderOpen className={className} />;
  if (toolId === 'nethunter-settings') return <Settings className={className} />;
  if (toolId === 'kali-system') return <Cpu className={className} />;
  if (toolId === 'nethunter-hid') return <Usb className={className} />;
  if (toolId === 'tshark' || toolId === 'bettercap') return <Activity className={className} />;
  if (toolId === 'macchanger') return <Lock className={className} />;
  if (toolId === 'adb-wireless' || toolId === 'apktool' || toolId === 'permission-inspector' || toolId === 'termux-api') {
    return <Smartphone className={className} />;
  }
  if (toolId === 'yara' || toolId === 'clamav' || toolId === 'jadx') {
    return <Bug className={className} />;
  }

  switch (category) {
    case 'Information Gathering':
      return toolId.includes('dns') || toolId === 'whois' ? (
        <Globe className={className} />
      ) : (
        <Radar className={className} />
      );
    case 'Vulnerability Analysis':
    case 'Web Application Analysis':
      return <ShieldAlert className={className} />;
    case 'Database Assessment':
      return <Database className={className} />;
    case 'Password Attacks':
      return <KeyRound className={className} />;
    case 'Wireless Attacks':
      return <Wifi className={className} />;
    case 'Reverse Engineering':
    case 'Forensics':
      return <Binary className={className} />;
    case 'Exploitation Tools':
      return <Flame className={className} />;
    case 'Sniffing & Spoofing':
      return <Activity className={className} />;
    case 'Post Exploitation':
      return <Terminal className={className} />;
    case 'System & Reporting':
      return <Cpu className={className} />;
    default:
      return <Terminal className={className} />;
  }
};

export function getToolAccentClass(category: Exclude<KaliCategory, 'All'>): string {
  switch (category) {
    case 'Information Gathering':
    case 'System & Reporting':
    case 'Sniffing & Spoofing':
      return 'bg-emerald-500/10 text-emerald-400 border-emerald-500/25';
    case 'Vulnerability Analysis':
    case 'Exploitation Tools':
      return 'bg-rose-500/10 text-rose-400 border-rose-500/25';
    case 'Web Application Analysis':
    case 'Database Assessment':
      return 'bg-teal-500/10 text-teal-400 border-teal-500/25';
    case 'Password Attacks':
    case 'Wireless Attacks':
      return 'bg-amber-500/10 text-amber-400 border-amber-500/25';
    case 'Reverse Engineering':
    case 'Forensics':
    case 'Post Exploitation':
      return 'bg-cyan-500/10 text-cyan-400 border-cyan-500/25';
    default:
      return 'bg-emerald-500/10 text-emerald-400 border-emerald-500/25';
  }
}
