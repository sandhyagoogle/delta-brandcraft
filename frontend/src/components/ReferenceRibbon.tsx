import React from 'react';
import { Clock, Layers, Mic, Music } from 'lucide-react';
import type { CampaignState } from '../types';

interface ReferenceRibbonProps {
  campaign: CampaignState;
  onJumpStage: (stage: number) => void;
}

/**
 * Whisper-quiet single-line context bar rendered only on Steps 2–6 when a Hero Asset exists.
 */
export const ReferenceRibbon: React.FC<ReferenceRibbonProps> = ({ campaign, onJumpStage }) => {
  if (!campaign.heroAsset) return null;

  const totalRuntime = campaign.shots.reduce((acc, s) => acc + s.durationSeconds, 0);
  const swatches = [
    campaign.brandPalette.primaryHex,
    campaign.brandPalette.secondaryHex,
    campaign.brandPalette.accentHex,
    campaign.brandPalette.neutralDarkHex,
    campaign.brandPalette.neutralLightHex,
  ];

  return (
    <div className="mb-6 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-white/[0.06] bg-white/[0.02] px-3.5 py-2">
      <button
        type="button"
        onClick={() => onJumpStage(1)}
        className="group flex items-center gap-3 text-left"
        title="Edit Hero & product angles"
      >
        <div className="h-9 w-9 shrink-0 overflow-hidden rounded-lg border border-white/10 bg-black">
          <img
            src={campaign.heroAsset.url}
            alt="Canonical Hero"
            className="h-full w-full object-cover transition-transform duration-200 group-hover:scale-105"
          />
        </div>
        <div className="flex items-center gap-2.5">
          <span className="text-xs font-medium text-zinc-200 group-hover:text-white transition-colors">
            {campaign.styleGuidelines.brandName || 'Untitled Brand'}
          </span>
          <span className="h-3 w-px bg-white/10" />
          <span className="inline-flex items-center gap-1 text-[11px] text-zinc-400">
            <Layers className="h-3 w-3 text-zinc-500" />
            {1 + campaign.productAngles.length} refs
          </span>
          {campaign.productAngles.length > 0 && (
            <div className="hidden sm:flex items-center -space-x-1">
              {campaign.productAngles.slice(0, 4).map((angle, idx) => (
                <img
                  key={angle.id}
                  src={angle.url}
                  alt={`Angle ${idx + 2}`}
                  className="h-5 w-5 rounded-full object-cover ring-1 ring-[#09090B]"
                />
              ))}
            </div>
          )}
        </div>
      </button>

      <div className="flex items-center gap-4">
        <button
          type="button"
          onClick={() => onJumpStage(2)}
          className="flex items-center gap-2 text-xs text-zinc-400 hover:text-zinc-200 transition-colors"
          title="Edit Brand Palette"
        >
          <div className="flex items-center -space-x-1">
            {swatches.map((hex, idx) => (
              <span
                key={`${hex}-${idx}`}
                className="h-3.5 w-3.5 rounded-full ring-1 ring-[#09090B]"
                style={{ backgroundColor: hex }}
              />
            ))}
          </div>
          <span className="font-mono-tech text-[11px]">{campaign.brandPalette.primaryHex}</span>
        </button>

        <span className="h-3 w-px bg-white/10" />

        <button
          type="button"
          onClick={() => onJumpStage(4)}
          className="inline-flex items-center gap-1.5 font-mono-tech text-[11px] text-zinc-400 hover:text-zinc-200 transition-colors"
          title="Edit Voiceover Voice in Assets"
        >
          <Mic className="h-3 w-3 text-zinc-500" />
          <span>{campaign.styleGuidelines.brandVoice?.voiceName || 'Kore'}</span>
        </button>

        <span className="h-3 w-px bg-white/10" />

        <button
          type="button"
          onClick={() => onJumpStage(4)}
          className="inline-flex items-center gap-1.5 font-mono-tech text-[11px] text-zinc-400 hover:text-zinc-200 transition-colors"
          title="Edit Background Music & Auto-Ducking in Assets"
        >
          <Music className="h-3 w-3 text-zinc-500" />
          <span className="max-w-[110px] truncate">
            {campaign.brandMusic?.enabled ? campaign.brandMusic.title : 'No Music'}
          </span>
        </button>

        <span className="h-3 w-px bg-white/10" />

        <button
          type="button"
          onClick={() => onJumpStage(3)}
          className="inline-flex items-center gap-1.5 font-mono-tech text-[11px] text-zinc-400 hover:text-zinc-200 transition-colors"
          title="Edit Script"
        >
          <Clock className="h-3 w-3 text-zinc-500" />
          <span>
            {campaign.shots.length}× · {totalRuntime}s · {campaign.aspectRatio}
          </span>
        </button>
      </div>
    </div>
  );
};
