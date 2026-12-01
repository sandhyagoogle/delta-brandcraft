import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  Download,
  Film,
  Image as ImageIcon,
  Lock,
  Mic,
  Pencil,
  Play,
  Plus,
  RefreshCw,
  Scissors,
  Sparkles,
  Square,
  Volume2,
  Wand2,
} from 'lucide-react';
import { DEFAULT_BRAND_VOICE } from '../../constants';
import { api } from '../../lib/api';
import { renderStudioPreviewClip } from '../../lib/videoCompositor';
import { buildDefaultCommercialVideoPrompt, parseFourPartVideoPrompt } from '../../lib/videoPrompt';
import { playAudioUrl, speakBrowserVoicePreview, stopVoiceAudition } from '../../lib/voicePreview';
import type { CampaignState, StoryboardFrame, StoryboardShot, WorldAsset } from '../../types';

interface Step6Props {
  campaign: CampaignState;
  executionMode: 'live_gemini' | 'studio_preview';
  onUpdate: (updater: (prev: CampaignState) => CampaignState) => void;
  onBack: () => void;
  onNext: () => void;
  onChangeVoice: () => void;
  onError: (msg: string | null) => void;
}

interface ClipWorkItem {
  clipKey: string;
  globalShotNumber: number;
  shot: StoryboardShot;
  frame: StoryboardFrame | null;
  title: string;
  sceneHeading: string;
  ingredientImageAssetId: string | null;
  ingredientImageUrl: string | null;
  visualDescription: string;
  cameraAndMotion: string;
  motionPrompt: string;
  voiceoverText: string;
  voiceoverAssetId: string | null;
  voiceoverUrl: string | null;
  includeHeroProduct: boolean;
  matchedWorldAssets: WorldAsset[];
  renderedVideoAssetId: string | null;
  renderedVideoUrl: string | null;
  interactionId: string | null;
  renderMode: string | null;
}

export const Step6VideoRender: React.FC<Step6Props> = ({
  campaign,
  executionMode,
  onUpdate,
  onBack,
  onNext,
  onChangeVoice,
  onError,
}) => {
  const [sceneFilter, setSceneFilter] = useState<string>('all');
  const [renderingKey, setRenderingKey] = useState<string | null>(null);
  const [renderProgress, setRenderProgress] = useState<Record<string, number>>({});
  const [queueRunning, setQueueRunning] = useState(false);
  const [queueProgress, setQueueProgress] = useState({ done: 0, total: 0 });
  const stopQueueRef = useRef(false);

  const [editingPromptKey, setEditingPromptKey] = useState<string | null>(null);
  const [autoPromptingKey, setAutoPromptingKey] = useState<string | null>(null);
  const [voLoadingKey, setVoLoadingKey] = useState<string | null>(null);
  const [voPlayingKey, setVoPlayingKey] = useState<string | null>(null);
  const [heroToggleOverride, setHeroToggleOverride] = useState<Record<string, boolean>>({});
  const [refineKey, setRefineKey] = useState<string | null>(null);
  const [refineInstruction, setRefineInstruction] = useState('');
  const [refining, setRefining] = useState(false);

  const lockedVoice = campaign.styleGuidelines.brandVoice || DEFAULT_BRAND_VOICE;

  useEffect(() => {
    return () => stopVoiceAudition();
  }, []);

  // Flatten Storyboard Frames across all scenes into sequential clip work items
  // (or gracefully fall back to 1 clip per scene if a scene hasn't autofilled storyboard frames yet)
  const allClips: ClipWorkItem[] = useMemo(() => {
    const list: ClipWorkItem[] = [];
    let counter = 1;

    for (const shot of campaign.shots) {
      const sceneWorld = campaign.worldAssets.filter(
        (w) =>
          w.imageAssetId &&
          ((shot.assignedWorldAssetIds && shot.assignedWorldAssetIds.includes(w.id)) ||
            w.sceneIndices.includes(shot.index))
      );

      const frames = shot.frames || [];
      if (frames.length > 0) {
        for (let fi = 0; fi < frames.length; fi++) {
          const frame = frames[fi];
          const clipKey = `${shot.id}::${frame.id}`;
          const defaultHero = true; // Hero product is always available as an ingredient (user can toggle off per clip)
          const includeHero = heroToggleOverride[clipKey] ?? defaultHero;
          // Assign scene dialogue cleanly to first frame unless overridden per frame
          const defaultVoText =
            frame.voiceoverText !== undefined
              ? frame.voiceoverText
              : fi === 0
              ? shot.dialogue || ''
              : '';
          const fallbackPrompt =
            frame.videoMotionPrompt ||
            buildDefaultCommercialVideoPrompt({
              shotTitle: frame.title,
              durationSeconds: campaign.targetDurationSeconds || shot.durationSeconds,
              sceneHeading: shot.sceneHeading || shot.title,
              cameraAngle: frame.cameraAngle,
              cameraTrajectory: shot.cameraTrajectory,
              visualBeat: frame.visualPrompt || shot.scriptAction || shot.backgroundScene,
              lightingSetup: shot.lightingSetup,
              dialogue: defaultVoText,
              palette: campaign.brandPalette,
              guidelines: campaign.styleGuidelines,
              voice: lockedVoice,
              music: campaign.brandMusic,
              musicCue: frame.musicCue || shot.musicCue,
              generationMode: campaign.generationMode,
              hasStoryboardFrame: Boolean(frame.imageAssetId),
              includeHeroProduct: Boolean(campaign.heroAsset) && includeHero,
              worldAssets: sceneWorld,
              angleCount: shot.assignedAngleIds.length || Math.min(2, campaign.productAngles.length),
            });

          list.push({
            clipKey,
            globalShotNumber: counter++,
            shot,
            frame,
            title: frame.title,
            sceneHeading: shot.sceneHeading || shot.title,
            ingredientImageAssetId: frame.imageAssetId || campaign.heroAsset?.id || null,
            ingredientImageUrl: frame.imageUrl || campaign.heroAsset?.url || null,
            visualDescription: frame.visualPrompt || shot.scriptAction || shot.backgroundScene,
            cameraAndMotion: `${frame.cameraAngle} · ${shot.cameraTrajectory}`,
            motionPrompt: fallbackPrompt,
            voiceoverText: defaultVoText,
            voiceoverAssetId: frame.voiceoverAssetId || null,
            voiceoverUrl: frame.voiceoverUrl || null,
            includeHeroProduct: includeHero,
            matchedWorldAssets: sceneWorld,
            renderedVideoAssetId: frame.renderedVideoAssetId || null,
            renderedVideoUrl: frame.renderedVideoUrl || null,
            interactionId: frame.interactionId || null,
            renderMode: frame.renderMode || null,
          });
        }
      } else {
        const clipKey = `${shot.id}::scene`;
        const includeHero = heroToggleOverride[clipKey] ?? true;
        list.push({
          clipKey,
          globalShotNumber: counter++,
          shot,
          frame: null,
          title: shot.title,
          sceneHeading: shot.sceneHeading || shot.title,
          ingredientImageAssetId: shot.previewImageAssetId || campaign.heroAsset?.id || null,
          ingredientImageUrl: shot.previewImageUrl || campaign.heroAsset?.url || null,
          visualDescription: shot.scriptAction || shot.backgroundScene,
          cameraAndMotion: shot.cameraTrajectory,
          motionPrompt:
            shot.prompt ||
            buildDefaultCommercialVideoPrompt({
              shotTitle: shot.title,
              durationSeconds: campaign.targetDurationSeconds || shot.durationSeconds,
              sceneHeading: shot.sceneHeading || shot.title,
              cameraAngle: shot.role || 'Eye-level commercial hero framing',
              cameraTrajectory: shot.cameraTrajectory,
              visualBeat: shot.scriptAction || shot.backgroundScene,
              lightingSetup: shot.lightingSetup,
              dialogue: shot.dialogue || '',
              palette: campaign.brandPalette,
              guidelines: campaign.styleGuidelines,
              voice: lockedVoice,
              music: campaign.brandMusic,
              musicCue: shot.musicCue,
              generationMode: campaign.generationMode,
              hasStoryboardFrame: Boolean(shot.previewImageAssetId),
              includeHeroProduct: Boolean(campaign.heroAsset) && includeHero,
              worldAssets: sceneWorld,
              angleCount: shot.assignedAngleIds.length || Math.min(2, campaign.productAngles.length),
            }),
          voiceoverText: shot.dialogue || '',
          voiceoverAssetId: shot.voiceoverAssetId || null,
          voiceoverUrl: shot.voiceoverUrl || null,
          includeHeroProduct: includeHero,
          matchedWorldAssets: sceneWorld,
          renderedVideoAssetId: shot.renderedVideoAssetId || null,
          renderedVideoUrl: shot.renderedVideoUrl || null,
          interactionId: shot.interactionId || null,
          renderMode: shot.renderMode || null,
        });
      }
    }
    return list;
  }, [
    campaign.shots,
    campaign.worldAssets,
    campaign.heroAsset,
    campaign.productAngles,
    campaign.brandPalette,
    campaign.styleGuidelines,
    campaign.brandMusic,
    campaign.generationMode,
    campaign.targetDurationSeconds,
    lockedVoice,
    heroToggleOverride,
  ]);

  const visibleClips = useMemo(
    () => (sceneFilter === 'all' ? allClips : allClips.filter((c) => c.shot.id === sceneFilter)),
    [allClips, sceneFilter]
  );

  const renderedClips = useMemo(() => allClips.filter((c) => Boolean(c.renderedVideoUrl)), [allClips]);

  const patchClipResult = (
    item: ClipWorkItem,
    patch: {
      renderedVideoAssetId?: string | null;
      renderedVideoUrl?: string | null;
      interactionId?: string | null;
      renderMode?: string | null;
      motionPrompt?: string;
      voiceoverText?: string;
      voiceoverAssetId?: string | null;
      voiceoverUrl?: string | null;
    }
  ) => {
    onUpdate((prev) => ({
      ...prev,
      shots: prev.shots.map((s) => {
        if (s.id !== item.shot.id) return s;
        if (item.frame) {
          const nextFrames = (s.frames || []).map((f) => {
            if (f.id !== item.frame!.id) return f;
            return {
              ...f,
              ...(patch.motionPrompt !== undefined ? { videoMotionPrompt: patch.motionPrompt } : {}),
              ...(patch.voiceoverText !== undefined ? { voiceoverText: patch.voiceoverText } : {}),
              ...(patch.voiceoverAssetId !== undefined ? { voiceoverAssetId: patch.voiceoverAssetId } : {}),
              ...(patch.voiceoverUrl !== undefined ? { voiceoverUrl: patch.voiceoverUrl } : {}),
              ...(patch.renderedVideoAssetId !== undefined ? { renderedVideoAssetId: patch.renderedVideoAssetId } : {}),
              ...(patch.renderedVideoUrl !== undefined ? { renderedVideoUrl: patch.renderedVideoUrl } : {}),
              ...(patch.interactionId !== undefined ? { interactionId: patch.interactionId } : {}),
              ...(patch.renderMode !== undefined ? { renderMode: patch.renderMode } : {}),
            };
          });
          // Also keep shot's first rendered clip synced for convenience
          const firstRendered = nextFrames.find((f) => f.renderedVideoUrl);
          return {
            ...s,
            frames: nextFrames,
            renderedVideoAssetId: firstRendered?.renderedVideoAssetId || s.renderedVideoAssetId,
            renderedVideoUrl: firstRendered?.renderedVideoUrl || s.renderedVideoUrl,
          };
        }
        return {
          ...s,
          ...(patch.motionPrompt !== undefined ? { prompt: patch.motionPrompt } : {}),
          ...(patch.voiceoverText !== undefined ? { dialogue: patch.voiceoverText } : {}),
          ...(patch.voiceoverAssetId !== undefined ? { voiceoverAssetId: patch.voiceoverAssetId } : {}),
          ...(patch.voiceoverUrl !== undefined ? { voiceoverUrl: patch.voiceoverUrl } : {}),
          ...(patch.renderedVideoAssetId !== undefined ? { renderedVideoAssetId: patch.renderedVideoAssetId } : {}),
          ...(patch.renderedVideoUrl !== undefined ? { renderedVideoUrl: patch.renderedVideoUrl } : {}),
          ...(patch.interactionId !== undefined ? { interactionId: patch.interactionId } : {}),
          ...(patch.renderMode !== undefined ? { renderMode: patch.renderMode } : {}),
        };
      }),
    }));
  };

  const handleSynthesizeClipVo = async (item: ClipWorkItem, autoPlay = true) => {
    const line = item.voiceoverText.trim();
    if (!line) {
      onError('Enter a voiceover line for this clip first.');
      return;
    }

    if (voPlayingKey === item.clipKey) {
      stopVoiceAudition();
      setVoPlayingKey(null);
      return;
    }

    stopVoiceAudition();
    setVoLoadingKey(item.clipKey);
    onError(null);
    try {
      const res = await api.synthesizeVoice({
        text: line,
        voiceId: lockedVoice.voiceId,
        voiceStyle: lockedVoice.voiceStyle,
        brandName: campaign.styleGuidelines.brandName,
        label: `clip_${String(item.globalShotNumber).padStart(2, '0')}_${lockedVoice.voiceId.toLowerCase()}`,
      });
      if (res.mode === 'live_gemini_tts' && res.asset) {
        patchClipResult(item, {
          voiceoverAssetId: res.asset.id,
          voiceoverUrl: res.asset.url,
        });
        if (autoPlay) {
          setVoPlayingKey(item.clipKey);
          playAudioUrl(res.asset.url, () => setVoPlayingKey(null));
        }
      } else if (autoPlay) {
        setVoPlayingKey(item.clipKey);
        speakBrowserVoicePreview(res.text, res.voiceProfile, () => setVoPlayingKey(null));
      }
    } catch (err) {
      onError(err instanceof Error ? err.message : 'Unable to generate clip voiceover.');
      setVoPlayingKey(null);
    } finally {
      setVoLoadingKey(null);
    }
  };

  const handleAutoPrompt = async (item: ClipWorkItem) => {
    setAutoPromptingKey(item.clipKey);
    onError(null);
    try {
      const syntheticFrame: StoryboardFrame = item.frame || {
        id: 'scene_frame',
        index: 1,
        title: item.title,
        visualPrompt: item.visualDescription,
        cameraAngle: item.cameraAndMotion,
        featuresHeroProduct: item.includeHeroProduct,
        worldAssetIds: item.matchedWorldAssets.map((w) => w.id),
      };
      const res = await api.autoMotionPrompt({
        sceneHeading: item.sceneHeading,
        scriptAction: item.shot.scriptAction || item.visualDescription,
        dialogue: item.voiceoverText,
        frame: { ...syntheticFrame, voiceoverText: item.voiceoverText },
        brandPalette: campaign.brandPalette,
        styleGuidelines: campaign.styleGuidelines,
        generationMode: campaign.generationMode,
        includeHeroProduct: item.includeHeroProduct,
        worldAssets: item.matchedWorldAssets,
        durationSeconds: campaign.targetDurationSeconds || item.shot.durationSeconds,
        angleCount: item.shot.assignedAngleIds.length || Math.min(2, campaign.productAngles.length),
        musicTitle: campaign.brandMusic?.enabled ? campaign.brandMusic.title : null,
        adFormat: campaign.adFormat,
        activeSkills: campaign.activeSkills,
      });
      patchClipResult(item, { motionPrompt: res.prompt });
    } catch (err) {
      onError(err instanceof Error ? err.message : 'Auto-Prompt failed.');
    } finally {
      setAutoPromptingKey(null);
    }
  };

  const renderSingleClip = async (item: ClipWorkItem) => {
    setRenderingKey(item.clipKey);
    setRenderProgress((p) => ({ ...p, [item.clipKey]: 10 }));
    onError(null);

    try {
      const assignedAngles =
        item.shot.assignedAngleIds.length > 0
          ? item.shot.assignedAngleIds
          : campaign.productAngles.map((a) => a.id).slice(0, 2);

      const shotPayload: StoryboardShot = {
        ...item.shot,
        title: item.title,
        dialogue: item.voiceoverText,
        durationSeconds: campaign.targetDurationSeconds,
        prompt: item.motionPrompt,
        cameraTrajectory: item.cameraAndMotion,
      };

      const res = await api.renderShot({
        heroAssetId: campaign.heroAsset?.id || null,
        storyboardFrameAssetId: item.frame?.imageAssetId || item.shot.previewImageAssetId || null,
        includeHeroProduct: Boolean(campaign.heroAsset) && item.includeHeroProduct,
        angleAssetIds: assignedAngles,
        worldAssetRefs: item.matchedWorldAssets.slice(0, 3),
        shot: shotPayload,
        brandPalette: campaign.brandPalette,
        styleGuidelines: campaign.styleGuidelines,
        brandVoice: lockedVoice,
        musicTitle: campaign.brandMusic?.enabled ? campaign.brandMusic.title : null,
        aspectRatio: campaign.aspectRatio,
        resolution: campaign.resolution,
        generationMode: campaign.generationMode,
        provider: campaign.provider,
        videoModel: campaign.videoModel,
        adFormat: campaign.adFormat,
        activeSkills: campaign.activeSkills,
      });

      // If Dedicated Studio Voiceover mode is active in Live Gemini Mode and this clip has narration,
      // synthesize its single-voice WAV track automatically alongside the clip
      if (
        executionMode === 'live_gemini' &&
        lockedVoice.voiceMode === 'dedicated_vo' &&
        item.voiceoverText.trim() &&
        !item.voiceoverUrl
      ) {
        try {
          const voRes = await api.synthesizeVoice({
            text: item.voiceoverText.trim(),
            voiceId: lockedVoice.voiceId,
            voiceStyle: lockedVoice.voiceStyle,
            brandName: campaign.styleGuidelines.brandName,
            label: `clip_${String(item.globalShotNumber).padStart(2, '0')}_${lockedVoice.voiceId.toLowerCase()}`,
          });
          if (voRes.mode === 'live_gemini_tts' && voRes.asset) {
            patchClipResult(item, {
              voiceoverAssetId: voRes.asset.id,
              voiceoverUrl: voRes.asset.url,
            });
          }
        } catch {
          // Keep clip video result even if optional TTS fails
        }
      }

      if (res.mode === 'studio_preview' && res.recipe) {
        const blob = await renderStudioPreviewClip(res.recipe, (pct) => {
          setRenderProgress((p) => ({ ...p, [item.clipKey]: Math.max(15, pct) }));
        });
        const uploaded = await api.uploadRenderVideo(blob, `clip_${String(item.globalShotNumber).padStart(2, '0')}`);
        patchClipResult(item, {
          renderedVideoAssetId: uploaded.id,
          renderedVideoUrl: uploaded.url,
          renderMode: 'studio_preview',
          interactionId: null,
        });
      } else if (res.asset) {
        patchClipResult(item, {
          renderedVideoAssetId: res.asset.id,
          renderedVideoUrl: res.asset.url,
          interactionId: res.interactionId || null,
          renderMode: res.mode,
        });
      }
      setRenderProgress((p) => ({ ...p, [item.clipKey]: 100 }));
    } catch (err) {
      onError(err instanceof Error ? err.message : `Failed to generate Shot #${item.globalShotNumber}.`);
    } finally {
      setRenderingKey(null);
    }
  };

  const handleRunQueue = async () => {
    stopQueueRef.current = false;
    setQueueRunning(true);
    setQueueProgress({ done: 0, total: visibleClips.length });
    onError(null);
    try {
      for (let i = 0; i < visibleClips.length; i++) {
        if (stopQueueRef.current) break;
        await renderSingleClip(visibleClips[i]);
        setQueueProgress({ done: i + 1, total: visibleClips.length });
      }
    } finally {
      setQueueRunning(false);
    }
  };

  const handleStopQueue = () => {
    stopQueueRef.current = true;
  };

  const handleRefineOrExtend = async (item: ClipWorkItem, action: 'edit' | 'extend') => {
    if (!item.interactionId || !refineInstruction.trim()) return;
    setRefining(true);
    onError(null);
    try {
      const refIds = [
        item.frame?.imageAssetId,
        item.includeHeroProduct ? campaign.heroAsset?.id : null,
        ...item.matchedWorldAssets.map((w) => w.imageAssetId),
      ].filter((x): x is string => Boolean(x));

      const res = await api.refineOrExtendShot({
        previousInteractionId: item.interactionId,
        instruction: refineInstruction.trim(),
        action,
        durationSeconds: Math.min(campaign.targetDurationSeconds, 10),
        aspectRatio: campaign.aspectRatio,
        resolution: campaign.resolution,
        referenceAssetIds: refIds.slice(0, 6),
      });
      patchClipResult(item, {
        renderedVideoAssetId: res.asset.id,
        renderedVideoUrl: res.asset.url,
        interactionId: res.interactionId,
      });
      setRefineKey(null);
      setRefineInstruction('');
    } catch (err) {
      onError(err instanceof Error ? err.message : `Clip ${action} failed.`);
    } finally {
      setRefining(false);
    }
  };

  return (
    <section className="space-y-7">
      {/* Header + Production Controls Bar (inspired by screenshot in sleek monochrome) */}
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <div className="flex flex-wrap items-center gap-2.5">
            <h1 className="font-display text-2xl font-semibold text-white">Video Clips</h1>
            <span className="rounded-md border border-white/10 bg-white/[0.04] px-2 py-0.5 font-mono-tech text-[11px] text-zinc-300">
              {executionMode === 'live_gemini' ? campaign.videoModel : 'Preview · Omni 1.2 Ready'}
            </span>
            <button
              type="button"
              onClick={onChangeVoice}
              title="Single brand voice locked in Step 2 Brand — click to change for all clips"
              className="inline-flex items-center gap-1.5 rounded-md border border-white/10 bg-white/[0.03] px-2.5 py-0.5 text-[11px] text-zinc-300 hover:border-white/25 hover:text-white transition-colors"
            >
              <Lock className="h-2.5 w-2.5 text-zinc-500" />
              <Mic className="h-3 w-3 text-zinc-400" />
              <span className="font-medium text-white">{lockedVoice.voiceName}</span>
              <span className="text-zinc-500">·</span>
              <span className="font-mono-tech text-[10px] text-zinc-400">
                {lockedVoice.voiceMode === 'dedicated_vo' ? 'Studio VO' : 'Clip Audio'}
              </span>
              <span className="text-[10px] text-zinc-500 underline underline-offset-2 ml-0.5">Change</span>
            </button>
          </div>
          <p className="mt-1 text-sm text-zinc-400">
            Animate storyboard frames using each storyboard image and your Hero Product as visual ingredients, locked to a single brand voice ({lockedVoice.voiceName}).
          </p>
        </div>

        {/* Filter, Mode, Duration, Resolution & Queue Controls */}
        <div className="flex flex-wrap items-center gap-2">
          <select
            value={sceneFilter}
            onChange={(e) => setSceneFilter(e.target.value)}
            aria-label="Filter by scene"
            className="studio-input rounded-xl px-3 py-2 text-xs text-zinc-200"
          >
            <option value="all">All Scenes ({allClips.length})</option>
            {campaign.shots.map((s) => (
              <option key={s.id} value={s.id}>
                Scene {String(s.index).padStart(2, '0')} · {s.title}
              </option>
            ))}
          </select>

          {/* I2V First Frame vs R2V Reference Ingredients Toggle */}
          <div className="inline-flex rounded-xl border border-white/[0.08] bg-[#111114] p-0.5 text-xs">
            <button
              type="button"
              onClick={() => onUpdate((prev) => ({ ...prev, generationMode: 'i2v_first_frame' }))}
              className={`rounded-lg px-3 py-1.5 font-medium transition-colors ${
                campaign.generationMode === 'i2v_first_frame'
                  ? 'bg-white text-[#09090B]'
                  : 'text-zinc-400 hover:text-zinc-200'
              }`}
            >
              First Frame (I2V)
            </button>
            <button
              type="button"
              onClick={() => onUpdate((prev) => ({ ...prev, generationMode: 'r2v' }))}
              className={`rounded-lg px-3 py-1.5 font-medium transition-colors ${
                campaign.generationMode !== 'i2v_first_frame'
                  ? 'bg-white text-[#09090B]'
                  : 'text-zinc-400 hover:text-zinc-200'
              }`}
            >
              Ingredients (R2V)
            </button>
          </div>

          <select
            value={campaign.targetDurationSeconds}
            onChange={(e) =>
              onUpdate((prev) => ({ ...prev, targetDurationSeconds: Number(e.target.value) }))
            }
            aria-label="Clip duration"
            className="studio-input rounded-xl px-2.5 py-2 font-mono-tech text-xs"
          >
            {[4, 5, 8, 10].map((d) => (
              <option key={d} value={d}>
                {d}s
              </option>
            ))}
          </select>

          <select
            value={campaign.resolution}
            onChange={(e) =>
              onUpdate((prev) => ({ ...prev, resolution: e.target.value as CampaignState['resolution'] }))
            }
            aria-label="Clip resolution"
            className="studio-input rounded-xl px-2.5 py-2 font-mono-tech text-xs"
          >
            <option value="720p">720p HD</option>
            <option value="1080p">1080p FHD</option>
            <option value="4k">4K UHD</option>
          </select>

          {queueRunning ? (
            <button
              type="button"
              onClick={handleStopQueue}
              className="inline-flex items-center gap-1.5 rounded-xl bg-rose-500/90 px-4 py-2 text-xs font-semibold text-white hover:bg-rose-500 transition-colors"
            >
              <Square className="h-3 w-3 fill-current" />
              <span>
                Stop Queue ({queueProgress.done}/{queueProgress.total})
              </span>
            </button>
          ) : (
            <button
              type="button"
              onClick={handleRunQueue}
              disabled={Boolean(renderingKey) || visibleClips.length === 0}
              className="btn-primary inline-flex items-center gap-1.5 rounded-xl px-4 py-2 text-xs"
            >
              <Play className="h-3.5 w-3.5" />
              <span>Generate Queue ({visibleClips.length})</span>
            </button>
          )}
        </div>
      </div>

      {/* 3-Column Shot Clip Cards */}
      <div className="space-y-4">
        {visibleClips.map((item) => {
          const isBusy = renderingKey === item.clipKey;
          const pct = renderProgress[item.clipKey] || 0;
          const isEditingPrompt = editingPromptKey === item.clipKey;
          const isAutoPrompting = autoPromptingKey === item.clipKey;

          return (
            <div key={item.clipKey} className="studio-surface rounded-2xl p-5 space-y-4">
              {/* Card Header Row */}
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="flex flex-wrap items-center gap-2.5 min-w-0">
                  <span className="rounded-md border border-white/10 bg-white/[0.04] px-2.5 py-1 font-mono-tech text-[10px] uppercase tracking-wide text-zinc-300">
                    {item.sceneHeading}
                  </span>
                  <span className="font-mono-tech text-xs text-zinc-500">
                    Shot #{String(item.globalShotNumber).padStart(2, '0')}
                  </span>
                  <h2 className="text-sm font-medium text-white truncate">{item.title}</h2>
                </div>

                <div className="flex items-center gap-2 shrink-0">
                  {item.interactionId && (
                    <button
                      type="button"
                      onClick={() => {
                        setRefineKey(refineKey === item.clipKey ? null : item.clipKey);
                        setRefineInstruction('');
                      }}
                      className="btn-secondary inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-[11px]"
                    >
                      <Wand2 className="h-3 w-3" />
                      <span>Edit / Extend</span>
                    </button>
                  )}

                  {item.renderedVideoAssetId && (
                    <a
                      href={`/api/media/${item.renderedVideoAssetId}?download=1`}
                      className="btn-secondary inline-flex items-center justify-center rounded-lg p-1.5"
                      title="Download clip"
                    >
                      <Download className="h-3.5 w-3.5" />
                    </a>
                  )}

                  <button
                    type="button"
                    onClick={() => renderSingleClip(item)}
                    disabled={isBusy || queueRunning}
                    className={`${
                      item.renderedVideoUrl ? 'btn-secondary' : 'btn-primary'
                    } inline-flex items-center gap-1.5 rounded-lg px-3.5 py-1.5 text-xs`}
                  >
                    {isBusy ? <RefreshCw className="h-3.5 w-3.5 animate-spin" /> : <Play className="h-3 w-3" />}
                    <span>
                      {isBusy ? 'Generating Clip...' : item.renderedVideoUrl ? 'Re-render' : 'Generate Clip'}
                    </span>
                  </button>
                </div>
              </div>

              {/* 3-Column Production Row: [Ingredient Image] | [Animated Video Clip] | [Script Motion & Prompt] */}
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-stretch">
                {/* Column 1: Storyboard Ingredient + Hero Product Ingredient */}
                <div className="lg:col-span-3 flex flex-col justify-between space-y-2.5">
                  <div className="flex items-center justify-between text-[11px] text-zinc-400">
                    <span className="inline-flex items-center gap-1.5">
                      <ImageIcon className="h-3 w-3 text-zinc-500" />
                      Ingredient Image
                    </span>
                    <span className="font-mono-tech text-[10px] text-zinc-500">
                      {campaign.generationMode === 'i2v_first_frame' ? 'START FRAME' : 'R2V INGREDIENT'}
                    </span>
                  </div>

                  <div className="relative aspect-video w-full overflow-hidden rounded-xl border border-white/[0.08] bg-black flex items-center justify-center">
                    {item.ingredientImageUrl ? (
                      <img
                        src={item.ingredientImageUrl}
                        alt={item.title}
                        className="h-full w-full object-cover"
                      />
                    ) : (
                      <span className="text-[11px] text-zinc-600">No storyboard frame</span>
                    )}
                  </div>

                  {/* Bound Hero Product + Scene Ingredients Strip */}
                  <div className="flex flex-wrap items-center gap-1.5 pt-0.5">
                    {campaign.heroAsset && (
                      <button
                        type="button"
                        onClick={() =>
                          setHeroToggleOverride((prev) => ({
                            ...prev,
                            [item.clipKey]: !item.includeHeroProduct,
                          }))
                        }
                        title="Toggle Canonical Hero Product as R2V ingredient on this clip"
                        className={`inline-flex items-center gap-1.5 rounded-full border pl-1 pr-2.5 py-0.5 text-[10px] transition-colors ${
                          item.includeHeroProduct
                            ? 'border-white/30 bg-white/10 text-white'
                            : 'border-white/[0.07] bg-transparent text-zinc-500 line-through'
                        }`}
                      >
                        <img
                          src={campaign.heroAsset.url}
                          alt="Hero"
                          className="h-4 w-4 rounded-full object-cover"
                        />
                        <span>+ Hero Product</span>
                      </button>
                    )}

                    {item.matchedWorldAssets.slice(0, 2).map((wa) => (
                      <span
                        key={wa.id}
                        className="inline-flex items-center gap-1 rounded-full border border-white/[0.07] bg-white/[0.03] pl-1 pr-2 py-0.5 text-[10px] text-zinc-400"
                      >
                        {wa.imageUrl && (
                          <img src={wa.imageUrl} alt={wa.name} className="h-3.5 w-3.5 rounded-full object-cover" />
                        )}
                        <span className="truncate max-w-[85px]">{wa.name}</span>
                      </span>
                    ))}
                  </div>
                </div>

                {/* Column 2: Animated Video Clip Output */}
                <div className="lg:col-span-4 flex flex-col space-y-2.5">
                  <div className="flex items-center justify-between text-[11px] text-zinc-400">
                    <span className="inline-flex items-center gap-1.5">
                      <Film className="h-3 w-3 text-zinc-500" />
                      Animated Video Clip
                    </span>
                    <span className="font-mono-tech text-[10px] text-zinc-500">
                      {item.renderMode === 'live_gemini' ? 'OMNI 1.2 FLASH' : `${campaign.targetDurationSeconds}s · ${campaign.resolution}`}
                    </span>
                  </div>

                  <div className="relative aspect-video w-full overflow-hidden rounded-xl border border-white/[0.08] bg-[#0B0B0E] flex items-center justify-center">
                    {item.renderedVideoUrl ? (
                      <video
                        key={item.renderedVideoUrl}
                        src={item.renderedVideoUrl}
                        controls
                        loop
                        playsInline
                        className="h-full w-full object-contain"
                      />
                    ) : isBusy ? (
                      <div className="flex flex-col items-center gap-2 text-center px-4">
                        <RefreshCw className="h-5 w-5 animate-spin text-white" />
                        <div className="text-xs font-medium text-zinc-200">Rendering video clip...</div>
                        <div className="font-mono-tech text-[10px] text-zinc-500">
                          {executionMode === 'live_gemini'
                            ? `Omni 1.2 Flash (${campaign.targetDurationSeconds}s, ${campaign.resolution})`
                            : `Studio Preview (${pct}%)`}
                        </div>
                      </div>
                    ) : (
                      <div className="flex flex-col items-center gap-1.5 text-zinc-600">
                        <Play className="h-5 w-5" />
                        <span className="text-xs">Click Generate Clip</span>
                      </div>
                    )}
                  </div>
                </div>

                {/* Column 3: Script Motion & Video Motion Prompt */}
                <div className="lg:col-span-5 studio-subsurface rounded-xl p-4 flex flex-col justify-between space-y-3">
                  <div className="space-y-2">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="font-mono-tech text-[10px] uppercase tracking-wider text-zinc-400">
                        Script Motion &amp; Visuals
                      </span>
                      <div className="flex flex-wrap items-center gap-1">
                        {item.matchedWorldAssets.slice(0, 3).map((w) => (
                          <span
                            key={w.id}
                            className="rounded-full border border-white/[0.08] bg-white/[0.04] px-2 py-0.5 text-[10px] text-zinc-400"
                          >
                            {w.name}
                          </span>
                        ))}
                      </div>
                    </div>

                    <p className="text-xs text-zinc-300 leading-relaxed line-clamp-3">
                      <span className="text-zinc-500">Visual: </span>
                      {item.visualDescription}
                    </p>
                    <p className="text-xs text-zinc-400 leading-relaxed line-clamp-2">
                      <span className="text-zinc-200 font-medium">Camera &amp; Motion: </span>
                      {item.cameraAndMotion}
                    </p>
                  </div>

                  {/* Video Motion Prompt Block (4-Part: REFERENCES / SEQUENCE / EACH SHOT / SOUND) */}
                  <div className="space-y-1.5 pt-2.5 border-t border-white/[0.06]">
                    <div className="flex items-center justify-between gap-2">
                      <span className="inline-flex items-center gap-1.5 text-[11px] font-medium text-zinc-300">
                        <Sparkles className="h-3 w-3 text-zinc-400" />
                        <span>Video Prompt</span>
                        <span className="rounded border border-white/[0.08] bg-white/[0.03] px-1.5 py-0.5 font-mono-tech text-[9px] text-zinc-400">
                          4-Part
                        </span>
                      </span>
                      <div className="flex items-center gap-3 text-[11px]">
                        <button
                          type="button"
                          onClick={() => handleAutoPrompt(item)}
                          disabled={isAutoPrompting}
                          className="inline-flex items-center gap-1 text-zinc-400 hover:text-white transition-colors"
                        >
                          <RefreshCw className={`h-3 w-3 ${isAutoPrompting ? 'animate-spin' : ''}`} />
                          <span>Auto-Prompt</span>
                        </button>
                        <button
                          type="button"
                          onClick={() =>
                            setEditingPromptKey(isEditingPrompt ? null : item.clipKey)
                          }
                          className="inline-flex items-center gap-1 text-zinc-400 hover:text-white transition-colors"
                        >
                          <Pencil className="h-3 w-3" />
                          <span>{isEditingPrompt ? 'Done' : 'Edit'}</span>
                        </button>
                      </div>
                    </div>

                    {isEditingPrompt ? (
                      <textarea
                        rows={10}
                        value={item.motionPrompt}
                        onChange={(e) => patchClipResult(item, { motionPrompt: e.target.value })}
                        className="studio-input w-full rounded-lg px-3 py-2 font-mono-tech text-[11px] leading-relaxed"
                      />
                    ) : (() => {
                      const parsedSections = parseFourPartVideoPrompt(item.motionPrompt);
                      if (!parsedSections) {
                        return (
                          <div className="rounded-lg border border-white/[0.05] bg-[#0C0C0F] px-3 py-2 text-[11px] text-zinc-400 leading-relaxed line-clamp-4">
                            {item.motionPrompt}
                          </div>
                        );
                      }
                      return (
                        <div className="rounded-lg border border-white/[0.06] bg-[#0C0C0F] divide-y divide-white/[0.05] max-h-44 overflow-y-auto">
                          {parsedSections.map((sec) => (
                            <div key={sec.key} className="px-3 py-2 space-y-0.5">
                              <div className="font-mono-tech text-[9px] uppercase tracking-wider text-zinc-300 font-semibold">
                                {sec.key}
                              </div>
                              <div className="text-[11px] text-zinc-400 leading-relaxed whitespace-pre-line">
                                {sec.body}
                              </div>
                            </div>
                          ))}
                        </div>
                      );
                    })()}
                  </div>

                  {/* Single Locked Voiceover Track Strip */}
                  <div className="space-y-1.5 pt-2.5 border-t border-white/[0.06]">
                    <div className="flex items-center justify-between gap-2">
                      <span className="inline-flex items-center gap-1.5 text-[11px] font-medium text-zinc-300">
                        <Volume2 className="h-3 w-3 text-zinc-400" />
                        <span>Voiceover</span>
                        <span className="font-mono-tech text-[10px] text-zinc-500">
                          · {lockedVoice.voiceName}
                        </span>
                      </span>

                      <button
                        type="button"
                        onClick={() => handleSynthesizeClipVo(item, true)}
                        disabled={voLoadingKey === item.clipKey || !item.voiceoverText.trim()}
                        className="inline-flex items-center gap-1 rounded-md border border-white/10 bg-white/[0.04] px-2 py-0.5 text-[10px] font-medium text-zinc-300 hover:bg-white/10 hover:text-white disabled:opacity-40 transition-colors"
                      >
                        {voLoadingKey === item.clipKey ? (
                          <RefreshCw className="h-2.5 w-2.5 animate-spin" />
                        ) : voPlayingKey === item.clipKey ? (
                          <Square className="h-2.5 w-2.5 fill-current" />
                        ) : (
                          <Play className="h-2.5 w-2.5 fill-current" />
                        )}
                        <span>
                          {voPlayingKey === item.clipKey
                            ? 'Stop'
                            : executionMode === 'live_gemini'
                            ? item.voiceoverUrl
                              ? 'Regenerate VO'
                              : 'Generate VO'
                            : 'Preview VO'}
                        </span>
                      </button>
                    </div>

                    <input
                      type="text"
                      value={item.voiceoverText}
                      onChange={(e) =>
                        patchClipResult(item, {
                          voiceoverText: e.target.value,
                          voiceoverAssetId: null,
                          voiceoverUrl: null,
                        })
                      }
                      placeholder={`Optional spoken narration for ${lockedVoice.voiceName} (leave blank for ambient-only shot)...`}
                      className="studio-input w-full rounded-lg px-2.5 py-1.5 text-[11px] text-zinc-200 placeholder:text-zinc-600"
                    />

                    {item.voiceoverUrl && (
                      <audio
                        key={item.voiceoverUrl}
                        src={item.voiceoverUrl}
                        controls
                        className="h-7 w-full opacity-90"
                      />
                    )}
                  </div>
                </div>
              </div>

              {/* Turn-by-Turn Omni 1.2 Flash Edit / Extend Drawer */}
              {refineKey === item.clipKey && item.interactionId && (
                <div className="flex flex-col sm:flex-row gap-2 pt-3 border-t border-white/[0.06]">
                  <input
                    type="text"
                    value={refineInstruction}
                    onChange={(e) => setRefineInstruction(e.target.value)}
                    placeholder="Describe targeted Omni 1.2 Flash edit or clip extension..."
                    className="studio-input flex-1 rounded-lg px-3 py-2 text-xs"
                  />
                  <button
                    type="button"
                    disabled={refining || !refineInstruction.trim()}
                    onClick={() => handleRefineOrExtend(item, 'edit')}
                    className="btn-primary rounded-lg px-4 py-2 text-xs"
                  >
                    Apply Edit
                  </button>
                  <button
                    type="button"
                    disabled={refining || !refineInstruction.trim()}
                    onClick={() => handleRefineOrExtend(item, 'extend')}
                    className="btn-secondary inline-flex items-center justify-center gap-1 rounded-lg px-3.5 py-2 text-xs"
                  >
                    <Plus className="h-3.5 w-3.5" /> Extend
                  </button>
                </div>
              )}
            </div>
          );
        })}
      </div>

      {/* Crisp Handoff Strip to Step 8: Final Cut */}
      <div className="studio-surface rounded-2xl px-5 py-4 flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <div className="flex h-8 w-8 items-center justify-center rounded-lg border border-white/10 bg-white/[0.04] text-zinc-300">
            <Scissors className="h-4 w-4" />
          </div>
          <div>
            <div className="text-xs font-medium text-white">
              {renderedClips.length} of {allClips.length} video clips ready for Final Cut
            </div>
            <div className="text-[11px] text-zinc-500">
              Arrange clips, mix your locked {lockedVoice.voiceName} narration &amp; transitions, and stitch the Master Commercial next.
            </div>
          </div>
        </div>
        <button
          type="button"
          onClick={() => {
            if (renderedClips.length === 0) {
              onError('Generate at least one video clip before proceeding to Final Cut.');
              return;
            }
            onError(null);
            onNext();
          }}
          disabled={renderedClips.length === 0}
          className="btn-primary inline-flex items-center gap-2 rounded-xl px-4 py-2 text-xs"
        >
          <span>Stitch in Final Cut</span>
          <ArrowRight className="h-3.5 w-3.5" />
        </button>
      </div>

      {/* Footer */}
      <div className="flex items-center justify-between pt-4 border-t border-white/[0.06]">
        <button type="button" onClick={onBack} className="btn-secondary inline-flex items-center gap-1.5 rounded-xl px-4 py-2.5 text-xs">
          <ArrowLeft className="h-3.5 w-3.5" />
          <span>Back to Storyboard</span>
        </button>
        <button
          type="button"
          onClick={() => {
            if (renderedClips.length === 0) {
              onError('Generate at least one video clip before proceeding to Final Cut.');
              return;
            }
            onError(null);
            onNext();
          }}
          className="btn-primary inline-flex items-center gap-2 rounded-xl px-5 py-2.5 text-xs"
        >
          <span>Continue to Final Cut</span>
          <ArrowRight className="h-3.5 w-3.5" />
        </button>
      </div>
    </section>
  );
};
