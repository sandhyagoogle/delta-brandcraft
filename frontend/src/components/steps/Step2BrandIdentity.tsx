import React, { useEffect, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  Bookmark,
  Check,
  ChevronDown,
  Mic,
  Pipette,
  Play,
  RefreshCw,
  Square,
  Upload,
} from 'lucide-react';
import {
  BRAND_VOICE_PRESETS,
  DEFAULT_BRAND_VOICE,
  PRESET_PRIMARY_FONTS,
  PRESET_SECONDARY_FONTS,
} from '../../constants';
import { api } from '../../lib/api';
import { playAudioUrl, speakBrowserVoicePreview, stopVoiceAudition } from '../../lib/voicePreview';
import type {
  BrandKit,
  BrandPalette,
  BrandVoiceConfig,
  CampaignState,
  PaletteAnalysis,
  StyleGuidelines,
  VoicePreset,
} from '../../types';
import { BrandPdfImportBar, type PdfImportSummary } from '../BrandPdfImportBar';

interface Step2BrandIdentityProps {
  campaign: CampaignState;
  brandKits: BrandKit[];
  onRefreshKits: () => void;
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

const SIMPLE_TONE_PILLS = [
  'Luxury',
  'Warm',
  'Minimalist',
  'Playful',
  'Bold',
  'Technical',
];

export const Step2BrandIdentity: React.FC<Step2BrandIdentityProps> = ({
  campaign,
  brandKits,
  onRefreshKits,
  pdfSummary,
  onPdfExtracted,
  onUpdate,
  onBack,
  onNext,
  onError,
}) => {
  const [extracting, setExtracting] = useState(false);
  const [uploadingLogo, setUploadingLogo] = useState(false);
  const [savingKit, setSavingKit] = useState(false);
  const [kitSavedNote, setKitSavedNote] = useState<string | null>(null);
  const [showAdvanced, setShowAdvanced] = useState(false);
  const [auditioningId, setAuditioningId] = useState<string | null>(null);
  const [loadingVoiceId, setLoadingVoiceId] = useState<string | null>(null);

  const palette = campaign.brandPalette;
  const g = campaign.styleGuidelines;
  const activeVoice: BrandVoiceConfig = g.brandVoice || DEFAULT_BRAND_VOICE;

  useEffect(() => {
    return () => stopVoiceAudition();
  }, []);

  const setPaletteField = <K extends keyof BrandPalette>(key: K, val: BrandPalette[K]) => {
    onUpdate((prev) => ({
      ...prev,
      brandPalette: { ...prev.brandPalette, [key]: val },
    }));
  };

  const setGuidelineField = <K extends keyof StyleGuidelines>(key: K, val: StyleGuidelines[K]) => {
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
      // Clear any previously synthesized WAV tracks from another voice so all clips stay single-voice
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

    const line = `${g.brandName || 'Aurelia Atelier'}. ${g.tagline || 'Crafted in Permanence'}.`;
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
      onError(err instanceof Error ? err.message : 'Unable to preview voice.');
      setAuditioningId(null);
    } finally {
      setLoadingVoiceId(null);
    }
  };

  const handleExtractFromHero = async () => {
    if (!campaign.heroAsset) return;
    setExtracting(true);
    onError(null);
    try {
      const res = await api.extractPalette(campaign.heroAsset.id);
      onUpdate((prev) => ({
        ...prev,
        brandPalette: {
          ...prev.brandPalette,
          primaryHex: res.extracted.primaryHex,
          secondaryHex: res.extracted.secondaryHex,
          accentHex: res.extracted.accentHex,
          neutralDarkHex: res.extracted.neutralDarkHex,
          neutralLightHex: res.extracted.neutralLightHex,
        },
      }));
    } catch (err) {
      onError(err instanceof Error ? err.message : 'Unable to extract colors from product.');
    } finally {
      setExtracting(false);
    }
  };

  const handleUploadLogo = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploadingLogo(true);
    onError(null);
    try {
      const asset = await api.uploadMedia(file, 'logo');
      onUpdate((prev) => ({
        ...prev,
        brandPalette: {
          ...prev.brandPalette,
          logoAssetId: asset.id,
          logoUrl: asset.url,
        },
      }));
    } catch (err) {
      onError(err instanceof Error ? err.message : 'Logo upload failed.');
    } finally {
      setUploadingLogo(false);
      e.target.value = '';
    }
  };

  const handleApplyBrandKit = (kitId: string) => {
    const kit = brandKits.find((k) => k.id === kitId);
    if (!kit) return;
    onUpdate((prev) => ({
      ...prev,
      brandPalette: {
        ...kit.palette,
        logoUrl: kit.palette.logoAssetId ? `/api/media/${kit.palette.logoAssetId}` : null,
      },
      styleGuidelines: {
        ...prev.styleGuidelines,
        ...kit.guidelines,
        brandVoice: kit.guidelines.brandVoice || prev.styleGuidelines.brandVoice,
      },
    }));
  };

  const handleSaveAsKit = async () => {
    setSavingKit(true);
    setKitSavedNote(null);
    try {
      const kitName = `${g.brandName || 'Custom'} Kit`;
      await api.saveBrandKit(kitName, palette, g);
      onRefreshKits();
      setKitSavedNote('Saved');
      setTimeout(() => setKitSavedNote(null), 2000);
    } catch (err) {
      onError(err instanceof Error ? err.message : 'Unable to save Brand Kit.');
    } finally {
      setSavingKit(false);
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
    setGuidelineField('voiceAndTone', next.join(', '));
  };

  const coreColors: Array<{ key: 'primaryHex' | 'secondaryHex' | 'accentHex'; label: string }> = [
    { key: 'primaryHex', label: 'Primary' },
    { key: 'secondaryHex', label: 'Secondary' },
    { key: 'accentHex', label: 'Accent' },
  ];

  return (
    <section className="space-y-6">
      {/* Header + Compact Kit/Extract Actions */}
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl font-semibold text-white">Brand</h1>
          <p className="mt-1 text-sm text-zinc-400">
            Import your brand PDF or set your name, colors, tone, and single narrator voice.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {brandKits.length > 0 && (
            <select
              defaultValue=""
              onChange={(e) => {
                if (e.target.value) {
                  handleApplyBrandKit(e.target.value);
                  e.target.value = '';
                }
              }}
              aria-label="Load preset brand kit"
              className="studio-input rounded-xl px-3 py-2 text-xs text-zinc-300"
            >
              <option value="" disabled>
                Load Preset...
              </option>
              {brandKits.map((kit) => (
                <option key={kit.id} value={kit.id}>
                  {kit.name}
                </option>
              ))}
            </select>
          )}

          {campaign.heroAsset && (
            <button
              type="button"
              onClick={handleExtractFromHero}
              disabled={extracting}
              className="btn-secondary inline-flex items-center gap-1.5 rounded-xl px-3 py-2 text-xs"
              title="Extract colors from your Step 1 product photo"
            >
              {extracting ? <RefreshCw className="h-3.5 w-3.5 animate-spin" /> : <Pipette className="h-3.5 w-3.5 text-zinc-400" />}
              <span>Match Product</span>
            </button>
          )}

          <button
            type="button"
            onClick={handleSaveAsKit}
            disabled={savingKit}
            className="btn-secondary inline-flex items-center gap-1.5 rounded-xl px-3 py-2 text-xs"
          >
            <Bookmark className="h-3.5 w-3.5 text-zinc-400" />
            <span>{kitSavedNote || (savingKit ? 'Saving' : 'Save Kit')}</span>
          </button>
        </div>
      </div>

      {/* 1-Click Brand Guidelines PDF Dropzone */}
      <BrandPdfImportBar
        summary={pdfSummary}
        onExtracted={onPdfExtracted}
        onError={onError}
      />

      {/* Core Minimal Brand Card */}
      <div className="studio-surface rounded-2xl p-6 space-y-6">
        {/* 1. Name & Tagline */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div className="space-y-1.5">
            <label className="text-xs font-medium text-zinc-300">Brand Name</label>
            <input
              type="text"
              value={g.brandName}
              onChange={(e) => setGuidelineField('brandName', e.target.value)}
              placeholder="e.g. Aurelia Atelier"
              className="studio-input w-full rounded-xl px-3.5 py-2.5 text-xs"
            />
          </div>
          <div className="space-y-1.5">
            <label className="text-xs font-medium text-zinc-300">Tagline</label>
            <input
              type="text"
              value={g.tagline}
              onChange={(e) => setGuidelineField('tagline', e.target.value)}
              placeholder="e.g. Crafted in Permanence"
              className="studio-input w-full rounded-xl px-3.5 py-2.5 text-xs"
            />
          </div>
        </div>

        {/* 2. Colors (3 core) + Logo on one clean strip */}
        <div className="space-y-2 pt-2 border-t border-white/[0.06]">
          <label className="text-xs font-medium text-zinc-300">Brand Colors &amp; Logo</label>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
            {coreColors.map((c) => {
              const hex = palette[c.key];
              return (
                <div
                  key={c.key}
                  className="flex items-center gap-2.5 rounded-xl border border-white/[0.07] bg-[#0C0C0F] px-3 py-2"
                >
                  <label className="relative h-6 w-6 shrink-0 cursor-pointer overflow-hidden rounded-full ring-1 ring-white/20">
                    <span className="block h-full w-full" style={{ backgroundColor: hex }} />
                    <input
                      type="color"
                      value={hex}
                      onChange={(e) => setPaletteField(c.key, e.target.value.toUpperCase())}
                      aria-label={`${c.label} color`}
                      className="sr-only"
                    />
                  </label>
                  <div className="min-w-0 flex-1">
                    <span className="block text-[10px] text-zinc-500 leading-none">{c.label}</span>
                    <input
                      type="text"
                      value={hex}
                      maxLength={7}
                      onChange={(e) => setPaletteField(c.key, e.target.value.toUpperCase())}
                      className="w-full bg-transparent font-mono-tech text-xs text-white focus:outline-none mt-0.5"
                    />
                  </div>
                </div>
              );
            })}

            {/* Compact Logo Upload Chip */}
            <label className="flex cursor-pointer items-center justify-between gap-2 rounded-xl border border-dashed border-white/[0.12] bg-[#0C0C0F] px-3 py-2 hover:border-white/25 transition-colors">
              <div className="flex items-center gap-2 min-w-0">
                {palette.logoUrl ? (
                  <img
                    src={palette.logoUrl}
                    alt="Brand logo"
                    className="h-6 w-6 shrink-0 rounded object-contain bg-white/5 p-0.5"
                  />
                ) : (
                  <Upload className="h-3.5 w-3.5 shrink-0 text-zinc-500" />
                )}
                <span className="text-xs text-zinc-300 truncate">
                  {uploadingLogo ? 'Uploading...' : palette.logoUrl ? 'Logo Ready' : 'Add Logo'}
                </span>
              </div>
              <input type="file" accept=".png,.jpg,.jpeg,.webp" onChange={handleUploadLogo} className="hidden" />
            </label>
          </div>
        </div>

        {/* 3. Tone & Guardrails (2 clean lines) */}
        <div className="space-y-3 pt-2 border-t border-white/[0.06]">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <label className="text-xs font-medium text-zinc-300">Tone &amp; Guardrails</label>
            <div className="flex flex-wrap gap-1.5">
              {SIMPLE_TONE_PILLS.map((pill) => {
                const active = g.voiceAndTone.toLowerCase().includes(pill.toLowerCase());
                return (
                  <button
                    key={pill}
                    type="button"
                    onClick={() => toggleTonePill(pill)}
                    className={`rounded-full px-2.5 py-0.5 text-[11px] font-medium transition-colors ${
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
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <input
              type="text"
              value={g.voiceAndTone}
              onChange={(e) => setGuidelineField('voiceAndTone', e.target.value)}
              placeholder="Brand tone (e.g. Warm, minimalist, confident)"
              aria-label="Brand tone"
              className="studio-input w-full rounded-xl px-3.5 py-2 text-xs"
            />
            <input
              type="text"
              value={g.unacceptableUses}
              onChange={(e) => setGuidelineField('unacceptableUses', e.target.value)}
              placeholder="Never do / avoid (e.g. Never warp product or use neon)"
              aria-label="Brand guardrails"
              className="studio-input w-full rounded-xl border-l-2 border-l-rose-400/50 px-3.5 py-2 text-xs"
            />
          </div>
        </div>

        {/* 4. Single Brand Voice (Locked across all clips) */}
        <div className="space-y-3 pt-2 border-t border-white/[0.06]">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <Mic className="h-3.5 w-3.5 text-zinc-400" />
              <label className="text-xs font-medium text-white">Single Brand Voice</label>
              <span className="rounded-full border border-white/10 bg-white/[0.04] px-2 py-0.5 font-mono-tech text-[10px] text-zinc-300">
                {activeVoice.voiceName} · All Clips
              </span>
            </div>

            <div className="inline-flex rounded-lg border border-white/[0.08] bg-[#0C0C0F] p-0.5 text-[10px]">
              <button
                type="button"
                onClick={() => setVoiceField({ voiceMode: 'dedicated_vo' })}
                className={`rounded-md px-2 py-1 font-medium transition-colors ${
                  activeVoice.voiceMode === 'dedicated_vo'
                    ? 'bg-white text-[#09090B]'
                    : 'text-zinc-400 hover:text-zinc-200'
                }`}
              >
                Studio VO
              </button>
              <button
                type="button"
                onClick={() => setVoiceField({ voiceMode: 'embedded_audio' })}
                className={`rounded-md px-2 py-1 font-medium transition-colors ${
                  activeVoice.voiceMode === 'embedded_audio'
                    ? 'bg-white text-[#09090B]'
                    : 'text-zinc-400 hover:text-zinc-200'
                }`}
              >
                Clip Audio
              </button>
            </div>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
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
                  className={`flex items-center justify-between gap-2 cursor-pointer rounded-xl border px-3 py-2.5 transition-all ${
                    selected
                      ? 'border-white/40 bg-white/[0.07]'
                      : 'border-white/[0.07] bg-[#0C0C0F] hover:border-white/20'
                  }`}
                >
                  <div className="min-w-0">
                    <div className="flex items-center gap-1.5">
                      <span className="text-xs font-semibold text-white">{preset.name}</span>
                      {selected && (
                        <span className="inline-flex h-3.5 w-3.5 items-center justify-center rounded-full bg-white text-[#09090B]">
                          <Check className="h-2 w-2" />
                        </span>
                      )}
                    </div>
                    <span className="block text-[10px] text-zinc-500 truncate">{preset.label}</span>
                  </div>

                  <button
                    type="button"
                    onClick={(e) => handleAuditionVoice(preset, e)}
                    disabled={isLoading}
                    title={isPlaying ? 'Stop preview' : `Preview ${preset.name}`}
                    className={`inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-lg border transition-colors ${
                      isPlaying
                        ? 'border-white bg-white text-[#09090B]'
                        : 'border-white/10 bg-white/[0.04] text-zinc-300 hover:bg-white/10 hover:text-white'
                    }`}
                  >
                    {isLoading ? (
                      <RefreshCw className="h-3 w-3 animate-spin" />
                    ) : isPlaying ? (
                      <Square className="h-2.5 w-2.5 fill-current" />
                    ) : (
                      <Play className="h-2.5 w-2.5 fill-current" />
                    )}
                  </button>
                </div>
              );
            })}
          </div>
        </div>
      </div>

      {/* Optional Collapsed Advanced Details (keeps main screen whisper-clean) */}
      <div className="rounded-2xl border border-white/[0.06] bg-white/[0.015] overflow-hidden">
        <button
          type="button"
          onClick={() => setShowAdvanced((v) => !v)}
          className="flex w-full items-center justify-between px-5 py-3 text-xs text-zinc-400 hover:text-zinc-200 transition-colors"
        >
          <span>More details (Typography, Neutrals, Story &amp; Voice Direction)</span>
          <ChevronDown
            className={`h-3.5 w-3.5 transition-transform ${showAdvanced ? 'rotate-180' : ''}`}
          />
        </button>

        {showAdvanced && (
          <div className="border-t border-white/[0.06] p-5 space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
              <div className="space-y-1">
                <label className="text-[11px] text-zinc-400">Display Font</label>
                <select
                  value={palette.primaryFont}
                  onChange={(e) => setPaletteField('primaryFont', e.target.value)}
                  className="studio-input w-full rounded-xl px-3 py-2 text-xs"
                >
                  {PRESET_PRIMARY_FONTS.map((f) => (
                    <option key={f} value={f}>{f}</option>
                  ))}
                </select>
              </div>
              <div className="space-y-1">
                <label className="text-[11px] text-zinc-400">Body Font</label>
                <select
                  value={palette.secondaryFont}
                  onChange={(e) => setPaletteField('secondaryFont', e.target.value)}
                  className="studio-input w-full rounded-xl px-3 py-2 text-xs"
                >
                  {PRESET_SECONDARY_FONTS.map((f) => (
                    <option key={f} value={f}>{f}</option>
                  ))}
                </select>
              </div>
              <div className="space-y-1">
                <label className="text-[11px] text-zinc-400">Dark Neutral</label>
                <div className="flex items-center gap-2 studio-input rounded-xl px-3 py-1.5">
                  <input
                    type="color"
                    value={palette.neutralDarkHex}
                    onChange={(e) => setPaletteField('neutralDarkHex', e.target.value.toUpperCase())}
                    className="h-5 w-5 rounded border-0 bg-transparent cursor-pointer"
                  />
                  <input
                    type="text"
                    value={palette.neutralDarkHex}
                    maxLength={7}
                    onChange={(e) => setPaletteField('neutralDarkHex', e.target.value.toUpperCase())}
                    className="w-full bg-transparent font-mono-tech text-xs text-white focus:outline-none"
                  />
                </div>
              </div>
              <div className="space-y-1">
                <label className="text-[11px] text-zinc-400">Light Neutral</label>
                <div className="flex items-center gap-2 studio-input rounded-xl px-3 py-1.5">
                  <input
                    type="color"
                    value={palette.neutralLightHex}
                    onChange={(e) => setPaletteField('neutralLightHex', e.target.value.toUpperCase())}
                    className="h-5 w-5 rounded border-0 bg-transparent cursor-pointer"
                  />
                  <input
                    type="text"
                    value={palette.neutralLightHex}
                    maxLength={7}
                    onChange={(e) => setPaletteField('neutralLightHex', e.target.value.toUpperCase())}
                    className="w-full bg-transparent font-mono-tech text-xs text-white focus:outline-none"
                  />
                </div>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div className="space-y-1">
                <label className="text-[11px] text-zinc-400">Visual Style Guide</label>
                <input
                  type="text"
                  value={palette.imageryStyleGuide}
                  onChange={(e) => setPaletteField('imageryStyleGuide', e.target.value)}
                  className="studio-input w-full rounded-xl px-3 py-2 text-xs"
                />
              </div>
              <div className="space-y-1">
                <label className="text-[11px] text-zinc-400">Voice Delivery Direction</label>
                <input
                  type="text"
                  value={activeVoice.voiceStyle}
                  onChange={(e) => setVoiceField({ voiceStyle: e.target.value })}
                  className="studio-input w-full rounded-xl px-3 py-2 text-xs"
                />
              </div>
            </div>

            <div className="space-y-1">
              <label className="text-[11px] text-zinc-400">Brand Story</label>
              <textarea
                rows={2}
                value={g.brandStory}
                onChange={(e) => setGuidelineField('brandStory', e.target.value)}
                className="studio-input w-full rounded-xl px-3 py-2 text-xs leading-relaxed"
              />
            </div>
          </div>
        )}
      </div>

      {/* Footer */}
      <div className="flex items-center justify-between pt-4 border-t border-white/[0.06]">
        <button
          type="button"
          onClick={onBack}
          className="btn-secondary inline-flex items-center gap-1.5 rounded-xl px-4 py-2.5 text-xs"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          <span>Back</span>
        </button>
        <button
          type="button"
          onClick={onNext}
          className="btn-primary inline-flex items-center gap-2 rounded-xl px-5 py-2.5 text-xs"
        >
          <span>Continue to Script</span>
          <ArrowRight className="h-3.5 w-3.5" />
        </button>
      </div>
    </section>
  );
};
