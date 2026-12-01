import React, { useEffect, useState } from 'react';
import { ArrowLeft, ArrowRight, Check, Mic, Play, RefreshCw, Sparkles, Square } from 'lucide-react';
import { BRAND_VOICE_PRESETS, DEFAULT_BRAND_VOICE, VOICE_TONE_PILLS } from '../../constants';
import { api } from '../../lib/api';
import { playAudioUrl, speakBrowserVoicePreview, stopVoiceAudition } from '../../lib/voicePreview';
import type { BrandPalette, BrandVoiceConfig, CampaignState, PaletteAnalysis, StyleGuidelines, VoicePreset } from '../../types';
import { BrandPdfImportBar, type PdfImportSummary } from '../BrandPdfImportBar';

interface Step3Props {
  campaign: CampaignState;
  pdfSummary: PdfImportSummary | null;
  onPdfExtracted: (payload: {
    palette: Partial<BrandPalette>;
    guidelines: Partial<StyleGuidelines>;
    analysis: PaletteAnalysis;
    summary: PdfImportSummary;
  }) => void;
  onUpdate: (updater: (prev: CampaignState) => CampaignState) => void;
  onBack: () => void;
  onNext: () => void;
  onError: (msg: string | null) => void;
}

export const Step3StyleGuidelines: React.FC<Step3Props> = ({
  campaign,
  pdfSummary,
  onPdfExtracted,
  onUpdate,
  onBack,
  onNext,
  onError,
}) => {
  const [brief, setBrief] = useState('');
  const [drafting, setDrafting] = useState(false);
  const [auditioningId, setAuditioningId] = useState<string | null>(null);
  const [loadingVoiceId, setLoadingVoiceId] = useState<string | null>(null);
  const [sampleText, setSampleText] = useState('');
  const g = campaign.styleGuidelines;
  const activeVoice: BrandVoiceConfig = g.brandVoice || DEFAULT_BRAND_VOICE;

  useEffect(() => {
    return () => stopVoiceAudition();
  }, []);

  const setField = <K extends keyof StyleGuidelines>(key: K, val: StyleGuidelines[K]) => {
    onUpdate((prev) => ({
      ...prev,
      styleGuidelines: { ...prev.styleGuidelines, [key]: val },
    }));
  };

  const setVoiceField = (patch: Partial<BrandVoiceConfig>) => {
    onUpdate((prev) => ({
      ...prev,
      styleGuidelines: {
        ...prev.styleGuidelines,
        brandVoice: { ...(prev.styleGuidelines.brandVoice || DEFAULT_BRAND_VOICE), ...patch },
      },
    }));
  };

  const handleSelectVoice = (preset: VoicePreset) => {
    onUpdate((prev) => ({
      ...prev,
      styleGuidelines: {
        ...prev.styleGuidelines,
        brandVoice: {
          ...(prev.styleGuidelines.brandVoice || DEFAULT_BRAND_VOICE),
          voiceId: preset.id,
          voiceName: preset.name,
          voiceLabel: preset.label,
          voiceStyle: preset.defaultStyle,
        },
      },
      // Clear any previously synthesized WAV tracks from a different voice so all clips stay 100% single-voice
      shots: prev.shots.map((s) => ({
        ...s,
        voiceoverAssetId: null,
        voiceoverUrl: null,
        frames: s.frames?.map((f) => ({
          ...f,
          voiceoverAssetId: null,
          voiceoverUrl: null,
        })),
      })),
    }));
  };

  const handleAuditionVoice = async (preset: VoicePreset, e: React.MouseEvent) => {
    e.stopPropagation();
    if (auditioningId === preset.id) {
      stopVoiceAudition();
      setAuditioningId(null);
      return;
    }

    stopVoiceAudition();
    setLoadingVoiceId(preset.id);
    onError(null);

    const line =
      sampleText.trim() ||
      `${g.brandName || 'Aurelia Atelier'}. ${g.tagline || 'Crafted in Permanence'}. Every frame speaks with one unmistakable voice.`;
    const styleToUse = activeVoice.voiceId === preset.id ? activeVoice.voiceStyle : preset.defaultStyle;

    try {
      const res = await api.synthesizeVoice({
        text: line,
        voiceId: preset.id,
        voiceStyle: styleToUse,
        brandName: g.brandName,
        label: `audition_${preset.id.toLowerCase()}`,
      });
      setAuditioningId(preset.id);
      if (res.mode === 'live_gemini_tts' && res.asset?.url) {
        playAudioUrl(res.asset.url, () => setAuditioningId(null));
      } else {
        speakBrowserVoicePreview(res.text, res.voiceProfile, () => setAuditioningId(null));
      }
    } catch (err) {
      onError(err instanceof Error ? err.message : 'Unable to audition voice.');
      setAuditioningId(null);
    } finally {
      setLoadingVoiceId(null);
    }
  };

  const toggleTonePill = (pill: string) => {
    const current = g.voiceAndTone
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean);
    const exists = current.some((c) => c.toLowerCase() === pill.toLowerCase());
    const next = exists
      ? current.filter((c) => c.toLowerCase() !== pill.toLowerCase())
      : [...current, pill];
    setField('voiceAndTone', next.join(', '));
  };

  const handleAiDraft = async () => {
    if (!brief.trim()) return;
    setDrafting(true);
    onError(null);
    try {
      const res = await api.draftGuidelines(brief.trim(), campaign.heroAsset?.id || null, campaign.brandPalette);
      onUpdate((prev) => ({
        ...prev,
        styleGuidelines: {
          ...prev.styleGuidelines,
          ...res.guidelines,
          brandVoice: res.guidelines.brandVoice || prev.styleGuidelines.brandVoice,
        },
      }));
      setBrief('');
    } catch (err) {
      onError(err instanceof Error ? err.message : 'Unable to draft style guidelines.');
    } finally {
      setDrafting(false);
    }
  };

  return (
    <section className="space-y-8">
      {/* Header */}
      <div>
        <h1 className="font-display text-2xl font-semibold text-white">Style Guidelines</h1>
        <p className="mt-1 text-sm text-zinc-400">
          Establish brand story, tone of voice, and strict guardrails enforced during prompt synthesis and VLM auditing.
        </p>
      </div>

      {/* Import Brand Guidelines PDF (auto-populates Steps 2 & 3) */}
      <BrandPdfImportBar
        summary={pdfSummary}
        onExtracted={onPdfExtracted}
        onError={onError}
      />

      {/* Subtle AI Draft Bar */}
      <div className="flex flex-col sm:flex-row gap-2 rounded-2xl border border-white/[0.07] bg-white/[0.02] p-2">
        <input
          type="text"
          value={brief}
          onChange={(e) => setBrief(e.target.value)}
          placeholder="Optional: describe your brand in one sentence to auto-draft guidelines..."
          className="flex-1 bg-transparent px-3 py-1.5 text-xs text-white placeholder:text-zinc-500 focus:outline-none"
        />
        <button
          type="button"
          onClick={handleAiDraft}
          disabled={drafting || !brief.trim()}
          className="btn-secondary inline-flex items-center justify-center gap-1.5 rounded-xl px-3.5 py-2 text-xs shrink-0"
        >
          {drafting ? <RefreshCw className="h-3.5 w-3.5 animate-spin" /> : <Sparkles className="h-3.5 w-3.5 text-zinc-400" />}
          <span>Draft with AI</span>
        </button>
      </div>

      {/* Core Editorial Form */}
      <div className="studio-surface rounded-2xl p-6 space-y-6">
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div className="space-y-1.5">
            <label className="text-xs font-medium text-zinc-300">Brand Name</label>
            <input
              type="text"
              value={g.brandName}
              onChange={(e) => setField('brandName', e.target.value)}
              className="studio-input w-full rounded-xl px-3.5 py-2.5 text-xs"
            />
          </div>
          <div className="space-y-1.5">
            <label className="text-xs font-medium text-zinc-300">Tagline</label>
            <input
              type="text"
              value={g.tagline}
              onChange={(e) => setField('tagline', e.target.value)}
              className="studio-input w-full rounded-xl px-3.5 py-2.5 text-xs"
            />
          </div>
        </div>

        <div className="space-y-1.5">
          <label className="text-xs font-medium text-zinc-300">Brand Story &amp; Mission</label>
          <textarea
            rows={2}
            value={g.brandStory}
            onChange={(e) => setField('brandStory', e.target.value)}
            className="studio-input w-full rounded-xl px-3.5 py-2.5 text-xs leading-relaxed"
          />
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div className="space-y-1.5">
            <label className="text-xs font-medium text-zinc-300">Core Values</label>
            <input
              type="text"
              value={g.brandValues}
              onChange={(e) => setField('brandValues', e.target.value)}
              className="studio-input w-full rounded-xl px-3.5 py-2 text-xs"
            />
          </div>
          <div className="space-y-1.5">
            <label className="text-xs font-medium text-zinc-300">Target Audience</label>
            <input
              type="text"
              value={g.targetAudience}
              onChange={(e) => setField('targetAudience', e.target.value)}
              className="studio-input w-full rounded-xl px-3.5 py-2 text-xs"
            />
          </div>
        </div>

        <div className="space-y-2.5 pt-2 border-t border-white/[0.06]">
          <label className="text-xs font-medium text-zinc-300">Voice &amp; Tone</label>
          <div className="flex flex-wrap gap-1.5">
            {VOICE_TONE_PILLS.map((pill) => {
              const active = g.voiceAndTone.toLowerCase().includes(pill.toLowerCase());
              return (
                <button
                  key={pill}
                  type="button"
                  onClick={() => toggleTonePill(pill)}
                  className={`rounded-full px-3 py-1 text-[11px] font-medium transition-colors ${
                    active
                      ? 'bg-white text-[#09090B]'
                      : 'border border-white/[0.08] bg-white/[0.03] text-zinc-400 hover:text-zinc-200'
                  }`}
                >
                  {pill}
                </button>
              );
            })}
          </div>
          <input
            type="text"
            value={g.voiceAndTone}
            onChange={(e) => setField('voiceAndTone', e.target.value)}
            className="studio-input w-full rounded-xl px-3.5 py-2 text-xs"
          />
        </div>

        {/* Single Locked Brand Voice Selector (applied identically across all Video Clips) */}
        <div className="space-y-4 pt-4 border-t border-white/[0.06]">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <div className="flex items-center gap-2">
                <Mic className="h-3.5 w-3.5 text-zinc-400" />
                <label className="text-xs font-medium text-white">Single Brand Voice</label>
                <span className="rounded-full border border-white/10 bg-white/[0.04] px-2 py-0.5 font-mono-tech text-[10px] text-zinc-300">
                  Locked · {activeVoice.voiceName}
                </span>
              </div>
              <p className="mt-0.5 text-[11px] text-zinc-500">
                Choose one narrator voice here — BrandCraft locks it across your script, every video clip, and the stitched commercial.
              </p>
            </div>

            {/* Voice Mode Toggle */}
            <div className="inline-flex rounded-xl border border-white/[0.08] bg-[#0C0C0F] p-0.5 text-[11px]">
              <button
                type="button"
                onClick={() => setVoiceField({ voiceMode: 'dedicated_vo' })}
                className={`rounded-lg px-2.5 py-1 font-medium transition-colors ${
                  activeVoice.voiceMode === 'dedicated_vo'
                    ? 'bg-white text-[#09090B]'
                    : 'text-zinc-400 hover:text-zinc-200'
                }`}
              >
                Studio Voiceover
              </button>
              <button
                type="button"
                onClick={() => setVoiceField({ voiceMode: 'embedded_audio' })}
                className={`rounded-lg px-2.5 py-1 font-medium transition-colors ${
                  activeVoice.voiceMode === 'embedded_audio'
                    ? 'bg-white text-[#09090B]'
                    : 'text-zinc-400 hover:text-zinc-200'
                }`}
              >
                Clip Audio Prompt
              </button>
            </div>
          </div>

          {/* 6 Studio Voice Persona Cards */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
            {BRAND_VOICE_PRESETS.map((preset) => {
              const selected = activeVoice.voiceId === preset.id;
              const isPlaying = auditioningId === preset.id;
              const isLoading = loadingVoiceId === preset.id;

              return (
                <div
                  key={preset.id}
                  role="button"
                  tabIndex={0}
                  onClick={() => handleSelectVoice(preset)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' || e.key === ' ') {
                      e.preventDefault();
                      handleSelectVoice(preset);
                    }
                  }}
                  className={`group cursor-pointer rounded-xl border p-3.5 transition-all ${
                    selected
                      ? 'border-white/40 bg-white/[0.06]'
                      : 'border-white/[0.07] bg-[#0C0C0F] hover:border-white/20 hover:bg-white/[0.03]'
                  }`}
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <div className="flex items-center gap-1.5">
                        <span className="text-xs font-semibold text-white">{preset.name}</span>
                        {selected && (
                          <span className="inline-flex h-3.5 w-3.5 items-center justify-center rounded-full bg-white text-[#09090B]">
                            <Check className="h-2.5 w-2.5" />
                          </span>
                        )}
                      </div>
                      <span className="block text-[10px] font-mono-tech text-zinc-400 mt-0.5">
                        {preset.label}
                      </span>
                    </div>

                    <button
                      type="button"
                      onClick={(e) => handleAuditionVoice(preset, e)}
                      disabled={isLoading}
                      title={isPlaying ? 'Stop voice audition' : `Audition ${preset.name}`}
                      className={`inline-flex items-center gap-1 rounded-lg border px-2 py-1 text-[10px] font-medium transition-colors shrink-0 ${
                        isPlaying
                          ? 'border-white bg-white text-[#09090B]'
                          : 'border-white/10 bg-white/[0.04] text-zinc-300 hover:bg-white/10 hover:text-white'
                      }`}
                    >
                      {isLoading ? (
                        <RefreshCw className="h-2.5 w-2.5 animate-spin" />
                      ) : isPlaying ? (
                        <Square className="h-2.5 w-2.5 fill-current" />
                      ) : (
                        <Play className="h-2.5 w-2.5 fill-current" />
                      )}
                      <span>{isPlaying ? 'Stop' : 'Preview'}</span>
                    </button>
                  </div>
                  <p className="mt-2 text-[11px] text-zinc-500 leading-relaxed line-clamp-2">
                    {preset.description}
                  </p>
                </div>
              );
            })}
          </div>

          {/* Delivery Direction + Optional Audition Sample Line */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div className="space-y-1">
              <label className="text-[11px] font-medium text-zinc-400">
                Voice Delivery Direction
              </label>
              <input
                type="text"
                value={activeVoice.voiceStyle}
                onChange={(e) => setVoiceField({ voiceStyle: e.target.value })}
                placeholder="e.g. Warm, unhurried, cinema-grade narration"
                className="studio-input w-full rounded-xl px-3 py-2 text-xs"
              />
            </div>
            <div className="space-y-1">
              <label className="text-[11px] font-medium text-zinc-400">
                Audition Line (Optional)
              </label>
              <input
                type="text"
                value={sampleText}
                onChange={(e) => setSampleText(e.target.value)}
                placeholder={`${g.brandName || 'Brand'}. ${g.tagline || 'Tagline'}.`}
                className="studio-input w-full rounded-xl px-3 py-2 text-xs"
              />
            </div>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2 border-t border-white/[0.06]">
          <div className="space-y-1.5">
            <label className="text-xs font-medium text-zinc-300">WCAG Contrast Standard</label>
            <input
              type="text"
              value={g.wcagMinContrast}
              onChange={(e) => setField('wcagMinContrast', e.target.value)}
              className="studio-input w-full rounded-xl px-3.5 py-2 text-xs"
            />
          </div>
          <div className="space-y-1.5">
            <label className="text-xs font-medium text-zinc-300">Logo Coexistence Rules</label>
            <input
              type="text"
              value={g.coexistenceRules}
              onChange={(e) => setField('coexistenceRules', e.target.value)}
              className="studio-input w-full rounded-xl px-3.5 py-2 text-xs"
            />
          </div>
        </div>

        {/* Understated Guardrails Block with thin rose hairline accent */}
        <div className="border-l-2 border-rose-400/60 pl-4 space-y-1.5">
          <label className="text-xs font-medium text-rose-300">Unacceptable Uses &amp; Hard Guardrails</label>
          <textarea
            rows={2}
            value={g.unacceptableUses}
            onChange={(e) => setField('unacceptableUses', e.target.value)}
            className="studio-input w-full rounded-xl px-3.5 py-2.5 text-xs leading-relaxed"
          />
        </div>
      </div>

      {/* Footer */}
      <div className="flex items-center justify-between pt-4 border-t border-white/[0.06]">
        <button type="button" onClick={onBack} className="btn-secondary inline-flex items-center gap-1.5 rounded-xl px-4 py-2.5 text-xs">
          <ArrowLeft className="h-3.5 w-3.5" />
          <span>Back</span>
        </button>
        <button type="button" onClick={onNext} className="btn-primary inline-flex items-center gap-2 rounded-xl px-5 py-2.5 text-xs">
          <span>Continue to Director</span>
          <ArrowRight className="h-3.5 w-3.5" />
        </button>
      </div>
    </section>
  );
};
