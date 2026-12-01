import React, { useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  Box,
  MapPin,
  Pencil,
  Plus,
  RefreshCw,
  Sparkles,
  Trash2,
  Upload,
  User,
  X,
} from 'lucide-react';
import { VISUAL_STYLES } from '../../constants';
import { api } from '../../lib/api';
import type { CampaignState, WorldAsset, WorldAssetCategory } from '../../types';
import { AudioAssetsStudio } from '../AudioAssetsStudio';

interface Step5WorldAssetsProps {
  campaign: CampaignState;
  onUpdate: (updater: (prev: CampaignState) => CampaignState) => void;
  onBack: () => void;
  onNext: () => void;
  onError: (msg: string | null) => void;
}

const CATEGORY_META: Array<{
  key: WorldAssetCategory;
  title: string;
  autofillLabel: string;
  emptyHint: string;
  Icon: typeof User;
}> = [
  {
    key: 'character',
    title: 'Characters',
    autofillLabel: 'Autofill Characters',
    emptyHint: 'Character turnaround sheets extracted from your script.',
    Icon: User,
  },
  {
    key: 'location',
    title: 'Locations',
    autofillLabel: 'Autofill Locations',
    emptyHint: '2×2 multi-angle environment reference sheets for every scene.',
    Icon: MapPin,
  },
  {
    key: 'prop',
    title: 'Props',
    autofillLabel: 'Autofill Props',
    emptyHint: 'Isolated studio cutouts of supporting props mentioned in the script.',
    Icon: Box,
  },
];

export const Step5WorldAssets: React.FC<Step5WorldAssetsProps> = ({
  campaign,
  onUpdate,
  onBack,
  onNext,
  onError,
}) => {
  const [autofillingCat, setAutofillingCat] = useState<'all' | WorldAssetCategory | null>(null);
  const [generatingIds, setGeneratingIds] = useState<Record<string, boolean>>({});
  const [editingAsset, setEditingAsset] = useState<WorldAsset | null>(null);
  const [addingCat, setAddingCat] = useState<WorldAssetCategory | null>(null);
  const [newName, setNewName] = useState('');
  const [newDesc, setNewDesc] = useState('');

  const syncWorldAssetsToShots = (allAssets: WorldAsset[], prev: CampaignState): CampaignState => ({
    ...prev,
    worldAssets: allAssets,
    shots: prev.shots.map((s) => ({
      ...s,
      assignedWorldAssetIds: allAssets
        .filter((w) => w.imageAssetId && (w.sceneIndices.includes(s.index) || w.sceneIndices.length === 0))
        .map((w) => w.id)
        .slice(0, 4),
    })),
  });

  const generateImageForAsset = async (target: WorldAsset, styleOverride?: string) => {
    setGeneratingIds((prev) => ({ ...prev, [target.id]: true }));
    try {
      const res = await api.generateWorldAssetImage({
        asset: target,
        visualStyle: styleOverride || campaign.visualStyle,
        brandPalette: campaign.brandPalette,
        styleGuidelines: campaign.styleGuidelines,
        adFormat: campaign.adFormat,
        activeSkills: campaign.activeSkills,
      });
      onUpdate((prev) => {
        const nextAssets = prev.worldAssets.map((a) =>
          a.id === target.id
            ? { ...a, imageAssetId: res.asset.id, imageUrl: res.asset.url }
            : a
        );
        return syncWorldAssetsToShots(nextAssets, prev);
      });
    } catch (err) {
      onError(err instanceof Error ? err.message : `Failed to generate sheet for ${target.name}.`);
    } finally {
      setGeneratingIds((prev) => ({ ...prev, [target.id]: false }));
    }
  };

  const handleAutofill = async (category: 'all' | WorldAssetCategory) => {
    const scriptSource =
      campaign.scriptText.trim() ||
      campaign.shots
        .map((s) => `${s.sceneHeading || `INT. ${s.title.toUpperCase()} - DAY`}\n${s.scriptAction || s.backgroundScene}`)
        .join('\n\n');

    if (!scriptSource.trim()) {
      onError('Write or paste a script in Step 3 first so BrandCraft can extract scene assets.');
      return;
    }

    setAutofillingCat(category);
    onError(null);

    try {
      const extracted = await api.extractWorldAssets({
        scriptText: scriptSource,
        category,
        visualStyle: campaign.visualStyle,
        brandPalette: campaign.brandPalette,
        styleGuidelines: campaign.styleGuidelines,
        adFormat: campaign.adFormat,
        activeSkills: campaign.activeSkills,
      });

      const newItems = extracted.assets || [];
      if (newItems.length === 0) {
        onError(`No ${category === 'all' ? 'supporting assets' : `${category}s`} detected in the current script. Use + Add to create one manually.`);
        return;
      }

      // Replace only the targeted category (keep other categories intact)
      onUpdate((prev) => {
        const kept =
          category === 'all'
            ? []
            : prev.worldAssets.filter((w) => w.category !== category);
        return syncWorldAssetsToShots([...kept, ...newItems], prev);
      });

      // Generate visual reference sheets for every extracted item cleanly in sequence
      for (const item of newItems) {
        await generateImageForAsset(item);
      }
    } catch (err) {
      onError(err instanceof Error ? err.message : 'Unable to autofill world assets.');
    } finally {
      setAutofillingCat(null);
    }
  };

  const handleUploadCustomImage = async (asset: WorldAsset, file: File) => {
    setGeneratingIds((prev) => ({ ...prev, [asset.id]: true }));
    onError(null);
    try {
      const uploaded = await api.uploadMedia(file, 'angle');
      onUpdate((prev) => {
        const nextAssets = prev.worldAssets.map((a) =>
          a.id === asset.id ? { ...a, imageAssetId: uploaded.id, imageUrl: uploaded.url } : a
        );
        return syncWorldAssetsToShots(nextAssets, prev);
      });
    } catch (err) {
      onError(err instanceof Error ? err.message : 'Failed to upload custom asset image.');
    } finally {
      setGeneratingIds((prev) => ({ ...prev, [asset.id]: false }));
    }
  };

  const handleDeleteAsset = (id: string) => {
    onUpdate((prev) => {
      const nextAssets = prev.worldAssets.filter((a) => a.id !== id);
      return syncWorldAssetsToShots(nextAssets, prev);
    });
  };

  const handleAddManualAsset = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!addingCat || !newName.trim()) return;
    const item: WorldAsset = {
      id: `${addingCat.slice(0, 3)}_${Date.now().toString(36)}`,
      category: addingCat,
      name: newName.trim(),
      description: newDesc.trim() || `${newName.trim()} in ${campaign.visualStyle} style`,
      sceneIndices: campaign.shots.map((s) => s.index),
      imageAssetId: null,
      imageUrl: null,
    };
    onUpdate((prev) => syncWorldAssetsToShots([...prev.worldAssets, item], prev));
    setAddingCat(null);
    setNewName('');
    setNewDesc('');
    await generateImageForAsset(item);
  };

  const handleSaveEditAndRegenerate = async () => {
    if (!editingAsset) return;
    const updated = editingAsset;
    onUpdate((prev) => {
      const next = prev.worldAssets.map((a) => (a.id === updated.id ? updated : a));
      return syncWorldAssetsToShots(next, prev);
    });
    setEditingAsset(null);
    await generateImageForAsset(updated);
  };

  return (
    <section className="space-y-9">
      {/* Header matching minimalist cinema gallery aesthetic */}
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl font-semibold text-white">Scene &amp; Audio Assets</h1>
          <p className="mt-1 text-sm text-zinc-400">
            Generate consistent characters, locations, and props, and direct your Voiceover &amp; Music score.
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
            onClick={() => handleAutofill('all')}
            disabled={autofillingCat !== null}
            className="btn-primary inline-flex items-center gap-1.5 rounded-full px-4 py-1.5 text-xs"
          >
            {autofillingCat === 'all' ? (
              <RefreshCw className="h-3.5 w-3.5 animate-spin" />
            ) : (
              <Sparkles className="h-3.5 w-3.5" />
            )}
            <span>Autofill All</span>
          </button>
        </div>
      </div>

      {/* Three Clean Gallery Rows: Characters · Locations · Props */}
      <div className="space-y-9">
        {CATEGORY_META.map(({ key, title, autofillLabel, emptyHint, Icon }) => {
          const items = campaign.worldAssets.filter((a) => a.category === key);
          const isRowBusy = autofillingCat === key || autofillingCat === 'all';

          return (
            <div key={key} className="space-y-3.5">
              {/* Row Header */}
              <div className="flex items-center justify-between gap-3">
                <h2 className="text-sm font-medium text-zinc-200">{title}</h2>

                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      setAddingCat(key);
                      setNewName('');
                      setNewDesc('');
                    }}
                    className="btn-secondary inline-flex items-center gap-1 rounded-full px-3 py-1 text-[11px]"
                  >
                    <Plus className="h-3 w-3" />
                    <span>Add</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => handleAutofill(key)}
                    disabled={autofillingCat !== null}
                    className="inline-flex items-center gap-1.5 rounded-full bg-zinc-200 px-3.5 py-1 text-[11px] font-semibold text-[#09090B] hover:bg-white disabled:opacity-45 transition-colors"
                  >
                    {isRowBusy ? (
                      <RefreshCw className="h-3 w-3 animate-spin" />
                    ) : (
                      <Sparkles className="h-3 w-3" />
                    )}
                    <span>{autofillLabel}</span>
                  </button>
                </div>
              </div>

              {/* Clean 4-Column Frameless Image Gallery */}
              {items.length > 0 ? (
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                  {items.map((item) => {
                    const isGen = Boolean(generatingIds[item.id]);
                    return (
                      <div key={item.id} className="group space-y-2">
                        <div className="relative aspect-video w-full overflow-hidden rounded-xl border border-white/[0.08] bg-[#111114] flex items-center justify-center">
                          {item.imageUrl ? (
                            <img
                              src={item.imageUrl}
                              alt={item.name}
                              className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-[1.02]"
                            />
                          ) : (
                            <div className="flex flex-col items-center gap-1.5 text-zinc-500">
                              <RefreshCw className="h-4 w-4 animate-spin" />
                              <span className="text-[11px]">Generating...</span>
                            </div>
                          )}

                          {isGen && item.imageUrl && (
                            <div className="absolute inset-0 flex items-center justify-center bg-black/60 backdrop-blur-xs">
                              <RefreshCw className="h-5 w-5 animate-spin text-white" />
                            </div>
                          )}

                          {/* Hover Quick Controls */}
                          {!isGen && (
                            <div className="absolute top-2 right-2 flex items-center gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                              <button
                                type="button"
                                onClick={() => generateImageForAsset(item)}
                                className="rounded-lg bg-black/80 p-1.5 text-zinc-200 hover:bg-white hover:text-black backdrop-blur transition-colors"
                                title="Regenerate reference sheet"
                              >
                                <RefreshCw className="h-3 w-3" />
                              </button>
                              <button
                                type="button"
                                onClick={() => setEditingAsset({ ...item })}
                                className="rounded-lg bg-black/80 p-1.5 text-zinc-200 hover:bg-white hover:text-black backdrop-blur transition-colors"
                                title="Edit description"
                              >
                                <Pencil className="h-3 w-3" />
                              </button>
                              <label
                                className="cursor-pointer rounded-lg bg-black/80 p-1.5 text-zinc-200 hover:bg-white hover:text-black backdrop-blur transition-colors"
                                title="Upload custom image"
                              >
                                <Upload className="h-3 w-3" />
                                <input
                                  type="file"
                                  accept="image/png,image/jpeg,image/webp"
                                  className="hidden"
                                  onChange={(e) => {
                                    const f = e.target.files?.[0];
                                    if (f) handleUploadCustomImage(item, f);
                                    e.target.value = '';
                                  }}
                                />
                              </label>
                              <button
                                type="button"
                                onClick={() => handleDeleteAsset(item.id)}
                                className="rounded-lg bg-black/80 p-1.5 text-zinc-200 hover:bg-rose-500 hover:text-white backdrop-blur transition-colors"
                                title="Remove asset"
                              >
                                <Trash2 className="h-3 w-3" />
                              </button>
                            </div>
                          )}
                        </div>

                        {/* Minimal Bottom Caption matching screenshot */}
                        <div className="flex items-center justify-between gap-2 px-0.5">
                          <div className="flex items-center gap-1.5 min-w-0">
                            <Icon className="h-3.5 w-3.5 shrink-0 text-zinc-500" />
                            <span className="truncate text-xs text-zinc-300">{item.name}</span>
                          </div>
                          {item.sceneIndices.length > 0 && (
                            <span className="shrink-0 font-mono-tech text-[10px] text-zinc-600">
                              {item.sceneIndices.map((n) => `S${n}`).join(' ')}
                            </span>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              ) : (
                <div className="rounded-xl border border-dashed border-white/[0.08] bg-white/[0.015] px-5 py-7 text-center">
                  <p className="text-xs text-zinc-500">
                    {emptyHint} Click <span className="text-zinc-300 font-medium">{autofillLabel}</span> above to generate from your script.
                  </p>
                </div>
              )}
            </div>
          );
        })}
      </div>

      {/* Google Flow–Style Voiceover, Music & AI Audio Director Section */}
      <AudioAssetsStudio campaign={campaign} onUpdate={onUpdate} onError={onError} />

      {/* Add Manual Asset Modal */}
      {addingCat && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 backdrop-blur-md p-4">
          <form onSubmit={handleAddManualAsset} className="w-full max-w-md rounded-2xl border border-white/10 bg-[#111114] p-6 space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="font-display text-sm font-semibold text-white capitalize">Add {addingCat}</h3>
              <button type="button" onClick={() => setAddingCat(null)} className="text-zinc-500 hover:text-white">
                <X className="h-4 w-4" />
              </button>
            </div>
            <div className="space-y-1.5">
              <label className="text-xs text-zinc-400">Name</label>
              <input
                type="text"
                required
                value={newName}
                onChange={(e) => setNewName(e.target.value)}
                placeholder={addingCat === 'character' ? 'e.g. Kiki' : addingCat === 'location' ? 'e.g. Golden Beach' : 'e.g. Wooden Rowboat'}
                className="studio-input w-full rounded-xl px-3.5 py-2 text-xs"
              />
            </div>
            <div className="space-y-1.5">
              <label className="text-xs text-zinc-400">Visual Description</label>
              <textarea
                rows={3}
                value={newDesc}
                onChange={(e) => setNewDesc(e.target.value)}
                placeholder="Appearance, materials, wardrobe, lighting mood..."
                className="studio-input w-full rounded-xl px-3.5 py-2 text-xs leading-relaxed"
              />
            </div>
            <div className="flex justify-end gap-2 pt-2">
              <button type="button" onClick={() => setAddingCat(null)} className="btn-secondary rounded-lg px-3.5 py-2 text-xs">
                Cancel
              </button>
              <button type="submit" className="btn-primary rounded-lg px-4 py-2 text-xs">
                Generate Sheet
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Edit Asset Description & Regenerate Modal */}
      {editingAsset && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 backdrop-blur-md p-4">
          <div className="w-full max-w-md rounded-2xl border border-white/10 bg-[#111114] p-6 space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="font-display text-sm font-semibold text-white">Edit {editingAsset.name}</h3>
              <button type="button" onClick={() => setEditingAsset(null)} className="text-zinc-500 hover:text-white">
                <X className="h-4 w-4" />
              </button>
            </div>
            <div className="space-y-1.5">
              <label className="text-xs text-zinc-400">Name</label>
              <input
                type="text"
                value={editingAsset.name}
                onChange={(e) => setEditingAsset({ ...editingAsset, name: e.target.value })}
                className="studio-input w-full rounded-xl px-3.5 py-2 text-xs"
              />
            </div>
            <div className="space-y-1.5">
              <label className="text-xs text-zinc-400">Art Direction Prompt</label>
              <textarea
                rows={3}
                value={editingAsset.description}
                onChange={(e) => setEditingAsset({ ...editingAsset, description: e.target.value })}
                className="studio-input w-full rounded-xl px-3.5 py-2 text-xs leading-relaxed"
              />
            </div>
            <div className="flex justify-end gap-2 pt-2">
              <button type="button" onClick={() => setEditingAsset(null)} className="btn-secondary rounded-lg px-3.5 py-2 text-xs">
                Cancel
              </button>
              <button type="button" onClick={handleSaveEditAndRegenerate} className="btn-primary rounded-lg px-4 py-2 text-xs">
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
          <span>Back to Script</span>
        </button>
        <button type="button" onClick={onNext} className="btn-primary inline-flex items-center gap-2 rounded-xl px-5 py-2.5 text-xs">
          <span>Continue to Storyboard</span>
          <ArrowRight className="h-3.5 w-3.5" />
        </button>
      </div>
    </section>
  );
};
