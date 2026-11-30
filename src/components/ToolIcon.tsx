import React from 'react';
import {
  Terminal,
  Radar,
  Globe,
  Search,
  ShieldAlert,
  FolderSearch,
  Database,
  KeyRound,
  Lock,
  Hash,
  Wifi,
  Radio,
  Cpu,
  Flame,
  Binary,
  Activity,
  HardDrive,
  Network,
  FolderOpen,
  Settings,
  Bug,
  Layers,
} from 'lucide-react';
import { KaliCategory } from '../core/kaliCatalog';

interface ToolIconProps {
  toolId: string;
  category?: Exclude<KaliCategory, 'All'>;
  className?: string;
}

export const ToolIcon: React.FC<ToolIconProps> = ({ toolId, className = 'w-5 h-5' }) => {
  switch (toolId) {
    case 'zsh-terminal':
      return <Terminal className={className} />;
    case 'nmap':
    case 'masscan':
      return <Radar className={className} />;
    case 'dns-whois':
    case 'whois':
    case 'theharvester':
    case 'amass':
      return <Globe className={className} />;
    case 'nikto':
    case 'lynis':
      return <ShieldAlert className={className} />;
    case 'gobuster':
    case 'ffuf':
      return <FolderSearch className={className} />;
    case 'burpsuite':
    case 'proxychains':
    case 'chisel':
      return <Layers className={className} />;
    case 'wpscan':
    case 'sherlock':
      return <Search className={className} />;
    case 'sqlmap':
      return <Database className={className} />;
    case 'hydra':
    case 'crunch':
      return <KeyRound className={className} />;
    case 'john':
    case 'hashcat':
      return <Lock className={className} />;
    case 'hashid':
      return <Hash className={className} />;
    case 'aircrack':
      return <Wifi className={className} />;
    case 'wifite':
    case 'kismet':
      return <Radio className={className} />;
    case 'macchanger':
      return <Network className={className} />;
    case 'msfconsole':
    case 'msfvenom':
      return <Flame className={className} />;
    case 'searchsploit':
      return <Bug className={className} />;
    case 'tshark':
    case 'bettercap':
    case 'responder':
      return <Activity className={className} />;
    case 'radare2':
    case 'apktool':
    case 'ghidra':
      return <Binary className={className} />;
    case 'binwalk':
    case 'exiftool':
    case 'autopsy':
      return <HardDrive className={className} />;
    case 'netcat':
    case 'nethunter-hid':
    case 'kali-system':
      return <Cpu className={className} />;
    case 'files-app':
      return <FolderOpen className={className} />;
    case 'nethunter-settings':
      return <Settings className={className} />;
    default:
      return <Terminal className={className} />;
  }
};

export function getToolAccentClass(category: Exclude<KaliCategory, 'All'>): string {
  switch (category) {
    case 'Information Gathering':
      return 'text-sky-400 bg-sky-500/12 border-sky-500/20';
    case 'Vulnerability Analysis':
    case 'Web Application Analysis':
      return 'text-amber-400 bg-amber-500/12 border-amber-500/20';
    case 'Database Assessment':
    case 'Exploitation Tools':
      return 'text-rose-400 bg-rose-500/12 border-rose-500/20';
    case 'Password Attacks':
      return 'text-indigo-400 bg-indigo-500/12 border-indigo-500/20';
    case 'Wireless Attacks':
    case 'Sniffing & Spoofing':
      return 'text-emerald-400 bg-emerald-500/12 border-emerald-500/20';
    case 'Reverse Engineering':
    case 'Forensics':
    case 'Post Exploitation':
      return 'text-cyan-400 bg-cyan-500/12 border-cyan-500/20';
    case 'System & Reporting':
    default:
      return 'text-[#2E86DE] bg-[#2E86DE]/14 border-[#2E86DE]/25';
  }
}
