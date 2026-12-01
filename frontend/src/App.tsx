import React, { useCallback, useEffect, useState } from 'react';
import { AlertCircle, Check, HelpCircle, KeyRound, Save, Sparkles, X } from 'lucide-react';
import { AD_FORMAT_OPTIONS, INITIAL_CAMPAIGN_STATE } from './constants';
import { api } from './lib/api';
import type { BrandKit, BrandPalette, CampaignState, PaletteAnalysis, StyleGuidelines } from './types';
import { type PdfImportSummary } from './components/BrandPdfImportBar';
import { ProviderSettingsModal } from './components/ProviderSettingsModal';
import { ReferenceRibbon } from './components/ReferenceRibbon';
import { SkillsDrawerModal } from './components/SkillsDrawerModal';
import { Step1ProductAssets } from './components/steps/Step1ProductAssets';
import { Step2BrandIdentity } from './components/steps/Step2BrandIdentity';
import { Step4DirectorSpecs } from './components/steps/Step4DirectorSpecs';
import { Step5WorldAssets } from './components/steps/Step5WorldAssets';
import { Step6Storyboard } from './components/steps/Step6Storyboard';
import { Step6VideoRender } from './components/steps/Step6VideoRender';
import { Step7FinalCut } from './components/steps/Step7FinalCut';
import { Step7VlmAudit } from './components/steps/Step7VlmAudit';

const PIPELINE_STAGES = [
  { stage: 1, label: 'Product' },
  { stage: 2, label: 'Brand' },
  { stage: 3, label: 'Script' },
  { stage: 4, label: 'Assets' },
  { stage: 5, label: 'Storyboard' },
  { stage: 6, label: 'Video Clips' },
  { stage: 7, label: 'Final Cut' },
  { stage: 8, label: 'Audit' },
];

export default function App() {
  const [campaign, setCampaign] = useState<CampaignState>(INITIAL_CAMPAIGN_STATE);
  const [brandKits, setBrandKits] = useState<BrandKit[]>([]);
  const [executionMode, setExecutionMode] = useState<'live_gemini' | 'studio_preview'>('studio_preview');
  const [gcpProject, setGcpProject] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [toastMsg, setToastMsg] = useState<string | null>(null);
  const [showProvidersModal, setShowProvidersModal] = useState(false);
  const [showSkillsModal, setShowSkillsModal] = useState(false);
  const [showDocsModal, setShowDocsModal] = useState(false);
  const [savingCampaign, setSavingCampaign] = useState(false);
  const [pdfSummary, setPdfSummary] = useState<PdfImportSummary | null>(null);

  const handleToggleSkill = useCallback((skillId: string) => {
    setCampaign((prev) => {
      const exists = prev.activeSkills.includes(skillId);
      return {
        ...prev,
        activeSkills: exists
          ? prev.activeSkills.filter((s) => s !== skillId)
          : [...prev.activeSkills, skillId],
      };
    });
  }, []);

  const handleSelectAdFormat = useCallback((formatId: string) => {
    const matched = AD_FORMAT_OPTIONS.find((f) => f.id === formatId);
    setCampaign((prev) => ({
      ...prev,
      adFormat: formatId,
      transitionStyle: matched?.recommendedTransition || prev.transitionStyle,
    }));
  }, []);

  const handlePdfExtracted = useCallback(
    (payload: {
      palette: Partial<BrandPalette>;
      guidelines: Partial<StyleGuidelines>;
      analysis: PaletteAnalysis;
      summary: PdfImportSummary;
    }) => {
      setPdfSummary(payload.summary);
      setCampaign((prev) => ({
        ...prev,
        brandPalette: {
          ...prev.brandPalette,
          ...payload.palette,
        },
        styleGuidelines: {
          ...prev.styleGuidelines,
          ...payload.guidelines,
          brandVoice: payload.guidelines.brandVoice || prev.styleGuidelines.brandVoice,
        },
      }));
      setToastMsg(`Extracted ${payload.summary.fieldsExtracted} brand fields from ${payload.summary.filename}`);
      setTimeout(() => setToastMsg(null), 3500);
    },
    []
  );

  const loadBrandKits = useCallback(() => {
    api
      .listBrandKits()
      .then((res) => setBrandKits(res.kits))
      .catch(() => {});
  }, []);

  useEffect(() => {
    api
      .health()
      .then((h) => {
        setExecutionMode(h.executionMode);
        setGcpProject(h.gcpProject || null);
      })
      .catch(() => {});
    loadBrandKits();
  }, [loadBrandKits]);

  const setStage = (stage: number) => {
    setErrorMsg(null);
    setCampaign((prev) => ({ ...prev, activeStage: stage }));
  };

  const handleSaveCampaign = async () => {
    setSavingCampaign(true);
    setErrorMsg(null);
    try {
      const saved = await api.saveCampaign(campaign.campaignId, campaign.campaignName, campaign);
      setCampaign((prev) => ({ ...prev, campaignId: saved.id }));
      setToastMsg(`Saved "${saved.name}"`);
      setTimeout(() => setToastMsg(null), 2600);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Unable to save campaign.');
    } finally {
      setSavingCampaign(false);
    }
  };

  return (
    <div className="min-h-screen flex flex-col bg-[#09090B] text-zinc-100">
      {/* Minimal Studio Header */}
      <header className="sticky top-0 z-30 border-b border-white/[0.07] bg-[#09090B]/90 backdrop-blur-xl">
        <div className="mx-auto flex h-14 max-w-6xl items-center justify-between gap-4 px-5">
          <div className="flex items-center gap-3 min-w-0">
            <div className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-white text-[#09090B] font-display text-xs font-bold">
              B
            </div>
            <span className="font-display text-sm font-semibold tracking-tight text-white">BrandCraft</span>
            <span className="text-zinc-700">/</span>
            <input
              type="text"
              aria-label="Campaign title"
              value={campaign.campaignName}
              onChange={(e) => setCampaign((prev) => ({ ...prev, campaignName: e.target.value }))}
              className="w-36 sm:w-56 truncate bg-transparent text-xs text-zinc-400 hover:text-zinc-200 focus:text-white focus:outline-none transition-colors"
            />
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setShowSkillsModal(true)}
              className="btn-secondary inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs"
              title="Inspect & toggle Gemini-adapted Director Skills"
            >
              <Sparkles className="h-3.5 w-3.5 text-zinc-300" />
              <span className="hidden sm:inline">Skills</span>
              <span className="rounded bg-white/10 px-1.5 py-0.5 font-mono-tech text-[10px] text-zinc-200">
                {5 + campaign.activeSkills.length}
              </span>
            </button>

            <button
              type="button"
              onClick={handleSaveCampaign}
              disabled={savingCampaign}
              className="btn-secondary hidden sm:inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs"
            >
              <Save className="h-3.5 w-3.5 text-zinc-400" />
              <span>{savingCampaign ? 'Saving' : 'Save'}</span>
            </button>

            <button
              type="button"
              onClick={() => setShowProvidersModal(true)}
              className="btn-secondary inline-flex items-center gap-2 rounded-lg px-3 py-1.5 text-xs"
            >
              <span
                className={`h-1.5 w-1.5 rounded-full ${
                  executionMode === 'live_gemini' ? 'bg-emerald-400' : 'bg-amber-400'
                }`}
              />
              <span className="hidden sm:inline">
                {executionMode === 'live_gemini'
                  ? gcpProject
                    ? `GCP · ${gcpProject}`
                    : 'Gemini Live'
                  : 'Connect Gemini'}
              </span>
            </button>

            <button
              type="button"
              onClick={() => setShowDocsModal(true)}
              className="rounded-lg p-1.5 text-zinc-500 hover:bg-white/[0.06] hover:text-zinc-200 transition-colors"
              aria-label="Workflow guide"
              title="Workflow guide"
            >
              <HelpCircle className="h-4 w-4" />
            </button>
          </div>
        </div>

        {/* Sleek Minimal Underline Pipeline Stepper */}
        <nav className="border-t border-white/[0.05] overflow-x-auto" aria-label="Production stages">
          <div className="mx-auto flex max-w-6xl min-w-[640px] items-center justify-between px-5">
            {PIPELINE_STAGES.map((item) => {
              const isActive = campaign.activeStage === item.stage;
              const isCompleted = campaign.activeStage > item.stage;
              return (
                <button
                  key={item.stage}
                  type="button"
                  onClick={() => setStage(item.stage)}
                  className={`relative flex items-center gap-2 py-3 text-xs font-medium transition-colors ${
                    isActive
                      ? 'text-white'
                      : isCompleted
                      ? 'text-zinc-300 hover:text-white'
                      : 'text-zinc-500 hover:text-zinc-300'
                  }`}
                >
                  <span
                    className={`flex h-4.5 w-4.5 items-center justify-center rounded-full font-mono-tech text-[10px] ${
                      isActive
                        ? 'bg-white text-[#09090B] font-semibold'
                        : isCompleted
                        ? 'bg-white/10 text-emerald-400'
                        : 'bg-white/[0.04] text-zinc-500'
                    }`}
                  >
                    {isCompleted ? <Check className="h-2.5 w-2.5" /> : item.stage}
                  </span>
                  <span>{item.label}</span>
                  {isActive && (
                    <span className="absolute bottom-0 left-0 right-0 h-[1.5px] bg-white rounded-full" />
                  )}
                </button>
              );
            })}
          </div>
        </nav>
      </header>

      {/* Focused Single-Column Workspace */}
      <main className="mx-auto w-full max-w-6xl flex-1 px-5 py-8">
        {errorMsg && (
          <div className="mb-5 flex items-center justify-between gap-3 rounded-xl border border-rose-500/25 bg-rose-500/10 px-4 py-2.5 text-xs text-rose-200">
            <div className="flex items-center gap-2">
              <AlertCircle className="h-4 w-4 shrink-0 text-rose-400" />
              <span>{errorMsg}</span>
            </div>
            <button
              type="button"
              onClick={() => setErrorMsg(null)}
              className="rounded p-1 text-rose-300 hover:bg-rose-500/20"
              aria-label="Dismiss error"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          </div>
        )}

        {toastMsg && (
          <div className="mb-5 inline-flex items-center gap-2 rounded-lg border border-white/10 bg-[#16161A] px-3.5 py-2 text-xs text-zinc-200">
            <Check className="h-3.5 w-3.5 text-emerald-400" />
            <span>{toastMsg}</span>
          </div>
        )}

        {executionMode === 'studio_preview' &&
          campaign.activeStage >= 3 &&
          campaign.activeStage <= 6 && (
            <div className="mb-5 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-amber-400/20 bg-amber-400/[0.05] px-4 py-2.5 text-xs">
              <div className="flex items-center gap-2.5 text-zinc-200">
                <KeyRound className="h-3.5 w-3.5 shrink-0 text-amber-400" />
                <span>
                  <span className="font-medium text-white">Preview Mode:</span> Add your{' '}
                  <span className="font-mono-tech text-amber-300">GEMINI_API_KEY</span> to generate real AI images (
                  <span className="font-mono-tech text-zinc-300">Nano Banana 2.1</span>) and video clips (
                  <span className="font-mono-tech text-zinc-300">Omni 1.2 Flash</span>) instead of local placeholders.
                </span>
              </div>
              <button
                type="button"
                onClick={() => setShowProvidersModal(true)}
                className="btn-primary rounded-lg px-3 py-1.5 text-[11px] shrink-0"
              >
                Connect Gemini API Key
              </button>
            </div>
          )}

        {campaign.activeStage >= 2 && campaign.activeStage <= 7 && (
          <ReferenceRibbon campaign={campaign} onJumpStage={setStage} />
        )}

        {campaign.activeStage === 1 && (
          <Step1ProductAssets
            campaign={campaign}
            onUpdate={setCampaign}
            onNext={() => setStage(2)}
            onError={setErrorMsg}
          />
        )}

        {campaign.activeStage === 2 && (
          <Step2BrandIdentity
            campaign={campaign}
            brandKits={brandKits}
            onRefreshKits={loadBrandKits}
            pdfSummary={pdfSummary}
            onPdfExtracted={handlePdfExtracted}
            onUpdate={setCampaign}
            onBack={() => setStage(1)}
            onNext={() => setStage(3)}
            onError={setErrorMsg}
          />
        )}

        {campaign.activeStage === 3 && (
          <Step4DirectorSpecs
            campaign={campaign}
            onUpdate={setCampaign}
            onBack={() => setStage(2)}
            onNext={() => setStage(4)}
            onOpenSkills={() => setShowSkillsModal(true)}
            onError={setErrorMsg}
          />
        )}

        {campaign.activeStage === 4 && (
          <Step5WorldAssets
            campaign={campaign}
            onUpdate={setCampaign}
            onBack={() => setStage(3)}
            onNext={() => setStage(5)}
            onError={setErrorMsg}
          />
        )}

        {campaign.activeStage === 5 && (
          <Step6Storyboard
            campaign={campaign}
            onUpdate={setCampaign}
            onBack={() => setStage(4)}
            onNext={() => setStage(6)}
            onError={setErrorMsg}
          />
        )}

        {campaign.activeStage === 6 && (
          <Step6VideoRender
            campaign={campaign}
            executionMode={executionMode}
            onUpdate={setCampaign}
            onBack={() => setStage(5)}
            onNext={() => setStage(7)}
            onChangeVoice={() => setStage(4)}
            onError={setErrorMsg}
          />
        )}

        {campaign.activeStage === 7 && (
          <Step7FinalCut
            campaign={campaign}
            executionMode={executionMode}
            onUpdate={setCampaign}
            onBack={() => setStage(6)}
            onNext={() => setStage(8)}
            onChangeVoice={() => setStage(4)}
            onError={setErrorMsg}
          />
        )}

        {campaign.activeStage === 8 && (
          <Step7VlmAudit
            campaign={campaign}
            onUpdate={setCampaign}
            onBack={() => setStage(7)}
            onJumpToRender={() => setStage(6)}
            onError={setErrorMsg}
          />
        )}
      </main>

      <ProviderSettingsModal
        open={showProvidersModal}
        onClose={() => setShowProvidersModal(false)}
        onUpdated={(res) => {
          setExecutionMode(res.executionMode);
          setGcpProject(res.gcpProject || null);
        }}
      />

      <SkillsDrawerModal
        open={showSkillsModal}
        adFormat={campaign.adFormat}
        activeSkills={campaign.activeSkills}
        onToggleSkill={handleToggleSkill}
        onSelectAdFormat={handleSelectAdFormat}
        onClose={() => setShowSkillsModal(false)}
      />

      {showDocsModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 backdrop-blur-md p-4">
          <div className="w-full max-w-lg rounded-2xl border border-white/10 bg-[#111114] p-6 shadow-2xl space-y-4">
            <div className="flex items-center justify-between border-b border-white/[0.07] pb-3">
              <h3 className="font-display text-sm font-semibold text-white">8-Stage Commercial Pipeline</h3>
              <button
                type="button"
                onClick={() => setShowDocsModal(false)}
                className="rounded-lg p-1 text-zinc-500 hover:bg-white/[0.06] hover:text-zinc-200"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <ol className="space-y-2 text-xs text-zinc-400 leading-relaxed list-decimal pl-4">
              <li><span className="text-zinc-200 font-medium">Product</span> — Upload 2D photos or capture a 6-angle 3D turntable pack (supports .GLB/.GLTF).</li>
              <li><span className="text-zinc-200 font-medium">Brand</span> — Upload a Brand PDF or set your name, colors, logo, tone, guardrails, and locked single narrator voice.</li>
              <li><span className="text-zinc-200 font-medium">Script</span> — Start from a single Director idea to write or paste a screenplay automatically split into scenes.</li>
              <li><span className="text-zinc-200 font-medium">Assets</span> — Autofill supporting Characters, 2×2 Locations, and isolated Props styled to your brand.</li>
              <li><span className="text-zinc-200 font-medium">Storyboard</span> — Autofill beat-by-beat visual storyboard frames uniting story, supporting assets, and your Hero Product.</li>
              <li><span className="text-zinc-200 font-medium">Video Clips</span> — Render each clip via Omni 1.2 Flash R2V with Storyboard + Hero Product ingredients.</li>
              <li><span className="text-zinc-200 font-medium">Final Cut</span> — Arrange clips on the timeline, mix your single-voice narration &amp; transitions, and stitch the Master Commercial.</li>
              <li><span className="text-zinc-200 font-medium">Audit</span> — Inspect actual rendered keyframes for CIELAB color fidelity &amp; Gemini 4 compliance.</li>
            </ol>
            <button
              type="button"
              onClick={() => setShowDocsModal(false)}
              className="btn-primary w-full rounded-lg py-2 text-xs"
            >
              Done
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
