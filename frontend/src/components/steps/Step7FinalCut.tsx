import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowDownRight,
  ArrowLeft,
  ArrowRight,
  ArrowUpRight,
  Check,
  ChevronLeft,
  ChevronRight,
  Download,
  Eye,
  EyeOff,
  Film,
  Lock,
  Mic,
  Music,
  Play,
  RefreshCw,
  RotateCcw,
  Scissors,
  Square,
  Volume2,
  Wand2,
} from 'lucide-react';
import { DEFAULT_BRAND_MUSIC, DEFAULT_BRAND_VOICE } from '../../constants';
import { api } from '../../lib/api';
import { stitchCommercialClips } from '../../lib/videoCompositor';
import { playAudioUrl, speakBrowserVoicePreview, stopVoiceAudition } from '../../lib/voicePreview';
import type { AudioMixMode, BrandMusicConfig, CampaignState, MusicCue, TransitionStyle } from '../../types';

interface Step7FinalCutProps {
  campaign: CampaignState;
  executionMode: 'live_gemini' | 'studio_preview';
  onUpdate: (updater: (prev: CampaignState) => CampaignState) => void;
  onBack: () => void;
  onNext: () => void;
  onChangeVoice: () => void;
  onError: (msg: string | null) => void;
}

interface TimelineClipItem {
  clipKey: string;
  shotId: string;
  frameId: string | null;
  shotNumber: number;
  title: string;
  sceneHeading: string;
  durationSeconds: number;
  thumbnailUrl: string | null;
  videoUrl: string;
  videoAssetId: string | null;
  voiceoverText: string;
  voiceoverUrl: string | null;
  voiceoverAssetId: string | null;
  musicCue: MusicCue | null;
}

export const Step7FinalCut: React.FC<Step7FinalCutProps> = ({
  campaign,
  executionMode,
  onUpdate,
  onBack,
  onNext,
  onChangeVoice,
  onError,
}) => {
  const lockedVoice = campaign.styleGuidelines.brandVoice || DEFAULT_BRAND_VOICE;
  const brandMusic: BrandMusicConfig = campaign.brandMusic || DEFAULT_BRAND_MUSIC;

  // Flatten all rendered clips (and track unrendered count so director knows if clips remain)
  const { rawRenderedClips, totalClipCount } = useMemo(() => {
    const rendered: TimelineClipItem[] = [];
    let total = 0;
    let counter = 1;

    for (const shot of campaign.shots) {
      const frames = shot.frames || [];
      if (frames.length > 0) {
        for (let fi = 0; fi < frames.length; fi++) {
          const frame = frames[fi];
          total++;
          const num = counter++;
          if (frame.renderedVideoUrl) {
            const voText =
              frame.voiceoverText !== undefined
                ? frame.voiceoverText
                : fi === 0
                ? shot.dialogue || ''
                : '';
            rendered.push({
              clipKey: `${shot.id}::${frame.id}`,
              shotId: shot.id,
              frameId: frame.id,
              shotNumber: num,
              title: frame.title,
              sceneHeading: shot.sceneHeading || shot.title,
              durationSeconds: shot.durationSeconds || campaign.targetDurationSeconds,
              thumbnailUrl: frame.imageUrl || campaign.heroAsset?.url || null,
              videoUrl: frame.renderedVideoUrl,
              videoAssetId: frame.renderedVideoAssetId || null,
              voiceoverText: voText,
              voiceoverUrl: frame.voiceoverUrl || null,
              voiceoverAssetId: frame.voiceoverAssetId || null,
              musicCue: frame.musicCue || shot.musicCue || null,
            });
          }
        }
      } else {
        total++;
        const num = counter++;
        if (shot.renderedVideoUrl) {
          rendered.push({
            clipKey: `${shot.id}::scene`,
            shotId: shot.id,
            frameId: null,
            shotNumber: num,
            title: shot.title,
            sceneHeading: shot.sceneHeading || shot.title,
            durationSeconds: shot.durationSeconds || campaign.targetDurationSeconds,
            thumbnailUrl: shot.previewImageUrl || campaign.heroAsset?.url || null,
            videoUrl: shot.renderedVideoUrl,
            videoAssetId: shot.renderedVideoAssetId || null,
            voiceoverText: shot.dialogue || '',
            voiceoverUrl: shot.voiceoverUrl || null,
            voiceoverAssetId: shot.voiceoverAssetId || null,
            musicCue: shot.musicCue || null,
          });
        }
      }
    }
    return { rawRenderedClips: rendered, totalClipCount: total };
  }, [campaign.shots, campaign.heroAsset, campaign.targetDurationSeconds]);

  // Non-destructive custom ordering + skip toggles for the final cut
  const [customOrder, setCustomOrder] = useState<string[]>([]);
  const [excludedKeys, setExcludedKeys] = useState<Record<string, boolean>>({});
  const [stitching, setStitching] = useState(false);
  const [stitchStatus, setStitchStatus] = useState('');
  const [stitchPct, setStitchPct] = useState(0);
  const [synthesizingAllVo, setSynthesizingAllVo] = useState(false);

  // Instant Sequence Playback Preview right in the monitor before encoding (with live auto-ducking music!)
  const [seqPlaying, setSeqPlaying] = useState(false);
  const [seqIndex, setSeqIndex] = useState(0);
  const [seqDuckState, setSeqDuckState] = useState<'off' | 'open' | 'ducked' | 'swell'>('off');
  const [directingAudio, setDirectingAudio] = useState(false);
  const seqVideoRef = useRef<HTMLVideoElement | null>(null);
  const seqMusicCtxRef = useRef<AudioContext | null>(null);
  const seqMusicGainRef = useRef<GainNode | null>(null);
  const seqMusicSourceRef = useRef<AudioBufferSourceNode | null>(null);

  const stopSequenceMusic = () => {
    if (seqMusicSourceRef.current) {
      try {
        seqMusicSourceRef.current.stop();
        seqMusicSourceRef.current.disconnect();
      } catch {
        // Ignore
      }
      seqMusicSourceRef.current = null;
    }
    if (seqMusicGainRef.current) {
      try {
        seqMusicGainRef.current.disconnect();
      } catch {
        // Ignore
      }
      seqMusicGainRef.current = null;
    }
    if (seqMusicCtxRef.current) {
      seqMusicCtxRef.current.close().catch(() => {});
      seqMusicCtxRef.current = null;
    }
    setSeqDuckState('off');
  };

  const rampSequenceMusic = (targetLevel: 'open' | 'ducked' | 'swell') => {
    const ctx = seqMusicCtxRef.current;
    const gain = seqMusicGainRef.current;
    if (!ctx || !gain) return;
    const openVol = brandMusic.baseVolume ?? 0.6;
    const duckVol = brandMusic.autoDuck ? (brandMusic.duckedVolume ?? 0.17) : openVol;
    const swellVol = Math.min(0.95, openVol * 1.15);
    const dest = targetLevel === 'ducked' ? duckVol : targetLevel === 'swell' ? swellVol : openVol;
    const rampSec =
      targetLevel === 'ducked'
        ? (brandMusic.attackMs ?? 260) / 1000
        : (brandMusic.releaseMs ?? 520) / 1000;
    const now = ctx.currentTime;
    gain.gain.cancelScheduledValues(now);
    gain.gain.setValueAtTime(Math.max(0.001, gain.gain.value), now);
    gain.gain.linearRampToValueAtTime(Math.max(0.001, dest), now + rampSec);
    setSeqDuckState(targetLevel);
  };

  const startSequenceMusicIfEnabled = async () => {
    const wantsMusic =
      brandMusic.enabled &&
      Boolean(brandMusic.audioUrl) &&
      campaign.audioMixMode !== 'vo_only' &&
      campaign.audioMixMode !== 'clip_audio_only';
    if (!wantsMusic || !brandMusic.audioUrl || seqMusicCtxRef.current) return;
    try {
      const ctx = new AudioContext();
      if (ctx.state === 'suspended') await ctx.resume();
      const resp = await fetch(brandMusic.audioUrl);
      if (!resp.ok) {
        ctx.close().catch(() => {});
        return;
      }
      const buf = await ctx.decodeAudioData(await resp.arrayBuffer());
      const src = ctx.createBufferSource();
      src.buffer = buf;
      src.loop = true;
      const gain = ctx.createGain();
      gain.gain.setValueAtTime(0.001, ctx.currentTime);
      gain.gain.linearRampToValueAtTime(brandMusic.baseVolume ?? 0.6, ctx.currentTime + 0.3);
      src.connect(gain);
      gain.connect(ctx.destination);
      src.start();
      seqMusicCtxRef.current = ctx;
      seqMusicGainRef.current = gain;
      seqMusicSourceRef.current = src;
      setSeqDuckState('open');
    } catch {
      stopSequenceMusic();
    }
  };

  useEffect(() => {
    return () => {
      stopVoiceAudition();
      stopSequenceMusic();
    };
  }, []);

  const orderedClips: TimelineClipItem[] = useMemo(() => {
    if (customOrder.length === 0) return rawRenderedClips;
    const byKey = new Map(rawRenderedClips.map((c) => [c.clipKey, c]));
    const ordered: TimelineClipItem[] = [];
    for (const k of customOrder) {
      const item = byKey.get(k);
      if (item) {
        ordered.push(item);
        byKey.delete(k);
      }
    }
    for (const remaining of byKey.values()) {
      ordered.push(remaining);
    }
    return ordered;
  }, [rawRenderedClips, customOrder]);

  const includedClips = useMemo(
    () => orderedClips.filter((c) => !excludedKeys[c.clipKey]),
    [orderedClips, excludedKeys]
  );

  const isReordered =
    customOrder.length > 0 &&
    orderedClips.some((c, idx) => rawRenderedClips[idx]?.clipKey !== c.clipKey);

  const clipsWithNarration = includedClips.filter((c) => c.voiceoverText.trim().length > 0);
  const clipsWithSynthesizedVo = clipsWithNarration.filter((c) => Boolean(c.voiceoverUrl));
  const missingVoClips = clipsWithNarration.filter((c) => !c.voiceoverUrl);

  const estimatedRuntime = useMemo(() => {
    const rawTotal = includedClips.reduce((acc, c) => acc + c.durationSeconds, 0);
    const overlap =
      campaign.transitionStyle === 'crossfade' && includedClips.length > 1
        ? (includedClips.length - 1) * (campaign.transitionDurationSec || 0.45) * 0.5
        : 0;
    const endCard = campaign.includeEndCard ? campaign.endCardDurationSec || 2.4 : 0;
    return Math.max(0, rawTotal - overlap + endCard);
  }, [
    includedClips,
    campaign.transitionStyle,
    campaign.transitionDurationSec,
    campaign.includeEndCard,
    campaign.endCardDurationSec,
  ]);

  const moveClip = (index: number, delta: -1 | 1) => {
    const target = index + delta;
    if (target < 0 || target >= orderedClips.length) return;
    const keys = orderedClips.map((c) => c.clipKey);
    const [moved] = keys.splice(index, 1);
    keys.splice(target, 0, moved);
    setCustomOrder(keys);
  };

  const toggleInclude = (clipKey: string) => {
    setExcludedKeys((prev) => ({ ...prev, [clipKey]: !prev[clipKey] }));
  };

  const playClipAtSequenceIndex = async (idx: number) => {
    if (idx < 0 || idx >= includedClips.length) {
      stopVoiceAudition();
      stopSequenceMusic();
      setSeqPlaying(false);
      setSeqIndex(0);
      return;
    }
    setSeqIndex(idx);
    setSeqPlaying(true);

    await startSequenceMusicIfEnabled();

    const clip = includedClips[idx];
    const hasSpoken = clip.voiceoverText.trim().length > 0;
    const shouldSpeak = campaign.audioMixMode !== 'clip_audio_only' && hasSpoken;

    if (shouldSpeak) {
      rampSequenceMusic('ducked');
      if (clip.voiceoverUrl) {
        playAudioUrl(clip.voiceoverUrl, () => rampSequenceMusic('open'));
      } else if (executionMode !== 'live_gemini') {
        speakBrowserVoicePreview(clip.voiceoverText.trim(), {}, () => rampSequenceMusic('open'));
      } else {
        stopVoiceAudition();
      }
    } else {
      stopVoiceAudition();
      rampSequenceMusic(clip.musicCue === 'duck' ? 'open' : 'swell');
    }
  };

  const handleToggleSequencePreview = () => {
    if (seqPlaying) {
      stopVoiceAudition();
      stopSequenceMusic();
      setSeqPlaying(false);
      return;
    }
    if (includedClips.length === 0) return;
    playClipAtSequenceIndex(0);
  };

  const handleQuickDirectAudio = async () => {
    setDirectingAudio(true);
    onError(null);
    try {
      const res = await api.directAudio({
        campaignConcept: campaign.campaignConcept,
        scriptText: campaign.scriptText,
        visualStyle: campaign.visualStyle,
        brandPalette: campaign.brandPalette,
        styleGuidelines: campaign.styleGuidelines,
        shots: campaign.shots,
        generateMusicTrack: true,
        adFormat: campaign.adFormat,
        activeSkills: campaign.activeSkills,
      });
      const planByKey = new Map(res.clipPlan.map((p) => [`${p.shotId}::${p.frameId || 'scene'}`, p]));
      onUpdate((prev) => ({
        ...prev,
        styleGuidelines: { ...prev.styleGuidelines, brandVoice: res.brandVoice },
        brandMusic: res.brandMusic,
        audioDirector: {
          mode: res.mode,
          model: res.model,
          voiceRationale: res.voiceRationale,
          musicRationale: res.musicRationale,
          updatedAt: Date.now(),
        },
        shots: prev.shots.map((shot) => {
          if (shot.frames && shot.frames.length > 0) {
            return {
              ...shot,
              frames: shot.frames.map((frame) => {
                const planned = planByKey.get(`${shot.id}::${frame.id}`);
                if (!planned) return frame;
                return {
                  ...frame,
                  voiceoverText: planned.voiceoverText,
                  voiceoverAssetId: null,
                  voiceoverUrl: null,
                  musicCue: planned.musicCue,
                  musicLevelHint: planned.musicLevelHint,
                  audioDirectorNote: planned.directorNote,
                };
              }),
            };
          }
          const planned = planByKey.get(`${shot.id}::scene`);
          if (!planned) return shot;
          return {
            ...shot,
            dialogue: planned.voiceoverText,
            voiceoverAssetId: null,
            voiceoverUrl: null,
            musicCue: planned.musicCue,
            musicLevelHint: planned.musicLevelHint,
            audioDirectorNote: planned.directorNote,
          };
        }),
      }));
    } catch (err) {
      onError(err instanceof Error ? err.message : 'Unable to run AI Audio Director.');
    } finally {
      setDirectingAudio(false);
    }
  };

  const handleSynthesizeAllMissingVo = async () => {
    if (missingVoClips.length === 0) return;
    setSynthesizingAllVo(true);
    onError(null);
    try {
      for (const clip of missingVoClips) {
        const res = await api.synthesizeVoice({
          text: clip.voiceoverText.trim(),
          voiceId: lockedVoice.voiceId,
          voiceStyle: lockedVoice.voiceStyle,
          brandName: campaign.styleGuidelines.brandName,
          label: `clip_${String(clip.shotNumber).padStart(2, '0')}_${lockedVoice.voiceId.toLowerCase()}`,
        });
        if (res.mode === 'live_gemini_tts' && res.asset) {
          onUpdate((prev) => ({
            ...prev,
            shots: prev.shots.map((s) => {
              if (s.id !== clip.shotId) return s;
              if (clip.frameId) {
                return {
                  ...s,
                  frames: (s.frames || []).map((f) =>
                    f.id === clip.frameId
                      ? { ...f, voiceoverAssetId: res.asset!.id, voiceoverUrl: res.asset!.url }
                      : f
                  ),
                };
              }
              return { ...s, voiceoverAssetId: res.asset!.id, voiceoverUrl: res.asset!.url };
            }),
          }));
        }
      }
    } catch (err) {
      onError(err instanceof Error ? err.message : 'Unable to synthesize clip voiceovers.');
    } finally {
      setSynthesizingAllVo(false);
    }
  };

  const handleStitchMaster = async () => {
    if (includedClips.length === 0) {
      onError('Include at least one rendered clip in the timeline before stitching.');
      return;
    }
    stopVoiceAudition();
    stopSequenceMusic();
    setSeqPlaying(false);
    setStitching(true);
    setStitchPct(2);
    setStitchStatus('Preparing multi-clip video, voiceover & auto-ducking music...');
    onError(null);

    try {
      const clipUrls = includedClips.map((c) => c.videoUrl);
      const clipAudioUrls = includedClips.map((c) => c.voiceoverUrl || null);
      const clipMusicCues = includedClips.map((c) => ({
        cue: c.musicCue,
        hasScriptedVoice: c.voiceoverText.trim().length > 0,
      }));

      // Auto-generate stereo score on demand if music is enabled in the mix but not generated yet
      let activeMusic: BrandMusicConfig = brandMusic;
      const mixWantsMusic =
        activeMusic.enabled &&
        campaign.audioMixMode !== 'vo_only' &&
        campaign.audioMixMode !== 'clip_audio_only';

      if (mixWantsMusic && !activeMusic.audioUrl) {
        setStitchStatus('Composing background music score...');
        const gen = await api.generateMusic({
          presetId: activeMusic.presetId,
          title: activeMusic.title,
          genre: activeMusic.genre,
          mood: activeMusic.mood,
          bpm: activeMusic.bpm,
          instruments: activeMusic.instruments,
          prompt: activeMusic.prompt,
          durationSeconds: Math.max(16, Math.min(30, Math.ceil(estimatedRuntime) + 4)),
          brandName: campaign.styleGuidelines.brandName,
        });
        activeMusic = {
          ...activeMusic,
          ...gen.music,
          autoDuck: activeMusic.autoDuck,
          baseVolume: activeMusic.baseVolume,
          duckedVolume: activeMusic.duckedVolume,
          attackMs: activeMusic.attackMs,
          releaseMs: activeMusic.releaseMs,
        };
        onUpdate((prev) => ({ ...prev, brandMusic: activeMusic }));
      }

      const masterBlob = await stitchCommercialClips(clipUrls, {
        aspectRatio: campaign.aspectRatio,
        transition: campaign.transitionStyle,
        transitionDurationSec: campaign.transitionDurationSec || 0.45,
        includeEndCard: campaign.includeEndCard,
        endCardDurationSec: campaign.endCardDurationSec || 2.4,
        audioMixMode: campaign.audioMixMode || 'vo_music_ambience',
        palette: campaign.brandPalette,
        guidelines: campaign.styleGuidelines,
        logoUrl: campaign.brandPalette.logoUrl,
        clipAudioUrls,
        musicUrl: mixWantsMusic ? activeMusic.audioUrl : null,
        musicConfig: mixWantsMusic ? activeMusic : null,
        clipMusicCues,
        onProgress: (label, pct) => {
          setStitchStatus(label);
          setStitchPct(pct);
        },
      });

      setStitchStatus('Saving Master Commercial...');
      setStitchPct(96);
      const asset = await api.uploadRenderVideo(
        masterBlob,
        `${campaign.styleGuidelines.brandName || 'brandcraft'}_final_cut`
      );
      onUpdate((prev) => ({ ...prev, masterVideoAsset: asset }));
      setStitchPct(100);
    } catch (err) {
      onError(err instanceof Error ? err.message : 'Master commercial stitching failed.');
    } finally {
      setStitching(false);
      setStitchStatus('');
    }
  };

  const transitionBadge =
    campaign.transitionStyle === 'crossfade'
      ? 'XF'
      : campaign.transitionStyle === 'dip_black'
      ? 'DIP'
      : 'CUT';

  const activeSeqClip = seqPlaying ? includedClips[seqIndex] || null : null;
  const unrenderedCount = Math.max(0, totalClipCount - rawRenderedClips.length);

  return (
    <section className="space-y-7">
      {/* Header */}
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <div className="flex flex-wrap items-center gap-2.5">
            <h1 className="font-display text-2xl font-semibold text-white">Final Cut</h1>
            <button
              type="button"
              onClick={onChangeVoice}
              title="Edit Voiceover Voice & Background Music in Assets"
              className="inline-flex items-center gap-1.5 rounded-md border border-white/10 bg-white/[0.03] px-2.5 py-0.5 text-[11px] text-zinc-300 hover:border-white/25 hover:text-white transition-colors"
            >
              <Lock className="h-2.5 w-2.5 text-zinc-500" />
              <Mic className="h-3 w-3 text-zinc-400" />
              <span className="font-medium text-white">{lockedVoice.voiceName}</span>
              <span className="text-zinc-600">·</span>
              <Music className="h-3 w-3 text-zinc-400" />
              <span className="font-medium text-white max-w-[130px] truncate">
                {brandMusic.enabled ? brandMusic.title : 'No Music'}
              </span>
              <span className="text-[10px] text-zinc-500 underline underline-offset-2 ml-0.5">Edit</span>
            </button>
          </div>
          <p className="mt-1 text-sm text-zinc-400">
            Sequence clips with single-voice narration and auto-ducking music that dips under speech and swells on reveals.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {campaign.masterVideoAsset && (
            <a
              href={`/api/media/${campaign.masterVideoAsset.id}?download=1`}
              className="btn-secondary inline-flex items-center gap-1.5 rounded-xl px-4 py-2 text-xs"
            >
              <Download className="h-3.5 w-3.5" />
              <span>Download Master</span>
            </a>
          )}
          <button
            type="button"
            onClick={handleStitchMaster}
            disabled={stitching || includedClips.length === 0}
            className="btn-primary inline-flex items-center gap-2 rounded-xl px-5 py-2 text-xs"
          >
            {stitching ? (
              <RefreshCw className="h-3.5 w-3.5 animate-spin" />
            ) : (
              <Scissors className="h-3.5 w-3.5" />
            )}
            <span>
              {stitching
                ? `Stitching (${stitchPct}%)`
                : campaign.masterVideoAsset
                ? 'Re-Stitch Master'
                : 'Stitch Master Commercial'}
            </span>
          </button>
        </div>
      </div>

      {/* Empty State if zero clips rendered yet */}
      {rawRenderedClips.length === 0 ? (
        <div className="studio-surface rounded-2xl p-12 text-center space-y-4">
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl border border-white/10 bg-white/[0.03] text-zinc-400">
            <Film className="h-5 w-5" />
          </div>
          <div className="space-y-1">
            <h2 className="text-sm font-medium text-white">No rendered video clips yet</h2>
            <p className="mx-auto max-w-md text-xs text-zinc-500">
              Generate one or more video clips in Video Clips first — they will appear automatically on your Final Cut timeline ready to stitch together.
            </p>
          </div>
          <button
            type="button"
            onClick={onBack}
            className="btn-primary inline-flex items-center gap-1.5 rounded-xl px-5 py-2.5 text-xs"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            <span>Go to Video Clips</span>
          </button>
        </div>
      ) : (
        <>
          {/* Cinema Master Monitor */}
          <div className="studio-surface rounded-2xl overflow-hidden">
            <div className="relative bg-black flex items-center justify-center min-h-[320px] max-h-[460px] aspect-video mx-auto w-full">
              {seqPlaying && activeSeqClip ? (
                <>
                  <video
                    ref={seqVideoRef}
                    key={activeSeqClip.videoUrl}
                    src={activeSeqClip.videoUrl}
                    autoPlay
                    playsInline
                    muted={campaign.audioMixMode === 'vo_only' || campaign.audioMixMode === 'vo_and_music'}
                    onEnded={() => playClipAtSequenceIndex(seqIndex + 1)}
                    className="h-full w-full object-contain"
                  />
                  <div className="absolute top-3 left-3 flex flex-wrap items-center gap-2 rounded-lg border border-white/10 bg-black/75 px-3 py-1.5 backdrop-blur-md">
                    <span className="h-1.5 w-1.5 rounded-full bg-white animate-pulse" />
                    <span className="font-mono-tech text-[11px] text-white">
                      Sequence Preview · Clip {seqIndex + 1}/{includedClips.length} · {activeSeqClip.title}
                    </span>
                    {seqDuckState !== 'off' && (
                      <span
                        className={`inline-flex items-center gap-1 rounded px-1.5 py-0.5 font-mono-tech text-[10px] ${
                          seqDuckState === 'ducked'
                            ? 'bg-amber-500/20 text-amber-300'
                            : 'bg-emerald-500/20 text-emerald-300'
                        }`}
                      >
                        <Music className="h-2.5 w-2.5" />
                        <span>
                          {seqDuckState === 'ducked'
                            ? `↓ Ducked ${Math.round((brandMusic.duckedVolume ?? 0.17) * 100)}%`
                            : `↑ Swell ${Math.round((brandMusic.baseVolume ?? 0.6) * 100)}%`}
                        </span>
                      </span>
                    )}
                  </div>
                  <button
                    type="button"
                    onClick={handleToggleSequencePreview}
                    className="absolute top-3 right-3 inline-flex items-center gap-1.5 rounded-lg border border-white/15 bg-black/75 px-3 py-1.5 text-xs text-white hover:bg-black backdrop-blur-md"
                  >
                    <Square className="h-3 w-3 fill-current" />
                    <span>Stop Preview</span>
                  </button>
                </>
              ) : campaign.masterVideoAsset ? (
                <video
                  key={campaign.masterVideoAsset.url}
                  src={campaign.masterVideoAsset.url}
                  controls
                  playsInline
                  className="h-full w-full object-contain"
                />
              ) : (
                <div className="relative flex h-full w-full items-center justify-center">
                  {includedClips[0]?.thumbnailUrl && (
                    <img
                      src={includedClips[0].thumbnailUrl}
                      alt="First clip preview"
                      className="h-full w-full object-cover opacity-35 blur-[2px]"
                    />
                  )}
                  <div className="absolute inset-0 flex flex-col items-center justify-center gap-3 p-6 text-center bg-gradient-to-t from-black/80 via-black/40 to-black/30">
                    <span className="rounded-full border border-white/15 bg-black/60 px-3 py-1 font-mono-tech text-[11px] text-zinc-300">
                      {includedClips.length} clips ready · ~{estimatedRuntime.toFixed(1)}s master runtime
                    </span>
                    <div className="flex flex-wrap items-center justify-center gap-2.5">
                      <button
                        type="button"
                        onClick={handleToggleSequencePreview}
                        disabled={includedClips.length === 0 || stitching}
                        className="btn-secondary inline-flex items-center gap-1.5 rounded-xl px-4 py-2.5 text-xs"
                      >
                        <Play className="h-3.5 w-3.5 fill-current" />
                        <span>Play Sequence</span>
                      </button>
                      <button
                        type="button"
                        onClick={handleStitchMaster}
                        disabled={includedClips.length === 0 || stitching}
                        className="btn-primary inline-flex items-center gap-2 rounded-xl px-5 py-2.5 text-xs"
                      >
                        <Scissors className="h-3.5 w-3.5" />
                        <span>Stitch Master Commercial</span>
                      </button>
                    </div>
                  </div>
                </div>
              )}

              {/* Live Stitching Progress Overlay */}
              {stitching && (
                <div className="absolute inset-0 flex flex-col items-center justify-center gap-3 bg-black/80 backdrop-blur-md p-6">
                  <RefreshCw className="h-6 w-6 animate-spin text-white" />
                  <div className="text-sm font-medium text-white">{stitchStatus || 'Stitching Master Commercial...'}</div>
                  <div className="w-64 h-1.5 overflow-hidden rounded-full bg-white/10">
                    <div
                      className="h-full bg-white transition-all duration-300"
                      style={{ width: `${Math.max(4, stitchPct)}%` }}
                    />
                  </div>
                  <span className="font-mono-tech text-[11px] text-zinc-400">{stitchPct}%</span>
                </div>
              )}
            </div>

            {/* Monitor Metadata Footer */}
            <div className="flex flex-wrap items-center justify-between gap-3 border-t border-white/[0.06] bg-white/[0.015] px-5 py-2.5 text-[11px] text-zinc-400">
              <div className="flex flex-wrap items-center gap-3 font-mono-tech">
                <span className="text-zinc-200">
                  {campaign.masterVideoAsset ? 'Stitched Master Ready' : 'Draft Assembly'}
                </span>
                <span className="text-zinc-700">·</span>
                <span>{includedClips.length} clips</span>
                <span className="text-zinc-700">·</span>
                <span>~{estimatedRuntime.toFixed(1)}s</span>
                <span className="text-zinc-700">·</span>
                <span>{campaign.aspectRatio}</span>
                <span className="text-zinc-700">·</span>
                <span>Voice: {lockedVoice.voiceName}</span>
              </div>

              {campaign.masterVideoAsset && !seqPlaying && (
                <button
                  type="button"
                  onClick={handleToggleSequencePreview}
                  className="inline-flex items-center gap-1.5 text-zinc-400 hover:text-white transition-colors"
                >
                  <Play className="h-3 w-3" />
                  <span>Preview Raw Sequence</span>
                </button>
              )}
            </div>
          </div>

          {/* Sleek Single-Row Assembly Controls */}
          <div className="studio-surface rounded-2xl p-5 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-5">
            {/* Transition Style & Speed */}
            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <label className="text-[11px] font-medium text-zinc-300">Transition</label>
                {campaign.transitionStyle !== 'cut' && (
                  <select
                    value={campaign.transitionDurationSec || 0.45}
                    onChange={(e) =>
                      onUpdate((prev) => ({ ...prev, transitionDurationSec: Number(e.target.value) }))
                    }
                    aria-label="Transition speed"
                    className="bg-transparent font-mono-tech text-[11px] text-zinc-400 focus:outline-none cursor-pointer"
                  >
                    <option value={0.3} className="bg-[#111114]">0.3s</option>
                    <option value={0.45} className="bg-[#111114]">0.45s</option>
                    <option value={0.75} className="bg-[#111114]">0.75s</option>
                  </select>
                )}
              </div>
              <div className="grid grid-cols-3 rounded-xl border border-white/[0.08] bg-[#0C0C0F] p-0.5 text-[11px]">
                {(
                  [
                    { id: 'crossfade', label: 'Crossfade' },
                    { id: 'dip_black', label: 'Dip Black' },
                    { id: 'cut', label: 'Hard Cut' },
                  ] as Array<{ id: TransitionStyle; label: string }>
                ).map((opt) => (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => onUpdate((prev) => ({ ...prev, transitionStyle: opt.id }))}
                    className={`rounded-lg py-1.5 font-medium transition-colors ${
                      campaign.transitionStyle === opt.id
                        ? 'bg-white text-[#09090B]'
                        : 'text-zinc-400 hover:text-zinc-200'
                    }`}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>
            </div>

            {/* Audio Mix Mode */}
            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <label className="block text-[11px] font-medium text-zinc-300">Audio Mix</label>
                {brandMusic.enabled && (
                  <span className="font-mono-tech text-[10px] text-zinc-500">
                    {brandMusic.autoDuck
                      ? `Duck ${Math.round((brandMusic.baseVolume ?? 0.6) * 100)}→${Math.round((brandMusic.duckedVolume ?? 0.17) * 100)}%`
                      : `Music ${Math.round((brandMusic.baseVolume ?? 0.6) * 100)}%`}
                  </span>
                )}
              </div>
              <div className="grid grid-cols-4 rounded-xl border border-white/[0.08] bg-[#0C0C0F] p-0.5 text-[10px]">
                {(
                  [
                    { id: 'vo_music_ambience', label: 'Full' },
                    { id: 'vo_and_music', label: 'VO+Mus' },
                    { id: 'vo_only', label: 'VO' },
                    { id: 'clip_audio_only', label: 'Clips' },
                  ] as Array<{ id: AudioMixMode; label: string }>
                ).map((opt) => (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => onUpdate((prev) => ({ ...prev, audioMixMode: opt.id }))}
                    className={`rounded-lg py-1.5 font-medium transition-colors ${
                      (campaign.audioMixMode || 'vo_music_ambience') === opt.id
                        ? 'bg-white text-[#09090B]'
                        : 'text-zinc-400 hover:text-zinc-200'
                    }`}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>
            </div>

            {/* Branded Outro End-Card */}
            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <label className="text-[11px] font-medium text-zinc-300">Branded Outro Card</label>
                {campaign.includeEndCard && (
                  <select
                    value={campaign.endCardDurationSec || 2.4}
                    onChange={(e) =>
                      onUpdate((prev) => ({ ...prev, endCardDurationSec: Number(e.target.value) }))
                    }
                    aria-label="End-card duration"
                    className="bg-transparent font-mono-tech text-[11px] text-zinc-400 focus:outline-none cursor-pointer"
                  >
                    <option value={2.0} className="bg-[#111114]">2.0s</option>
                    <option value={2.4} className="bg-[#111114]">2.4s</option>
                    <option value={3.2} className="bg-[#111114]">3.2s</option>
                  </select>
                )}
              </div>
              <div className="grid grid-cols-2 rounded-xl border border-white/[0.08] bg-[#0C0C0F] p-0.5 text-[11px]">
                <button
                  type="button"
                  onClick={() => onUpdate((prev) => ({ ...prev, includeEndCard: true }))}
                  className={`rounded-lg py-1.5 font-medium transition-colors ${
                    campaign.includeEndCard ? 'bg-white text-[#09090B]' : 'text-zinc-400 hover:text-zinc-200'
                  }`}
                >
                  Include Outro
                </button>
                <button
                  type="button"
                  onClick={() => onUpdate((prev) => ({ ...prev, includeEndCard: false }))}
                  className={`rounded-lg py-1.5 font-medium transition-colors ${
                    !campaign.includeEndCard ? 'bg-white text-[#09090B]' : 'text-zinc-400 hover:text-zinc-200'
                  }`}
                >
                  No End-Card
                </button>
              </div>
            </div>

            {/* Voice & Music Director Status */}
            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <label className="block text-[11px] font-medium text-zinc-300">
                  VO ({lockedVoice.voiceName}) + Score
                </label>
                <button
                  type="button"
                  onClick={handleQuickDirectAudio}
                  disabled={directingAudio}
                  title="Run AI Audio Director to pick voice, narration & auto-ducking music"
                  className="inline-flex items-center gap-1 font-mono-tech text-[10px] text-zinc-400 hover:text-white transition-colors"
                >
                  {directingAudio ? <RefreshCw className="h-2.5 w-2.5 animate-spin" /> : <Wand2 className="h-2.5 w-2.5" />}
                  <span>AI Direct</span>
                </button>
              </div>
              <div className="flex items-center justify-between gap-2 rounded-xl border border-white/[0.08] bg-[#0C0C0F] px-3 py-1.5">
                <span className="inline-flex items-center gap-1.5 font-mono-tech text-[11px] text-zinc-400 truncate">
                  <Volume2 className="h-3.5 w-3.5 shrink-0 text-zinc-500" />
                  {clipsWithNarration.length === 0
                    ? brandMusic.enabled
                      ? 'Music only'
                      : 'Ambient only'
                    : executionMode === 'live_gemini'
                    ? `${clipsWithSynthesizedVo.length}/${clipsWithNarration.length} WAV`
                    : `${clipsWithNarration.length} VO`}
                </span>
                {executionMode === 'live_gemini' && missingVoClips.length > 0 ? (
                  <button
                    type="button"
                    onClick={handleSynthesizeAllMissingVo}
                    disabled={synthesizingAllVo}
                    className="inline-flex items-center gap-1 rounded-lg bg-white px-2 py-1 text-[10px] font-semibold text-[#09090B] hover:bg-zinc-200 transition-colors shrink-0"
                  >
                    {synthesizingAllVo ? (
                      <RefreshCw className="h-2.5 w-2.5 animate-spin" />
                    ) : (
                      <Mic className="h-2.5 w-2.5" />
                    )}
                    <span>Sync VO</span>
                  </button>
                ) : (
                  <span className="inline-flex items-center gap-1 text-[10px] text-emerald-400 shrink-0">
                    <Check className="h-3 w-3" />
                    <span>{brandMusic.enabled ? 'Auto-Duck' : 'Locked'}</span>
                  </span>
                )}
              </div>
            </div>
          </div>

          {/* Interactive Filmstrip Assembly Timeline */}
          <div className="studio-surface rounded-2xl p-5 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2.5">
                <h2 className="text-xs font-semibold uppercase tracking-wider text-zinc-300">
                  Assembly Timeline
                </h2>
                <span className="font-mono-tech text-[11px] text-zinc-500">
                  {includedClips.length} of {orderedClips.length} rendered clips included
                </span>
              </div>

              <div className="flex items-center gap-3">
                {unrenderedCount > 0 && (
                  <button
                    type="button"
                    onClick={onBack}
                    className="text-[11px] text-zinc-400 hover:text-white underline underline-offset-2 transition-colors"
                  >
                    +{unrenderedCount} unrendered clip{unrenderedCount > 1 ? 's' : ''} in Video Clips
                  </button>
                )}
                {isReordered && (
                  <button
                    type="button"
                    onClick={() => setCustomOrder([])}
                    className="inline-flex items-center gap-1 text-[11px] text-zinc-400 hover:text-white transition-colors"
                  >
                    <RotateCcw className="h-3 w-3" />
                    <span>Reset Order</span>
                  </button>
                )}
              </div>
            </div>

            <div className="flex items-stretch gap-2 overflow-x-auto pb-2">
              {orderedClips.map((clip, idx) => {
                const isExcluded = Boolean(excludedKeys[clip.clipKey]);
                const isCurrentSeq = seqPlaying && activeSeqClip?.clipKey === clip.clipKey;

                return (
                  <React.Fragment key={clip.clipKey}>
                    <div
                      className={`w-52 shrink-0 rounded-xl border transition-all flex flex-col justify-between overflow-hidden ${
                        isCurrentSeq
                          ? 'border-white bg-white/[0.06]'
                          : isExcluded
                          ? 'border-white/[0.05] bg-[#0B0B0E] opacity-45'
                          : 'border-white/[0.08] bg-[#0D0D10] hover:border-white/20'
                      }`}
                    >
                      {/* Clip Visual Thumbnail */}
                      <div
                        role="button"
                        tabIndex={0}
                        onClick={() => {
                          if (isExcluded) return;
                          const incIdx = includedClips.findIndex((c) => c.clipKey === clip.clipKey);
                          if (incIdx >= 0) playClipAtSequenceIndex(incIdx);
                        }}
                        onKeyDown={(e) => {
                          if ((e.key === 'Enter' || e.key === ' ') && !isExcluded) {
                            e.preventDefault();
                            const incIdx = includedClips.findIndex((c) => c.clipKey === clip.clipKey);
                            if (incIdx >= 0) playClipAtSequenceIndex(incIdx);
                          }
                        }}
                        className="relative aspect-video w-full bg-black cursor-pointer group overflow-hidden"
                        title="Click to preview from this clip"
                      >
                        {clip.thumbnailUrl ? (
                          <img
                            src={clip.thumbnailUrl}
                            alt={clip.title}
                            className="h-full w-full object-cover transition-transform duration-200 group-hover:scale-105"
                          />
                        ) : (
                          <video
                            src={clip.videoUrl}
                            muted
                            playsInline
                            className="h-full w-full object-cover"
                          />
                        )}
                        <div className="absolute top-1.5 left-1.5 flex items-center gap-1 rounded bg-black/75 px-1.5 py-0.5 font-mono-tech text-[10px] text-white">
                          <span>#{String(clip.shotNumber).padStart(2, '0')}</span>
                          <span className="text-zinc-500">·</span>
                          <span className="text-zinc-300">{clip.durationSeconds}s</span>
                        </div>
                        {clip.voiceoverText.trim() && (
                          <div className="absolute bottom-1.5 left-1.5 inline-flex items-center gap-1 rounded bg-black/80 px-1.5 py-0.5 font-mono-tech text-[9px] text-zinc-200">
                            <Mic className="h-2.5 w-2.5" />
                            <span>{clip.voiceoverUrl ? 'WAV' : lockedVoice.voiceName}</span>
                          </div>
                        )}
                        {brandMusic.enabled && (
                          <div
                            className={`absolute bottom-1.5 right-1.5 inline-flex items-center gap-0.5 rounded px-1.5 py-0.5 font-mono-tech text-[9px] backdrop-blur ${
                              clip.voiceoverText.trim() || clip.musicCue === 'duck'
                                ? 'bg-black/80 text-amber-300'
                                : 'bg-black/80 text-emerald-300'
                            }`}
                          >
                            {clip.voiceoverText.trim() || clip.musicCue === 'duck' ? (
                              <>
                                <ArrowDownRight className="h-2.5 w-2.5" />
                                <span>Duck</span>
                              </>
                            ) : (
                              <>
                                <ArrowUpRight className="h-2.5 w-2.5" />
                                <span>Swell</span>
                              </>
                            )}
                          </div>
                        )}
                      </div>

                      {/* Clip Label + Reorder / Include Controls */}
                      <div className="p-2.5 space-y-2">
                        <div className="min-w-0">
                          <div className="text-xs font-medium text-zinc-100 truncate">{clip.title}</div>
                          <div className="font-mono-tech text-[10px] text-zinc-500 truncate">
                            {clip.sceneHeading}
                          </div>
                        </div>

                        <div className="flex items-center justify-between pt-1 border-t border-white/[0.06]">
                          <div className="flex items-center gap-1">
                            <button
                              type="button"
                              onClick={() => moveClip(idx, -1)}
                              disabled={idx === 0}
                              title="Move clip earlier"
                              className="rounded p-1 text-zinc-400 hover:bg-white/[0.08] hover:text-white disabled:opacity-25 transition-colors"
                            >
                              <ChevronLeft className="h-3.5 w-3.5" />
                            </button>
                            <button
                              type="button"
                              onClick={() => moveClip(idx, 1)}
                              disabled={idx === orderedClips.length - 1}
                              title="Move clip later"
                              className="rounded p-1 text-zinc-400 hover:bg-white/[0.08] hover:text-white disabled:opacity-25 transition-colors"
                            >
                              <ChevronRight className="h-3.5 w-3.5" />
                            </button>
                          </div>

                          <button
                            type="button"
                            onClick={() => toggleInclude(clip.clipKey)}
                            className={`inline-flex items-center gap-1 rounded-md px-2 py-0.5 text-[10px] font-medium transition-colors ${
                              isExcluded
                                ? 'bg-white/[0.04] text-zinc-500 hover:text-zinc-200'
                                : 'bg-white/[0.08] text-zinc-200 hover:bg-white/15'
                            }`}
                          >
                            {isExcluded ? <EyeOff className="h-2.5 w-2.5" /> : <Eye className="h-2.5 w-2.5" />}
                            <span>{isExcluded ? 'Skipped' : 'Included'}</span>
                          </button>
                        </div>
                      </div>
                    </div>

                    {/* Transition Chip Between Clips */}
                    {(idx < orderedClips.length - 1 || campaign.includeEndCard) && !isExcluded && (
                      <div className="flex shrink-0 flex-col items-center justify-center px-0.5">
                        <span className="rounded border border-white/[0.08] bg-white/[0.03] px-1.5 py-0.5 font-mono-tech text-[9px] text-zinc-500">
                          {transitionBadge}
                        </span>
                      </div>
                    )}
                  </React.Fragment>
                );
              })}

              {/* Live Branded Outro End-Card Preview Tile */}
              {campaign.includeEndCard && (
                <div className="w-52 shrink-0 rounded-xl border border-white/[0.08] bg-[#0D0D10] flex flex-col justify-between overflow-hidden">
                  <div
                    className="aspect-video w-full flex flex-col items-center justify-center p-3 text-center gap-1"
                    style={{ backgroundColor: campaign.brandPalette.neutralDarkHex || '#0B0E14' }}
                  >
                    {campaign.brandPalette.logoUrl && (
                      <img
                        src={campaign.brandPalette.logoUrl}
                        alt="Brand logo"
                        className="h-5 max-w-[90px] object-contain mb-0.5"
                      />
                    )}
                    <div
                      className="text-xs font-semibold truncate max-w-full"
                      style={{
                        color: campaign.brandPalette.neutralLightHex || '#F7F4EE',
                        fontFamily: `"${campaign.brandPalette.primaryFont}", serif`,
                      }}
                    >
                      {campaign.styleGuidelines.brandName || 'BRANDCRAFT'}
                    </div>
                    <div
                      className="h-[1.5px] w-8 rounded-full"
                      style={{ backgroundColor: campaign.brandPalette.primaryHex }}
                    />
                    <div
                      className="text-[8px] uppercase tracking-wider truncate max-w-full"
                      style={{ color: campaign.brandPalette.accentHex }}
                    >
                      {campaign.styleGuidelines.tagline}
                    </div>
                  </div>
                  <div className="p-2.5 flex items-center justify-between text-[10px] text-zinc-400">
                    <span className="font-medium text-zinc-200">Branded Outro</span>
                    <span className="font-mono-tech text-zinc-500">
                      {(campaign.endCardDurationSec || 2.4).toFixed(1)}s
                    </span>
                  </div>
                </div>
              )}
            </div>
          </div>
        </>
      )}

      {/* Footer */}
      <div className="flex items-center justify-between pt-4 border-t border-white/[0.06]">
        <button
          type="button"
          onClick={onBack}
          className="btn-secondary inline-flex items-center gap-1.5 rounded-xl px-4 py-2.5 text-xs"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          <span>Back to Video Clips</span>
        </button>

        <button
          type="button"
          onClick={() => {
            if (rawRenderedClips.length === 0) {
              onError('Generate at least one video clip before running the Brand Compliance Audit.');
              return;
            }
            onError(null);
            onNext();
          }}
          className="btn-primary inline-flex items-center gap-2 rounded-xl px-5 py-2.5 text-xs"
        >
          <span>Continue to Brand Audit</span>
          <ArrowRight className="h-3.5 w-3.5" />
        </button>
      </div>
    </section>
  );
};
