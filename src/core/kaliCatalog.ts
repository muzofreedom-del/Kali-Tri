export type KaliCategory =
  | 'All'
  | 'Information Gathering'
  | 'Vulnerability Analysis'
  | 'Web Application Analysis'
  | 'Database Assessment'
  | 'Password Attacks'
  | 'Wireless Attacks'
  | 'Reverse Engineering'
  | 'Exploitation Tools'
  | 'Sniffing & Spoofing'
  | 'Post Exploitation'
  | 'Forensics'
  | 'System & Reporting';

export type RunnerTarget =
  | 'terminal'
  | 'nmap'
  | 'web'
  | 'crypto'
  | 'wireless'
  | 'dns'
  | 'hydra'
  | 'sniffer'
  | 'exploit'
  | 'forensics'
  | 'hid'
  | 'system'
  | 'files'
  | 'settings';

export interface KaliTool {
  id: string;
  name: string;
  binary: string;
  category: Exclude<KaliCategory, 'All'>;
  summary: string;
  packageName: string;
  version: string;
  defaultCommand: string;
  sampleFlags: string[];
  runner: RunnerTarget;
  pinnedByDefault?: boolean;
}

export const KALI_CATEGORIES: KaliCategory[] = [
  'All',
  'Information Gathering',
  'Vulnerability Analysis',
  'Web Application Analysis',
  'Database Assessment',
  'Password Attacks',
  'Wireless Attacks',
  'Reverse Engineering',
  'Exploitation Tools',
  'Sniffing & Spoofing',
  'Post Exploitation',
  'Forensics',
  'System & Reporting',
];

export const KALI_TOOLS: KaliTool[] = [
  // Information Gathering
  {
    id: 'nmap',
    name: 'Nmap Scanner',
    binary: 'nmap',
    category: 'Information Gathering',
    summary: 'Network discovery, port scanning, OS fingerprinting, and service detection.',
    packageName: 'nmap',
    version: '7.95',
    defaultCommand: 'nmap -sV -T4 192.168.1.1',
    sampleFlags: ['-sS', '-sV', '-O', '-A', '-Pn', '-p-'],
    runner: 'nmap',
    pinnedByDefault: true,
  },
  {
    id: 'dns-whois',
    name: 'DNS & WHOIS Recon',
    binary: 'dig',
    category: 'Information Gathering',
    summary: 'Domain ownership lookup, MX/TXT/NS enumeration, and authoritative zone inspection.',
    packageName: 'dnsutils',
    version: '9.20.4',
    defaultCommand: 'dig kali.org ANY +noall +answer',
    sampleFlags: ['+short', 'ANY', 'MX', 'TXT', '@1.1.1.1'],
    runner: 'dns',
    pinnedByDefault: true,
  },
  {
    id: 'whois',
    name: 'Whois Lookup',
    binary: 'whois',
    category: 'Information Gathering',
    summary: 'Query registrar records, ASN allocations, and domain registration blocks.',
    packageName: 'whois',
    version: '5.5.23',
    defaultCommand: 'whois example.org',
    sampleFlags: ['-H', '-h whois.arin.net'],
    runner: 'dns',
  },
  {
    id: 'masscan',
    name: 'Masscan Port Sweeper',
    binary: 'masscan',
    category: 'Information Gathering',
    summary: 'Asynchronous high-rate TCP port scanner capable of rapid subnet sweeps.',
    packageName: 'masscan',
    version: '1.3.2',
    defaultCommand: 'masscan 192.168.1.0/24 -p80,443 --rate=1000',
    sampleFlags: ['-p0-65535', '--rate=1000', '--banners'],
    runner: 'terminal',
  },
  {
    id: 'theharvester',
    name: 'theHarvester OSINT',
    binary: 'theHarvester',
    category: 'Information Gathering',
    summary: 'Gather emails, subdomains, hosts, and banners from public OSINT sources.',
    packageName: 'theharvester',
    version: '4.6.0',
    defaultCommand: 'theHarvester -d kali.org -b crtsh',
    sampleFlags: ['-d', '-b crtsh', '-l 100'],
    runner: 'terminal',
  },
  {
    id: 'amass',
    name: 'OWASP Amass',
    binary: 'amass',
    category: 'Information Gathering',
    summary: 'In-depth attack surface mapping and external asset discovery.',
    packageName: 'amass',
    version: '4.2.0',
    defaultCommand: 'amass enum -passive -d kali.org',
    sampleFlags: ['enum', '-passive', '-active'],
    runner: 'terminal',
  },
  {
    id: 'sherlock',
    name: 'Sherlock Username Recon',
    binary: 'sherlock',
    category: 'Information Gathering',
    summary: 'Hunt down social media accounts by username across public networks.',
    packageName: 'sherlock',
    version: '0.15.0',
    defaultCommand: 'sherlock kali_researcher',
    sampleFlags: ['--timeout 5', '--print-found'],
    runner: 'terminal',
  },

  // Vulnerability Analysis
  {
    id: 'nikto',
    name: 'Nikto Web Scanner',
    binary: 'nikto',
    category: 'Vulnerability Analysis',
    summary: 'HTTP server misconfiguration, dangerous CGI, and outdated header scanner.',
    packageName: 'nikto',
    version: '2.5.0',
    defaultCommand: 'nikto -h http://192.168.1.10',
    sampleFlags: ['-h', '-ssl', '-Tuning 123', '-o report.txt'],
    runner: 'web',
    pinnedByDefault: true,
  },
  {
    id: 'lynis',
    name: 'Lynis Security Audit',
    binary: 'lynis',
    category: 'Vulnerability Analysis',
    summary: 'Host-based Unix/Linux security auditing, hardening checks, and compliance scoring.',
    packageName: 'lynis',
    version: '3.1.1',
    defaultCommand: 'lynis audit system',
    sampleFlags: ['audit system', '--quick', '--pentest'],
    runner: 'terminal',
  },

  // Web Application Analysis
  {
    id: 'gobuster',
    name: 'Gobuster DirProbe',
    binary: 'gobuster',
    category: 'Web Application Analysis',
    summary: 'High-speed URI directory, DNS subdomain, and virtual host brute-forcer.',
    packageName: 'gobuster',
    version: '3.6.0',
    defaultCommand: 'gobuster dir -u http://192.168.1.10 -w /usr/share/wordlists/common.txt',
    sampleFlags: ['dir', 'dns', 'vhost', '-t 30', '-x php,txt'],
    runner: 'web',
  },
  {
    id: 'ffuf',
    name: 'FFuf Web Fuzzer',
    binary: 'ffuf',
    category: 'Web Application Analysis',
    summary: 'Fast web fuzzer for parameter discovery, vhosts, and endpoint enumeration.',
    packageName: 'ffuf',
    version: '2.1.0',
    defaultCommand: 'ffuf -u http://192.168.1.10/FUZZ -w /usr/share/wordlists/common.txt',
    sampleFlags: ['-mc 200,301', '-fs 0', '-t 40'],
    runner: 'terminal',
  },
  {
    id: 'burpsuite',
    name: 'Burp Proxy Suite',
    binary: 'burpsuite',
    category: 'Web Application Analysis',
    summary: 'Intercepting HTTP proxy and request manipulation workflow launcher.',
    packageName: 'burpsuite',
    version: '2025.2',
    defaultCommand: 'burpsuite --diagnostics',
    sampleFlags: ['--project-file', '--config-file'],
    runner: 'terminal',
  },
  {
    id: 'wpscan',
    name: 'WPScan Auditor',
    binary: 'wpscan',
    category: 'Web Application Analysis',
    summary: 'WordPress core, plugin, theme vulnerability, and user enumeration.',
    packageName: 'wpscan',
    version: '3.8.27',
    defaultCommand: 'wpscan --url https://target.local --enumerate vp',
    sampleFlags: ['--enumerate vp', '--enumerate u', '--random-user-agent'],
    runner: 'web',
  },

  // Database Assessment
  {
    id: 'sqlmap',
    name: 'SQLmap Probe',
    binary: 'sqlmap',
    category: 'Database Assessment',
    summary: 'Automated SQL injection detection and database schema fingerprinting.',
    packageName: 'sqlmap',
    version: '1.9.2',
    defaultCommand: 'sqlmap -u "http://target.local/item?id=1" --batch --dbs',
    sampleFlags: ['--batch', '--dbs', '--tables', '--level=3', '--risk=2'],
    runner: 'web',
    pinnedByDefault: true,
  },

  // Password Attacks
  {
    id: 'hydra',
    name: 'THC Hydra',
    binary: 'hydra',
    category: 'Password Attacks',
    summary: 'Parallelized network login auditor for SSH, FTP, HTTP, SMB, and RDP.',
    packageName: 'hydra',
    version: '9.5',
    defaultCommand: 'hydra -l admin -P /usr/share/wordlists/rockyou-top50.txt ssh://192.168.1.25',
    sampleFlags: ['-l', '-P', '-t 4', '-V', '-f'],
    runner: 'hydra',
    pinnedByDefault: true,
  },
  {
    id: 'john',
    name: 'John the Ripper',
    binary: 'john',
    category: 'Password Attacks',
    summary: 'Offline password hash auditor supporting salted SHA, bcrypt, and ZIP hashes.',
    packageName: 'john',
    version: '1.9.0-jumbo',
    defaultCommand: 'john --wordlist=/usr/share/wordlists/rockyou-top50.txt hashes.txt',
    sampleFlags: ['--wordlist=', '--format=Raw-SHA256', '--show', '--rules'],
    runner: 'crypto',
  },
  {
    id: 'hashcat',
    name: 'Hashcat Recovery',
    binary: 'hashcat',
    category: 'Password Attacks',
    summary: 'Advanced rule-based password recovery supporting 300+ hash algorithms.',
    packageName: 'hashcat',
    version: '6.2.6',
    defaultCommand: 'hashcat -m 0 -a 0 hashes.txt /usr/share/wordlists/rockyou-top50.txt',
    sampleFlags: ['-m 0', '-m 1400', '-a 0', '--show'],
    runner: 'crypto',
  },
  {
    id: 'hashid',
    name: 'Hash & Crypto Lab',
    binary: 'hashid',
    category: 'Password Attacks',
    summary: 'Identify unknown hash formats, compute digests, encode/decode, and measure entropy.',
    packageName: 'hashid',
    version: '3.1.4',
    defaultCommand: 'hashid 5d41402abc4b2a76b9719d911017c592',
    sampleFlags: ['-m', '-j', '-e'],
    runner: 'crypto',
    pinnedByDefault: true,
  },
  {
    id: 'crunch',
    name: 'Crunch Wordlist Gen',
    binary: 'crunch',
    category: 'Password Attacks',
    summary: 'Generate custom pattern-based dictionaries for authorized password audits.',
    packageName: 'crunch',
    version: '3.6',
    defaultCommand: 'crunch 6 8 0123456789 -o ~/loot/pins.txt',
    sampleFlags: ['-t', '-o', '-b'],
    runner: 'terminal',
  },

  // Wireless Attacks
  {
    id: 'aircrack',
    name: 'Aircrack-ng Suite',
    binary: 'aircrack-ng',
    category: 'Wireless Attacks',
    summary: '802.11 monitor mode management, channel survey, and WPA handshake auditing.',
    packageName: 'aircrack-ng',
    version: '1.7',
    defaultCommand: 'airmon-ng start wlan0',
    sampleFlags: ['start wlan0', 'stop wlan0mon', '-b', '-w'],
    runner: 'wireless',
    pinnedByDefault: true,
  },
  {
    id: 'wifite',
    name: 'Wifite2 Wireless',
    binary: 'wifite',
    category: 'Wireless Attacks',
    summary: 'Automated wireless auditing workflow for WPA/WPA2 PMKID and WPS checks.',
    packageName: 'wifite',
    version: '2.7.0',
    defaultCommand: 'wifite --kill --dict /usr/share/wordlists/rockyou-top50.txt',
    sampleFlags: ['--kill', '--pmkid', '--wps-only', '-c 6'],
    runner: 'wireless',
  },
  {
    id: 'kismet',
    name: 'Kismet RF Monitor',
    binary: 'kismet',
    category: 'Wireless Attacks',
    summary: 'Passive 802.11, Bluetooth, and SDR wireless detector and sniffer.',
    packageName: 'kismet',
    version: '2024.09',
    defaultCommand: 'kismet -c wlan0mon',
    sampleFlags: ['-c wlan0mon', '--no-ncurses'],
    runner: 'wireless',
  },
  {
    id: 'nethunter-hid',
    name: 'USB HID / BadUSB',
    binary: 'ducky',
    category: 'Wireless Attacks',
    summary: 'NetHunter USB OTG keyboard payload editor and DuckyScript validator.',
    packageName: 'nethunter-hid',
    version: '2026.2',
    defaultCommand: 'open hid',
    sampleFlags: ['--validate', '--usb-otg'],
    runner: 'hid',
    pinnedByDefault: true,
  },

  // Reverse Engineering
  {
    id: 'radare2',
    name: 'Radare2 Disassembler',
    binary: 'r2',
    category: 'Reverse Engineering',
    summary: 'ARM64/x86 binary analysis, hex inspection, and ELF/APK disassembly framework.',
    packageName: 'radare2',
    version: '5.9.8',
    defaultCommand: 'r2 -A /home/kali/scripts/recon.sh',
    sampleFlags: ['-A', '-w', '-d', '-q -c afl'],
    runner: 'forensics',
  },
  {
    id: 'apktool',
    name: 'Apktool Decompiler',
    binary: 'apktool',
    category: 'Reverse Engineering',
    summary: 'Decode Android APK resources, smali bytecode, and AndroidManifest.xml.',
    packageName: 'apktool',
    version: '2.10.0',
    defaultCommand: 'apktool d target.apk -o ~/loot/apk_out',
    sampleFlags: ['d', 'b', '--no-res'],
    runner: 'terminal',
  },
  {
    id: 'ghidra',
    name: 'Ghidra Headless',
    binary: 'ghidra',
    category: 'Reverse Engineering',
    summary: 'Software reverse engineering analyzer for ARM64 & x86 binaries.',
    packageName: 'ghidra',
    version: '11.2.1',
    defaultCommand: 'analyzeHeadless ~/loot proj -import sample.bin',
    sampleFlags: ['-import', '-analysisTimeoutPerFile'],
    runner: 'forensics',
  },

  // Exploitation Tools
  {
    id: 'msfconsole',
    name: 'Exploit & MSF Suite',
    binary: 'msfconsole',
    category: 'Exploitation Tools',
    summary: 'Metasploit MSFvenom payload builder, multi/handler RC scripts, and Exploit-DB.',
    packageName: 'metasploit-framework',
    version: '6.4.49',
    defaultCommand: 'msfconsole -q',
    sampleFlags: ['-q', '-x', '-r resource.rc'],
    runner: 'exploit',
    pinnedByDefault: true,
  },
  {
    id: 'msfvenom',
    name: 'MSFvenom Generator',
    binary: 'msfvenom',
    category: 'Exploitation Tools',
    summary: 'Generate Android APK, ARM64 ELF, and multi-platform Metasploit payloads.',
    packageName: 'metasploit-framework',
    version: '6.4.49',
    defaultCommand: 'msfvenom -p android/meterpreter/reverse_tcp LHOST=192.168.1.42 LPORT=4444 -o ~/loot/app.apk',
    sampleFlags: ['-p', 'LHOST=', 'LPORT=', '-f elf'],
    runner: 'exploit',
  },
  {
    id: 'searchsploit',
    name: 'SearchSploit DB',
    binary: 'searchsploit',
    category: 'Exploitation Tools',
    summary: 'Offline Exploit-DB archive search for CVEs, PoCs, and security advisories.',
    packageName: 'exploitdb',
    version: '2026.1',
    defaultCommand: 'searchsploit openssh',
    sampleFlags: ['--cve', '-w', '-m', '--json'],
    runner: 'exploit',
  },

  // Sniffing & Spoofing
  {
    id: 'tshark',
    name: 'Packet Sniffer (TShark)',
    binary: 'tshark',
    category: 'Sniffing & Spoofing',
    summary: 'Live protocol analyzer for inspecting Ethernet, IPv4, TCP, DNS, HTTP, and TLS frames.',
    packageName: 'tshark',
    version: '4.4.3',
    defaultCommand: 'tshark -i wlan0 -c 15',
    sampleFlags: ['-i wlan0', '-Y http', '-w capture.pcap'],
    runner: 'sniffer',
    pinnedByDefault: true,
  },
  {
    id: 'macchanger',
    name: 'MAC Changer',
    binary: 'macchanger',
    category: 'Sniffing & Spoofing',
    summary: 'Inspect and randomize wireless or USB OTG interface hardware MAC addresses.',
    packageName: 'macchanger',
    version: '1.7.0',
    defaultCommand: 'macchanger -r wlan0',
    sampleFlags: ['-s wlan0', '-r wlan0', '-p wlan0'],
    runner: 'wireless',
  },
  {
    id: 'bettercap',
    name: 'Bettercap Recon',
    binary: 'bettercap',
    category: 'Sniffing & Spoofing',
    summary: 'Swiss army knife for Wi-Fi, BLE, and IPv4/IPv6 network reconnaissance.',
    packageName: 'bettercap',
    version: '2.33.0',
    defaultCommand: 'bettercap -iface wlan0',
    sampleFlags: ['-iface wlan0', '-eval "net.probe on"'],
    runner: 'sniffer',
  },
  {
    id: 'responder',
    name: 'Responder LLMNR',
    binary: 'responder',
    category: 'Sniffing & Spoofing',
    summary: 'LLMNR, NBT-NS, and MDNS analyzer for local subnet audits.',
    packageName: 'responder',
    version: '3.1.4',
    defaultCommand: 'responder -I wlan0 -A',
    sampleFlags: ['-I wlan0', '-A', '-wrf'],
    runner: 'terminal',
  },

  // Post Exploitation
  {
    id: 'netcat',
    name: 'Netcat Listener',
    binary: 'nc',
    category: 'Post Exploitation',
    summary: 'Read and write TCP/UDP network connections, banner grabbing, and port relays.',
    packageName: 'netcat-traditional',
    version: '1.10-48',
    defaultCommand: 'nc -lvnp 4444',
    sampleFlags: ['-lvnp', '-zv', '-u', '-w 3'],
    runner: 'terminal',
  },
  {
    id: 'proxychains',
    name: 'ProxyChains4',
    binary: 'proxychains4',
    category: 'Post Exploitation',
    summary: 'Route TCP traffic through Tor or SSH dynamic SOCKS tunnels.',
    packageName: 'proxychains4',
    version: '4.17',
    defaultCommand: 'proxychains4 nmap -sT -Pn 10.10.10.5',
    sampleFlags: ['-q', '-f /etc/proxychains4.conf'],
    runner: 'system',
  },
  {
    id: 'chisel',
    name: 'Chisel Tunnel',
    binary: 'chisel',
    category: 'Post Exploitation',
    summary: 'Fast TCP/UDP tunnel transported over HTTP and secured via SSH.',
    packageName: 'chisel',
    version: '1.10.1',
    defaultCommand: 'chisel server -p 8000 --reverse',
    sampleFlags: ['server', 'client', '--socks5'],
    runner: 'terminal',
  },

  // Forensics
  {
    id: 'binwalk',
    name: 'Forensics & Hex Lab',
    binary: 'binwalk',
    category: 'Forensics',
    summary: 'Inspect hex dumps, extract ASCII strings, detect magic signatures, and analyze firmware.',
    packageName: 'binwalk',
    version: '2.3.4',
    defaultCommand: 'binwalk -e firmware.bin',
    sampleFlags: ['-e', '-B', '-E', '-M'],
    runner: 'forensics',
    pinnedByDefault: true,
  },
  {
    id: 'exiftool',
    name: 'ExifTool Metadata',
    binary: 'exiftool',
    category: 'Forensics',
    summary: 'Read, inspect, and strip EXIF, GPS, and XMP metadata from media and documents.',
    packageName: 'libimage-exiftool-perl',
    version: '13.00',
    defaultCommand: 'exiftool ~/notes.txt',
    sampleFlags: ['-all=', '-gps:all', '-j'],
    runner: 'forensics',
  },
  {
    id: 'autopsy',
    name: 'Autopsy & Sleuthkit',
    binary: 'fls',
    category: 'Forensics',
    summary: 'Disk image timeline analysis, deleted file recovery, and artifact triage.',
    packageName: 'sleuthkit',
    version: '4.12.1',
    defaultCommand: 'fls -r -p image.dd',
    sampleFlags: ['-r', '-p', '-d'],
    runner: 'forensics',
  },

  // System & Reporting
  {
    id: 'zsh-terminal',
    name: 'Kali Zsh Terminal',
    binary: 'zsh',
    category: 'System & Reporting',
    summary: 'Full interactive ARM64 NetHunter shell with quick-keys, pipes, and virtual filesystem.',
    packageName: 'kali-defaults',
    version: '5.9-6',
    defaultCommand: 'neofetch',
    sampleFlags: ['-l', '-c', '--login'],
    runner: 'terminal',
    pinnedByDefault: true,
  },
  {
    id: 'kali-system',
    name: 'System, Services & APT',
    binary: 'htop',
    category: 'System & Reporting',
    summary: 'Monitor Helio ARM64 CPU/RAM, manage SSH/PostgreSQL/Tor daemons, and install APT tools.',
    packageName: 'kali-linux-default',
    version: '2026.2',
    defaultCommand: 'htop',
    sampleFlags: ['service --status-all', 'ss -tulnp', 'apt list'],
    runner: 'system',
    pinnedByDefault: true,
  },
  {
    id: 'files-app',
    name: 'Kali Files',
    binary: 'thunar',
    category: 'System & Reporting',
    summary: 'Browse /home/kali, wordlists, captured loot, scripts, and system configs.',
    packageName: 'thunar',
    version: '4.20.2',
    defaultCommand: 'ls -la /home/kali',
    sampleFlags: ['/home/kali', '/usr/share/wordlists', '/etc'],
    runner: 'files',
    pinnedByDefault: true,
  },
  {
    id: 'nethunter-settings',
    name: 'NetHunter Settings',
    binary: 'nethunter',
    category: 'System & Reporting',
    summary: 'Configure Tecno Spark 40 launcher, wallpapers, chroot status, and PWA install.',
    packageName: 'kali-nethunter',
    version: '2026.2-arm64',
    defaultCommand: 'uname -a',
    sampleFlags: ['kex status', 'chroot status'],
    runner: 'settings',
    pinnedByDefault: true,
  },
];

export function filterTools(
  tools: KaliTool[],
  query: string,
  category: KaliCategory
): KaliTool[] {
  const normalized = query.trim().toLowerCase();
  return tools.filter((tool) => {
    const matchesCategory = category === 'All' || tool.category === category;
    if (!matchesCategory) return false;
    if (!normalized) return true;
    return (
      tool.name.toLowerCase().includes(normalized) ||
      tool.binary.toLowerCase().includes(normalized) ||
      tool.summary.toLowerCase().includes(normalized) ||
      tool.packageName.toLowerCase().includes(normalized) ||
      tool.category.toLowerCase().includes(normalized)
    );
  });
}

export function getCategoryCounts(tools: KaliTool[]): Record<KaliCategory, number> {
  const counts = {} as Record<KaliCategory, number>;
  for (const cat of KALI_CATEGORIES) {
    counts[cat] = cat === 'All' ? tools.length : 0;
  }
  for (const tool of tools) {
    counts[tool.category] = (counts[tool.category] ?? 0) + 1;
  }
  return counts;
}
