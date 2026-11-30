import React, { useMemo, useState } from 'react';
import { Play, Save, Search, Terminal, CheckCircle2, AlertTriangle } from 'lucide-react';
import { FsNode, getNodeAtPath } from '../core/virtualFs';
import {
  buildHandlerRcScript,
  buildMsfvenomCommand,
  CapturedPacket,
  detectFileSignature,
  DUCKY_PRESETS,
  extractStrings,
  generatePacketCapture,
  searchExploits,
  toHexDump,
  validateDuckyScript,
} from '../core/kaliSystem';

export const PacketSnifferTab: React.FC<{
  monitorMode: boolean;
  onSaveLoot: (filename: string, content: string) => void;
  onRunInTerminal: (cmd: string) => void;
}> = ({ monitorMode, onSaveLoot, onRunInTerminal }) => {
  const [iface, setIface] = useState(monitorMode ? 'wlan0mon' : 'wlan0');
  const [filter, setFilter] = useState('all');
  const [packets, setPackets] = useState<CapturedPacket[]>(() =>
    generatePacketCapture(monitorMode ? 'wlan0mon' : 'wlan0', 'all')
  );
  const [selectedNo, setSelectedNo] = useState<number>(1);
  const [savedFlag, setSavedFlag] = useState(false);

  const selectedPacket = packets.find((p) => p.no === selectedNo) ?? packets[0] ?? null;

  const handleCapture = (e: React.FormEvent) => {
    e.preventDefault();
    const res = generatePacketCapture(iface, filter);
    setPackets(res);
    if (res[0]) setSelectedNo(res[0].no);
  };

  const handleExport = () => {
    const summary = packets
      .map((p) => `${p.no}\t${p.time}\t${p.src}\t${p.dst}\t${p.protocol}\t${p.info}`)
      .join('\n');
    onSaveLoot('capture_summary.txt', `# TShark capture on ${iface}\n${summary}\n`);
    setSavedFlag(true);
    window.setTimeout(() => setSavedFlag(false), 1800);
  };

  return (
    <div className="space-y-5">
      <form
        onSubmit={handleCapture}
        className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#131B26] p-4 sm:p-5 flex flex-col sm:flex-row sm:items-end gap-3"
      >
        <div className="sm:w-44">
          <label htmlFor="sniff-iface" className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1.5">
            Interface
          </label>
          <select
            id="sniff-iface"
            value={iface}
            onChange={(e) => setIface(e.target.value)}
            className="w-full min-h-[44px] px-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#0B0F17] font-mono text-sm text-slate-900 dark:text-slate-100"
          >
            <option value="wlan0">wlan0</option>
            <option value="wlan0mon">wlan0mon</option>
            <option value="rmnet_data0">rmnet_data0 (4G)</option>
            <option value="lo">lo (loopback)</option>
          </select>
        </div>
        <div className="flex-1">
          <label htmlFor="sniff-filter" className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1.5">
            Display Filter (tcp, dns, http, arp, tls, all)
          </label>
          <input
            id="sniff-filter"
            type="text"
            value={filter}
            onChange={(e) => setFilter(e.target.value)}
            className="w-full min-h-[44px] px-3.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#0B0F17] font-mono text-sm text-slate-900 dark:text-slate-100"
          />
        </div>
        <button
          type="button"
          onClick={() => onRunInTerminal(`tshark -i ${iface}`)}
          className="min-h-[44px] px-3.5 rounded-xl border border-slate-300 dark:border-slate-700 text-xs font-medium text-slate-700 dark:text-slate-200 inline-flex items-center justify-center gap-1.5 cursor-pointer"
        >
          <Terminal className="w-3.5 h-3.5" />
          <span>TShark CLI</span>
        </button>
        <button
          type="submit"
          className="min-h-[44px] px-5 rounded-xl bg-[#2E86DE] hover:bg-[#2573C2] text-white text-xs font-medium inline-flex items-center justify-center gap-1.5 cursor-pointer"
        >
          <Play className="w-3.5 h-3.5" />
          <span>Capture</span>
        </button>
      </form>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        <div className="lg:col-span-7 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#131B26] overflow-hidden">
          <div className="px-4 py-3 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between">
            <span className="text-xs font-semibold text-slate-900 dark:text-white">
              Captured Frames ({packets.length})
            </span>
            <button
              type="button"
              onClick={handleExport}
              className="min-h-[38px] px-3 rounded-lg bg-slate-100 dark:bg-slate-800 text-xs font-medium text-slate-700 dark:text-slate-200 inline-flex items-center gap-1.5 cursor-pointer"
            >
              <Save className="w-3.5 h-3.5" />
              <span>{savedFlag ? 'Saved to ~/loot' : 'Save to Loot'}</span>
            </button>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-50 dark:bg-[#0F1520] text-slate-500 border-b border-slate-200 dark:border-slate-800">
                <tr>
                  <th className="py-2 px-3 font-medium">No.</th>
                  <th className="py-2 px-3 font-medium">Source</th>
                  <th className="py-2 px-3 font-medium">Destination</th>
                  <th className="py-2 px-3 font-medium">Proto</th>
                  <th className="py-2 px-3 font-medium">Info</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800/80 font-mono">
                {packets.map((pkt) => (
                  <tr
                    key={pkt.no}
                    onClick={() => setSelectedNo(pkt.no)}
                    className={`cursor-pointer transition-colors ${
                      selectedPacket?.no === pkt.no
                        ? 'bg-[#2E86DE]/15'
                        : 'hover:bg-slate-50 dark:hover:bg-slate-800/40'
                    }`}
                  >
                    <td className="py-2 px-3 tabular-nums">{pkt.no}</td>
                    <td className="py-2 px-3">{pkt.src}</td>
                    <td className="py-2 px-3">{pkt.dst}</td>
                    <td className="py-2 px-3 font-semibold text-[#2E86DE]">{pkt.protocol}</td>
                    <td className="py-2 px-3 truncate max-w-[200px]">{pkt.info}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        <div className="lg:col-span-5 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#131B26] p-4 space-y-3">
          <h2 className="text-xs font-semibold text-slate-900 dark:text-white">
            Packet Layer Dissection
          </h2>
          {selectedPacket ? (
            <div className="space-y-2.5">
              {selectedPacket.layers.map((layer) => (
                <div
                  key={layer.name}
                  className="p-3 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-[#0B0F17]"
                >
                  <div className="text-xs font-semibold text-[#2E86DE]">{layer.name}</div>
                  <div className="mt-0.5 font-mono text-xs text-slate-700 dark:text-slate-300">
                    {layer.detail}
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <p className="text-xs text-slate-500">No packets matched filter.</p>
          )}
        </div>
      </div>
    </div>
  );
};

export const ExploitMsfTab: React.FC<{
  onSaveScript: (filename: string, content: string) => void;
  onRunInTerminal: (cmd: string) => void;
}> = ({ onSaveScript, onRunInTerminal }) => {
  const [subTab, setSubTab] = useState<'msfvenom' | 'searchsploit'>('msfvenom');
  const [payload, setPayload] = useState('android/meterpreter/reverse_tcp');
  const [lhost, setLhost] = useState('192.168.1.42');
  const [lport, setLport] = useState('4444');
  const [format, setFormat] = useState('apk');
  const [outFile, setOutFile] = useState('spark_lab.apk');
  const [savedRc, setSavedRc] = useState(false);

  const [edbQuery, setEdbQuery] = useState('');
  const [edbPlatform, setEdbPlatform] = useState('all');

  const msfCmd = buildMsfvenomCommand({ payload, lhost, lport, format, outFile });
  const handlerRc = buildHandlerRcScript(payload, lhost, lport);
  const exploits = useMemo(() => searchExploits(edbQuery, edbPlatform), [edbQuery, edbPlatform]);

  const handleSaveRc = () => {
    onSaveScript('handler.rc', handlerRc);
    setSavedRc(true);
    window.setTimeout(() => setSavedRc(false), 1800);
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap gap-2">
        <button
          type="button"
          onClick={() => setSubTab('msfvenom')}
          className={`min-h-[40px] px-4 rounded-xl text-xs font-medium cursor-pointer ${
            subTab === 'msfvenom'
              ? 'bg-[#2E86DE] text-white'
              : 'bg-white dark:bg-[#131B26] border border-slate-200 dark:border-slate-800 text-slate-700 dark:text-slate-300'
          }`}
        >
          MSFvenom &amp; Handler Builder
        </button>
        <button
          type="button"
          onClick={() => setSubTab('searchsploit')}
          className={`min-h-[40px] px-4 rounded-xl text-xs font-medium cursor-pointer ${
            subTab === 'searchsploit'
              ? 'bg-[#2E86DE] text-white'
              : 'bg-white dark:bg-[#131B26] border border-slate-200 dark:border-slate-800 text-slate-700 dark:text-slate-300'
          }`}
        >
          SearchSploit Exploit-DB ({exploits.length})
        </button>
      </div>

      {subTab === 'msfvenom' ? (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
          <div className="lg:col-span-7 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#131B26] p-4 sm:p-5 space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label htmlFor="msf-payload" className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1.5">
                  Payload Module
                </label>
                <select
                  id="msf-payload"
                  value={payload}
                  onChange={(e) => setPayload(e.target.value)}
                  className="w-full min-h-[44px] px-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#0B0F17] font-mono text-xs text-slate-900 dark:text-slate-100"
                >
                  <option value="android/meterpreter/reverse_tcp">android/meterpreter/reverse_tcp</option>
                  <option value="linux/aarch64/meterpreter/reverse_tcp">linux/aarch64/meterpreter/reverse_tcp</option>
                  <option value="windows/x64/meterpreter/reverse_tcp">windows/x64/meterpreter/reverse_tcp</option>
                  <option value="php/meterpreter_reverse_tcp">php/meterpreter_reverse_tcp</option>
                  <option value="python/meterpreter/reverse_tcp">python/meterpreter/reverse_tcp</option>
                </select>
              </div>
              <div>
                <label htmlFor="msf-format" className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1.5">
                  Output Format
                </label>
                <select
                  id="msf-format"
                  value={format}
                  onChange={(e) => setFormat(e.target.value)}
                  className="w-full min-h-[44px] px-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#0B0F17] font-mono text-sm text-slate-900 dark:text-slate-100"
                >
                  <option value="apk">apk (Android)</option>
                  <option value="elf">elf (Linux ARM64/x64)</option>
                  <option value="exe">exe (Windows)</option>
                  <option value="raw">raw (Shellcode)</option>
                  <option value="py">py (Python)</option>
                </select>
              </div>
              <div>
                <label htmlFor="msf-lhost" className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1.5">
                  LHOST
                </label>
                <input
                  id="msf-lhost"
                  type="text"
                  value={lhost}
                  onChange={(e) => setLhost(e.target.value)}
                  className="w-full min-h-[44px] px-3.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#0B0F17] font-mono text-sm text-slate-900 dark:text-slate-100"
                />
              </div>
              <div>
                <label htmlFor="msf-lport" className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1.5">
                  LPORT
                </label>
                <input
                  id="msf-lport"
                  type="text"
                  value={lport}
                  onChange={(e) => setLport(e.target.value)}
                  className="w-full min-h-[44px] px-3.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#0B0F17] font-mono text-sm text-slate-900 dark:text-slate-100"
                />
              </div>
            </div>
            <div>
              <label htmlFor="msf-out" className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1.5">
                Output Filename (~/loot/)
              </label>
              <input
                id="msf-out"
                type="text"
                value={outFile}
                onChange={(e) => setOutFile(e.target.value)}
                className="w-full min-h-[44px] px-3.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#0B0F17] font-mono text-sm text-slate-900 dark:text-slate-100"
              />
            </div>

            <div className="p-3.5 rounded-xl bg-slate-50 dark:bg-[#0B0F17] border border-slate-200 dark:border-slate-800 space-y-3">
              <code className="block font-mono text-xs text-slate-800 dark:text-emerald-400 break-all">
                {msfCmd}
              </code>
              <button
                type="button"
                onClick={() => onRunInTerminal(msfCmd)}
                className="min-h-[44px] px-4 rounded-xl bg-[#2E86DE] hover:bg-[#2573C2] text-white text-xs font-medium inline-flex items-center gap-1.5 cursor-pointer"
              >
                <Terminal className="w-3.5 h-3.5" />
                <span>Execute in Zsh</span>
              </button>
            </div>
          </div>

          <div className="lg:col-span-5 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#131B26] p-4 sm:p-5 flex flex-col justify-between gap-4">
            <div>
              <h2 className="text-xs font-semibold text-slate-900 dark:text-white mb-2">
                Multi/Handler Resource Script (handler.rc)
              </h2>
              <pre className="p-3.5 rounded-xl bg-slate-50 dark:bg-[#0B0F17] border border-slate-200 dark:border-slate-800 font-mono text-xs text-slate-800 dark:text-sky-400 whitespace-pre-wrap">
                {handlerRc}
              </pre>
            </div>
            <button
              type="button"
              onClick={handleSaveRc}
              className="w-full min-h-[44px] px-4 rounded-xl border border-slate-300 dark:border-slate-700 text-xs font-medium text-slate-800 dark:text-slate-100 hover:bg-slate-100 dark:hover:bg-slate-800 inline-flex items-center justify-center gap-1.5 cursor-pointer"
            >
              <Save className="w-3.5 h-3.5" />
              <span>{savedRc ? 'Saved to ~/scripts/handler.rc' : 'Save ~/scripts/handler.rc'}</span>
            </button>
          </div>
        </div>
      ) : (
        <div className="space-y-4">
          <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#131B26] p-4 flex flex-col sm:flex-row gap-3">
            <div className="relative flex-1">
              <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="search"
                aria-label="Search Exploit-DB"
                value={edbQuery}
                onChange={(e) => setEdbQuery(e.target.value)}
                placeholder="Search CVE, OpenSSH, Kernel, WordPress..."
                className="w-full min-h-[44px] pl-10 pr-4 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#0B0F17] text-sm text-slate-900 dark:text-slate-100"
              />
            </div>
            <select
              aria-label="Filter exploit platform"
              value={edbPlatform}
              onChange={(e) => setEdbPlatform(e.target.value)}
              className="min-h-[44px] px-3.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#0B0F17] text-sm text-slate-900 dark:text-slate-100"
            >
              <option value="all">All Platforms</option>
              <option value="linux">Linux</option>
              <option value="android">Android</option>
              <option value="webapps">WebApps</option>
              <option value="windows">Windows</option>
            </select>
          </div>

          <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#131B26] divide-y divide-slate-100 dark:divide-slate-800">
            {exploits.map((ex) => (
              <div key={ex.edbId} className="p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div>
                  <div className="text-sm font-semibold text-slate-900 dark:text-white">{ex.title}</div>
                  <div className="mt-1 text-xs text-slate-500 font-mono">
                    {ex.edbId} · {ex.cve} · {ex.platform}/{ex.type} · {ex.path}
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => onRunInTerminal(`searchsploit ${ex.cve}`)}
                  className="min-h-[40px] px-3.5 rounded-xl border border-slate-300 dark:border-slate-700 text-xs font-medium text-slate-700 dark:text-slate-200 shrink-0 cursor-pointer"
                >
                  Inspect in Shell
                </button>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};

export const ForensicsReTab: React.FC<{ fs: FsNode }> = ({ fs }) => {
  const sampleFiles = [
    '/home/kali/scripts/recon.sh',
    '/home/kali/loot/lan-audit.nmap',
    '/home/kali/notes.txt',
    '/etc/os-release',
    '/var/log/nethunter.log',
  ];
  const [selectedPath, setSelectedPath] = useState(sampleFiles[0]);
  const [viewMode, setViewMode] = useState<'hex' | 'strings'>('hex');

  const node = getNodeAtPath(fs, selectedPath);
  const content = node?.content ?? '';
  const signature = detectFileSignature(selectedPath, content);
  const hexLines = useMemo(() => toHexDump(content), [content]);
  const stringLines = useMemo(() => extractStrings(content), [content]);

  return (
    <div className="space-y-4">
      <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#131B26] p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex-1">
          <label htmlFor="forensics-file" className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1.5">
            Target Artifact from Virtual Filesystem
          </label>
          <select
            id="forensics-file"
            value={selectedPath}
            onChange={(e) => setSelectedPath(e.target.value)}
            className="w-full min-h-[44px] px-3.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#0B0F17] font-mono text-xs text-slate-900 dark:text-slate-100"
          >
            {sampleFiles.map((p) => (
              <option key={p} value={p}>
                {p}
              </option>
            ))}
          </select>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setViewMode('hex')}
            className={`min-h-[44px] px-4 rounded-xl text-xs font-medium cursor-pointer ${
              viewMode === 'hex'
                ? 'bg-[#2E86DE] text-white'
                : 'bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300'
            }`}
          >
            Hex Dump (xxd)
          </button>
          <button
            type="button"
            onClick={() => setViewMode('strings')}
            className={`min-h-[44px] px-4 rounded-xl text-xs font-medium cursor-pointer ${
              viewMode === 'strings'
                ? 'bg-[#2E86DE] text-white'
                : 'bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300'
            }`}
          >
            Strings ({stringLines.length})
          </button>
        </div>
      </div>

      <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#131B26] p-4 sm:p-5 space-y-3">
        <div className="text-xs text-slate-500 dark:text-slate-400">
          Signature: <span className="font-mono text-slate-900 dark:text-white">{signature}</span> · Size:{' '}
          <span className="font-mono tabular-nums">{node?.size ?? 0} B</span>
        </div>
        <pre className="p-4 rounded-xl bg-slate-50 dark:bg-[#0B0F17] border border-slate-200 dark:border-slate-800 font-mono text-xs leading-relaxed text-slate-800 dark:text-slate-200 overflow-x-auto kali-scroll">
          {(viewMode === 'hex' ? hexLines : stringLines).join('\n')}
        </pre>
      </div>
    </div>
  );
};

export const NetHunterHidTab: React.FC<{
  onSaveScript: (filename: string, content: string) => void;
}> = ({ onSaveScript }) => {
  const [selectedPreset, setSelectedPreset] = useState(DUCKY_PRESETS[0].id);
  const [scriptText, setScriptText] = useState(DUCKY_PRESETS[0].script);
  const [savedNotice, setSavedNotice] = useState(false);

  const validation = useMemo(() => validateDuckyScript(scriptText), [scriptText]);

  const handleSelectPreset = (id: string) => {
    setSelectedPreset(id);
    const found = DUCKY_PRESETS.find((p) => p.id === id);
    if (found) setScriptText(found.script);
  };

  const handleSave = () => {
    onSaveScript(`${selectedPreset}.ducky`, scriptText + '\n');
    setSavedNotice(true);
    window.setTimeout(() => setSavedNotice(false), 1800);
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
      <div className="lg:col-span-4 space-y-3">
        {DUCKY_PRESETS.map((preset) => (
          <button
            key={preset.id}
            type="button"
            onClick={() => handleSelectPreset(preset.id)}
            className={`w-full text-left p-4 rounded-2xl border transition-colors cursor-pointer ${
              selectedPreset === preset.id
                ? 'border-[#2E86DE] bg-[#2E86DE]/10'
                : 'border-slate-200 dark:border-slate-800 bg-white dark:bg-[#131B26] hover:border-slate-400'
            }`}
          >
            <div className="text-sm font-semibold text-slate-900 dark:text-white">{preset.name}</div>
            <div className="text-xs text-[#2E86DE] mt-0.5">{preset.targetOs}</div>
            <div className="text-xs text-slate-500 dark:text-slate-400 mt-1.5">{preset.description}</div>
          </button>
        ))}
      </div>

      <div className="lg:col-span-8 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#131B26] p-4 sm:p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2 text-xs">
            {validation.valid ? (
              <span className="inline-flex items-center gap-1.5 text-emerald-500 font-medium">
                <CheckCircle2 className="w-4 h-4" />
                <span>Valid DuckyScript ({validation.lineCount} instructions)</span>
              </span>
            ) : (
              <span className="inline-flex items-center gap-1.5 text-amber-500 font-medium">
                <AlertTriangle className="w-4 h-4" />
                <span>{validation.warnings[0] ?? 'Empty script'}</span>
              </span>
            )}
          </div>
          <button
            type="button"
            onClick={handleSave}
            className="min-h-[44px] px-4 rounded-xl bg-[#2E86DE] hover:bg-[#2573C2] text-white text-xs font-medium inline-flex items-center gap-1.5 cursor-pointer"
          >
            <Save className="w-3.5 h-3.5" />
            <span>{savedNotice ? 'Saved to ~/scripts' : 'Save DuckyScript'}</span>
          </button>
        </div>

        <label htmlFor="ducky-editor" className="sr-only">
          USB HID DuckyScript editor
        </label>
        <textarea
          id="ducky-editor"
          value={scriptText}
          onChange={(e) => setScriptText(e.target.value)}
          rows={10}
          spellCheck={false}
          className="w-full p-4 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-[#0B0F17] font-mono text-xs leading-relaxed text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-[#2E86DE]/60"
        />
      </div>
    </div>
  );
};
