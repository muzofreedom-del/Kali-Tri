import React, { useMemo, useState } from 'react';
import { Search, Pin, PinOff, Play, X } from 'lucide-react';
import {
  filterTools,
  getCategoryCounts,
  KALI_CATEGORIES,
  KALI_TOOLS,
  KaliCategory,
  KaliTool,
} from '../core/kaliCatalog';
import { getToolAccentClass, ToolIcon } from './ToolIcon';

interface AppDrawerProps {
  pinnedIds: string[];
  onTogglePin: (toolId: string) => void;
  onLaunchTool: (tool: KaliTool) => void;
}

export const AppDrawer: React.FC<AppDrawerProps> = ({
  pinnedIds,
  onTogglePin,
  onLaunchTool,
}) => {
  const [query, setQuery] = useState('');
  const [category, setCategory] = useState<KaliCategory>('All');

  const counts = useMemo(() => getCategoryCounts(KALI_TOOLS), []);
  const results = useMemo(() => filterTools(KALI_TOOLS, query, category), [query, category]);

  return (
    <div className="flex-1 flex flex-col overflow-hidden bg-slate-50/95 dark:bg-[#0B0F17]/95 backdrop-blur-md">
      <div className="px-4 sm:px-6 lg:px-8 pt-5 pb-3 border-b border-slate-200 dark:border-slate-800 shrink-0">
        <div className="max-w-6xl mx-auto">
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
            <div>
              <h1 className="text-xl font-semibold text-slate-900 dark:text-white">
                Kali Linux Tool Suite
              </h1>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                {KALI_TOOLS.length} ARM64 tools · Tap any tool to launch or pin to your Spark 40 home grid
              </p>
            </div>

            <div className="relative w-full sm:w-80">
              <label htmlFor="drawer-search" className="sr-only">
                Search Kali tools
              </label>
              <Search
                className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
                aria-hidden="true"
              />
              <input
                id="drawer-search"
                type="search"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Search nmap, hydra, aircrack..."
                className="w-full min-h-[44px] pl-10 pr-10 py-2 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#131B26] text-sm text-slate-900 dark:text-slate-100 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-[#2E86DE]/60"
              />
              {query && (
                <button
                  type="button"
                  onClick={() => setQuery('')}
                  aria-label="Clear tool search"
                  className="absolute right-1 top-1/2 -translate-y-1/2 min-h-[38px] min-w-[38px] flex items-center justify-center text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              )}
            </div>
          </div>

          {/* Horizontal Category Filter Bar */}
          <div
            className="mt-4 flex items-center gap-1.5 overflow-x-auto kali-scroll pb-1"
            role="tablist"
            aria-label="Kali tool categories"
          >
            {KALI_CATEGORIES.map((cat) => {
              const active = category === cat;
              return (
                <button
                  key={cat}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  onClick={() => setCategory(cat)}
                  className={`min-h-[40px] px-3.5 py-1.5 rounded-lg text-xs font-medium whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                    active
                      ? 'bg-[#2E86DE] text-white'
                      : 'bg-slate-200/70 dark:bg-slate-800/80 text-slate-700 dark:text-slate-300 hover:bg-slate-300/70 dark:hover:bg-slate-700/80'
                  }`}
                >
                  {cat} ({counts[cat]})
                </button>
              );
            })}
          </div>
        </div>
      </div>

      <div className="flex-1 overflow-y-auto kali-scroll px-4 sm:px-6 lg:px-8 py-5">
        <div className="max-w-6xl mx-auto">
          {results.length === 0 ? (
            <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#131B26] p-10 text-center">
              <p className="text-sm font-medium text-slate-800 dark:text-slate-200">
                No Kali tools found matching your filter.
              </p>
              <button
                type="button"
                onClick={() => {
                  setQuery('');
                  setCategory('All');
                }}
                className="mt-4 min-h-[44px] px-4 py-2 rounded-xl bg-[#2E86DE] text-white text-xs font-medium hover:bg-[#2573C2] cursor-pointer"
              >
                Reset Filters
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3.5">
              {results.map((tool) => {
                const isPinned = pinnedIds.includes(tool.id);
                return (
                  <div
                    key={tool.id}
                    className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#131B26] p-4 flex flex-col justify-between gap-4 hover:border-slate-300 dark:hover:border-slate-700 transition-colors"
                  >
                    <div className="flex items-start gap-3.5">
                      <div
                        className={`w-11 h-11 rounded-xl border flex items-center justify-center shrink-0 ${getToolAccentClass(
                          tool.category
                        )}`}
                      >
                        <ToolIcon toolId={tool.id} category={tool.category} className="w-5 h-5" />
                      </div>
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center justify-between gap-2">
                          <h2 className="text-sm font-semibold text-slate-900 dark:text-white truncate">
                            {tool.name}
                          </h2>
                          <span className="font-mono text-xs text-slate-500 dark:text-slate-400 shrink-0">
                            {tool.binary}
                          </span>
                        </div>
                        <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                          {tool.category} · v{tool.version}
                        </p>
                        <p className="mt-2 text-xs text-slate-600 dark:text-slate-300 leading-relaxed line-clamp-2">
                          {tool.summary}
                        </p>
                      </div>
                    </div>

                    <div className="pt-3 border-t border-slate-100 dark:border-slate-800/80 flex items-center justify-between gap-2">
                      <button
                        type="button"
                        onClick={() => onTogglePin(tool.id)}
                        aria-label={
                          isPinned
                            ? `Unpin ${tool.name} from Home`
                            : `Pin ${tool.name} to Home`
                        }
                        className={`min-h-[44px] px-3 rounded-xl text-xs font-medium inline-flex items-center gap-1.5 transition-colors cursor-pointer ${
                          isPinned
                            ? 'text-[#2E86DE] bg-[#2E86DE]/10 hover:bg-[#2E86DE]/20'
                            : 'text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800'
                        }`}
                      >
                        {isPinned ? (
                          <>
                            <PinOff className="w-3.5 h-3.5" />
                            <span>Pinned</span>
                          </>
                        ) : (
                          <>
                            <Pin className="w-3.5 h-3.5" />
                            <span>Pin Home</span>
                          </>
                        )}
                      </button>

                      <button
                        type="button"
                        onClick={() => onLaunchTool(tool)}
                        className="min-h-[44px] px-4 rounded-xl bg-[#2E86DE] hover:bg-[#2573C2] text-white text-xs font-medium inline-flex items-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap"
                      >
                        <Play className="w-3.5 h-3.5" />
                        <span>Launch</span>
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
