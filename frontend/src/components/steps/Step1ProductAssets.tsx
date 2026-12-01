import React, { useEffect, useState } from 'react';
import { ArrowRight, Box, Check, Image as ImageIcon, Plus, RefreshCw, Sparkles, Upload, X } from 'lucide-react';
import { api } from '../../lib/api';
import type { BrandedProductExample, CampaignState, MediaAsset } from '../../types';
import { Studio3DStage } from '../Studio3DStage';

interface Step1Props {
  campaign: CampaignState;
  onUpdate: (updater: (prev: CampaignState) => CampaignState) => void;
  onNext: () => void;
  onError: (msg: string | null) => void;
}

export const Step1ProductAssets: React.FC<Step1Props> = ({ campaign, onUpdate, onNext, onError }) => {
  const [inputMode, setInputMode] = useState<'2d' | '3d'>('3d');
  const [uploadingHero, setUploadingHero] = useState(false);
  const [uploadingAngles, setUploadingAngles] = useState(false);
  const [dragHeroActive, setDragHeroActive] = useState(false);

  const [examples, setExamples] = useState<BrandedProductExample[]>([]);
  const [loadingExamples, setLoadingExamples] = useState(true);
  const [selectingExampleId, setSelectingExampleId] = useState<string | null>(null);
  const [applyBrandPreset, setApplyBrandPreset] = useState(true);

  useEffect(() => {
    let active = true;
    api
      .listProductExamples()
      .then((res) => {
        if (active) setExamples(res.examples || []);
      })
      .catch(() => {
        // Non-blocking: user can still upload or use procedural 3D stage
      })
      .finally(() => {
        if (active) setLoadingExamples(false);
      });
    return () => {
      active = false;
    };
  }, []);

  const handleHeroFile = async (file: File) => {
    setUploadingHero(true);
    onError(null);
    try {
      const asset = await api.uploadMedia(file, 'hero');
      onUpdate((prev) => ({ ...prev, heroAsset: asset, selectedExampleId: null }));
    } catch (err) {
      onError(err instanceof Error ? err.message : 'Failed to upload hero image.');
    } finally {
      setUploadingHero(false);
    }
  };

  const handleAngleFiles = async (files: FileList | File[]) => {
    const fileArr = Array.from(files).slice(0, 5);
    if (fileArr.length === 0) return;
    setUploadingAngles(true);
    onError(null);
    try {
      const uploaded: MediaAsset[] = [];
      for (const f of fileArr) {
        const asset = await api.uploadMedia(f, 'angle');
        uploaded.push(asset);
      }
      onUpdate((prev) => ({
        ...prev,
        productAngles: [...prev.productAngles, ...uploaded].slice(0, 5),
      }));
    } catch (err) {
      onError(err instanceof Error ? err.message : 'Failed to upload product angle images.');
    } finally {
      setUploadingAngles(false);
    }
  };

  const handleRemoveAngle = (id: string) => {
    onUpdate((prev) => ({
      ...prev,
      productAngles: prev.productAngles.filter((a) => a.id !== id),
    }));
  };

  const handlePickExample = async (example: BrandedProductExample) => {
    if (selectingExampleId) return;
    setSelectingExampleId(example.id);
    onError(null);
    try {
      const res = await api.selectProductExample(example.id);
      onUpdate((prev) => {
        const nextPalette = applyBrandPreset
          ? {
              ...prev.brandPalette,
              ...res.example.preset.palette,
              logoAssetId: null,
              logoUrl: null,
            }
          : prev.brandPalette;

        const nextGuidelines = applyBrandPreset
          ? {
              ...prev.styleGuidelines,
              ...res.example.preset.guidelines,
              brandVoice: res.example.preset.guidelines.brandVoice || prev.styleGuidelines.brandVoice,
            }
          : prev.styleGuidelines;

        return {
          ...prev,
          selectedExampleId: res.example.id,
          campaignName: applyBrandPreset ? `${res.example.brand} — ${res.example.name}` : prev.campaignName,
          campaignConcept: applyBrandPreset ? res.example.campaignConcept : prev.campaignConcept,
          heroAsset: res.heroAsset,
          model3dAsset: res.model3dAsset,
          productAngles: [],
          brandPalette: nextPalette,
          styleGuidelines: nextGuidelines,
        };
      });
      setInputMode(res.model3dAsset ? '3d' : '2d');
    } catch (err) {
      onError(err instanceof Error ? err.message : 'Failed to load branded product example.');
    } finally {
      setSelectingExampleId(null);
    }
  };

  const selectedExample = examples.find((e) => e.id === campaign.selectedExampleId) || null;
  const totalRefs = (campaign.heroAsset ? 1 : 0) + campaign.productAngles.length;

  return (
    <section className="space-y-8">
      {/* Clean Editorial Header */}
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl font-semibold text-white">Product Reference</h1>
          <p className="mt-1 text-sm text-zinc-400">
            Pick an iconic branded 3D render below, orbit a 3D turntable model, or upload your own hero photos.
          </p>
        </div>

        <div className="inline-flex rounded-xl border border-white/[0.08] bg-[#111114] p-1">
          <button
            type="button"
            onClick={() => setInputMode('3d')}
            className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-medium transition-colors ${
              inputMode === '3d' ? 'bg-white text-[#09090B]' : 'text-zinc-400 hover:text-zinc-200'
            }`}
          >
            <Box className="h-3.5 w-3.5" />
            <span>3D Stage</span>
          </button>
          <button
            type="button"
            onClick={() => setInputMode('2d')}
            className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-medium transition-colors ${
              inputMode === '2d' ? 'bg-white text-[#09090B]' : 'text-zinc-400 hover:text-zinc-200'
            }`}
          >
            <ImageIcon className="h-3.5 w-3.5" />
            <span>2D Photo</span>
          </button>
        </div>
      </div>

      {/* Curated Branded 3D Product Examples */}
      <div className="space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <Sparkles className="h-3.5 w-3.5 text-zinc-400" />
            <span className="text-xs font-medium text-zinc-200">Branded 3D Examples</span>
            <span className="rounded-md border border-white/[0.08] bg-white/[0.03] px-1.5 py-0.5 font-mono-tech text-[10px] text-zinc-400">
              {examples.length || 10}
            </span>
            <span className="hidden sm:inline text-[11px] text-zinc-500">
              · 4 interactive 3D .GLB models & 6 studio renders
            </span>
          </div>

          <label className="inline-flex cursor-pointer items-center gap-2 text-[11px] text-zinc-400 hover:text-zinc-200 select-none">
            <input
              type="checkbox"
              checked={applyBrandPreset}
              onChange={(e) => setApplyBrandPreset(e.target.checked)}
              className="h-3.5 w-3.5 rounded border-white/20 bg-zinc-900 accent-white"
            />
            <span>Apply brand palette & voice</span>
          </label>
        </div>

        {loadingExamples ? (
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-2.5">
            {Array.from({ length: 10 }, (_, idx) => (
              <div
                key={`skel-${idx}`}
                className="h-[148px] animate-pulse rounded-xl border border-white/[0.06] bg-[#111114]"
              />
            ))}
          </div>
        ) : (
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-2.5">
            {examples.map((ex) => {
              const isSelected = campaign.selectedExampleId === ex.id;
              const isBusy = selectingExampleId === ex.id;
              return (
                <button
                  key={ex.id}
                  type="button"
                  disabled={Boolean(selectingExampleId)}
                  onClick={() => handlePickExample(ex)}
                  title={`${ex.brand} ${ex.name} — ${ex.summary}`}
                  className={`group relative flex flex-col overflow-hidden rounded-xl border text-left transition-all ${
                    isSelected
                      ? 'border-white/70 bg-[#17171c] ring-1 ring-white/60'
                      : 'border-white/[0.07] bg-[#111114] hover:border-white/25 hover:bg-[#151519]'
                  } ${selectingExampleId && !isBusy ? 'opacity-65' : ''}`}
                >
                  {/* Studio Preview Tile */}
                  <div className="relative flex aspect-[4/3] w-full items-center justify-center overflow-hidden bg-gradient-to-b from-[#1d1d23] to-[#111115] p-2.5">
                    <img
                      src={ex.imageUrl}
                      alt={`${ex.brand} ${ex.name}`}
                      loading="lazy"
                      className="max-h-full max-w-full object-contain transition-transform duration-300 group-hover:scale-[1.04]"
                    />

                    {/* Format Pill */}
                    <span
                      className={`absolute top-1.5 right-1.5 inline-flex items-center gap-1 rounded-md px-1.5 py-0.5 font-mono-tech text-[9px] backdrop-blur-md ${
                        ex.has3dModel
                          ? 'border border-white/20 bg-black/75 text-white'
                          : 'border border-white/[0.08] bg-black/65 text-zinc-400'
                      }`}
                    >
                      {ex.has3dModel && <Box className="h-2.5 w-2.5" />}
                      <span>{ex.has3dModel ? '3D GLB' : 'Render'}</span>
                    </span>

                    {/* Selected Check */}
                    {isSelected && !isBusy && (
                      <span className="absolute top-1.5 left-1.5 flex h-4 w-4 items-center justify-center rounded-full bg-white text-[#09090B]">
                        <Check className="h-2.5 w-2.5 stroke-[3]" />
                      </span>
                    )}

                    {/* Loading Overlay */}
                    {isBusy && (
                      <div className="absolute inset-0 flex items-center justify-center bg-black/65 backdrop-blur-[2px]">
                        <RefreshCw className="h-4 w-4 animate-spin text-white" />
                      </div>
                    )}
                  </div>

                  {/* Minimal Label Footer */}
                  <div className="flex flex-col px-2.5 py-2 border-t border-white/[0.05]">
                    <span className="font-mono-tech text-[9px] uppercase tracking-wider text-zinc-500 truncate">
                      {ex.brand} · {ex.category}
                    </span>
                    <span className="mt-0.5 text-xs font-medium text-zinc-100 truncate">{ex.name}</span>
                  </div>
                </button>
              );
            })}
          </div>
        )}
      </div>

      {/* Primary Stage */}
      {inputMode === '3d' ? (
        <Studio3DStage
          primaryHex={campaign.brandPalette.primaryHex}
          accentHex={campaign.brandPalette.accentHex}
          neutralDarkHex={campaign.brandPalette.neutralDarkHex}
          uploadedModelUrl={campaign.model3dAsset?.url || null}
          uploadedModelLabel={
            selectedExample?.has3dModel
              ? `${selectedExample.brand} ${selectedExample.name}`
              : campaign.model3dAsset?.originalName?.replace(/\.(glb|gltf)$/i, '') || null
          }
          onModelUploaded={(asset) =>
            onUpdate((prev) => ({ ...prev, model3dAsset: asset, selectedExampleId: null }))
          }
          onHeroCaptured={(hero) => {
            onError(null);
            onUpdate((prev) => ({ ...prev, heroAsset: hero }));
          }}
          onTurntablePackCaptured={(hero, angles) => {
            onError(null);
            const angleIds = angles.map((a) => a.id);
            onUpdate((prev) => ({
              ...prev,
              heroAsset: hero,
              productAngles: angles,
              shots: prev.shots.map((s, idx) => ({
                ...s,
                assignedAngleIds:
                  angleIds.length > 0
                    ? [angleIds[idx % angleIds.length], angleIds[(idx + 1) % angleIds.length]].filter(
                        (v, i, arr) => arr.indexOf(v) === i
                      )
                    : [],
              })),
            }));
          }}
          onError={(msg) => onError(msg)}
        />
      ) : (
        <label
          onDragOver={(e) => {
            e.preventDefault();
            setDragHeroActive(true);
          }}
          onDragLeave={() => setDragHeroActive(false)}
          onDrop={(e) => {
            e.preventDefault();
            setDragHeroActive(false);
            const f = e.dataTransfer.files?.[0];
            if (f) handleHeroFile(f);
          }}
          className={`group relative flex h-[340px] w-full cursor-pointer flex-col items-center justify-center overflow-hidden rounded-2xl border border-dashed transition-all ${
            dragHeroActive
              ? 'border-white/50 bg-white/[0.04]'
              : 'border-white/15 bg-[#111114] hover:border-white/30 hover:bg-[#141418]'
          }`}
        >
          <input
            type="file"
            accept="image/png,image/jpeg,image/webp"
            className="hidden"
            onChange={(e) => {
              const f = e.target.files?.[0];
              if (f) handleHeroFile(f);
              e.target.value = '';
            }}
          />
          {uploadingHero ? (
            <div className="flex flex-col items-center gap-2 text-zinc-300">
              <RefreshCw className="h-5 w-5 animate-spin" />
              <span className="text-xs">Uploading hero photo...</span>
            </div>
          ) : campaign.heroAsset ? (
            <div className="relative flex h-full w-full items-center justify-center p-6 bg-gradient-to-b from-[#17171c] to-[#0e0e12]">
              <img
                src={campaign.heroAsset.url}
                alt="Canonical Hero Product"
                className="max-h-full max-w-full rounded-xl object-contain"
              />
              {selectedExample && (
                <div className="absolute top-3 left-3 flex items-center gap-2 rounded-lg border border-white/[0.08] bg-black/75 px-2.5 py-1 text-[11px] text-zinc-200 backdrop-blur">
                  <span className="font-medium text-white">
                    {selectedExample.brand} {selectedExample.name}
                  </span>
                  <span className="text-zinc-500">·</span>
                  <span className="text-zinc-400">{selectedExample.category}</span>
                </div>
              )}
              <span className="absolute bottom-3 right-3 rounded-lg bg-black/75 px-3 py-1.5 text-xs text-zinc-200 backdrop-blur opacity-0 group-hover:opacity-100 transition-opacity">
                Replace photo
              </span>
            </div>
          ) : (
            <div className="flex flex-col items-center gap-3 text-center px-6">
              <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-white/[0.05] text-zinc-300 border border-white/[0.08]">
                <Upload className="h-5 w-5" />
              </div>
              <div>
                <p className="text-sm font-medium text-zinc-200">Drop your hero product image here</p>
                <p className="mt-1 text-xs text-zinc-500">PNG, JPEG, or WebP · Up to 15 MB</p>
              </div>
            </div>
          )}
        </label>
      )}

      {/* Minimalist 6-Ingredient Reference Strip */}
      <div className="space-y-3">
        <div className="flex items-center justify-between">
          <span className="text-xs font-medium text-zinc-300">
            Reference Ingredients <span className="font-mono-tech text-zinc-500 ml-1">{totalRefs} / 6</span>
          </span>
          <label className="inline-flex cursor-pointer items-center gap-1.5 text-xs text-zinc-400 hover:text-white transition-colors">
            {uploadingAngles ? <RefreshCw className="h-3.5 w-3.5 animate-spin" /> : <Plus className="h-3.5 w-3.5" />}
            <span>Add angle photos</span>
            <input
              type="file"
              accept="image/png,image/jpeg,image/webp"
              multiple
              className="hidden"
              onChange={(e) => {
                if (e.target.files) handleAngleFiles(e.target.files);
                e.target.value = '';
              }}
            />
          </label>
        </div>

        <div className="grid grid-cols-3 sm:grid-cols-6 gap-2.5">
          {/* Hero Slot */}
          <div className="relative aspect-square overflow-hidden rounded-xl border border-white/15 bg-[#151519] flex items-center justify-center p-1.5">
            {campaign.heroAsset ? (
              <>
                <img src={campaign.heroAsset.url} alt="Hero" className="h-full w-full object-contain" />
                <span className="absolute bottom-1.5 left-1.5 rounded-md bg-black/75 px-1.5 py-0.5 font-mono-tech text-[9px] text-white backdrop-blur">
                  Hero
                </span>
              </>
            ) : (
              <span className="text-[11px] text-zinc-600">Hero</span>
            )}
          </div>

          {/* 5 Angle Slots */}
          {Array.from({ length: 5 }, (_, idx) => {
            const angle = campaign.productAngles[idx];
            return (
              <div
                key={angle ? angle.id : `empty-${idx}`}
                className={`group relative aspect-square overflow-hidden rounded-xl border flex items-center justify-center ${
                  angle
                    ? 'border-white/10 bg-[#111114]'
                    : 'border-dashed border-white/[0.08] bg-white/[0.015]'
                }`}
              >
                {angle ? (
                  <>
                    <img src={angle.url} alt={angle.angleLabel || `Angle ${idx + 2}`} className="h-full w-full object-cover" />
                    <span className="absolute bottom-1.5 left-1.5 rounded-md bg-black/75 px-1.5 py-0.5 font-mono-tech text-[9px] text-zinc-200 backdrop-blur">
                      {angle.angleLabel ? angle.angleLabel.split(' ')[0] : `#${idx + 2}`}
                    </span>
                    <button
                      type="button"
                      onClick={() => handleRemoveAngle(angle.id)}
                      className="absolute top-1.5 right-1.5 hidden group-hover:flex h-5 w-5 items-center justify-center rounded-full bg-black/80 text-zinc-200 hover:bg-rose-500 hover:text-white transition-colors"
                      aria-label="Remove angle"
                    >
                      <X className="h-3 w-3" />
                    </button>
                  </>
                ) : (
                  <span className="font-mono-tech text-[10px] text-zinc-600">+{idx + 2}</span>
                )}
              </div>
            );
          })}
        </div>
      </div>

      {/* Footer */}
      <div className="flex items-center justify-end pt-4 border-t border-white/[0.06]">
        <button
          type="button"
          onClick={() => {
            if (!campaign.heroAsset) {
              onError('Pick a branded 3D example, capture a 3D turntable snapshot, or upload a Hero photo first.');
              return;
            }
            onError(null);
            onNext();
          }}
          className="btn-primary inline-flex items-center gap-2 rounded-xl px-5 py-2.5 text-xs"
        >
          <span>Continue to Brand</span>
          <ArrowRight className="h-3.5 w-3.5" />
        </button>
      </div>
    </section>
  );
};
