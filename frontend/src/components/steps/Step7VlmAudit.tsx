import React, { useState } from 'react';
import {
  ArrowLeft,
  Download,
  FileJson,
  RefreshCw,
  ShieldCheck,
  Wrench,
} from 'lucide-react';
import { api } from '../../lib/api';
import { extractKeyframesFromVideo } from '../../lib/videoCompositor';
import type { CampaignState, ShotAuditResult } from '../../types';

interface Step7Props {
  campaign: CampaignState;
  onUpdate: (updater: (prev: CampaignState) => CampaignState) => void;
  onBack: () => void;
  onJumpToRender: () => void;
  onError: (msg: string | null) => void;
}

export const Step7VlmAudit: React.FC<Step7Props> = ({
  campaign,
  onUpdate,
  onBack,
  onJumpToRender,
  onError,
}) => {
  const [auditing, setAuditing] = useState(false);
  const [auditProgress, setAuditProgress] = useState('');
  const [auditModel, setAuditModel] = useState<'gemini-4-hydrogen' | 'gemini-4-neon' | 'gemini-4-carbon'>('gemini-4-hydrogen');

  // Gather all rendered clips (supports both per-storyboard-frame clips AND per-scene clips!)
  const renderedClips = campaign.shots.flatMap((s) => {
    const frameClips = (s.frames || [])
      .filter((f) => Boolean(f.renderedVideoUrl))
      .map((f) => ({
        shotId: s.id,
        title: `${s.title} · ${f.title}`,
        url: f.renderedVideoUrl!,
        assetId: f.renderedVideoAssetId || null,
      }));
    if (frameClips.length > 0) return frameClips;
    if (s.renderedVideoUrl) {
      return [
        {
          shotId: s.id,
          title: s.title,
          url: s.renderedVideoUrl,
          assetId: s.renderedVideoAssetId || null,
        },
      ];
    }
    return [];
  });
  const report = campaign.auditReport;

  const handleRunAudit = async () => {
    if (!campaign.heroAsset || renderedClips.length === 0) {
      onError('Generate at least one video clip in Video Clips before running the Audit.');
      return;
    }
    setAuditing(true);
    onError(null);

    try {
      const extractedFrames: Array<{
        shotId: string;
        shotTitle: string;
        timestampSeconds: number;
        dataUrl: string;
      }> = [];

      const clipsToSample = renderedClips.slice(0, 6);
      const framesPerClip = clipsToSample.length > 3 ? 2 : 4;
      for (let i = 0; i < clipsToSample.length; i++) {
        const clip = clipsToSample[i];
        setAuditProgress(`Extracting keyframes from "${clip.title}" (${i + 1}/${clipsToSample.length})...`);
        const frames = await extractKeyframesFromVideo(clip.url, clip.shotId, clip.title, framesPerClip);
        extractedFrames.push(...frames);
      }

      setAuditProgress(`Auditing ${extractedFrames.length} keyframes against Brand Palette & Hero...`);
      const auditResult = await api.runAudit({
        heroAssetId: campaign.heroAsset.id,
        productAngleIds: campaign.productAngles.map((a) => a.id),
        brandPalette: campaign.brandPalette,
        styleGuidelines: campaign.styleGuidelines,
        shots: campaign.shots,
        extractedFrames,
        reasoningModel: auditModel,
      });

      onUpdate((prev) => ({ ...prev, auditReport: auditResult }));
    } catch (err) {
      onError(err instanceof Error ? err.message : 'VLM Compliance Audit failed.');
    } finally {
      setAuditing(false);
      setAuditProgress('');
    }
  };

  const handleApplyRemediation = (shotAudit: ShotAuditResult) => {
    if (!shotAudit.remediationEditInstruction) return;
    onUpdate((prev) => ({
      ...prev,
      shots: prev.shots.map((s) =>
        s.id === shotAudit.shotId
          ? {
              ...s,
              prompt: `${s.prompt.trim()} REMEDIATION: ${shotAudit.remediationEditInstruction}`,
            }
          : s
      ),
    }));
    onJumpToRender();
  };

  const handleDownloadCertificate = () => {
    if (!report) return;
    const payload = {
      brandName: campaign.styleGuidelines.brandName,
      campaignName: campaign.campaignName,
      auditedAt: new Date().toISOString(),
      lockedPalette: campaign.brandPalette,
      auditReport: report,
    };
    const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${(campaign.styleGuidelines.brandName || 'brandcraft').toLowerCase().replace(/\s+/g, '_')}_compliance_certificate.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const subscoreMeta = report
    ? [
        { label: 'Product Geometry Permanence', val: report.subscores.productGeometry },
        { label: 'Brand Palette Fidelity', val: report.subscores.brandPalette },
        { label: 'Lighting & Studio Atmosphere', val: report.subscores.lightingAtmosphere },
        { label: 'Logo & Typography Integrity', val: report.subscores.logoTypography },
        { label: 'Corporate Guardrail Compliance', val: report.subscores.guardrailCompliance },
      ]
    : [];

  return (
    <section className="space-y-8">
      {/* Header */}
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl font-semibold text-white">VLM Brand Audit</h1>
          <p className="mt-1 text-sm text-zinc-400">
            Extract keyframes from rendered clips, verify CIELAB color fidelity, and compare against your ground-truth product.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <select
            value={auditModel}
            onChange={(e) => setAuditModel(e.target.value as typeof auditModel)}
            className="studio-input rounded-xl px-3 py-2 text-xs font-mono-tech"
            aria-label="Audit model"
          >
            <option value="gemini-4-hydrogen">gemini-4-hydrogen</option>
            <option value="gemini-4-neon">gemini-4-neon</option>
            <option value="gemini-4-carbon">gemini-4-carbon</option>
          </select>

          <button
            type="button"
            onClick={handleRunAudit}
            disabled={auditing || renderedClips.length === 0}
            className="btn-primary inline-flex items-center gap-2 rounded-xl px-4 py-2 text-xs"
          >
            {auditing ? <RefreshCw className="h-3.5 w-3.5 animate-spin" /> : <ShieldCheck className="h-3.5 w-3.5" />}
            <span>{auditing ? 'Auditing...' : 'Run Multi-Frame Audit'}</span>
          </button>
        </div>
      </div>

      {auditing && auditProgress && (
        <div className="flex items-center gap-2 text-xs font-mono-tech text-zinc-400">
          <RefreshCw className="h-3.5 w-3.5 animate-spin" />
          <span>{auditProgress}</span>
        </div>
      )}

      {/* Editorial Scorecard */}
      {report && (
        <div className="space-y-6">
          <div className="studio-surface rounded-2xl p-6 space-y-6">
            {/* Top Verdict Row */}
            <div className="flex flex-wrap items-center justify-between gap-4 pb-5 border-b border-white/[0.07]">
              <div className="space-y-1">
                <div className="inline-flex items-center gap-2">
                  <span
                    className={`h-2 w-2 rounded-full ${
                      report.status === 'APPROVED' ? 'bg-emerald-400' : 'bg-amber-400'
                    }`}
                  />
                  <span className="font-mono-tech text-xs font-semibold tracking-wide text-white">
                    {report.status}
                  </span>
                  <span className="text-xs text-zinc-500">
                    · {report.quantitativeMetrics.frames_analyzed} frames inspected
                  </span>
                </div>
                <p className="text-xs text-zinc-500">{report.auditorEngine}</p>
              </div>

              <div className="flex items-baseline gap-1 font-mono-tech">
                <span className="text-4xl font-semibold text-white">{report.overallScore}</span>
                <span className="text-sm text-zinc-500">/100</span>
              </div>
            </div>

            <p className="text-xs text-zinc-300 leading-relaxed">{report.executiveSummary}</p>

            {/* 4 Clean Telemetry Stats */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
              <div className="studio-subsurface rounded-xl p-3.5">
                <div className="text-[11px] text-zinc-500">CIELAB ΔE Drift</div>
                <div className="mt-1 font-mono-tech text-lg font-semibold text-white">
                  {report.quantitativeMetrics.avg_palette_delta_e}
                </div>
              </div>
              <div className="studio-subsurface rounded-xl p-3.5">
                <div className="text-[11px] text-zinc-500">Motion Artifacts</div>
                <div
                  className={`mt-1 font-mono-tech text-lg font-semibold ${
                    report.motionArtifactsDetected ? 'text-amber-400' : 'text-emerald-400'
                  }`}
                >
                  {report.motionArtifactsDetected ? 'Flagged' : 'None'}
                </div>
              </div>
              <div className="studio-subsurface rounded-xl p-3.5">
                <div className="text-[11px] text-zinc-500">Temporal Stability</div>
                <div className="mt-1 font-mono-tech text-lg font-semibold text-white">
                  {report.quantitativeMetrics.temporal_stability_score}%
                </div>
              </div>
              <div className="studio-subsurface rounded-xl p-3.5">
                <div className="text-[11px] text-zinc-500">Hero Tonal Match</div>
                <div className="mt-1 font-mono-tech text-lg font-semibold text-white">
                  {report.quantitativeMetrics.hero_tonal_match_score}%
                </div>
              </div>
            </div>

            {/* 5-Axis Minimal Monochrome Progress Bars */}
            <div className="space-y-3 pt-2">
              {subscoreMeta.map((item) => (
                <div key={item.label} className="space-y-1.5">
                  <div className="flex items-center justify-between text-xs">
                    <span className="text-zinc-400">{item.label}</span>
                    <span className="font-mono-tech text-zinc-200">{item.val}</span>
                  </div>
                  <div className="h-1.5 w-full overflow-hidden rounded-full bg-white/[0.06]">
                    <div
                      className="h-full rounded-full bg-white transition-all duration-300"
                      style={{ width: `${Math.min(100, Math.max(0, item.val))}%` }}
                    />
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Ground Truth vs Rendered Keyframes Filmstrip */}
          <div className="space-y-4">
            <h2 className="text-xs font-medium text-zinc-400">Frame-by-Frame Evidence</h2>

            {report.shotAudits.map((sa) => (
              <div key={sa.shotId} className="studio-surface rounded-2xl p-5 space-y-3.5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2.5">
                    <span className="text-sm font-medium text-white">{sa.shotTitle}</span>
                    <span className="font-mono-tech text-[11px] text-zinc-400">
                      {sa.status} · {sa.score}/100
                    </span>
                  </div>

                  {sa.remediationEditInstruction && (
                    <button
                      type="button"
                      onClick={() => handleApplyRemediation(sa)}
                      className="btn-secondary inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-[11px]"
                    >
                      <Wrench className="h-3 w-3" />
                      <span>Apply Fix &amp; Re-Render</span>
                    </button>
                  )}
                </div>

                <div className="grid grid-cols-2 sm:grid-cols-5 gap-2">
                  {campaign.heroAsset && (
                    <div className="relative aspect-video overflow-hidden rounded-xl border border-white/20 bg-black">
                      <img src={campaign.heroAsset.url} alt="Ground Truth" className="h-full w-full object-contain" />
                      <span className="absolute bottom-1.5 left-1.5 rounded bg-black/75 px-1.5 py-0.5 font-mono-tech text-[9px] text-white">
                        Ground Truth
                      </span>
                    </div>
                  )}
                  {sa.framePreviews.slice(0, 4).map((fp, idx) => (
                    <div
                      key={`${sa.shotId}-f-${idx}`}
                      className="relative aspect-video overflow-hidden rounded-xl border border-white/[0.07] bg-black"
                    >
                      <img src={fp.url} alt={`Frame at ${fp.timestampSeconds}s`} className="h-full w-full object-cover" />
                      <span className="absolute bottom-1.5 left-1.5 rounded bg-black/75 px-1.5 py-0.5 font-mono-tech text-[9px] text-zinc-300">
                        {fp.timestampSeconds}s
                      </span>
                    </div>
                  ))}
                </div>

                <p className="text-xs text-zinc-400 leading-relaxed">{sa.findings}</p>

                {sa.issues.length > 0 && (
                  <div className="border-l-2 border-amber-400/60 pl-3.5 space-y-1 text-xs text-zinc-300">
                    {sa.issues.map((iss, idx) => (
                      <div key={idx}>{iss}</div>
                    ))}
                  </div>
                )}
              </div>
            ))}
          </div>

          {/* Export Row */}
          <div className="flex flex-wrap items-center justify-end gap-2.5">
            <button
              type="button"
              onClick={handleDownloadCertificate}
              className="btn-secondary inline-flex items-center gap-2 rounded-xl px-4 py-2.5 text-xs"
            >
              <FileJson className="h-3.5 w-3.5 text-zinc-400" />
              <span>Export Audit JSON</span>
            </button>

            {(campaign.masterVideoAsset || renderedClips[0]?.assetId) && (
              <a
                href={`/api/media/${campaign.masterVideoAsset?.id || renderedClips[0].assetId}?download=1`}
                className="btn-primary inline-flex items-center gap-2 rounded-xl px-5 py-2.5 text-xs"
              >
                <Download className="h-3.5 w-3.5" />
                <span>Download Verified Commercial</span>
              </a>
            )}
          </div>
        </div>
      )}

      {/* Footer */}
      <div className="flex items-center justify-between pt-4 border-t border-white/[0.06]">
        <button type="button" onClick={onBack} className="btn-secondary inline-flex items-center gap-1.5 rounded-xl px-4 py-2.5 text-xs">
          <ArrowLeft className="h-3.5 w-3.5" />
          <span>Back to Final Cut</span>
        </button>
      </div>
    </section>
  );
};
