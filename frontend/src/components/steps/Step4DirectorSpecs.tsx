import React, { useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  ChevronDown,
  FileText,
  Film,
  RefreshCw,
  SlidersHorizontal,
  Sparkles,
} from 'lucide-react';
import {
  AD_FORMAT_OPTIONS,
  PRESET_CAMERAS,
  PRESET_LIGHTING,
  VIDEO_PROVIDERS,
} from '../../constants';
import { api } from '../../lib/api';
import type {
  CampaignState,
  GenerationMode,
  StoryboardShot,
  TransitionStyle,
  VideoProvider,
} from '../../types';

interface Step4Props {
  campaign: CampaignState;
  onUpdate: (updater: (prev: CampaignState) => CampaignState) => void;
  onBack: () => void;
  onNext: () => void;
  onOpenSkills?: () => void;
  onError: (msg: string | null) => void;
}

export const Step4DirectorSpecs: React.FC<Step4Props> = ({
  campaign,
  onUpdate,
  onBack,
  onNext,
  onOpenSkills,
  onError,
}) => {
  const [writing, setWriting] = useState(false);
  const [syncing, setSyncing] = useState(false);
  const [scriptDirty, setScriptDirty] = useState(false);
  const [activeTab, setActiveTab] = useState<'script' | 'scenes'>('script');
  const [expandedShotId, setExpandedShotId] = useState<string | null>(null);
  const [showDelivery, setShowDelivery] = useState(false);

  const handleWriteScript = async () => {
    if (!campaign.campaignConcept.trim()) {
      onError('Enter a director idea prompt first.');
      return;
    }
    setWriting(true);
    onError(null);
    try {
      const res = await api.generateDirectorScript({
        idea: campaign.campaignConcept.trim(),
        sceneCount: campaign.numberOfClips,
        durationPerScene: campaign.targetDurationSeconds,
        aspectRatio: campaign.aspectRatio,
        heroAssetId: campaign.heroAsset?.id || null,
        productAngleIds: campaign.productAngles.map((a) => a.id),
        brandPalette: campaign.brandPalette,
        styleGuidelines: campaign.styleGuidelines,
        reasoningModel: campaign.reasoningModel,
        adFormat: campaign.adFormat,
        activeSkills: campaign.activeSkills,
      });

      onUpdate((prev) => ({
        ...prev,
        scriptTitle: res.title,
        scriptText: res.scriptText,
        numberOfClips: res.shots.length,
        shots: res.shots.map((s, idx) => ({
          ...s,
          index: idx + 1,
          lint: null,
          previewImageAssetId: null,
          previewImageUrl: null,
          renderedVideoAssetId: null,
          renderedVideoUrl: null,
          interactionId: null,
        })),
        masterVideoAsset: null,
      }));
      setScriptDirty(false);
      setActiveTab('script');
    } catch (err) {
      onError(err instanceof Error ? err.message : 'Unable to generate script.');
    } finally {
      setWriting(false);
    }
  };

  const syncScriptToScenes = async (scriptToParse?: string): Promise<boolean> => {
    const text = (scriptToParse ?? campaign.scriptText).trim();
    if (!text) return true;
    setSyncing(true);
    onError(null);
    try {
      const parsed = await api.parseDirectorScript({
        scriptText: text,
        durationPerScene: campaign.targetDurationSeconds,
        productAngleIds: campaign.productAngles.map((a) => a.id),
        brandPalette: campaign.brandPalette,
      });
      onUpdate((prev) => ({
        ...prev,
        scriptTitle: parsed.title,
        numberOfClips: parsed.shots.length,
        shots: parsed.shots.map((s, idx) => ({
          ...s,
          index: idx + 1,
          lint: null,
          previewImageAssetId: null,
          previewImageUrl: null,
          renderedVideoAssetId: null,
          renderedVideoUrl: null,
          interactionId: null,
        })),
        masterVideoAsset: null,
      }));
      setScriptDirty(false);
      return true;
    } catch (err) {
      onError(err instanceof Error ? err.message : 'Unable to parse screenplay into scenes.');
      return false;
    } finally {
      setSyncing(false);
    }
  };

  const handleContinue = async () => {
    if (campaign.scriptText.trim() && scriptDirty) {
      const ok = await syncScriptToScenes();
      if (!ok) return;
    } else if (!campaign.scriptText.trim() && campaign.shots.every((s) => !s.scriptAction)) {
      // Auto-write a script seamlessly if user jumps forward right from an idea
      if (campaign.campaignConcept.trim()) {
        await handleWriteScript();
      }
    }
    onNext();
  };

  const updateShot = (shotId: string, patch: Partial<StoryboardShot>) => {
    onUpdate((prev) => ({
      ...prev,
      shots: prev.shots.map((s) => (s.id === shotId ? { ...s, ...patch } : s)),
    }));
  };

  const totalRuntime =
    campaign.shots.reduce((acc, s) => acc + s.durationSeconds, 0) +
    (campaign.includeEndCard ? 2.4 : 0);

  return (
    <section className="space-y-7">
      {/* Header */}
      <div>
        <h1 className="font-display text-2xl font-semibold text-white">Director &amp; Script</h1>
        <p className="mt-1 text-sm text-zinc-400">
          Start with a single idea. BrandCraft writes a screenplay and automatically breaks each scene into renderable shots.
        </p>
      </div>

      {/* Single Director Idea Prompt Card */}
      <div className="studio-surface rounded-2xl p-5 space-y-4">
        <div className="space-y-1.5">
          <label htmlFor="director-idea" className="text-xs font-medium text-zinc-300">
            Director&apos;s Idea
          </label>
          <textarea
            id="director-idea"
            rows={3}
            value={campaign.campaignConcept}
            onChange={(e) => onUpdate((prev) => ({ ...prev, campaignConcept: e.target.value }))}
            placeholder="Describe your story or ad idea in a sentence or two (e.g. 'A curious boy arrives in Puerto Rico and discovers a tiny magical singing frog by a glowing bioluminescent bay')..."
            className="studio-input w-full rounded-xl px-4 py-3 text-sm text-white leading-relaxed placeholder:text-zinc-500"
          />
        </div>

        {/* Commercial Ad Format Blueprint Picker + Gemini Skills Drawer Trigger */}
        <div className="space-y-2 pt-0.5">
          <div className="flex items-center justify-between gap-2">
            <span className="text-[11px] font-medium text-zinc-400">Commercial Ad Format</span>
            {onOpenSkills && (
              <button
                type="button"
                onClick={onOpenSkills}
                className="inline-flex items-center gap-1.5 rounded-lg border border-white/10 bg-white/[0.03] px-2.5 py-1 text-[11px] text-zinc-300 hover:border-white/25 hover:text-white transition-colors"
              >
                <Sparkles className="h-3 w-3 text-zinc-400" />
                <span>
                  Director Skills · {5 + campaign.activeSkills.length} active
                </span>
              </button>
            )}
          </div>
          <div className="flex flex-wrap items-center gap-1.5">
            {AD_FORMAT_OPTIONS.map((fmt) => {
              const selected = campaign.adFormat === fmt.id;
              return (
                <button
                  key={fmt.id}
                  type="button"
                  onClick={() =>
                    onUpdate((prev) => ({
                      ...prev,
                      adFormat: fmt.id,
                      transitionStyle: fmt.recommendedTransition,
                    }))
                  }
                  title={fmt.hint}
                  className={`rounded-lg px-2.5 py-1.5 text-[11px] font-medium transition-colors ${
                    selected
                      ? 'bg-white text-[#09090B]'
                      : 'border border-white/[0.07] bg-[#0C0C0F] text-zinc-400 hover:border-white/20 hover:text-zinc-200'
                  }`}
                >
                  {fmt.name}
                </button>
              );
            })}
          </div>
        </div>

        {/* Minimal Inline Controls + Write Script CTA */}
        <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
          <div className="flex flex-wrap items-center gap-2">
            {/* Scene count */}
            <div className="inline-flex items-center gap-1 rounded-xl border border-white/[0.07] bg-[#0C0C0F] p-1 text-[11px]">
              <span className="px-2 text-zinc-500">Scenes</span>
              {[2, 3, 4, 5].map((n) => (
                <button
                  key={n}
                  type="button"
                  onClick={() => onUpdate((prev) => ({ ...prev, numberOfClips: n }))}
                  className={`rounded-lg px-2.5 py-1 font-mono-tech transition-colors ${
                    campaign.numberOfClips === n
                      ? 'bg-white text-[#09090B] font-semibold'
                      : 'text-zinc-400 hover:text-white'
                  }`}
                >
                  {n}
                </button>
              ))}
            </div>

            {/* Duration per scene */}
            <div className="inline-flex items-center gap-1 rounded-xl border border-white/[0.07] bg-[#0C0C0F] p-1 text-[11px]">
              {[4, 5, 8].map((d) => (
                <button
                  key={d}
                  type="button"
                  onClick={() =>
                    onUpdate((prev) => ({
                      ...prev,
                      targetDurationSeconds: d,
                      shots: prev.shots.map((s) => ({ ...s, durationSeconds: d })),
                    }))
                  }
                  className={`rounded-lg px-2 py-1 font-mono-tech transition-colors ${
                    campaign.targetDurationSeconds === d
                      ? 'bg-white text-[#09090B] font-semibold'
                      : 'text-zinc-400 hover:text-white'
                  }`}
                >
                  {d}s
                </button>
              ))}
            </div>

            {/* Aspect Ratio */}
            <div className="inline-flex items-center gap-1 rounded-xl border border-white/[0.07] bg-[#0C0C0F] p-1 text-[11px]">
              {(['16:9', '9:16'] as const).map((ar) => (
                <button
                  key={ar}
                  type="button"
                  onClick={() => onUpdate((prev) => ({ ...prev, aspectRatio: ar }))}
                  className={`rounded-lg px-2.5 py-1 font-mono-tech transition-colors ${
                    campaign.aspectRatio === ar
                      ? 'bg-white text-[#09090B] font-semibold'
                      : 'text-zinc-400 hover:text-white'
                  }`}
                >
                  {ar}
                </button>
              ))}
            </div>
          </div>

          <button
            type="button"
            onClick={handleWriteScript}
            disabled={writing || !campaign.campaignConcept.trim()}
            className="btn-primary inline-flex items-center gap-2 rounded-xl px-5 py-2.5 text-xs"
          >
            {writing ? <RefreshCw className="h-3.5 w-3.5 animate-spin" /> : <Sparkles className="h-3.5 w-3.5" />}
            <span>{writing ? 'Writing Script...' : campaign.scriptText ? 'Rewrite Script' : 'Write Script'}</span>
          </button>
        </div>
      </div>

      {/* Screenplay & Auto-Parsed Scene Breakdown Workspace */}
      <div className="studio-surface rounded-2xl overflow-hidden">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-white/[0.06] bg-white/[0.015] px-5 py-3">
          <div className="flex items-center gap-4">
            <button
              type="button"
              onClick={() => setActiveTab('script')}
              className={`inline-flex items-center gap-1.5 text-xs font-medium transition-colors ${
                activeTab === 'script' ? 'text-white' : 'text-zinc-500 hover:text-zinc-300'
              }`}
            >
              <FileText className="h-3.5 w-3.5" />
              <span>Screenplay</span>
            </button>
            <button
              type="button"
              onClick={async () => {
                if (scriptDirty && campaign.scriptText.trim()) {
                  await syncScriptToScenes();
                }
                setActiveTab('scenes');
              }}
              className={`inline-flex items-center gap-1.5 text-xs font-medium transition-colors ${
                activeTab === 'scenes' ? 'text-white' : 'text-zinc-500 hover:text-zinc-300'
              }`}
            >
              <Film className="h-3.5 w-3.5" />
              <span>Scene Breakdown ({campaign.shots.length})</span>
            </button>
          </div>

          <div className="flex items-center gap-3">
            <span className="font-mono-tech text-[11px] text-zinc-500">
              {campaign.shots.length} scenes · {totalRuntime.toFixed(1)}s total
            </span>
            {scriptDirty && (
              <button
                type="button"
                onClick={() => syncScriptToScenes()}
                disabled={syncing}
                className="btn-secondary inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1 text-[11px]"
              >
                {syncing && <RefreshCw className="h-3 w-3 animate-spin" />}
                <span>Sync to Scenes</span>
              </button>
            )}
          </div>
        </div>

        {activeTab === 'script' ? (
          <div className="p-5">
            <textarea
              rows={15}
              value={campaign.scriptText}
              onChange={(e) => {
                setScriptDirty(true);
                onUpdate((prev) => ({ ...prev, scriptText: e.target.value }));
              }}
              placeholder={
                'Click "Write Script" above to generate a formatted screenplay from your idea — or paste your own screenplay right here:\n\nTITLE\n\nEXT. LOCATION - DAY\n\nVisual action description...\n\nCHARACTER\n(tone)\nDialogue line...\n\nFADE TO BLACK:'
              }
              className="w-full rounded-xl border border-white/[0.06] bg-[#0B0B0E] px-6 py-5 font-mono-tech text-xs text-zinc-200 leading-7 placeholder:text-zinc-600 focus:border-white/25 focus:outline-none resize-y"
            />
            <p className="mt-2.5 text-[11px] text-zinc-500">
              Edit freely or paste any screenplay using <span className="font-mono-tech text-zinc-400">EXT. / INT.</span> scene headings — each scene automatically becomes a shot for R2V Prompt Synthesis &amp; Rendering.
            </p>
          </div>
        ) : (
          <div className="divide-y divide-white/[0.06]">
            {campaign.shots.map((shot) => {
              const isExpanded = expandedShotId === shot.id;
              return (
                <div key={shot.id} className="p-5 space-y-3">
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div className="space-y-1 min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="font-mono-tech text-[11px] text-zinc-500">0{shot.index}</span>
                        <span className="font-mono-tech text-xs font-semibold text-white">
                          {shot.sceneHeading || shot.title.toUpperCase()}
                        </span>
                      </div>
                      {shot.scriptAction && (
                        <p className="text-xs text-zinc-300 leading-relaxed">{shot.scriptAction}</p>
                      )}
                      {shot.dialogue && (
                        <p className="font-mono-tech text-[11px] text-zinc-400 pt-0.5">{shot.dialogue}</p>
                      )}
                    </div>

                    <div className="flex items-center gap-2 shrink-0">
                      <select
                        value={shot.durationSeconds}
                        onChange={(e) => updateShot(shot.id, { durationSeconds: Number(e.target.value) })}
                        className="studio-input rounded-lg px-2 py-1 font-mono-tech text-[11px]"
                        aria-label={`Shot ${shot.index} duration`}
                      >
                        {[3, 4, 5, 6, 8, 10, 12, 15].map((d) => (
                          <option key={d} value={d}>
                            {d}s
                          </option>
                        ))}
                      </select>
                      <button
                        type="button"
                        onClick={() => setExpandedShotId(isExpanded ? null : shot.id)}
                        className="btn-secondary rounded-lg px-2.5 py-1 text-[11px]"
                      >
                        {isExpanded ? 'Hide camera' : 'Camera'}
                      </button>
                    </div>
                  </div>

                  {isExpanded && (
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-3 border-t border-white/[0.05]">
                      <div className="space-y-1">
                        <label className="text-[11px] text-zinc-500">Camera Motion</label>
                        <select
                          value={PRESET_CAMERAS.includes(shot.cameraTrajectory) ? shot.cameraTrajectory : '__custom__'}
                          onChange={(e) => {
                            if (e.target.value !== '__custom__') updateShot(shot.id, { cameraTrajectory: e.target.value });
                          }}
                          className="studio-input w-full rounded-lg px-2.5 py-1.5 text-xs"
                        >
                          {PRESET_CAMERAS.map((c) => (
                            <option key={c} value={c}>
                              {c}
                            </option>
                          ))}
                          {!PRESET_CAMERAS.includes(shot.cameraTrajectory) && (
                            <option value="__custom__">{shot.cameraTrajectory}</option>
                          )}
                        </select>
                      </div>
                      <div className="space-y-1">
                        <label className="text-[11px] text-zinc-500">Lighting</label>
                        <select
                          value={PRESET_LIGHTING.includes(shot.lightingSetup) ? shot.lightingSetup : '__custom__'}
                          onChange={(e) => {
                            if (e.target.value !== '__custom__') updateShot(shot.id, { lightingSetup: e.target.value });
                          }}
                          className="studio-input w-full rounded-lg px-2.5 py-1.5 text-xs"
                        >
                          {PRESET_LIGHTING.map((l) => (
                            <option key={l} value={l}>
                              {l}
                            </option>
                          ))}
                          {!PRESET_LIGHTING.includes(shot.lightingSetup) && (
                            <option value="__custom__">{shot.lightingSetup}</option>
                          )}
                        </select>
                      </div>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Quiet Collapsible Delivery & Video Engine Settings */}
      <div className="studio-surface rounded-2xl px-5 py-3.5">
        <button
          type="button"
          onClick={() => setShowDelivery((v) => !v)}
          className="flex w-full items-center justify-between text-xs text-zinc-400 hover:text-zinc-200 transition-colors"
        >
          <span className="inline-flex items-center gap-2">
            <SlidersHorizontal className="h-3.5 w-3.5" />
            <span>
              Delivery &amp; Engine Settings —{' '}
              <span className="font-mono-tech text-zinc-300">
                {campaign.generationMode.toUpperCase()} · {campaign.resolution} · {campaign.transitionStyle} ·{' '}
                {VIDEO_PROVIDERS.find((p) => p.id === campaign.provider)?.name}
              </span>
            </span>
          </span>
          <ChevronDown className={`h-4 w-4 transition-transform ${showDelivery ? 'rotate-180' : ''}`} />
        </button>

        {showDelivery && (
          <div className="mt-4 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5 pt-3.5 border-t border-white/[0.06]">
            <div className="space-y-1">
              <label className="text-[11px] text-zinc-500">Generation Mode</label>
              <select
                value={campaign.generationMode}
                onChange={(e) => onUpdate((prev) => ({ ...prev, generationMode: e.target.value as GenerationMode }))}
                className="studio-input w-full rounded-lg px-2.5 py-2 text-xs"
              >
                <option value="r2v">Ingredients R2V (Up to 6 refs)</option>
                <option value="i2v_first_frame">First-Frame I2V</option>
                <option value="i2v_loop">Seamless Keyframe Loop</option>
              </select>
            </div>
            <div className="space-y-1">
              <label className="text-[11px] text-zinc-500">Video Provider</label>
              <select
                value={campaign.provider}
                onChange={(e) => {
                  const p = e.target.value as VideoProvider;
                  const found = VIDEO_PROVIDERS.find((x) => x.id === p);
                  onUpdate((prev) => ({ ...prev, provider: p, videoModel: found?.models[0] || 'gemini-omni-1.2-flash' }));
                }}
                className="studio-input w-full rounded-lg px-2.5 py-2 text-xs"
              >
                {VIDEO_PROVIDERS.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.name}
                  </option>
                ))}
              </select>
            </div>
            <div className="space-y-1">
              <label className="text-[11px] text-zinc-500">Resolution &amp; Transition</label>
              <div className="grid grid-cols-2 gap-2">
                <select
                  value={campaign.resolution}
                  onChange={(e) =>
                    onUpdate((prev) => ({ ...prev, resolution: e.target.value as CampaignState['resolution'] }))
                  }
                  className="studio-input rounded-lg px-2 py-2 font-mono-tech text-xs"
                >
                  <option value="360p">360p</option>
                  <option value="720p">720p</option>
                  <option value="1080p">1080p</option>
                  <option value="4k">4K</option>
                </select>
                <select
                  value={campaign.transitionStyle}
                  onChange={(e) => onUpdate((prev) => ({ ...prev, transitionStyle: e.target.value as TransitionStyle }))}
                  className="studio-input rounded-lg px-2 py-2 text-xs"
                >
                  <option value="crossfade">Crossfade</option>
                  <option value="dip_black">Dip Black</option>
                  <option value="cut">Hard Cut</option>
                </select>
              </div>
            </div>
            <div className="space-y-1">
              <label className="text-[11px] text-zinc-500">Outro End-Card</label>
              <label className="studio-input flex cursor-pointer items-center justify-between rounded-lg px-3 py-2 text-xs">
                <span className="text-zinc-300">Branded Outro (+2.4s)</span>
                <input
                  type="checkbox"
                  checked={campaign.includeEndCard}
                  onChange={(e) => onUpdate((prev) => ({ ...prev, includeEndCard: e.target.checked }))}
                  className="h-3.5 w-3.5 accent-white"
                />
              </label>
            </div>
          </div>
        )}
      </div>

      {/* Footer */}
      <div className="flex items-center justify-between pt-4 border-t border-white/[0.06]">
        <button type="button" onClick={onBack} className="btn-secondary inline-flex items-center gap-1.5 rounded-xl px-4 py-2.5 text-xs">
          <ArrowLeft className="h-3.5 w-3.5" />
          <span>Back</span>
        </button>
        <button
          type="button"
          onClick={handleContinue}
          disabled={syncing || writing}
          className="btn-primary inline-flex items-center gap-2 rounded-xl px-5 py-2.5 text-xs"
        >
          <span>{syncing ? 'Syncing Script...' : 'Continue to Scene Assets'}</span>
          <ArrowRight className="h-3.5 w-3.5" />
        </button>
      </div>
    </section>
  );
};
