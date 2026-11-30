export type NmapProfile = 'quick' | 'stealth' | 'service' | 'aggressive' | 'udp';

export interface NmapPortResult {
  port: number;
  protocol: 'tcp' | 'udp';
  state: 'open' | 'filtered' | 'closed';
  service: string;
  version: string;
  severity: 'Info' | 'Low' | 'Medium' | 'High';
}

export interface NmapScanResult {
  target: string;
  resolvedIp: string;
  command: string;
  latencyMs: number;
  durationSec: string;
  osGuess: string;
  ports: NmapPortResult[];
}

function deterministicHash(str: string): number {
  let h = 2166136261;
  for (let i = 0; i < str.length; i++) {
    h ^= str.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return Math.abs(h);
}

export function buildNmapCommand(target: string, profile: NmapProfile, customPorts?: string): string {
  const cleanTarget = target.trim() || '192.168.1.1';
  const portFlag = customPorts?.trim() ? ` -p ${customPorts.trim()}` : '';
  switch (profile) {
    case 'quick':
      return `nmap -T4 -F${portFlag} ${cleanTarget}`;
    case 'stealth':
      return `sudo nmap -sS -Pn${portFlag} ${cleanTarget}`;
    case 'service':
      return `nmap -sV -T4${portFlag} ${cleanTarget}`;
    case 'aggressive':
      return `sudo nmap -A -T4${portFlag} ${cleanTarget}`;
    case 'udp':
      return `sudo nmap -sU --top-ports 20${portFlag} ${cleanTarget}`;
  }
}

export function runNmapScan(
  target: string,
  profile: NmapProfile,
  customPorts?: string
): NmapScanResult {
  const cleanTarget = target.trim() || '192.168.1.1';
  const seed = deterministicHash(cleanTarget + profile);
  const ipMatch = /^\d{1,3}(\.\d{1,3}){3}$/.test(cleanTarget);
  const resolvedIp = ipMatch
    ? cleanTarget
    : `10.${(seed % 200) + 10}.${((seed >> 4) % 200) + 10}.${((seed >> 8) % 240) + 2}`;

  const catalog: NmapPortResult[] = [
    { port: 22, protocol: 'tcp', state: 'open', service: 'ssh', version: 'OpenSSH 9.6p1 Ubuntu', severity: 'Info' },
    { port: 53, protocol: 'tcp', state: 'open', service: 'domain', version: 'dnsmasq 2.90', severity: 'Info' },
    { port: 80, protocol: 'tcp', state: 'open', service: 'http', version: 'nginx 1.24.0', severity: 'Low' },
    { port: 443, protocol: 'tcp', state: 'open', service: 'https', version: 'nginx 1.24.0 (TLS 1.3)', severity: 'Info' },
    { port: 3306, protocol: 'tcp', state: 'filtered', service: 'mysql', version: 'MySQL 8.0.x', severity: 'Medium' },
    { port: 8080, protocol: 'tcp', state: 'open', service: 'http-proxy', version: 'Jetty 11.0.18', severity: 'Medium' },
    { port: 5432, protocol: 'tcp', state: 'closed', service: 'postgresql', version: 'PostgreSQL 16', severity: 'Info' },
  ];

  const udpCatalog: NmapPortResult[] = [
    { port: 53, protocol: 'udp', state: 'open', service: 'domain', version: 'dnsmasq 2.90', severity: 'Info' },
    { port: 67, protocol: 'udp', state: 'open', service: 'dhcps', version: 'ISC DHCPd', severity: 'Info' },
    { port: 123, protocol: 'udp', state: 'open', service: 'ntp', version: 'ntpd 4.2.8p17', severity: 'Low' },
    { port: 161, protocol: 'udp', state: 'filtered', service: 'snmp', version: 'SNMPv2c/v3', severity: 'Medium' },
  ];

  let ports = profile === 'udp' ? udpCatalog : catalog.slice(0, profile === 'quick' ? 4 : 6);
  if (customPorts && customPorts.trim()) {
    const parsed = customPorts
      .split(',')
      .map((s) => Number.parseInt(s.trim(), 10))
      .filter((n) => Number.isFinite(n) && n > 0 && n <= 65535);
    if (parsed.length > 0) {
      ports = parsed.map((portNum) => {
        const known = catalog.find((c) => c.port === portNum);
        return (
          known ?? {
            port: portNum,
            protocol: profile === 'udp' ? 'udp' : 'tcp',
            state: (seed + portNum) % 3 === 0 ? 'filtered' : 'open',
            service: portNum === 8443 ? 'https-alt' : portNum === 21 ? 'ftp' : 'custom-svc',
            version: 'Fingerprinted service',
            severity: 'Info',
          }
        );
      });
    }
  }

  return {
    target: cleanTarget,
    resolvedIp,
    command: buildNmapCommand(cleanTarget, profile, customPorts),
    latencyMs: Number((1.2 + (seed % 45) / 10).toFixed(1)),
    durationSec: (1.4 + (seed % 32) / 10).toFixed(2),
    osGuess: cleanTarget.endsWith('.1') ? 'Linux 5.15 - 6.6 (Embedded Router)' : 'Debian / Ubuntu Linux 6.x',
    ports,
  };
}

export interface HashMatch {
  algorithm: string;
  confidence: 'Exact' | 'High' | 'Possible';
  notes: string;
}

export function identifyHash(input: string): HashMatch[] {
  const val = input.trim();
  if (!val) return [];
  const matches: HashMatch[] = [];

  if (/^\$2[aby]\$\d{2}\$[./A-Za-z0-9]{53}$/.test(val)) {
    matches.push({ algorithm: 'bcrypt', confidence: 'Exact', notes: 'Blowfish modular crypt format ($2a$/$2b$/$2y$)' });
  }
  if (/^\$argon2(id|i|d)\$/.test(val)) {
    matches.push({ algorithm: 'Argon2', confidence: 'Exact', notes: 'Memory-hard password derivation' });
  }
  if (/^[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+$/.test(val)) {
    matches.push({ algorithm: 'JWT (JSON Web Token)', confidence: 'Exact', notes: '3-segment Base64URL signed token' });
  }
  if (/^[a-fA-F0-9]{32}$/.test(val)) {
    matches.push({ algorithm: 'MD5', confidence: 'High', notes: '128-bit hex digest (32 chars)' });
    matches.push({ algorithm: 'NTLM', confidence: 'Possible', notes: 'Windows MD4-based 128-bit digest' });
  }
  if (/^[a-fA-F0-9]{40}$/.test(val)) {
    matches.push({ algorithm: 'SHA-1', confidence: 'High', notes: '160-bit hex digest (40 chars)' });
    matches.push({ algorithm: 'MySQL5 / SHA-1(SHA-1)', confidence: 'Possible', notes: 'Legacy 40-char hex' });
  }
  if (/^[a-fA-F0-9]{64}$/.test(val)) {
    matches.push({ algorithm: 'SHA-256', confidence: 'High', notes: '256-bit SHA-2 hex digest (64 chars)' });
    matches.push({ algorithm: 'SHA3-256 / BLAKE2s', confidence: 'Possible', notes: '256-bit digest family' });
  }
  if (/^[a-fA-F0-9]{128}$/.test(val)) {
    matches.push({ algorithm: 'SHA-512', confidence: 'High', notes: '512-bit SHA-2 hex digest (128 chars)' });
  }

  if (matches.length === 0) {
    matches.push({
      algorithm: 'Unknown / Custom Format',
      confidence: 'Possible',
      notes: `Length ${val.length} chars; verify encoding (Base64/Hex/Salted)`,
    });
  }
  return matches;
}

export function calculatePasswordEntropy(password: string): {
  bits: number;
  rating: 'Very Weak' | 'Weak' | 'Fair' | 'Strong' | 'Very Strong';
  charsetSize: number;
} {
  if (!password) return { bits: 0, rating: 'Very Weak', charsetSize: 0 };
  let charsetSize = 0;
  if (/[a-z]/.test(password)) charsetSize += 26;
  if (/[A-Z]/.test(password)) charsetSize += 26;
  if (/[0-9]/.test(password)) charsetSize += 10;
  if (/[^a-zA-Z0-9]/.test(password)) charsetSize += 33;
  if (charsetSize === 0) charsetSize = 26;

  const bits = Math.round(password.length * Math.log2(charsetSize));
  const rating =
    bits < 28
      ? 'Very Weak'
      : bits < 45
      ? 'Weak'
      : bits < 64
      ? 'Fair'
      : bits < 85
      ? 'Strong'
      : 'Very Strong';

  return { bits, rating, charsetSize };
}

export function transformEncoding(
  text: string,
  mode: 'base64-enc' | 'base64-dec' | 'hex-enc' | 'hex-dec' | 'url-enc' | 'url-dec' | 'rot13'
): { output: string; error?: string } {
  try {
    switch (mode) {
      case 'base64-enc':
        return { output: btoa(unescape(encodeURIComponent(text))) };
      case 'base64-dec':
        return { output: decodeURIComponent(escape(atob(text.trim()))) };
      case 'hex-enc':
        return {
          output: Array.from(new TextEncoder().encode(text))
            .map((b) => b.toString(16).padStart(2, '0'))
            .join(''),
        };
      case 'hex-dec': {
        const clean = text.replace(/\s+/g, '');
        if (clean.length % 2 !== 0 || !/^[0-9a-fA-F]*$/.test(clean)) {
          return { output: '', error: 'Invalid hex input (must be even-length hex digits).' };
        }
        const bytes = new Uint8Array(clean.length / 2);
        for (let i = 0; i < clean.length; i += 2) {
          bytes[i / 2] = Number.parseInt(clean.slice(i, i + 2), 16);
        }
        return { output: new TextDecoder().decode(bytes) };
      }
      case 'url-enc':
        return { output: encodeURIComponent(text) };
      case 'url-dec':
        return { output: decodeURIComponent(text) };
      case 'rot13':
        return {
          output: text.replace(/[a-zA-Z]/g, (c) => {
            const base = c <= 'Z' ? 65 : 97;
            return String.fromCharCode(((c.charCodeAt(0) - base + 13) % 26) + base);
          }),
        };
    }
  } catch {
    return { output: '', error: 'Failed to decode input with selected codec.' };
  }
}

export interface DnsRecord {
  name: string;
  ttl: number;
  type: 'A' | 'AAAA' | 'MX' | 'NS' | 'TXT';
  value: string;
}

export function runDnsRecon(domain: string): DnsRecord[] {
  const clean = domain.trim().replace(/^https?:\/\//, '').split('/')[0] || 'kali.org';
  const seed = deterministicHash(clean);
  const ip = `104.${(seed % 80) + 16}.${((seed >> 5) % 200) + 10}.${((seed >> 9) % 230) + 10}`;
  return [
    { name: clean, ttl: 300, type: 'A', value: ip },
    { name: clean, ttl: 300, type: 'AAAA', value: `2606:4700::6810:${(seed % 8999) + 1000}` },
    { name: clean, ttl: 3600, type: 'MX', value: `10 mail.${clean}` },
    { name: clean, ttl: 3600, type: 'NS', value: `ns1.${clean}` },
    { name: clean, ttl: 3600, type: 'NS', value: `ns2.${clean}` },
    { name: clean, ttl: 300, type: 'TXT', value: `"v=spf1 include:_spf.${clean} ~all"` },
  ];
}

export interface WhoisRecord {
  domain: string;
  registrar: string;
  organization: string;
  created: string;
  expires: string;
  nameServers: string[];
  status: string;
}

export function runWhoisLookup(domain: string): WhoisRecord {
  const clean = domain.trim().replace(/^https?:\/\//, '').split('/')[0] || 'kali.org';
  return {
    domain: clean,
    registrar: 'Namecheap / Cloudflare Registrar',
    organization: 'Authorized Target Organization',
    created: '2013-01-11',
    expires: '2029-01-11',
    nameServers: [`ns1.${clean}`, `ns2.${clean}`],
    status: 'clientTransferProhibited',
  };
}

export type WebAuditMode = 'gobuster' | 'nikto' | 'sqlmap';

export interface WebFinding {
  pathOrCheck: string;
  status: string;
  detail: string;
  severity: 'Info' | 'Low' | 'Medium' | 'High';
}

export function buildWebAuditCommand(targetUrl: string, mode: WebAuditMode, wordlist: string): string {
  const url = targetUrl.trim() || 'http://192.168.1.10';
  if (mode === 'gobuster') {
    return `gobuster dir -u ${url} -w /usr/share/wordlists/${wordlist} -t 25`;
  }
  if (mode === 'nikto') {
    return `nikto -h ${url} -Tuning 123b`;
  }
  return `sqlmap -u "${url}/item?id=1" --batch --level=2 --dbs`;
}

export function runWebAudit(targetUrl: string, mode: WebAuditMode, wordlist: string): {
  command: string;
  findings: WebFinding[];
} {
  const command = buildWebAuditCommand(targetUrl, mode, wordlist);
  if (mode === 'gobuster') {
    return {
      command,
      findings: [
        { pathOrCheck: '/robots.txt', status: '200 OK', detail: 'Size: 184 bytes', severity: 'Info' },
        { pathOrCheck: '/api/v1/health', status: '200 OK', detail: 'Size: 62 bytes (JSON)', severity: 'Info' },
        { pathOrCheck: '/admin', status: '302 Found', detail: 'Redirects to /login', severity: 'Low' },
        { pathOrCheck: '/backup.zip.bak', status: '403 Forbidden', detail: 'Access restricted', severity: 'Medium' },
      ],
    };
  }
  if (mode === 'nikto') {
    return {
      command,
      findings: [
        { pathOrCheck: 'X-Frame-Options', status: 'Missing', detail: 'Header not set on HTTP responses', severity: 'Low' },
        { pathOrCheck: 'X-Content-Type-Options', status: 'Present', detail: 'nosniff configured properly', severity: 'Info' },
        { pathOrCheck: '/server-status', status: '403', detail: 'Protected endpoint detected', severity: 'Info' },
        { pathOrCheck: 'Strict-Transport-Security', status: 'Missing', detail: 'HSTS header absent over HTTPS', severity: 'Medium' },
      ],
    };
  }
  return {
    command,
    findings: [
      { pathOrCheck: 'GET parameter "id"', status: 'Tested', detail: 'Boolean-based blind probe (not injectable)', severity: 'Info' },
      { pathOrCheck: 'GET parameter "id"', status: 'Tested', detail: 'Time-based blind probe (0ms delta)', severity: 'Info' },
      { pathOrCheck: 'WAF / Filter Check', status: 'Detected', detail: 'Input parameterization enforced', severity: 'Info' },
    ],
  };
}

export interface WirelessNetwork {
  bssid: string;
  essid: string;
  channel: number;
  signalDbm: number;
  encryption: 'WPA3-SAE' | 'WPA2-PSK' | 'OPEN';
  clients: number;
}

export function generateRandomMac(seedIndex = 1): string {
  const hex = (n: number) => ((n % 240) + 10).toString(16).padStart(2, '0');
  return [
    '02',
    hex(seedIndex * 29 + 17),
    hex(seedIndex * 53 + 41),
    hex(seedIndex * 71 + 83),
    hex(seedIndex * 97 + 19),
    hex(seedIndex * 113 + 61),
  ].join(':');
}

export function scanWirelessNetworks(): WirelessNetwork[] {
  return [
    { bssid: 'A4:2B:B0:81:4C:10', essid: 'LabNet_5G', channel: 36, signalDbm: -46, encryption: 'WPA3-SAE', clients: 4 },
    { bssid: 'C8:3A:35:19:E2:88', essid: 'Spark_TestAP', channel: 6, signalDbm: -54, encryption: 'WPA2-PSK', clients: 2 },
    { bssid: '18:D6:C7:44:9A:02', essid: 'Guest_Isolated', channel: 11, signalDbm: -68, encryption: 'OPEN', clients: 1 },
    { bssid: 'E4:F0:42:7C:11:3D', essid: 'Corp_IoT_VLAN', channel: 1, signalDbm: -74, encryption: 'WPA2-PSK', clients: 6 },
  ];
}

export function buildHydraCommand(
  service: 'ssh' | 'ftp' | 'http-post-form' | 'rdp',
  target: string,
  username: string,
  wordlist: string,
  threads: number
): string {
  const cleanTarget = target.trim() || '192.168.1.25';
  const cleanUser = username.trim() || 'admin';
  return `hydra -l ${cleanUser} -P /usr/share/wordlists/${wordlist} -t ${threads} -V ${cleanTarget} ${service}`;
}
