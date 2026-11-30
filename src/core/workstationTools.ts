export type ToolboxDomain =
  | 'Network'
  | 'Web'
  | 'Wireless'
  | 'Password'
  | 'Forensics'
  | 'Malware'
  | 'Android';

export interface YaraFinding {
  ruleName: string;
  severity: 'High' | 'Medium' | 'Info';
  category: string;
  description: string;
  matchedTokens: string[];
}

export interface YaraScanReport {
  filename: string;
  byteSize: number;
  entropyEstimate: number;
  findings: YaraFinding[];
  riskVerdict: 'Clean / Low Risk' | 'Suspicious Indicators' | 'High-Risk Indicators';
}

export function computeShannonEntropy(text: string): number {
  if (!text.length) return 0;
  const freq = new Map<string, number>();
  for (const ch of text) {
    freq.set(ch, (freq.get(ch) ?? 0) + 1);
  }
  let entropy = 0;
  for (const count of freq.values()) {
    const p = count / text.length;
    entropy -= p * Math.log2(p);
  }
  return Math.round(entropy * 100) / 100;
}

export function runStaticYaraScan(filename: string, content: string): YaraScanReport {
  const findings: YaraFinding[] = [];
  const lower = content.toLowerCase();

  const rules: Array<{
    ruleName: string;
    severity: 'High' | 'Medium' | 'Info';
    category: string;
    description: string;
    patterns: RegExp[];
  }> = [
    {
      ruleName: 'Android_Dynamic_Dex_Load',
      severity: 'High',
      category: 'Dynamic Code Execution',
      description: 'Detects Dalvik/ART dynamic DEX loading often used by droppers to load second-stage payloads.',
      patterns: [/DexClassLoader/g, /PathClassLoader/g, /InMemoryDexClassLoader/g],
    },
    {
      ruleName: 'Android_Runtime_Shell_Exec',
      severity: 'High',
      category: 'Command Execution',
      description: 'Identifies Java Runtime/ProcessBuilder shell invocation patterns.',
      patterns: [/Runtime\.getRuntime\(\)\.exec/g, /ProcessBuilder/g, /\/system\/bin\/sh/g],
    },
    {
      ruleName: 'Android_Accessibility_Abuse',
      severity: 'High',
      category: 'UI Overlay & Hijack',
      description: 'References AccessibilityService or System Alert Window overlay capabilities.',
      patterns: [/BIND_ACCESSIBILITY_SERVICE/g, /SYSTEM_ALERT_WINDOW/g, /AccessibilityEvent/g],
    },
    {
      ruleName: 'Suspicious_Cleartext_C2_Endpoint',
      severity: 'Medium',
      category: 'Network Indicator',
      description: 'Cleartext HTTP URL or raw socket endpoint found inside static artifact.',
      patterns: [/http:\/\/[a-zA-Z0-9.-]+(?::\d+)?/g, /socket\s*\(/gi],
    },
    {
      ruleName: 'Persistence_Boot_Receiver',
      severity: 'Medium',
      category: 'Persistence',
      description: 'Registers receiver on device boot completion or SMS arrival.',
      patterns: [/RECEIVE_BOOT_COMPLETED/g, /SMS_RECEIVED/g, /BOOT_COMPLETED/g],
    },
    {
      ruleName: 'Obfuscated_Base64_Blob',
      severity: 'Info',
      category: 'Obfuscation',
      description: 'Contains long Base64-like encoded block or explicit Base64 decode call.',
      patterns: [/Base64\.decode/g, /[A-Za-z0-9+/]{48,}={0,2}/g],
    },
  ];

  for (const rule of rules) {
    const matchedTokens: string[] = [];
    for (const pattern of rule.patterns) {
      const m = content.match(pattern);
      if (m) {
        matchedTokens.push(...m.slice(0, 3));
      }
    }
    if (matchedTokens.length > 0) {
      findings.push({
        ruleName: rule.ruleName,
        severity: rule.severity,
        category: rule.category,
        description: rule.description,
        matchedTokens: Array.from(new Set(matchedTokens)),
      });
    }
  }

  if (lower.includes('su -c') || lower.includes('/system/xbin/su')) {
    findings.push({
      ruleName: 'Root_Escalation_Probe',
      severity: 'Medium',
      category: 'Privilege Check',
      description: 'Attempts to invoke su binary or check rooted paths.',
      matchedTokens: ['su'],
    });
  }

  const entropyEstimate = computeShannonEntropy(content);
  const hasHigh = findings.some((f) => f.severity === 'High');
  const riskVerdict = hasHigh
    ? 'High-Risk Indicators'
    : findings.length > 0 || entropyEstimate > 5.4
    ? 'Suspicious Indicators'
    : 'Clean / Low Risk';

  return {
    filename: filename.trim() || 'sample.smali',
    byteSize: content.length,
    entropyEstimate,
    findings,
    riskVerdict,
  };
}

export interface AndroidPermissionFinding {
  permission: string;
  level: 'Critical' | 'Dangerous' | 'Normal';
  guidance: string;
}

export interface AndroidManifestAudit {
  totalPermissions: number;
  criticalCount: number;
  dangerousCount: number;
  toxicCombos: string[];
  findings: AndroidPermissionFinding[];
  android16Notes: string[];
}

const PERMISSION_CATALOG: Record<string, { level: 'Critical' | 'Dangerous' | 'Normal'; guidance: string }> = {
  'android.permission.BIND_ACCESSIBILITY_SERVICE': {
    level: 'Critical',
    guidance: 'Can read screen content and simulate taps. Restricted on Android 13–16 for sideloaded APKs.',
  },
  'android.permission.SYSTEM_ALERT_WINDOW': {
    level: 'Critical',
    guidance: 'Allows drawing overlays over banking/system apps (tapjacking vector).',
  },
  'android.permission.REQUEST_INSTALL_PACKAGES': {
    level: 'Critical',
    guidance: 'Permits prompting installation of secondary APKs (dropper indicator).',
  },
  'android.permission.READ_SMS': {
    level: 'Dangerous',
    guidance: 'Reads incoming OTP and SMS messages. Should be denied unless app is default SMS handler.',
  },
  'android.permission.RECEIVE_SMS': {
    level: 'Dangerous',
    guidance: 'Intercepts incoming SMS broadcasts.',
  },
  'android.permission.ACCESS_FINE_LOCATION': {
    level: 'Dangerous',
    guidance: 'Precise GPS tracking capability. Prefer "While using app" on TECNO Android 16.',
  },
  'android.permission.RECORD_AUDIO': {
    level: 'Dangerous',
    guidance: 'Microphone capture access. Android 16 shows green privacy indicator when active.',
  },
  'android.permission.CAMERA': {
    level: 'Dangerous',
    guidance: 'Camera capture access.',
  },
  'android.permission.READ_CONTACTS': {
    level: 'Dangerous',
    guidance: 'Accesses device address book.',
  },
  'android.permission.MANAGE_EXTERNAL_STORAGE': {
    level: 'Critical',
    guidance: 'Broad all-files access across /sdcard. Audit necessity carefully.',
  },
  'android.permission.READ_MEDIA_IMAGES': {
    level: 'Dangerous',
    guidance: 'Scoped media read on Android 13–16.',
  },
  'android.permission.INTERNET': {
    level: 'Normal',
    guidance: 'Full network socket access (auto-granted, required for exfiltration when combined with sensitive data).',
  },
  'android.permission.RECEIVE_BOOT_COMPLETED': {
    level: 'Normal',
    guidance: 'Starts background services automatically after phone reboot.',
  },
};

export const SAMPLE_ANDROID_MANIFESTS: Array<{ name: string; content: string }> = [
  {
    name: 'Suspicious Dropper Sample',
    content: `<manifest package="com.example.updater">
  <uses-permission android:name="android.permission.INTERNET" />
  <uses-permission android:name="android.permission.REQUEST_INSTALL_PACKAGES" />
  <uses-permission android:name="android.permission.SYSTEM_ALERT_WINDOW" />
  <uses-permission android:name="android.permission.READ_SMS" />
  <uses-permission android:name="android.permission.RECEIVE_BOOT_COMPLETED" />
</manifest>`,
  },
  {
    name: 'Standard Termux:API Profile',
    content: `<manifest package="com.termux.api">
  <uses-permission android:name="android.permission.INTERNET" />
  <uses-permission android:name="android.permission.ACCESS_FINE_LOCATION" />
  <uses-permission android:name="android.permission.CAMERA" />
  <uses-permission android:name="android.permission.RECORD_AUDIO" />
</manifest>`,
  },
];

export function analyzeAndroidPermissions(manifestOrText: string): AndroidManifestAudit {
  const matches = manifestOrText.match(/android\.permission\.[A-Z0-9_]+/g) ?? [];
  const uniquePerms = Array.from(new Set(matches));

  const findings: AndroidPermissionFinding[] = uniquePerms.map((perm) => {
    const info = PERMISSION_CATALOG[perm];
    if (info) {
      return { permission: perm, level: info.level, guidance: info.guidance };
    }
    return {
      permission: perm,
      level: 'Normal',
      guidance: 'Custom or standard permission — verify least-privilege requirement in APKTool manifest.',
    };
  });

  const has = (p: string) => uniquePerms.includes(`android.permission.${p}`);
  const toxicCombos: string[] = [];
  if (has('READ_SMS') && has('INTERNET')) {
    toxicCombos.push('READ_SMS + INTERNET: Potential SMS/OTP interception and exfiltration path.');
  }
  if (has('SYSTEM_ALERT_WINDOW') && has('REQUEST_INSTALL_PACKAGES')) {
    toxicCombos.push('SYSTEM_ALERT_WINDOW + REQUEST_INSTALL_PACKAGES: Classic overlay-assisted APK dropper pattern.');
  }
  if (has('BIND_ACCESSIBILITY_SERVICE') && has('INTERNET')) {
    toxicCombos.push('BIND_ACCESSIBILITY_SERVICE + INTERNET: Remote UI automation / credential harvesting risk.');
  }

  const criticalCount = findings.filter((f) => f.level === 'Critical').length;
  const dangerousCount = findings.filter((f) => f.level === 'Dangerous').length;

  return {
    totalPermissions: findings.length,
    criticalCount,
    dangerousCount,
    toxicCombos,
    findings,
    android16Notes: [
      'TECNO Android 16 Restricted Settings block Accessibility & Notification Listener for sideloaded APKs unless explicitly unlocked in App Info.',
      'Use Wireless Debugging (Developer Options) + `adb shell dumpsys package <pkg>` to inspect live granted permissions without root.',
    ],
  };
}

export interface KexResolutionPreset {
  id: string;
  label: string;
  geometry: string;
  dpi: number;
  note: string;
}

export const KEX_RESOLUTIONS: KexResolutionPreset[] = [
  {
    id: 'tecno-portrait',
    label: 'TECNO HD+ (1600x720)',
    geometry: '1600x720',
    dpi: 120,
    note: 'Matches standard 20:9 landscape aspect for crisp text on TECNO Spark screens.',
  },
  {
    id: 'fhd-plus',
    label: 'FHD+ Sharp (2400x1080)',
    geometry: '2400x1080',
    dpi: 144,
    note: 'High-DPI Kali XFCE desktop layout for detailed Burp/Wireshark windows.',
  },
  {
    id: 'hd-compact',
    label: 'Low-Latency (1280x720)',
    geometry: '1280x720',
    dpi: 96,
    note: 'Lowest RAM and VNC bandwidth usage on rootless proot/chroot sessions.',
  },
  {
    id: 'external-hdmi',
    label: 'External Monitor (1920x1080)',
    geometry: '1920x1080',
    dpi: 96,
    note: 'Full 16:9 desktop resolution for screen casting or wireless display.',
  },
];

export function buildKexLaunchCommand(opts: {
  mode: 'window' | 'rootless-vnc';
  geometry: string;
  dpi: number;
  localhostOnly: boolean;
}): string {
  if (opts.mode === 'window') {
    return `nethunter kex &`;
  }
  const localFlag = opts.localhostOnly ? '-localhost yes' : '-localhost no';
  return `vncserver :1 -geometry ${opts.geometry} -dpi ${opts.dpi} -depth 24 ${localFlag}`;
}

export interface CommandSafetyAssessment {
  allowed: boolean;
  requiresConfirmation: boolean;
  riskLabel: 'Safe Read-Only' | 'Confirmation Required' | 'Blocked';
  reason: string;
  executable: string;
  args: string[];
}

export function assessCommandSafety(
  rawCommand: string,
  profile: 'kali' | 'termux' | 'kex'
): CommandSafetyAssessment {
  const trimmed = rawCommand.trim();
  if (!trimmed) {
    return {
      allowed: false,
      requiresConfirmation: false,
      riskLabel: 'Blocked',
      reason: 'Command cannot be empty.',
      executable: '',
      args: [],
    };
  }

  // Block shell meta-injection chains for external Android Intent / Companion execution
  if (/[;&|`$<>]/.test(trimmed)) {
    return {
      allowed: false,
      requiresConfirmation: false,
      riskLabel: 'Blocked',
      reason: 'External dispatch blocks shell chaining operators (;, &&, |, `, $(), redirection). Execute single commands or run inside local Kali terminal.',
      executable: '',
      args: [],
    };
  }

  const parts = trimmed.split(/\s+/);
  const executable = parts[0];
  const args = parts.slice(1);

  if (executable === 'rm' || executable === 'dd' || executable === 'mkfs') {
    return {
      allowed: false,
      requiresConfirmation: false,
      riskLabel: 'Blocked',
      reason: `Destructive filesystem command '${executable}' is blocked from automated launcher dispatch.`,
      executable,
      args,
    };
  }

  const readOnlySafe = new Set([
    'uname',
    'id',
    'whoami',
    'pwd',
    'ls',
    'date',
    'uptime',
    'ip',
    'df',
    'free',
    'termux-battery-status',
    'termux-wifi-connectioninfo',
    'termux-info',
    'nethunter',
  ]);

  if (readOnlySafe.has(executable) && !args.includes('-rf')) {
    return {
      allowed: true,
      requiresConfirmation: profile !== 'kali',
      riskLabel: profile === 'kali' ? 'Safe Read-Only' : 'Confirmation Required',
      reason:
        profile === 'kali'
          ? 'Read-only command safe inside local Kali sandbox.'
          : 'External Android/Companion execution always prompts for explicit user confirmation.',
      executable,
      args,
    };
  }

  return {
    allowed: true,
    requiresConfirmation: true,
    riskLabel: 'Confirmation Required',
    reason: 'Active package, network, or environment command requires explicit user confirmation before dispatch.',
    executable,
    args,
  };
}

export interface LearningModule {
  id: string;
  domain: ToolboxDomain;
  level: 'Beginner' | 'Intermediate' | 'Advanced';
  title: string;
  summary: string;
  legalLab: string;
  legalLabUrl: string;
  safeCommand: string;
  steps: string[];
  checkQuestion: string;
  checkOptions: string[];
  correctIndex: number;
}

export const LEARNING_MODULES: LearningModule[] = [
  {
    id: 'net-1',
    domain: 'Network',
    level: 'Beginner',
    title: 'Authorized Network Discovery & Service Fingerprinting',
    summary: 'Learn host discovery, TCP SYN vs connect scans (important on rootless Android), and banner analysis.',
    legalLab: 'TryHackMe — Nmap Room & Local Home Router',
    legalLabUrl: 'https://tryhackme.com',
    safeCommand: 'nmap -sT -sV -T4 192.168.1.1',
    steps: [
      'On rootless NetHunter/Termux, use TCP Connect (-sT) because raw SYN (-sS) sockets require root.',
      'Combine -sV to verify service versions rather than guessing from port numbers alone.',
      'Save scan baselines to ~/loot for comparison.',
    ],
    checkQuestion: 'Which Nmap scan flag works reliably inside rootless Termux or NetHunter without CAP_NET_RAW?',
    checkOptions: ['-sS (SYN Stealth)', '-sT (TCP Connect)', '-sU -O (Raw UDP OS)'],
    correctIndex: 1,
  },
  {
    id: 'net-2',
    domain: 'Network',
    level: 'Intermediate',
    title: 'Socket Triage & Netcat Banner Verification',
    summary: 'Inspect listening ports on your Android device and grab service banners with Netcat.',
    legalLab: 'Local Loopback Services (127.0.0.1)',
    legalLabUrl: 'https://www.kali.org',
    safeCommand: 'ss -tulnp',
    steps: [
      'List all open TCP/UDP sockets to detect unexpected background listeners.',
      'Verify whether KeX VNC (5901) is bound strictly to 127.0.0.1 rather than 0.0.0.0.',
    ],
    checkQuestion: 'Why should KeX VNC bind to 127.0.0.1 instead of 0.0.0.0 on public Wi-Fi?',
    checkOptions: [
      'To restrict VNC connections strictly to your local phone loopback',
      'To double Wi-Fi download speed',
      'To enable USB HID attacks',
    ],
    correctIndex: 0,
  },
  {
    id: 'web-1',
    domain: 'Web',
    level: 'Beginner',
    title: 'HTTP Reconnaissance & Directory Fuzzing with FFuf',
    summary: 'Discover exposed configuration endpoints and admin routes safely against legal practice apps.',
    legalLab: 'OWASP Juice Shop (Local Docker / TryHackMe)',
    legalLabUrl: 'https://owasp.org',
    safeCommand: 'ffuf -u http://127.0.0.1:3000/FUZZ -w /usr/share/wordlists/common.txt -mc 200,301',
    steps: [
      'Only fuzz targets you explicitly own or legal labs like OWASP Juice Shop.',
      'Filter noisy 404 responses using -mc 200,301,403 or -fs <size>.',
    ],
    checkQuestion: 'Which FFuf flag filters results to only show HTTP 200 and 301 status codes?',
    checkOptions: ['-mc 200,301', '-rate 1000', '-batch'],
    correctIndex: 0,
  },
  {
    id: 'web-2',
    domain: 'Web',
    level: 'Advanced',
    title: 'SQL Injection Triage & Burp Proxy Workflow',
    summary: 'Understand parameterized queries and safe SQLmap verification inside PortSwigger Web Academy.',
    legalLab: 'PortSwigger Web Security Academy',
    legalLabUrl: 'https://portswigger.net',
    safeCommand: 'sqlmap -u "http://127.0.0.1:3000/rest/products/search?q=apple" --batch --banner',
    steps: [
      'Confirm request structure in Burp Suite or OWASP ZAP before automating probes.',
      'Keep --risk=1 and --level=1 during non-destructive verification.',
    ],
    checkQuestion: 'What is the primary defense against SQL injection vulnerabilities?',
    checkOptions: [
      'Hiding URL parameters with Base64',
      'Parameterized queries / prepared statements',
      'Disabling HTTPS',
    ],
    correctIndex: 1,
  },
  {
    id: 'wifi-1',
    domain: 'Wireless',
    level: 'Intermediate',
    title: 'Android Wireless Constraints & OTG Adapter Diagnostics',
    summary: 'Understand why built-in smartphone MediaTek Wi-Fi chips lack monitor mode and how external OTG adapters work.',
    legalLab: 'Your Own Home Lab Access Point',
    legalLabUrl: 'https://www.kali.org',
    safeCommand: 'airmon-ng',
    steps: [
      'Standard TECNO Android 16 internal Wi-Fi drivers restrict packet injection and monitor mode.',
      'Verify external USB OTG adapters (e.g., MediaTek MT7612U or Realtek RTL8812AU) when using a NetHunter kernel.',
      'Use rootless Wi-Fi diagnostics (termux-wifi-connectioninfo) for non-rooted signal/BSSID audits.',
    ],
    checkQuestion: 'Why does standard unrooted Android restrict `airmon-ng start wlan0` on the internal chip?',
    checkOptions: [
      'Android stock kernels lock monitor mode & raw Wi-Fi frame injection without root/custom drivers',
      'Battery saver turns off 802.11ax permanently',
      'Bluetooth must be disabled first',
    ],
    correctIndex: 0,
  },
  {
    id: 'pwd-1',
    domain: 'Password',
    level: 'Beginner',
    title: 'Hash Identification, Entropy & Offline Auditing',
    summary: 'Distinguish MD5, SHA-256, and bcrypt formats and measure credential entropy before auditing.',
    legalLab: 'CrackStation / Hack The Box Challenges',
    legalLabUrl: 'https://www.hackthebox.com',
    safeCommand: 'hashid 5d41402abc4b2a76b9719d911017c592',
    steps: [
      'Identify the digest length and salt prefix before choosing John or Hashcat modes.',
      'Note: Phone GPUs lack desktop OpenCL/CUDA drivers — run heavy Hashcat workloads on a workstation.',
    ],
    checkQuestion: 'Which password hashing design deliberately slows offline cracking using tunable cost factors?',
    checkOptions: ['Plain MD5', 'bcrypt / Argon2id', 'Hex encoding'],
    correctIndex: 1,
  },
  {
    id: 'for-1',
    domain: 'Forensics',
    level: 'Intermediate',
    title: 'Chain-of-Custody Hashing & Metadata Inspection',
    summary: 'Compute cryptographic SHA-256 digests and strip/inspect EXIF metadata before sharing captures.',
    legalLab: 'Built-in Forensics & Hash Lab',
    legalLabUrl: 'https://www.kali.org',
    safeCommand: 'exiftool ~/notes.txt',
    steps: [
      'Always hash evidence files (SHA-256) prior to running Sleuth Kit or Binwalk extraction.',
      'Check smartphone photos for embedded GPS coordinates and device serial tags.',
    ],
    checkQuestion: 'Why is computing a SHA-256 digest the first step in digital forensics?',
    checkOptions: [
      'To compress the disk image',
      'To prove evidence integrity and detect any modification',
      'To decrypt BitLocker volumes',
    ],
    correctIndex: 1,
  },
  {
    id: 'mal-1',
    domain: 'Malware',
    level: 'Intermediate',
    title: 'Static APK & Smali Triage with YARA and JADX',
    summary: 'Inspect suspicious Android apps statically without executing them using JADX, strings, and YARA rules.',
    legalLab: 'Built-in Malware YARA Analyzer & MalwareBazaar Samples',
    legalLabUrl: 'https://www.kali.org',
    safeCommand: 'yara -r rules.yar sample.smali',
    steps: [
      'Never run untrusted APKs directly on your daily TECNO phone.',
      'Decompile with JADX or Apktool inside Termux/NetHunter and scan for DexClassLoader or cleartext C2 URLs.',
    ],
    checkQuestion: 'Why is static analysis performed before dynamic execution when triaging an unknown APK?',
    checkOptions: [
      'To identify dangerous APIs and C2 strings without infecting the device',
      'Because JADX requires root permissions to install',
      'To bypass Google Play billing',
    ],
    correctIndex: 0,
  },
  {
    id: 'and-1',
    domain: 'Android',
    level: 'Advanced',
    title: 'Android 16 Wireless ADB & Permission Auditing',
    summary: 'Pair local Wireless Debugging on TECNO Android 16 and audit exported components and toxic permissions.',
    legalLab: 'OWASP MASTG / InsecureShop Lab APK',
    legalLabUrl: 'https://owasp.org',
    safeCommand: 'adb shell pm list packages -3',
    steps: [
      'Enable Developer Options → Wireless Debugging on Android 16 and pair via `adb pair <ip>:<port>`.',
      'Inspect third-party packages and check `exported=true` activities or over-privileged permissions.',
    ],
    checkQuestion: 'Which Android 16 feature helps prevent sideloaded malware from silently enabling Accessibility services?',
    checkOptions: [
      'Restricted Settings guard on Accessibility & Notification listeners',
      'Disabling Wi-Fi 5GHz',
      'Removing USB-C charging',
    ],
    correctIndex: 0,
  },
];
