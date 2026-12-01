import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowDownRight,
  ArrowUpRight,
  Check,
  Mic,
  Music,
  Pencil,
  Play,
  RefreshCw,
  Sliders,
  Sparkles,
  Square,
  Upload,
  Volume2,
  VolumeX,
  Wand2,
  X,
} from 'lucide-react';
import {
  BRAND_VOICE_PRESETS,
  DEFAULT_BRAND_MUSIC,
  DEFAULT_BRAND_VOICE,
  MUSIC_PRESETS,
  MUSIC_REMIX_CHIPS,
  VOICE_REMIX_CHIPS,
} from '../constants';
import { api } from '../lib/api';
import { playAudioUrl, speakBrowserVoicePreview, stopVoiceAudition } from '../lib/voicePreview';
import type {
  BrandMusicConfig,
  BrandVoiceConfig,
  CampaignState,
  MusicCue,
} from '../types';

interface AudioAssetsStudioProps {
  campaign: CampaignState;
  onUpdate: (updater: (prev: CampaignState) => CampaignState) => void;
  onError: (msg: string | null) => void;
}

const CUE_CYCLE: MusicCue[] = ['duck', 'swell', 'build', 'resolve'];

function cueMeta(cue: MusicCue | null | undefined, hasVoice: boolean) {
  const effective: MusicCue = cue || (hasVoice ? 'duck' : 'swell');
  if (effective === 'swell') {
    return { label: 'Swell Up', Icon: ArrowUpRight, cls: 'text-emerald-300 border-emerald-400/25 bg-emerald-500/10' };
  }
  if (effective === 'build') {
    return { label: 'Build', Icon: ArrowUpRight, cls: 'text-sky-300 border-sky-400/25 bg-sky-500/10' };
  }
  if (effective === 'resolve') {
    return { label: 'Resolve', Icon: ArrowDownRight, cls: 'text-amber-300 border-amber-400/25 bg-amber-500/10' };
  }
  return { label: 'Duck Down', Icon: ArrowDownRight, cls: 'text-zinc-300 border-white/15 bg-white/[0.05]' };
}

export const AudioAssetsStudio: React.FC<AudioAssetsStudioProps> = ({
  campaign,
  onUpdate,
  onError,
}) => {
  const voice: BrandVoiceConfig = campaign.styleGuidelines.brandVoice || DEFAULT_BRAND_VOICE;
  const music: BrandMusicConfig = campaign.brandMusic || DEFAULT_BRAND_MUSIC;

  const [directing, setDirecting] = useState(false);
  const [generatingMusic, setGeneratingMusic] = useState(false);
  const [uploadingMusic, setUploadingMusic] = useState(false);
  const [auditioningVoice, setAuditioningVoice] = useState(false);
  const [auditioningClipKey, setAuditioningClipKey] = useState<string | null>(null);
  const [musicPlaying, setMusicPlaying] = useState(false);
  const [testingDuckMix, setTestingDuckMix] = useState(false);
  const [duckDemoPhase, setDuckDemoPhase] = useState<'idle' | 'open' | 'ducked' | 'swell'>('idle');
  const [musicStatusNote, setMusicStatusNote] = useState<string | null>(null);

  // Flow-style Editor Modals
  const [editingVoice, setEditingVoice] = useState(false);
  const [draftVoice, setDraftVoice] = useState<BrandVoiceConfig>(voice);
  const [customTestLine, setCustomTestLine] = useState('');

  const [editingMusic, setEditingMusic] = useState(false);
  const [draftMusic, setDraftMusic] = useState<BrandMusicConfig>(music);

  const musicAudioRef = useRef<HTMLAudioElement | null>(null);
  const mixCtxRef = useRef<AudioContext | null>(null);
  const mixTimersRef = useRef<number[]>([]);

  const stopAllAudio = () => {
    stopVoiceAudition();
    if (musicAudioRef.current) {
      musicAudioRef.current.pause();
      musicAudioRef.current.currentTime = 0;
      musicAudioRef.current = null;
    }
    for (const id of mixTimersRef.current) {
      window.clearTimeout(id);
    }
    mixTimersRef.current = [];
    if (mixCtxRef.current) {
      mixCtxRef.current.close().catch(() => {});
      mixCtxRef.current = null;
    }
    setMusicPlaying(false);
    setTestingDuckMix(false);
    setDuckDemoPhase('idle');
    setAuditioningClipKey(null);
  };

  useEffect(() => {
    return () => stopAllAudio();
  }, []);

  // Flatten clip rows (frames if storyboarded, else scenes)
  const clipRows = useMemo(() => {
    const rows: Array<{
      key: string;
      clipNumber: number;
      shotId: string;
      frameId: string | null;
      title: string;
      durationSeconds: number;
      voiceoverText: string;
      musicCue: MusicCue | null;
      directorNote: string | null;
    }> = [];
    let num = 1;
    for (const shot of campaign.shots) {
      if (shot.frames && shot.frames.length > 0) {
        shot.frames.forEach((frame, fi) => {
          rows.push({
            key: `${shot.id}::${frame.id}`,
            clipNumber: num++,
            shotId: shot.id,
            frameId: frame.id,
            title: frame.title,
            durationSeconds: shot.durationSeconds,
            voiceoverText: frame.voiceoverText !== undefined ? frame.voiceoverText : fi === 0 ? shot.dialogue || '' : '',
            musicCue: frame.musicCue || null,
            directorNote: frame.audioDirectorNote || null,
          });
        });
      } else {
        rows.push({
          key: `${shot.id}::scene`,
          clipNumber: num++,
          shotId: shot.id,
          frameId: null,
          title: shot.title,
          durationSeconds: shot.durationSeconds,
          voiceoverText: shot.dialogue || '',
          musicCue: shot.musicCue || null,
          directorNote: shot.audioDirectorNote || null,
        });
      }
    }
    return rows;
  }, [campaign.shots]);

  const sampleNarrationLine = useMemo(() => {
    const firstSpoken = clipRows.find((r) => r.voiceoverText.trim().length > 0)?.voiceoverText.trim();
    if (firstSpoken) return firstSpoken;
    const brand = campaign.styleGuidelines.brandName || 'BrandCraft';
    const tag = campaign.styleGuidelines.tagline || 'Crafted in permanence.';
    return `${brand}. ${tag}`;
  }, [clipRows, campaign.styleGuidelines.brandName, campaign.styleGuidelines.tagline]);

  // 1-Click AI Audio Director Agent
  const handleRunAudioDirector = async () => {
    setDirecting(true);
    setMusicStatusNote(null);
    onError(null);
    stopAllAudio();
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

      const planByKey = new Map(
        res.clipPlan.map((p) => [`${p.shotId}::${p.frameId || 'scene'}`, p])
      );

      onUpdate((prev) => ({
        ...prev,
        styleGuidelines: {
          ...prev.styleGuidelines,
          brandVoice: res.brandVoice,
        },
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

      if (res.musicFallbackNote) {
        setMusicStatusNote('Generated studio stereo score locally (Lyria 3.5 unavailable on current credentials).');
      }
    } catch (err) {
      onError(err instanceof Error ? err.message : 'AI Audio Director failed.');
    } finally {
      setDirecting(false);
    }
  };

  // Generate or regenerate background music track
  const handleGenerateMusicTrack = async (configToUse: BrandMusicConfig) => {
    setGeneratingMusic(true);
    setMusicStatusNote(null);
    onError(null);
    stopAllAudio();
    try {
      const totalDur = Math.max(
        16,
        Math.min(30, campaign.shots.reduce((acc, s) => acc + s.durationSeconds, 0) + 4)
      );
      const res = await api.generateMusic({
        presetId: configToUse.presetId,
        title: configToUse.title,
        genre: configToUse.genre,
        mood: configToUse.mood,
        bpm: configToUse.bpm,
        instruments: configToUse.instruments,
        prompt: configToUse.prompt,
        durationSeconds: totalDur,
        brandName: campaign.styleGuidelines.brandName,
      });

      const merged: BrandMusicConfig = {
        ...configToUse,
        ...res.music,
        enabled: true,
        autoDuck: configToUse.autoDuck,
        baseVolume: configToUse.baseVolume,
        duckedVolume: configToUse.duckedVolume,
        attackMs: configToUse.attackMs,
        releaseMs: configToUse.releaseMs,
      };
      onUpdate((prev) => ({ ...prev, brandMusic: merged }));
      setDraftMusic(merged);
      if (res.fallbackNote) {
        setMusicStatusNote('Rendered studio stereo score locally.');
      }
      return merged;
    } catch (err) {
      onError(err instanceof Error ? err.message : 'Failed to generate music track.');
      return null;
    } finally {
      setGeneratingMusic(false);
    }
  };

  // Upload custom music file (.wav / .mp3 / .ogg / .m4a)
  const handleUploadCustomMusic = async (file: File) => {
    setUploadingMusic(true);
    onError(null);
    stopAllAudio();
    try {
      const uploaded = await api.uploadMedia(file, 'music');
      const cleanTitle = file.name.replace(/\.[^.]+$/, '').slice(0, 60) || 'Custom Track';
      onUpdate((prev) => ({
        ...prev,
        brandMusic: {
          ...(prev.brandMusic || DEFAULT_BRAND_MUSIC),
          enabled: true,
          title: cleanTitle,
          genre: 'Custom Upload',
          source: 'uploaded',
          audioAssetId: uploaded.id,
          audioUrl: uploaded.url,
        },
      }));
    } catch (err) {
      onError(err instanceof Error ? err.message : 'Failed to upload music file.');
    } finally {
      setUploadingMusic(false);
    }
  };

  // Audition single voice (live Gemini 3.8 TTS or browser fallback)
  const handleAuditionVoice = async (targetVoice: BrandVoiceConfig, text: string, clipKey?: string) => {
    stopAllAudio();
    if (clipKey) setAuditioningClipKey(clipKey);
    else setAuditioningVoice(true);
    onError(null);
    try {
      const res = await api.synthesizeVoice({
        text: text.trim() || sampleNarrationLine,
        voiceId: targetVoice.voiceId,
        voiceStyle: targetVoice.voiceStyle,
        brandName: campaign.styleGuidelines.brandName,
        label: `audition_${targetVoice.voiceId.toLowerCase()}`,
      });
      if (res.mode === 'live_gemini_tts' && res.asset?.url) {
        playAudioUrl(res.asset.url, () => {
          setAuditioningVoice(false);
          setAuditioningClipKey(null);
        });
      } else {
        speakBrowserVoicePreview(res.text, res.voiceProfile, () => {
          setAuditioningVoice(false);
          setAuditioningClipKey(null);
        });
      }
    } catch {
      const preset = BRAND_VOICE_PRESETS.find((v) => v.id === targetVoice.voiceId) || BRAND_VOICE_PRESETS[0];
      speakBrowserVoicePreview(text.trim() || sampleNarrationLine, preset, () => {
        setAuditioningVoice(false);
        setAuditioningClipKey(null);
      });
    } finally {
      if (!clipKey) setAuditioningVoice(false);
    }
  };

  // Play / Pause raw music score
  const handleToggleMusicPlay = async () => {
    if (musicPlaying) {
      stopAllAudio();
      return;
    }
    stopAllAudio();
    let url = music.audioUrl;
    if (!url) {
      const generated = await handleGenerateMusicTrack(music);
      url = generated?.audioUrl || null;
    }
    if (!url) return;
    const audio = new Audio(url);
    audio.volume = Math.min(1, Math.max(0.1, music.baseVolume));
    audio.onended = () => setMusicPlaying(false);
    audio.onerror = () => setMusicPlaying(false);
    musicAudioRef.current = audio;
    setMusicPlaying(true);
    audio.play().catch(() => setMusicPlaying(false));
  };

  // Live Interactive Ducking Mix Preview: hear music enter at Open level -> duck smoothly under Voice -> swell back UP!
  const handleTestLiveDuckingMix = async () => {
    if (testingDuckMix) {
      stopAllAudio();
      return;
    }
    stopAllAudio();
    setTestingDuckMix(true);
    setDuckDemoPhase('open');
    onError(null);

    try {
      let trackUrl = music.audioUrl;
      if (!trackUrl) {
        const gen = await handleGenerateMusicTrack(music);
        trackUrl = gen?.audioUrl || null;
      }
      if (!trackUrl) {
        setTestingDuckMix(false);
        setDuckDemoPhase('idle');
        return;
      }

      const ctx = new AudioContext();
      mixCtxRef.current = ctx;
      if (ctx.state === 'suspended') await ctx.resume();

      const musicResp = await fetch(trackUrl);
      const musicBuf = await ctx.decodeAudioData(await musicResp.arrayBuffer());

      // Synthesize or prep voice audition line
      let voBuf: AudioBuffer | null = null;
      let fallbackSpeechText = sampleNarrationLine;
      let fallbackProfile: { genderHint?: 'female' | 'male'; speechRate?: number; speechPitch?: number } =
        BRAND_VOICE_PRESETS.find((v) => v.id === voice.voiceId) || BRAND_VOICE_PRESETS[0];

      try {
        const voRes = await api.synthesizeVoice({
          text: sampleNarrationLine,
          voiceId: voice.voiceId,
          voiceStyle: voice.voiceStyle,
          brandName: campaign.styleGuidelines.brandName,
          label: `duck_test_${voice.voiceId.toLowerCase()}`,
        });
        fallbackSpeechText = voRes.text;
        fallbackProfile = voRes.voiceProfile;
        if (voRes.mode === 'live_gemini_tts' && voRes.asset?.url) {
          const vr = await fetch(voRes.asset.url);
          if (vr.ok) {
            voBuf = await ctx.decodeAudioData(await vr.arrayBuffer());
          }
        }
      } catch {
        // Fall back gracefully to Web Speech API synced to the live ducking envelope
      }

      const musicSource = ctx.createBufferSource();
      musicSource.buffer = musicBuf;
      musicSource.loop = true;
      const musicGain = ctx.createGain();
      musicSource.connect(musicGain);
      musicGain.connect(ctx.destination);

      const now = ctx.currentTime;
      const openVol = music.baseVolume;
      const duckVol = music.autoDuck ? music.duckedVolume : openVol;
      const attackSec = (music.attackMs || 260) / 1000;
      const releaseSec = (music.releaseMs || 520) / 1000;

      const introSec = 1.4;
      const voDur = voBuf ? voBuf.duration : Math.max(2.6, Math.min(5.5, fallbackSpeechText.split(/\s+/).length * 0.42));
      const outroSec = 2.0;

      // 1. Music enters openly (1.4s)
      musicGain.gain.setValueAtTime(0.01, now);
      musicGain.gain.linearRampToValueAtTime(openVol, now + 0.35);

      // 2. Smooth duck DOWN right before narrator enters
      const duckStart = now + introSec - attackSec * 0.5;
      musicGain.gain.setValueAtTime(openVol, duckStart);
      musicGain.gain.linearRampToValueAtTime(duckVol, duckStart + attackSec);

      // 3. Voiceover enters at introSec
      if (voBuf) {
        const voSrc = ctx.createBufferSource();
        voSrc.buffer = voBuf;
        const voGain = ctx.createGain();
        voGain.gain.setValueAtTime(1.0, now + introSec);
        voSrc.connect(voGain);
        voGain.connect(ctx.destination);
        voSrc.start(now + introSec);
      } else {
        mixTimersRef.current.push(
          window.setTimeout(() => {
            speakBrowserVoicePreview(fallbackSpeechText, fallbackProfile);
          }, Math.round(introSec * 1000))
        );
      }

      // 4. Smooth swell UP when narrator finishes, then gentle fade-out
      const swellStart = now + introSec + voDur;
      const swellVol = Math.min(0.95, openVol * 1.12);
      musicGain.gain.setValueAtTime(duckVol, swellStart);
      musicGain.gain.linearRampToValueAtTime(swellVol, swellStart + releaseSec);

      const endAt = swellStart + outroSec;
      musicGain.gain.setValueAtTime(swellVol, endAt - 0.6);
      musicGain.gain.linearRampToValueAtTime(0.001, endAt);

      musicSource.start(now);
      musicSource.stop(endAt + 0.05);

      // Visual phase updates so user sees the live gain transition happen in sync!
      mixTimersRef.current.push(
        window.setTimeout(() => setDuckDemoPhase('ducked'), Math.round(introSec * 1000)),
        window.setTimeout(() => setDuckDemoPhase('swell'), Math.round((introSec + voDur) * 1000)),
        window.setTimeout(() => stopAllAudio(), Math.round((introSec + voDur + outroSec + 0.1) * 1000))
      );
    } catch (err) {
      stopAllAudio();
      onError(err instanceof Error ? err.message : 'Unable to play live ducking preview.');
    }
  };

  // Update individual clip narration or music cue
  const updateClipAudio = (
    shotId: string,
    frameId: string | null,
    patch: { voiceoverText?: string; musicCue?: MusicCue }
  ) => {
    onUpdate((prev) => ({
      ...prev,
      shots: prev.shots.map((shot) => {
        if (shot.id !== shotId) return shot;
        if (frameId && shot.frames) {
          return {
            ...shot,
            frames: shot.frames.map((frame) => {
              if (frame.id !== frameId) return frame;
              const nextVo = patch.voiceoverText !== undefined ? patch.voiceoverText : frame.voiceoverText;
              const nextCue =
                patch.musicCue !== undefined
                  ? patch.musicCue
                  : patch.voiceoverText !== undefined
                  ? patch.voiceoverText.trim()
                    ? 'duck'
                    : 'swell'
                  : frame.musicCue;
              return {
                ...frame,
                voiceoverText: nextVo,
                voiceoverAssetId: patch.voiceoverText !== undefined ? null : frame.voiceoverAssetId,
                voiceoverUrl: patch.voiceoverText !== undefined ? null : frame.voiceoverUrl,
                musicCue: nextCue,
              };
            }),
          };
        }
        const nextVo = patch.voiceoverText !== undefined ? patch.voiceoverText : shot.dialogue;
        const nextCue =
          patch.musicCue !== undefined
            ? patch.musicCue
            : patch.voiceoverText !== undefined
            ? patch.voiceoverText.trim()
              ? 'duck'
              : 'swell'
            : shot.musicCue;
        return {
          ...shot,
          dialogue: nextVo,
          voiceoverAssetId: patch.voiceoverText !== undefined ? null : shot.voiceoverAssetId,
          voiceoverUrl: patch.voiceoverText !== undefined ? null : shot.voiceoverUrl,
          musicCue: nextCue,
        };
      }),
    }));
  };

  const openVoiceEditor = () => {
    setDraftVoice({ ...voice });
    setCustomTestLine(sampleNarrationLine);
    setEditingVoice(true);
  };

  const openMusicEditor = () => {
    setDraftMusic({ ...music });
    setEditingMusic(true);
  };

  const applyVoiceDraft = () => {
    const preset = BRAND_VOICE_PRESETS.find((v) => v.id === draftVoice.voiceId) || BRAND_VOICE_PRESETS[0];
    onUpdate((prev) => ({
      ...prev,
      styleGuidelines: {
        ...prev.styleGuidelines,
        brandVoice: {
          ...draftVoice,
          voiceName: preset.name,
          voiceLabel: preset.label,
        },
      },
      // Clear cached VO clips if voice persona changed so new voice renders cleanly
      shots:
        prev.styleGuidelines.brandVoice?.voiceId !== draftVoice.voiceId
          ? prev.shots.map((s) => ({
              ...s,
              voiceoverAssetId: null,
              voiceoverUrl: null,
              frames: s.frames?.map((f) => ({ ...f, voiceoverAssetId: null, voiceoverUrl: null })),
            }))
          : prev.shots,
    }));
    setEditingVoice(false);
  };

  const openPct = Math.round((music.baseVolume ?? 0.6) * 100);
  const duckPct = Math.round((music.duckedVolume ?? 0.17) * 100);

  return (
    <div className="space-y-4 pt-3 border-t border-white/[0.06]">
      {/* Section Header */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-sm font-medium text-zinc-200">Voiceover &amp; Music</h2>
          <p className="text-[11px] text-zinc-500">
            Let the AI Audio Director cast your narrator, write timed clip lines, and score auto-ducking music — or customize like Google Flow.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={handleTestLiveDuckingMix}
            disabled={directing || generatingMusic || !music.enabled}
            className="btn-secondary inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-[11px]"
            title="Hear the background music smoothly duck down under the voiceover and swell back up"
          >
            {testingDuckMix ? (
              <Square className="h-3 w-3 fill-current" />
            ) : (
              <Volume2 className="h-3 w-3" />
            )}
            <span>
              {testingDuckMix
                ? duckDemoPhase === 'ducked'
                  ? `Ducked (${duckPct}%)`
                  : duckDemoPhase === 'swell'
                  ? 'Swelling Up'
                  : 'Music In...'
                : 'Test Auto-Duck Mix'}
            </span>
          </button>

          <button
            type="button"
            onClick={handleRunAudioDirector}
            disabled={directing}
            className="inline-flex items-center gap-1.5 rounded-full bg-zinc-200 px-3.5 py-1.5 text-[11px] font-semibold text-[#09090B] hover:bg-white disabled:opacity-45 transition-colors"
          >
            {directing ? <RefreshCw className="h-3 w-3 animate-spin" /> : <Wand2 className="h-3 w-3" />}
            <span>{directing ? 'Directing Audio...' : 'AI Audio Director'}</span>
          </button>
        </div>
      </div>

      {/* Two Flow-Style Audio Asset Cards: Voiceover + Music */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        {/* Card 1: Voiceover Voice Asset */}
        <div className="studio-surface rounded-2xl p-4 flex flex-col justify-between gap-3.5">
          <div className="flex items-start justify-between gap-3">
            <div className="flex items-center gap-3 min-w-0">
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-white/10 bg-white/[0.04] text-white">
                <Mic className="h-4.5 w-4.5" />
              </div>
              <div className="min-w-0">
                <div className="flex items-center gap-2">
                  <span className="text-sm font-semibold text-white truncate">{voice.voiceName}</span>
                  <span className="rounded-md border border-white/10 bg-white/[0.04] px-1.5 py-0.5 font-mono-tech text-[10px] text-zinc-300">
                    {voice.voiceLabel}
                  </span>
                </div>
                <p className="mt-0.5 text-[11px] text-zinc-400 line-clamp-1">{voice.voiceStyle}</p>
              </div>
            </div>

            <div className="flex items-center gap-1.5 shrink-0">
              <button
                type="button"
                onClick={() => handleAuditionVoice(voice, sampleNarrationLine)}
                disabled={auditioningVoice}
                className="inline-flex items-center gap-1 rounded-lg border border-white/10 bg-white/[0.04] px-2.5 py-1.5 text-[11px] text-zinc-200 hover:bg-white hover:text-[#09090B] transition-colors"
                title="Audition voiceover"
              >
                {auditioningVoice ? <RefreshCw className="h-3 w-3 animate-spin" /> : <Play className="h-3 w-3 fill-current" />}
                <span>Preview</span>
              </button>
              <button
                type="button"
                onClick={openVoiceEditor}
                className="inline-flex items-center gap-1 rounded-lg border border-white/10 bg-white/[0.04] px-2.5 py-1.5 text-[11px] text-zinc-200 hover:bg-white/15 transition-colors"
                title="Modify voice persona & delivery style"
              >
                <Pencil className="h-3 w-3" />
                <span>Modify</span>
              </button>
            </div>
          </div>

          {/* Quick Persona Switch Pills (Flow-style instant switching) */}
          <div className="flex flex-wrap items-center gap-1.5">
            {BRAND_VOICE_PRESETS.map((vp) => {
              const active = voice.voiceId === vp.id;
              return (
                <button
                  key={vp.id}
                  type="button"
                  onClick={() =>
                    onUpdate((prev) => ({
                      ...prev,
                      styleGuidelines: {
                        ...prev.styleGuidelines,
                        brandVoice: {
                          ...voice,
                          voiceId: vp.id,
                          voiceName: vp.name,
                          voiceLabel: vp.label,
                          voiceStyle: vp.defaultStyle,
                        },
                      },
                    }))
                  }
                  className={`rounded-lg px-2.5 py-1 text-[11px] font-medium transition-colors ${
                    active
                      ? 'bg-white text-[#09090B]'
                      : 'border border-white/[0.07] bg-[#0B0B0E] text-zinc-400 hover:border-white/20 hover:text-zinc-200'
                  }`}
                >
                  {vp.name}
                </button>
              );
            })}
          </div>

          {/* Director Rationale or Sample Line */}
          <div className="rounded-xl border border-white/[0.06] bg-[#0C0C0F] px-3 py-2 text-[11px] text-zinc-400">
            {campaign.audioDirector?.voiceRationale ? (
              <div className="flex items-start gap-2">
                <Sparkles className="h-3.5 w-3.5 shrink-0 text-zinc-400 mt-0.5" />
                <span className="leading-relaxed">{campaign.audioDirector.voiceRationale}</span>
              </div>
            ) : (
              <span className="italic text-zinc-500 line-clamp-1">&ldquo;{sampleNarrationLine}&rdquo;</span>
            )}
          </div>
        </div>

        {/* Card 2: Background Music & Auto-Ducking Asset */}
        <div className="studio-surface rounded-2xl p-4 flex flex-col justify-between gap-3.5">
          <div className="flex items-start justify-between gap-3">
            <div className="flex items-center gap-3 min-w-0">
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-white/10 bg-white/[0.04] text-white">
                {music.enabled ? <Music className="h-4.5 w-4.5" /> : <VolumeX className="h-4.5 w-4.5 text-zinc-500" />}
              </div>
              <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-1.5">
                  <span className="text-sm font-semibold text-white truncate">{music.title}</span>
                  <span className="rounded-md border border-white/10 bg-white/[0.04] px-1.5 py-0.5 font-mono-tech text-[10px] text-zinc-300">
                    {music.bpm} BPM
                  </span>
                  <span className="rounded-md border border-white/[0.08] bg-white/[0.02] px-1.5 py-0.5 font-mono-tech text-[9px] text-zinc-400">
                    {music.source === 'lyria'
                      ? 'Lyria 3.5'
                      : music.source === 'uploaded'
                      ? 'Uploaded'
                      : music.audioUrl
                      ? 'Studio Score'
                      : 'Ready'}
                  </span>
                </div>
                <p className="mt-0.5 text-[11px] text-zinc-400 line-clamp-1">
                  {music.genre} · {music.mood}
                </p>
              </div>
            </div>

            <div className="flex items-center gap-1.5 shrink-0">
              <button
                type="button"
                onClick={handleToggleMusicPlay}
                disabled={generatingMusic || !music.enabled}
                className="inline-flex items-center gap-1 rounded-lg border border-white/10 bg-white/[0.04] px-2.5 py-1.5 text-[11px] text-zinc-200 hover:bg-white hover:text-[#09090B] transition-colors"
                title={musicPlaying ? 'Stop music preview' : 'Play background music'}
              >
                {generatingMusic ? (
                  <RefreshCw className="h-3 w-3 animate-spin" />
                ) : musicPlaying ? (
                  <Square className="h-3 w-3 fill-current" />
                ) : (
                  <Play className="h-3 w-3 fill-current" />
                )}
                <span>{musicPlaying ? 'Stop' : music.audioUrl ? 'Play' : 'Generate'}</span>
              </button>

              <button
                type="button"
                onClick={openMusicEditor}
                className="inline-flex items-center gap-1 rounded-lg border border-white/10 bg-white/[0.04] px-2.5 py-1.5 text-[11px] text-zinc-200 hover:bg-white/15 transition-colors"
                title="Modify score prompt, BPM & ducking levels"
              >
                <Sliders className="h-3 w-3" />
                <span>Modify</span>
              </button>

              <label
                className="cursor-pointer inline-flex items-center justify-center rounded-lg border border-white/10 bg-white/[0.04] p-1.5 text-zinc-300 hover:bg-white/15 transition-colors"
                title="Upload custom music track (.mp3, .wav, .ogg, .m4a)"
              >
                {uploadingMusic ? <RefreshCw className="h-3.5 w-3.5 animate-spin" /> : <Upload className="h-3.5 w-3.5" />}
                <input
                  type="file"
                  accept="audio/wav,audio/mpeg,audio/ogg,audio/mp4,.wav,.mp3,.ogg,.m4a"
                  className="hidden"
                  onChange={(e) => {
                    const f = e.target.files?.[0];
                    if (f) handleUploadCustomMusic(f);
                    e.target.value = '';
                  }}
                />
              </label>
            </div>
          </div>

          {/* Quick Score Preset Switch Pills */}
          <div className="flex flex-wrap items-center gap-1.5">
            {MUSIC_PRESETS.map((mp) => {
              const active = music.presetId === mp.id && music.source !== 'uploaded';
              return (
                <button
                  key={mp.id}
                  type="button"
                  disabled={generatingMusic}
                  onClick={() => {
                    const nextMusic: BrandMusicConfig = {
                      ...music,
                      enabled: true,
                      presetId: mp.id,
                      title: mp.title,
                      genre: mp.genre,
                      mood: mp.mood,
                      bpm: mp.bpm,
                      instruments: mp.instruments,
                      prompt: mp.defaultPrompt,
                      baseVolume: mp.defaultBaseVolume,
                      duckedVolume: mp.defaultDuckedVolume,
                      source: 'studio_synth',
                    };
                    onUpdate((prev) => ({ ...prev, brandMusic: nextMusic }));
                    handleGenerateMusicTrack(nextMusic);
                  }}
                  className={`rounded-lg px-2.5 py-1 text-[11px] font-medium transition-colors ${
                    active
                      ? 'bg-white text-[#09090B]'
                      : 'border border-white/[0.07] bg-[#0B0B0E] text-zinc-400 hover:border-white/20 hover:text-zinc-200'
                  }`}
                >
                  {mp.title}
                </button>
              );
            })}
          </div>

          {/* Live Auto-Ducking Summary Bar */}
          <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-white/[0.06] bg-[#0C0C0F] px-3 py-2 text-[11px]">
            <div className="flex items-center gap-2 min-w-0">
              <span
                className={`h-2 w-2 rounded-full ${
                  duckDemoPhase === 'ducked'
                    ? 'bg-amber-400 animate-pulse'
                    : duckDemoPhase === 'swell'
                    ? 'bg-emerald-400 animate-pulse'
                    : music.autoDuck
                    ? 'bg-emerald-400/80'
                    : 'bg-zinc-600'
                }`}
              />
              <span className="text-zinc-300 truncate">
                {music.autoDuck
                  ? `Auto-Duck Active: ${openPct}% open → ${duckPct}% under voice`
                  : `Constant Bed (${openPct}%)`}
              </span>
            </div>
            <button
              type="button"
              onClick={() =>
                onUpdate((prev) => ({
                  ...prev,
                  brandMusic: { ...music, autoDuck: !music.autoDuck },
                }))
              }
              className="font-mono-tech text-[10px] text-zinc-400 hover:text-white underline underline-offset-2 shrink-0"
            >
              {music.autoDuck ? 'Disable Duck' : 'Enable Duck'}
            </button>
          </div>
          {musicStatusNote && (
            <p className="text-[10px] text-zinc-500 px-1">{musicStatusNote}</p>
          )}
        </div>
      </div>

      {/* Per-Clip Narration & Music Rise/Duck Plan */}
      {clipRows.length > 0 && (
        <div className="studio-surface rounded-2xl p-4 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <span className="text-xs font-medium text-zinc-200">Clip Narration &amp; Music Dynamics</span>
              <span className="font-mono-tech text-[10px] text-zinc-500">
                {clipRows.filter((r) => r.voiceoverText.trim()).length}/{clipRows.length} spoken · click cue badge to change rise/duck
              </span>
            </div>
            {campaign.audioDirector?.musicRationale && (
              <span className="text-[11px] text-zinc-500 truncate max-w-md">
                {campaign.audioDirector.musicRationale}
              </span>
            )}
          </div>

          <div className="divide-y divide-white/[0.05] rounded-xl border border-white/[0.06] bg-[#0B0B0E] overflow-hidden">
            {clipRows.map((row) => {
              const hasVo = row.voiceoverText.trim().length > 0;
              const meta = cueMeta(row.musicCue, hasVo);
              const CueIcon = meta.Icon;
              const isAuditioning = auditioningClipKey === row.key;

              return (
                <div
                  key={row.key}
                  className="flex flex-col sm:flex-row sm:items-center gap-2.5 px-3 py-2.5 hover:bg-white/[0.015] transition-colors"
                >
                  <div className="flex items-center gap-2 sm:w-44 shrink-0 min-w-0">
                    <span className="font-mono-tech text-[10px] text-zinc-500">
                      #{String(row.clipNumber).padStart(2, '0')}
                    </span>
                    <span className="text-xs font-medium text-zinc-200 truncate">{row.title}</span>
                    <span className="font-mono-tech text-[10px] text-zinc-600 shrink-0">
                      {row.durationSeconds}s
                    </span>
                  </div>

                  <input
                    type="text"
                    value={row.voiceoverText}
                    onChange={(e) => updateClipAudio(row.shotId, row.frameId, { voiceoverText: e.target.value })}
                    placeholder="Silent visual beat — music swells up..."
                    className="studio-input flex-1 rounded-lg px-3 py-1.5 text-xs text-zinc-100 placeholder:text-zinc-600"
                    aria-label={`Narration for clip ${row.clipNumber}`}
                  />

                  <div className="flex items-center gap-1.5 shrink-0">
                    {hasVo && (
                      <button
                        type="button"
                        onClick={() => handleAuditionVoice(voice, row.voiceoverText, row.key)}
                        className="rounded-lg border border-white/[0.08] bg-white/[0.03] p-1.5 text-zinc-300 hover:bg-white hover:text-[#09090B] transition-colors"
                        title="Audition this line"
                      >
                        {isAuditioning ? (
                          <RefreshCw className="h-3 w-3 animate-spin" />
                        ) : (
                          <Play className="h-3 w-3 fill-current" />
                        )}
                      </button>
                    )}

                    <button
                      type="button"
                      onClick={() => {
                        const current: MusicCue = row.musicCue || (hasVo ? 'duck' : 'swell');
                        const next = CUE_CYCLE[(CUE_CYCLE.indexOf(current) + 1) % CUE_CYCLE.length];
                        updateClipAudio(row.shotId, row.frameId, { musicCue: next });
                      }}
                      title={row.directorNote || 'Click to cycle music behavior (Duck / Swell / Build / Resolve)'}
                      className={`inline-flex items-center gap-1 rounded-lg border px-2 py-1 font-mono-tech text-[10px] transition-colors ${meta.cls}`}
                    >
                      <CueIcon className="h-3 w-3" />
                      <span>{meta.label}</span>
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* Google Flow–Style Voice Modifier Modal */}
      {editingVoice && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 backdrop-blur-md p-4">
          <div className="w-full max-w-lg rounded-2xl border border-white/10 bg-[#111114] p-6 space-y-5 max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Mic className="h-4 w-4 text-zinc-300" />
                <h3 className="font-display text-sm font-semibold text-white">Modify Voiceover Voice</h3>
              </div>
              <button type="button" onClick={() => setEditingVoice(false)} className="text-zinc-500 hover:text-white">
                <X className="h-4 w-4" />
              </button>
            </div>

            {/* Voice Persona Grid */}
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
              {BRAND_VOICE_PRESETS.map((vp) => {
                const selected = draftVoice.voiceId === vp.id;
                return (
                  <button
                    key={vp.id}
                    type="button"
                    onClick={() =>
                      setDraftVoice((prev) => ({
                        ...prev,
                        voiceId: vp.id,
                        voiceName: vp.name,
                        voiceLabel: vp.label,
                        voiceStyle: vp.defaultStyle,
                      }))
                    }
                    className={`rounded-xl border p-3 text-left transition-all ${
                      selected
                        ? 'border-white/70 bg-white/[0.08]'
                        : 'border-white/[0.08] bg-[#0B0B0E] hover:border-white/25'
                    }`}
                  >
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-semibold text-white">{vp.name}</span>
                      {selected && <Check className="h-3.5 w-3.5 text-white" />}
                    </div>
                    <div className="mt-0.5 text-[10px] text-zinc-400">{vp.label}</div>
                    <p className="mt-1.5 text-[10px] text-zinc-500 line-clamp-2">{vp.description}</p>
                  </button>
                );
              })}
            </div>

            {/* Delivery Direction Prompt + Flow-style Quick Modifiers */}
            <div className="space-y-2">
              <label className="text-xs font-medium text-zinc-300">Vocal Delivery Direction</label>
              <textarea
                rows={2}
                value={draftVoice.voiceStyle}
                onChange={(e) => setDraftVoice((prev) => ({ ...prev, voiceStyle: e.target.value }))}
                className="studio-input w-full rounded-xl px-3.5 py-2 text-xs leading-relaxed"
                placeholder="Describe tone, pacing, warmth, intimacy..."
              />
              <div className="flex flex-wrap gap-1.5">
                {VOICE_REMIX_CHIPS.map((chip) => (
                  <button
                    key={chip.label}
                    type="button"
                    onClick={() =>
                      setDraftVoice((prev) => ({
                        ...prev,
                        voiceStyle: prev.voiceStyle.includes(chip.modifier)
                          ? prev.voiceStyle
                          : `${prev.voiceStyle.replace(/\.$/, '')}, ${chip.modifier}`,
                      }))
                    }
                    className="rounded-full border border-white/10 bg-white/[0.03] px-2.5 py-1 text-[10px] text-zinc-300 hover:border-white/30 hover:text-white transition-colors"
                  >
                    {chip.label}
                  </button>
                ))}
              </div>
            </div>

            {/* Audition Test Line */}
            <div className="space-y-1.5">
              <label className="text-xs font-medium text-zinc-300">Test Narration Line</label>
              <div className="flex gap-2">
                <input
                  type="text"
                  value={customTestLine}
                  onChange={(e) => setCustomTestLine(e.target.value)}
                  className="studio-input flex-1 rounded-xl px-3 py-2 text-xs"
                />
                <button
                  type="button"
                  onClick={() => handleAuditionVoice(draftVoice, customTestLine)}
                  className="btn-secondary inline-flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs shrink-0"
                >
                  <Play className="h-3 w-3 fill-current" />
                  <span>Audition</span>
                </button>
              </div>
            </div>

            <div className="flex items-center justify-between pt-2 border-t border-white/[0.06]">
              <div className="inline-flex rounded-lg border border-white/10 bg-[#0B0B0E] p-0.5 text-[11px]">
                <button
                  type="button"
                  onClick={() => setDraftVoice((p) => ({ ...p, voiceMode: 'dedicated_vo' }))}
                  className={`rounded-md px-2.5 py-1 font-medium ${
                    draftVoice.voiceMode === 'dedicated_vo' ? 'bg-white text-[#09090B]' : 'text-zinc-400'
                  }`}
                >
                  Dedicated VO
                </button>
                <button
                  type="button"
                  onClick={() => setDraftVoice((p) => ({ ...p, voiceMode: 'embedded_audio' }))}
                  className={`rounded-md px-2.5 py-1 font-medium ${
                    draftVoice.voiceMode === 'embedded_audio' ? 'bg-white text-[#09090B]' : 'text-zinc-400'
                  }`}
                >
                  Embedded
                </button>
              </div>

              <div className="flex items-center gap-2">
                <button type="button" onClick={() => setEditingVoice(false)} className="btn-secondary rounded-lg px-3.5 py-2 text-xs">
                  Cancel
                </button>
                <button type="button" onClick={applyVoiceDraft} className="btn-primary rounded-lg px-4 py-2 text-xs">
                  Save Voice
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Google Flow–Style Music & Auto-Ducking Modifier Modal */}
      {editingMusic && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 backdrop-blur-md p-4">
          <div className="w-full max-w-xl rounded-2xl border border-white/10 bg-[#111114] p-6 space-y-5 max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Music className="h-4 w-4 text-zinc-300" />
                <h3 className="font-display text-sm font-semibold text-white">Modify Background Music &amp; Ducking</h3>
              </div>
              <button type="button" onClick={() => setEditingMusic(false)} className="text-zinc-500 hover:text-white">
                <X className="h-4 w-4" />
              </button>
            </div>

            {/* Score Style Presets */}
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
              {MUSIC_PRESETS.map((mp) => {
                const selected = draftMusic.presetId === mp.id;
                return (
                  <button
                    key={mp.id}
                    type="button"
                    onClick={() =>
                      setDraftMusic((prev) => ({
                        ...prev,
                        presetId: mp.id,
                        title: mp.title,
                        genre: mp.genre,
                        mood: mp.mood,
                        bpm: mp.bpm,
                        instruments: mp.instruments,
                        prompt: mp.defaultPrompt,
                        baseVolume: mp.defaultBaseVolume,
                        duckedVolume: mp.defaultDuckedVolume,
                      }))
                    }
                    className={`rounded-xl border p-2.5 text-left transition-all ${
                      selected
                        ? 'border-white/70 bg-white/[0.08]'
                        : 'border-white/[0.08] bg-[#0B0B0E] hover:border-white/25'
                    }`}
                  >
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-semibold text-white truncate">{mp.title}</span>
                      <span className="font-mono-tech text-[9px] text-zinc-400">{mp.bpm}</span>
                    </div>
                    <div className="mt-0.5 text-[10px] text-zinc-500 truncate">{mp.genre}</div>
                  </button>
                );
              })}
            </div>

            {/* Editable Prompt + Flow Remix Chips */}
            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <label className="text-xs font-medium text-zinc-300">Score Prompt (Instrumental)</label>
                <span className="font-mono-tech text-[10px] text-zinc-500">{draftMusic.bpm} BPM</span>
              </div>
              <textarea
                rows={3}
                value={draftMusic.prompt}
                onChange={(e) => setDraftMusic((prev) => ({ ...prev, prompt: e.target.value }))}
                className="studio-input w-full rounded-xl px-3.5 py-2 text-xs leading-relaxed"
                placeholder="Describe instruments, atmosphere, energy arc (instrumental only)..."
              />
              <div className="flex flex-wrap gap-1.5">
                {MUSIC_REMIX_CHIPS.map((chip) => (
                  <button
                    key={chip.label}
                    type="button"
                    onClick={() =>
                      setDraftMusic((prev) => ({
                        ...prev,
                        bpm: chip.bpmDelta
                          ? Math.max(64, Math.min(144, prev.bpm + chip.bpmDelta))
                          : prev.bpm,
                        prompt: prev.prompt.includes(chip.modifier)
                          ? prev.prompt
                          : `${prev.prompt.replace(/\.$/, '')}, ${chip.modifier}`,
                      }))
                    }
                    className="rounded-full border border-white/10 bg-white/[0.03] px-2.5 py-1 text-[10px] text-zinc-300 hover:border-white/30 hover:text-white transition-colors"
                  >
                    {chip.label}
                  </button>
                ))}
              </div>
            </div>

            {/* Tempo & Dynamic Ducking Controls */}
            <div className="rounded-xl border border-white/[0.08] bg-[#0B0B0E] p-4 space-y-3.5">
              <div className="flex items-center justify-between">
                <span className="text-xs font-medium text-zinc-200">Tempo &amp; Voice Auto-Ducking</span>
                <label className="inline-flex cursor-pointer items-center gap-2 text-[11px] text-zinc-300">
                  <input
                    type="checkbox"
                    checked={draftMusic.autoDuck}
                    onChange={(e) => setDraftMusic((prev) => ({ ...prev, autoDuck: e.target.checked }))}
                    className="h-3.5 w-3.5 accent-white"
                  />
                  <span>Auto-duck beneath voice</span>
                </label>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div className="space-y-1">
                  <div className="flex justify-between text-[11px] text-zinc-400">
                    <span>Tempo</span>
                    <span className="font-mono-tech text-zinc-200">{draftMusic.bpm} BPM</span>
                  </div>
                  <input
                    type="range"
                    min={64}
                    max={144}
                    value={draftMusic.bpm}
                    onChange={(e) => setDraftMusic((p) => ({ ...p, bpm: Number(e.target.value) }))}
                    className="w-full accent-white"
                  />
                </div>

                <div className="space-y-1">
                  <div className="flex justify-between text-[11px] text-zinc-400">
                    <span>Music Open</span>
                    <span className="font-mono-tech text-emerald-300">{Math.round(draftMusic.baseVolume * 100)}%</span>
                  </div>
                  <input
                    type="range"
                    min={30}
                    max={95}
                    value={Math.round(draftMusic.baseVolume * 100)}
                    onChange={(e) => {
                      const v = Number(e.target.value) / 100;
                      setDraftMusic((p) => ({
                        ...p,
                        baseVolume: v,
                        duckedVolume: Math.min(p.duckedVolume, Math.max(0.06, v - 0.12)),
                      }));
                    }}
                    className="w-full accent-white"
                  />
                </div>

                <div className="space-y-1">
                  <div className="flex justify-between text-[11px] text-zinc-400">
                    <span>Under Voice</span>
                    <span className="font-mono-tech text-amber-300">{Math.round(draftMusic.duckedVolume * 100)}%</span>
                  </div>
                  <input
                    type="range"
                    min={5}
                    max={45}
                    disabled={!draftMusic.autoDuck}
                    value={Math.round(draftMusic.duckedVolume * 100)}
                    onChange={(e) =>
                      setDraftMusic((p) => ({
                        ...p,
                        duckedVolume: Math.min(p.baseVolume - 0.08, Number(e.target.value) / 100),
                      }))
                    }
                    className="w-full accent-white disabled:opacity-40"
                  />
                </div>
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-white/[0.06]">
              <label className="inline-flex cursor-pointer items-center gap-2 text-xs text-zinc-400">
                <input
                  type="checkbox"
                  checked={draftMusic.enabled}
                  onChange={(e) => setDraftMusic((p) => ({ ...p, enabled: e.target.checked }))}
                  className="h-3.5 w-3.5 accent-white"
                />
                <span>Include music in commercial</span>
              </label>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => {
                    onUpdate((prev) => ({ ...prev, brandMusic: draftMusic }));
                    setEditingMusic(false);
                  }}
                  className="btn-secondary rounded-lg px-3.5 py-2 text-xs"
                >
                  Apply Settings
                </button>
                <button
                  type="button"
                  disabled={generatingMusic}
                  onClick={async () => {
                    await handleGenerateMusicTrack(draftMusic);
                    setEditingMusic(false);
                  }}
                  className="btn-primary inline-flex items-center gap-1.5 rounded-lg px-4 py-2 text-xs"
                >
                  {generatingMusic ? <RefreshCw className="h-3.5 w-3.5 animate-spin" /> : <Sparkles className="h-3.5 w-3.5" />}
                  <span>Regenerate Score</span>
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
