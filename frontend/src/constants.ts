import type {
  BrandMusicConfig,
  BrandPalette,
  BrandVoiceConfig,
  CampaignState,
  MusicPreset,
  StoryboardShot,
  StyleGuidelines,
  VoicePreset,
} from './types';

export const BRAND_VOICE_PRESETS: VoicePreset[] = [
  {
    id: 'Kore',
    name: 'Kore',
    label: 'Firm & Editorial',
    description: 'Poised, warm, luxury commercial narration with composed authority.',
    defaultStyle: 'Warm, poised, cinema-grade commercial narration with measured pacing',
    genderHint: 'female',
    speechRate: 0.94,
    speechPitch: 1.0,
  },
  {
    id: 'Aoede',
    name: 'Aoede',
    label: 'Warm & Storyteller',
    description: 'Breezy, expressive storytelling voice ideal for heartfelt & lifestyle films.',
    defaultStyle: 'Warm, luminous, gentle storyteller cadence with natural intimacy',
    genderHint: 'female',
    speechRate: 0.96,
    speechPitch: 1.06,
  },
  {
    id: 'Fenrir',
    name: 'Fenrir',
    label: 'Deep & Cinematic',
    description: 'Resonant, bold baritone suited for flagship reveals and dramatic hooks.',
    defaultStyle: 'Deep, commanding, resonant cinematic voiceover with quiet gravitas',
    genderHint: 'male',
    speechRate: 0.91,
    speechPitch: 0.84,
  },
  {
    id: 'Charon',
    name: 'Charon',
    label: 'Calm & Technical',
    description: 'Crisp, informative precision for industrial design and hardware launches.',
    defaultStyle: 'Crisp, calm, informative studio narration with clean articulation',
    genderHint: 'male',
    speechRate: 0.98,
    speechPitch: 0.92,
  },
  {
    id: 'Leda',
    name: 'Leda',
    label: 'Youthful & Bright',
    description: 'Fresh, articulate, approachable delivery for modern consumer campaigns.',
    defaultStyle: 'Fresh, bright, effortless modern commercial read',
    genderHint: 'female',
    speechRate: 1.02,
    speechPitch: 1.08,
  },
  {
    id: 'Puck',
    name: 'Puck',
    label: 'Upbeat & Playful',
    description: 'Charming, energetic, whimsical tone for animated and family stories.',
    defaultStyle: 'Warm, playful, lively storybook narration with gentle sparkle',
    genderHint: 'male',
    speechRate: 1.04,
    speechPitch: 1.05,
  },
];

export const DEFAULT_BRAND_VOICE: BrandVoiceConfig = {
  voiceId: 'Kore',
  voiceName: 'Kore',
  voiceLabel: 'Firm & Editorial',
  voiceStyle: 'Warm, poised, cinema-grade commercial narration with measured pacing',
  voiceMode: 'dedicated_vo',
};

export const VOICE_REMIX_CHIPS: Array<{ label: string; modifier: string }> = [
  { label: '+ Warmer', modifier: 'warmer and more intimate tone' },
  { label: '+ Slower & deeper', modifier: 'slower measured pacing with deeper resonance' },
  { label: '+ Crisper keynote', modifier: 'crisp, clean minimalist keynote articulation' },
  { label: '+ More energetic', modifier: 'higher upbeat momentum and brighter cadence' },
  { label: '+ Soft whisper-close', modifier: 'soft close-mic velvet luxury delivery' },
];

export const MUSIC_PRESETS: MusicPreset[] = [
  {
    id: 'luxury_minimal',
    title: 'Obsidian Minimal',
    genre: 'Minimalist Luxury Score',
    mood: 'Poised, sculptural, warm restraint',
    bpm: 86,
    instruments: 'Felt piano, warm sustained cello, deep sub-bass pad, subtle shimmer',
    defaultPrompt:
      'Minimalist luxury commercial score with intimate felt piano, warm sustained cello pad, subtle architectural shimmer, calm poised motion, strictly instrumental, no vocals.',
    defaultBaseVolume: 0.6,
    defaultDuckedVolume: 0.17,
  },
  {
    id: 'tech_keynote',
    title: 'Titanium Pulse',
    genre: 'Precision Electronic',
    mood: 'Crisp, modern, architectural clarity',
    bpm: 108,
    instruments: 'Muted analog synth plucks, glass Rhodes pad, clean sub pulse, airy shimmer',
    defaultPrompt:
      'Sleek modern technology product keynote score, crisp muted analog synth plucks, clean architectural sub pulse, luminous glass pad, confident precision, strictly instrumental, no vocals.',
    defaultBaseVolume: 0.58,
    defaultDuckedVolume: 0.16,
  },
  {
    id: 'kinetic_athletic',
    title: 'Momentum Drive',
    genre: 'Kinetic Hybrid Beat',
    mood: 'Driven, bold, energetic forward propulsion',
    bpm: 124,
    instruments: 'Punchy deep sub-kick pulse, rhythmic muted synth bass, rising wide stabs',
    defaultPrompt:
      'High-energy athletic commercial score, driving rhythmic bass pulse, crisp percussion groove, uplifting wide modern synth chords, unstoppable momentum, strictly instrumental, no vocals.',
    defaultBaseVolume: 0.64,
    defaultDuckedVolume: 0.18,
  },
  {
    id: 'warm_editorial',
    title: 'Golden Hour Acoustic',
    genre: 'Warm Editorial Acoustic',
    mood: 'Sun-drenched, authentic, inviting warmth',
    bpm: 96,
    instruments: 'Fingerpicked warm acoustic harmonics, soft electric piano, organic warm bass',
    defaultPrompt:
      'Warm sunlit editorial commercial music, gentle acoustic guitar plucks, mellow Rhodes chords, organic warm bass glow, authentic human feel, strictly instrumental, no vocals.',
    defaultBaseVolume: 0.62,
    defaultDuckedVolume: 0.18,
  },
  {
    id: 'cinematic_epic',
    title: 'Horizon Swell',
    genre: 'Cinematic Orchestral',
    mood: 'Awe-inspiring, resonant, flagship grandeur',
    bpm: 92,
    instruments: 'Wide lush string ensemble, deep brass horn swell, resonant cinematic sub-pulse',
    defaultPrompt:
      'Cinematic flagship launch trailer score, sweeping orchestral strings, resonant warm horn swells, deep controlled sub-bass pulse building to an iconic reveal, strictly instrumental, no vocals.',
    defaultBaseVolume: 0.65,
    defaultDuckedVolume: 0.16,
  },
  {
    id: 'playful_spark',
    title: 'Bright Pop Spark',
    genre: 'Upbeat Modern Pop',
    mood: 'Joyful, breezy, crisp playful sparkle',
    bpm: 116,
    instruments: 'Crisp marimba plucks, bouncy warm bass, bright electric keys, light snap rhythm',
    defaultPrompt:
      'Joyful upbeat commercial instrumental track, crisp marimba plucks, bright sunny chords, light modern snap groove, refreshing optimistic energy, strictly instrumental, no vocals.',
    defaultBaseVolume: 0.6,
    defaultDuckedVolume: 0.17,
  },
];

export const MUSIC_REMIX_CHIPS: Array<{ label: string; modifier: string; bpmDelta?: number }> = [
  { label: '+ More cinematic', modifier: 'wider sweeping cinema strings and grand dynamic lift' },
  { label: '+ Lighter & minimal', modifier: 'sparser airy minimal arrangement leaving extra space for voiceover' },
  { label: '+ Higher energy', modifier: 'tighter rhythmic forward drive and brighter energy', bpmDelta: 12 },
  { label: '+ Warmer acoustic', modifier: 'warmer organic acoustic textures and intimate studio reverb' },
  { label: '+ Deeper bass', modifier: 'deeper resonant sub-bass warmth and sleek low-end weight' },
  { label: '+ Slower pace', modifier: 'unhurried slower breathing tempo', bpmDelta: -12 },
];

export const DEFAULT_BRAND_MUSIC: BrandMusicConfig = {
  enabled: true,
  presetId: 'luxury_minimal',
  title: 'Obsidian Minimal',
  genre: 'Minimalist Luxury Score',
  mood: 'Poised, sculptural, warm restraint',
  bpm: 86,
  instruments: 'Felt piano, warm sustained cello, deep sub-bass pad, subtle shimmer',
  prompt:
    'Minimalist luxury commercial score with intimate felt piano, warm sustained cello pad, subtle architectural shimmer, calm poised motion, strictly instrumental, no vocals.',
  source: 'studio_synth',
  audioAssetId: null,
  audioUrl: null,
  autoDuck: true,
  baseVolume: 0.6,
  duckedVolume: 0.17,
  attackMs: 260,
  releaseMs: 520,
};

export const PRESET_CAMERAS = [
  'slow dolly zoom forward with subtle parallax sweep',
  'smooth 180-degree horizontal turntable orbit maintaining exact product silhouette',
  'micro push-in glide focusing tightly on surface textures and logo detail',
  'steady pedestal rise with gentle top-down tilt',
  'gentle lateral pan settling into symmetrical hero composition',
  'low-angle hero crane reveal tracking slowly across podium',
];

export const PRESET_ENVIRONMENTS = [
  'minimalist carved stone podium with soft sweeping studio lights',
  'sunlit honed marble plinth with organic slow-drifting architectural shadows',
  'architectural obsidian studio with subtle optical glass caustics',
  'warm velvet studio pedestal with elegant volumetric backlight halo',
  'sleek reflective dark water surface with gentle expanding concentric ripples',
  'travertine architectural gallery with soft morning sunbeams and fine dust motes',
];

export const PRESET_LIGHTING = [
  'cinematic studio light sweeps preserving brand color highlights',
  'dramatic high-contrast rim lighting with calibrated soft ambient fill',
  'warm golden-hour key light with clean specular reflections',
  'soft diffused softbox lighting maintaining strict color accuracy',
  'architectural chiaroscuro key light with subtle metallic edge gleam',
];

export const PRESET_PRIMARY_FONTS = [
  'Playfair Display',
  'Plus Jakarta Sans',
  'Space Grotesk',
  'Syne',
  'Bebas Neue',
];

export const PRESET_SECONDARY_FONTS = [
  'Inter',
  'Quicksand',
  'JetBrains Mono',
];

export const VOICE_TONE_PILLS = [
  'Sophisticated',
  'Minimalist',
  'Tactile',
  'Authoritative',
  'Warm & Editorial',
  'Kinetic & Precise',
  'Sustainable',
  'Quiet Luxury',
  'Clinically Proven',
  'Bold & Architectural',
];

export const VIDEO_PROVIDERS = [
  {
    id: 'gemini_omni' as const,
    name: 'Gemini Omni 1.2 Flash',
    badge: 'Native R2V • Up to 6 Ingredients',
    models: ['gemini-omni-1.2-flash'],
    description: 'Supports true multi-angle R2V, 3s-15s, 4K, native soundscapes, and turn-by-turn audit remediation edits.',
  },
  {
    id: 'runway' as const,
    name: 'Runway Gen-4',
    badge: 'External Adapter',
    models: ['gen4_turbo', 'gen4_aleph'],
    description: 'External commercial video provider (requires RUNWAY_API_KEY in Provider Settings).',
  },
  {
    id: 'luma' as const,
    name: 'Luma Ray 2',
    badge: 'External Adapter',
    models: ['ray-2', 'ray-flash-2'],
    description: 'External keyframe-interpolated video engine (requires LUMA_API_KEY).',
  },
  {
    id: 'kling' as const,
    name: 'Kling Cinema',
    badge: 'External Adapter',
    models: ['kling-v2-master'],
    description: 'External cinematic motion engine (requires KLING_API_KEY).',
  },
  {
    id: 'custom_rest' as const,
    name: 'Custom HTTPS Endpoint',
    badge: 'Bring Your Own Model',
    models: ['custom-r2v-v1'],
    description: 'Dispatches standard BrandCraft R2V JSON payload to your own HTTPS video inference endpoint.',
  },
];

export const DEFAULT_BRAND_PALETTE: BrandPalette = {
  primaryHex: '#C8A45D',
  secondaryHex: '#1F2937',
  accentHex: '#F59E0B',
  neutralDarkHex: '#0B0E14',
  neutralLightHex: '#F7F4EE',
  primaryFont: 'Playfair Display',
  secondaryFont: 'Inter',
  fallbackFont: 'Georgia, serif',
  logoAssetId: null,
  logoUrl: null,
  logoClearSpaceRule: 'Minimum 1.5x cap-height clear space around mark; monochrome reversed white on dark scenes.',
  imageryStyleGuide: 'Architectural chiaroscuro studio lighting, crisp specular highlights, tactile stone surfaces with subtle warm volumetric depth.',
};

export const DEFAULT_STYLE_GUIDELINES: StyleGuidelines = {
  brandName: 'Aurelia Atelier',
  tagline: 'Crafted in Permanence',
  brandStory: 'Pioneering sustainable luxury through precision material engineering and enduring sculptural silhouettes.',
  brandValues: 'Craftsmanship, Sustainability, Restraint, Timeless Permanence',
  targetAudience: 'Design-conscious luxury buyers and editorial tastemakers aged 28-55.',
  voiceAndTone: 'Sophisticated, calm, tactile, authoritative without pretension',
  brandVoice: DEFAULT_BRAND_VOICE,
  formattingRules: 'Title Case headlines, generous letter-spacing, zero emojis or exclamation marks.',
  wcagMinContrast: '4.5:1 AA minimum (7:1 AAA preferred for end-card headlines)',
  coexistenceRules: 'Use a 40% obsidian scrim overlay before placing wordmarks over textured photographic frames.',
  unacceptableUses: 'Never warp, melt, or alter product geometry; never apply neon drop-shadows, harsh color casts, Dutch tilts, or cluttered props.',
};

export function createDefaultShots(count: number, durationSeconds: number, angleIds: string[] = []): StoryboardShot[] {
  const templates = [
    {
      title: 'Hero Establishing Reveal',
      role: 'Establishing',
      camera: PRESET_CAMERAS[0],
      scene: PRESET_ENVIRONMENTS[0],
      lighting: PRESET_LIGHTING[0],
      audio: 'Warm minimalist sub-bass swell with crisp atmospheric shimmer, no dialogue',
    },
    {
      title: 'Material & Craft Macro Detail',
      role: 'Macro Detail',
      camera: PRESET_CAMERAS[2],
      scene: PRESET_ENVIRONMENTS[2],
      lighting: PRESET_LIGHTING[1],
      audio: 'Subtle tactile acoustic foley chime over quiet studio room tone, no dialogue',
    },
    {
      title: '3D Multi-Angle Sculptural Orbit',
      role: '360 Orbit',
      camera: PRESET_CAMERAS[1],
      scene: PRESET_ENVIRONMENTS[1],
      lighting: PRESET_LIGHTING[2],
      audio: 'Refined cinematic cello pulse rising gently, no dialogue',
    },
    {
      title: 'Atmospheric Editorial Sweep',
      role: 'Editorial Mood',
      camera: PRESET_CAMERAS[3],
      scene: PRESET_ENVIRONMENTS[4],
      lighting: PRESET_LIGHTING[3],
      audio: 'Airy ambient synth pad with delicate glass resonance, no dialogue',
    },
    {
      title: 'Signature Brand Hero Outro',
      role: 'Hero Lockup',
      camera: PRESET_CAMERAS[4],
      scene: PRESET_ENVIRONMENTS[3],
      lighting: PRESET_LIGHTING[4],
      audio: 'Confident resolving tonal chord fading cleanly to silence, no dialogue',
    },
  ];

  return Array.from({ length: count }, (_, i) => {
    const t = templates[i % templates.length];
    const assigned: string[] = [];
    if (angleIds.length > 0) {
      assigned.push(angleIds[i % angleIds.length]);
      if (angleIds.length > 1) {
        assigned.push(angleIds[(i + 1) % angleIds.length]);
      }
    }
    return {
      id: `shot_${i + 1}`,
      index: i + 1,
      title: t.title,
      role: t.role,
      cameraTrajectory: t.camera,
      backgroundScene: t.scene,
      lightingSetup: t.lighting,
      audioCue: t.audio,
      durationSeconds,
      assignedAngleIds: assigned,
      prompt: '',
      lint: null,
      previewImageAssetId: null,
      previewImageUrl: null,
      renderedVideoAssetId: null,
      renderedVideoUrl: null,
      interactionId: null,
      renderMode: null,
    };
  });
}

export const VISUAL_STYLES = [
  'Realistic',
  'Editorial Luxury',
  'Cinematic 35mm Film',
  'Stylized 3D Animation',
  'Minimalist Architectural',
];

export const AD_FORMAT_OPTIONS: Array<{
  id: string;
  name: string;
  badge: string;
  recommendedTransition: 'crossfade' | 'cut' | 'dip_black';
  recommendedMusicPreset: string;
  hint: string;
}> = [
  {
    id: 'tv_spot_luxury',
    name: 'Cinematic TV Spot',
    badge: 'Brand Film',
    recommendedTransition: 'crossfade',
    recommendedMusicPreset: 'luxury_minimal',
    hint: 'Atmospheric setup → tactile craft macro → hero lockup',
  },
  {
    id: 'beat_synced_ad',
    name: 'Beat-Synced Ad',
    badge: 'Music Cut',
    recommendedTransition: 'cut',
    recommendedMusicPreset: 'kinetic_athletic',
    hint: '0.5s hook → beat-locked craft hits → kinetic payoff',
  },
  {
    id: 'unboxing_reveal',
    name: 'Unboxing → Reveal',
    badge: 'Curiosity',
    recommendedTransition: 'crossfade',
    recommendedMusicPreset: 'tech_keynote',
    hint: 'Sealed silhouette → tactile reveal → sculptural hero',
  },
  {
    id: 'product_demo',
    name: 'Product Demo',
    badge: '3-Step Proof',
    recommendedTransition: 'cut',
    recommendedMusicPreset: 'tech_keynote',
    hint: 'Hook problem → isolated macro proofs → clean CTA',
  },
  {
    id: 'origin_craft',
    name: 'Origin & Craft',
    badge: 'Artisanal',
    recommendedTransition: 'dip_black',
    recommendedMusicPreset: 'warm_editorial',
    hint: 'Raw material macros → precision craft → timeless hero',
  },
  {
    id: 'social_ugc',
    name: 'UGC Social Hook',
    badge: '9:16 Native',
    recommendedTransition: 'cut',
    recommendedMusicPreset: 'playful_spark',
    hint: 'Instant scroll-stopper → creator proof → punchy finish',
  },
  {
    id: 'explainer_infographic',
    name: 'Explainer & Infographic',
    badge: 'How-It-Works',
    recommendedTransition: 'cut',
    recommendedMusicPreset: 'tech_keynote',
    hint: 'Persistent anchor → numbered proof beats → crisp payoff',
  },
  {
    id: 'app_ui_promo',
    name: 'App & UI Promo',
    badge: 'SaaS / Digital',
    recommendedTransition: 'cut',
    recommendedMusicPreset: 'kinetic_athletic',
    hint: 'Kick-locked UI/device transitions → sharp screen clarity',
  },
];

export const INITIAL_CAMPAIGN_STATE: CampaignState = {
  campaignId: null,
  campaignName: 'Autumn Signature Launch',
  activeStage: 1,
  adFormat: 'tv_spot_luxury',
  activeSkills: [],
  heroAsset: null,
  model3dAsset: null,
  productAngles: [],
  brandPalette: DEFAULT_BRAND_PALETTE,
  styleGuidelines: DEFAULT_STYLE_GUIDELINES,
  brandMusic: DEFAULT_BRAND_MUSIC,
  audioDirector: null,
  campaignConcept: 'A sunlit Mediterranean stone terrace at golden hour where our signature product catches sweeping architectural light and timeless calm.',
  scriptTitle: '',
  scriptText: '',
  visualStyle: 'Realistic',
  worldAssets: [],
  aspectRatio: '16:9',
  resolution: '720p',
  generationMode: 'r2v',
  provider: 'gemini_omni',
  videoModel: 'gemini-omni-1.2-flash',
  reasoningModel: 'gemini-4-hydrogen',
  numberOfClips: 3,
  targetDurationSeconds: 4,
  transitionStyle: 'crossfade',
  transitionDurationSec: 0.45,
  includeEndCard: true,
  endCardDurationSec: 2.4,
  audioMixMode: 'vo_music_ambience',
  shots: createDefaultShots(3, 4),
  masterVideoAsset: null,
  auditReport: null,
};
