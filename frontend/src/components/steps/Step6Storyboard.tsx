import React, { useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  Code2,
  Pencil,
  RefreshCw,
  Sparkles,
  Trash2,
  X,
} from 'lucide-react';
import { VISUAL_STYLES } from '../../constants';
import { api } from '../../lib/api';
import type { CampaignState, StoryboardFrame, StoryboardShot } from '../../types';

interface Step6StoryboardProps {
  campaign: CampaignState;
  onUpdate: (updater: (prev: CampaignState) => CampaignState) => void;
  onBack: () => void;
  onNext: () => void;
  onError: (msg: string | null) => void;
}

export const Step6Storyboard: React.FC<Step6StoryboardProps> = ({
  campaign,
  onUpdate,
  onBack,
  onNext,
  onError,
}) => {
  const [autofillingSceneId, setAutofillingSceneId] = useState<string | null>(null);
  const [autofillingAll, setAutofillingAll] = useState(false);
  const [renderingFrameIds, setRenderingFrameIds] = useState<Record<string, boolean>>({});
  const [promptOpenSceneId, setPromptOpenSceneId] = useState<string | null>(null);
  const [editingFrame, setEditingFrame] = useState<{ shot: StoryboardShot; frame: StoryboardFrame } | null>(null);

  const getSceneWorldAssets = (shot: StoryboardShot) =>
    campaign.worldAssets.filter(
      (w) =>
        w.imageAssetId &&
        ((shot.assignedWorldAssetIds && shot.assignedWorldAssetIds.includes(w.id)) ||
          w.sceneIndices.includes(shot.index))
    );

  const setSceneFrameCount = (shotId: string, count: number) => {
    const clamped = Math.max(1, Math.min(6, count));
    onUpdate((prev) => ({
      ...prev,
      shots: prev.shots.map((s) => (s.id === shotId ? { ...s, frameCount: clamped } : s)),
    }));
  };

  const renderSingleFrame = async (shot: StoryboardShot, frame: StoryboardFrame) => {
    setRenderingFrameIds((prev) => ({ ...prev, [frame.id]: true }));
    try {
      const sceneWorld = getSceneWorldAssets(shot);
      const res = await api.renderStoryboardFrame({
        sceneHeading: shot.sceneHeading || shot.title,
        frame,
        visualStyle: campaign.visualStyle,
        aspectRatio: campaign.aspectRatio,
        heroAssetId: campaign.heroAsset?.id || null,
        worldAssets: sceneWorld,
        brandPalette: campaign.brandPalette,
        styleGuidelines: campaign.styleGuidelines,
        adFormat: campaign.adFormat,
        activeSkills: campaign.activeSkills,
      });

      onUpdate((prev) => ({
        ...prev,
        shots: prev.shots.map((s) => {
          if (s.id !== shot.id) return s;
          const nextFrames = (s.frames || []).map((f) =>
            f.id === frame.id ? { ...f, imageAssetId: res.asset.id, imageUrl: res.asset.url } : f
          );
          return {
            ...s,
            frames: nextFrames,
            previewImageAssetId: nextFrames[0]?.imageAssetId || s.previewImageAssetId,
            previewImageUrl: nextFrames[0]?.imageUrl || s.previewImageUrl,
          };
        }),
      }));
    } catch (err) {
      onError(err instanceof Error ? err.message : `Failed to render frame ${frame.index}.`);
    } finally {
      setRenderingFrameIds((prev) => ({ ...prev, [frame.id]: false }));
    }
  };

  const autofillScene = async (shot: StoryboardShot) => {
    const desiredCount = shot.frameCount || 3;
    setAutofillingSceneId(shot.id);
    onError(null);
    try {
      const planned = await api.planSceneStoryboard({
        shot,
        frameCount: desiredCount,
        visualStyle: campaign.visualStyle,
        heroAssetId: campaign.heroAsset?.id || null,
        worldAssets: campaign.worldAssets,
        brandPalette: campaign.brandPalette,
        styleGuidelines: campaign.styleGuidelines,
        generationMode: campaign.generationMode,
        reasoningModel: campaign.reasoningModel,
        adFormat: campaign.adFormat,
        activeSkills: campaign.activeSkills,
      });

      onUpdate((prev) => ({
        ...prev,
        shots: prev.shots.map((s) =>
          s.id === shot.id
            ? {
                ...s,
                frameCount: desiredCount,
                frames: planned.frames,
                prompt: planned.scenePrompt,
                lint: planned.lint,
              }
            : s
        ),
      }));

      // Render each storyboard frame cleanly in sequence
      for (const frame of planned.frames) {
        await renderSingleFrame({ ...shot, frames: planned.frames }, frame);
      }
    } catch (err) {
      onError(err instanceof Error ? err.message : `Failed to autofill Scene ${shot.index}.`);
    } finally {
      setAutofillingSceneId(null);
    }
  };

  const handleAutofillAll = async () => {
    setAutofillingAll(true);
    onError(null);
    try {
      for (const shot of campaign.shots) {
        await autofillScene(shot);
      }
    } finally {
      setAutofillingAll(false);
    }
  };

  const handleDeleteFrame = (shotId: string, frameId: string) => {
    onUpdate((prev) => ({
      ...prev,
      shots: prev.shots.map((s) => {
        if (s.id !== shotId) return s;
        const remaining = (s.frames || [])
          .filter((f) => f.id !== frameId)
          .map((f, idx) => ({ ...f, index: idx + 1 }));
        return { ...s, frames: remaining, frameCount: Math.max(1, remaining.length) };
      }),
    }));
  };

  const handleSaveFrameEdit = async () => {
    if (!editingFrame) return;
    const { shot, frame } = editingFrame;
    onUpdate((prev) => ({
      ...prev,
      shots: prev.shots.map((s) =>
        s.id === shot.id
          ? { ...s, frames: (s.frames || []).map((f) => (f.id === frame.id ? frame : f)) }
          : s
      ),
    }));
    setEditingFrame(null);
    await renderSingleFrame(shot, frame);
  };

  const handleContinue = async () => {
    // Ensure every scene has a compiled R2V video prompt before entering Video Clips
    const missingPrompts = campaign.shots.some((s) => !s.prompt.trim());
    if (missingPrompts && campaign.heroAsset) {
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
          adFormat: campaign.adFormat,
          activeSkills: campaign.activeSkills,
        });
        const map = new Map(res.results.map((r) => [r.shotId, r]));
        onUpdate((prev) => ({
          ...prev,
          shots: prev.shots.map((s) => {
            const m = map.get(s.id);
            return m && !s.prompt.trim() ? { ...s, prompt: m.prompt, lint: m.lint } : s;
          }),
        }));
      } catch {
        // Non-blocking fallback
      }
    }
    onNext();
  };

  return (
    <section className="space-y-10">
      {/* Header matching cinema storyboard gallery */}
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl font-semibold text-white">Storyboard</h1>
          <p className="mt-1 text-sm text-zinc-400">
            Unite your script, supporting scene assets, and canonical Hero Product into visual beat-by-beat frames before rendering clips.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <div className="inline-flex items-center gap-2 text-xs text-zinc-400">
            <span>Style</span>
            <select
              value={campaign.visualStyle}
              onChange={(e) => onUpdate((prev) => ({ ...prev, visualStyle: e.target.value }))}
              className="studio-input rounded-lg px-3 py-1.5 text-xs text-zinc-100"
              aria-label="Visual style"
            >
              {VISUAL_STYLES.map((st) => (
                <option key={st} value={st}>
                  {st}
                </option>
              ))}
            </select>
          </div>

          <button
            type="button"
            onClick={handleAutofillAll}
            disabled={autofillingAll || Boolean(autofillingSceneId)}
            className="btn-primary inline-flex items-center gap-1.5 rounded-full px-4 py-1.5 text-xs"
          >
            {autofillingAll ? <RefreshCw className="h-3.5 w-3.5 animate-spin" /> : <Sparkles className="h-3.5 w-3.5" />}
            <span>{autofillingAll ? 'Autofilling...' : 'Autofill All Scenes'}</span>
          </button>
        </div>
      </div>

      {/* Stacked Per-Scene Storyboard Filmstrip Rows */}
      <div className="space-y-10">
        {campaign.shots.map((shot) => {
          const frames = shot.frames || [];
          const count = shot.frameCount || 3;
          const isSceneBusy = autofillingSceneId === shot.id;
          const isPromptOpen = promptOpenSceneId === shot.id;

          return (
            <div key={shot.id} className="space-y-3.5">
              {/* Scene Row Header */}
              <div className="flex flex-wrap items-end justify-between gap-3">
                <div>
                  <div className="font-mono-tech text-[11px] text-zinc-500">
                    Scene {String(shot.index).padStart(2, '0')}
                  </div>
                  <h2 className="text-base font-medium text-white mt-0.5">
                    {shot.sceneHeading || shot.title}
                  </h2>
                </div>

                <div className="flex items-center gap-2">
                  {/* Compact [ N ] frames box */}
                  <div className="inline-flex items-center gap-1.5 text-xs text-zinc-400">
                    <input
                      type="number"
                      min={1}
                      max={6}
                      value={count}
                      onChange={(e) => setSceneFrameCount(shot.id, Number(e.target.value) || 3)}
                      aria-label={`Frames for scene ${shot.index}`}
                      className="studio-input w-11 rounded-lg px-2 py-1 text-center font-mono-tech text-xs text-white"
                    />
                    <span className="text-[11px] text-zinc-500">frames</span>
                  </div>

                  {/* Autofill Scene pill */}
                  <button
                    type="button"
                    onClick={() => autofillScene(shot)}
                    disabled={isSceneBusy || autofillingAll}
                    className="inline-flex items-center gap-1.5 rounded-full bg-zinc-200 px-3.5 py-1.5 text-[11px] font-semibold text-[#09090B] hover:bg-white disabled:opacity-45 transition-colors"
                  >
                    {isSceneBusy ? <RefreshCw className="h-3 w-3 animate-spin" /> : <Sparkles className="h-3 w-3" />}
                    <span>Autofill Scene</span>
                  </button>

                  {/* Optional R2V Video Prompt inspector toggle */}
                  <button
                    type="button"
                    onClick={() => setPromptOpenSceneId(isPromptOpen ? null : shot.id)}
                    className={`rounded-lg p-1.5 transition-colors ${
                      isPromptOpen
                        ? 'bg-white text-[#09090B]'
                        : 'text-zinc-500 hover:bg-white/[0.06] hover:text-zinc-200'
                    }`}
                    title="Inspect / edit compiled R2V video prompt"
                  >
                    <Code2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>

              {/* Clean Horizontal Filmstrip Grid */}
              {frames.length > 0 ? (
                <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3.5">
                  {frames.map((frame) => {
                    const isFrameBusy = Boolean(renderingFrameIds[frame.id]);
                    return (
                      <div key={frame.id} className="group space-y-2">
                        <div className="relative aspect-video w-full overflow-hidden rounded-lg border border-white/[0.08] bg-[#111114] flex items-center justify-center">
                          {frame.imageUrl ? (
                            <img
                              src={frame.imageUrl}
                              alt={frame.title}
                              className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-[1.03]"
                            />
                          ) : (
                            <div className="flex flex-col items-center gap-1 text-zinc-500">
                              <RefreshCw className="h-3.5 w-3.5 animate-spin" />
                              <span className="text-[10px]">Rendering...</span>
                            </div>
                          )}

                          {isFrameBusy && frame.imageUrl && (
                            <div className="absolute inset-0 flex items-center justify-center bg-black/60 backdrop-blur-xs">
                              <RefreshCw className="h-4 w-4 animate-spin text-white" />
                            </div>
                          )}

                          {frame.featuresHeroProduct && (
                            <span className="pointer-events-none absolute top-1.5 left-1.5 rounded bg-black/75 px-1.5 py-0.5 font-mono-tech text-[9px] text-white backdrop-blur">
                              Hero
                            </span>
                          )}

                          {!isFrameBusy && (
                            <div className="absolute top-1.5 right-1.5 flex items-center gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                              <button
                                type="button"
                                onClick={() => renderSingleFrame(shot, frame)}
                                className="rounded bg-black/80 p-1 text-zinc-200 hover:bg-white hover:text-black transition-colors"
                                title="Regenerate frame"
                              >
                                <RefreshCw className="h-3 w-3" />
                              </button>
                              <button
                                type="button"
                                onClick={() => setEditingFrame({ shot, frame: { ...frame } })}
                                className="rounded bg-black/80 p-1 text-zinc-200 hover:bg-white hover:text-black transition-colors"
                                title="Edit beat & Hero placement"
                              >
                                <Pencil className="h-3 w-3" />
                              </button>
                              <button
                                type="button"
                                onClick={() => handleDeleteFrame(shot.id, frame.id)}
                                className="rounded bg-black/80 p-1 text-zinc-200 hover:bg-rose-500 hover:text-white transition-colors"
                                title="Remove frame"
                              >
                                <Trash2 className="h-3 w-3" />
                              </button>
                            </div>
                          )}
                        </div>

                        {/* Minimalist Caption matching screenshot: "01 Airplane Approaching Island" */}
                        <div className="flex items-baseline gap-1.5 px-0.5">
                          <span className="font-mono-tech text-[10px] text-zinc-500">
                            {String(frame.index).padStart(2, '0')}
                          </span>
                          <span className="truncate text-[11px] text-zinc-300" title={frame.title}>
                            {frame.title}
                          </span>
                        </div>
                      </div>
                    );
                  })}
                </div>
              ) : (
                <div className="rounded-xl border border-dashed border-white/[0.08] bg-white/[0.015] px-5 py-7 text-center">
                  <p className="text-xs text-zinc-500">
                    Click <span className="text-zinc-300 font-medium">Autofill Scene</span> to generate {count} visual storyboard frames combining your story and Hero Product.
                  </p>
                </div>
              )}

              {/* Optional Collapsible R2V Video Prompt Editor for this Scene */}
              {isPromptOpen && (
                <div className="studio-surface rounded-xl p-4 space-y-2">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-medium text-zinc-300">Compiled R2V Video Prompt (Scene {shot.index})</span>
                    {shot.lint && (
                      <span className="font-mono-tech text-[11px] text-emerald-400">
                        Guardrail score {shot.lint.score}% · {shot.lint.wordCount}w
                      </span>
                    )}
                  </div>
                  <textarea
                    rows={3}
                    value={shot.prompt}
                    onChange={(e) =>
                      onUpdate((prev) => ({
                        ...prev,
                        shots: prev.shots.map((s) => (s.id === shot.id ? { ...s, prompt: e.target.value } : s)),
                      }))
                    }
                    className="studio-input w-full rounded-lg px-3 py-2 font-mono-tech text-xs leading-relaxed"
                    placeholder="Auto-generated when you Autofill Scene or proceed to Video Clips..."
                  />
                </div>
              )}
            </div>
          );
        })}
      </div>

      {/* Frame Edit & Hero Product Toggle Modal */}
      {editingFrame && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 backdrop-blur-md p-4">
          <div className="w-full max-w-md rounded-2xl border border-white/10 bg-[#111114] p-6 space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="font-display text-sm font-semibold text-white">
                Edit Frame {String(editingFrame.frame.index).padStart(2, '0')}
              </h3>
              <button type="button" onClick={() => setEditingFrame(null)} className="text-zinc-500 hover:text-white">
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="space-y-1.5">
              <label className="text-xs text-zinc-400">Beat Title</label>
              <input
                type="text"
                value={editingFrame.frame.title}
                onChange={(e) =>
                  setEditingFrame({
                    ...editingFrame,
                    frame: { ...editingFrame.frame, title: e.target.value },
                  })
                }
                className="studio-input w-full rounded-xl px-3.5 py-2 text-xs"
              />
            </div>

            <div className="space-y-1.5">
              <label className="text-xs text-zinc-400">Visual Frame Composition</label>
              <textarea
                rows={3}
                value={editingFrame.frame.visualPrompt}
                onChange={(e) =>
                  setEditingFrame({
                    ...editingFrame,
                    frame: { ...editingFrame.frame, visualPrompt: e.target.value },
                  })
                }
                className="studio-input w-full rounded-xl px-3.5 py-2 text-xs leading-relaxed"
              />
            </div>

            <label className="studio-input flex cursor-pointer items-center justify-between rounded-xl px-3.5 py-2.5 text-xs">
              <span className="text-zinc-200">Feature Canonical Hero Product in this frame</span>
              <input
                type="checkbox"
                checked={editingFrame.frame.featuresHeroProduct}
                onChange={(e) =>
                  setEditingFrame({
                    ...editingFrame,
                    frame: { ...editingFrame.frame, featuresHeroProduct: e.target.checked },
                  })
                }
                className="h-4 w-4 accent-white"
              />
            </label>

            <div className="flex justify-end gap-2 pt-2">
              <button type="button" onClick={() => setEditingFrame(null)} className="btn-secondary rounded-lg px-3.5 py-2 text-xs">
                Cancel
              </button>
              <button type="button" onClick={handleSaveFrameEdit} className="btn-primary rounded-lg px-4 py-2 text-xs">
                Save &amp; Regenerate
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Footer */}
      <div className="flex items-center justify-between pt-4 border-t border-white/[0.06]">
        <button type="button" onClick={onBack} className="btn-secondary inline-flex items-center gap-1.5 rounded-xl px-4 py-2.5 text-xs">
          <ArrowLeft className="h-3.5 w-3.5" />
          <span>Back to Assets</span>
        </button>
        <button type="button" onClick={handleContinue} className="btn-primary inline-flex items-center gap-2 rounded-xl px-5 py-2.5 text-xs">
          <span>Continue to Video Clips</span>
          <ArrowRight className="h-3.5 w-3.5" />
        </button>
      </div>
    </section>
  );
};
