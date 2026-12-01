export interface MediaAsset {
  id: string;
  category: string;
  originalName: string;
  mimeType: string;
  sizeBytes: number;
  width?: number | null;
  height?: number | null;
  url: string;
  angleLabel?: string;
}

export interface BrandPalette {
  primaryHex: string;
  secondaryHex: string;
  accentHex: string;
  neutralDarkHex: string;
  neutralLightHex: string;
  primaryFont: string;
  secondaryFont: string;
  fallbackFont: string;
  logoAssetId: string | null;
  logoUrl?: string | null;
  logoClearSpaceRule: string;
  imageryStyleGuide: string;
}

export type VoiceConsistencyMode = 'dedicated_vo' | 'embedded_audio';

export interface BrandVoiceConfig {
  voiceId: string;
  voiceName: string;
  voiceLabel: string;
  voiceStyle: string;
  voiceMode: VoiceConsistencyMode;
}

export interface VoicePreset {
  id: string;
  name: string;
  label: string;
  description: string;
  defaultStyle: string;
  genderHint: 'female' | 'male';
  speechRate: number;
  speechPitch: number;
}

export type MusicCue = 'duck' | 'swell' | 'build' | 'resolve';

export interface MusicPreset {
  id: string;
  title: string;
  genre: string;
  mood: string;
  bpm: number;
  instruments: string;
  defaultPrompt: string;
  defaultBaseVolume: number;
  defaultDuckedVolume: number;
}

export interface BrandMusicConfig {
  enabled: boolean;
  presetId: string;
  title: string;
  genre: string;
  mood: string;
  bpm: number;
  instruments: string;
  prompt: string;
  source: 'lyria' | 'studio_synth' | 'uploaded';
  audioAssetId: string | null;
  audioUrl: string | null;
  autoDuck: boolean;
  baseVolume: number;
  duckedVolume: number;
  attackMs: number;
  releaseMs: number;
}

export interface AudioClipPlanItem {
  shotId: string;
  frameId: string | null;
  clipNumber: number;
  clipTitle: string;
  voiceoverText: string;
  musicCue: MusicCue;
  musicLevelHint: number;
  directorNote: string;
}

export interface AudioDirectorSummary {
  mode: string;
  model: string;
  voiceRationale: string;
  musicRationale: string;
  updatedAt: number;
}

export interface StyleGuidelines {
  brandName: string;
  tagline: string;
  brandStory: string;
  brandValues: string;
  targetAudience: string;
  voiceAndTone: string;
  brandVoice: BrandVoiceConfig;
  formattingRules: string;
  wcagMinContrast: string;
  coexistenceRules: string;
  unacceptableUses: string;
}

export interface BrandKit {
  id: string;
  name: string;
  palette: BrandPalette;
  guidelines: StyleGuidelines;
  updatedAt: number;
}

export interface PromptLintCheck {
  id: string;
  label: string;
  passed: boolean;
  detail: string;
}

export interface PromptLintResult {
  score: number;
  wordCount: number;
  checks: PromptLintCheck[];
}

export type WorldAssetCategory = 'character' | 'location' | 'prop';

export interface WorldAsset {
  id: string;
  category: WorldAssetCategory;
  name: string;
  description: string;
  sceneIndices: number[];
  imageAssetId?: string | null;
  imageUrl?: string | null;
}

export interface StoryboardFrame {
  id: string;
  index: number;
  title: string;
  visualPrompt: string;
  videoMotionPrompt?: string;
  voiceoverText?: string;
  voiceoverAssetId?: string | null;
  voiceoverUrl?: string | null;
  musicCue?: MusicCue | null;
  musicLevelHint?: number | null;
  audioDirectorNote?: string | null;
  cameraAngle: string;
  featuresHeroProduct: boolean;
  worldAssetIds: string[];
  imageAssetId?: string | null;
  imageUrl?: string | null;
  renderedVideoAssetId?: string | null;
  renderedVideoUrl?: string | null;
  interactionId?: string | null;
  renderMode?: string | null;
}

export interface StoryboardShot {
  id: string;
  index: number;
  title: string;
  role: string;
  sceneHeading?: string;
  scriptAction?: string;
  dialogue?: string;
  voiceoverAssetId?: string | null;
  voiceoverUrl?: string | null;
  musicCue?: MusicCue | null;
  musicLevelHint?: number | null;
  audioDirectorNote?: string | null;
  cameraTrajectory: string;
  backgroundScene: string;
  lightingSetup: string;
  audioCue: string;
  durationSeconds: number;
  frameCount?: number;
  frames?: StoryboardFrame[];
  assignedAngleIds: string[];
  assignedWorldAssetIds?: string[];
  prompt: string;
  lint?: PromptLintResult | null;
  previewImageAssetId?: string | null;
  previewImageUrl?: string | null;
  renderedVideoAssetId?: string | null;
  renderedVideoUrl?: string | null;
  interactionId?: string | null;
  renderMode?: string | null;
}

export type GenerationMode = 'r2v' | 'i2v_first_frame' | 'i2v_loop';
export type VideoProvider = 'gemini_omni' | 'runway' | 'luma' | 'kling' | 'custom_rest';
export type TransitionStyle = 'crossfade' | 'cut' | 'dip_black';
export type AudioMixMode = 'vo_music_ambience' | 'vo_and_music' | 'vo_plus_ambience' | 'vo_only' | 'clip_audio_only';

export interface ColorProfile {
  hex: string;
  rgb: string;
  cmyk: string;
  pantone: string;
}

export interface ContrastPair {
  label: string;
  foreground: string;
  background: string;
  ratio: number;
  grade: 'AAA' | 'AA' | 'AA Large' | 'FAIL';
  passesAA: boolean;
}

export interface PaletteAnalysis {
  profiles: Record<'primary' | 'secondary' | 'accent' | 'neutralDark' | 'neutralLight', ColorProfile>;
  contrastMatrix: ContrastPair[];
}

export interface ShotAuditResult {
  shotId: string;
  shotTitle: string;
  status: 'APPROVED' | 'NEEDS_REVISION' | 'FLAGGED';
  score: number;
  framesInspected: number;
  framePreviews: Array<{ timestampSeconds: number; url: string }>;
  findings: string;
  issues: string[];
  remediationEditInstruction: string;
}

export interface AuditReport {
  mode: string;
  auditorEngine: string;
  status: 'APPROVED' | 'NEEDS_REVISION' | 'FLAGGED';
  overallScore: number;
  motionArtifactsDetected: boolean;
  subscores: {
    productGeometry: number;
    brandPalette: number;
    lightingAtmosphere: number;
    logoTypography: number;
    guardrailCompliance: number;
  };
  quantitativeMetrics: {
    frames_analyzed: number;
    avg_palette_delta_e: number;
    palette_alignment_score: number;
    temporal_stability_score: number;
    hero_tonal_match_score: number;
    dominant_frame_hexes: string[];
  };
  executiveSummary: string;
  shotAudits: ShotAuditResult[];
}

export interface ProviderStatusEntry {
  configured: boolean;
  source: 'environment' | 'local_vault' | 'unset';
  masked: string;
}

export interface ProviderSettingsResponse {
  executionMode: 'live_gemini' | 'studio_preview';
  authMode?: 'gcp_vertex' | 'gemini_api_key' | 'studio_preview';
  gcpProject?: string | null;
  gcpLocation?: string | null;
  adcAvailable?: boolean;
  providers: Record<string, ProviderStatusEntry>;
}

export interface BrandedProductExample {
  id: string;
  brand: string;
  name: string;
  category: string;
  tagline: string;
  summary: string;
  has3dModel: boolean;
  sourceLabel: string;
  imageUrl: string;
  modelUrl: string | null;
  campaignConcept: string;
  preset: {
    palette: Partial<BrandPalette>;
    guidelines: Partial<StyleGuidelines>;
  };
}

export interface CoreSkillItem {
  id: string;
  name: string;
  stages: string[];
  models: string[];
  sourceFiles: string[];
  skillFile?: string;
  whenToUse?: string;
  adaptation: string;
  summary: string;
}

export interface AdFormatItem {
  id: string;
  name: string;
  badge: string;
  sourceSkill: string;
  skillFile?: string;
  whenToUse?: string;
  description: string;
  recommendedTransition: TransitionStyle;
  recommendedMusicPreset: string;
  cutCraftHint: string;
}

export interface SpecialistSkillItem {
  id: string;
  name: string;
  category: string;
  stages: string[];
  sourceFile: string;
  skillFile?: string;
  whenToUse?: string;
  description: string;
}

export interface SkillsCatalogResponse {
  coreSkills: CoreSkillItem[];
  adFormats: AdFormatItem[];
  specialistSkills: SpecialistSkillItem[];
}

export interface CampaignState {
  campaignId: string | null;
  campaignName: string;
  activeStage: number;
  selectedExampleId?: string | null;
  adFormat: string;
  activeSkills: string[];
  heroAsset: MediaAsset | null;
  model3dAsset: MediaAsset | null;
  productAngles: MediaAsset[];
  brandPalette: BrandPalette;
  styleGuidelines: StyleGuidelines;
  brandMusic: BrandMusicConfig;
  audioDirector?: AudioDirectorSummary | null;
  campaignConcept: string;
  scriptTitle: string;
  scriptText: string;
  visualStyle: string;
  worldAssets: WorldAsset[];
  aspectRatio: '16:9' | '9:16';
  resolution: '360p' | '720p' | '1080p' | '4k';
  generationMode: GenerationMode;
  provider: VideoProvider;
  videoModel: string;
  reasoningModel: 'gemini-4-hydrogen' | 'gemini-4-neon' | 'gemini-4-argon';
  numberOfClips: number;
  targetDurationSeconds: number;
  transitionStyle: TransitionStyle;
  transitionDurationSec: number;
  includeEndCard: boolean;
  endCardDurationSec: number;
  audioMixMode: AudioMixMode;
  shots: StoryboardShot[];
  masterVideoAsset: MediaAsset | null;
  auditReport: AuditReport | null;
}
