"""Curated allow-listed catalog of 10 iconic branded 3D product renders and interactive GLB models."""

from __future__ import annotations

import logging
import os
from typing import Any, Dict, List, Optional, Tuple

from fastapi import HTTPException

from .database import insert_media_asset
from .security import EXAMPLES_DIR, safe_resolve_path, validate_and_save_upload
from .voice_engine import VOICE_PRESETS_BY_ID

logger = logging.getLogger("brandcraft.examples")


def _voice_config(voice_id: str, style_override: Optional[str] = None) -> Dict[str, Any]:
    preset = VOICE_PRESETS_BY_ID.get(voice_id) or VOICE_PRESETS_BY_ID["Kore"]
    return {
        "voiceId": preset["id"],
        "voiceName": preset["name"],
        "voiceLabel": preset["label"],
        "voiceStyle": style_override or preset["defaultStyle"],
        "voiceMode": "dedicated_vo",
    }


PRODUCT_EXAMPLES: List[Dict[str, Any]] = [
    {
        "id": "apple-iphone-15-pro",
        "brand": "Apple",
        "name": "iPhone 15 Pro",
        "category": "Tech",
        "tagline": "Titanium. So strong. So light. So Pro.",
        "summary": "Natural Titanium flagship smartphone with interactive 3D GLB turntable model.",
        "imageFilename": "apple-iphone-15-pro.png",
        "imageMime": "image/png",
        "modelFilename": "apple-iphone-15-pro.glb",
        "sourceLabel": "Interactive 3D GLB + Studio Render",
        "campaignConcept": "Aerospace-grade titanium meets cinematic depth: macro bevel reflections reveal the iPhone 15 Pro floating through dark obsidian studio light.",
        "preset": {
            "palette": {
                "primaryHex": "#A3A098",
                "secondaryHex": "#2C2C2E",
                "accentHex": "#F5F5F7",
                "neutralDarkHex": "#0A0A0C",
                "neutralLightHex": "#F5F5F7",
                "primaryFont": "Space Grotesk",
                "secondaryFont": "Inter",
                "imageryStyleGuide": "Ultra-minimalist dark-studio key lighting, crisp brushed titanium specular highlights, clean negative space, zero clutter.",
            },
            "guidelines": {
                "brandName": "Apple",
                "tagline": "Titanium. So strong. So light. So Pro.",
                "voiceAndTone": "Minimal, calm, precise, effortless confidence. Short declarative lines with zero hype.",
                "brandStory": "Precision industrial craftsmanship engineered from aerospace-grade Grade 5 titanium.",
                "targetAudience": "Creators, filmmakers, and design-conscious professionals.",
                "unacceptableUses": "No busy neon clutter, no cartoonish overlays, never obscure the triple-camera array or titanium contour.",
                "brandVoice": _voice_config("Charon", "Crisp, calm, minimalist keynote narration with unhurried precision"),
            },
        },
    },
    {
        "id": "nike-air-zoom-pegasus",
        "brand": "Nike",
        "name": "Air Zoom Pegasus 36",
        "category": "Footwear",
        "tagline": "Just Do It.",
        "summary": "Engineered mesh performance runner with interactive 3D GLB turntable model.",
        "imageFilename": "nike-air-zoom-pegasus.png",
        "imageMime": "image/png",
        "modelFilename": "nike-air-zoom-pegasus.glb",
        "sourceLabel": "Interactive 3D GLB + Studio Render",
        "campaignConcept": "Dawn urban sprint energy: dynamic low-angle tracking shots follow the Nike Air Zoom Pegasus 36 cutting across wet city asphalt and sculpted studio light.",
        "preset": {
            "palette": {
                "primaryHex": "#111111",
                "secondaryHex": "#FF5A1F",
                "accentHex": "#E5E7EB",
                "neutralDarkHex": "#0B0B0D",
                "neutralLightHex": "#F9FAFB",
                "primaryFont": "Space Grotesk",
                "secondaryFont": "Inter",
                "imageryStyleGuide": "High-contrast athletic lighting, suspended kinetic motion, sharp mesh texture clarity, crisp rim highlights.",
            },
            "guidelines": {
                "brandName": "Nike",
                "tagline": "Just Do It.",
                "voiceAndTone": "Kinetic, bold, relentless, human. Punchy rhythm built around movement and momentum.",
                "brandStory": "Bringing inspiration and innovation to every athlete on the road and track.",
                "targetAudience": "Runners, urban athletes, and everyday movers chasing their next mile.",
                "unacceptableUses": "Never distort the Swoosh geometry, never render static flat lighting, avoid sluggish pacing.",
                "brandVoice": _voice_config("Leda", "Energetic, crisp, kinetic athletic commercial voiceover"),
            },
        },
    },
    {
        "id": "sony-ps5-dualsense",
        "brand": "PlayStation",
        "name": "PS5 DualSense",
        "category": "Gaming",
        "tagline": "Play Has No Limits.",
        "summary": "Next-gen haptic wireless controller with interactive 3D GLB turntable model.",
        "imageFilename": "sony-ps5-dualsense.png",
        "imageMime": "image/png",
        "modelFilename": "sony-ps5-dualsense.glb",
        "sourceLabel": "Interactive 3D GLB + Studio Render",
        "campaignConcept": "Tactile immersion awakens: cool cobalt edge light sweeps across the two-tone PS5 DualSense triggers as sound waves ripple into playable worlds.",
        "preset": {
            "palette": {
                "primaryHex": "#0070D1",
                "secondaryHex": "#1F2937",
                "accentHex": "#38BDF8",
                "neutralDarkHex": "#070B14",
                "neutralLightHex": "#F8FAFC",
                "primaryFont": "Space Grotesk",
                "secondaryFont": "Inter",
                "imageryStyleGuide": "Futuristic sleek white-and-obsidian hardware contrast illuminated by subtle cobalt-blue light-bar glow.",
            },
            "guidelines": {
                "brandName": "PlayStation",
                "tagline": "Play Has No Limits.",
                "voiceAndTone": "Immersive, wondrous, cinematic, tactile. Evokes feeling every trigger pull and impact.",
                "brandStory": "Pushing the boundaries of interactive storytelling through haptic feedback and adaptive triggers.",
                "targetAudience": "Console gamers and interactive entertainment enthusiasts.",
                "unacceptableUses": "Never recolor the iconic matte white-and-black DualSense shell or obscure the light bar.",
                "brandVoice": _voice_config("Fenrir", "Deep, resonant, atmospheric launch-trailer narration"),
            },
        },
    },
    {
        "id": "coca-cola-classic",
        "brand": "Coca-Cola",
        "name": "Classic",
        "category": "Beverage",
        "tagline": "Real Magic.",
        "summary": "Iconic chilled refreshment with condensation detail and interactive 3D GLB can.",
        "imageFilename": "coca-cola-classic.jpg",
        "imageMime": "image/jpeg",
        "modelFilename": "coca-cola-classic.glb",
        "sourceLabel": "Interactive 3D GLB + Studio Render",
        "campaignConcept": "Golden-hour refreshment: macro ice-cold droplets roll down chilled Coca-Cola glass and crimson aluminum as sparkling fizz catches warm backlight.",
        "preset": {
            "palette": {
                "primaryHex": "#F40009",
                "secondaryHex": "#1E1E1E",
                "accentHex": "#F7F4EE",
                "neutralDarkHex": "#120607",
                "neutralLightHex": "#FFFDF9",
                "primaryFont": "Playfair Display",
                "secondaryFont": "Inter",
                "imageryStyleGuide": "Crisp high-speed beverage macro photography, chilled condensation droplets, vibrant Coca-Cola red against warm highlights.",
            },
            "guidelines": {
                "brandName": "Coca-Cola",
                "tagline": "Real Magic.",
                "voiceAndTone": "Warm, joyful, refreshing, universal. Invites shared moments and unmistakable sensory crispness.",
                "brandStory": "An unmistakable global icon of refreshment bringing people together since 1886.",
                "targetAudience": "Broad global audience celebrating everyday joy and togetherness.",
                "unacceptableUses": "Never alter Coca-Cola Crimson (#F40009), never warp the Spencerian script mark, avoid cold sterile mood.",
                "brandVoice": _voice_config("Puck", "Warm, upbeat, sparkling lifestyle commercial narration"),
            },
        },
    },
    {
        "id": "microsoft-xbox-controller",
        "brand": "Xbox",
        "name": "Wireless Controller",
        "category": "Gaming",
        "tagline": "Power Your Dreams.",
        "summary": "Sculpted ergonomic wireless controller cutout studio render.",
        "imageFilename": "microsoft-xbox-controller.png",
        "imageMime": "image/png",
        "modelFilename": None,
        "sourceLabel": "Studio 3D Product Render",
        "campaignConcept": "Precision in every thumbstick sweep: emerald-accented studio beams carve across the ergonomic Xbox Wireless Controller as arenas ignite.",
        "preset": {
            "palette": {
                "primaryHex": "#107C10",
                "secondaryHex": "#2B2D31",
                "accentHex": "#52B043",
                "neutralDarkHex": "#0A0E0B",
                "neutralLightHex": "#F4F6F5",
                "primaryFont": "Space Grotesk",
                "secondaryFont": "Inter",
                "imageryStyleGuide": "Clean sculpted industrial lighting with signature Xbox emerald rim highlights and crisp button-face clarity.",
            },
            "guidelines": {
                "brandName": "Xbox",
                "tagline": "Power Your Dreams.",
                "voiceAndTone": "Confident, welcoming, high-performance, community-driven.",
                "brandStory": "Connecting players across living rooms and worlds with precision-tuned hardware.",
                "targetAudience": "Multi-platform gamers and competitive players.",
                "unacceptableUses": "Never distort the iconic X sphere or face button color layout.",
                "brandVoice": _voice_config("Charon", "Confident, clean, modern gaming showcase narration"),
            },
        },
    },
    {
        "id": "nintendo-switch",
        "brand": "Nintendo",
        "name": "Switch",
        "category": "Gaming",
        "tagline": "Play Anytime, Anywhere.",
        "summary": "Clean studio product shot of the hybrid handheld & docked console.",
        "imageFilename": "nintendo-switch.jpg",
        "imageMime": "image/jpeg",
        "modelFilename": None,
        "sourceLabel": "Studio Product Render",
        "campaignConcept": "Snap into play: crisp sunlit studio transitions follow the Nintendo Switch clicking seamlessly from tabletop to handheld adventure.",
        "preset": {
            "palette": {
                "primaryHex": "#E60012",
                "secondaryHex": "#00C3E3",
                "accentHex": "#FF4554",
                "neutralDarkHex": "#111216",
                "neutralLightHex": "#FAFAFA",
                "primaryFont": "Space Grotesk",
                "secondaryFont": "Inter",
                "imageryStyleGuide": "Bright, crisp, joyful daylight studio styling with clean white surfaces and tactile Joy-Con pops of color.",
            },
            "guidelines": {
                "brandName": "Nintendo",
                "tagline": "Play Anytime, Anywhere.",
                "voiceAndTone": "Playful, crisp, joyful, accessible for every age.",
                "brandStory": "Inventive play designed to bring smiles whether at home or on the move.",
                "targetAudience": "Families, friends, and lifelong fans of playful adventure.",
                "unacceptableUses": "Avoid dark dystopian moods or gritty grime; keep lighting clean and inviting.",
                "brandVoice": _voice_config("Puck", "Bright, upbeat, energetic playful voiceover with clean smile"),
            },
        },
    },
    {
        "id": "rolex-explorer",
        "brand": "Rolex",
        "name": "Oyster Perpetual Explorer",
        "category": "Horology",
        "tagline": "A Crown for Every Achievement.",
        "summary": "Macro Swiss horology studio render highlighting brushed Oystersteel and dial clarity.",
        "imageFilename": "rolex-explorer.png",
        "imageMime": "image/png",
        "modelFilename": None,
        "sourceLabel": "Studio Macro Render",
        "campaignConcept": "Built for the summit: slow anamorphic macro sweeps glide over brushed Oystersteel links and luminescent 3-6-9 numerals in deep Alpine twilight.",
        "preset": {
            "palette": {
                "primaryHex": "#006039",
                "secondaryHex": "#A37E2C",
                "accentHex": "#D4AF37",
                "neutralDarkHex": "#090D0B",
                "neutralLightHex": "#F5F2EA",
                "primaryFont": "Playfair Display",
                "secondaryFont": "Inter",
                "imageryStyleGuide": "Haute horlogerie macro lighting, dramatic sapphire-crystal reflections, restrained emerald and warm gold accents.",
            },
            "guidelines": {
                "brandName": "Rolex",
                "tagline": "A Crown for Every Achievement.",
                "voiceAndTone": "Timeless, dignified, restrained prestige. Measured cadence that honors precision and endurance.",
                "brandStory": "Swiss perpetual chronometer craftsmanship forged for pioneers and mountain summits.",
                "targetAudience": "Collectors, explorers, and connoisseurs of enduring Swiss watchmaking.",
                "unacceptableUses": "Never rush camera motion, never add flashy discount badges or loud neon tints; preserve dial legibility.",
                "brandVoice": _voice_config("Fenrir", "Measured, deep, timeless prestige horology narration"),
            },
        },
    },
    {
        "id": "chanel-no-5",
        "brand": "Chanel",
        "name": "N°5 Eau de Parfum",
        "category": "Fragrance",
        "tagline": "The Essence of Elegance.",
        "summary": "Architectural beveled glass flacon bathed in golden amber studio light.",
        "imageFilename": "chanel-no-5.jpg",
        "imageMime": "image/jpeg",
        "modelFilename": None,
        "sourceLabel": "Studio Product Render",
        "campaignConcept": "Parisian midnight gold: sculptural shadows and warm amber caustics dance through the faceted Chanel N°5 glass flacon in slow motion.",
        "preset": {
            "palette": {
                "primaryHex": "#C8A45D",
                "secondaryHex": "#1C1B1A",
                "accentHex": "#E8D5A7",
                "neutralDarkHex": "#0B0A09",
                "neutralLightHex": "#FAF7F2",
                "primaryFont": "Playfair Display",
                "secondaryFont": "Inter",
                "imageryStyleGuide": "High-fashion Parisian chiaroscuro, luminous golden liquid caustics, architectural symmetry, silk-black backdrop.",
            },
            "guidelines": {
                "brandName": "Chanel",
                "tagline": "The Essence of Elegance.",
                "voiceAndTone": "Poised, poetic, iconic, effortlessly alluring. Spare words with haute-couture grace.",
                "brandStory": "A century of timeless Parisian haute parfumerie distilled in minimalist architectural glass.",
                "targetAudience": "Luxury fragrance patrons and couture devotees.",
                "unacceptableUses": "Never clutter the white typographic label, never tint the golden amber perfume unnatural colors.",
                "brandVoice": _voice_config("Kore", "Poised, velvety, haute-couture luxury commercial narration"),
            },
        },
    },
    {
        "id": "leica-m11",
        "brand": "Leica",
        "name": "M11",
        "category": "Optics",
        "tagline": "Das Wesentliche.",
        "summary": "Matte-black German precision rangefinder camera in minimalist studio lighting.",
        "imageFilename": "leica-m11.jpg",
        "imageMime": "image/jpeg",
        "modelFilename": None,
        "sourceLabel": "Studio Product Render",
        "campaignConcept": "The decisive click: quiet monochrome-leaning studio shadows trace knurled brass dials, optical glass coatings, and the iconic crimson Leica dot.",
        "preset": {
            "palette": {
                "primaryHex": "#D91C24",
                "secondaryHex": "#262629",
                "accentHex": "#E4E4E7",
                "neutralDarkHex": "#0A0A0C",
                "neutralLightHex": "#F4F4F5",
                "primaryFont": "Space Grotesk",
                "secondaryFont": "Inter",
                "imageryStyleGuide": "Architectural monochrome studio photography with a single precise crimson accent and tactile matte-metal textures.",
            },
            "guidelines": {
                "brandName": "Leica",
                "tagline": "Das Wesentliche.",
                "voiceAndTone": "Focused, artisanal, understated, visually literate. Celebrates light, restraint, and craft.",
                "brandStory": "Over a century of Wetzlar optical mastery distilled to the essential tools of photography.",
                "targetAudience": "Documentary photographers, visual artists, and optical craft purists.",
                "unacceptableUses": "No flashy gimmicks or oversaturated filters; keep focus on tactile mechanical precision.",
                "brandVoice": _voice_config("Charon", "Calm, cultured, artisanal precision narration"),
            },
        },
    },
    {
        "id": "ray-ban-wayfarer",
        "brand": "Ray-Ban",
        "name": "Classic Wayfarer",
        "category": "Eyewear",
        "tagline": "Genuine Since 1937.",
        "summary": "Glossy acetate frame and crystal green G-15 lenses in crisp studio perspective.",
        "imageFilename": "ray-ban-wayfarer.jpg",
        "imageMime": "image/jpeg",
        "modelFilename": None,
        "sourceLabel": "Studio Product Render",
        "campaignConcept": "Timeless attitude in golden light: crisp reflections sweep across sculpted black acetate temples and silver rivets on the Ray-Ban Classic Wayfarer.",
        "preset": {
            "palette": {
                "primaryHex": "#CC0000",
                "secondaryHex": "#1F2421",
                "accentHex": "#D4AF37",
                "neutralDarkHex": "#0C0C0E",
                "neutralLightHex": "#F8F7F4",
                "primaryFont": "Space Grotesk",
                "secondaryFont": "Inter",
                "imageryStyleGuide": "Sun-drenched editorial contrast, glossy black acetate reflections, iconic silver hinge rivets, bold timeless framing.",
            },
            "guidelines": {
                "brandName": "Ray-Ban",
                "tagline": "Genuine Since 1937.",
                "voiceAndTone": "Effortless, authentic, iconic, sun-lit cool. Unapologetically original.",
                "brandStory": "From 1950s cinema icons to modern street culture, the silhouette that defined eyewear.",
                "targetAudience": "Style-forward individuals, musicians, travelers, and modern originals.",
                "unacceptableUses": "Never distort the signature trapezoidal frame angle or obscure the silver temple rivets.",
                "brandVoice": _voice_config("Aoede", "Warm, effortless, sun-drenched iconic lifestyle narration"),
            },
        },
    },
]

PRODUCT_EXAMPLES_BY_ID: Dict[str, Dict[str, Any]] = {item["id"]: item for item in PRODUCT_EXAMPLES}


def list_product_examples() -> List[Dict[str, Any]]:
    """Returns public metadata for all 10 curated branded product examples."""
    items: List[Dict[str, Any]] = []
    for ex in PRODUCT_EXAMPLES:
        has_model = bool(ex.get("modelFilename")) and safe_resolve_path(EXAMPLES_DIR, ex["modelFilename"]).exists()
        items.append({
            "id": ex["id"],
            "brand": ex["brand"],
            "name": ex["name"],
            "category": ex["category"],
            "tagline": ex["tagline"],
            "summary": ex["summary"],
            "has3dModel": has_model,
            "sourceLabel": ex["sourceLabel"],
            "imageUrl": f"/api/examples/products/{ex['id']}/image",
            "modelUrl": f"/api/examples/products/{ex['id']}/model" if has_model else None,
            "campaignConcept": ex["campaignConcept"],
            "preset": ex["preset"],
        })
    return items


def resolve_example_image_path(example_id: str) -> Tuple[str, str]:
    """Resolves a curated example's image path strictly via allow-list and sandbox boundary."""
    ex = PRODUCT_EXAMPLES_BY_ID.get(example_id)
    if not ex:
        raise HTTPException(status_code=404, detail="Product example not found.")
    path = safe_resolve_path(EXAMPLES_DIR, ex["imageFilename"])
    if not path.exists():
        raise HTTPException(status_code=404, detail="Product example image file is missing.")
    return str(path), ex["imageMime"]


def resolve_example_model_path(example_id: str) -> Tuple[str, str]:
    """Resolves a curated example's .glb model path strictly via allow-list and sandbox boundary."""
    ex = PRODUCT_EXAMPLES_BY_ID.get(example_id)
    if not ex or not ex.get("modelFilename"):
        raise HTTPException(status_code=404, detail="3D model not available for this product example.")
    path = safe_resolve_path(EXAMPLES_DIR, ex["modelFilename"])
    if not path.exists():
        raise HTTPException(status_code=404, detail="3D model file is missing.")
    return str(path), "model/gltf-binary"


def select_product_example(example_id: str) -> Dict[str, Any]:
    """
    Clones the selected branded product's render (and optional .glb 3D model) into MEDIA_DIR
    as validated first-class media assets so every downstream AI stage treats them identically
    to user-uploaded Hero & 3D assets.
    """
    ex = PRODUCT_EXAMPLES_BY_ID.get(example_id)
    if not ex:
        raise HTTPException(status_code=404, detail="Product example not found.")

    img_path = safe_resolve_path(EXAMPLES_DIR, ex["imageFilename"])
    if not img_path.exists():
        raise HTTPException(status_code=404, detail="Example image not found on disk.")

    img_bytes = img_path.read_bytes()
    hero_id, hero_stored, hero_mime, hero_w, hero_h = validate_and_save_upload(
        content=img_bytes,
        original_filename=os.path.basename(ex["imageFilename"]),
        category="hero",
    )
    hero_asset = insert_media_asset(
        asset_id=hero_id,
        category="hero",
        original_name=f"{ex['brand']} {ex['name']}{os.path.splitext(ex['imageFilename'])[1]}",
        stored_filename=hero_stored,
        mime_type=hero_mime,
        size_bytes=len(img_bytes),
        width=hero_w,
        height=hero_h,
    )

    model3d_asset: Optional[Dict[str, Any]] = None
    if ex.get("modelFilename"):
        glb_path = safe_resolve_path(EXAMPLES_DIR, ex["modelFilename"])
        if glb_path.exists():
            glb_bytes = glb_path.read_bytes()
            m_id, m_stored, m_mime, _, _ = validate_and_save_upload(
                content=glb_bytes,
                original_filename=os.path.basename(ex["modelFilename"]),
                category="model3d",
            )
            model3d_asset = insert_media_asset(
                asset_id=m_id,
                category="model3d",
                original_name=f"{ex['brand']} {ex['name']}.glb",
                stored_filename=m_stored,
                mime_type=m_mime,
                size_bytes=len(glb_bytes),
                width=None,
                height=None,
            )

    example_meta = next(item for item in list_product_examples() if item["id"] == example_id)
    logger.info("Selected branded example '%s' (hero=%s, model3d=%s)", example_id, hero_id, model3d_asset["id"] if model3d_asset else None)
    return {
        "example": example_meta,
        "heroAsset": hero_asset,
        "model3dAsset": model3d_asset,
    }
