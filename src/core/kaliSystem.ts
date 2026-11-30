export interface KaliService {
  name: string;
  description: string;
  running: boolean;
  port: number | null;
  protocol: 'tcp' | 'udp' | null;
  pid: number | null;
}

export function createInitialServices(): KaliService[] {
  return [
    { name: 'ssh', description: 'OpenBSD Secure Shell server', running: true, port: 22, protocol: 'tcp', pid: 142 },
    { name: 'postgresql', description: 'Metasploit & Kali database cluster', running: true, port: 5432, protocol: 'tcp', pid: 218 },
    { name: 'apache2', description: 'Apache HTTP Server (payload hosting)', running: false, port: 80, protocol: 'tcp', pid: null },
    { name: 'tor', description: 'Tor anonymity onion router', running: false, port: 9050, protocol: 'tcp', pid: null },
    { name: 'proxychains4', description: 'Dynamic SOCKS4/5 proxy chains', running: false, port: 9051, protocol: 'tcp', pid: null },
    { name: 'NetworkManager', description: 'Tecno Spark 40 WLAN & cellular manager', running: true, port: null, protocol: null, pid: 94 },
    { name: 'bluetooth', description: 'BlueZ HCI daemon (BLE recon)', running: true, port: null, protocol: null, pid: 185 },
  ];
}

export function setServiceState(
  services: KaliService[],
  name: string,
  running: boolean
): { next: KaliService[]; found: boolean } {
  let found = false;
  const next = services.map((svc, idx) => {
    if (svc.name.toLowerCase() !== name.toLowerCase()) return svc;
    found = true;
    return {
      ...svc,
      running,
      pid: running ? svc.pid ?? 1100 + idx * 37 : null,
    };
  });
  return { next, found };
}

export interface ExploitEntry {
  edbId: string;
  cve: string;
  title: string;
  platform: 'linux' | 'android' | 'webapps' | 'windows' | 'multiple';
  type: 'remote' | 'local' | 'webapps' | 'dos';
  path: string;
  author: string;
  verified: boolean;
}

export const EXPLOIT_DB: ExploitEntry[] = [
  {
    edbId: 'EDB-52047',
    cve: 'CVE-2024-6387',
    title: 'OpenSSH < 9.8p1 - regreSSHion Signal Handler Race Condition',
    platform: 'linux',
    type: 'remote',
    path: 'linux/remote/52047.py',
    author: 'Qualys Security',
    verified: true,
  },
  {
    edbId: 'EDB-51890',
    cve: 'CVE-2024-1086',
    title: 'Linux Kernel 5.14 - 6.6 - Netfilter nf_tables Use-After-Free LPE',
    platform: 'linux',
    type: 'local',
    path: 'linux/local/51890.c',
    author: 'Notselwyn',
    verified: true,
  },
  {
    edbId: 'EDB-50383',
    cve: 'CVE-2021-41773',
    title: 'Apache HTTP Server 2.4.49 - Path Traversal & Remote Code Execution',
    platform: 'multiple',
    type: 'webapps',
    path: 'multiple/webapps/50383.sh',
    author: 'Ash Daulton',
    verified: true,
  },
  {
    edbId: 'EDB-51722',
    cve: 'CVE-2023-6553',
    title: 'WordPress Backup Migration < 1.3.8 - Unauthenticated PHP Object Injection',
    platform: 'webapps',
    type: 'webapps',
    path: 'php/webapps/51722.py',
    author: 'Nex Team',
    verified: true,
  },
  {
    edbId: 'EDB-51412',
    cve: 'CVE-2023-21273',
    title: 'Android Binder / Media Framework - Out-of-Bounds Memory Read',
    platform: 'android',
    type: 'local',
    path: 'android/local/51412.c',
    author: 'Project Zero',
    verified: true,
  },
  {
    edbId: 'EDB-49821',
    cve: 'CVE-2021-3156',
    title: 'Sudo 1.8.2 - 1.9.5p1 - Baron Samedit Heap-Based Buffer Overflow',
    platform: 'linux',
    type: 'local',
    path: 'linux/local/49821.py',
    author: 'blasty',
    verified: true,
  },
  {
    edbId: 'EDB-51194',
    cve: 'CVE-2023-38831',
    title: 'WinRAR < 6.23 - ZIP Archive Filename Spoofing Code Execution',
    platform: 'windows',
    type: 'remote',
    path: 'windows/remote/51194.py',
    author: 'group-ib',
    verified: true,
  },
  {
    edbId: 'EDB-50911',
    cve: 'CVE-2022-22965',
    title: 'Spring Framework 5.3.x - Spring4Shell ClassLoader RCE',
    platform: 'webapps',
    type: 'webapps',
    path: 'java/webapps/50911.py',
    author: 'reznok',
    verified: true,
  },
];

export function searchExploits(query: string, platform = 'all'): ExploitEntry[] {
  const q = query.trim().toLowerCase();
  return EXPLOIT_DB.filter((e) => {
    if (platform !== 'all' && e.platform !== platform) return false;
    if (!q) return true;
    return (
      e.title.toLowerCase().includes(q) ||
      e.cve.toLowerCase().includes(q) ||
      e.edbId.toLowerCase().includes(q) ||
      e.path.toLowerCase().includes(q)
    );
  });
}

export function buildMsfvenomCommand(opts: {
  payload: string;
  lhost: string;
  lport: string;
  format: string;
  outFile: string;
}): string {
  const lhost = opts.lhost.trim() || '192.168.1.42';
  const lport = opts.lport.trim() || '4444';
  const out = opts.outFile.trim() || `payload.${opts.format}`;
  return `msfvenom -p ${opts.payload} LHOST=${lhost} LPORT=${lport} -f ${opts.format} -o ~/loot/${out}`;
}

export function buildHandlerRcScript(payload: string, lhost: string, lport: string): string {
  return `use exploit/multi/handler
set PAYLOAD ${payload}
set LHOST ${lhost.trim() || '192.168.1.42'}
set LPORT ${lport.trim() || '4444'}
set ExitOnSession false
exploit -j -z
`;
}

export interface CapturedPacket {
  no: number;
  time: string;
  src: string;
  dst: string;
  protocol: 'TCP' | 'UDP' | 'HTTP' | 'DNS' | 'ARP' | 'TLSv1.3' | 'ICMP';
  length: number;
  info: string;
  layers: Array<{ name: string; detail: string }>;
}

export function generatePacketCapture(iface: string, filter: string): CapturedPacket[] {
  const all: CapturedPacket[] = [
    {
      no: 1,
      time: '0.000000',
      src: '192.168.1.42',
      dst: '192.168.1.1',
      protocol: 'DNS',
      length: 74,
      info: 'Standard query 0x4a12 A kali.org',
      layers: [
        { name: 'Frame 1', detail: `74 bytes on wire (${iface})` },
        { name: 'IPv4', detail: 'Src: 192.168.1.42, Dst: 192.168.1.1, TTL: 64' },
        { name: 'UDP', detail: 'Src Port: 54192, Dst Port: 53, Len: 40' },
        { name: 'DNS', detail: 'Query: kali.org, Type: A, Class: IN' },
      ],
    },
    {
      no: 2,
      time: '0.004120',
      src: '192.168.1.1',
      dst: '192.168.1.42',
      protocol: 'DNS',
      length: 90,
      info: 'Standard query response 0x4a12 A 104.18.102.100',
      layers: [
        { name: 'Frame 2', detail: `90 bytes on wire (${iface})` },
        { name: 'IPv4', detail: 'Src: 192.168.1.1, Dst: 192.168.1.42, TTL: 64' },
        { name: 'DNS', detail: 'Answer: kali.org -> 104.18.102.100 (TTL 300)' },
      ],
    },
    {
      no: 3,
      time: '0.011480',
      src: '192.168.1.42',
      dst: '192.168.1.10',
      protocol: 'TCP',
      length: 74,
      info: '49812 → 80 [SYN] Seq=0 Win=64240 Len=0 MSS=1460',
      layers: [
        { name: 'Frame 3', detail: `74 bytes on wire (${iface})` },
        { name: 'IPv4', detail: 'Src: 192.168.1.42, Dst: 192.168.1.10' },
        { name: 'TCP', detail: 'Flags: 0x002 (SYN), Window: 64240' },
      ],
    },
    {
      no: 4,
      time: '0.012910',
      src: '192.168.1.42',
      dst: '192.168.1.10',
      protocol: 'HTTP',
      length: 168,
      info: 'GET /api/v1/health HTTP/1.1',
      layers: [
        { name: 'Frame 4', detail: `168 bytes on wire (${iface})` },
        { name: 'TCP', detail: 'Src Port: 49812, Dst Port: 80, [PSH, ACK]' },
        { name: 'HTTP', detail: 'GET /api/v1/health | Host: 192.168.1.10 | UA: Kali-NetHunter' },
      ],
    },
    {
      no: 5,
      time: '0.025840',
      src: '192.168.1.42',
      dst: '104.18.102.100',
      protocol: 'TLSv1.3',
      length: 517,
      info: 'Client Hello (SNI=http.kali.org)',
      layers: [
        { name: 'Frame 5', detail: `517 bytes on wire (${iface})` },
        { name: 'TCP', detail: 'Src Port: 51024, Dst Port: 443' },
        { name: 'TLSv1.3', detail: 'Handshake: Client Hello, ALPN: h2, http/1.1' },
      ],
    },
    {
      no: 6,
      time: '0.041005',
      src: 'Tecno_4a:91:e8',
      dst: 'Broadcast',
      protocol: 'ARP',
      length: 42,
      info: 'Who has 192.168.1.1? Tell 192.168.1.42',
      layers: [
        { name: 'Frame 6', detail: `42 bytes on wire (${iface})` },
        { name: 'Ethernet II', detail: 'Src: 02:7c:4a:91:e8:30, Dst: ff:ff:ff:ff:ff:ff' },
        { name: 'ARP', detail: 'Opcode: request (1), Target IP: 192.168.1.1' },
      ],
    },
    {
      no: 7,
      time: '0.059312',
      src: '192.168.1.42',
      dst: '192.168.1.1',
      protocol: 'ICMP',
      length: 98,
      info: 'Echo (ping) request id=0x0409, seq=1/256, ttl=64',
      layers: [
        { name: 'Frame 7', detail: `98 bytes on wire (${iface})` },
        { name: 'IPv4', detail: 'Src: 192.168.1.42, Dst: 192.168.1.1, Protocol: ICMP (1)' },
        { name: 'ICMP', detail: 'Type: 8 (Echo ping request), Code: 0' },
      ],
    },
  ];

  const f = filter.trim().toLowerCase();
  if (!f || f === 'all') return all;
  return all.filter(
    (p) =>
      p.protocol.toLowerCase().includes(f) ||
      p.info.toLowerCase().includes(f) ||
      p.src.includes(f) ||
      p.dst.includes(f)
  );
}

export function toHexDump(text: string): string[] {
  const bytes = new TextEncoder().encode(text);
  const lines: string[] = [];
  for (let offset = 0; offset < bytes.length; offset += 16) {
    const slice = bytes.slice(offset, offset + 16);
    const hexParts: string[] = [];
    let ascii = '';
    for (let i = 0; i < 16; i++) {
      if (i < slice.length) {
        const b = slice[i];
        hexParts.push(b.toString(16).padStart(2, '0'));
        ascii += b >= 32 && b <= 126 ? String.fromCharCode(b) : '.';
      } else {
        hexParts.push('  ');
      }
    }
    const addr = offset.toString(16).padStart(8, '0');
    lines.push(`${addr}: ${hexParts.slice(0, 8).join(' ')}  ${hexParts.slice(8).join(' ')}  |${ascii}|`);
  }
  return lines.length > 0 ? lines : ['00000000: (empty file)'];
}

export function extractStrings(text: string, minLen = 4): string[] {
  const matches = text.match(new RegExp(`[\\x20-\\x7E]{${minLen},}`, 'g')) ?? [];
  return matches.slice(0, 50);
}

export function detectFileSignature(filename: string, content: string): string {
  if (content.startsWith('#!/bin/bash') || content.startsWith('#!/bin/sh')) {
    return 'POSIX / Bourne-Again Shell Script (executable text)';
  }
  if (content.startsWith('# Nmap')) {
    return 'Nmap Normal Output Report (-oN)';
  }
  if (content.startsWith('\x7fELF')) {
    return 'ELF 64-bit LSB executable (ARM aarch64)';
  }
  if (filename.endsWith('.ducky')) {
    return 'NetHunter USB HID DuckyScript Payload';
  }
  if (filename.endsWith('.rc')) {
    return 'Metasploit Framework Resource Script';
  }
  return 'UTF-8 / ASCII text data';
}

export interface DuckyPreset {
  id: string;
  name: string;
  targetOs: string;
  description: string;
  script: string;
}

export const DUCKY_PRESETS: DuckyPreset[] = [
  {
    id: 'linux-sysinfo',
    name: 'Linux System Audit',
    targetOs: 'Linux / Ubuntu',
    description: 'Opens a terminal and records uname, IP routes, and listening sockets.',
    script: `REM Tecno Spark 40 NetHunter HID - Linux Audit
DELAY 1000
CTRL-ALT t
DELAY 600
STRING uname -a && ip -br a && ss -tulnp
ENTER`,
  },
  {
    id: 'win-netdiag',
    name: 'Windows Network Diagnostics',
    targetOs: 'Windows 10/11',
    description: 'Launches PowerShell to inspect adapter configuration and ARP cache.',
    script: `REM Tecno Spark 40 NetHunter HID - Win NetDiag
DELAY 1000
GUI r
DELAY 400
STRING powershell -NoExit -Command "ipconfig /all; arp -a"
ENTER`,
  },
  {
    id: 'android-adb',
    name: 'NetHunter Terminal Launch',
    targetOs: 'Android / Linux',
    description: 'Quick-launches shell and verifies ARM64 NetHunter environment.',
    script: `REM NetHunter Quick Env Verify
DELAY 500
STRING id && uname -m && date
ENTER`,
  },
];

export function validateDuckyScript(script: string): {
  valid: boolean;
  lineCount: number;
  warnings: string[];
} {
  const lines = script
    .split('\n')
    .map((l) => l.trim())
    .filter(Boolean);
  const warnings: string[] = [];
  const validDirectives = new Set([
    'REM',
    'DELAY',
    'DEFAULT_DELAY',
    'STRING',
    'ENTER',
    'GUI',
    'WINDOWS',
    'CTRL',
    'ALT',
    'SHIFT',
    'CTRL-ALT',
    'TAB',
    'ESC',
  ]);
  lines.forEach((line, idx) => {
    const cmd = line.split(/\s+/)[0].toUpperCase();
    if (!validDirectives.has(cmd)) {
      warnings.push(`Line ${idx + 1}: Unrecognized DuckyScript directive '${cmd}'`);
    }
  });
  return { valid: warnings.length === 0 && lines.length > 0, lineCount: lines.length, warnings };
}
