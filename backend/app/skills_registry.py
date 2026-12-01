"""Gemini-Adapted Production Skills Registry for BrandCraft Studio.

Distills the curated `skills/` library into native Google Gemini directives:
- gemini-4-hydrogen (Director, Script, Storyboard Planning, Audio Direction, VLM QA)
- gemini-nano-banana-2.1 (Character/Location/Prop Reference Sheets & Multi-Ref Storyboard Frames)
- gemini-omni-1.2-flash (4-Part REFERENCES / SEQUENCE / EACH SHOT / SOUND Commercial Video)
- gemini-3.8-flash-tts + lyria-3.5 (Locked Single Brand Voice + Auto-Ducking Commercial Score)

All third-party model syntax (Seedance @image1, Genjutsu <<<image_1>>>, Higgsfield MCP, Kling,
Vidu, GPT Image, Veo 3.1) is stripped and replaced with native Gemini rules.
"""

from __future__ import annotations

from typing import Any, Dict, List, Optional, Sequence

# ---------------------------------------------------------------------------
# 1. Always-On Core Gemini Skills (mapped automatically to pipeline stages)
# ---------------------------------------------------------------------------

CORE_SKILLS: List[Dict[str, Any]] = [
    {
        "id": "nano-banana-visual-bible",
        "name": "Nano Banana 2.1 Visual Bible",
        "stages": ["Brand", "Assets", "Storyboard"],
        "models": ["gemini-nano-banana-2.1", "gemini-4-hydrogen"],
        "sourceFiles": [
            "seedance-master-director.zip (nano-banana-pro.md)",
            "gem-trio-cinematic-look.docx",
            "image-to-json-gem.docx",
        ],
        "adaptation": "Replaces Midjourney/DALL-E/GPT Image tag lists with stateless narrative sentences for Nano Banana 2.1, distinct character silhouettes, 2-panel close-up + full-body character sheets, and explicit anti-bleed exclusions.",
        "summary": "Stateless narrative image prompts, visually distinct cast silhouettes, and explicit background/material locks.",
    },
    {
        "id": "cinema-continuity-camera",
        "name": "Cinema Continuity & Camera Bible",
        "stages": ["Script", "Storyboard", "Video Clips"],
        "models": ["gemini-4-hydrogen", "gemini-nano-banana-2.1", "gemini-omni-1.2-flash"],
        "sourceFiles": [
            "seedance-master-director.zip (camera-bible.md)",
            "cinema-studio-4-director-v3.zip (scene-and-continuity.md)",
            "storyboard-prompt-builder-skill.zip",
        ],
        "adaptation": "Maps the 13 Camera Bible shot types (EWS/WS/MS/MCU/CU/ECU/OTS/POV) and 12 studio camera movements onto Gemini 4 choreography and Omni 1.2 Flash single-beat contrast.",
        "summary": "Enforces shot-size contrast across beats (Wide -> Medium -> Macro -> Reaction -> Hero) and strict spatial continuity.",
    },
    {
        "id": "omni-cinematic-core",
        "name": "Gemini Omni Cinematic Core",
        "stages": ["Video Clips", "Audit"],
        "models": ["gemini-omni-1.2-flash"],
        "sourceFiles": [
            "gemini-omni-cinematic-guide.md",
            "claymation-explainer-director.zip (failure-log.md, flow-notes.md)",
        ],
        "adaptation": "Native Gemini Omni prompting integrated inside the 4-part REFERENCES / SEQUENCE / EACH SHOT / SOUND template: one shot = one job, physical verbs over hype adjectives, single active prop isolation, and hand-physics safety.",
        "summary": "Prevents character drift, prop multiplication, background bleed, hand warping, and flat motion in Omni 1.2 Flash.",
    },
    {
        "id": "audio-pacing-ducking",
        "name": "Beat-Synced Audio & Cut Craft",
        "stages": ["Assets", "Final Cut"],
        "models": ["gemini-3.8-flash-tts", "lyria-3.5"],
        "sourceFiles": [
            "beat-synced-brand-ad.zip (Style packs, Cut craft)",
            "claymation-explainer-director.zip (failure-log.md)",
        ],
        "adaptation": "Translates Higgsfield/Katana beat-locked hold times and <= 8 words per 3 s narration limits into Gemini 3.8 TTS pacing, Lyria 3.5 instrumental scoring, and Web Audio sidechain ducking.",
        "summary": "Keeps narration crisp (<= 2.5 words/sec) with deliberate music-swell breathing beats and style-matched transitions.",
    },
    {
        "id": "vlm-cinematographer-qa",
        "name": "Cinematographer VLM Audit & Fix",
        "stages": ["Audit"],
        "models": ["gemini-4-hydrogen", "gemini-omni-1.2-flash"],
        "sourceFiles": [
            "video-analyzer-gemini.docx",
            "gemini-omni-cinematic-guide.md (Failure Diagnostics)",
            "beat-synced-brand-ad.zip (QA loop)",
        ],
        "adaptation": "Replaces Kling/Veo recreation checklists with Gemini 4 multimodal diagnostics for the 6 real Omni failure modes plus targeted 1-click Omni 1.2 Flash remediation edit instructions.",
        "summary": "Diagnoses character drift, prop multiplication, background bleed, hand physics errors, flat motion, and product warp.",
    },
]

# ---------------------------------------------------------------------------
# 2. Selectable Commercial Ad Formats (Step 3: Script)
# ---------------------------------------------------------------------------

AD_FORMATS: List[Dict[str, Any]] = [
    {
        "id": "tv_spot_luxury",
        "name": "Cinematic TV Spot",
        "badge": "Brand Film",
        "sourceSkill": "beat-synced-brand-ad + higgsfield-ads-studio",
        "description": "Classic editorial commercial arc: atmospheric setup -> tactile product craft -> emotional payoff -> signature hero lockup.",
        "recommendedTransition": "crossfade",
        "recommendedMusicPreset": "luxury_minimal",
        "scriptDirective": (
            "AD FORMAT — CINEMATIC TV SPOT (adapted for Gemini 4 + Omni 1.2 Flash): "
            "Structure acts as: Atmospheric Establishing Setup -> Tactile Material/Craft Macro -> Human/Lifestyle Payoff -> Clean Symmetrical Hero Lockup. "
            "Use deliberate shot contrast (Wide -> Macro -> Medium -> Hero), restrained poetic voiceover (<= 8 words per 3s beat), and leave breathing space for musical swells."
        ),
        "cutCraftHint": "Hold wide shots >= 1.5s, macro details 0.6–1.2s; favor smooth Crossfades or Dip-to-Black into Hero Lockup.",
    },
    {
        "id": "beat_synced_ad",
        "name": "Beat-Synced Brand Ad",
        "badge": "Music-Driven",
        "sourceSkill": "beat-synced-brand-ad.zip",
        "description": "Music-locked commercial cadence: Place/Hook -> Bold Identity Hit -> Maker/Craft Action -> Kinetic Build -> Hero Payoff.",
        "recommendedTransition": "cut",
        "recommendedMusicPreset": "kinetic_athletic",
        "scriptDirective": (
            "AD FORMAT — BEAT-SYNCED BRAND AD (adapted from beat-synced-brand-ad for Gemini Omni 1.2 Flash + Lyria 3.5): "
            "Structure scenes tightly for musical cut impact: (1) Immediate visual hook in first 0.5–1.0s (never open cold on a static logo), "
            "(2) Tactile maker/craft action or rapid feature reveal, (3) High-energy kinetic build with crisp physical movement, "
            "(4) Clean hero lockup landing cleanly on the closing beat. Keep every shot focused on ONE bold physical action."
        ),
        "cutCraftHint": "Prefer Hard Cuts on the beat; keep opening hook visual instant (0.5–1.0s) and land the Hero Outro cleanly.",
    },
    {
        "id": "unboxing_reveal",
        "name": "Unboxing -> Reveal",
        "badge": "Curiosity",
        "sourceSkill": "seedance-master-director (higgsfield-ads-studio)",
        "description": "Builds tactile anticipation from packaging silhouette to unmistakable sculptural product reveal.",
        "recommendedTransition": "crossfade",
        "recommendedMusicPreset": "tech_keynote",
        "scriptDirective": (
            "AD FORMAT — UNBOXING TO HERO REVEAL: "
            "Build tactile curiosity across acts: (1) Crisp sealed packaging / architectural shadow teaser, "
            "(2) Clean hands-free or simplified cut-around reveal (avoid complex multi-finger hand physics; cheat contact via tight cut), "
            "(3) Dramatic rim-lit sculptural hero reveal showcasing exact unaltered 3D product contours."
        ),
        "cutCraftHint": "Use tight macro-to-hero reveal contrast; cut cleanly around touch points for flawless hand physics.",
    },
    {
        "id": "product_demo",
        "name": "Hands-On Product Demo",
        "badge": "3-Step Proof",
        "sourceSkill": "seedance-master-director (higgsfield-ads-studio)",
        "description": "Clear visual proof walkthrough: Hook the pain point -> 3 crisp physical feature close-ups -> confident result & CTA.",
        "recommendedTransition": "cut",
        "recommendedMusicPreset": "tech_keynote",
        "scriptDirective": (
            "AD FORMAT — HANDS-ON PRODUCT DEMO / TUTORIAL: "
            "Structure as crisp visual proof: (1) Relatable everyday tension/hook, "
            "(2) Clear macro feature demonstration isolating ONE active feature/prop per shot (never crowd multiple props), "
            "(3) Effortless payoff and clean hero product lockup with decisive tagline."
        ),
        "cutCraftHint": "Clean hard cuts between feature proof beats; keep voiceover crisp and under 2.2 words/second.",
    },
    {
        "id": "origin_craft",
        "name": "Origin & Craft Macro",
        "badge": "Artisanal",
        "sourceSkill": "beat-synced-brand-ad (Ingredient / Origin template)",
        "description": "Sensory material story: raw elements & texture macros -> precision engineering -> finished iconic product.",
        "recommendedTransition": "dip_black",
        "recommendedMusicPreset": "warm_editorial",
        "scriptDirective": (
            "AD FORMAT — ORIGIN & CRAFT STORY: "
            "Follow sensory material provenance: (1) Extreme macro of raw materials, condensation, light, or architectural textures, "
            "(2) Artisanal craft or precision assembly beat, (3) Finished canonical Hero Product standing timeless in natural light. "
            "Emphasize tactile foley (glass clink, brushed metal, fabric, water) in every scene."
        ),
        "cutCraftHint": "Pair Dip-to-Black or slow Crossfade with warm acoustic/minimal score swelling on silent macro beats.",
    },
    {
        "id": "social_ugc",
        "name": "UGC Social Hook",
        "badge": "9:16 Native",
        "sourceSkill": "seedance-master-director (higgsfield-ads-studio)",
        "description": "Fast scroll-stopping social spot: immediate 0.5s visual hook, authentic lifestyle moment, crisp product proof, punchy sign-off.",
        "recommendedTransition": "cut",
        "recommendedMusicPreset": "playful_spark",
        "scriptDirective": (
            "AD FORMAT — UGC SOCIAL HOOK (native vertical/social pacing): "
            "Put the strongest kinetic visual in the first 0.5–1.0s to stop the scroll; never open on a slow logo card. "
            "Alternate authentic relatable lifestyle framing with crisp close-up product B-roll, ending on a bright, confident brand lockup."
        ),
        "cutCraftHint": "Fast rhythmic Hard Cuts, bright upbeat score ducking cleanly under concise conversational VO.",
    },
]

AD_FORMATS_BY_ID: Dict[str, Dict[str, Any]] = {f["id"]: f for f in AD_FORMATS}

# ---------------------------------------------------------------------------
# 3. Toggleable Specialist Director Skills (Adapted for Native Gemini Stack)
# ---------------------------------------------------------------------------

SPECIALIST_SKILLS: List[Dict[str, Any]] = [
    {
        "id": "ai_actor_emotion",
        "name": "AI Actor Micro-Expressions",
        "category": "Performance",
        "stages": ["Storyboard", "Video Clips"],
        "sourceFile": "ai-actor-emotion.md",
        "description": "Replaces vague emotion labels with quantified involuntary physical acting cues (1mm eye/brow/breath/hand beats, suppression -> crack -> recovery).",
        "visualDirective": "Direct human talent via subtle, natural posture and restrained facial expression rather than theatrical exaggeration.",
        "videoDirective": (
            "SKILL — AI ACTOR MICRO-EXPRESSIONS: Never write emotion labels (e.g. 'looks amazed' or 'feels confident'). "
            "Direct talent through ordered, measurable involuntary physical events: gaze shift -> subtle 1mm eyelid/brow lift -> controlled exhale -> quiet composed stillness. "
            "Physiology first, deliberate gesture second; restraint amplifies realism."
        ),
    },
    {
        "id": "path_control_camera",
        "name": "Path-Controlled Camera",
        "category": "Cinematography",
        "stages": ["Storyboard", "Video Clips"],
        "sourceFile": "path-control-camera.md",
        "description": "Choreographs continuous single-path FPV, drone, or tracking camera sweeps with explicit spatial landmarks and a clear stopping cue.",
        "visualDirective": "Compose deep spatial sightlines (foreground anchor -> midground path -> hero subject destination) supporting continuous forward camera travel.",
        "videoDirective": (
            "SKILL — PATH-CONTROLLED CAMERA: Choreograph one smooth, uninterrupted physical camera path through foreground, midground, and destination landmarks. "
            "Specify exact entry height, lateral/elevation turn points, what stays anchored in frame, and a decisive camera stopping cue on the Hero Product."
        ),
    },
    {
        "id": "fashion_editorial",
        "name": "Fashion Editorial Framing",
        "category": "Aesthetic",
        "stages": ["Assets", "Storyboard", "Video Clips"],
        "sourceFile": "madame-storyboard-fashion.md",
        "description": "High-fashion chiaroscuro lighting, architectural negative space, haute-couture lens compression, and poised editorial stillness.",
        "visualDirective": (
            "SKILL — FASHION EDITORIAL: Compose with architectural negative space, sculpted chiaroscuro rim lighting, 85mm telephoto compression, "
            "tactile fabric/metal micro-contrast, and poised high-fashion magazine art direction."
        ),
        "videoDirective": (
            "SKILL — FASHION EDITORIAL MOTION: Favor poised slow-motion dolly glides, sharp focus pulls across couture/luxury textures, "
            "dramatic chiaroscuro light sweeps, and deliberate high-fashion stillness at the end moment."
        ),
    },
    {
        "id": "claymation_stopmotion",
        "name": "Handmade Stop-Motion / Claymation",
        "category": "Style Pack",
        "stages": ["Assets", "Storyboard", "Video Clips"],
        "sourceFile": "claymation-explainer-director.zip",
        "description": "Tactile handcrafted clay/miniature stop-motion look specifically tuned to Gemini Omni Flash's strongest stylized motion strengths.",
        "visualDirective": (
            "SKILL — HANDMADE STOP-MOTION (Nano Banana 2.1): Render supporting environments, characters, and props in tactile handcrafted plasticine clay, "
            "felt, and miniature tabletop diorama textures with warm practical miniature lighting (while keeping the Hero Product crisp and recognizable)."
        ),
        "videoDirective": (
            "SKILL — HANDMADE STOP-MOTION (Gemini Omni 1.2 Flash): Animate with tactile stop-motion charm, subtle handcrafted frame cadence, "
            "one clear physical set action per shot, explicit background boundaries ('nothing else appears behind'), and off-screen narration."
        ),
    },
    {
        "id": "vox_documentary",
        "name": "Vox Editorial Collage",
        "category": "Style Pack",
        "stages": ["Assets", "Storyboard", "Video Clips"],
        "sourceFile": "vox-documentary-dual-engine-skill.zip (Part A: Gemini Omni Flash)",
        "description": "Gemini Omni native paper-collage editorial motion design: tactile cut-out shadows, textured newsprint/grid surfaces, and self-assembling visual beats.",
        "visualDirective": (
            "SKILL — VOX EDITORIAL COLLAGE (Nano Banana 2.1): Incorporate tactile off-white textured paper/grid surfaces, crisp cut-out drop shadows, "
            "duotone halftone editorial accents, and bold graphic clarity framing the canonical Hero Product."
        ),
        "videoDirective": (
            "SKILL — VOX DOCUMENTARY MOTION (Gemini Omni 1.2 Flash Part A Grammar): Use self-assembling collage elements with crisp physical drop-shadows, "
            "purposeful 1.5–2s visual beat progressions, and clean editorial graphic reveals rather than passive flat zooms."
        ),
    },
    {
        "id": "painted_oil_film",
        "name": "Moving Oil Painting",
        "category": "Style Pack",
        "stages": ["Assets", "Storyboard", "Video Clips"],
        "sourceFile": "painted-story-films-v2-madame-ai.zip",
        "description": "Hand-painted impasto oil-and-gouache animated cinema aesthetic adapted for Nano Banana 2.1 keyframes and Omni 1.2 Flash motion.",
        "visualDirective": (
            "SKILL — MOVING OIL PAINTING (Nano Banana 2.1): Render supporting environments and characters in rich hand-painted impasto oil and gouache brushwork "
            "with visible canvas tooth, warm gallery chiaroscuro, and luminous painterly atmosphere while anchoring the Hero Product's authentic silhouette."
        ),
        "videoDirective": (
            "SKILL — MOVING OIL PAINTING (Gemini Omni 1.2 Flash): Animate painterly brushwork smoothly through light and atmosphere "
            "with gentle camera drift, preserving continuous painted texture coherence and rigid Hero Product proportions."
        ),
    },
    {
        "id": "universal_multicam",
        "name": "Virtual Multi-Cam Cuts",
        "category": "Cinematography",
        "stages": ["Storyboard", "Video Clips"],
        "sourceFile": "universal-multicam-skill.zip",
        "description": "Virtual studio camera cuts and crisp ~0.3s orbit swings for founder, spokesperson, or creator-led product demos.",
        "visualDirective": "Frame subjects with clean studio three-point lighting and balanced 45-degree off-axis sightlines ready for multi-camera switching.",
        "videoDirective": (
            "SKILL — VIRTUAL MULTI-CAM: Use disciplined Studio Cuts (clean motivated angle switches between front hero medium and 45-degree close-up) "
            "or a crisp ~0.3s controlled Orbit Swing while preserving exact speaker/product position and lighting continuity."
        ),
    },
]

SPECIALIST_SKILLS_BY_ID: Dict[str, Dict[str, Any]] = {s["id"]: s for s in SPECIALIST_SKILLS}


def resolve_ad_format(ad_format_id: Optional[str]) -> Dict[str, Any]:
    if ad_format_id and ad_format_id in AD_FORMATS_BY_ID:
        return AD_FORMATS_BY_ID[ad_format_id]
    return AD_FORMATS[0]


def resolve_specialist_skills(skill_ids: Optional[Sequence[str]]) -> List[Dict[str, Any]]:
    """Filters client-supplied skill IDs strictly against the allow-listed catalog."""
    seen: set[str] = set()
    out: List[Dict[str, Any]] = []
    for sid in skill_ids or []:
        if sid in SPECIALIST_SKILLS_BY_ID and sid not in seen:
            seen.add(sid)
            out.append(SPECIALIST_SKILLS_BY_ID[sid])
    return out


def list_skills_catalog() -> Dict[str, Any]:
    """Returns the complete Gemini-adapted skills catalog for the UI Skills Drawer and Step 3 Ad Format bar."""
    return {
        "coreSkills": CORE_SKILLS,
        "adFormats": [
            {
                "id": f["id"],
                "name": f["name"],
                "badge": f["badge"],
                "sourceSkill": f["sourceSkill"],
                "description": f["description"],
                "recommendedTransition": f["recommendedTransition"],
                "recommendedMusicPreset": f["recommendedMusicPreset"],
                "cutCraftHint": f["cutCraftHint"],
            }
            for f in AD_FORMATS
        ],
        "specialistSkills": [
            {
                "id": s["id"],
                "name": s["name"],
                "category": s["category"],
                "stages": s["stages"],
                "sourceFile": s["sourceFile"],
                "description": s["description"],
            }
            for s in SPECIALIST_SKILLS
        ],
    }


def get_script_skill_directive(ad_format_id: Optional[str], active_skill_ids: Optional[Sequence[str]] = None) -> str:
    """Combines selected Ad Format blueprint + Cinema Continuity & Camera Bible + active specialist skills for Step 3 Script."""
    fmt = resolve_ad_format(ad_format_id)
    specialists = resolve_specialist_skills(active_skill_ids)
    parts = [
        fmt["scriptDirective"],
        (
            "CINEMA CONTINUITY & CAMERA BIBLE: Build deliberate visual contrast across scenes "
            "(Wide establishing -> Macro detail -> Medium narrative/reaction -> Symmetrical Hero Lockup). "
            "Keep voiceover tight and breathable (<= 8 words per 3 seconds of scene runtime)."
        ),
    ]
    for sp in specialists:
        parts.append(f"ACTIVE SPECIALIST SKILL ({sp['name']}): {sp['description']}")
    return "\n".join(parts)


def get_asset_skill_directive(
    category: str,
    active_skill_ids: Optional[Sequence[str]] = None,
) -> str:
    """Returns Nano Banana 2.1 Visual Bible rules + active style-pack directives for Step 4 Assets."""
    base_rules = {
        "character": (
            "NANO BANANA 2.1 VISUAL BIBLE (Character): Write concrete narrative visual details rather than keyword soup. "
            "Ensure visually distinct silhouette, hair, and wardrobe colors so cast members never blend across shots. "
            "2-panel layout (left: close-up portrait locking facial micro-details; right: full-body front view locking proportions)."
        ),
        "location": (
            "NANO BANANA 2.1 VISUAL BIBLE (Location): Maintain strict spatial continuity across all 4 quadrants of the 2x2 sheet; "
            "clearly anchor background landmarks and exclude stray people or unrelated clutter."
        ),
        "prop": (
            "NANO BANANA 2.1 VISUAL BIBLE (Prop): Isolate ONE single physical prop cleanly with zero duplicate items or hands."
        ),
    }.get(category, "NANO BANANA 2.1 VISUAL BIBLE: Stateless, concrete full-sentence visual clarity with zero clutter.")

    extra = [sp["visualDirective"] for sp in resolve_specialist_skills(active_skill_ids) if sp.get("visualDirective")]
    return " ".join([base_rules, *extra]).strip()


def get_storyboard_skill_directive(
    ad_format_id: Optional[str],
    active_skill_ids: Optional[Sequence[str]] = None,
) -> str:
    """Returns Camera Bible shot contrast + spatial continuity + active visual skills for Step 5 Storyboard."""
    fmt = resolve_ad_format(ad_format_id)
    specialists = resolve_specialist_skills(active_skill_ids)
    parts = [
        "CINEMA CONTINUITY & CAMERA BIBLE: Vary shot scale deliberately across consecutive frames using Cinema Camera Bible framing "
        "(WS/MWS establishing -> MS/OTS narrative -> CU/ECU macro detail -> Hero Lockup) so no two adjacent frames repeat identical framing. "
        "Keep spatial layout, lighting direction, and prop state continuous across frames; isolate at most ONE active prop per frame to prevent prop multiplication.",
        f"AD FORMAT PACING ({fmt['name']}): {fmt['cutCraftHint']}",
    ]
    for sp in specialists:
        if sp.get("visualDirective"):
            parts.append(sp["visualDirective"])
    return "\n".join(parts)


def get_video_skill_directive(
    ad_format_id: Optional[str],
    active_skill_ids: Optional[Sequence[str]] = None,
    has_character: bool = False,
) -> str:
    """
    Returns Gemini Omni Cinematic Core rules + active specialist skill directives
    designed to fit cleanly inside the 4-part REFERENCES / SEQUENCE / EACH SHOT / SOUND structure.
    """
    fmt = resolve_ad_format(ad_format_id)
    specialists = resolve_specialist_skills(active_skill_ids)
    lines = [
        "GEMINI OMNI CINEMATIC CORE RULES (mandatory inside the 4-part structure):",
        "- ONE SHOT = ONE JOB: Give this clip ONE clear primary physical action/reveal; do not cram multiple competing plots into one clip.",
        "- PHYSICAL VERBS OVER HYPE ADJECTIVES: Use concrete, animatable physical verbs (glides, turns, lowers, settles, illuminates, reveals) instead of vague words like 'epic energy' or 'cinematic masterpiece'.",
        "- ANTI-DRIFT & PROP ISOLATION: Do not redescribe already-anchored reference details excessively; keep ONE active prop/hero product focused so duplicate props never spawn.",
        "- HAND PHYSICS & ANTI-BLEED: Keep any hand-product interaction simple and clean (avoid intricate multi-finger manipulation); keep background depth clean with shallow DoF or tight framing.",
        f"- AD FORMAT RHYTHM ({fmt['name']}): {fmt['cutCraftHint']}",
    ]

    # Auto-hint AI Actor micro-expression restraint if explicitly enabled OR subtly if a character is active
    specialist_ids = {s["id"] for s in specialists}
    for sp in specialists:
        if sp.get("videoDirective"):
            lines.append(f"- {sp['videoDirective']}")
    if has_character and "ai_actor_emotion" not in specialist_ids:
        lines.append(
            "- TALENT ACTING RESTRAINT: Direct any visible character via subtle physical eye/breath/head movement rather than theatrical emotion labels."
        )
    return "\n".join(lines)


def get_audio_skill_directive(ad_format_id: Optional[str]) -> str:
    """Returns Beat-Synced Audio & Cut Craft + Narration Pacing rules for the AI Audio Director."""
    fmt = resolve_ad_format(ad_format_id)
    return (
        f"AUDIO & PACING SKILL ({fmt['name']}): Recommended score family = '{fmt['recommendedMusicPreset']}'. "
        f"{fmt['cutCraftHint']} "
        "NARRATION TIMING LAW (from real Gemini Omni / Flow failure logs): keep spoken lines ultra-crisp (<= 8 words per 3 seconds of clip runtime) "
        "so voiceover never spills across cuts, and pair spoken clips with 'duck' while leaving at least one visual hero beat open for 'swell'."
    )


def get_audit_skill_directive() -> str:
    """Returns VLM Cinematographer QA + 6 Gemini Omni Failure Diagnostics for Step 8 Brand Audit."""
    return (
        "VLM CINEMATOGRAPHER QA & GEMINI OMNI FAILURE DIAGNOSTICS (adapted from video-analyzer-gemini + gemini-omni-cinematic-guide):\n"
        "For every inspected shot, systematically check and call out any of these 6 real AI video failure patterns:\n"
        "1. PRODUCT GEOMETRY / LABEL DRIFT (warped silhouette, altered logo text, shifted proportions)\n"
        "2. CHARACTER DRIFT (face, hair, or wardrobe mutating across frames)\n"
        "3. PROP MULTIPLICATION (duplicate products, extra objects spawning in-scene)\n"
        "4. BACKGROUND BLEED (unwanted extra subjects or mismatched room/background leaking into close-ups)\n"
        "5. HAND PHYSICS FAILURE (warped fingers or mushy contact on product grip)\n"
        "6. FLAT MOTION / GENERIC FRAMING (uniform dull pacing lacking physical camera contrast)\n"
        "When writing `remediationEditInstruction`, give a surgical single-purpose Gemini Omni 1.2 Flash edit fix "
        "(e.g. tighten framing / shallow DoF to eliminate background bleed, simplify contact action, or lock rigid product contour while keeping everything else identical)."
    )
