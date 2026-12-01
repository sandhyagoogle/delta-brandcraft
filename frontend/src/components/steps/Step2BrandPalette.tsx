import React, { useEffect, useState } from 'react';
import { ArrowLeft, ArrowRight, Bookmark, Pipette, RefreshCw, Upload } from 'lucide-react';
import { PRESET_PRIMARY_FONTS, PRESET_SECONDARY_FONTS } from '../../constants';
import { api } from '../../lib/api';
import type { BrandKit, BrandPalette, CampaignState, PaletteAnalysis, StyleGuidelines } from '../../types';
import { BrandPdfImportBar, type PdfImportSummary } from '../BrandPdfImportBar';

interface Step2Props {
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

export const Step2BrandPalette: React.FC<Step2Props> = ({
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
  const [analysis, setAnalysis] = useState<PaletteAnalysis | null>(null);
  const [extracting, setExtracting] = useState(false);
  const [uploadingLogo, setUploadingLogo] = useState(false);
  const [logoBgMode, setLogoBgMode] = useState<'dark' | 'light'>('dark');
  const [savingKit, setSavingKit] = useState(false);
  const [kitSavedNote, setKitSavedNote] = useState<string | null>(null);

  const palette = campaign.brandPalette;

  useEffect(() => {
    let active = true;
    api
      .analyzePalette(palette)
      .then((res) => {
        if (active) setAnalysis(res);
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, [
    palette.primaryHex,
    palette.secondaryHex,
    palette.accentHex,
    palette.neutralDarkHex,
    palette.neutralLightHex,
  ]);

  const setPaletteField = <K extends keyof BrandPalette>(key: K, val: BrandPalette[K]) => {
    onUpdate((prev) => ({
      ...prev,
      brandPalette: { ...prev.brandPalette, [key]: val },
    }));
  };

  const handleExtractFromHero = async () => {
    if (!campaign.heroAsset) {
      onError('Upload or capture a Hero image in Step 1 first.');
      return;
    }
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
      setAnalysis(res.analysis);
    } catch (err) {
      onError(err instanceof Error ? err.message : 'Unable to extract palette from hero.');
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

  const handleApplyBrandKit = (kit: BrandKit) => {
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
      const kitName = `${campaign.styleGuidelines.brandName || 'Custom'} Kit`;
      await api.saveBrandKit(kitName, campaign.brandPalette, campaign.styleGuidelines);
      onRefreshKits();
      setKitSavedNote('Saved to kits');
      setTimeout(() => setKitSavedNote(null), 2500);
    } catch (err) {
      onError(err instanceof Error ? err.message : 'Unable to save Brand Kit.');
    } finally {
      setSavingKit(false);
    }
  };

  const colorFields: Array<{
    key: 'primaryHex' | 'secondaryHex' | 'accentHex' | 'neutralDarkHex' | 'neutralLightHex';
    profileKey: 'primary' | 'secondary' | 'accent' | 'neutralDark' | 'neutralLight';
    label: string;
  }> = [
    { key: 'primaryHex', profileKey: 'primary', label: 'Primary' },
    { key: 'secondaryHex', profileKey: 'secondary', label: 'Secondary' },
    { key: 'accentHex', profileKey: 'accent', label: 'Accent' },
    { key: 'neutralDarkHex', profileKey: 'neutralDark', label: 'Dark Neutral' },
    { key: 'neutralLightHex', profileKey: 'neutralLight', label: 'Light Neutral' },
  ];

  return (
    <section className="space-y-8">
      {/* Header */}
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl font-semibold text-white">Brand Palette</h1>
          <p className="mt-1 text-sm text-zinc-400">
            Lock your color hierarchy, WCAG contrast, typography, logo clear space, and visual mood.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={handleExtractFromHero}
            disabled={extracting || !campaign.heroAsset}
            className="btn-secondary inline-flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs"
          >
            {extracting ? <RefreshCw className="h-3.5 w-3.5 animate-spin" /> : <Pipette className="h-3.5 w-3.5 text-zinc-400" />}
            <span>Extract from Hero</span>
          </button>
          <button
            type="button"
            onClick={handleSaveAsKit}
            disabled={savingKit}
            className="btn-secondary inline-flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs"
          >
            <Bookmark className="h-3.5 w-3.5 text-zinc-400" />
            <span>{kitSavedNote || 'Save Kit'}</span>
          </button>
        </div>
      </div>

      {/* Import Brand Guidelines PDF (auto-populates Steps 2 & 3) */}
      <BrandPdfImportBar
        summary={pdfSummary}
        onExtracted={(payload) => {
          setAnalysis(payload.analysis);
          onPdfExtracted(payload);
        }}
        onError={onError}
      />

      {/* Saved Kits Strip */}
      {brandKits.length > 0 && (
        <div className="flex flex-wrap items-center gap-2">
          <span className="text-xs text-zinc-500 mr-1">Presets:</span>
          {brandKits.map((kit) => (
            <button
              key={kit.id}
              type="button"
              onClick={() => handleApplyBrandKit(kit)}
              className="inline-flex items-center gap-2 rounded-full border border-white/[0.08] bg-white/[0.03] px-3 py-1 text-xs text-zinc-300 hover:bg-white/[0.07] hover:text-white transition-colors"
            >
              <span className="h-2.5 w-2.5 rounded-full" style={{ backgroundColor: kit.palette.primaryHex }} />
              <span className="truncate max-w-[170px]">{kit.name.split('—')[0].trim()}</span>
            </button>
          ))}
        </div>
      )}

      {/* Pillar 1: Pantone-style Color Swatch Cards */}
      <div className="space-y-4">
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3">
          {colorFields.map((cf) => {
            const hexVal = palette[cf.key];
            const prof = analysis?.profiles?.[cf.profileKey];
            return (
              <div key={cf.key} className="studio-surface overflow-hidden rounded-2xl">
                <label className="relative block h-20 w-full cursor-pointer" style={{ backgroundColor: hexVal }}>
                  <input
                    type="color"
                    aria-label={`${cf.label} color`}
                    value={hexVal}
                    onChange={(e) => setPaletteField(cf.key, e.target.value.toUpperCase())}
                    className="sr-only"
                  />
                  <span className="absolute bottom-2 right-2 rounded-md bg-black/45 px-1.5 py-0.5 text-[10px] text-white/90 backdrop-blur-sm">
                    Edit
                  </span>
                </label>
                <div className="p-3 space-y-1.5">
                  <div className="text-xs font-medium text-zinc-200">{cf.label}</div>
                  <input
                    type="text"
                    value={hexVal}
                    onChange={(e) => setPaletteField(cf.key, e.target.value.toUpperCase())}
                    className="w-full bg-transparent font-mono-tech text-xs text-white focus:outline-none border-b border-white/[0.08] focus:border-white/30 pb-1"
                  />
                  {prof && (
                    <div className="pt-0.5 space-y-0.5 font-mono-tech text-[10px] text-zinc-500">
                      <div className="truncate">{prof.cmyk}</div>
                      <div className="truncate" title={prof.pantone}>
                        {prof.pantone.replace(/^Pantone\s+/i, 'PMS ')}
                      </div>
                    </div>
                  )}
                </div>
              </div>
            );
          })}
        </div>

        {/* Calm WCAG Contrast Row */}
        {analysis && (
          <div className="studio-surface rounded-2xl p-4 space-y-3">
            <div className="flex items-center justify-between">
              <span className="text-xs font-medium text-zinc-300">WCAG 2.1 Contrast Check</span>
              <span className="font-mono-tech text-[11px] text-zinc-500">AA ≥ 4.5:1 · AAA ≥ 7.0:1</span>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2">
              {analysis.contrastMatrix.slice(0, 4).map((pair) => (
                <div
                  key={pair.label}
                  className="flex items-center justify-between gap-2 rounded-xl bg-white/[0.025] px-3 py-2"
                >
                  <div className="flex items-center gap-2.5 min-w-0">
                    <span
                      className="flex h-6 w-6 shrink-0 items-center justify-center rounded-md text-[11px] font-semibold ring-1 ring-white/10"
                      style={{ backgroundColor: pair.background, color: pair.foreground }}
                    >
                      Aa
                    </span>
                    <div className="min-w-0">
                      <div className="truncate text-[11px] text-zinc-300">{pair.label.replace('Neutral ', '')}</div>
                      <div className="font-mono-tech text-[10px] text-zinc-500">{pair.ratio}:1</div>
                    </div>
                  </div>
                  <span
                    className={`font-mono-tech text-[10px] font-medium ${
                      pair.passesAA ? 'text-emerald-400' : 'text-zinc-500'
                    }`}
                  >
                    {pair.grade}
                  </span>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>

      {/* Pillars 2 & 3: Typography + Logo System */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        {/* Typography */}
        <div className="studio-surface rounded-2xl p-5 space-y-4">
          <div className="text-xs font-medium text-zinc-300">Typography</div>
          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1">
              <label className="text-[11px] text-zinc-500">Display</label>
              <select
                value={palette.primaryFont}
                onChange={(e) => setPaletteField('primaryFont', e.target.value)}
                className="studio-input w-full rounded-lg px-3 py-2 text-xs"
              >
                {[
                  ...PRESET_PRIMARY_FONTS,
                  ...(PRESET_PRIMARY_FONTS.includes(palette.primaryFont) ? [] : [palette.primaryFont]),
                ].map((f) => (
                  <option key={f} value={f}>
                    {f}
                  </option>
                ))}
              </select>
            </div>
            <div className="space-y-1">
              <label className="text-[11px] text-zinc-500">Body</label>
              <select
                value={palette.secondaryFont}
                onChange={(e) => setPaletteField('secondaryFont', e.target.value)}
                className="studio-input w-full rounded-lg px-3 py-2 text-xs"
              >
                {[
                  ...PRESET_SECONDARY_FONTS,
                  ...(PRESET_SECONDARY_FONTS.includes(palette.secondaryFont) ? [] : [palette.secondaryFont]),
                ].map((f) => (
                  <option key={f} value={f}>
                    {f}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div
            className="rounded-xl p-5 space-y-1 border border-white/[0.06]"
            style={{ backgroundColor: palette.neutralDarkHex }}
          >
            <div
              className="text-2xl font-medium tracking-tight"
              style={{ fontFamily: `"${palette.primaryFont}", serif`, color: palette.neutralLightHex }}
            >
              {campaign.styleGuidelines.brandName || 'Aurelia Atelier'}
            </div>
            <p
              className="text-xs opacity-75"
              style={{ fontFamily: `"${palette.secondaryFont}", sans-serif`, color: palette.neutralLightHex }}
            >
              {campaign.styleGuidelines.tagline}
            </p>
          </div>
        </div>

        {/* Logo System */}
        <div className="studio-surface rounded-2xl p-5 space-y-4">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-zinc-300">Logo &amp; Clear Space</span>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setLogoBgMode((m) => (m === 'dark' ? 'light' : 'dark'))}
                className="text-[11px] text-zinc-400 hover:text-white transition-colors"
              >
                {logoBgMode === 'dark' ? 'Light bg' : 'Dark bg'}
              </button>
              <label className="btn-secondary inline-flex cursor-pointer items-center gap-1.5 rounded-lg px-2.5 py-1 text-[11px]">
                {uploadingLogo ? <RefreshCw className="h-3 w-3 animate-spin" /> : <Upload className="h-3 w-3" />}
                <span>Upload</span>
                <input type="file" accept="image/png,image/jpeg,image/webp" className="hidden" onChange={handleUploadLogo} />
              </label>
            </div>
          </div>

          <div
            className="flex h-24 items-center justify-center rounded-xl border border-white/[0.06] transition-colors"
            style={{ backgroundColor: logoBgMode === 'dark' ? palette.neutralDarkHex : palette.neutralLightHex }}
          >
            <div className="relative flex items-center justify-center border border-dashed border-zinc-500/50 px-6 py-3">
              <span className="absolute -top-2 left-1/2 -translate-x-1/2 rounded bg-zinc-900 px-1.5 font-mono-tech text-[9px] text-zinc-300">
                1.5×
              </span>
              {palette.logoUrl ? (
                <img src={palette.logoUrl} alt="Brand Logo" className="max-h-10 max-w-[140px] object-contain" />
              ) : (
                <span
                  className="text-sm font-semibold tracking-widest uppercase"
                  style={{
                    fontFamily: `"${palette.primaryFont}", serif`,
                    color: logoBgMode === 'dark' ? palette.neutralLightHex : palette.neutralDarkHex,
                  }}
                >
                  {campaign.styleGuidelines.brandName || 'BRAND'}
                </span>
              )}
            </div>
          </div>

          <input
            type="text"
            value={palette.logoClearSpaceRule}
            onChange={(e) => setPaletteField('logoClearSpaceRule', e.target.value)}
            className="studio-input w-full rounded-lg px-3 py-2 text-xs"
            placeholder="Logo margin and background clear-space rule..."
          />
        </div>
      </div>

      {/* Pillar 4: Imagery Art Direction */}
      <div className="studio-surface rounded-2xl p-5 space-y-2">
        <label className="text-xs font-medium text-zinc-300">Photography &amp; Imagery Art Direction</label>
        <textarea
          rows={2}
          value={palette.imageryStyleGuide}
          onChange={(e) => setPaletteField('imageryStyleGuide', e.target.value)}
          className="studio-input w-full rounded-xl px-3.5 py-2.5 text-xs leading-relaxed"
          placeholder="Lighting temperature, editorial staging, lens crispness, material depth..."
        />
      </div>

      {/* Footer */}
      <div className="flex items-center justify-between pt-4 border-t border-white/[0.06]">
        <button type="button" onClick={onBack} className="btn-secondary inline-flex items-center gap-1.5 rounded-xl px-4 py-2.5 text-xs">
          <ArrowLeft className="h-3.5 w-3.5" />
          <span>Back</span>
        </button>
        <button type="button" onClick={onNext} className="btn-primary inline-flex items-center gap-2 rounded-xl px-5 py-2.5 text-xs">
          <span>Continue to Guidelines</span>
          <ArrowRight className="h-3.5 w-3.5" />
        </button>
      </div>
    </section>
  );
};
