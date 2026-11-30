import test from 'node:test';
import assert from 'node:assert/strict';
import {
  evaluateToolAvailability,
  filterTools,
  filterToolsByDomain,
  getCategoryCounts,
  getDomainCounts,
  KALI_TOOLS,
} from './kaliCatalog';
import {
  createInitialFs,
  getNodeAtPath,
  listDirEntries,
  makeDirNode,
  removeNode,
  resolvePath,
  writeFileNode,
} from './virtualFs';
import { autocompleteCommand, executeCommand, ShellState } from './kaliShell';
import {
  buildNmapCommand,
  calculatePasswordEntropy,
  identifyHash,
  runDnsRecon,
  runNmapScan,
  transformEncoding,
} from './toolRunners';
import {
  buildHandlerRcScript,
  buildMsfvenomCommand,
  createInitialServices,
  extractStrings,
  generatePacketCapture,
  searchExploits,
  setServiceState,
  toHexDump,
  validateDuckyScript,
} from './kaliSystem';
import {
  createInitialEnvironmentStatus,
  validateCompanionUrl,
} from './androidEnvironment';
import {
  analyzeAndroidPermissions,
  assessCommandSafety,
  buildKexLaunchCommand,
  LEARNING_MODULES,
  runStaticYaraScan,
} from './workstationTools';

test('kaliCatalog includes 45+ tools across all 7 workstation domains with real metadata', () => {
  assert.ok(KALI_TOOLS.length >= 45);
  const all = filterTools(KALI_TOOLS, '', 'All');
  assert.equal(all.length, KALI_TOOLS.length);

  const malware = filterToolsByDomain(KALI_TOOLS, '', 'Malware');
  assert.ok(malware.some((t) => t.binary === 'yara'));
  assert.ok(malware.some((t) => t.binary === 'clamscan'));
  assert.ok(malware.some((t) => t.binary === 'jadx'));

  const android = filterToolsByDomain(KALI_TOOLS, '', 'Android');
  assert.ok(android.some((t) => t.binary === 'adb'));
  assert.ok(android.some((t) => t.binary === 'apktool'));

  const counts = getCategoryCounts(KALI_TOOLS);
  assert.equal(counts.All, KALI_TOOLS.length);

  const domainCounts = getDomainCounts(KALI_TOOLS);
  assert.ok(domainCounts.Network >= 8);
  assert.ok(domainCounts.Web >= 5);
  assert.ok(domainCounts.Wireless >= 5);
  assert.ok(domainCounts.Password >= 4);
  assert.ok(domainCounts.Forensics >= 3);
  assert.ok(domainCounts.Malware >= 5);
  assert.ok(domainCounts.Android >= 4);
});

test('androidEnvironment refuses fake statuses in browser mode and validates loopback URLs', () => {
  const env = createInitialEnvironmentStatus();
  assert.equal(env.runtimeMode, 'browser-pwa');
  assert.equal(env.rootStatus, 'unverified-browser');
  assert.equal(env.kexServer.state, 'unverified');
  assert.equal(env.packages.termux, 'unverified');
  assert.equal(env.packages.nethunter, 'unverified');

  const yaraTool = KALI_TOOLS.find((t) => t.id === 'yara')!;
  assert.equal(evaluateToolAvailability(yaraTool, env).status, 'Built-in Ready');

  const nmapTool = KALI_TOOLS.find((t) => t.id === 'nmap')!;
  assert.equal(evaluateToolAvailability(nmapTool, env).status, 'Unverified (Web Preview)');

  assert.equal(validateCompanionUrl('http://127.0.0.1:8742').ok, true);
  assert.equal(validateCompanionUrl('https://evil.example.com/exec').ok, false);
});

test('workstationTools perform YARA static triage, Android permission auditing, KeX builds, and command safety checks', () => {
  const yaraRes = runStaticYaraScan(
    'Dropper.smali',
    'DexClassLoader loader = new DexClassLoader(); Runtime.getRuntime().exec("/system/bin/sh"); http://198.51.100.5/c2'
  );
  assert.equal(yaraRes.riskVerdict, 'High-Risk Indicators');
  assert.ok(yaraRes.findings.some((f) => f.ruleName === 'Android_Dynamic_Dex_Load'));
  assert.ok(yaraRes.findings.some((f) => f.ruleName === 'Android_Runtime_Shell_Exec'));

  const permAudit = analyzeAndroidPermissions(
    '<uses-permission android:name="android.permission.READ_SMS" /><uses-permission android:name="android.permission.INTERNET" /><uses-permission android:name="android.permission.SYSTEM_ALERT_WINDOW" /><uses-permission android:name="android.permission.REQUEST_INSTALL_PACKAGES" />'
  );
  assert.equal(permAudit.totalPermissions, 4);
  assert.ok(permAudit.criticalCount >= 2);
  assert.ok(permAudit.toxicCombos.length >= 2);

  const kexCmd = buildKexLaunchCommand({
    mode: 'rootless-vnc',
    geometry: '1600x720',
    dpi: 120,
    localhostOnly: true,
  });
  assert.equal(kexCmd, 'vncserver :1 -geometry 1600x720 -dpi 120 -depth 24 -localhost yes');

  assert.equal(assessCommandSafety('uname -a; rm -rf /', 'termux').allowed, false);
  assert.equal(assessCommandSafety('rm -rf ~/loot', 'kali').allowed, false);
  assert.equal(assessCommandSafety('pkg install nmap', 'termux').requiresConfirmation, true);
  assert.equal(assessCommandSafety('uname -a', 'kali').riskLabel, 'Safe Read-Only');

  const domainsCovered = new Set(LEARNING_MODULES.map((m) => m.domain));
  assert.equal(domainsCovered.size, 7);
});

test('virtualFs resolves relative paths, creates directories, writes and removes files', () => {
  const fs = createInitialFs();
  assert.equal(resolvePath('/home/kali', '~/scripts'), '/home/kali/scripts');
  assert.equal(resolvePath('/home/kali/scripts', '..'), '/home/kali');

  const entries = listDirEntries(fs, '/home/kali');
  assert.ok(entries && entries.some((e) => e.name === 'scripts'));

  const { nextRoot: withDir } = makeDirNode(fs, '/home/kali/targets');
  assert.equal(getNodeAtPath(withDir, '/home/kali/targets')?.type, 'dir');

  const { nextRoot: withFile } = writeFileNode(withDir, '/home/kali/targets/scope.txt', '10.0.0.1\n');
  assert.equal(getNodeAtPath(withFile, '/home/kali/targets/scope.txt')?.content, '10.0.0.1\n');

  const { nextRoot: removed } = removeNode(withFile, '/home/kali/targets/scope.txt');
  assert.equal(getNodeAtPath(removed, '/home/kali/targets/scope.txt'), null);
});

test('kaliShell supports pipes, services, ss, apt install/remove, and security commands', () => {
  const initial: ShellState = {
    cwd: '/home/kali',
    user: 'kali',
    hostname: 'kali-spark40',
    fs: createInitialFs(),
    history: [],
    monitorMode: false,
    wlanMac: '02:a1:b2:c3:d4:e5',
    services: createInitialServices(),
    installedPackages: ['nmap', 'hydra'],
  };

  const pipeRes = executeCommand(initial, 'cat notes.txt | grep wlan0');
  assert.equal(pipeRes.lines.length, 1);
  assert.ok(pipeRes.lines[0].text.includes('wlan0'));

  const svcStart = executeCommand(initial, 'service tor start');
  assert.equal(svcStart.nextState.services.find((s) => s.name === 'tor')?.running, true);

  const ssRes = executeCommand(svcStart.nextState, 'ss -tulnp');
  assert.ok(ssRes.lines.some((l) => l.text.includes('9050')));

  const aptInst = executeCommand(svcStart.nextState, 'apt install ghidra');
  assert.ok(aptInst.nextState.installedPackages.includes('ghidra'));

  const aptRem = executeCommand(aptInst.nextState, 'apt remove ghidra');
  assert.ok(!aptRem.nextState.installedPackages.includes('ghidra'));

  const ac = autocompleteCommand('searchsp', initial);
  assert.equal(ac.completed, 'searchsploit ');
});

test('toolRunners and kaliSystem handle nmap, hashid, exploits, packets, hex, and duckyscript', () => {
  assert.equal(buildNmapCommand('192.168.1.50', 'service', '22,80'), 'nmap -sV -T4 -p 22,80 192.168.1.50');
  const scan = runNmapScan('192.168.1.1', 'service');
  assert.equal(scan.resolvedIp, '192.168.1.1');

  assert.equal(identifyHash('5d41402abc4b2a76b9719d911017c592')[0]?.algorithm, 'MD5');
  assert.equal(transformEncoding(transformEncoding('kali', 'base64-enc').output, 'base64-dec').output, 'kali');
  assert.ok(calculatePasswordEntropy('Spark40!Kali#99').bits > calculatePasswordEntropy('1234').bits);
  assert.ok(runDnsRecon('kali.org').some((r) => r.type === 'A'));

  assert.ok(searchExploits('OpenSSH').length >= 1);
  const cmd = buildMsfvenomCommand({
    payload: 'android/meterpreter/reverse_tcp',
    lhost: '192.168.1.42',
    lport: '4444',
    format: 'apk',
    outFile: 'lab.apk',
  });
  assert.ok(cmd.includes('msfvenom -p android/meterpreter/reverse_tcp'));
  assert.ok(buildHandlerRcScript('android/meterpreter/reverse_tcp', '192.168.1.42', '4444').includes('exploit -j -z'));

  assert.ok(generatePacketCapture('wlan0', 'dns').every((p) => p.protocol === 'DNS'));
  assert.ok(toHexDump('kali')[0]?.includes('6b 61 6c 69'));
  assert.ok(extractStrings('abc\x00hello_kali').includes('hello_kali'));

  const duckyOk = validateDuckyScript('DELAY 500\nSTRING id\nENTER');
  assert.equal(duckyOk.valid, true);
  const duckyBad = validateDuckyScript('FOOBAR 123');
  assert.equal(duckyBad.valid, false);

  const { next, found } = setServiceState(createInitialServices(), 'apache2', true);
  assert.equal(found, true);
  assert.equal(next.find((s) => s.name === 'apache2')?.running, true);
});
