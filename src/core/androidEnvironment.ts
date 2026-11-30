export type RuntimeMode = 'android-apk' | 'browser-pwa';
export type RootStatus = 'detected' | 'not-detected' | 'unverified-browser';
export type PackagePresence = 'installed' | 'not-installed' | 'unverified';
export type KexServerState = 'running' | 'stopped' | 'unverified';

export interface AndroidBridgeInterface {
  getEnvironmentSnapshot: () => string;
  checkLocalVncPort: (port: number) => string;
  launchPackage: (packageName: string) => string;
  dispatchTermuxCommand: (executablePath: string, argsCsv: string, background: boolean) => string;
  openTrustedUrl: (url: string) => string;
}

export interface DeviceTelemetry {
  manufacturer: string;
  deviceModel: string;
  androidRelease: string;
  sdkInt: number | null;
  abi: string;
  batteryPct: number | null;
  isCharging: boolean | null;
  storageTotalGb: number | null;
  storageFreeGb: number | null;
  networkType: string;
  isOnline: boolean;
}

export interface AndroidPackagesStatus {
  termux: PackagePresence;
  termuxApi: PackagePresence;
  termuxX11: PackagePresence;
  nethunter: PackagePresence;
  kex: PackagePresence;
  nethunterStore: PackagePresence;
}

export interface CompanionState {
  url: string;
  connected: boolean;
  verifiedAt: string | null;
  lastError: string | null;
  availableBinaries: string[];
  chrootReady: boolean;
}

export interface EnvironmentStatus {
  runtimeMode: RuntimeMode;
  rootStatus: RootStatus;
  telemetry: DeviceTelemetry;
  packages: AndroidPackagesStatus;
  kexServer: {
    state: KexServerState;
    port: number;
    checkedAt: string | null;
    detail: string;
  };
  companion: CompanionState;
}

export function getNativeBridge(): AndroidBridgeInterface | null {
  if (typeof window === 'undefined') return null;
  const candidate = (window as unknown as { KaliSparkBridge?: AndroidBridgeInterface }).KaliSparkBridge;
  if (!candidate || typeof candidate.getEnvironmentSnapshot !== 'function') {
    return null;
  }
  return candidate;
}

function bytesToGb(bytes: number): number {
  return Math.round((bytes / (1024 * 1024 * 1024)) * 10) / 10;
}

export function createInitialEnvironmentStatus(): EnvironmentStatus {
  const online = typeof navigator !== 'undefined' ? navigator.onLine : true;
  return {
    runtimeMode: 'browser-pwa',
    rootStatus: 'unverified-browser',
    telemetry: {
      manufacturer: 'TECNO',
      deviceModel: 'TECNO Spark (Target: Android 16)',
      androidRelease: '16 (Browser Preview)',
      sdkInt: null,
      abi: 'arm64-v8a',
      batteryPct: null,
      isCharging: null,
      storageTotalGb: null,
      storageFreeGb: null,
      networkType: online ? 'Browser Network' : 'Offline',
      isOnline: online,
    },
    packages: {
      termux: 'unverified',
      termuxApi: 'unverified',
      termuxX11: 'unverified',
      nethunter: 'unverified',
      kex: 'unverified',
      nethunterStore: 'unverified',
    },
    kexServer: {
      state: 'unverified',
      port: 5901,
      checkedAt: null,
      detail: 'Not verified — VNC probe requires the Android APK bridge or local companion.',
    },
    companion: {
      url: 'http://127.0.0.1:8742',
      connected: false,
      verifiedAt: null,
      lastError: null,
      availableBinaries: [],
      chrootReady: false,
    },
  };
}

interface RawNativeSnapshot {
  runtimeMode?: string;
  manufacturer?: string;
  deviceModel?: string;
  androidRelease?: string;
  sdkInt?: number;
  abi?: string;
  rootStatus?: string;
  batteryPct?: number;
  isCharging?: boolean;
  storageTotalBytes?: number;
  storageFreeBytes?: number;
  networkType?: string;
  isOnline?: boolean;
  packages?: {
    termux?: boolean;
    termuxApi?: boolean;
    termuxX11?: boolean;
    nethunter?: boolean;
    kex?: boolean;
    nethunterStore?: boolean;
  };
}

export async function collectEnvironmentStatus(
  prevCompanion?: CompanionState
): Promise<EnvironmentStatus> {
  const base = createInitialEnvironmentStatus();
  if (prevCompanion) {
    base.companion = prevCompanion;
  }

  const bridge = getNativeBridge();
  if (bridge) {
    try {
      const raw = JSON.parse(bridge.getEnvironmentSnapshot()) as RawNativeSnapshot;
      const toPkg = (val?: boolean): PackagePresence =>
        val === true ? 'installed' : val === false ? 'not-installed' : 'unverified';

      return {
        ...base,
        runtimeMode: 'android-apk',
        rootStatus: raw.rootStatus === 'detected' ? 'detected' : 'not-detected',
        telemetry: {
          manufacturer: raw.manufacturer || 'TECNO',
          deviceModel: raw.deviceModel || 'TECNO Android 16',
          androidRelease: raw.androidRelease || '16',
          sdkInt: typeof raw.sdkInt === 'number' ? raw.sdkInt : null,
          abi: raw.abi || 'arm64-v8a',
          batteryPct: typeof raw.batteryPct === 'number' && raw.batteryPct >= 0 ? raw.batteryPct : null,
          isCharging: typeof raw.isCharging === 'boolean' ? raw.isCharging : null,
          storageTotalGb:
            typeof raw.storageTotalBytes === 'number' && raw.storageTotalBytes > 0
              ? bytesToGb(raw.storageTotalBytes)
              : null,
          storageFreeGb:
            typeof raw.storageFreeBytes === 'number' && raw.storageFreeBytes >= 0
              ? bytesToGb(raw.storageFreeBytes)
              : null,
          networkType: raw.networkType || 'Unknown',
          isOnline: Boolean(raw.isOnline),
        },
        packages: {
          termux: toPkg(raw.packages?.termux),
          termuxApi: toPkg(raw.packages?.termuxApi),
          termuxX11: toPkg(raw.packages?.termuxX11),
          nethunter: toPkg(raw.packages?.nethunter),
          kex: toPkg(raw.packages?.kex),
          nethunterStore: toPkg(raw.packages?.nethunterStore),
        },
      };
    } catch {
      // Fall through to browser telemetry if native parsing fails
    }
  }

  // Real browser telemetry where available (no invented numbers!)
  if (typeof navigator !== 'undefined') {
    const nav = navigator as Navigator & {
      getBattery?: () => Promise<{ level: number; charging: boolean }>;
      connection?: { effectiveType?: string; type?: string };
    };
    if (typeof nav.getBattery === 'function') {
      try {
        const batt = await nav.getBattery();
        base.telemetry.batteryPct = Math.round(batt.level * 100);
        base.telemetry.isCharging = batt.charging;
      } catch {
        // Leave null if blocked
      }
    }
    if (nav.connection) {
      const connLabel = nav.connection.type || nav.connection.effectiveType;
      if (connLabel) {
        base.telemetry.networkType = navigator.onLine ? connLabel.toUpperCase() : 'Offline';
      }
    }
  }

  return base;
}

export function validateCompanionUrl(rawUrl: string): { ok: boolean; normalized?: string; error?: string } {
  const trimmed = rawUrl.trim();
  if (!trimmed) {
    return { ok: false, error: 'Companion URL is required.' };
  }
  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') {
      return { ok: false, error: 'Only http:// or https:// loopback URLs are permitted.' };
    }
    const host = parsed.hostname.toLowerCase();
    if (host !== '127.0.0.1' && host !== 'localhost' && host !== '[::1]') {
      return {
        ok: false,
        error: 'Security boundary: Local companion URL must point to loopback (127.0.0.1 or localhost).',
      };
    }
    return { ok: true, normalized: parsed.origin };
  } catch {
    return { ok: false, error: 'Invalid companion URL format.' };
  }
}

export async function probeCompanionBridge(
  rawUrl: string,
  token: string
): Promise<CompanionState> {
  const urlCheck = validateCompanionUrl(rawUrl);
  if (!urlCheck.ok || !urlCheck.normalized) {
    return {
      url: rawUrl,
      connected: false,
      verifiedAt: null,
      lastError: urlCheck.error ?? 'Invalid companion URL.',
      availableBinaries: [],
      chrootReady: false,
    };
  }
  if (!token.trim()) {
    return {
      url: urlCheck.normalized,
      connected: false,
      verifiedAt: null,
      lastError: 'Bearer token is required for authenticated companion requests.',
      availableBinaries: [],
      chrootReady: false,
    };
  }

  try {
    const controller = new AbortController();
    const timer = window.setTimeout(() => controller.abort(), 2500);
    const resp = await fetch(`${urlCheck.normalized}/health`, {
      method: 'GET',
      headers: { Authorization: `Bearer ${token.trim()}` },
      signal: controller.signal,
    });
    window.clearTimeout(timer);

    if (!resp.ok) {
      return {
        url: urlCheck.normalized,
        connected: false,
        verifiedAt: null,
        lastError: `Companion returned HTTP ${resp.status}. Verify daemon & token.`,
        availableBinaries: [],
        chrootReady: false,
      };
    }

    const data = (await resp.json()) as {
      binaries?: string[];
      chrootReady?: boolean;
    };

    return {
      url: urlCheck.normalized,
      connected: true,
      verifiedAt: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' }),
      lastError: null,
      availableBinaries: Array.isArray(data.binaries) ? data.binaries : [],
      chrootReady: Boolean(data.chrootReady),
    };
  } catch {
    return {
      url: urlCheck.normalized,
      connected: false,
      verifiedAt: null,
      lastError: 'No local companion daemon reachable on loopback. Start the Termux helper first.',
      availableBinaries: [],
      chrootReady: false,
    };
  }
}

export async function executeCompanionCommand(
  companionUrl: string,
  token: string,
  profile: 'kali' | 'termux' | 'kex',
  command: string
): Promise<{ ok: boolean; output: string }> {
  const urlCheck = validateCompanionUrl(companionUrl);
  if (!urlCheck.ok || !urlCheck.normalized) {
    return { ok: false, output: urlCheck.error ?? 'Invalid companion URL.' };
  }
  if (!token.trim()) {
    return { ok: false, output: 'Missing companion Bearer token.' };
  }
  try {
    const resp = await fetch(`${urlCheck.normalized}/exec`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token.trim()}`,
      },
      body: JSON.stringify({ profile, command }),
    });
    const text = await resp.text();
    if (!resp.ok) {
      return { ok: false, output: `Companion error (${resp.status}): ${text}` };
    }
    return { ok: true, output: text };
  } catch (err) {
    return {
      ok: false,
      output: err instanceof Error ? err.message : 'Unable to reach loopback companion daemon.',
    };
  }
}

export function checkKexVncStatus(port: number): EnvironmentStatus['kexServer'] {
  const bridge = getNativeBridge();
  const checkedAt = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' });
  if (!bridge) {
    return {
      state: 'unverified',
      port,
      checkedAt,
      detail: 'Browser security sandbox cannot probe raw TCP 127.0.0.1:' + port + '. Install the APK or use Termux companion.',
    };
  }
  try {
    const parsed = JSON.parse(bridge.checkLocalVncPort(port)) as {
      reachable?: boolean;
      detail?: string;
      error?: string;
    };
    if (parsed.reachable) {
      return {
        state: 'running',
        port,
        checkedAt,
        detail: `Verified VNC server listening on 127.0.0.1:${port}.`,
      };
    }
    return {
      state: 'stopped',
      port,
      checkedAt,
      detail: parsed.error || `Port 127.0.0.1:${port} refused connection (${parsed.detail || 'KeX stopped'}).`,
    };
  } catch {
    return {
      state: 'unverified',
      port,
      checkedAt,
      detail: 'Unable to query local VNC socket.',
    };
  }
}

export function launchNativeAndroidPackage(packageName: string): { ok: boolean; message: string } {
  const bridge = getNativeBridge();
  if (!bridge) {
    return {
      ok: false,
      message: `Web preview cannot invoke Android Intent for ${packageName}. Install and open inside the Kali Spark APK on your TECNO phone.`,
    };
  }
  try {
    return JSON.parse(bridge.launchPackage(packageName)) as { ok: boolean; message: string };
  } catch {
    return { ok: false, message: `Failed to invoke launchPackage(${packageName}).` };
  }
}

export function dispatchTermuxRunCommand(
  binaryName: string,
  args: string[],
  background = false
): { ok: boolean; message: string } {
  const bridge = getNativeBridge();
  if (!bridge) {
    return {
      ok: false,
      message: 'Termux RUN_COMMAND intent is only available inside the Kali Spark Android APK. Copy the command to run manually in Termux.',
    };
  }
  const safeBinary = binaryName.replace(/[^a-zA-Z0-9._-]/g, '');
  if (!safeBinary) {
    return { ok: false, message: 'Invalid executable name.' };
  }
  const execPath = `/data/data/com.termux/files/usr/bin/${safeBinary}`;
  try {
    return JSON.parse(
      bridge.dispatchTermuxCommand(execPath, args.join('\u001f'), background)
    ) as { ok: boolean; message: string };
  } catch {
    return { ok: false, message: 'Failed to dispatch RUN_COMMAND intent to Termux.' };
  }
}
