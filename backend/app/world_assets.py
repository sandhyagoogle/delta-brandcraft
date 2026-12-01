"""Supporting World Assets Engine: Extracts Characters, Locations, and Props from screenplay & generates studio reference sheets via Nano Banana 2.1 (or local stylized sheets)."""

from __future__ import annotations

import base64
import hashlib
import io
import logging
import math
import re
import uuid
from typing import Any, Dict, List, Set

from google import genai
from google.genai import types as genai_types
from PIL import Image, ImageDraw, ImageFont

from .ai_providers import (
    CHARACTER_CUE_RE,
    SCENE_HEADING_RE,
    TRANSITION_RE,
    _extract_json_from_text,
    parse_screenplay_to_shots,
)
from .color_science import hex_to_rgb
from .database import insert_media_asset
from .gemini_client import create_gemini_client, generate_gemini_image, is_gemini_configured
from .models import ExtractWorldAssetsRequest, GenerateWorldAssetImageRequest
from .security import MEDIA_DIR, safe_resolve_path, sanitize_error, validate_hex_color
from .skills_registry import get_asset_skill_directive

logger = logging.getLogger("brandcraft.world_assets")

COMMON_PROP_TERMS = [
    ("sandcastle", "A detailed sculpted golden sandcastle with round towers on fine beach sand"),
    ("wooden rowboat", "A cozy weathered mahogany wooden rowboat with twin wooden oars"),
    ("rowboat", "A cozy handcrafted wooden rowboat with wooden oars"),
    ("hammock", "A broad woven cotton rope hammock with timber spreader bars"),
    ("blanket", "A soft folded plush knit blanket with cozy woven texture"),
    ("airplane", "A sleek silver commercial passenger airplane"),
    ("palm-leaf hat", "A tiny hand-woven palm-leaf sun hat"),
    ("pedestal", "A minimalist architectural carved stone pedestal plinth"),
    ("plinth", "A honed travertine architectural display plinth"),
    ("stone podium", "A minimalist sculpted limestone studio podium"),
    ("tray", "A brushed metallic minimalist serving tray"),
    ("glass", "A faceted crystal studio glass vessel"),
    ("cup", "A handcrafted matte ceramic espresso cup"),
    ("book", "A linen-bound minimalist editorial hardcover book"),
    ("lantern", "A warm brushed brass architectural glass lantern"),
    ("bicycle", "A sleek matte urban vintage bicycle"),
    ("umbrella", "A minimalist translucent architectural umbrella"),
    ("chair", "A sculptural mid-century oak and boucle accent chair"),
    ("table", "A honed marble architectural café table"),
    ("vase", "A sculptural matte stoneware ceramic vase"),
    ("luggage", "A brushed aluminum carry-on luxury travel case"),
    ("suitcase", "A classic leather-trimmed carry-on suitcase"),
    ("watch box", "A velvet-lined lacquered presentation case"),
    ("mirror", "A frameless arched studio vanity mirror"),
]

IGNORED_SPEAKERS = {"NARRATOR", "NARRATOR (V.O.)", "VOICEOVER", "V.O.", "NAME", "TITLE", "END", "FADE", "CUT"}


def _extract_world_assets_local(req: ExtractWorldAssetsRequest) -> List[Dict[str, Any]]:
    """Smart screenplay entity extractor for Characters, Locations, and Props (zero-key local engine)."""
    parsed = parse_screenplay_to_shots(req.scriptText)
    shots = parsed.get("shots", [])
    assets: List[Dict[str, Any]] = []

    # 1. LOCATIONS — directly from every EXT./INT. scene heading
    if req.category in ("all", "location"):
        seen_locs: Dict[str, Dict[str, Any]] = {}
        for shot in shots:
            loc_name = shot["title"].strip()
            key = loc_name.lower()
            if key not in seen_locs:
                heading = shot.get("sceneHeading", "")
                tod = "nighttime moonlit atmosphere" if "NIGHT" in heading.upper() else (
                    "golden hour warm lighting" if any(k in heading.upper() for k in ("GOLDEN", "SUNSET", "TWILIGHT")) else "bright natural daylight"
                )
                desc = f"{loc_name} ({tod}). {shot.get('scriptAction', '')[:200]}".strip()
                seen_locs[key] = {
                    "id": f"loc_{uuid.uuid4().hex[:8]}",
                    "category": "location",
                    "name": loc_name,
                    "description": desc,
                    "sceneIndices": [shot["index"]],
                }
            else:
                if shot["index"] not in seen_locs[key]["sceneIndices"]:
                    seen_locs[key]["sceneIndices"].append(shot["index"])
        assets.extend(seen_locs.values())

    # 2. CHARACTERS — from screenplay speaker cues AND capitalized intro patterns like "NAKUL (4), a curious boy..."
    if req.category in ("all", "character"):
        char_map: Dict[str, Dict[str, Any]] = {}
        lines = [ln.strip() for ln in req.scriptText.splitlines()]

        # Find capitalized character introductions in action lines: e.g. "NAKUL (4), a curious boy..." or "is KIKI, a tiny bright green tree frog..."
        intro_patterns = [
            re.compile(r"\b([A-Z]{2,18})\s*\((\d{1,2})\)[,\s]+([^.\n]{8,140})"),
            re.compile(r"\bis\s+([A-Z]{2,18})[,\s]+((?:a|an|the)\s+[^.\n]{8,140})"),
        ]
        for shot in shots:
            action = shot.get("scriptAction", "")
            for pat in intro_patterns:
                for m in pat.finditer(action):
                    raw_name = m.group(1).strip()
                    if raw_name in IGNORED_SPEAKERS:
                        continue
                    pretty = raw_name.title()
                    key = pretty.lower()
                    desc = m.group(0).strip()
                    if key not in char_map:
                        char_map[key] = {
                            "id": f"chr_{uuid.uuid4().hex[:8]}",
                            "category": "character",
                            "name": pretty,
                            "description": desc[:240],
                            "sceneIndices": [shot["index"]],
                        }
                    elif shot["index"] not in char_map[key]["sceneIndices"]:
                        char_map[key]["sceneIndices"].append(shot["index"])

        # Also harvest speaking characters from dialogue cues
        for shot in shots:
            dlg = shot.get("dialogue", "")
            for speaker_match in re.finditer(r"(?:^|\|\s*)([A-Z][A-Z0-9 .'\-]{1,22})(?:\s*\([^)]+\))?\s*:", dlg):
                sp = speaker_match.group(1).strip()
                if sp in IGNORED_SPEAKERS or sp.startswith("NARRATOR"):
                    continue
                pretty = sp.title()
                key = pretty.lower()
                if key not in char_map:
                    char_map[key] = {
                        "id": f"chr_{uuid.uuid4().hex[:8]}",
                        "category": "character",
                        "name": pretty,
                        "description": f"Supporting character {pretty} featured in {shot['title']} ({req.visualStyle} style).",
                        "sceneIndices": [shot["index"]],
                    }
                elif shot["index"] not in char_map[key]["sceneIndices"]:
                    char_map[key]["sceneIndices"].append(shot["index"])

            # Check mentions of already-known characters across scenes
            action_low = shot.get("scriptAction", "").lower()
            for key, cobj in char_map.items():
                if re.search(rf"\b{re.escape(key)}\b", action_low) and shot["index"] not in cobj["sceneIndices"]:
                    cobj["sceneIndices"].append(shot["index"])

        # Fallback if brand spot has no named dialogue characters
        if not char_map and req.category == "character":
            char_map["lead"] = {
                "id": f"chr_{uuid.uuid4().hex[:8]}",
                "category": "character",
                "name": "Brand Protagonist",
                "description": f"Editorial talent embodying {req.styleGuidelines.voiceAndTone} in {req.visualStyle} style, interacting naturally alongside the hero product.",
                "sceneIndices": [s["index"] for s in shots[:2]] or [1],
            }

        assets.extend(char_map.values())

    # 3. PROPS — match tangible scene objects mentioned across script action lines
    if req.category in ("all", "prop"):
        found_props: Dict[str, Dict[str, Any]] = {}
        matched_words: Set[str] = set()
        for shot in shots:
            text_low = (shot.get("scriptAction", "") + " " + shot.get("dialogue", "")).lower()
            for term, default_desc in COMMON_PROP_TERMS:
                if term in matched_words:
                    continue
                if re.search(rf"\b{re.escape(term)}\b", text_low):
                    # Avoid duplicate 'rowboat' if 'wooden rowboat' already matched
                    if term == "rowboat" and "wooden rowboat" in found_props:
                        continue
                    if term == "plinth" and "pedestal" in found_props:
                        continue
                    found_props[term] = {
                        "id": f"prp_{uuid.uuid4().hex[:8]}",
                        "category": "prop",
                        "name": term.title(),
                        "description": default_desc,
                        "sceneIndices": [shot["index"]],
                    }
                    matched_words.add(term)
            # Track repeat scenes
            for term, pobj in found_props.items():
                if re.search(rf"\b{re.escape(term)}\b", text_low) and shot["index"] not in pobj["sceneIndices"]:
                    pobj["sceneIndices"].append(shot["index"])

        # Cap to top 6 cleanest props
        assets.extend(list(found_props.values())[:6])

    return assets


def extract_world_assets_from_script(req: ExtractWorldAssetsRequest) -> Dict[str, Any]:
    """Extracts Characters, Locations, and Props from the screenplay using Gemini 4 (Live) or smart local NLP (Preview)."""
    created = create_gemini_client(timeout_seconds=90)
    if not created:
        items = _extract_world_assets_local(req)
        return {"mode": "studio_preview", "model": "BrandCraft Script Entity Parser", "assets": items}

    client, _ = created
    cat_instruction = (
        "Extract ALL supporting Characters (exclude Narrator/VO and exclude the main brand Hero Product), "
        "ALL Locations (one per unique scene setting), and up to 5 key physical Props (exclude the main Hero Product)."
        if req.category == "all"
        else f"Extract ONLY {req.category.upper()} assets from the screenplay (exclude Narrator/VO and exclude the main brand Hero Product)."
    )

    schema = {
        "type": "object",
        "properties": {
            "assets": {
                "type": "array",
                "items": {
                    "type": "object",
                    "properties": {
                        "category": {"type": "string", "enum": ["character", "location", "prop"]},
                        "name": {"type": "string"},
                        "description": {"type": "string"},
                        "sceneIndices": {"type": "array", "items": {"type": "integer"}},
                    },
                    "required": ["category", "name", "description", "sceneIndices"],
                },
            }
        },
        "required": ["assets"],
    }

    skill_notes = get_asset_skill_directive(
        req.category if req.category != "all" else "character",
        req.activeSkills,
    )
    prompt = (
        f"{cat_instruction}\n"
        f"Visual Style: {req.visualStyle}\n"
        f"Brand Palette Primary: {req.brandPalette.primaryHex}, Accent: {req.brandPalette.accentHex}\n"
        f"Brand Imagery Guide: {req.brandPalette.imageryStyleGuide}\n"
        f"SKILL GUIDELINES: {skill_notes}\n\n"
        f"For each item write a concrete, stateless narrative visual art-direction description (full sentences, not keyword soup) "
        f"ensuring every character has a visually distinct silhouette and wardrobe color.\n\n"
        f"SCREENPLAY:\n{req.scriptText}"
    )

    try:
        interaction = client.interactions.create(
            model="gemini-4-hydrogen",
            system_instruction="You are a Hollywood Production Designer breaking down a screenplay into Character, Location, and Prop visual reference sheets. Output strict JSON.",
            input=prompt,
            response_format={"type": "text", "mime_type": "application/json", "schema": schema},
            generation_config={"thinking_level": "low", "max_output_tokens": 32768},
        )
        parsed = _extract_json_from_text(interaction.output_text or "")
        raw_assets = parsed.get("assets", []) if parsed else []
        cleaned = []
        for item in raw_assets:
            cat = item.get("category")
            if req.category != "all" and cat != req.category:
                continue
            prefix = {"character": "chr", "location": "loc", "prop": "prp"}.get(cat, "ast")
            cleaned.append({
                "id": f"{prefix}_{uuid.uuid4().hex[:8]}",
                "category": cat,
                "name": str(item.get("name", ""))[:100],
                "description": str(item.get("description", ""))[:500],
                "sceneIndices": [int(x) for x in item.get("sceneIndices", [1]) if isinstance(x, int)][:8] or [1],
            })
        if cleaned:
            return {"mode": "live_gemini", "model": "gemini-4-hydrogen", "assets": cleaned}
    except Exception as exc:
        logger.warning("Gemini world asset extraction fell back to local parser: %s", sanitize_error(exc))

    return {"mode": "studio_preview", "model": "BrandCraft Script Entity Parser", "assets": _extract_world_assets_local(req)}


def _render_studio_preview_sheet(req: GenerateWorldAssetImageRequest) -> Dict[str, Any]:
    """
    Renders a crisp, aesthetic 16:9 studio reference sheet in Zero-Key Studio Preview Mode:
    - Character: Clean white seamless cyclorama with dual-pose turnaround composition (portrait + full body)
    - Location: 2x2 four-panel multi-angle environment contact sheet with atmospheric time-of-day grading
    - Prop: Clean seamless off-white studio pedestal cutout with contact shadow
    """
    w, h = 960, 540
    asset = req.asset
    seed = int(hashlib.sha256(f"{asset.category}:{asset.name}".encode()).hexdigest()[:8], 16)
    primary = hex_to_rgb(validate_hex_color(req.brandPalette.primaryHex, "#C8A45D"))
    secondary = hex_to_rgb(validate_hex_color(req.brandPalette.secondaryHex, "#1F2937"))
    accent = hex_to_rgb(validate_hex_color(req.brandPalette.accentHex, "#F59E0B"))

    def blend(c1, c2, t):
        return (int(c1[0] * (1 - t) + c2[0] * t), int(c1[1] * (1 - t) + c2[1] * t), int(c1[2] * (1 - t) + c2[2] * t))

    if asset.category == "character":
        # Seamless clean studio white turnaround sheet (portrait left + full body right)
        img = Image.new("RGB", (w, h), (247, 247, 249))
        draw = ImageDraw.Draw(img, "RGBA")
        # Subtle floor gradient at bottom
        for y in range(int(h * 0.8), h):
            ratio = (y - h * 0.8) / (h * 0.2)
            v = int(247 - ratio * 16)
            draw.line((0, y, w, y), fill=(v, v, v + 2))

        tone = blend(primary, accent, (seed % 10) / 15.0)
        outfit = blend(secondary, primary, 0.35)

        # Left: Close-up portrait bust silhouette
        draw.ellipse((150, 95, 370, 315), fill=(*tone, 225))
        draw.pieslice((70, 290, 450, 620), 180, 360, fill=(*outfit, 235))
        # Subtle studio rim highlight
        draw.arc((150, 95, 370, 315), 210, 330, fill=(255, 255, 255, 180), width=4)

        # Right: Full-body standing reference figure
        draw.ellipse((645, 76, 735, 166), fill=(*tone, 230))
        draw.rounded_rectangle((635, 174, 745, 330), radius=24, fill=(*outfit, 235))
        draw.rounded_rectangle((648, 326, 684, 468), radius=14, fill=(45, 48, 56, 230))
        draw.rounded_rectangle((696, 326, 732, 468), radius=14, fill=(45, 48, 56, 230))
        # Soft contact shadow
        draw.ellipse((622, 460, 758, 482), fill=(0, 0, 0, 35))

        # Crisp center divider hairline
        draw.line((520, 48, 520, h - 48), fill=(0, 0, 0, 22), width=1)
        badge_bg = (20, 20, 24, 190)
        badge_fg = (244, 244, 245)

    elif asset.category == "location":
        # 2x2 four-panel multi-angle atmospheric location contact sheet
        img = Image.new("RGB", (w, h), (10, 12, 16))
        draw = ImageDraw.Draw(img, "RGBA")
        desc_low = f"{asset.name} {asset.description}".lower()
        is_night = any(k in desc_low for k in ("night", "bioluminescent", "moon", "star", "glow", "dark"))
        is_beach = any(k in desc_low for k in ("beach", "ocean", "sand", "coast", "water", "island"))
        is_forest = any(k in desc_low for k in ("forest", "rainforest", "porch", "palm", "leaf", "jungle"))

        if is_night:
            sky_top, sky_bot, ground = (8, 12, 30), (14, 42, 76), (6, 14, 24)
            glow_col = (38, 188, 255)
        elif is_beach:
            sky_top, sky_bot, ground = (68, 164, 218), (178, 224, 238), (228, 194, 118)
            glow_col = (255, 220, 130)
        elif is_forest:
            sky_top, sky_bot, ground = (18, 44, 38), (44, 86, 68), (20, 34, 26)
            glow_col = primary
        else:
            sky_top, sky_bot, ground = blend((24, 30, 42), secondary, 0.35), blend((70, 82, 100), primary, 0.25), blend((36, 40, 48), secondary, 0.4)
            glow_col = accent

        panels = [
            (0, 0, w // 2 - 2, h // 2 - 2, 0.52),
            (w // 2 + 2, 0, w, h // 2 - 2, 0.62),
            (0, h // 2 + 2, w // 2 - 2, h, 0.44),
            (w // 2 + 2, h // 2 + 2, w, h, 0.58),
        ]
        for pidx, (x0, y0, x1, y1, horizon_frac) in enumerate(panels):
            pw, ph = x1 - x0, y1 - y0
            hy = y0 + int(ph * horizon_frac)
            # Sky gradient
            for y in range(y0, hy):
                t = (y - y0) / max(1, hy - y0)
                col = blend(sky_top, sky_bot, t)
                draw.line((x0, y, x1, y), fill=col)
            # Ground/water gradient
            for y in range(hy, y1):
                t = (y - hy) / max(1, y1 - hy)
                col = blend(ground, (max(0, ground[0] - 18), max(0, ground[1] - 18), max(0, ground[2] - 18)), t)
                draw.line((x0, y, x1, y), fill=col)
            # Horizon atmospheric glow
            cx = x0 + int(pw * (0.28 + pidx * 0.16))
            for r in range(80, 10, -14):
                draw.ellipse((cx - r * 2, hy - r // 2, cx + r * 2, hy + r // 2), fill=(*glow_col, 18))
            # Architectural/organic silhouettes per angle
            for k in range(4):
                sx = x0 + int(pw * (0.12 + k * 0.24 + ((seed + pidx * 7) % 5) * 0.02))
                sh = int(ph * (0.18 + ((seed + k + pidx) % 3) * 0.08))
                draw.rectangle((sx, hy - sh, sx + int(pw * 0.11), hy), fill=(12, 16, 22, 130))

        badge_bg = (9, 9, 11, 200)
        badge_fg = (244, 244, 245)

    else:
        # Prop: Clean isolated studio pedestal cutout on warm off-white seamless backdrop
        img = Image.new("RGB", (w, h), (244, 243, 240))
        draw = ImageDraw.Draw(img, "RGBA")
        for y in range(int(h * 0.72), h):
            ratio = (y - h * 0.72) / (h * 0.28)
            v = int(244 - ratio * 20)
            draw.line((0, y, w, y), fill=(v, v - 1, v - 3))

        prop_col = blend(primary, accent, ((seed % 7) / 10.0))
        # Contact shadow
        draw.ellipse((280, 368, 680, 418), fill=(0, 0, 0, 38))
        # Sculpted geometric studio object
        draw.rounded_rectangle((330, 145, 630, 382), radius=34, fill=(*prop_col, 235))
        draw.rounded_rectangle((356, 166, 604, 210), radius=14, fill=(255, 255, 255, 55))
        draw.rounded_rectangle((370, 228, 590, 344), radius=18, fill=(*secondary, 65))
        badge_bg = (20, 20, 24, 190)
        badge_fg = (244, 244, 245)

    # Subtle bottom-right studio preview label
    tag = f"{asset.name} · {req.visualStyle} Sheet"
    draw.rounded_rectangle((18, h - 42, min(w - 18, 38 + len(tag) * 7), h - 14), radius=8, fill=badge_bg)
    draw.text((28, h - 34), tag, fill=badge_fg)

    asset_id = uuid.uuid4().hex
    stored = f"{asset_id}.png"
    out_path = safe_resolve_path(MEDIA_DIR, stored)
    img.save(out_path, format="PNG")

    return insert_media_asset(
        asset_id=asset_id,
        category="snapshot",
        original_name=f"{asset.category}_{re.sub(r'[^a-z0-9]+', '_', asset.name.lower())}.png",
        stored_filename=stored,
        mime_type="image/png",
        size_bytes=out_path.stat().st_size,
        width=w,
        height=h,
    )


def generate_world_asset_image(req: GenerateWorldAssetImageRequest) -> Dict[str, Any]:
    """Generates a visual reference sheet for a Character, Location, or Prop via Nano Banana 2.1 (or Studio Preview sheet)."""
    if not is_gemini_configured():
        media = _render_studio_preview_sheet(req)
        return {"mode": "studio_preview", "model": "Studio Sheet Compositor", "asset": media}

    primary = validate_hex_color(req.brandPalette.primaryHex)
    accent = validate_hex_color(req.brandPalette.accentHex)
    item = req.asset

    skill_directive = get_asset_skill_directive(item.category, req.activeSkills)

    if item.category == "character":
        prompt = (
            f"Clean professional character reference sheet on a seamless pure white studio background. "
            f"Left side: close-up head-and-shoulders front portrait locking exact facial features and hair details. "
            f"Right side: full-body front standing pose locking wardrobe proportions and footwear. "
            f"Subject: {item.name} — {item.description}. "
            f"Visual style: {req.visualStyle}. Subtle wardrobe color harmony complementing {primary} and {accent}. "
            f"{skill_directive} "
            "Sharp studio lighting, photorealistic consistency between both poses, zero text labels or watermarks."
        )
    elif item.category == "location":
        prompt = (
            f"A clean 2x2 four-panel cinematic location reference contact sheet showing 4 spatially connected camera angles of: "
            f"{item.name} — {item.description}. "
            f"Visual style: {req.visualStyle}. Brand art direction: {req.brandPalette.imageryStyleGuide}. "
            f"{skill_directive} "
            f"Subtle color grading harmonizing with {primary} and {accent}. Exclude stray people or unrelated clutter; zero text labels or watermarks."
        )
    else:
        prompt = (
            f"Isolated studio prop reference photograph of ONE single {item.name} — {item.description}. "
            f"Centered cleanly on a seamless light off-white cyclorama background with a soft grounded contact shadow. "
            f"Visual style: {req.visualStyle}. {skill_directive} "
            "Crisp tactile materials, zero duplicate props, zero hands or people, zero text labels or watermarks."
        )

    raw_bytes, mime, model_used = generate_gemini_image(
        prompt=prompt,
        ref_images=None,
        aspect_ratio="16:9",
        image_size="1K",
        timeout_seconds=120,
    )
    ext = ".jpg" if "jpeg" in mime else ".png"
    asset_id = uuid.uuid4().hex
    stored = f"{asset_id}{ext}"
    out_path = safe_resolve_path(MEDIA_DIR, stored)
    out_path.write_bytes(raw_bytes)
    with Image.open(io.BytesIO(raw_bytes)) as im:
        w, h = im.size

    media = insert_media_asset(
        asset_id=asset_id,
        category="snapshot",
        original_name=f"{item.category}_{re.sub(r'[^a-z0-9]+', '_', item.name.lower())}{ext}",
        stored_filename=stored,
        mime_type=mime,
        size_bytes=len(raw_bytes),
        width=w,
        height=h,
    )
    return {"mode": "live_gemini", "model": model_used, "asset": media}
