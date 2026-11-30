import React, { useMemo, useState } from 'react';
import {
  Search,
  Copy,
  Check,
  Pin,
  PinOff,
  Play,
  SlidersHorizontal,
  X,
  Wrench,
} from 'lucide-react';
import {
  evaluateToolAvailability,
  filterToolsByDomain,
  getDomainCounts,
  KALI_TOOLS,
  KaliTool,
  launchToolLabel,
  TOOLBOX_DOMAINS,
} from '../core/kaliCatalog';
import { EnvironmentStatus } from '../core/androidEnvironment';
import { ToolboxDomain } from '../core/workstationTools';
import { getToolAccentClass, ToolIcon } from './ToolIcon';

export type ToolboxMode = 'catalog' | 'labs';

interface ToolboxViewProps {
  env: EnvironmentStatus;
  selectedDomain: 'All' | ToolboxDomain;
  onChangeDomain: (domain: 'All' | ToolboxDomain) => void;
  mode: ToolboxMode;
  onChangeMode: (mode: ToolboxMode) => void;
  pinnedIds: string[];
  onTogglePin: (toolId: string) => void;
  onLaunchTool: (tool: KaliTool) => void;
  renderLabs: () => React.ReactNode;
}

export const ToolboxView: React.FC<ToolboxViewProps> = ({
  env,
  selectedDomain,
  onChangeDomain,
  mode,
  onChangeMode,
  pinnedIds,
  onTogglePin,
  onLaunchTool,
  renderLabs,
}) => {
  const [query, setQuery] = useState('');
  const [runtimeFilter, setRuntimeFilter] = useState<'All' | 'Built-in' | 'NetHunter' | 'Termux'>('All');
  const [copiedToolId, setCopiedToolId] = useState<string | null>(null);

  const domainCounts = useMemo(() => getDomainCounts(KALI_TOOLS), []);

  const filteredTools = useMemo(() => {
    const base = filterToolsByDomain(KALI_TOOLS, query, selectedDomain);
    if (runtimeFilter === 'All') return base;
    return base.filter((t) => t.runtimeEnv.includes(runtimeFilter));
  }, [query, selectedDomain, runtimeFilter]);

  const copyInstallCmd = async (tool: KaliTool) => {
    try {
      await navigator.clipboard.writeText(tool.defaultCommand);
      setCopiedToolId(tool.id);
      window.setTimeout(() => setCopiedToolId(null), 1600);
    } catch {
      // Ignore
    }
  };

  return (
    <div className="flex-1 flex flex-col overflow-hidden bg-[#050708]">
      <div className="px-4 sm:px-6 lg:px-8 pt-4 pb-3 border-b border-[#18222B] shrink-0">
        <div className="max-w-7xl mx-auto space-y-3">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <h1 className="text-xl font-semibold text-white">Unified Security Toolbox</h1>
              <p className="text-xs text-slate-400 mt-0.5">
                Every tool displays real Android compatibility, root requirement, NetHunter/Termux runtime, and verified status
              </p>
            </div>

            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={() => onChangeMode('catalog')}
                className={`min-h-[40px] px-3.5 rounded-lg text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer ${
                  mode === 'catalog'
                    ? 'bg-emerald-600 text-white'
                    : 'bg-[#0C1115] border border-[#18222B] text-slate-300'
                }`}
              >
                <SlidersHorizontal className="w-3.5 h-3.5" />
                <span>Catalog ({domainCounts.All})</span>
              </button>
              <button
                type="button"
                onClick={() => onChangeMode('labs')}
                className={`min-h-[40px] px-3.5 rounded-lg text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer ${
                  mode === 'labs'
                    ? 'bg-emerald-600 text-white'
                    : 'bg-[#0C1115] border border-[#18222B] text-slate-300'
                }`}
              >
                <Wrench className="w-3.5 h-3.5" />
                <span>Interactive Labs (12)</span>
              </button>
            </div>
          </div>

          {mode === 'catalog' && (
            <>
              <div className="flex flex-col sm:flex-row gap-2.5">
                <div className="relative flex-1">
                  <label htmlFor="toolbox-search" className="sr-only">
                    Search cybersecurity tools
                  </label>
                  <Search
                    className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
                    aria-hidden="true"
                  />
                  <input
                    id="toolbox-search"
                    type="search"
                    value={query}
                    onChange={(e) => setQuery(e.target.value)}
                    placeholder="Search nmap, ffuf, yara, jadx, adb, john..."
                    className="w-full min-h-[42px] pl-10 pr-10 rounded-xl border border-[#18222B] bg-[#0C1115] text-sm text-white placeholder:text-slate-500 focus:outline-none focus:ring-1 focus:ring-emerald-500"
                  />
                  {query && (
                    <button
                      type="button"
                      onClick={() => setQuery('')}
                      aria-label="Clear toolbox search"
                      className="absolute right-1 top-1/2 -translate-y-1/2 min-h-[36px] min-w-[36px] flex items-center justify-center text-slate-400 hover:text-white cursor-pointer"
                    >
                      <X className="w-4 h-4" />
                    </button>
                  )}
                </div>

                <select
                  aria-label="Filter by runtime environment"
                  value={runtimeFilter}
                  onChange={(e) => setRuntimeFilter(e.target.value as typeof runtimeFilter)}
                  className="min-h-[42px] px-3 rounded-xl border border-[#18222B] bg-[#0C1115] text-xs font-medium text-slate-200"
                >
                  <option value="All">All Runtimes</option>
                  <option value="Built-in">Built-in Offline Tools</option>
                  <option value="NetHunter">NetHunter</option>
                  <option value="Termux">Termux</option>
                </select>
              </div>

              <div
                className="flex items-center gap-1.5 overflow-x-auto kali-scroll pb-1"
                role="tablist"
                aria-label="Security domains"
              >
                {TOOLBOX_DOMAINS.map((dom) => {
                  const active = selectedDomain === dom;
                  return (
                    <button
                      key={dom}
                      type="button"
                      role="tab"
                      aria-selected={active}
                      onClick={() => onChangeDomain(dom)}
                      className={`min-h-[38px] px-3.5 rounded-lg text-xs font-medium whitespace-nowrap shrink-0 cursor-pointer ${
                        active
                          ? 'bg-emerald-950/60 border border-emerald-500/60 text-emerald-300'
                          : 'bg-[#0C1115] border border-[#18222B] text-slate-400 hover:text-slate-200'
                      }`}
                    >
                      {dom} ({domainCounts[dom]})
                    </button>
                  );
                })}
              </div>
            </>
          )}
        </div>
      </div>

      {mode === 'labs' ? (
        <div className="flex-1 flex flex-col overflow-hidden">{renderLabs()}</div>
      ) : (
        <div className="flex-1 overflow-y-auto kali-scroll px-4 sm:px-6 lg:px-8 py-5">
          <div className="max-w-7xl mx-auto">
            {filteredTools.length === 0 ? (
              <div className="rounded-xl border border-[#18222B] bg-[#0C1115] p-10 text-center">
                <p className="text-sm text-slate-300">No tools matched your search or domain filter.</p>
                <button
                  type="button"
                  onClick={() => {
                    setQuery('');
                    onChangeDomain('All');
                    setRuntimeFilter('All');
                  }}
                  className="mt-4 min-h-[42px] px-4 rounded-xl bg-emerald-600 text-white text-xs font-medium cursor-pointer"
                >
                  Reset Filters
                </button>
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                {filteredTools.map((tool) => {
                  const availability = evaluateToolAvailability(tool, env);
                  const isPinned = pinnedIds.includes(tool.id);
                  const statusTone =
                    availability.status === 'Built-in Ready' || availability.status === 'Installed (Verified)'
                      ? 'text-emerald-400'
                      : availability.status === 'Not Installed'
                      ? 'text-rose-400'
                      : 'text-amber-400';

                  return (
                    <article
                      key={tool.id}
                      className="rounded-xl border border-[#18222B] bg-[#0C1115] p-4 flex flex-col justify-between gap-3.5 hover:border-emerald-500/35 transition-colors"
                    >
                      <div className="space-y-3">
                        <div className="flex items-start gap-3">
                          <div
                            className={`w-10 h-10 rounded-xl border flex items-center justify-center shrink-0 ${getToolAccentClass(
                              tool.category
                            )}`}
                          >
                            <ToolIcon toolId={tool.id} category={tool.category} className="w-5 h-5" />
                          </div>
                          <div className="min-w-0 flex-1">
                            <div className="flex items-center justify-between gap-2">
                              <h2 className="text-sm font-semibold text-white truncate">{tool.name}</h2>
                              <span className="font-mono text-xs text-slate-400 shrink-0">{tool.binary}</span>
                            </div>
                            {/* Zero-pill unboxed metadata with middot separators */}
                            <div className="mt-0.5 text-xs text-slate-400 truncate">
                              {tool.toolboxDomain} · {tool.runtimeEnv} · {tool.rootRequirement}
                            </div>
                          </div>
                        </div>

                        <p className="text-xs text-slate-300 leading-relaxed line-clamp-2">{tool.summary}</p>

                        <dl className="space-y-1.5 text-xs pt-2 border-t border-[#18222B]">
                          <div className="flex justify-between gap-2">
                            <dt className="text-slate-500">Status</dt>
                            <dd className={`font-medium text-right ${statusTone}`}>{availability.status}</dd>
                          </div>
                          <div className="flex justify-between gap-2">
                            <dt className="text-slate-500">Compatibility</dt>
                            <dd className="text-slate-300 text-right">{tool.androidCompatibility}</dd>
                          </div>
                          <div className="flex justify-between gap-2">
                            <dt className="text-slate-500">Launch</dt>
                            <dd className="text-slate-300 text-right">{tool.launchMethod}</dd>
                          </div>
                        </dl>

                        <div className="rounded-lg border border-[#18222B] bg-[#050708] px-2.5 py-2 font-mono text-[11px] text-emerald-400 truncate">
                          {tool.installRequirement}
                        </div>
                      </div>

                      <div className="pt-2.5 border-t border-[#18222B] flex items-center justify-between gap-2">
                        <div className="flex items-center gap-1">
                          <button
                            type="button"
                            onClick={() => onTogglePin(tool.id)}
                            aria-label={isPinned ? `Unpin ${tool.name}` : `Pin ${tool.name}`}
                            className={`min-h-[40px] min-w-[40px] rounded-lg flex items-center justify-center cursor-pointer ${
                              isPinned
                                ? 'text-emerald-400 bg-emerald-500/10'
                                : 'text-slate-400 hover:text-white hover:bg-[#141C23]'
                            }`}
                          >
                            {isPinned ? <PinOff className="w-4 h-4" /> : <Pin className="w-4 h-4" />}
                          </button>
                          <button
                            type="button"
                            onClick={() => copyInstallCmd(tool)}
                            aria-label={`Copy ${tool.name} command`}
                            className="min-h-[40px] px-2.5 rounded-lg border border-[#1E2B36] text-xs text-slate-300 hover:text-white inline-flex items-center gap-1 cursor-pointer"
                          >
                            {copiedToolId === tool.id ? (
                              <Check className="w-3.5 h-3.5 text-emerald-400" />
                            ) : (
                              <Copy className="w-3.5 h-3.5" />
                            )}
                            <span>{copiedToolId === tool.id ? 'Copied' : 'Copy'}</span>
                          </button>
                        </div>

                        <button
                          type="button"
                          onClick={() => onLaunchTool(tool)}
                          className="min-h-[40px] px-3.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
                        >
                          <Play className="w-3.5 h-3.5" />
                          <span>{launchToolLabel(tool)}</span>
                        </button>
                      </div>
                    </article>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
};
