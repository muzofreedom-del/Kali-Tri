import React, { useState } from 'react';
import {
  Play,
  Terminal,
  Copy,
  Check,
  RefreshCw,
  Wifi,
  ShieldAlert,
  Hash,
  Globe,
  Radar,
  KeyRound,
  Activity,
  Flame,
  Binary,
  Usb,
  Bug,
  Smartphone,
} from 'lucide-react';
import { FsNode } from '../core/virtualFs';
import {
  ExploitMsfTab,
  ForensicsReTab,
  NetHunterHidTab,
  PacketSnifferTab,
} from './SecuritySuiteExtra';
import { AndroidSecurityTab, MalwareAnalysisTab } from './MalwareAndroidTabs';
import {
  buildHydraCommand,
  calculatePasswordEntropy,
  DnsRecord,
  generateRandomMac,
  identifyHash,
  NmapProfile,
  NmapScanResult,
  runDnsRecon,
  runNmapScan,
  runWebAudit,
  runWhoisLookup,
  scanWirelessNetworks,
  transformEncoding,
  WebAuditMode,
  WebFinding,
  WhoisRecord,
  WirelessNetwork,
} from '../core/toolRunners';

export type WorkbenchTab =
  | 'nmap'
  | 'dns'
  | 'web'
  | 'sniffer'
  | 'exploit'
  | 'crypto'
  | 'wireless'
  | 'hydra'
  | 'forensics'
  | 'malware'
  | 'android'
  | 'hid';

interface ToolWorkbenchProps {
  activeTab: WorkbenchTab;
  onChangeTab: (tab: WorkbenchTab) => void;
  fs: FsNode;
  monitorMode: boolean;
  wlanMac: string;
  onToggleMonitorMode: () => void;
  onUpdateMac: (newMac: string) => void;
  onSaveFile: (absPath: string, content: string) => void;
  onRunInTerminal: (command: string) => void;
}

const TABS: Array<{ id: WorkbenchTab; label: string; icon: React.ReactNode }> = [
  { id: 'nmap', label: 'Nmap', icon: <Radar className="w-4 h-4" /> },
  { id: 'dns', label: 'DNS & WHOIS', icon: <Globe className="w-4 h-4" /> },
  { id: 'web', label: 'Web Audit', icon: <ShieldAlert className="w-4 h-4" /> },
  { id: 'sniffer', label: 'Packet Sniffer', icon: <Activity className="w-4 h-4" /> },
  { id: 'exploit', label: 'Exploit & MSF', icon: <Flame className="w-4 h-4" /> },
  { id: 'crypto', label: 'Hash & Crypto', icon: <Hash className="w-4 h-4" /> },
  { id: 'wireless', label: 'Wireless', icon: <Wifi className="w-4 h-4" /> },
  { id: 'hydra', label: 'Hydra', icon: <KeyRound className="w-4 h-4" /> },
  { id: 'forensics', label: 'Forensics & RE', icon: <Binary className="w-4 h-4" /> },
  { id: 'malware', label: 'Malware & YARA', icon: <Bug className="w-4 h-4" /> },
  { id: 'android', label: 'Android & ADB', icon: <Smartphone className="w-4 h-4" /> },
  { id: 'hid', label: 'USB HID', icon: <Usb className="w-4 h-4" /> },
];

export const ToolWorkbench: React.FC<ToolWorkbenchProps> = ({
  activeTab,
  onChangeTab,
  fs,
  monitorMode,
  wlanMac,
  onToggleMonitorMode,
  onUpdateMac,
  onSaveFile,
  onRunInTerminal,
}) => {
  const [copiedCmd, setCopiedCmd] = useState(false);

  // Nmap state
  const [nmapTarget, setNmapTarget] = useState('192.168.1.1');
  const [nmapProfile, setNmapProfile] = useState<NmapProfile>('service');
  const [nmapPorts, setNmapPorts] = useState('');
  const [nmapResult, setNmapResult] = useState<NmapScanResult>(() =>
    runNmapScan('192.168.1.1', 'service')
  );
  const [nmapError, setNmapError] = useState('');

  // DNS / WHOIS state
  const [dnsDomain, setDnsDomain] = useState('kali.org');
  const [dnsRecords, setDnsRecords] = useState<DnsRecord[]>(() => runDnsRecon('kali.org'));
  const [whoisData, setWhoisData] = useState<WhoisRecord>(() => runWhoisLookup('kali.org'));
  const [dnsError, setDnsError] = useState('');

  // Web Audit state
  const [webUrl, setWebUrl] = useState('http://192.168.1.10');
  const [webMode, setWebMode] = useState<WebAuditMode>('gobuster');
  const [webWordlist, setWebWordlist] = useState('common.txt');
  const [webResult, setWebResult] = useState<{ command: string; findings: WebFinding[] }>(() =>
    runWebAudit('http://192.168.1.10', 'gobuster', 'common.txt')
  );
  const [webError, setWebError] = useState('');

  // Crypto state
  const [cryptoMode, setCryptoMode] = useState<'identify' | 'codec' | 'entropy'>('identify');
  const [hashInput, setHashInput] = useState('5d41402abc4b2a76b9719d911017c592');
  const [codecInput, setCodecInput] = useState('kali-spark-40');
  const [codecType, setCodecType] = useState<
    'base64-enc' | 'base64-dec' | 'hex-enc' | 'hex-dec' | 'url-enc' | 'url-dec' | 'rot13'
  >('base64-enc');
  const [passwordInput, setPasswordInput] = useState('Spark40!NetHunter');
  const [sha256Output, setSha256Output] = useState('');

  // Wireless state
  const [macCounter, setMacCounter] = useState(1);
  const [apList, setApList] = useState<WirelessNetwork[]>(() => scanWirelessNetworks());

  // Hydra state
  const [hydraService, setHydraService] = useState<'ssh' | 'ftp' | 'http-post-form' | 'rdp'>('ssh');
  const [hydraTarget, setHydraTarget] = useState('192.168.1.25');
  const [hydraUser, setHydraUser] = useState('admin');
  const [hydraWordlist, setHydraWordlist] = useState('rockyou-top50.txt');
  const [hydraThreads, setHydraThreads] = useState(4);

  const copyCommand = async (cmd: string) => {
    try {
      await navigator.clipboard.writeText(cmd);
      setCopiedCmd(true);
      window.setTimeout(() => setCopiedCmd(false), 1500);
    } catch {
      // Clipboard blocked in non-HTTPS contexts
    }
  };

  const handleRunNmap = (e: React.FormEvent) => {
    e.preventDefault();
    if (!nmapTarget.trim()) {
      setNmapError('Please enter a target IP address or hostname.');
      return;
    }
    setNmapError('');
    setNmapResult(runNmapScan(nmapTarget, nmapProfile, nmapPorts));
  };

  const handleRunDns = (e: React.FormEvent) => {
    e.preventDefault();
    if (!dnsDomain.trim() || !dnsDomain.includes('.')) {
      setDnsError('Please enter a valid domain name (e.g. kali.org).');
      return;
    }
    setDnsError('');
    setDnsRecords(runDnsRecon(dnsDomain));
    setWhoisData(runWhoisLookup(dnsDomain));
  };

  const handleRunWeb = (e: React.FormEvent) => {
    e.preventDefault();
    if (!webUrl.trim()) {
      setWebError('Please enter a target URL.');
      return;
    }
    setWebError('');
    setWebResult(runWebAudit(webUrl, webMode, webWordlist));
  };

  const handleComputeSha256 = async () => {
    if (!passwordInput) return;
    if (window.crypto?.subtle) {
      const data = new TextEncoder().encode(passwordInput);
      const buf = await window.crypto.subtle.digest('SHA-256', data);
      const hex = Array.from(new Uint8Array(buf))
        .map((b) => b.toString(16).padStart(2, '0'))
        .join('');
      setSha256Output(hex);
    }
  };

  const hashMatches = identifyHash(hashInput);
  const codecResult = transformEncoding(codecInput, codecType);
  const entropyStats = calculatePasswordEntropy(passwordInput);
  const hydraCmd = buildHydraCommand(
    hydraService,
    hydraTarget,
    hydraUser,
    hydraWordlist,
    hydraThreads
  );

  return (
    <div className="flex-1 flex flex-col overflow-hidden bg-[#050708]">
      {/* Sub-navigation for Visual Security Tools */}
      <div className="px-4 sm:px-6 lg:px-8 pt-4 pb-3 border-b border-slate-200 dark:border-slate-800 shrink-0">
        <div className="max-w-6xl mx-auto">
          <div className="flex items-center justify-between gap-4 mb-3">
            <div>
              <h1 className="text-lg sm:text-xl font-semibold text-slate-900 dark:text-white">
                NetHunter Visual Toolkit
              </h1>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Authorized lab &amp; diagnostic runners · Generates exact Kali CLI commands
              </p>
            </div>
          </div>

          <div
            className="flex items-center gap-1.5 overflow-x-auto kali-scroll pb-1"
            role="tablist"
            aria-label="Security tool workbenches"
          >
            {TABS.map((t) => {
              const active = activeTab === t.id;
              return (
                <button
                  key={t.id}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  onClick={() => onChangeTab(t.id)}
                  className={`min-h-[42px] px-3.5 py-2 rounded-xl text-xs font-medium inline-flex items-center gap-2 whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                    active
                      ? 'bg-emerald-600 text-white'
                      : 'bg-slate-200/70 dark:bg-slate-800/80 text-slate-700 dark:text-slate-300 hover:bg-slate-300/70 dark:hover:bg-slate-700/80'
                  }`}
                >
                  {t.icon}
                  <span>{t.label}</span>
                </button>
              );
            })}
          </div>
        </div>
      </div>

      {/* Active Tool Body */}
      <div className="flex-1 overflow-y-auto kali-scroll px-4 sm:px-6 lg:px-8 py-5">
        <div className="max-w-6xl mx-auto space-y-5">
          {activeTab === 'nmap' && (
            <>
              <form
                onSubmit={handleRunNmap}
                className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-[#0C1115] p-4 sm:p-5 space-y-4"
              >
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <div>
                    <label
                      htmlFor="nmap-target"
                      className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1.5"
                    >
                      Target Host / IP
                    </label>
                    <input
                      id="nmap-target"
                      type="text"
                      value={nmapTarget}
                      onChange={(e) => setNmapTarget(e.target.value)}
                      placeholder="192.168.1.1"
                      className="w-full min-h-[44px] px-3.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-[#050708] font-mono text-sm text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-emerald-500/60"
                    />
                  </div>
                  <div>
                    <label
                      htmlFor="nmap-profile"
                      className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1.5"
                    >
                      Scan Profile
                    </label>
                    <select
                      id="nmap-profile"
                      value={nmapProfile}
                      onChange={(e) => setNmapProfile(e.target.value as NmapProfile)}
                      className="w-full min-h-[44px] px-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-[#050708] text-sm text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-emerald-500/60"
                    >
                      <option value="quick">Quick Fast Scan (-F)</option>
                      <option value="stealth">Stealth SYN (-sS)</option>
                      <option value="service">Service Version (-sV)</option>
                      <option value="aggressive">Aggressive OS &amp; Scripts (-A)</option>
                      <option value="udp">UDP Top 20 (-sU)</option>
                    </select>
                  </div>
                  <div>
                    <label
                      htmlFor="nmap-ports"
                      className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1.5"
                    >
                      Custom Ports (optional)
                    </label>
                    <input
                      id="nmap-ports"
                      type="text"
                      value={nmapPorts}
                      onChange={(e) => setNmapPorts(e.target.value)}
                      placeholder="22,80,443,8080"
                      className="w-full min-h-[44px] px-3.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-[#050708] font-mono text-sm text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-emerald-500/60"
                    />
                  </div>
                </div>

                {nmapError && (
                  <p role="alert" className="text-xs font-medium text-rose-500">
                    {nmapError}
                  </p>
                )}

                <div className="flex flex-wrap items-center justify-between gap-3 pt-2">
                  <div className="font-mono text-xs text-slate-600 dark:text-slate-300 bg-slate-100 dark:bg-[#0B0F17] px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-800 truncate max-w-full">
                    {nmapResult.command}
                  </div>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => onRunInTerminal(nmapResult.command)}
                      className="min-h-[44px] px-3.5 rounded-xl border border-slate-300 dark:border-slate-700 text-xs font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 inline-flex items-center gap-1.5 cursor-pointer"
                    >
                      <Terminal className="w-3.5 h-3.5" />
                      <span>Run in Shell</span>
                    </button>
                    <button
                      type="submit"
                      className="min-h-[44px] px-5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-medium inline-flex items-center gap-1.5 cursor-pointer"
                    >
                      <Play className="w-3.5 h-3.5" />
                      <span>Run Scan</span>
                    </button>
                  </div>
                </div>
              </form>

              <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-[#0C1115] overflow-hidden">
                <div className="px-4 sm:px-5 py-3.5 border-b border-slate-200 dark:border-slate-800 flex flex-wrap items-center justify-between gap-2 text-xs">
                  <span className="font-semibold text-slate-900 dark:text-white">
                    Host: {nmapResult.target} ({nmapResult.resolvedIp})
                  </span>
                  <span className="text-slate-500 dark:text-slate-400 font-mono tabular-nums">
                    Latency {nmapResult.latencyMs}ms · {nmapResult.osGuess} · {nmapResult.durationSec}s
                  </span>
                </div>
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-xs">
                    <thead className="bg-slate-50 dark:bg-[#0F1520] text-slate-500 dark:text-slate-400 border-b border-slate-200 dark:border-slate-800">
                      <tr>
                        <th className="py-2.5 px-4 font-medium">Port</th>
                        <th className="py-2.5 px-4 font-medium">State</th>
                        <th className="py-2.5 px-4 font-medium">Service</th>
                        <th className="py-2.5 px-4 font-medium">Version</th>
                        <th className="py-2.5 px-4 font-medium text-right">Exposure</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100 dark:divide-slate-800/80">
                      {nmapResult.ports.map((p) => (
                        <tr key={`${p.port}-${p.protocol}`} className="hover:bg-slate-50/70 dark:hover:bg-slate-800/40">
                          <td className="py-2.5 px-4 font-mono tabular-nums font-medium text-slate-900 dark:text-slate-100">
                            {p.port}/{p.protocol}
                          </td>
                          <td
                            className={`py-2.5 px-4 font-mono ${
                              p.state === 'open'
                                ? 'text-emerald-600 dark:text-emerald-400'
                                : p.state === 'filtered'
                                ? 'text-amber-600 dark:text-amber-400'
                                : 'text-slate-500'
                            }`}
                          >
                            {p.state}
                          </td>
                          <td className="py-2.5 px-4 font-mono text-slate-800 dark:text-slate-200">
                            {p.service}
                          </td>
                          <td className="py-2.5 px-4 text-slate-600 dark:text-slate-300">
                            {p.version}
                          </td>
                          <td className="py-2.5 px-4 text-right font-medium text-slate-700 dark:text-slate-300">
                            {p.severity}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            </>
          )}

          {activeTab === 'dns' && (
            <>
              <form
                onSubmit={handleRunDns}
                className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-[#0C1115] p-4 sm:p-5 flex flex-col sm:flex-row items-stretch sm:items-end gap-3"
              >
                <div className="flex-1">
                  <label
                    htmlFor="dns-domain"
                    className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1.5"
                  >
                    Domain Name
                  </label>
                  <input
                    id="dns-domain"
                    type="text"
                    value={dnsDomain}
                    onChange={(e) => setDnsDomain(e.target.value)}
                    placeholder="kali.org"
                    className="w-full min-h-[44px] px-3.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-[#050708] font-mono text-sm text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-emerald-500/60"
                  />
                </div>
                <button
                  type="button"
                  onClick={() => onRunInTerminal(`dig ${dnsDomain}`)}
                  className="min-h-[44px] px-4 rounded-xl border border-slate-300 dark:border-slate-700 text-xs font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 inline-flex items-center justify-center gap-1.5 cursor-pointer"
                >
                  <Terminal className="w-3.5 h-3.5" />
                  <span>Run dig in Shell</span>
                </button>
                <button
                  type="submit"
                  className="min-h-[44px] px-5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-medium inline-flex items-center justify-center gap-1.5 cursor-pointer"
                >
                  <Play className="w-3.5 h-3.5" />
                  <span>Query DNS &amp; WHOIS</span>
                </button>
              </form>
              {dnsError && (
                <p role="alert" className="text-xs font-medium text-rose-500">
                  {dnsError}
                </p>
              )}

              <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
                <div className="lg:col-span-7 rounded-2xl border border-slate-200 dark:border-slate-800 bg-[#0C1115] overflow-hidden">
                  <div className="px-4 py-3 border-b border-slate-200 dark:border-slate-800 text-xs font-semibold text-slate-900 dark:text-white">
                    DNS Answer Section
                  </div>
                  <div className="overflow-x-auto">
                    <table className="w-full text-left text-xs">
                      <thead className="bg-slate-50 dark:bg-[#0F1520] text-slate-500 dark:text-slate-400 border-b border-slate-200 dark:border-slate-800">
                        <tr>
                          <th className="py-2.5 px-4 font-medium">Type</th>
                          <th className="py-2.5 px-4 font-medium">TTL</th>
                          <th className="py-2.5 px-4 font-medium">Record Value</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100 dark:divide-slate-800/80 font-mono">
                        {dnsRecords.map((rec, i) => (
                          <tr key={`${rec.type}-${i}`}>
                            <td className="py-2.5 px-4 font-semibold text-emerald-400">{rec.type}</td>
                            <td className="py-2.5 px-4 tabular-nums text-slate-500">{rec.ttl}</td>
                            <td className="py-2.5 px-4 text-slate-800 dark:text-slate-200 break-all">
                              {rec.value}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>

                <div className="lg:col-span-5 rounded-2xl border border-slate-200 dark:border-slate-800 bg-[#0C1115] p-4 sm:p-5">
                  <h2 className="text-xs font-semibold text-slate-900 dark:text-white mb-3">
                    WHOIS Summary · {whoisData.domain}
                  </h2>
                  <dl className="space-y-2.5 text-xs">
                    <div className="flex justify-between gap-2 py-1 border-b border-slate-100 dark:border-slate-800">
                      <dt className="text-slate-500">Registrar</dt>
                      <dd className="text-slate-900 dark:text-slate-100 text-right">{whoisData.registrar}</dd>
                    </div>
                    <div className="flex justify-between gap-2 py-1 border-b border-slate-100 dark:border-slate-800">
                      <dt className="text-slate-500">Created / Expires</dt>
                      <dd className="font-mono tabular-nums text-slate-900 dark:text-slate-100">
                        {whoisData.created} / {whoisData.expires}
                      </dd>
                    </div>
                    <div className="flex justify-between gap-2 py-1 border-b border-slate-100 dark:border-slate-800">
                      <dt className="text-slate-500">Name Servers</dt>
                      <dd className="font-mono text-slate-900 dark:text-slate-100 text-right">
                        {whoisData.nameServers.join(', ')}
                      </dd>
                    </div>
                    <div className="flex justify-between gap-2 py-1">
                      <dt className="text-slate-500">Status</dt>
                      <dd className="font-mono text-slate-900 dark:text-slate-100">{whoisData.status}</dd>
                    </div>
                  </dl>
                </div>
              </div>
            </>
          )}

          {activeTab === 'web' && (
            <>
              <form
                onSubmit={handleRunWeb}
                className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-[#0C1115] p-4 sm:p-5 space-y-4"
              >
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <div>
                    <label
                      htmlFor="web-url"
                      className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1.5"
                    >
                      Target URL
                    </label>
                    <input
                      id="web-url"
                      type="text"
                      value={webUrl}
                      onChange={(e) => setWebUrl(e.target.value)}
                      className="w-full min-h-[44px] px-3.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-[#050708] font-mono text-sm text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-emerald-500/60"
                    />
                  </div>
                  <div>
                    <label
                      htmlFor="web-mode"
                      className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1.5"
                    >
                      Scanner Module
                    </label>
                    <select
                      id="web-mode"
                      value={webMode}
                      onChange={(e) => setWebMode(e.target.value as WebAuditMode)}
                      className="w-full min-h-[44px] px-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-[#050708] text-sm text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-emerald-500/60"
                    >
                      <option value="gobuster">Gobuster (Directory Enum)</option>
                      <option value="nikto">Nikto (Headers &amp; Server)</option>
                      <option value="sqlmap">SQLmap (Parameter Probe)</option>
                    </select>
                  </div>
                  <div>
                    <label
                      htmlFor="web-wordlist"
                      className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1.5"
                    >
                      Wordlist
                    </label>
                    <select
                      id="web-wordlist"
                      value={webWordlist}
                      onChange={(e) => setWebWordlist(e.target.value)}
                      className="w-full min-h-[44px] px-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-[#050708] font-mono text-sm text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-emerald-500/60"
                    >
                      <option value="common.txt">common.txt</option>
                      <option value="rockyou-top50.txt">rockyou-top50.txt</option>
                    </select>
                  </div>
                </div>
                {webError && (
                  <p role="alert" className="text-xs font-medium text-rose-500">
                    {webError}
                  </p>
                )}
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <code className="text-xs font-mono bg-slate-100 dark:bg-[#0B0F17] px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-800 text-slate-700 dark:text-slate-300 truncate max-w-full">
                    {webResult.command}
                  </code>
                  <button
                    type="submit"
                    className="min-h-[44px] px-5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-medium inline-flex items-center gap-1.5 cursor-pointer"
                  >
                    <Play className="w-3.5 h-3.5" />
                    <span>Run Web Audit</span>
                  </button>
                </div>
              </form>

              <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-[#0C1115] overflow-hidden">
                <table className="w-full text-left text-xs">
                  <thead className="bg-slate-50 dark:bg-[#0F1520] text-slate-500 dark:text-slate-400 border-b border-slate-200 dark:border-slate-800">
                    <tr>
                      <th className="py-2.5 px-4 font-medium">Target / Check</th>
                      <th className="py-2.5 px-4 font-medium">Status</th>
                      <th className="py-2.5 px-4 font-medium">Detail</th>
                      <th className="py-2.5 px-4 font-medium text-right">Severity</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 dark:divide-slate-800/80">
                    {webResult.findings.map((f, idx) => (
                      <tr key={idx}>
                        <td className="py-2.5 px-4 font-mono text-slate-900 dark:text-slate-100">
                          {f.pathOrCheck}
                        </td>
                        <td className="py-2.5 px-4 font-mono text-emerald-400">{f.status}</td>
                        <td className="py-2.5 px-4 text-slate-600 dark:text-slate-300">{f.detail}</td>
                        <td className="py-2.5 px-4 text-right font-medium text-slate-700 dark:text-slate-300">
                          {f.severity}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </>
          )}

          {activeTab === 'crypto' && (
            <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-[#0C1115] p-4 sm:p-5 space-y-5">
              <div className="flex flex-wrap gap-2">
                {(
                  [
                    { id: 'identify', label: 'Hash Identifier' },
                    { id: 'codec', label: 'Encoder / Decoder' },
                    { id: 'entropy', label: 'SHA-256 & Entropy' },
                  ] as const
                ).map((sub) => (
                  <button
                    key={sub.id}
                    type="button"
                    onClick={() => setCryptoMode(sub.id)}
                    className={`min-h-[40px] px-3.5 rounded-lg text-xs font-medium cursor-pointer ${
                      cryptoMode === sub.id
                        ? 'bg-emerald-600 text-white'
                        : 'bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300'
                    }`}
                  >
                    {sub.label}
                  </button>
                ))}
              </div>

              {cryptoMode === 'identify' && (
                <div className="space-y-4">
                  <div>
                    <label
                      htmlFor="hash-input"
                      className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1.5"
                    >
                      Paste Hash or Token
                    </label>
                    <input
                      id="hash-input"
                      type="text"
                      value={hashInput}
                      onChange={(e) => setHashInput(e.target.value)}
                      className="w-full min-h-[44px] px-3.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-[#050708] font-mono text-xs sm:text-sm text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-emerald-500/60"
                    />
                  </div>
                  <div className="flex flex-wrap gap-2">
                    <button
                      type="button"
                      onClick={() => setHashInput('5d41402abc4b2a76b9719d911017c592')}
                      className="min-h-[38px] px-3 rounded-lg bg-slate-100 dark:bg-slate-800 text-xs font-mono text-slate-700 dark:text-slate-300 cursor-pointer"
                    >
                      Sample MD5
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        setHashInput('2cf24dba5fb0a30e26e83b2ac5b9e29e1b161e5c1fa7425e73043362938b9824')
                      }
                      className="min-h-[38px] px-3 rounded-lg bg-slate-100 dark:bg-slate-800 text-xs font-mono text-slate-700 dark:text-slate-300 cursor-pointer"
                    >
                      Sample SHA-256
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        setHashInput('$2b$12$eImiTXuWVxfM37uY4JANjQ.W2eV3F9aQ8p6X5K9G8y4nV1a2b3c4d')
                      }
                      className="min-h-[38px] px-3 rounded-lg bg-slate-100 dark:bg-slate-800 text-xs font-mono text-slate-700 dark:text-slate-300 cursor-pointer"
                    >
                      Sample bcrypt
                    </button>
                  </div>
                  <div className="divide-y divide-slate-100 dark:divide-slate-800 border border-slate-200 dark:border-slate-800 rounded-xl">
                    {hashMatches.map((m, idx) => (
                      <div key={idx} className="p-3.5 flex items-center justify-between gap-3">
                        <div>
                          <div className="text-sm font-semibold text-slate-900 dark:text-white">
                            {m.algorithm}
                          </div>
                          <div className="text-xs text-slate-500 dark:text-slate-400">{m.notes}</div>
                        </div>
                        <span className="text-xs font-mono font-medium text-emerald-400">
                          {m.confidence}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {cryptoMode === 'codec' && (
                <div className="space-y-4">
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label
                        htmlFor="codec-type"
                        className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1.5"
                      >
                        Transform Mode
                      </label>
                      <select
                        id="codec-type"
                        value={codecType}
                        onChange={(e) => setCodecType(e.target.value as typeof codecType)}
                        className="w-full min-h-[44px] px-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-[#050708] text-sm text-slate-900 dark:text-slate-100"
                      >
                        <option value="base64-enc">Base64 Encode</option>
                        <option value="base64-dec">Base64 Decode</option>
                        <option value="hex-enc">Hex Encode</option>
                        <option value="hex-dec">Hex Decode</option>
                        <option value="url-enc">URL Encode</option>
                        <option value="url-dec">URL Decode</option>
                        <option value="rot13">ROT13 Cipher</option>
                      </select>
                    </div>
                    <div>
                      <label
                        htmlFor="codec-input"
                        className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1.5"
                      >
                        Input Payload
                      </label>
                      <input
                        id="codec-input"
                        type="text"
                        value={codecInput}
                        onChange={(e) => setCodecInput(e.target.value)}
                        className="w-full min-h-[44px] px-3.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-[#050708] font-mono text-sm text-slate-900 dark:text-slate-100"
                      />
                    </div>
                  </div>
                  <div className="p-3.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-[#050708]">
                    <div className="text-xs text-slate-500 dark:text-slate-400 mb-1">Result</div>
                    {codecResult.error ? (
                      <p className="font-mono text-xs text-rose-500">{codecResult.error}</p>
                    ) : (
                      <p className="font-mono text-sm text-slate-900 dark:text-emerald-400 break-all">
                        {codecResult.output}
                      </p>
                    )}
                  </div>
                </div>
              )}

              {cryptoMode === 'entropy' && (
                <div className="space-y-4">
                  <div className="flex flex-col sm:flex-row gap-3 items-stretch sm:items-end">
                    <div className="flex-1">
                      <label
                        htmlFor="pwd-entropy"
                        className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1.5"
                      >
                        Test String / Passphrase
                      </label>
                      <input
                        id="pwd-entropy"
                        type="text"
                        value={passwordInput}
                        onChange={(e) => setPasswordInput(e.target.value)}
                        className="w-full min-h-[44px] px-3.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-[#050708] font-mono text-sm text-slate-900 dark:text-slate-100"
                      />
                    </div>
                    <button
                      type="button"
                      onClick={handleComputeSha256}
                      className="min-h-[44px] px-4 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-medium cursor-pointer"
                    >
                      Compute SHA-256
                    </button>
                  </div>
                  <div className="grid grid-cols-3 gap-3 text-xs p-3.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-[#050708]">
                    <div>
                      <span className="text-slate-500">Entropy</span>
                      <div className="mt-1 font-mono tabular-nums text-base font-semibold text-slate-900 dark:text-white">
                        {entropyStats.bits} bits
                      </div>
                    </div>
                    <div>
                      <span className="text-slate-500">Charset Pool</span>
                      <div className="mt-1 font-mono tabular-nums text-base font-semibold text-slate-900 dark:text-white">
                        {entropyStats.charsetSize}
                      </div>
                    </div>
                    <div>
                      <span className="text-slate-500">Strength</span>
                      <div className="mt-1 text-base font-semibold text-emerald-400">
                        {entropyStats.rating}
                      </div>
                    </div>
                  </div>
                  {sha256Output && (
                    <div className="p-3.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-[#050708]">
                      <div className="text-xs text-slate-500 mb-1">WebCrypto SHA-256 Digest</div>
                      <div className="font-mono text-xs text-emerald-600 dark:text-emerald-400 break-all">
                        {sha256Output}
                      </div>
                    </div>
                  )}
                </div>
              )}
            </div>
          )}

          {activeTab === 'wireless' && (
            <div className="space-y-5">
              <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-[#0C1115] p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div>
                  <h2 className="text-sm font-semibold text-slate-900 dark:text-white">
                    Adapter: {monitorMode ? 'wlan0mon (Monitor Mode)' : 'wlan0 (Managed Mode)'}
                  </h2>
                  <p className="mt-1 font-mono text-xs text-slate-500 dark:text-slate-400 tabular-nums">
                    Hardware MAC: {wlanMac} · Chipset: MediaTek Helio Wi-Fi
                  </p>
                </div>
                <div className="flex flex-wrap gap-2">
                  <button
                    type="button"
                    onClick={onToggleMonitorMode}
                    className={`min-h-[44px] px-4 rounded-xl text-xs font-medium cursor-pointer transition-colors ${
                      monitorMode
                        ? 'bg-amber-600 hover:bg-amber-700 text-white'
                        : 'bg-emerald-600 hover:bg-emerald-500 text-white'
                    }`}
                  >
                    {monitorMode ? 'Disable Monitor Mode' : 'Enable Monitor Mode'}
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      const nextIdx = macCounter + 1;
                      setMacCounter(nextIdx);
                      onUpdateMac(generateRandomMac(nextIdx));
                    }}
                    className="min-h-[44px] px-4 rounded-xl border border-slate-300 dark:border-slate-700 text-xs font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 inline-flex items-center gap-1.5 cursor-pointer"
                  >
                    <RefreshCw className="w-3.5 h-3.5" />
                    <span>Randomize MAC</span>
                  </button>
                </div>
              </div>

              <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-[#0C1115] overflow-hidden">
                <div className="px-4 py-3 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between">
                  <span className="text-xs font-semibold text-slate-900 dark:text-white">
                    Nearby 802.11 Networks (airodump-ng survey)
                  </span>
                  <button
                    type="button"
                    onClick={() => setApList(scanWirelessNetworks())}
                    className="min-h-[38px] px-3 rounded-lg bg-slate-100 dark:bg-slate-800 text-xs font-medium text-slate-700 dark:text-slate-200 cursor-pointer"
                  >
                    Rescan Channels
                  </button>
                </div>
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-xs">
                    <thead className="bg-slate-50 dark:bg-[#0F1520] text-slate-500 dark:text-slate-400 border-b border-slate-200 dark:border-slate-800">
                      <tr>
                        <th className="py-2.5 px-4 font-medium">ESSID</th>
                        <th className="py-2.5 px-4 font-medium">BSSID</th>
                        <th className="py-2.5 px-4 font-medium">CH</th>
                        <th className="py-2.5 px-4 font-medium">Signal</th>
                        <th className="py-2.5 px-4 font-medium">Security</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100 dark:divide-slate-800/80 font-mono">
                      {apList.map((ap) => (
                        <tr key={ap.bssid}>
                          <td className="py-2.5 px-4 font-sans font-medium text-slate-900 dark:text-white">
                            {ap.essid}
                          </td>
                          <td className="py-2.5 px-4 text-slate-600 dark:text-slate-300">{ap.bssid}</td>
                          <td className="py-2.5 px-4 tabular-nums">{ap.channel}</td>
                          <td className="py-2.5 px-4 tabular-nums">{ap.signalDbm} dBm</td>
                          <td className="py-2.5 px-4 text-emerald-400">{ap.encryption}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          )}

          {activeTab === 'hydra' && (
            <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-[#0C1115] p-4 sm:p-5 space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
                <div>
                  <label
                    htmlFor="hydra-svc"
                    className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1.5"
                  >
                    Service Protocol
                  </label>
                  <select
                    id="hydra-svc"
                    value={hydraService}
                    onChange={(e) => setHydraService(e.target.value as typeof hydraService)}
                    className="w-full min-h-[44px] px-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-[#050708] text-sm text-slate-900 dark:text-slate-100"
                  >
                    <option value="ssh">SSH</option>
                    <option value="ftp">FTP</option>
                    <option value="http-post-form">HTTP POST Form</option>
                    <option value="rdp">RDP</option>
                  </select>
                </div>
                <div>
                  <label
                    htmlFor="hydra-target"
                    className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1.5"
                  >
                    Target Host
                  </label>
                  <input
                    id="hydra-target"
                    type="text"
                    value={hydraTarget}
                    onChange={(e) => setHydraTarget(e.target.value)}
                    className="w-full min-h-[44px] px-3.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-[#050708] font-mono text-sm text-slate-900 dark:text-slate-100"
                  />
                </div>
                <div>
                  <label
                    htmlFor="hydra-user"
                    className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1.5"
                  >
                    Username
                  </label>
                  <input
                    id="hydra-user"
                    type="text"
                    value={hydraUser}
                    onChange={(e) => setHydraUser(e.target.value)}
                    className="w-full min-h-[44px] px-3.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-[#050708] font-mono text-sm text-slate-900 dark:text-slate-100"
                  />
                </div>
                <div>
                  <label
                    htmlFor="hydra-threads"
                    className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1.5"
                  >
                    Parallel Tasks ({hydraThreads})
                  </label>
                  <input
                    id="hydra-threads"
                    type="range"
                    min={1}
                    max={16}
                    value={hydraThreads}
                    onChange={(e) => setHydraThreads(Number(e.target.value))}
                    className="w-full min-h-[44px] accent-emerald-500"
                  />
                </div>
              </div>

              <div>
                <label
                  htmlFor="hydra-wl"
                  className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1.5"
                >
                  Wordlist Path
                </label>
                <select
                  id="hydra-wl"
                  value={hydraWordlist}
                  onChange={(e) => setHydraWordlist(e.target.value)}
                  className="w-full sm:w-72 min-h-[44px] px-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-[#050708] font-mono text-sm text-slate-900 dark:text-slate-100"
                >
                  <option value="rockyou-top50.txt">/usr/share/wordlists/rockyou-top50.txt</option>
                  <option value="common.txt">/usr/share/wordlists/common.txt</option>
                </select>
              </div>

              <div className="p-4 rounded-xl border border-slate-200 dark:border-slate-800 bg-[#050708] flex flex-wrap items-center justify-between gap-3">
                <code className="font-mono text-xs text-slate-800 dark:text-slate-200 break-all">
                  {hydraCmd}
                </code>
                <div className="flex items-center gap-2 shrink-0">
                  <button
                    type="button"
                    onClick={() => copyCommand(hydraCmd)}
                    className="min-h-[44px] px-3.5 rounded-xl border border-slate-300 dark:border-slate-700 text-xs font-medium text-slate-700 dark:text-slate-200 inline-flex items-center gap-1.5 cursor-pointer"
                  >
                    {copiedCmd ? <Check className="w-3.5 h-3.5 text-emerald-500" /> : <Copy className="w-3.5 h-3.5" />}
                    <span>{copiedCmd ? 'Copied' : 'Copy'}</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => onRunInTerminal(hydraCmd)}
                    className="min-h-[44px] px-4 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-medium inline-flex items-center gap-1.5 cursor-pointer"
                  >
                    <Terminal className="w-3.5 h-3.5" />
                    <span>Send to Terminal</span>
                  </button>
                </div>
              </div>
            </div>
          )}

          {activeTab === 'sniffer' && (
            <PacketSnifferTab
              monitorMode={monitorMode}
              onSaveLoot={(name, content) => onSaveFile(`/home/kali/loot/${name}`, content)}
              onRunInTerminal={onRunInTerminal}
            />
          )}

          {activeTab === 'exploit' && (
            <ExploitMsfTab
              onSaveScript={(name, content) => onSaveFile(`/home/kali/scripts/${name}`, content)}
              onRunInTerminal={onRunInTerminal}
            />
          )}

          {activeTab === 'forensics' && <ForensicsReTab fs={fs} />}

          {activeTab === 'malware' && (
            <MalwareAnalysisTab onRunInTerminal={onRunInTerminal} />
          )}

          {activeTab === 'android' && (
            <AndroidSecurityTab onRunInTerminal={onRunInTerminal} />
          )}

          {activeTab === 'hid' && (
            <NetHunterHidTab
              onSaveScript={(name, content) => onSaveFile(`/home/kali/scripts/${name}`, content)}
            />
          )}
        </div>
      </div>
    </div>
  );
};
