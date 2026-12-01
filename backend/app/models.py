"""Pydantic request and response schemas with strict validation."""

from __future__ import annotations

from typing import Any, Dict, List, Literal, Optional
from pydantic import BaseModel, Field


class BrandPaletteModel(BaseModel):
    primaryHex: str = Field(default="#C8A45D", max_length=16)
    secondaryHex: str = Field(default="#1F2937", max_length=16)
    accentHex: str = Field(default="#F59E0B", max_length=16)
    neutralDarkHex: str = Field(default="#0B0E14", max_length=16)
    neutralLightHex: str = Field(default="#F7F4EE", max_length=16)
    primaryFont: str = Field(default="Playfair Display", max_length=80)
    secondaryFont: str = Field(default="Inter", max_length=80)
    fallbackFont: str = Field(default="Georgia, serif", max_length=100)
    logoAssetId: Optional[str] = Field(default=None, max_length=64)
    logoClearSpaceRule: str = Field(
        default="Minimum 1.5x cap-height clear space around mark; monochrome reversed white on dark scenes.",
        max_length=500,
    )
    imageryStyleGuide: str = Field(
        default="Architectural studio lighting, crisp high-contrast product focus with subtle atmospheric depth.",
        max_length=1000,
    )


class BrandVoiceConfig(BaseModel):
    voiceId: str = Field(default="Kore", max_length=40)
    voiceName: str = Field(default="Kore", max_length=60)
    voiceLabel: str = Field(default="Firm & Editorial", max_length=80)
    voiceStyle: str = Field(
        default="Warm, poised, cinema-grade commercial narration with measured pacing",
        max_length=350,
    )
    voiceMode: Literal["dedicated_vo", "embedded_audio"] = "dedicated_vo"


class VoiceSynthesizeRequest(BaseModel):
    text: str = Field(default="", max_length=1500)
    voiceId: str = Field(default="Kore", max_length=40)
    voiceStyle: Optional[str] = Field(default=None, max_length=350)
    brandName: Optional[str] = Field(default=None, max_length=120)
    label: Optional[str] = Field(default=None, max_length=80)


class GenerateMusicRequest(BaseModel):
    presetId: str = Field(default="luxury_minimal", max_length=40)
    title: Optional[str] = Field(default=None, max_length=100)
    genre: Optional[str] = Field(default=None, max_length=100)
    mood: Optional[str] = Field(default=None, max_length=160)
    bpm: Optional[int] = Field(default=None, ge=60, le=150)
    instruments: Optional[str] = Field(default=None, max_length=240)
    prompt: Optional[str] = Field(default=None, max_length=1000)
    durationSeconds: int = Field(default=20, ge=10, le=30)
    brandName: Optional[str] = Field(default=None, max_length=120)


class StyleGuidelinesModel(BaseModel):
    brandName: str = Field(default="Aurelia Atelier", max_length=120)
    tagline: str = Field(default="Crafted in Permanence", max_length=180)
    brandStory: str = Field(
        default="Pioneering sustainable luxury through precision engineering and enduring sculptural silhouettes.",
        max_length=1500,
    )
    brandValues: str = Field(default="Craftsmanship, Sustainability, Precision, Restraint", max_length=500)
    targetAudience: str = Field(default="Design-conscious luxury buyers aged 28-55.", max_length=500)
    voiceAndTone: str = Field(
        default="Sophisticated, confident, tactile, and inspiring without pretension",
        max_length=500,
    )
    brandVoice: BrandVoiceConfig = Field(default_factory=BrandVoiceConfig)
    formattingRules: str = Field(
        default="Title Case headlines, generous letter-spacing, zero exclamation marks.",
        max_length=500,
    )
    wcagMinContrast: str = Field(default="4.5:1 AA minimum for all text overlays", max_length=300)
    coexistenceRules: str = Field(
        default="Use a dark 40% scrim overlay when placing wordmark over textured imagery.",
        max_length=500,
    )
    unacceptableUses: str = Field(
        default="Never stretch/skew logo, never warp product geometry, never use unapproved neon drop-shadows or low-contrast fills.",
        max_length=1200,
    )


class WorldAssetModel(BaseModel):
    id: str = Field(max_length=64)
    category: Literal["character", "location", "prop"]
    name: str = Field(max_length=120)
    description: str = Field(default="", max_length=600)
    sceneIndices: List[int] = Field(default_factory=list, max_length=12)
    imageAssetId: Optional[str] = Field(default=None, max_length=64)
    imageUrl: Optional[str] = Field(default=None, max_length=300)


class ExtractWorldAssetsRequest(BaseModel):
    scriptText: str = Field(min_length=5, max_length=20000)
    category: Literal["all", "character", "location", "prop"] = "all"
    visualStyle: str = Field(default="Realistic", max_length=80)
    brandPalette: BrandPaletteModel
    styleGuidelines: StyleGuidelinesModel
    adFormat: str = Field(default="tv_spot_luxury", max_length=40)
    activeSkills: List[str] = Field(default_factory=list, max_length=12)


class GenerateWorldAssetImageRequest(BaseModel):
    asset: WorldAssetModel
    visualStyle: str = Field(default="Realistic", max_length=80)
    brandPalette: BrandPaletteModel
    styleGuidelines: StyleGuidelinesModel
    adFormat: str = Field(default="tv_spot_luxury", max_length=40)
    activeSkills: List[str] = Field(default_factory=list, max_length=12)


class StoryboardFrameModel(BaseModel):
    id: str = Field(max_length=64)
    index: int = Field(ge=1, le=8)
    title: str = Field(max_length=120)
    visualPrompt: str = Field(default="", max_length=1500)
    videoMotionPrompt: str = Field(default="", max_length=4000)
    voiceoverText: str = Field(default="", max_length=1000)
    voiceoverAssetId: Optional[str] = Field(default=None, max_length=64)
    voiceoverUrl: Optional[str] = Field(default=None, max_length=300)
    musicCue: Optional[Literal["duck", "swell", "build", "resolve"]] = None
    musicLevelHint: Optional[float] = Field(default=None, ge=0.0, le=1.0)
    audioDirectorNote: Optional[str] = Field(default=None, max_length=260)
    cameraAngle: str = Field(default="Medium establishing shot", max_length=120)
    featuresHeroProduct: bool = False
    worldAssetIds: List[str] = Field(default_factory=list, max_length=6)
    imageAssetId: Optional[str] = Field(default=None, max_length=64)
    imageUrl: Optional[str] = Field(default=None, max_length=300)
    renderedVideoAssetId: Optional[str] = Field(default=None, max_length=64)
    renderedVideoUrl: Optional[str] = Field(default=None, max_length=300)
    interactionId: Optional[str] = Field(default=None, max_length=200)
    renderMode: Optional[str] = Field(default=None, max_length=40)


class StoryboardShotModel(BaseModel):
    id: str = Field(max_length=64)
    index: int = Field(ge=1, le=8)
    title: str = Field(max_length=120)
    role: str = Field(default="Hero Establishing", max_length=80)
    sceneHeading: str = Field(default="", max_length=180)
    scriptAction: str = Field(default="", max_length=1500)
    dialogue: str = Field(default="", max_length=1000)
    voiceoverAssetId: Optional[str] = Field(default=None, max_length=64)
    voiceoverUrl: Optional[str] = Field(default=None, max_length=300)
    musicCue: Optional[Literal["duck", "swell", "build", "resolve"]] = None
    musicLevelHint: Optional[float] = Field(default=None, ge=0.0, le=1.0)
    audioDirectorNote: Optional[str] = Field(default=None, max_length=260)
    cameraTrajectory: str = Field(max_length=250)
    backgroundScene: str = Field(max_length=250)
    lightingSetup: str = Field(max_length=250)
    audioCue: str = Field(default="Subtle minimalist ambient swell, no dialogue", max_length=350)
    durationSeconds: int = Field(default=4, ge=3, le=15)
    frameCount: int = Field(default=3, ge=1, le=6)
    frames: List[StoryboardFrameModel] = Field(default_factory=list, max_length=8)
    assignedAngleIds: List[str] = Field(default_factory=list, max_length=5)
    assignedWorldAssetIds: List[str] = Field(default_factory=list, max_length=6)
    prompt: str = Field(default="", max_length=4000)
    previewImageAssetId: Optional[str] = Field(default=None, max_length=64)
    renderedVideoAssetId: Optional[str] = Field(default=None, max_length=64)
    renderedVideoUrl: Optional[str] = Field(default=None, max_length=300)
    interactionId: Optional[str] = Field(default=None, max_length=200)
    renderMode: Optional[str] = Field(default=None, max_length=40)


class PlanSceneStoryboardRequest(BaseModel):
    shot: StoryboardShotModel
    frameCount: int = Field(default=3, ge=1, le=6)
    visualStyle: str = Field(default="Realistic", max_length=80)
    heroAssetId: Optional[str] = Field(default=None, max_length=64)
    worldAssets: List[WorldAssetModel] = Field(default_factory=list, max_length=30)
    brandPalette: BrandPaletteModel
    styleGuidelines: StyleGuidelinesModel
    generationMode: Literal["r2v", "i2v_first_frame", "i2v_loop"] = "r2v"
    reasoningModel: Literal["gemini-4-hydrogen", "gemini-4-neon", "gemini-4-argon"] = "gemini-4-hydrogen"
    adFormat: str = Field(default="tv_spot_luxury", max_length=40)
    activeSkills: List[str] = Field(default_factory=list, max_length=12)


class RenderStoryboardFrameRequest(BaseModel):
    sceneHeading: str = Field(default="", max_length=180)
    frame: StoryboardFrameModel
    visualStyle: str = Field(default="Realistic", max_length=80)
    aspectRatio: Literal["16:9", "9:16"] = "16:9"
    heroAssetId: Optional[str] = Field(default=None, max_length=64)
    worldAssets: List[WorldAssetModel] = Field(default_factory=list, max_length=12)
    brandPalette: BrandPaletteModel
    styleGuidelines: StyleGuidelinesModel
    adFormat: str = Field(default="tv_spot_luxury", max_length=40)
    activeSkills: List[str] = Field(default_factory=list, max_length=12)


class GenerateScriptRequest(BaseModel):
    idea: str = Field(min_length=3, max_length=2000)
    sceneCount: int = Field(default=3, ge=1, le=6)
    durationPerScene: int = Field(default=4, ge=3, le=15)
    aspectRatio: Literal["16:9", "9:16"] = "16:9"
    heroAssetId: Optional[str] = Field(default=None, max_length=64)
    productAngleIds: List[str] = Field(default_factory=list, max_length=8)
    brandPalette: BrandPaletteModel
    styleGuidelines: StyleGuidelinesModel
    reasoningModel: Literal["gemini-4-hydrogen", "gemini-4-neon", "gemini-4-argon"] = "gemini-4-hydrogen"
    adFormat: str = Field(default="tv_spot_luxury", max_length=40)
    activeSkills: List[str] = Field(default_factory=list, max_length=12)


class ParseScriptRequest(BaseModel):
    scriptText: str = Field(min_length=10, max_length=20000)
    durationPerScene: int = Field(default=4, ge=3, le=15)
    productAngleIds: List[str] = Field(default_factory=list, max_length=8)
    brandPalette: Optional[BrandPaletteModel] = None


class BrandKitUpsertRequest(BaseModel):
    id: Optional[str] = Field(default=None, max_length=64)
    name: str = Field(min_length=1, max_length=120)
    palette: BrandPaletteModel
    guidelines: StyleGuidelinesModel


class CampaignSaveRequest(BaseModel):
    id: Optional[str] = Field(default=None, max_length=64)
    name: str = Field(min_length=1, max_length=120)
    state: Dict[str, Any]


class ProviderSettingsUpdateRequest(BaseModel):
    GCP_PROJECT_ID: Optional[str] = Field(default=None, max_length=120)
    GCP_LOCATION: Optional[str] = Field(default=None, max_length=40)
    GCP_GCS_BUCKET: Optional[str] = Field(default=None, max_length=200)
    GEMINI_API_KEY: Optional[str] = Field(default=None, max_length=256)
    RUNWAY_API_KEY: Optional[str] = Field(default=None, max_length=256)
    LUMA_API_KEY: Optional[str] = Field(default=None, max_length=256)
    KLING_API_KEY: Optional[str] = Field(default=None, max_length=256)
    CUSTOM_VIDEO_ENDPOINT: Optional[str] = Field(default=None, max_length=400)
    CUSTOM_VIDEO_API_KEY: Optional[str] = Field(default=None, max_length=256)


class SnapshotUploadRequest(BaseModel):
    dataUrl: str = Field(min_length=30, max_length=22_000_000)
    filename: str = Field(default="turntable_angle.png", max_length=120)
    category: Literal["hero", "angle", "snapshot"] = "angle"


class DraftGuidelinesRequest(BaseModel):
    brief: str = Field(min_length=3, max_length=1000)
    heroAssetId: Optional[str] = Field(default=None, max_length=64)
    palette: BrandPaletteModel


class SynthesizePromptsRequest(BaseModel):
    heroAssetId: str = Field(max_length=64)
    productAngleIds: List[str] = Field(default_factory=list, max_length=8)
    worldAssets: List[WorldAssetModel] = Field(default_factory=list, max_length=30)
    brandPalette: BrandPaletteModel
    styleGuidelines: StyleGuidelinesModel
    campaignConcept: str = Field(min_length=3, max_length=1200)
    generationMode: Literal["r2v", "i2v_first_frame", "i2v_loop"] = "r2v"
    aspectRatio: Literal["16:9", "9:16"] = "16:9"
    shots: List[StoryboardShotModel] = Field(min_length=1, max_length=6)
    reasoningModel: Literal["gemini-4-hydrogen", "gemini-4-neon", "gemini-4-argon"] = "gemini-4-hydrogen"
    adFormat: str = Field(default="tv_spot_luxury", max_length=40)
    activeSkills: List[str] = Field(default_factory=list, max_length=12)


class ChoreographShotsRequest(BaseModel):
    campaignConcept: str = Field(min_length=3, max_length=1200)
    numberOfClips: int = Field(default=3, ge=1, le=5)
    targetDurationSeconds: int = Field(default=4, ge=3, le=15)
    brandPalette: BrandPaletteModel
    styleGuidelines: StyleGuidelinesModel
    productAngleIds: List[str] = Field(default_factory=list, max_length=8)


class PrevizKeyframeRequest(BaseModel):
    heroAssetId: str = Field(max_length=64)
    angleAssetIds: List[str] = Field(default_factory=list, max_length=5)
    shot: StoryboardShotModel
    brandPalette: BrandPaletteModel
    aspectRatio: Literal["16:9", "9:16"] = "16:9"


class AutoMotionPromptRequest(BaseModel):
    sceneHeading: str = Field(default="", max_length=180)
    scriptAction: str = Field(default="", max_length=1500)
    dialogue: str = Field(default="", max_length=1000)
    frame: StoryboardFrameModel
    brandPalette: BrandPaletteModel
    styleGuidelines: StyleGuidelinesModel
    generationMode: Literal["r2v", "i2v_first_frame", "i2v_loop"] = "r2v"
    includeHeroProduct: bool = True
    worldAssets: List[WorldAssetModel] = Field(default_factory=list, max_length=8)
    durationSeconds: int = Field(default=4, ge=3, le=15)
    angleCount: int = Field(default=0, ge=0, le=5)
    musicTitle: Optional[str] = Field(default=None, max_length=120)
    adFormat: str = Field(default="tv_spot_luxury", max_length=40)
    activeSkills: List[str] = Field(default_factory=list, max_length=12)


class RenderShotRequest(BaseModel):
    heroAssetId: Optional[str] = Field(default=None, max_length=64)
    storyboardFrameAssetId: Optional[str] = Field(default=None, max_length=64)
    includeHeroProduct: bool = True
    angleAssetIds: List[str] = Field(default_factory=list, max_length=5)
    worldAssetRefs: List[WorldAssetModel] = Field(default_factory=list, max_length=6)
    shot: StoryboardShotModel
    brandPalette: BrandPaletteModel
    styleGuidelines: Optional[StyleGuidelinesModel] = None
    brandVoice: Optional[BrandVoiceConfig] = None
    musicTitle: Optional[str] = Field(default=None, max_length=120)
    adFormat: str = Field(default="tv_spot_luxury", max_length=40)
    activeSkills: List[str] = Field(default_factory=list, max_length=12)
    aspectRatio: Literal["16:9", "9:16"] = "16:9"
    resolution: Literal["360p", "720p", "1080p", "4k"] = "720p"
    generationMode: Literal["r2v", "i2v_first_frame", "i2v_loop"] = "r2v"
    provider: Literal["gemini_omni", "runway", "luma", "kling", "custom_rest"] = "gemini_omni"
    videoModel: str = Field(default="gemini-omni-1.2-flash", max_length=80)


class EditOrExtendShotRequest(BaseModel):
    previousInteractionId: str = Field(min_length=3, max_length=200)
    instruction: str = Field(min_length=3, max_length=1000)
    action: Literal["edit", "extend"] = "edit"
    durationSeconds: int = Field(default=4, ge=3, le=10)
    aspectRatio: Literal["16:9", "9:16"] = "16:9"
    resolution: Literal["360p", "720p", "1080p", "4k"] = "720p"
    referenceAssetIds: List[str] = Field(default_factory=list, max_length=6)


class ExtractedFrameInput(BaseModel):
    shotId: str = Field(max_length=64)
    shotTitle: str = Field(max_length=120)
    timestampSeconds: float = Field(ge=0.0, le=300.0)
    dataUrl: str = Field(min_length=30, max_length=12_000_000)


class RunAuditRequest(BaseModel):
    heroAssetId: str = Field(max_length=64)
    productAngleIds: List[str] = Field(default_factory=list, max_length=8)
    brandPalette: BrandPaletteModel
    styleGuidelines: StyleGuidelinesModel
    shots: List[StoryboardShotModel] = Field(min_length=1, max_length=5)
    extractedFrames: List[ExtractedFrameInput] = Field(default_factory=list, max_length=25)
    reasoningModel: Literal["gemini-4-hydrogen", "gemini-4-neon", "gemini-4-carbon"] = "gemini-4-hydrogen"


class DirectAudioPlanRequest(BaseModel):
    campaignConcept: str = Field(default="", max_length=1500)
    scriptText: str = Field(default="", max_length=20000)
    visualStyle: str = Field(default="Realistic", max_length=80)
    brandPalette: BrandPaletteModel
    styleGuidelines: StyleGuidelinesModel
    shots: List[StoryboardShotModel] = Field(min_length=1, max_length=8)
    generateMusicTrack: bool = True
    adFormat: str = Field(default="tv_spot_luxury", max_length=40)
    activeSkills: List[str] = Field(default_factory=list, max_length=12)


class PaletteContrastRequest(BaseModel):
    primaryHex: str
    secondaryHex: str
    accentHex: str
    neutralDarkHex: str
    neutralLightHex: str
