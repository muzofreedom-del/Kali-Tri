import test from 'node:test';
import assert from 'node:assert/strict';
import { filterTools, getCategoryCounts, KALI_TOOLS } from './kaliCatalog';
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

test('kaliCatalog includes full 40+ Kali toolset across all 12 categories', () => {
  assert.ok(KALI_TOOLS.length >= 40);
  const all = filterTools(KALI_TOOLS, '', 'All');
  assert.equal(all.length, KALI_TOOLS.length);

  const forensics = filterTools(KALI_TOOLS, '', 'Forensics');
  assert.ok(forensics.length >= 3);

  const exploit = filterTools(KALI_TOOLS, 'msf', 'Exploitation Tools');
  assert.ok(exploit.length >= 2);

  const counts = getCategoryCounts(KALI_TOOLS);
  assert.equal(counts.All, KALI_TOOLS.length);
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
