import React, { useEffect, useState } from 'react';
import { Check, Cpu, Layers, Sparkles, X } from 'lucide-react';
import { api } from '../lib/api';
import type { SkillsCatalogResponse } from '../types';

interface SkillsDrawerModalProps {
  open: boolean;
  adFormat: string;
  activeSkills: string[];
  onToggleSkill: (skillId: string) => void;
  onSelectAdFormat: (formatId: string) => void;
  onClose: () => void;
}

export const SkillsDrawerModal: React.FC<SkillsDrawerModalProps> = ({
  open,
  adFormat,
  activeSkills,
  onToggleSkill,
  onSelectAdFormat,
  onClose,
}) => {
  const [catalog, setCatalog] = useState<SkillsCatalogResponse | null>(null);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (!open || catalog) return;
    setLoading(true);
    api
      .listSkills()
      .then((res) => setCatalog(res))
      .catch(() => {})
      .finally(() => setLoading(false));
  }, [open, catalog]);

  if (!open) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 backdrop-blur-md p-4">
      <div className="w-full max-w-3xl max-h-[88vh] overflow-y-auto rounded-2xl border border-white/10 bg-[#111114] p-6 shadow-2xl space-y-6">
        {/* Header */}
        <div className="flex items-start justify-between gap-4 border-b border-white/[0.07] pb-4">
          <div>
            <div className="flex items-center gap-2">
              <Sparkles className="h-4 w-4 text-zinc-200" />
              <h2 className="font-display text-base font-semibold text-white">Gemini Director Skills</h2>
              <span className="rounded-md border border-white/10 bg-white/[0.04] px-2 py-0.5 font-mono-tech text-[10px] text-zinc-300">
                5 Core Active · {activeSkills.length} Specialist
              </span>
            </div>
            <p className="mt-1 text-xs text-zinc-400">
              Curated from your <span className="font-mono-tech text-zinc-300">skills/</span> library and adapted natively for{' '}
              <span className="font-mono-tech text-zinc-300">Gemini 4</span>,{' '}
              <span className="font-mono-tech text-zinc-300">Nano Banana 2.1</span>,{' '}
              <span className="font-mono-tech text-zinc-300">Omni 1.2 Flash</span>,{' '}
              <span className="font-mono-tech text-zinc-300">Gemini 3.8 TTS</span>, and{' '}
              <span className="font-mono-tech text-zinc-300">Lyria 3.5</span>.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1.5 text-zinc-500 hover:bg-white/[0.06] hover:text-white transition-colors"
            aria-label="Close skills panel"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {loading || !catalog ? (
          <div className="py-12 text-center text-xs text-zinc-500">Loading Gemini-adapted skills registry...</div>
        ) : (
          <div className="space-y-6">
            {/* 1. Always-On Core Production Skills */}
            <div className="space-y-2.5">
              <div className="flex items-center justify-between">
                <h3 className="text-xs font-semibold uppercase tracking-wider text-zinc-300">
                  Always-On Core Skills (Auto-Applied by Stage)
                </h3>
                <span className="font-mono-tech text-[10px] text-emerald-400">Always Active</span>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5">
                {catalog.coreSkills.map((sk) => (
                  <div
                    key={sk.id}
                    className="rounded-xl border border-white/[0.08] bg-[#0B0B0E] p-3.5 space-y-2"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="text-xs font-semibold text-white">{sk.name}</div>
                      <div className="flex flex-wrap justify-end gap-1">
                        {sk.stages.map((st) => (
                          <span
                            key={st}
                            className="rounded border border-white/[0.08] bg-white/[0.04] px-1.5 py-0.5 font-mono-tech text-[9px] text-zinc-300"
                          >
                            {st}
                          </span>
                        ))}
                      </div>
                    </div>
                    <p className="text-[11px] text-zinc-400 leading-relaxed">{sk.whenToUse || sk.summary}</p>
                    <div className="flex items-center justify-between gap-2 pt-1 text-[10px] text-zinc-500 font-mono-tech">
                      <span className="inline-flex items-center gap-1.5 truncate">
                        <Cpu className="h-3 w-3 shrink-0 text-zinc-600" />
                        <span className="truncate">{sk.models.join(' · ')}</span>
                      </span>
                      {sk.skillFile && <span className="shrink-0 text-zinc-600">{sk.skillFile}</span>}
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* 2. Commercial Ad Format Blueprint */}
            <div className="space-y-2.5">
              <h3 className="text-xs font-semibold uppercase tracking-wider text-zinc-300">
                Commercial Ad Format (Step 3 Script + Cut Craft)
              </h3>
              <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-2">
                {catalog.adFormats.map((fmt) => {
                  const selected = adFormat === fmt.id;
                  return (
                    <button
                      key={fmt.id}
                      type="button"
                      onClick={() => onSelectAdFormat(fmt.id)}
                      title={fmt.whenToUse || fmt.description}
                      className={`rounded-xl border p-3 text-left transition-all ${
                        selected
                          ? 'border-white/70 bg-white/[0.07]'
                          : 'border-white/[0.08] bg-[#0B0B0E] hover:border-white/25'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-1">
                        <span className="text-xs font-semibold text-white truncate">{fmt.name}</span>
                        {selected && <Check className="h-3.5 w-3.5 shrink-0 text-white" />}
                      </div>
                      <div className="mt-0.5 font-mono-tech text-[9px] text-zinc-500">{fmt.badge}</div>
                      <p className="mt-1.5 text-[10px] text-zinc-400 line-clamp-2">{fmt.description}</p>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* 3. Toggleable Specialist Director Skills */}
            <div className="space-y-2.5">
              <div className="flex items-center justify-between">
                <h3 className="text-xs font-semibold uppercase tracking-wider text-zinc-300">
                  Optional Specialist Director Skills
                </h3>
                <span className="text-[11px] text-zinc-500">Toggle to inject into Assets, Storyboard &amp; Video</span>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                {catalog.specialistSkills.map((sp) => {
                  const enabled = activeSkills.includes(sp.id);
                  return (
                    <button
                      key={sp.id}
                      type="button"
                      onClick={() => onToggleSkill(sp.id)}
                      className={`rounded-xl border p-3.5 text-left transition-all ${
                        enabled
                          ? 'border-white/70 bg-white/[0.07]'
                          : 'border-white/[0.08] bg-[#0B0B0E] hover:border-white/25'
                      }`}
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div>
                          <div className="text-xs font-semibold text-white">{sp.name}</div>
                          <div className="mt-0.5 flex flex-wrap items-center gap-1 font-mono-tech text-[9px] text-zinc-500">
                            <span>{sp.category}</span>
                            <span>·</span>
                            <span>{sp.stages.join(', ')}</span>
                          </div>
                        </div>
                        <span
                          className={`flex h-4.5 w-4.5 shrink-0 items-center justify-center rounded-md border ${
                            enabled
                              ? 'border-white bg-white text-[#09090B]'
                              : 'border-white/20 bg-transparent text-transparent'
                          }`}
                        >
                          <Check className="h-3 w-3 stroke-[3]" />
                        </span>
                      </div>
                      <p className="mt-2 text-[11px] text-zinc-400 leading-relaxed">
                        {sp.whenToUse || sp.description}
                      </p>
                      <div className="mt-1.5 inline-flex items-center gap-1 font-mono-tech text-[9px] text-zinc-600">
                        <Layers className="h-2.5 w-2.5" />
                        <span>{sp.skillFile || sp.sourceFile}</span>
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>
          </div>
        )}

        <div className="flex justify-end border-t border-white/[0.07] pt-3">
          <button type="button" onClick={onClose} className="btn-primary rounded-lg px-5 py-2 text-xs">
            Done
          </button>
        </div>
      </div>
    </div>
  );
};
