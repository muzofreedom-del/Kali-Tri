import React, { useEffect, useRef, useState } from 'react';
import { Plus, X, CornerDownLeft, Trash2 } from 'lucide-react';
import {
  autocompleteCommand,
  executeCommand,
  formatPromptPath,
  ShellLine,
  ShellSideEffect,
  ShellState,
} from '../core/kaliShell';
import { RunnerTarget } from '../core/kaliCatalog';

interface TerminalSession {
  id: string;
  title: string;
  lines: ShellLine[];
  historyIndex: number;
}

interface TerminalAppProps {
  shellState: ShellState;
  onUpdateShellState: (next: ShellState) => void;
  pendingCommand: string | null;
  onConsumePendingCommand: () => void;
  onNavigateTarget: (target: RunnerTarget) => void;
  onLock: () => void;
}

function createInitialLines(): ShellLine[] {
  return [
    {
      id: 'init-1',
      text: 'Kali GNU/Linux Rolling (NetHunter) · Tecno Spark 40 ARM64',
      tone: 'accent',
    },
    {
      id: 'init-2',
      text: "Type 'help' for built-in commands, 'neofetch' for device specs, or 'open nmap' for GUI tools.",
      tone: 'muted',
    },
  ];
}

export const TerminalApp: React.FC<TerminalAppProps> = ({
  shellState,
  onUpdateShellState,
  pendingCommand,
  onConsumePendingCommand,
  onNavigateTarget,
  onLock,
}) => {
  const [sessions, setSessions] = useState<TerminalSession[]>([
    { id: 'tab-1', title: 'zsh · 1', lines: createInitialLines(), historyIndex: -1 },
  ]);
  const [activeTabId, setActiveTabId] = useState('tab-1');
  const [input, setInput] = useState('');
  const [suggestions, setSuggestions] = useState<string[]>([]);
  const scrollRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  const activeSession = sessions.find((s) => s.id === activeTabId) ?? sessions[0];
  const promptLabel = `${shellState.user}@${shellState.hostname}:${formatPromptPath(shellState.cwd)}#`;

  useEffect(() => {
    scrollRef.current?.scrollTo({ top: scrollRef.current.scrollHeight });
  }, [activeSession.lines.length, activeTabId]);

  const runCommandString = (cmdText: string) => {
    const promptLine: ShellLine = {
      id: `cmd-${Date.now()}-${Math.random()}`,
      text: `${promptLabel} ${cmdText}`,
      tone: 'accent',
    };

    const result = executeCommand(shellState, cmdText);
    onUpdateShellState(result.nextState);

    setSessions((prev) =>
      prev.map((s) => {
        if (s.id !== activeTabId) return s;
        if (result.effect?.type === 'clear') {
          return { ...s, lines: [], historyIndex: -1 };
        }
        return {
          ...s,
          lines: [...s.lines, promptLine, ...result.lines],
          historyIndex: -1,
        };
      })
    );

    if (result.effect) {
      handleSideEffect(result.effect);
    }
    setSuggestions([]);
  };

  const handleSideEffect = (effect: ShellSideEffect) => {
    if (effect.type === 'open') {
      onNavigateTarget(effect.target);
    } else if (effect.type === 'lock') {
      onLock();
    }
  };

  useEffect(() => {
    if (pendingCommand) {
      runCommandString(pendingCommand);
      onConsumePendingCommand();
    }
  }, [pendingCommand]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const cmd = input;
    setInput('');
    if (!cmd.trim()) return;
    runCommandString(cmd);
  };

  const handleTabComplete = () => {
    const res = autocompleteCommand(input, shellState);
    setInput(res.completed);
    setSuggestions(res.suggestions);
    inputRef.current?.focus();
  };

  const handleHistoryNav = (dir: 'up' | 'down') => {
    const hist = shellState.history;
    if (hist.length === 0) return;
    const currIdx = activeSession.historyIndex;
    let nextIdx = currIdx;

    if (dir === 'up') {
      nextIdx = currIdx === -1 ? hist.length - 1 : Math.max(0, currIdx - 1);
      setInput(hist[nextIdx] ?? '');
    } else {
      if (currIdx === -1) return;
      if (currIdx >= hist.length - 1) {
        nextIdx = -1;
        setInput('');
      } else {
        nextIdx = currIdx + 1;
        setInput(hist[nextIdx] ?? '');
      }
    }

    setSessions((prev) =>
      prev.map((s) => (s.id === activeTabId ? { ...s, historyIndex: nextIdx } : s))
    );
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Tab') {
      e.preventDefault();
      handleTabComplete();
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      handleHistoryNav('up');
    } else if (e.key === 'ArrowDown') {
      e.preventDefault();
      handleHistoryNav('down');
    } else if (e.ctrlKey && e.key.toLowerCase() === 'l') {
      e.preventDefault();
      runCommandString('clear');
    }
  };

  const addTab = () => {
    const nextNum = sessions.length + 1;
    const newId = `tab-${Date.now()}`;
    setSessions((prev) => [
      ...prev,
      { id: newId, title: `zsh · ${nextNum}`, lines: createInitialLines(), historyIndex: -1 },
    ]);
    setActiveTabId(newId);
  };

  const closeTab = (tabId: string) => {
    if (sessions.length <= 1) return;
    const remaining = sessions.filter((s) => s.id !== tabId);
    setSessions(remaining);
    if (activeTabId === tabId) {
      setActiveTabId(remaining[remaining.length - 1].id);
    }
  };

  const insertToken = (token: string) => {
    setInput((prev) => prev + token);
    inputRef.current?.focus();
  };

  const toneClass = (tone?: ShellLine['tone']) => {
    switch (tone) {
      case 'accent':
        return 'text-emerald-400';
      case 'success':
        return 'text-emerald-300';
      case 'warning':
        return 'text-amber-400';
      case 'error':
        return 'text-rose-400';
      case 'muted':
        return 'text-slate-400';
      default:
        return 'text-slate-200';
    }
  };

  return (
    <div className="flex-1 flex flex-col overflow-hidden bg-[#050708] text-slate-100">
      {/* Terminal Tab Bar */}
      <div className="px-3 sm:px-5 py-1.5 border-b border-[#18222B] bg-[#0C1115] flex items-center justify-between gap-2 shrink-0">
        <div className="flex items-center gap-1.5 overflow-x-auto kali-scroll" role="tablist" aria-label="Terminal sessions">
          {sessions.map((s) => {
            const active = s.id === activeTabId;
            return (
              <div
                key={s.id}
                className={`flex items-center rounded-lg border text-xs font-mono ${
                  active
                    ? 'bg-[#121A20] border-emerald-500/40 text-emerald-300'
                    : 'bg-transparent border-transparent text-slate-400 hover:text-slate-200'
                }`}
              >
                <button
                  type="button"
                  role="tab"
                  aria-selected={active}
                  onClick={() => setActiveTabId(s.id)}
                  className="min-h-[38px] px-3 py-1 whitespace-nowrap cursor-pointer"
                >
                  {s.title}
                </button>
                {sessions.length > 1 && (
                  <button
                    type="button"
                    aria-label={`Close ${s.title}`}
                    onClick={() => closeTab(s.id)}
                    className="min-h-[38px] min-w-[32px] flex items-center justify-center text-slate-400 hover:text-rose-400 cursor-pointer"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                )}
              </div>
            );
          })}
          <button
            type="button"
            onClick={addTab}
            aria-label="New terminal tab"
            className="min-h-[38px] min-w-[38px] rounded-lg flex items-center justify-center text-slate-400 hover:text-emerald-400 hover:bg-[#141C23] transition-colors cursor-pointer"
          >
            <Plus className="w-4 h-4" />
          </button>
        </div>

        <button
          type="button"
          onClick={() => runCommandString('clear')}
          aria-label="Clear terminal output"
          className="min-h-[38px] px-2.5 rounded-lg text-xs text-slate-400 hover:text-white hover:bg-[#141C23] inline-flex items-center gap-1.5 shrink-0 cursor-pointer"
        >
          <Trash2 className="w-3.5 h-3.5" />
          <span className="hidden sm:inline">Clear</span>
        </button>
      </div>

      {/* Scrollable Output Area */}
      <div
        ref={scrollRef}
        onClick={() => inputRef.current?.focus()}
        data-testid="terminal-output"
        className="flex-1 overflow-y-auto kali-scroll px-4 sm:px-6 py-4 font-mono text-xs sm:text-sm leading-relaxed space-y-1 cursor-text"
      >
        {activeSession.lines.map((line) => (
          <pre
            key={line.id}
            className={`whitespace-pre-wrap break-words font-mono ${toneClass(line.tone)}`}
          >
            {line.text}
          </pre>
        ))}

        {suggestions.length > 0 && (
          <div className="pt-2 text-xs text-sky-400 font-mono">
            Suggestions: {suggestions.join('  ')}
          </div>
        )}
      </div>

      {/* Quick-Key Mobile Toolbar + Command Input */}
      <div className="border-t border-[#18222B] bg-[#0C1115] shrink-0">
        <div className="px-3 py-1.5 border-b border-[#18222B] flex items-center gap-1.5 overflow-x-auto kali-scroll">
          {[
            { label: 'TAB', action: handleTabComplete },
            { label: '↑', action: () => handleHistoryNav('up') },
            { label: '↓', action: () => handleHistoryNav('down') },
            { label: '/', action: () => insertToken('/') },
            { label: '-', action: () => insertToken('-') },
            { label: '|', action: () => insertToken(' | ') },
            { label: 'neofetch', action: () => runCommandString('neofetch') },
            { label: 'ls -la', action: () => runCommandString('ls -la') },
            { label: 'ifconfig', action: () => runCommandString('ifconfig') },
            { label: 'help', action: () => runCommandString('help') },
          ].map((btn) => (
            <button
              key={btn.label}
              type="button"
              onClick={btn.action}
              className="min-h-[38px] px-3 rounded-lg bg-[#121A20] hover:bg-[#19242C] border border-[#23313D] text-xs font-mono text-slate-200 whitespace-nowrap shrink-0 cursor-pointer"
            >
              {btn.label}
            </button>
          ))}
        </div>

        <form onSubmit={handleSubmit} className="px-3 sm:px-5 py-2.5 flex items-center gap-2">
          <label htmlFor="kali-shell-input" className="font-mono text-xs sm:text-sm text-emerald-400 font-semibold shrink-0">
            {promptLabel}
          </label>
          <input
            ref={inputRef}
            id="kali-shell-input"
            type="text"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={handleKeyDown}
            autoCapitalize="none"
            autoComplete="off"
            autoCorrect="off"
            spellCheck={false}
            placeholder="Enter Kali command..."
            className="flex-1 min-w-0 min-h-[40px] bg-transparent font-mono text-xs sm:text-sm text-white placeholder:text-slate-500 focus:outline-none"
          />
          <button
            type="submit"
            aria-label="Execute command"
            className="min-h-[40px] min-w-[44px] px-3 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white flex items-center justify-center shrink-0 cursor-pointer"
          >
            <CornerDownLeft className="w-4 h-4" />
          </button>
        </form>
      </div>
    </div>
  );
};
