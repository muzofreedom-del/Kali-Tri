import {
  FsNode,
  getNodeAtPath,
  listDirEntries,
  makeDirNode,
  removeNode,
  resolvePath,
  writeFileNode,
} from './virtualFs';
import { KALI_TOOLS, RunnerTarget } from './kaliCatalog';
import {
  extractStrings,
  generatePacketCapture,
  KaliService,
  searchExploits,
  setServiceState,
  toHexDump,
} from './kaliSystem';
import {
  identifyHash,
  runDnsRecon,
  runNmapScan,
  runWhoisLookup,
} from './toolRunners';

export interface ShellLine {
  id: string;
  text: string;
  tone?: 'default' | 'muted' | 'accent' | 'success' | 'warning' | 'error';
}

export interface ShellState {
  cwd: string;
  user: string;
  hostname: string;
  fs: FsNode;
  history: string[];
  monitorMode: boolean;
  wlanMac: string;
  services: KaliService[];
  installedPackages: string[];
}

export type ShellSideEffect =
  | { type: 'clear' }
  | { type: 'open'; target: RunnerTarget }
  | { type: 'lock' };

export interface CommandResult {
  nextState: ShellState;
  lines: ShellLine[];
  effect?: ShellSideEffect;
}

let lineSeq = 1;
function mkLines(
  entries: Array<string | { text: string; tone?: ShellLine['tone'] }>
): ShellLine[] {
  return entries.map((entry) => {
    const id = `ln-${lineSeq++}`;
    if (typeof entry === 'string') {
      return { id, text: entry, tone: 'default' };
    }
    return { id, text: entry.text, tone: entry.tone ?? 'default' };
  });
}

function tokenizeCommand(input: string): string[] {
  const tokens: string[] = [];
  let current = '';
  let quote: '"' | "'" | null = null;
  for (let i = 0; i < input.length; i++) {
    const ch = input[i];
    if (quote) {
      if (ch === quote) {
        quote = null;
      } else {
        current += ch;
      }
    } else if (ch === '"' || ch === "'") {
      quote = ch;
    } else if (/\s/.test(ch)) {
      if (current.length > 0) {
        tokens.push(current);
        current = '';
      }
    } else {
      current += ch;
    }
  }
  if (current.length > 0) tokens.push(current);
  return tokens;
}

export function formatPromptPath(cwd: string, home = '/home/kali'): string {
  if (cwd === home) return '~';
  if (cwd.startsWith(`${home}/`)) return `~/${cwd.slice(home.length + 1)}`;
  return cwd;
}

const KNOWN_COMMANDS = [
  'help',
  'clear',
  'pwd',
  'ls',
  'cd',
  'cat',
  'head',
  'tail',
  'grep',
  'wc',
  'echo',
  'touch',
  'mkdir',
  'rm',
  'uname',
  'whoami',
  'id',
  'date',
  'uptime',
  'neofetch',
  'ifconfig',
  'ip',
  'ss',
  'netstat',
  'ps',
  'htop',
  'top',
  'df',
  'free',
  'service',
  'systemctl',
  'apt',
  'nmap',
  'masscan',
  'whois',
  'dig',
  'ping',
  'theHarvester',
  'sherlock',
  'lynis',
  'nikto',
  'sqlmap',
  'gobuster',
  'ffuf',
  'hydra',
  'hashid',
  'base64',
  'macchanger',
  'airmon-ng',
  'aircrack-ng',
  'tshark',
  'msfconsole',
  'msfvenom',
  'searchsploit',
  'xxd',
  'strings',
  'exiftool',
  'binwalk',
  'history',
  'open',
  'lock',
];

export function autocompleteCommand(
  input: string,
  state: ShellState
): { completed: string; suggestions: string[] } {
  const trimmedLeft = input.trimStart();
  if (!trimmedLeft) {
    return { completed: input, suggestions: [] };
  }
  const endsWithSpace = /\s$/.test(input);
  const parts = tokenizeCommand(trimmedLeft);

  if (parts.length === 1 && !endsWithSpace) {
    const prefix = parts[0].toLowerCase();
    const matches = KNOWN_COMMANDS.filter((c) => c.toLowerCase().startsWith(prefix));
    if (matches.length === 1) {
      return { completed: `${matches[0]} `, suggestions: [] };
    }
    return { completed: input, suggestions: matches };
  }

  const targetArg = endsWithSpace ? '' : parts[parts.length - 1];
  const lastSlash = targetArg.lastIndexOf('/');
  const dirPart = lastSlash >= 0 ? targetArg.slice(0, lastSlash + 1) : '';
  const namePrefix = lastSlash >= 0 ? targetArg.slice(lastSlash + 1) : targetArg;
  const searchDir = resolvePath(state.cwd, dirPart || '.');
  const entries = listDirEntries(state.fs, searchDir, namePrefix.startsWith('.')) ?? [];
  const matches = entries
    .filter((e) => e.name.startsWith(namePrefix))
    .map((e) => `${dirPart}${e.name}${e.type === 'dir' ? '/' : ''}`);

  if (matches.length === 1) {
    const head = endsWithSpace
      ? input
      : input.slice(0, input.length - targetArg.length);
    return { completed: `${head}${matches[0]}`, suggestions: [] };
  }
  return { completed: input, suggestions: matches };
}

function applyPipeStages(lines: ShellLine[], pipeStages: string[]): ShellLine[] {
  let curr = lines;
  for (const stage of pipeStages) {
    const tokens = tokenizeCommand(stage.trim());
    const pCmd = tokens[0];
    const pArgs = tokens.slice(1);
    if (pCmd === 'grep') {
      const term = (pArgs.find((a) => !a.startsWith('-')) ?? '').toLowerCase();
      const invert = pArgs.includes('-v');
      curr = curr.filter((l) => {
        const hit = l.text.toLowerCase().includes(term);
        return invert ? !hit : hit;
      });
    } else if (pCmd === 'head') {
      const nIdx = pArgs.indexOf('-n');
      const count = nIdx !== -1 ? Number.parseInt(pArgs[nIdx + 1] ?? '10', 10) : 10;
      curr = curr.slice(0, Number.isFinite(count) ? count : 10);
    } else if (pCmd === 'tail') {
      const nIdx = pArgs.indexOf('-n');
      const count = nIdx !== -1 ? Number.parseInt(pArgs[nIdx + 1] ?? '10', 10) : 10;
      curr = curr.slice(-(Number.isFinite(count) ? count : 10));
    } else if (pCmd === 'wc') {
      if (pArgs.includes('-l')) {
        curr = mkLines([String(curr.length)]);
      } else {
        const words = curr.reduce((acc, l) => acc + l.text.trim().split(/\s+/).filter(Boolean).length, 0);
        const chars = curr.reduce((acc, l) => acc + l.text.length + 1, 0);
        curr = mkLines([`  ${curr.length}  ${words}  ${chars}`]);
      }
    }
  }
  return curr;
}

export function executeCommand(state: ShellState, rawInput: string): CommandResult {
  const trimmed = rawInput.trim();
  if (!trimmed) {
    return { nextState: state, lines: [] };
  }

  const nextHistory =
    state.history[state.history.length - 1] === trimmed
      ? state.history
      : [...state.history, trimmed];
  const baseState: ShellState = { ...state, history: nextHistory };

  // Split pipeline if pipe exists outside quotes
  const pipeParts = trimmed.split(/\s*\|\s*/);
  const primaryCmd = pipeParts[0];
  const pipeStages = pipeParts.slice(1);

  const res = executeSingleCommand(baseState, primaryCmd);
  if (pipeStages.length > 0 && res.lines.length > 0) {
    return {
      ...res,
      lines: applyPipeStages(res.lines, pipeStages),
    };
  }
  return res;
}

function executeSingleCommand(baseState: ShellState, trimmed: string): CommandResult {
  // Output redirection: echo "..." > file
  const redirectIdx = trimmed.indexOf(' > ');
  if (redirectIdx !== -1 && trimmed.startsWith('echo ')) {
    const msgPart = trimmed.slice(5, redirectIdx).trim().replace(/^["']|["']$/g, '');
    const filePart = trimmed.slice(redirectIdx + 3).trim();
    const absTarget = resolvePath(baseState.cwd, filePart);
    const { nextRoot, error } = writeFileNode(baseState.fs, absTarget, msgPart + '\n', baseState.user);
    if (error) {
      return { nextState: baseState, lines: mkLines([{ text: `zsh: ${error}`, tone: 'error' }]) };
    }
    return { nextState: { ...baseState, fs: nextRoot }, lines: [] };
  }

  const tokens = tokenizeCommand(trimmed);
  const cmd = tokens[0];
  const args = tokens.slice(1);

  switch (cmd) {
    case 'clear':
      return { nextState: baseState, lines: [], effect: { type: 'clear' } };

    case 'lock':
      return {
        nextState: baseState,
        lines: mkLines([{ text: 'Locking Kali Spark Launcher...', tone: 'muted' }]),
        effect: { type: 'lock' },
      };

    case 'open': {
      const targetArg = (args[0] ?? '').toLowerCase();
      const map: Record<string, RunnerTarget> = {
        nmap: 'nmap',
        web: 'web',
        nikto: 'web',
        sqlmap: 'web',
        gobuster: 'web',
        crypto: 'crypto',
        hashid: 'crypto',
        wireless: 'wireless',
        aircrack: 'wireless',
        dns: 'dns',
        whois: 'dns',
        hydra: 'hydra',
        sniffer: 'sniffer',
        tshark: 'sniffer',
        wireshark: 'sniffer',
        exploit: 'exploit',
        msf: 'exploit',
        msfconsole: 'exploit',
        forensics: 'forensics',
        binwalk: 'forensics',
        malware: 'malware',
        yara: 'malware',
        clamav: 'malware',
        android: 'android',
        adb: 'android',
        jadx: 'malware',
        apktool: 'android',
        hid: 'hid',
        ducky: 'hid',
        system: 'system',
        htop: 'system',
        services: 'system',
        apt: 'system',
        files: 'files',
        thunar: 'files',
        settings: 'settings',
      };
      const resolved = map[targetArg];
      if (!resolved) {
        return {
          nextState: baseState,
          lines: mkLines([
            {
              text: 'Usage: open <nmap|web|sniffer|exploit|crypto|wireless|hydra|forensics|malware|android|hid|system|files|settings>',
              tone: 'muted',
            },
          ]),
        };
      }
      return {
        nextState: baseState,
        lines: mkLines([{ text: `Launching ${resolved} module...`, tone: 'accent' }]),
        effect: { type: 'open', target: resolved },
      };
    }

    case 'help':
      return {
        nextState: baseState,
        lines: mkLines([
          { text: 'Kali GNU/Linux NetHunter (Tecno Spark 40 ARM64) — Complete Command Reference', tone: 'accent' },
          '  Filesystem : pwd, ls [-la], cd <dir>, cat/head/tail <file>, grep <term> <file>, wc, touch, mkdir, rm',
          '  System     : whoami, id, uname -a, date, uptime, neofetch, ifconfig, ip a, ss -tulnp, ps, htop, df, free',
          '  Daemons    : service <ssh|postgresql|apache2|tor|proxychains4> <start|stop|status>, systemctl',
          '  Packages   : apt list, apt search <term>, apt install <pkg>, apt remove <pkg>, apt update',
          '  Recon      : nmap, masscan, whois, dig, ping, theHarvester, sherlock, lynis',
          '  Web/DB/Pwd : nikto, sqlmap, gobuster, ffuf, hydra, hashid, base64',
          '  Wireless   : airmon-ng, aircrack-ng, macchanger, tshark',
          '  Exploit/RE : msfconsole, msfvenom, searchsploit <query>, xxd <file>, strings <file>, exiftool <file>',
          '  Launcher   : open <nmap|sniffer|exploit|forensics|hid|system|files|settings>, clear, lock',
        ]),
      };

    case 'pwd':
      return { nextState: baseState, lines: mkLines([baseState.cwd]) };

    case 'whoami':
      return { nextState: baseState, lines: mkLines([baseState.user]) };

    case 'date':
      return { nextState: baseState, lines: mkLines([new Date().toUTCString()]) };

    case 'uptime':
      return {
        nextState: baseState,
        lines: mkLines([' 02:14:08 up 4 days,  7:22,  1 user,  load average: 0.42, 0.38, 0.31']),
      };

    case 'id':
      return {
        nextState: baseState,
        lines: mkLines([
          `uid=1000(${baseState.user}) gid=1000(${baseState.user}) groups=1000(${baseState.user}),27(sudo),3003(inet),3004(net_raw)`,
        ]),
      };

    case 'uname': {
      const flag = args[0] ?? '-s';
      if (flag === '-a') {
        return {
          nextState: baseState,
          lines: mkLines([
            `Linux ${baseState.hostname} 6.6.30-nethunter-arm64 #1 SMP PREEMPT aarch64 GNU/Linux`,
          ]),
        };
      }
      return { nextState: baseState, lines: mkLines(['Linux']) };
    }

    case 'neofetch':
      return {
        nextState: baseState,
        lines: mkLines([
          { text: "       ..............             kali@kali-spark40", tone: 'accent' },
          { text: "   ..,;:ccc,.                     ------------------", tone: 'accent' },
          "  ......'''''';lxO.               OS: Kali GNU/Linux Rolling (NetHunter) aarch64",
          ".....''''''''';lxO.               Host: TECNO Spark 40 (KL4 / Helio ARM64)",
          "...''''''''''';lxO.               Kernel: 6.6.30-nethunter-arm64",
          "     ...''''''';lxO.              Shell: zsh 5.9",
          "        ....''';lxO.              Resolution: 720x1600 (20:9 Spark Display)",
          "           ...';lxO.              DE: Kali Spark Mobile Launcher",
          `              ..';lxO.            Packages: ${baseState.installedPackages.length} (apt)`,
          { text: "                ..';lxO.          Chroot: /data/local/nhsystem/kali-arm64", tone: 'success' },
        ]),
      };

    case 'ls': {
      let showHidden = false;
      let longFormat = false;
      let targetArg = '.';
      for (const arg of args) {
        if (arg.startsWith('-')) {
          if (arg.includes('a')) showHidden = true;
          if (arg.includes('l')) longFormat = true;
        } else {
          targetArg = arg;
        }
      }
      const absTarget = resolvePath(baseState.cwd, targetArg);
      const node = getNodeAtPath(baseState.fs, absTarget);
      if (!node) {
        return {
          nextState: baseState,
          lines: mkLines([{ text: `ls: cannot access '${targetArg}': No such file or directory`, tone: 'error' }]),
        };
      }
      if (node.type === 'file') {
        return {
          nextState: baseState,
          lines: mkLines([
            longFormat
              ? `${node.permissions} 1 ${node.owner} ${node.owner} ${String(node.size).padStart(5)} ${node.updatedAt} ${node.name}`
              : node.name,
          ]),
        };
      }
      const entries = listDirEntries(baseState.fs, absTarget, showHidden) ?? [];
      if (entries.length === 0) return { nextState: baseState, lines: [] };
      if (!longFormat) {
        return {
          nextState: baseState,
          lines: mkLines([entries.map((e) => (e.type === 'dir' ? `${e.name}/` : e.name)).join('   ')]),
        };
      }
      return {
        nextState: baseState,
        lines: mkLines(
          entries.map((e) => ({
            text: `${e.permissions} 1 ${e.owner.padEnd(5)} ${String(e.size).padStart(5)} ${e.updatedAt} ${
              e.type === 'dir' ? `${e.name}/` : e.name
            }`,
            tone: e.type === 'dir' ? 'accent' : 'default',
          }))
        ),
      };
    }

    case 'cd': {
      const target = args[0] ?? '~';
      const absTarget = resolvePath(baseState.cwd, target);
      const node = getNodeAtPath(baseState.fs, absTarget);
      if (!node) {
        return {
          nextState: baseState,
          lines: mkLines([{ text: `cd: no such file or directory: ${target}`, tone: 'error' }]),
        };
      }
      if (node.type !== 'dir') {
        return {
          nextState: baseState,
          lines: mkLines([{ text: `cd: not a directory: ${target}`, tone: 'error' }]),
        };
      }
      return { nextState: { ...baseState, cwd: absTarget }, lines: [] };
    }

    case 'cat':
    case 'head':
    case 'tail': {
      const cleanArgs = args.filter((a) => !a.startsWith('-'));
      const target = cleanArgs[0];
      if (!target) {
        return { nextState: baseState, lines: mkLines([{ text: `${cmd}: missing file operand`, tone: 'error' }]) };
      }
      const absTarget = resolvePath(baseState.cwd, target);
      const node = getNodeAtPath(baseState.fs, absTarget);
      if (!node) {
        return {
          nextState: baseState,
          lines: mkLines([{ text: `${cmd}: ${target}: No such file or directory`, tone: 'error' }]),
        };
      }
      if (node.type === 'dir') {
        return {
          nextState: baseState,
          lines: mkLines([{ text: `${cmd}: ${target}: Is a directory`, tone: 'error' }]),
        };
      }
      const contentLines = (node.content ?? '').replace(/\n$/, '').split('\n');
      const sliced =
        cmd === 'head'
          ? contentLines.slice(0, 10)
          : cmd === 'tail'
          ? contentLines.slice(-10)
          : contentLines;
      return { nextState: baseState, lines: mkLines(sliced) };
    }

    case 'grep': {
      const term = args[0];
      const fileArg = args[1];
      if (!term || !fileArg) {
        return { nextState: baseState, lines: mkLines([{ text: 'Usage: grep <pattern> <file>', tone: 'error' }]) };
      }
      const absTarget = resolvePath(baseState.cwd, fileArg);
      const node = getNodeAtPath(baseState.fs, absTarget);
      if (!node || node.type !== 'file') {
        return { nextState: baseState, lines: mkLines([{ text: `grep: ${fileArg}: No such file`, tone: 'error' }]) };
      }
      const hits = (node.content ?? '')
        .split('\n')
        .filter((l) => l.toLowerCase().includes(term.toLowerCase()));
      return { nextState: baseState, lines: mkLines(hits) };
    }

    case 'wc': {
      const target = args.find((a) => !a.startsWith('-'));
      if (!target) {
        return { nextState: baseState, lines: mkLines([{ text: 'Usage: wc [-l] <file>', tone: 'error' }]) };
      }
      const node = getNodeAtPath(baseState.fs, resolvePath(baseState.cwd, target));
      if (!node || node.type !== 'file') {
        return { nextState: baseState, lines: mkLines([{ text: `wc: ${target}: No such file`, tone: 'error' }]) };
      }
      const txt = node.content ?? '';
      const lineCount = txt ? txt.replace(/\n$/, '').split('\n').length : 0;
      const wordCount = txt.trim() ? txt.trim().split(/\s+/).length : 0;
      return {
        nextState: baseState,
        lines: mkLines([`  ${lineCount}  ${wordCount}  ${txt.length} ${target}`]),
      };
    }

    case 'xxd':
    case 'strings':
    case 'exiftool':
    case 'binwalk': {
      const target = args.find((a) => !a.startsWith('-'));
      if (!target) {
        return { nextState: baseState, lines: mkLines([{ text: `Usage: ${cmd} <file>`, tone: 'error' }]) };
      }
      const node = getNodeAtPath(baseState.fs, resolvePath(baseState.cwd, target));
      if (!node || node.type !== 'file') {
        return { nextState: baseState, lines: mkLines([{ text: `${cmd}: ${target}: No such file`, tone: 'error' }]) };
      }
      const content = node.content ?? '';
      if (cmd === 'xxd') {
        return { nextState: baseState, lines: mkLines(toHexDump(content)) };
      }
      if (cmd === 'strings') {
        return { nextState: baseState, lines: mkLines(extractStrings(content)) };
      }
      if (cmd === 'exiftool') {
        return {
          nextState: baseState,
          lines: mkLines([
            `File Name                       : ${node.name}`,
            `File Size                       : ${node.size} bytes`,
            `Permissions                     : ${node.permissions}`,
            `File Owner                      : ${node.owner}`,
            `MIME Type                       : text/plain; charset=utf-8`,
          ]),
        };
      }
      return {
        nextState: baseState,
        lines: mkLines([
          'DECIMAL       HEXADECIMAL     DESCRIPTION',
          '--------------------------------------------------------------------------------',
          `0             0x0             UTF-8 / Script payload (${node.size} bytes)`,
        ]),
      };
    }

    case 'echo':
      return { nextState: baseState, lines: mkLines([args.join(' ')]) };

    case 'touch': {
      const target = args[0];
      if (!target) {
        return { nextState: baseState, lines: mkLines([{ text: 'touch: missing file operand', tone: 'error' }]) };
      }
      const absTarget = resolvePath(baseState.cwd, target);
      if (getNodeAtPath(baseState.fs, absTarget)) return { nextState: baseState, lines: [] };
      const { nextRoot, error } = writeFileNode(baseState.fs, absTarget, '', baseState.user);
      if (error) return { nextState: baseState, lines: mkLines([{ text: `touch: ${error}`, tone: 'error' }]) };
      return { nextState: { ...baseState, fs: nextRoot }, lines: [] };
    }

    case 'mkdir': {
      const target = args[0];
      if (!target) {
        return { nextState: baseState, lines: mkLines([{ text: 'mkdir: missing operand', tone: 'error' }]) };
      }
      const absTarget = resolvePath(baseState.cwd, target);
      const { nextRoot, error } = makeDirNode(baseState.fs, absTarget, baseState.user);
      if (error) return { nextState: baseState, lines: mkLines([{ text: `mkdir: ${error}`, tone: 'error' }]) };
      return { nextState: { ...baseState, fs: nextRoot }, lines: [] };
    }

    case 'rm': {
      const cleanArgs = args.filter((a) => !a.startsWith('-'));
      const target = cleanArgs[0];
      if (!target) {
        return { nextState: baseState, lines: mkLines([{ text: 'rm: missing operand', tone: 'error' }]) };
      }
      const absTarget = resolvePath(baseState.cwd, target);
      const { nextRoot, error } = removeNode(baseState.fs, absTarget);
      if (error) return { nextState: baseState, lines: mkLines([{ text: `rm: ${error}`, tone: 'error' }]) };
      return { nextState: { ...baseState, fs: nextRoot }, lines: [] };
    }

    case 'history':
      return {
        nextState: baseState,
        lines: mkLines(baseState.history.map((h, i) => `  ${String(i + 1).padStart(3)}  ${h}`)),
      };

    case 'ifconfig':
    case 'ip': {
      const iface = baseState.monitorMode ? 'wlan0mon' : 'wlan0';
      return {
        nextState: baseState,
        lines: mkLines([
          'lo: flags=73<UP,LOOPBACK,RUNNING>  mtu 65536',
          '        inet 127.0.0.1  netmask 255.0.0.0',
          `${iface}: flags=4163<UP,BROADCAST,RUNNING,MULTICAST>  mtu 1500`,
          '        inet 192.168.1.42  netmask 255.255.255.0  broadcast 192.168.1.255',
          `        ether ${baseState.wlanMac}  txqueuelen 1000  (Ethernet)`,
          baseState.monitorMode
            ? { text: '        mode: Monitor (802.11 injection ready)', tone: 'success' }
            : { text: '        mode: Managed (Tecno Spark 40 Wi-Fi)', tone: 'muted' },
        ]),
      };
    }

    case 'ss':
    case 'netstat': {
      const activeSockets = baseState.services.filter((s) => s.running && s.port !== null);
      return {
        nextState: baseState,
        lines: mkLines([
          'Netid  State   Local Address:Port   Peer Address:Port  Process',
          ...activeSockets.map((s) => ({
            text: `${(s.protocol ?? 'tcp').padEnd(6)} LISTEN  0.0.0.0:${String(s.port).padEnd(13)} 0.0.0.0:*          users:(("${s.name}",pid=${s.pid}))`,
            tone: 'success' as const,
          })),
        ]),
      };
    }

    case 'service':
    case 'systemctl': {
      if (args.includes('--status-all') || args.length === 0) {
        return {
          nextState: baseState,
          lines: mkLines(
            baseState.services.map((s) => ({
              text: ` [ ${s.running ? '+' : '-'} ]  ${s.name.padEnd(16)} ${s.description}`,
              tone: s.running ? 'success' : 'muted',
            }))
          ),
        };
      }
      const svcName = cmd === 'systemctl' ? args[1] : args[0];
      const action = cmd === 'systemctl' ? args[0] : args[1];
      if (!svcName || !action) {
        return {
          nextState: baseState,
          lines: mkLines([{ text: `Usage: ${cmd} <service> <start|stop|status>`, tone: 'error' }]),
        };
      }
      if (action === 'status') {
        const svc = baseState.services.find((s) => s.name.toLowerCase() === svcName.toLowerCase());
        if (!svc) {
          return { nextState: baseState, lines: mkLines([{ text: `${svcName}: unrecognized service`, tone: 'error' }]) };
        }
        return {
          nextState: baseState,
          lines: mkLines([
            {
              text: `● ${svc.name}.service - ${svc.description} (${svc.running ? `active, pid ${svc.pid}` : 'inactive'})`,
              tone: svc.running ? 'success' : 'muted',
            },
          ]),
        };
      }
      if (action === 'start' || action === 'stop' || action === 'restart') {
        const running = action === 'start' || action === 'restart';
        const { next, found } = setServiceState(baseState.services, svcName, running);
        if (!found) {
          return { nextState: baseState, lines: mkLines([{ text: `${svcName}: unrecognized service`, tone: 'error' }]) };
        }
        return {
          nextState: { ...baseState, services: next },
          lines: mkLines([
            {
              text: `[${running ? '+' : '-'}] ${svcName} service ${running ? 'started' : 'stopped'}`,
              tone: running ? 'success' : 'warning',
            },
          ]),
        };
      }
      return {
        nextState: baseState,
        lines: mkLines([{ text: `Unknown action '${action}'. Use start, stop, or status.`, tone: 'error' }]),
      };
    }

    case 'ps':
      return {
        nextState: baseState,
        lines: mkLines([
          '  PID TTY          TIME CMD',
          '    1 ?        00:00:02 init',
          ...baseState.services
            .filter((s) => s.running && s.pid)
            .map((s) => `  ${String(s.pid).padStart(3)} ?        00:00:01 ${s.name}`),
          '  409 pts/0    00:00:00 zsh',
        ]),
      };

    case 'htop':
    case 'top':
      return {
        nextState: baseState,
        lines: mkLines([
          { text: 'Tecno Spark 40 (8-Core ARM64) · Mem: 2.84G / 7.68G · Swap: 180M / 4.00G', tone: 'accent' },
          '  PID USER      PRI  NI  VIRT   RES   S CPU% MEM% Command',
          ...baseState.services
            .filter((s) => s.running && s.pid)
            .map(
              (s) =>
                `  ${String(s.pid).padStart(3)} root       20   0 94.2M 18.4M S  0.3  0.2 ${s.name}`
            ),
          "Tip: Run 'open system' for live interactive htop, daemon toggles & APT manager.",
        ]),
      };

    case 'df':
      return {
        nextState: baseState,
        lines: mkLines([
          'Filesystem      Size  Used Avail Use% Mounted on',
          '/dev/block/dm-0 112G   34G   78G  31% /',
          'tmpfs           3.8G  1.2M  3.8G   1% /dev',
          'nethunter-arm64  24G  8.6G   15G  36% /data/local/nhsystem/kali-arm64',
        ]),
      };

    case 'free':
      return {
        nextState: baseState,
        lines: mkLines([
          '               total        used        free      shared  buff/cache   available',
          'Mem:            7680        2840        2120         128        2720        4510',
          'Swap:           4096         180        3916',
        ]),
      };

    case 'apt': {
      const sub = args[0] ?? 'list';
      if (sub === 'update') {
        return {
          nextState: baseState,
          lines: mkLines([
            'Get:1 http://http.kali.org/kali kali-rolling InRelease [41.5 kB]',
            'Get:2 http://http.kali.org/kali kali-rolling/main arm64 Packages [19.4 MB]',
            { text: 'Reading package lists... Done. All packages are up to date.', tone: 'success' },
          ]),
        };
      }
      if (sub === 'install') {
        const pkg = args[1];
        if (!pkg) {
          return { nextState: baseState, lines: mkLines([{ text: 'Usage: apt install <package>', tone: 'error' }]) };
        }
        if (baseState.installedPackages.includes(pkg)) {
          return { nextState: baseState, lines: mkLines([`${pkg} is already the newest version.`]) };
        }
        return {
          nextState: { ...baseState, installedPackages: [...baseState.installedPackages, pkg] },
          lines: mkLines([
            `Selecting previously unselected package ${pkg}.`,
            `Unpacking ${pkg} (arm64) ...`,
            { text: `Setting up ${pkg} ... Done.`, tone: 'success' },
          ]),
        };
      }
      if (sub === 'remove') {
        const pkg = args[1];
        if (!pkg) {
          return { nextState: baseState, lines: mkLines([{ text: 'Usage: apt remove <package>', tone: 'error' }]) };
        }
        return {
          nextState: {
            ...baseState,
            installedPackages: baseState.installedPackages.filter((p) => p !== pkg),
          },
          lines: mkLines([{ text: `Removed ${pkg} from Kali NetHunter chroot.`, tone: 'warning' }]),
        };
      }
      if (sub === 'search') {
        const term = (args[1] ?? '').toLowerCase();
        const matches = KALI_TOOLS.filter(
          (t) =>
            !term ||
            t.packageName.toLowerCase().includes(term) ||
            t.binary.toLowerCase().includes(term) ||
            t.summary.toLowerCase().includes(term)
        );
        if (matches.length === 0) {
          return { nextState: baseState, lines: mkLines(['No matching packages found.']) };
        }
        return {
          nextState: baseState,
          lines: mkLines(
            matches.slice(0, 14).map((t) => {
              const inst = baseState.installedPackages.includes(t.packageName);
              return `${t.packageName}/kali-rolling ${t.version} arm64 [${inst ? 'installed' : 'available'}] — ${t.summary}`;
            })
          ),
        };
      }
      return {
        nextState: baseState,
        lines: mkLines(
          baseState.installedPackages.slice(0, 18).map((p) => `${p}/kali-rolling,now arm64 [installed]`)
        ),
      };
    }

    case 'nmap':
    case 'masscan': {
      const target = args.find((a) => !a.startsWith('-')) ?? '192.168.1.1';
      const profile = args.includes('-A')
        ? 'aggressive'
        : args.includes('-sS')
        ? 'stealth'
        : 'service';
      const scan = runNmapScan(target, profile);
      return {
        nextState: baseState,
        lines: mkLines([
          { text: `Starting ${cmd === 'masscan' ? 'Masscan 1.3.2' : 'Nmap 7.95'} — ${scan.target}`, tone: 'accent' },
          `Scan report for ${scan.target} (${scan.resolvedIp})`,
          `Host is up (${scan.latencyMs}ms latency).`,
          'PORT      STATE  SERVICE      VERSION',
          ...scan.ports.map((p) => ({
            text: `${String(p.port + '/' + p.protocol).padEnd(9)} ${p.state.padEnd(6)} ${p.service.padEnd(12)} ${p.version}`,
            tone: p.state === 'open' ? ('success' as const) : ('muted' as const),
          })),
          `Scan complete: 1 host up in ${scan.durationSec}s`,
        ]),
      };
    }

    case 'whois': {
      const domain = args[0] ?? 'kali.org';
      const rec = runWhoisLookup(domain);
      return {
        nextState: baseState,
        lines: mkLines([
          { text: `WHOIS Query: ${rec.domain}`, tone: 'accent' },
          `Registrar: ${rec.registrar}`,
          `Organization: ${rec.organization}`,
          `Created: ${rec.created} | Expires: ${rec.expires}`,
          `Name Servers: ${rec.nameServers.join(', ')}`,
          `Status: ${rec.status}`,
        ]),
      };
    }

    case 'dig': {
      const domain = args.find((a) => !a.startsWith('+') && !a.startsWith('@') && a.includes('.')) ?? 'kali.org';
      const records = runDnsRecon(domain);
      return {
        nextState: baseState,
        lines: mkLines([
          { text: `; <<>> DiG 9.20.4 <<>> ${domain}`, tone: 'accent' },
          ';; ANSWER SECTION:',
          ...records.map((r) => `${r.name.padEnd(20)} ${String(r.ttl).padEnd(6)} IN  ${r.type.padEnd(6)} ${r.value}`),
        ]),
      };
    }

    case 'ping': {
      const target = args.find((a) => !a.startsWith('-')) ?? '192.168.1.1';
      return {
        nextState: baseState,
        lines: mkLines([
          `PING ${target} (${target}) 56(84) bytes of data.`,
          `64 bytes from ${target}: icmp_seq=1 ttl=64 time=1.84 ms`,
          `64 bytes from ${target}: icmp_seq=2 ttl=64 time=1.62 ms`,
          `64 bytes from ${target}: icmp_seq=3 ttl=64 time=1.71 ms`,
          `--- ${target} ping statistics ---`,
          { text: '3 packets transmitted, 3 received, 0% packet loss, rtt avg 1.72 ms', tone: 'success' },
        ]),
      };
    }

    case 'theHarvester': {
      const domain = args[args.indexOf('-d') + 1] ?? 'kali.org';
      return {
        nextState: baseState,
        lines: mkLines([
          { text: `[*] theHarvester 4.6.0 — OSINT Target: ${domain}`, tone: 'accent' },
          `[*] Hosts found (3):`,
          `    www.${domain}`,
          `    mail.${domain}`,
          `    git.${domain}`,
          `[*] Emails found (1): security@${domain}`,
        ]),
      };
    }

    case 'sherlock': {
      const user = args[0] ?? 'kali_researcher';
      return {
        nextState: baseState,
        lines: mkLines([
          { text: `[*] Checking username ${user} across public developer & security sites...`, tone: 'accent' },
          { text: `[+] GitHub: https://github.com/${user}`, tone: 'success' },
          { text: `[+] GitLab: https://gitlab.com/${user}`, tone: 'success' },
          { text: `[+] Keybase: https://keybase.io/${user}`, tone: 'success' },
        ]),
      };
    }

    case 'lynis':
      return {
        nextState: baseState,
        lines: mkLines([
          { text: '[+] Lynis 3.1.1 — Tecno Spark 40 NetHunter Audit', tone: 'accent' },
          '  - Kernel hardening (arm64)          [ OK ]',
          '  - SSH daemon configuration          [ OK ]',
          '  - File permissions (/home/kali)     [ OK ]',
          { text: '  Hardening index : 78 [###############     ]', tone: 'success' },
        ]),
      };

    case 'tshark': {
      const packets = generatePacketCapture(baseState.monitorMode ? 'wlan0mon' : 'wlan0', 'all');
      return {
        nextState: baseState,
        lines: mkLines([
          { text: `Capturing on '${baseState.monitorMode ? 'wlan0mon' : 'wlan0'}'`, tone: 'accent' },
          ...packets.map(
            (p) =>
              `  ${String(p.no).padStart(2)} ${p.time} ${p.src.padEnd(15)} → ${p.dst.padEnd(15)} ${p.protocol.padEnd(7)} ${p.length} ${p.info}`
          ),
        ]),
      };
    }

    case 'hashid': {
      const val = args.find((a) => !a.startsWith('-'));
      if (!val) {
        return { nextState: baseState, lines: mkLines([{ text: 'Usage: hashid <hash_string>', tone: 'error' }]) };
      }
      const matches = identifyHash(val);
      return {
        nextState: baseState,
        lines: mkLines([
          `Analyzing '${val}'`,
          ...matches.map((m) => ({ text: `[+] ${m.algorithm} (${m.confidence})`, tone: 'success' as const })),
        ]),
      };
    }

    case 'base64': {
      const decode = args.includes('-d') || args.includes('--decode');
      const payload = args.filter((a) => !a.startsWith('-')).join(' ');
      if (!payload) {
        return { nextState: baseState, lines: mkLines([{ text: 'Usage: base64 [-d] <text>', tone: 'error' }]) };
      }
      try {
        const out = decode ? atob(payload) : btoa(payload);
        return { nextState: baseState, lines: mkLines([out]) };
      } catch {
        return { nextState: baseState, lines: mkLines([{ text: 'base64: invalid input', tone: 'error' }]) };
      }
    }

    case 'airmon-ng': {
      const action = args[0];
      if (action === 'start') {
        return {
          nextState: { ...baseState, monitorMode: true },
          lines: mkLines([
            'PHY     Interface       Driver          Chipset',
            'phy0    wlan0           mt76_connac     MediaTek Helio Wi-Fi',
            { text: '        (mac80211 monitor mode vif enabled on [phy0]wlan0mon)', tone: 'success' },
          ]),
        };
      }
      if (action === 'stop') {
        return {
          nextState: { ...baseState, monitorMode: false },
          lines: mkLines([
            { text: '        (mac80211 monitor mode vif disabled for [phy0]wlan0mon)', tone: 'accent' },
            '        (mac80211 station mode vif enabled on [phy0]wlan0)',
          ]),
        };
      }
      return {
        nextState: baseState,
        lines: mkLines([
          'PHY     Interface       Driver          Chipset',
          `phy0    ${baseState.monitorMode ? 'wlan0mon' : 'wlan0'}          mt76_connac     MediaTek Helio Wi-Fi`,
        ]),
      };
    }

    case 'macchanger': {
      if (args.includes('-r')) {
        const bytes = ['02', '1a', '2b', '3c', '4d', '5e'].map((_, idx) =>
          idx === 0
            ? '02'
            : Math.floor(((baseState.history.length * 37 + idx * 73) % 240) + 10)
                .toString(16)
                .padStart(2, '0')
        );
        const newMac = bytes.join(':');
        return {
          nextState: { ...baseState, wlanMac: newMac },
          lines: mkLines([
            `Current MAC:   ${baseState.wlanMac} (MediaTek)`,
            { text: `New MAC:       ${newMac} (Randomized)`, tone: 'success' },
          ]),
        };
      }
      return {
        nextState: baseState,
        lines: mkLines([`Current MAC:   ${baseState.wlanMac} (Tecno Spark 40 wlan0)`]),
      };
    }

    case 'searchsploit': {
      const q = args.join(' ');
      const hits = searchExploits(q);
      return {
        nextState: baseState,
        lines: mkLines(
          hits.length > 0
            ? [
                { text: 'Exploit Title                                                   | Path', tone: 'accent' },
                ...hits.map((h) => `${(`${h.cve} ${h.title}`).slice(0, 62).padEnd(63)} | ${h.path}`),
              ]
            : ['Exploits: No Results']
        ),
      };
    }

    case 'msfconsole': {
      const pgRunning = baseState.services.find((s) => s.name === 'postgresql')?.running;
      return {
        nextState: baseState,
        lines: mkLines([
          { text: '=[ metasploit v6.4.49-dev                          ]', tone: 'accent' },
          '+ -- --=[ 2480 exploits - 1272 auxiliary - 430 post     ]',
          '+ -- --=[ 1471 payloads - 49 encoders - 11 nops         ]',
          pgRunning
            ? { text: 'Metasploit DB connected (postgresql:5432).', tone: 'success' }
            : { text: 'DB not connected. Run: service postgresql start', tone: 'warning' },
          "Tip: Run 'open exploit' for MSFvenom payload builder & Exploit-DB browser.",
        ]),
      };
    }

    case 'msfvenom':
      return {
        nextState: baseState,
        lines: mkLines([
          { text: `[*] Generating payload: ${args.join(' ') || 'default aarch64/meterpreter'}`, tone: 'accent' },
          '[*] No platform was selected, choosing Msf::Module::Platform::Linux from payload',
          { text: '[+] Saved payload artifact. Open Exploit & MSF suite for interactive builder.', tone: 'success' },
        ]),
      };

    case 'nikto':
    case 'sqlmap':
    case 'gobuster':
    case 'ffuf':
    case 'hydra':
    case 'aircrack-ng':
    case 'zaproxy':
    case 'yara':
    case 'clamscan':
    case 'jadx':
    case 'adb':
    case 'apktool': {
      const tipTarget =
        cmd === 'hydra'
          ? 'hydra'
          : cmd === 'aircrack-ng'
          ? 'wireless'
          : cmd === 'yara' || cmd === 'clamscan' || cmd === 'jadx'
          ? 'malware'
          : cmd === 'adb' || cmd === 'apktool'
          ? 'android'
          : 'web';
      return {
        nextState: baseState,
        lines: mkLines([
          { text: `[*] Profile queued: ${cmd} ${args.join(' ')}`.trim(), tone: 'accent' },
          `[*] Sandbox note: Live host execution runs inside Termux or NetHunter on device.`,
          {
            text: `Tip: Run 'open ${tipTarget}' for the interactive ${cmd} workbench & compatibility guide.`,
            tone: 'muted',
          },
        ]),
      };
    }

    default:
      return {
        nextState: baseState,
        lines: mkLines([{ text: `zsh: command not found: ${cmd}. Type 'help' for available commands.`, tone: 'error' }]),
      };
  }
}
