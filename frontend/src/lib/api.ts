import type {
  AudioClipPlanItem,
  AuditReport,
  BrandedProductExample,
  BrandKit,
  BrandMusicConfig,
  BrandPalette,
  BrandVoiceConfig,
  MediaAsset,
  MusicPreset,
  PaletteAnalysis,
  PromptLintResult,
  ProviderSettingsResponse,
  SkillsCatalogResponse,
  StoryboardFrame,
  StoryboardShot,
  StyleGuidelines,
  VoicePreset,
  WorldAsset,
  WorldAssetCategory,
} from '../types';

async function apiRequest<T>(path: string, init?: RequestInit): Promise<T> {
  const res = await fetch(path, init);
  if (!res.ok) {
    let message = `Request failed (${res.status})`;
    try {
      const errBody = await res.json();
      if (typeof errBody?.detail === 'string') {
        message = errBody.detail;
      }
    } catch {
      // Ignore JSON parse error on non-JSON error responses
    }
    throw new Error(message);
  }
  return res.json() as Promise<T>;
}

export const api = {
  health: () =>
    apiRequest<{
      status: string;
      geminiConfigured: boolean;
      executionMode: 'live_gemini' | 'studio_preview';
      authMode?: 'gcp_vertex' | 'gemini_api_key' | 'studio_preview';
      gcpProject?: string | null;
      gcpLocation?: string | null;
      models: Record<string, string>;
    }>('/api/health'),

  getProviderSettings: () => apiRequest<ProviderSettingsResponse>('/api/settings/providers'),

  updateProviderSettings: (updates: Record<string, string | null>) =>
    apiRequest<ProviderSettingsResponse>('/api/settings/providers', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(updates),
    }),

  testGeminiConnection: () =>
    apiRequest<{ ok: boolean; configured: boolean; message: string; reply?: string }>(
      '/api/settings/test-gemini',
      { method: 'POST' }
    ),

  uploadMedia: async (file: File, category: 'hero' | 'angle' | 'logo' | 'model3d' | 'music'): Promise<MediaAsset> => {
    const fd = new FormData();
    fd.append('file', file);
    fd.append('category', category);
    return apiRequest<MediaAsset>('/api/media/upload', { method: 'POST', body: fd });
  },

  uploadSnapshot: (dataUrl: string, filename: string, category: 'hero' | 'angle' | 'snapshot' = 'angle') =>
    apiRequest<MediaAsset>('/api/media/snapshot', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ dataUrl, filename, category }),
    }),

  uploadRenderVideo: async (blob: Blob, label: string): Promise<MediaAsset> => {
    const ext = blob.type.includes('mp4') ? 'mp4' : 'webm';
    const file = new File([blob], `${label}.${ext}`, { type: blob.type || 'video/webm' });
    const fd = new FormData();
    fd.append('file', file);
    fd.append('label', label);
    return apiRequest<MediaAsset>('/api/media/upload-render', { method: 'POST', body: fd });
  },

  extractPalette: (assetId: string) =>
    apiRequest<{
      extracted: {
        primaryHex: string;
        secondaryHex: string;
        accentHex: string;
        neutralDarkHex: string;
        neutralLightHex: string;
        swatches: string[];
      };
      analysis: PaletteAnalysis;
    }>(`/api/palette/extract/${assetId}`, { method: 'POST' }),

  extractBrandGuidePdf: async (file: File) => {
    const fd = new FormData();
    fd.append('file', file);
    return apiRequest<{
      mode: string;
      engine: string;
      pageCount: number;
      fieldsExtracted: number;
      palette: Partial<BrandPalette>;
      guidelines: Partial<StyleGuidelines>;
      extractedSwatches: string[];
      detectedFonts: string[];
      analysis: PaletteAnalysis;
    }>('/api/brand-guide/extract-pdf', { method: 'POST', body: fd });
  },

  analyzePalette: (palette: BrandPalette) =>
    apiRequest<PaletteAnalysis>('/api/palette/analyze', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        primaryHex: palette.primaryHex,
        secondaryHex: palette.secondaryHex,
        accentHex: palette.accentHex,
        neutralDarkHex: palette.neutralDarkHex,
        neutralLightHex: palette.neutralLightHex,
      }),
    }),

  listBrandKits: () => apiRequest<{ kits: BrandKit[] }>('/api/brand-kits'),

  saveBrandKit: (name: string, palette: BrandPalette, guidelines: StyleGuidelines, id?: string) =>
    apiRequest<{ kit: BrandKit }>('/api/brand-kits', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ id: id || null, name, palette, guidelines }),
    }),

  deleteBrandKit: (id: string) =>
    apiRequest<{ deleted: boolean }>(`/api/brand-kits/${id}`, { method: 'DELETE' }),

  saveCampaign: (id: string | null, name: string, state: unknown) =>
    apiRequest<{ id: string; name: string; updatedAt: number }>('/api/campaigns', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ id, name, state }),
    }),

  draftGuidelines: (brief: string, heroAssetId: string | null, palette: BrandPalette) =>
    apiRequest<{ mode: string; guidelines: StyleGuidelines }>('/api/guidelines/draft', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ brief, heroAssetId, palette }),
    }),

  generateDirectorScript: (payload: {
    idea: string;
    sceneCount: number;
    durationPerScene: number;
    aspectRatio: '16:9' | '9:16';
    heroAssetId: string | null;
    productAngleIds: string[];
    brandPalette: BrandPalette;
    styleGuidelines: StyleGuidelines;
    reasoningModel: string;
    adFormat?: string;
    activeSkills?: string[];
  }) =>
    apiRequest<{
      mode: string;
      model: string;
      title: string;
      scriptText: string;
      shots: StoryboardShot[];
    }>('/api/director/script', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    }),

  parseDirectorScript: (payload: {
    scriptText: string;
    durationPerScene: number;
    productAngleIds: string[];
    brandPalette: BrandPalette;
  }) =>
    apiRequest<{
      title: string;
      shots: StoryboardShot[];
    }>('/api/director/parse-script', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    }),

  choreographShots: (payload: {
    campaignConcept: string;
    numberOfClips: number;
    targetDurationSeconds: number;
    brandPalette: BrandPalette;
    styleGuidelines: StyleGuidelines;
    productAngleIds: string[];
  }) =>
    apiRequest<{ mode: string; shots: StoryboardShot[] }>('/api/storyboard/choreograph', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    }),

  extractWorldAssets: (payload: {
    scriptText: string;
    category: 'all' | WorldAssetCategory;
    visualStyle: string;
    brandPalette: BrandPalette;
    styleGuidelines: StyleGuidelines;
    adFormat?: string;
    activeSkills?: string[];
  }) =>
    apiRequest<{
      mode: string;
      model: string;
      assets: WorldAsset[];
    }>('/api/assets/extract-from-script', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    }),

  generateWorldAssetImage: (payload: {
    asset: WorldAsset;
    visualStyle: string;
    brandPalette: BrandPalette;
    styleGuidelines: StyleGuidelines;
    adFormat?: string;
    activeSkills?: string[];
  }) =>
    apiRequest<{
      mode: string;
      model: string;
      asset: MediaAsset;
    }>('/api/assets/generate', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    }),

  planSceneStoryboard: (payload: {
    shot: StoryboardShot;
    frameCount: number;
    visualStyle: string;
    heroAssetId: string | null;
    worldAssets: WorldAsset[];
    brandPalette: BrandPalette;
    styleGuidelines: StyleGuidelines;
    generationMode: string;
    reasoningModel: string;
    adFormat?: string;
    activeSkills?: string[];
  }) =>
    apiRequest<{
      mode: string;
      model: string;
      frames: StoryboardFrame[];
      scenePrompt: string;
      lint: PromptLintResult;
    }>('/api/storyboard/plan-scene', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    }),

  renderStoryboardFrame: (payload: {
    sceneHeading: string;
    frame: StoryboardFrame;
    visualStyle: string;
    aspectRatio: '16:9' | '9:16';
    heroAssetId: string | null;
    worldAssets: WorldAsset[];
    brandPalette: BrandPalette;
    styleGuidelines: StyleGuidelines;
    adFormat?: string;
    activeSkills?: string[];
  }) =>
    apiRequest<{
      mode: string;
      model: string;
      asset: MediaAsset;
    }>('/api/storyboard/render-frame', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    }),

  synthesizePrompts: (payload: {
    heroAssetId: string;
    productAngleIds: string[];
    worldAssets: WorldAsset[];
    brandPalette: BrandPalette;
    styleGuidelines: StyleGuidelines;
    campaignConcept: string;
    generationMode: string;
    aspectRatio: '16:9' | '9:16';
    shots: StoryboardShot[];
    reasoningModel: string;
    adFormat?: string;
    activeSkills?: string[];
  }) =>
    apiRequest<{
      mode: string;
      model: string;
      results: Array<{ shotId: string; prompt: string; lint: PromptLintResult }>;
    }>('/api/prompts/synthesize', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    }),

  lintPrompt: (prompt: string, primaryHex: string, hasAngles: boolean) =>
    apiRequest<PromptLintResult>('/api/prompts/lint', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ prompt, primaryHex, hasAngles }),
    }),

  generatePreviz: (payload: {
    heroAssetId: string;
    angleAssetIds: string[];
    shot: StoryboardShot;
    brandPalette: BrandPalette;
    aspectRatio: '16:9' | '9:16';
  }) =>
    apiRequest<{ mode: string; model: string; asset: MediaAsset }>('/api/previz/keyframe', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    }),

  autoMotionPrompt: (payload: {
    sceneHeading: string;
    scriptAction: string;
    dialogue: string;
    frame: StoryboardFrame;
    brandPalette: BrandPalette;
    styleGuidelines: StyleGuidelines;
    generationMode: string;
    includeHeroProduct: boolean;
    worldAssets: WorldAsset[];
    durationSeconds?: number;
    angleCount?: number;
    musicTitle?: string | null;
    adFormat?: string;
    activeSkills?: string[];
  }) =>
    apiRequest<{ mode: string; prompt: string }>('/api/prompts/frame-motion', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    }),

  renderShot: (payload: {
    heroAssetId: string | null;
    storyboardFrameAssetId?: string | null;
    includeHeroProduct?: boolean;
    angleAssetIds: string[];
    worldAssetRefs: WorldAsset[];
    shot: StoryboardShot;
    brandPalette: BrandPalette;
    styleGuidelines?: StyleGuidelines;
    brandVoice?: BrandVoiceConfig;
    musicTitle?: string | null;
    adFormat?: string;
    activeSkills?: string[];
    aspectRatio: '16:9' | '9:16';
    resolution: string;
    generationMode: string;
    provider: string;
    videoModel: string;
  }) =>
    apiRequest<{
      mode: 'live_gemini' | 'live_external' | 'studio_preview';
      provider: string;
      model: string;
      shotId: string;
      interactionId?: string;
      referenceCount?: number;
      asset?: MediaAsset;
      recipe?: StudioPreviewRecipe;
    }>('/api/render/shot', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    }),

  refineOrExtendShot: (payload: {
    previousInteractionId: string;
    instruction: string;
    action: 'edit' | 'extend';
    durationSeconds: number;
    aspectRatio: '16:9' | '9:16';
    resolution: string;
    referenceAssetIds: string[];
  }) =>
    apiRequest<{
      mode: string;
      action: string;
      interactionId: string;
      asset: MediaAsset;
    }>('/api/render/refine', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    }),

  listSkills: () => apiRequest<SkillsCatalogResponse>('/api/skills'),

  listProductExamples: () =>
    apiRequest<{ examples: BrandedProductExample[] }>('/api/examples/products'),

  selectProductExample: (exampleId: string) =>
    apiRequest<{
      example: BrandedProductExample;
      heroAsset: MediaAsset;
      model3dAsset: MediaAsset | null;
    }>(`/api/examples/products/${encodeURIComponent(exampleId)}/select`, {
      method: 'POST',
    }),

  listVoicePresets: () => apiRequest<{ presets: VoicePreset[] }>('/api/voice/presets'),

  listMusicPresets: () => apiRequest<{ presets: MusicPreset[] }>('/api/audio/music/presets'),

  generateMusic: (payload: {
    presetId: string;
    title?: string;
    genre?: string;
    mood?: string;
    bpm?: number;
    instruments?: string;
    prompt?: string;
    durationSeconds?: number;
    brandName?: string;
  }) =>
    apiRequest<{
      mode: 'live_lyria' | 'studio_synth';
      model: string;
      fallbackNote?: string | null;
      music: BrandMusicConfig;
      asset: MediaAsset;
    }>('/api/audio/music/generate', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    }),

  directAudio: (payload: {
    campaignConcept: string;
    scriptText: string;
    visualStyle: string;
    brandPalette: BrandPalette;
    styleGuidelines: StyleGuidelines;
    shots: StoryboardShot[];
    generateMusicTrack?: boolean;
    adFormat?: string;
    activeSkills?: string[];
  }) =>
    apiRequest<{
      mode: string;
      model: string;
      brandVoice: BrandVoiceConfig;
      voiceRationale: string;
      brandMusic: BrandMusicConfig;
      musicRationale: string;
      musicGenerationMode: string;
      musicModel?: string | null;
      musicFallbackNote?: string | null;
      musicAsset: MediaAsset | null;
      clipPlan: AudioClipPlanItem[];
    }>('/api/audio/direct', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    }),

  synthesizeVoice: (payload: {
    text: string;
    voiceId: string;
    voiceStyle?: string;
    brandName?: string;
    label?: string;
  }) =>
    apiRequest<{
      mode: 'live_gemini_tts' | 'browser_speech_preview';
      model: string;
      voiceId: string;
      voiceName: string;
      voiceStyle: string;
      text: string;
      voiceProfile: {
        genderHint: 'female' | 'male';
        speechRate: number;
        speechPitch: number;
      };
      asset: MediaAsset | null;
    }>('/api/voice/synthesize', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    }),

  runAudit: (payload: {
    heroAssetId: string;
    productAngleIds: string[];
    brandPalette: BrandPalette;
    styleGuidelines: StyleGuidelines;
    shots: StoryboardShot[];
    extractedFrames: Array<{
      shotId: string;
      shotTitle: string;
      timestampSeconds: number;
      dataUrl: string;
    }>;
    reasoningModel: string;
  }) =>
    apiRequest<AuditReport>('/api/audit/run', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    }),
};

export interface StudioPreviewRecipe {
  heroUrl: string;
  angleUrls: string[];
  cameraTrajectory: string;
  lightingSetup: string;
  durationSeconds: number;
  aspectRatio: '16:9' | '9:16';
  primaryHex: string;
  secondaryHex: string;
  accentHex: string;
  neutralDarkHex: string;
  shotTitle: string;
  shotIndex: number;
}
