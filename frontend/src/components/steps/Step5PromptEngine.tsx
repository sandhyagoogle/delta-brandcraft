import React, { useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  Check,
  ChevronDown,
  Image as ImageIcon,
  RefreshCw,
  Sparkles,
  AlertCircle,
} from 'lucide-react';
import { api } from '../../lib/api';
import type { CampaignState, StoryboardShot } from '../../types';

interface Step5Props {
  campaign: CampaignState;
  executionMode: 'live_gemini' | 'studio_preview';
  onUpdate: (updater: (prev: CampaignState) => CampaignState) => void;
  onBack: () => void;
  onNext: () => void;
  onError: (msg: string | null) => void;
}

export const Step5PromptEngine: React.FC<Step5Props> = ({
  campaign,
  executionMode,
  onUpdate,
  onBack,
  onNext,
  onError,
}) => {
  const [synthesizing, setSynthesizing] = useState(false);
  const [previzLoadingId, setPrevizLoadingId] = useState<string | null>(null);
  const [expandedLintId, setExpandedLintId] = useState<string | null>(null);
  const [synthMeta, setSynthMeta] = useState<string | null>(null);

  const handleSynthesizeAll = async () => {
    if (!campaign.heroAsset) {
      onError('Select or capture a Hero Asset in Step 1 first.');
      return;
    }
    setSynthesizing(true);
    onError(null);
    try {
      const res = await api.synthesizePrompts({
        heroAssetId: campaign.heroAsset.id,
        productAngleIds: campaign.productAngles.map((a) => a.id),
        worldAssets: campaign.worldAssets,
        brandPalette: campaign.brandPalette,
        styleGuidelines: campaign.styleGuidelines,
        campaignConcept: campaign.campaignConcept,
        generationMode: campaign.generationMode,
        aspectRatio: campaign.aspectRatio,
        shots: campaign.shots,
        reasoningModel: campaign.reasoningModel,
      });

      const map = new Map(res.results.map((r) => [r.shotId, r]));
      onUpdate((prev) => ({
        ...prev,
        shots: prev.shots.map((s) => {
          const matched = map.get(s.id);
          return matched ? { ...s, prompt: matched.prompt, lint: matched.lint } : s;
        }),
      }));
      setSynthMeta(res.mode === 'live_gemini' ? `Synthesized via ${res.model}` : 'Synthesized via Guardrail Compiler');
    } catch (err) {
      onError(err instanceof Error ? err.message : 'Prompt synthesis failed.');
    } finally {
      setSynthesizing(false);
    }
  };

  const handleEditPrompt = (shotId: string, prompt: string) => {
    onUpdate((prev) => ({
      ...prev,
      shots: prev.shots.map((s) => (s.id === shotId ? { ...s, prompt } : s)),
    }));
  };

  const handleRelint = async (shot: StoryboardShot) => {
    try {
      const lint = await api.lintPrompt(
        shot.prompt,
        campaign.brandPalette.primaryHex,
        campaign.productAngles.length > 0
      );
      onUpdate((prev) => ({
        ...prev,
        shots: prev.shots.map((s) => (s.id === shot.id ? { ...s, lint } : s)),
      }));
    } catch {
      // Ignore transient lint error
    }
  };

  const handleGeneratePreviz = async (shot: StoryboardShot) => {
    if (!campaign.heroAsset) return;
    setPrevizLoadingId(shot.id);
    onError(null);
    try {
      const res = await api.generatePreviz({
        heroAssetId: campaign.heroAsset.id,
        angleAssetIds:
          shot.assignedAngleIds.length > 0
            ? shot.assignedAngleIds
            : campaign.productAngles.map((a) => a.id).slice(0, 3),
        shot,
        brandPalette: campaign.brandPalette,
        aspectRatio: campaign.aspectRatio,
      });
      onUpdate((prev) => ({
        ...prev,
        shots: prev.shots.map((s) =>
          s.id === shot.id
            ? { ...s, previewImageAssetId: res.asset.id, previewImageUrl: res.asset.url }
            : s
        ),
      }));
    } catch (err) {
      onError(err instanceof Error ? err.message : 'Failed to generate pre-viz keyframe.');
    } finally {
      setPrevizLoadingId(null);
    }
  };

  const allHavePrompts = campaign.shots.every((s) => s.prompt.trim().length > 10);

  return (
    <section className="space-y-8">
      {/* Header */}
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl font-semibold text-white">R2V Prompt Engine</h1>
          <p className="mt-1 text-sm text-zinc-400">
            Generate strict multi-angle Reference-to-Video prompts with product permanence locks and optional keyframe previews.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <select
            value={campaign.reasoningModel}
            onChange={(e) =>
              onUpdate((prev) => ({
                ...prev,
                reasoningModel: e.target.value as CampaignState['reasoningModel'],
              }))
            }
            className="studio-input rounded-xl px-3 py-2 text-xs font-mono-tech"
            aria-label="Reasoning model"
          >
            <option value="gemini-4-hydrogen">gemini-4-hydrogen</option>
            <option value="gemini-4-neon">gemini-4-neon</option>
            <option value="gemini-4-argon">gemini-4-argon</option>
          </select>

          <button
            type="button"
            onClick={handleSynthesizeAll}
            disabled={synthesizing || !campaign.heroAsset}
            className="btn-primary inline-flex items-center gap-2 rounded-xl px-4 py-2 text-xs"
          >
            {synthesizing ? <RefreshCw className="h-3.5 w-3.5 animate-spin" /> : <Sparkles className="h-3.5 w-3.5" />}
            <span>{synthesizing ? 'Synthesizing...' : `Synthesize ${campaign.shots.length} Prompts`}</span>
          </button>
        </div>
      </div>

      {synthMeta && <p className="font-mono-tech text-[11px] text-zinc-500 -mt-5">{synthMeta}</p>}

      {/* Shot Prompt Cards */}
      <div className="space-y-4">
        {campaign.shots.map((shot) => {
          const isExpanded = expandedLintId === shot.id;
          const matchedWorld = campaign.worldAssets.filter(
            (w) =>
              w.imageUrl &&
              ((shot.assignedWorldAssetIds && shot.assignedWorldAssetIds.includes(w.id)) ||
                w.sceneIndices.includes(shot.index))
          );
          return (
            <div key={shot.id} className="studio-surface rounded-2xl p-5 space-y-3.5">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-center gap-2.5 min-w-0">
                  <span className="font-mono-tech text-xs text-zinc-500">0{shot.index}</span>
                  <h3 className="text-sm font-medium text-white truncate">
                    {shot.sceneHeading || shot.title}
                  </h3>
                  <span className="font-mono-tech text-[11px] text-zinc-500 shrink-0">· {shot.durationSeconds}s</span>
                </div>

                <div className="flex items-center gap-2.5">
                  {shot.lint && (
                    <button
                      type="button"
                      onClick={() => setExpandedLintId(isExpanded ? null : shot.id)}
                      className="inline-flex items-center gap-1.5 text-xs text-zinc-400 hover:text-white transition-colors"
                    >
                      <span
                        className={`h-1.5 w-1.5 rounded-full ${
                          shot.lint.score >= 85 ? 'bg-emerald-400' : 'bg-amber-400'
                        }`}
                      />
                      <span className="font-mono-tech text-[11px]">
                        {shot.lint.score}% · {shot.lint.wordCount}w
                      </span>
                      <ChevronDown className={`h-3 w-3 transition-transform ${isExpanded ? 'rotate-180' : ''}`} />
                    </button>
                  )}

                  <button
                    type="button"
                    onClick={() => handleGeneratePreviz(shot)}
                    disabled={previzLoadingId === shot.id || !campaign.heroAsset}
                    className="btn-secondary inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-[11px]"
                  >
                    {previzLoadingId === shot.id ? (
                      <RefreshCw className="h-3 w-3 animate-spin" />
                    ) : (
                      <ImageIcon className="h-3 w-3 text-zinc-400" />
                    )}
                    <span>{executionMode === 'live_gemini' ? 'Nano Banana Pre-Viz' : 'Pre-Viz'}</span>
                  </button>
                </div>
              </div>

              {matchedWorld.length > 0 && (
                <div className="flex flex-wrap items-center gap-2">
                  <span className="text-[11px] text-zinc-500">Bound ingredients:</span>
                  {matchedWorld.slice(0, 4).map((w) => (
                    <span
                      key={w.id}
                      className="inline-flex items-center gap-1.5 rounded-full border border-white/[0.08] bg-white/[0.03] pl-1 pr-2.5 py-0.5 text-[11px] text-zinc-300"
                    >
                      {w.imageUrl && (
                        <img src={w.imageUrl} alt={w.name} className="h-4 w-4 rounded-full object-cover" />
                      )}
                      <span>{w.name}</span>
                    </span>
                  ))}
                </div>
              )}

              <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-start">
                <div className={shot.previewImageUrl ? 'lg:col-span-8 space-y-2.5' : 'lg:col-span-12 space-y-2.5'}>
                  <textarea
                    rows={3}
                    value={shot.prompt}
                    onChange={(e) => handleEditPrompt(shot.id, e.target.value)}
                    onBlur={() => shot.prompt.trim() && handleRelint(shot)}
                    placeholder="Click Synthesize above to generate a strict R2V commercial prompt..."
                    className="studio-input w-full rounded-xl px-3.5 py-3 font-mono-tech text-xs text-zinc-200 leading-relaxed placeholder:text-zinc-600"
                  />

                  {isExpanded && shot.lint && (
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5 rounded-xl bg-white/[0.02] p-3 border border-white/[0.05]">
                      {shot.lint.checks.map((chk) => (
                        <div key={chk.id} className="flex items-center gap-2 text-[11px]">
                          {chk.passed ? (
                            <Check className="h-3 w-3 shrink-0 text-emerald-400" />
                          ) : (
                            <AlertCircle className="h-3 w-3 shrink-0 text-amber-400" />
                          )}
                          <span className={chk.passed ? 'text-zinc-300' : 'text-amber-300'}>{chk.label}</span>
                        </div>
                      ))}
                    </div>
                  )}
                </div>

                {shot.previewImageUrl && (
                  <div className="lg:col-span-4 overflow-hidden rounded-xl border border-white/[0.08] bg-black">
                    <img src={shot.previewImageUrl} alt={`Shot ${shot.index} preview`} className="w-full object-cover" />
                  </div>
                )}
              </div>
            </div>
          );
        })}
      </div>

      {/* Footer */}
      <div className="flex items-center justify-between pt-4 border-t border-white/[0.06]">
        <button type="button" onClick={onBack} className="btn-secondary inline-flex items-center gap-1.5 rounded-xl px-4 py-2.5 text-xs">
          <ArrowLeft className="h-3.5 w-3.5" />
          <span>Back</span>
        </button>
        <button
          type="button"
          onClick={() => {
            if (!allHavePrompts) {
              onError('Synthesize prompts for all shots before proceeding to Render.');
              return;
            }
            onError(null);
            onNext();
          }}
          className="btn-primary inline-flex items-center gap-2 rounded-xl px-5 py-2.5 text-xs"
        >
          <span>Continue to Render</span>
          <ArrowRight className="h-3.5 w-3.5" />
        </button>
      </div>
    </section>
  );
};
