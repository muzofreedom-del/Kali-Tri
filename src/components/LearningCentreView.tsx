import React, { useMemo, useState } from 'react';
import { BookOpen, CheckCircle2, Copy, Check, Terminal, ExternalLink, Shield } from 'lucide-react';
import { LEARNING_MODULES, ToolboxDomain } from '../core/workstationTools';

interface LearningCentreViewProps {
  completedIds: string[];
  onCompleteModule: (moduleId: string) => void;
  onTryCommand: (command: string) => void;
}

const LEVELS = ['All', 'Beginner', 'Intermediate', 'Advanced'] as const;
const DOMAINS: Array<'All' | ToolboxDomain> = [
  'All',
  'Network',
  'Web',
  'Wireless',
  'Password',
  'Forensics',
  'Malware',
  'Android',
];

export const LearningCentreView: React.FC<LearningCentreViewProps> = ({
  completedIds,
  onCompleteModule,
  onTryCommand,
}) => {
  const [domainFilter, setDomainFilter] = useState<'All' | ToolboxDomain>('All');
  const [levelFilter, setLevelFilter] = useState<(typeof LEVELS)[number]>('All');
  const [selectedAnswers, setSelectedAnswers] = useState<Record<string, number>>({});
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const modules = useMemo(
    () =>
      LEARNING_MODULES.filter((m) => {
        if (domainFilter !== 'All' && m.domain !== domainFilter) return false;
        if (levelFilter !== 'All' && m.level !== levelFilter) return false;
        return true;
      }),
    [domainFilter, levelFilter]
  );

  const handleCopy = async (id: string, cmd: string) => {
    try {
      await navigator.clipboard.writeText(cmd);
      setCopiedId(id);
      window.setTimeout(() => setCopiedId(null), 1600);
    } catch {
      // Ignore
    }
  };

  const handleAnswer = (modId: string, idx: number, correctIdx: number) => {
    setSelectedAnswers((prev) => ({ ...prev, [modId]: idx }));
    if (idx === correctIdx) {
      onCompleteModule(modId);
    }
  };

  return (
    <div className="flex-1 flex flex-col overflow-hidden bg-[#050708]">
      <div className="px-4 sm:px-6 lg:px-8 pt-5 pb-3 border-b border-[#18222B] shrink-0">
        <div className="max-w-6xl mx-auto space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h1 className="text-xl font-semibold text-white flex items-center gap-2">
                <BookOpen className="w-5 h-5 text-emerald-400" />
                <span>Mobile Cybersecurity Learning Centre</span>
              </h1>
              <p className="text-xs text-slate-400 mt-0.5">
                Beginner-to-advanced practical training, authorized practice labs, and safe exercises across all 7 domains
              </p>
            </div>
            <div className="font-mono text-xs text-emerald-400 tabular-nums">
              {completedIds.length} / {LEARNING_MODULES.length} Labs Verified
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {LEVELS.map((lvl) => (
              <button
                key={lvl}
                type="button"
                onClick={() => setLevelFilter(lvl)}
                className={`min-h-[36px] px-3 rounded-lg text-xs font-medium cursor-pointer ${
                  levelFilter === lvl
                    ? 'bg-emerald-600 text-white'
                    : 'bg-[#0C1115] border border-[#18222B] text-slate-300 hover:border-emerald-500/40'
                }`}
              >
                {lvl}
              </button>
            ))}
          </div>

          <div
            className="flex items-center gap-1.5 overflow-x-auto kali-scroll pb-1"
            role="tablist"
            aria-label="Learning categories"
          >
            {DOMAINS.map((dom) => (
              <button
                key={dom}
                type="button"
                role="tab"
                aria-selected={domainFilter === dom}
                onClick={() => setDomainFilter(dom)}
                className={`min-h-[38px] px-3.5 rounded-lg text-xs font-medium whitespace-nowrap shrink-0 cursor-pointer ${
                  domainFilter === dom
                    ? 'bg-emerald-950/60 border border-emerald-500/60 text-emerald-300'
                    : 'bg-[#0C1115] border border-[#18222B] text-slate-400 hover:text-slate-200'
                }`}
              >
                {dom}
              </button>
            ))}
          </div>
        </div>
      </div>

      <div className="flex-1 overflow-y-auto kali-scroll px-4 sm:px-6 lg:px-8 py-5">
        <div className="max-w-6xl mx-auto space-y-4">
          <div className="rounded-xl border border-emerald-500/25 bg-emerald-950/15 p-3.5 flex items-start gap-2.5 text-xs text-slate-300">
            <Shield className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" />
            <span>
              Authorized Education Standard: Practice only on systems you own, local loopback labs, or legal platforms (TryHackMe, Hack The Box, PortSwigger Academy, OWASP Juice Shop).
            </span>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
            {modules.map((mod) => {
              const completed = completedIds.includes(mod.id);
              const chosen = selectedAnswers[mod.id];
              return (
                <article
                  key={mod.id}
                  className="rounded-xl border border-[#18222B] bg-[#0C1115] p-5 flex flex-col justify-between gap-4"
                >
                  <div className="space-y-3">
                    <div className="flex items-start justify-between gap-3">
                      <div>
                        <div className="text-xs text-slate-400">
                          {mod.domain} · {mod.level}
                          {completed ? ' · Completed' : ''}
                        </div>
                        <h2 className="mt-1 text-base font-semibold text-white">{mod.title}</h2>
                      </div>
                      {completed && <CheckCircle2 className="w-5 h-5 text-emerald-400 shrink-0" />}
                    </div>

                    <p className="text-xs text-slate-300 leading-relaxed">{mod.summary}</p>

                    <div className="rounded-lg border border-[#18222B] bg-[#050708] p-3 space-y-2">
                      <div className="flex items-center justify-between gap-2 text-xs">
                        <span className="text-slate-400">
                          Legal Lab: <strong className="text-slate-200">{mod.legalLab}</strong>
                        </span>
                        <a
                          href={mod.legalLabUrl}
                          target="_blank"
                          rel="noreferrer"
                          className="text-emerald-400 hover:underline inline-flex items-center gap-1 shrink-0"
                        >
                          <span>Lab Site</span>
                          <ExternalLink className="w-3 h-3" />
                        </a>
                      </div>

                      <div className="flex flex-wrap items-center justify-between gap-2 pt-1 border-t border-[#18222B]">
                        <code className="font-mono text-xs text-emerald-400 break-all">
                          {mod.safeCommand}
                        </code>
                        <div className="flex items-center gap-1.5 shrink-0">
                          <button
                            type="button"
                            onClick={() => handleCopy(mod.id, mod.safeCommand)}
                            className="min-h-[34px] px-2.5 rounded-lg border border-[#1E2B36] text-xs text-slate-300 hover:text-white inline-flex items-center gap-1 cursor-pointer"
                          >
                            {copiedId === mod.id ? (
                              <Check className="w-3 h-3 text-emerald-400" />
                            ) : (
                              <Copy className="w-3 h-3" />
                            )}
                            <span>{copiedId === mod.id ? 'Copied' : 'Copy'}</span>
                          </button>
                          <button
                            type="button"
                            onClick={() => onTryCommand(mod.safeCommand)}
                            className="min-h-[34px] px-2.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-xs font-medium text-white inline-flex items-center gap-1 cursor-pointer"
                          >
                            <Terminal className="w-3 h-3" />
                            <span>Try in Shell</span>
                          </button>
                        </div>
                      </div>
                    </div>

                    <ul className="space-y-1 text-xs text-slate-400 list-disc pl-4">
                      {mod.steps.map((s) => (
                        <li key={s}>{s}</li>
                      ))}
                    </ul>
                  </div>

                  {/* Interactive Practice Knowledge Check */}
                  <div className="pt-3 border-t border-[#18222B] space-y-2">
                    <div className="text-xs font-medium text-slate-200">{mod.checkQuestion}</div>
                    <div className="space-y-1.5">
                      {mod.checkOptions.map((opt, idx) => {
                        const isPicked = chosen === idx;
                        const isCorrect = idx === mod.correctIndex;
                        return (
                          <button
                            key={opt}
                            type="button"
                            onClick={() => handleAnswer(mod.id, idx, mod.correctIndex)}
                            className={`w-full min-h-[40px] px-3 py-2 rounded-lg border text-left text-xs transition-colors cursor-pointer ${
                              isPicked
                                ? isCorrect
                                  ? 'border-emerald-500 bg-emerald-950/35 text-emerald-300'
                                  : 'border-rose-500 bg-rose-950/35 text-rose-300'
                                : 'border-[#1E2B36] bg-[#050708] text-slate-300 hover:border-slate-600'
                            }`}
                          >
                            {opt}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
};
