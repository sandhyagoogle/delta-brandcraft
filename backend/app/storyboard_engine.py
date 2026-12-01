"""Storyboard Engine: Breaks each screenplay scene into sequential visual frames uniting the Story, Supporting Assets, and Canonical Hero Product."""

from __future__ import annotations

import base64
import io
import logging
import re
import uuid
from typing import Any, Dict, List

from google import genai
from google.genai import types as genai_types
from PIL import Image, ImageDraw, ImageEnhance, ImageFilter

from .ai_providers import (
    _build_deterministic_r2v_prompt,
    _extract_json_from_text,
    _image_part_base64,
    _resolve_asset_file,
    lint_shot_prompt,
)
from .color_science import hex_to_rgb
from .database import insert_media_asset
from .gemini_client import create_gemini_client, generate_gemini_image, is_gemini_configured
from .models import PlanSceneStoryboardRequest, RenderStoryboardFrameRequest
from .security import MEDIA_DIR, safe_resolve_path, sanitize_error, validate_hex_color
from .skills_registry import get_storyboard_skill_directive
from .video_prompt_builder import build_commercial_video_prompt, has_four_part_structure

logger = logging.getLogger("brandcraft.storyboard")

CAMERA_ANGLES = [
    "Wide establishing shot",
    "Medium narrative shot",
    "Hero product close-up integration",
    "Over-the-shoulder discovery shot",
    "Intimate macro detail",
    "Serene closing wide frame",
]


def _make_short_beat_title(sentence: str, fallback: str) -> str:
    """Derives a clean 2–4 word storyboard beat title from a screenplay sentence."""
    cleaned = re.sub(r"[^A-Za-z0-9\s\-]", "", sentence).strip()
    stop = {"a", "an", "the", "and", "or", "in", "on", "at", "of", "to", "with", "as", "is", "are", "his", "her", "its", "their", "from", "into"}
    words = [w for w in cleaned.split() if w]
    key = [w for w in words if w.lower() not in stop][:4]
    if len(key) >= 2:
        return " ".join(w.capitalize() if w.islower() else w for w in key[:3])[:42]
    if words:
        return " ".join(words[:4]).title()[:42]
    return fallback


def _plan_scene_local(req: PlanSceneStoryboardRequest) -> Dict[str, Any]:
    """Deterministic beat-by-beat storyboard planner weaving story sentences + Hero Product together."""
    shot = req.shot
    n = req.frameCount
    brand_name = req.styleGuidelines.brandName or "the brand"
    primary = validate_hex_color(req.brandPalette.primaryHex)

    matched_world = [
        w for w in req.worldAssets
        if (shot.assignedWorldAssetIds and w.id in shot.assignedWorldAssetIds) or shot.index in w.sceneIndices
    ]
    matched_ids = [w.id for w in matched_world[:5]]

    # Split screenplay action + dialogue into meaningful sequential beats
    raw_beats: List[str] = []
    if shot.scriptAction:
        for s in re.split(r"(?<=[.!?])\s+", shot.scriptAction.strip()):
            if len(s.strip()) > 8:
                raw_beats.append(s.strip())
    if shot.dialogue:
        for d in shot.dialogue.split("|"):
            if len(d.strip()) > 6:
                raw_beats.append(d.strip())
    if not raw_beats:
        raw_beats = [shot.backgroundScene or shot.title]

    frames: List[Dict[str, Any]] = []
    # Choose a dedicated hero product integration beat (middle or climax beat)
    hero_beat_idx = max(0, min(n - 1, n // 2))

    for i in range(n):
        src_idx = min(len(raw_beats) - 1, round((i / max(1, n - 1)) * (len(raw_beats) - 1))) if n > 1 else 0
        beat_text = raw_beats[src_idx]
        features_hero = (i == hero_beat_idx) or (n == 1) or (i == n - 1 and n >= 4)

        title = _make_short_beat_title(beat_text, f"{shot.title} Beat {i + 1}")
        if features_hero and i == hero_beat_idx and len(raw_beats) < n:
            title = f"{brand_name} Hero Moment"

        cam = CAMERA_ANGLES[i % len(CAMERA_ANGLES)]
        hero_clause = (
            f" Seamlessly showcase the exact canonical {brand_name} Hero Product anchored naturally in the foreground "
            f"with 100% rigid unaltered geometry and {primary} highlights."
            if features_hero
            else ""
        )
        visual_prompt = (
            f"{cam} in {shot.sceneHeading or shot.title}. {beat_text}{hero_clause} "
            f"Lighting: {shot.lightingSetup}. Visual style: {req.visualStyle}."
        )
        frame_vo = shot.dialogue if i == 0 else ""
        motion_prompt = build_commercial_video_prompt(
            shot_title=title,
            duration_seconds=shot.durationSeconds,
            scene_heading=shot.sceneHeading or shot.title,
            camera_angle=cam,
            camera_trajectory=shot.cameraTrajectory,
            visual_beat=beat_text,
            lighting_setup=shot.lightingSetup,
            audio_cue=shot.audioCue,
            dialogue=frame_vo,
            palette=req.brandPalette,
            guidelines=req.styleGuidelines,
            generation_mode=req.generationMode,
            has_storyboard_frame=True,
            include_hero_product=features_hero or bool(req.heroAssetId),
            world_assets=matched_world,
            angle_count=len(shot.assignedAngleIds),
            music_cue=shot.musicCue,
            ad_format_id=req.adFormat,
            active_skill_ids=req.activeSkills,
        )

        frames.append({
            "id": f"frm_{shot.index}_{i + 1}_{uuid.uuid4().hex[:5]}",
            "index": i + 1,
            "title": title,
            "visualPrompt": visual_prompt[:800],
            "videoMotionPrompt": motion_prompt[:3800],
            "voiceoverText": frame_vo,
            "cameraAngle": cam,
            "featuresHeroProduct": features_hero,
            "worldAssetIds": matched_ids,
            "imageAssetId": None,
            "imageUrl": None,
        })

    ref_count = min(6, 1 + len(shot.assignedAngleIds) + len(matched_world))
    r2v_prompt = _build_deterministic_r2v_prompt(
        shot,
        req.brandPalette,
        req.styleGuidelines,
        req.generationMode,
        ref_count,
        world_assets=matched_world,
        has_storyboard_frame=True,
    )
    lint = lint_shot_prompt(r2v_prompt, primary, has_angles=ref_count > 1)

    return {
        "mode": "studio_preview",
        "model": "BrandCraft Storyboard Planner",
        "frames": frames,
        "scenePrompt": r2v_prompt,
        "lint": lint,
    }


def plan_scene_storyboard(req: PlanSceneStoryboardRequest) -> Dict[str, Any]:
    """Plans sequential storyboard frames unifying story beats + Hero Product + scene assets."""
    created = create_gemini_client(timeout_seconds=120)
    if not created:
        return _plan_scene_local(req)

    shot = req.shot
    primary = validate_hex_color(req.brandPalette.primaryHex)
    matched_world = [
        w for w in req.worldAssets
        if (shot.assignedWorldAssetIds and w.id in shot.assignedWorldAssetIds) or shot.index in w.sceneIndices
    ]
    matched_ids = [w.id for w in matched_world[:5]]

    client, _ = created
    parts: List[Dict[str, Any]] = []
    if req.heroAssetId:
        hres = _resolve_asset_file(req.heroAssetId)
        if hres:
            parts.append({"type": "text", "text": "CANONICAL HERO PRODUCT:"})
            parts.append(_image_part_base64(hres[0], hres[1], max_dim=768))

    schema = {
        "type": "object",
        "properties": {
            "frames": {
                "type": "array",
                "items": {
                    "type": "object",
                    "properties": {
                        "title": {"type": "string"},
                        "cameraAngle": {"type": "string"},
                        "visualPrompt": {"type": "string"},
                        "featuresHeroProduct": {"type": "boolean"},
                    },
                    "required": ["title", "cameraAngle", "visualPrompt", "featuresHeroProduct"],
                },
            },
            "scenePrompt": {"type": "string"},
        },
        "required": ["frames", "scenePrompt"],
    }

    world_summary = ", ".join(f"{w.category} '{w.name}' ({w.description[:90]})" for w in matched_world) or "None"
    skill_guidance = get_storyboard_skill_directive(req.adFormat, req.activeSkills)
    prompt = (
        f"Plan EXACTLY {req.frameCount} sequential visual storyboard frames for Scene {shot.index}: {shot.sceneHeading or shot.title}.\n"
        f"Script Action: {shot.scriptAction}\n"
        f"Dialogue: {shot.dialogue}\n"
        f"Supporting Assets in Scene: {world_summary}\n"
        f"Brand: {req.styleGuidelines.brandName} | Primary Hex: {primary} | Style: {req.visualStyle}\n"
        f"Guardrails (Strictly Avoid): {req.styleGuidelines.unacceptableUses}\n"
        f"ACTIVE DIRECTOR SKILLS:\n{skill_guidance}\n\n"
        "RULES:\n"
        "1. Break the scene chronologically into vivid 2–4 word frame titles (like 'Sunlit Shoreline', 'Building the Castle', 'Hero Product Reveal').\n"
        "2. Set featuresHeroProduct=true on at least 1 key frame (or more when natural) so the exact rigid Canonical Hero Product is integrated organically into the scene story.\n"
        "3. Also write `scenePrompt`: a structured 4-part commercial video prompt containing these exact uppercase headers in order: "
        "`REFERENCES:` (explicit job for each attached image), `SEQUENCE:` (clip duration, unbroken take, rigid product permanence & brand colors), "
        "`EACH SHOT:` (Start Frame, Action & Motion in chronological order specifying what moves vs stays still, Stopping Cue & End Moment), "
        "and `SOUND:` (chronological foley + locked single voice / music ducking cue).\n"
        "Output strict valid JSON."
    )
    parts.append({"type": "text", "text": prompt})

    try:
        interaction = client.interactions.create(
            model=req.reasoningModel,
            system_instruction="You are a Commercial Storyboard Director uniting narrative film storytelling with rigid Brand Hero Product placement. Output strict valid JSON.",
            input=parts,
            response_format={"type": "text", "mime_type": "application/json", "schema": schema},
            generation_config={"thinking_level": "low", "max_output_tokens": 32768},
        )
        parsed = _extract_json_from_text(interaction.output_text or "")
        raw_frames = parsed.get("frames", []) if parsed else []
        if len(raw_frames) >= req.frameCount:
            frames = []
            for i in range(req.frameCount):
                rf = raw_frames[i]
                f_title = str(rf["title"])[:60]
                f_cam = str(rf["cameraAngle"])[:80]
                f_visual = str(rf["visualPrompt"])[:800]
                f_hero = bool(rf.get("featuresHeroProduct", False))
                f_vo = shot.dialogue if i == 0 else ""
                f_motion = build_commercial_video_prompt(
                    shot_title=f_title,
                    duration_seconds=shot.durationSeconds,
                    scene_heading=shot.sceneHeading or shot.title,
                    camera_angle=f_cam,
                    camera_trajectory=shot.cameraTrajectory,
                    visual_beat=f_visual,
                    lighting_setup=shot.lightingSetup,
                    audio_cue=shot.audioCue,
                    dialogue=f_vo,
                    palette=req.brandPalette,
                    guidelines=req.styleGuidelines,
                    generation_mode=req.generationMode,
                    has_storyboard_frame=True,
                    include_hero_product=f_hero or bool(req.heroAssetId),
                    world_assets=matched_world,
                    angle_count=len(shot.assignedAngleIds),
                    music_cue=shot.musicCue,
                )
                frames.append({
                    "id": f"frm_{shot.index}_{i + 1}_{uuid.uuid4().hex[:5]}",
                    "index": i + 1,
                    "title": f_title,
                    "cameraAngle": f_cam,
                    "visualPrompt": f_visual,
                    "videoMotionPrompt": f_motion[:3800],
                    "voiceoverText": f_vo,
                    "featuresHeroProduct": f_hero,
                    "worldAssetIds": matched_ids,
                    "imageAssetId": None,
                    "imageUrl": None,
                })
            scene_prompt = str(parsed.get("scenePrompt", "")).strip()
            ref_count = min(6, 1 + len(shot.assignedAngleIds) + len(matched_world))
            if not scene_prompt or not has_four_part_structure(scene_prompt):
                scene_prompt = _build_deterministic_r2v_prompt(
                    shot,
                    req.brandPalette,
                    req.styleGuidelines,
                    req.generationMode,
                    ref_count,
                    world_assets=matched_world,
                    has_storyboard_frame=True,
                )
            lint = lint_shot_prompt(scene_prompt, primary, has_angles=ref_count > 1)
            return {
                "mode": "live_gemini",
                "model": req.reasoningModel,
                "frames": frames,
                "scenePrompt": scene_prompt,
                "lint": lint,
            }
    except Exception as exc:
        logger.warning("Gemini storyboard planner fell back to local planner: %s", sanitize_error(exc))

    return _plan_scene_local(req)


def _render_studio_preview_storyboard_frame(req: RenderStoryboardFrameRequest) -> Dict[str, Any]:
    """
    Composites a distinct cinematic storyboard frame in Studio Preview Mode by uniting:
    - A distinct camera-angle crop from the Scene's 2x2 Location sheet (if present)
    - The scene's Character / Prop visual reference (subtle stylized cutout)
    - The actual Canonical Hero Product image (prominently anchored when featuresHeroProduct=True!)
    """
    w, h = (960, 540) if req.aspectRatio == "16:9" else (540, 960)
    dark = hex_to_rgb(validate_hex_color(req.brandPalette.neutralDarkHex, "#0B0E14"))
    primary = hex_to_rgb(validate_hex_color(req.brandPalette.primaryHex, "#C8A45D"))
    accent = hex_to_rgb(validate_hex_color(req.brandPalette.accentHex, "#F59E0B"))

    canvas = Image.new("RGB", (w, h), dark)

    # 1. Background from matched Location 2x2 sheet (pick quadrant based on frame index for camera angle variety!)
    loc_assets = [a for a in req.worldAssets if a.category == "location" and a.imageAssetId]
    if loc_assets:
        lres = _resolve_asset_file(loc_assets[0].imageAssetId)
        if lres:
            with Image.open(lres[0]) as limg:
                rgb_loc = limg.convert("RGB")
                lw, lh = rgb_loc.size
                q = (req.frame.index - 1) % 4
                qx = (q % 2) * (lw // 2)
                qy = (q // 2) * (lh // 2)
                quad = rgb_loc.crop((qx, qy, qx + lw // 2, qy + lh // 2))
                quad = quad.resize((w, h), Image.Resampling.LANCZOS)
                canvas.paste(quad, (0, 0))
    else:
        draw_bg = ImageDraw.Draw(canvas, "RGBA")
        is_night = "night" in req.sceneHeading.lower()
        top = (10, 14, 28) if is_night else (24, 30, 42)
        for y in range(h):
            t = y / max(1, h - 1)
            c = (
                int(top[0] * (1 - t) + dark[0] * t),
                int(top[1] * (1 - t) + dark[1] * t),
                int(top[2] * (1 - t) + dark[2] * t),
            )
            draw_bg.line((0, y, w, y), fill=c)

    # Atmospheric brand color sweep overlay
    overlay = Image.new("RGBA", (w, h), (0, 0, 0, 0))
    odraw = ImageDraw.Draw(overlay, "RGBA")
    beam_cx = int(w * (0.25 + ((req.frame.index - 1) % 3) * 0.25))
    for r in range(int(w * 0.42), 20, -28):
        odraw.ellipse((beam_cx - r, int(h * 0.2) - r // 2, beam_cx + r, int(h * 0.2) + r // 2), fill=(*primary, 10))
    # Subtle bottom gradient for depth
    for y in range(int(h * 0.65), h):
        a = int(((y - h * 0.65) / (h * 0.35)) * 120)
        odraw.line((0, y, w, y), fill=(0, 0, 0, a))
    canvas = Image.alpha_composite(canvas.convert("RGBA"), overlay).convert("RGB")

    # 2. Composite Hero Product prominently when this beat features the Hero Product!
    if req.frame.featuresHeroProduct and req.heroAssetId:
        hres = _resolve_asset_file(req.heroAssetId)
        if hres:
            with Image.open(hres[0]) as himg:
                prod = himg.convert("RGBA")
                scale = 0.56 if req.frame.index % 2 == 0 else 0.48
                prod.thumbnail((int(w * scale), int(h * scale)), Image.Resampling.LANCZOS)
                pw, ph = prod.size
                # Place using rule-of-thirds composition varying per frame
                px = int(w * (0.52 if req.frame.index % 2 == 1 else 0.34)) - pw // 2
                px = max(24, min(w - pw - 24, px))
                py = int(h * 0.54) - ph // 2
                # Grounded shadow + soft borderless glass frame
                shadow = Image.new("RGBA", (w, h), (0, 0, 0, 0))
                sdraw = ImageDraw.Draw(shadow, "RGBA")
                sdraw.ellipse((px + int(pw * 0.12), py + ph - 12, px + int(pw * 0.88), py + ph + 16), fill=(0, 0, 0, 130))
                shadow = shadow.filter(ImageFilter.GaussianBlur(radius=6))
                comp = Image.alpha_composite(canvas.convert("RGBA"), shadow)
                comp.paste(prod, (px, py), prod)
                canvas = comp.convert("RGB")

    # 3. Subtle inset character/prop visual cue when non-hero beat or supporting cast present
    chars_props = [a for a in req.worldAssets if a.category in ("character", "prop") and a.imageAssetId]
    if chars_props and not req.frame.featuresHeroProduct:
        chosen = chars_props[(req.frame.index - 1) % len(chars_props)]
        cres = _resolve_asset_file(chosen.imageAssetId)
        if cres:
            with Image.open(cres[0]) as cimg:
                sub = cimg.convert("RGBA")
                sub.thumbnail((int(w * 0.34), int(h * 0.38)), Image.Resampling.LANCZOS)
                sw, sh = sub.size
                cx = int(w * (0.35 + ((req.frame.index - 1) % 2) * 0.3)) - sw // 2
                cy = int(h * 0.56) - sh // 2
                comp = canvas.convert("RGBA")
                # Framed inset badge look cleanly blended
                frame_box = Image.new("RGBA", (sw + 6, sh + 6), (*accent, 75))
                comp.paste(frame_box, (cx - 3, cy - 3), frame_box)
                comp.paste(sub, (cx, cy), sub)
                canvas = comp.convert("RGB")

    canvas = ImageEnhance.Contrast(canvas).enhance(1.06)

    asset_id = uuid.uuid4().hex
    stored = f"{asset_id}.png"
    out_path = safe_resolve_path(MEDIA_DIR, stored)
    canvas.save(out_path, format="PNG")

    return insert_media_asset(
        asset_id=asset_id,
        category="snapshot",
        original_name=f"storyboard_f{req.frame.index}_{asset_id[:6]}.png",
        stored_filename=stored,
        mime_type="image/png",
        size_bytes=out_path.stat().st_size,
        width=w,
        height=h,
    )


def render_storyboard_frame(req: RenderStoryboardFrameRequest) -> Dict[str, Any]:
    """
    Renders a single Storyboard Keyframe uniting the Story + Scene Assets + Canonical Hero Product.
    - Live Mode: uses gemini-nano-banana-2.1 (supports up to 14 reference images!) passing the Hero Product +
      Character sheet(s) + Location 2x2 sheet + Prop cutout(s) with explicit natural-language role bindings.
    - Studio Preview Mode: composites the actual Location quadrant + Hero Product / World Asset cleanly via Pillow.
    """
    if not is_gemini_configured():
        media = _render_studio_preview_storyboard_frame(req)
        return {"mode": "studio_preview", "model": "Studio Storyboard Compositor", "asset": media}

    ref_images = []
    role_notes: List[str] = []
    img_counter = 1

    # Always attach Canonical Hero Product when this storyboard beat features the Hero Product
    if req.frame.featuresHeroProduct and req.heroAssetId:
        hres = _resolve_asset_file(req.heroAssetId)
        if hres:
            ref_images.append((hres[0], hres[1]))
            role_notes.append(
                f"Image {img_counter} is the EXACT Canonical Hero Product ({req.styleGuidelines.brandName}) — "
                "preserve its 3D shape, label, and colors with 100% rigid fidelity."
            )
            img_counter += 1

    # Attach scene Character, Location, and Prop reference sheets (Nano Banana 2.1 supports up to 14 refs!)
    for wa in req.worldAssets[:6]:
        if not wa.imageAssetId:
            continue
        wres = _resolve_asset_file(wa.imageAssetId)
        if wres:
            ref_images.append((wres[0], wres[1]))
            role_notes.append(f"Image {img_counter} is the reference sheet for {wa.category} '{wa.name}'.")
            img_counter += 1

    primary = validate_hex_color(req.brandPalette.primaryHex)
    accent = validate_hex_color(req.brandPalette.accentHex)
    sb_skill_guidance = get_storyboard_skill_directive(req.adFormat, req.activeSkills)

    full_prompt = (
        f"Cinematic commercial storyboard keyframe ({req.visualStyle} style). "
        f"Scene: {req.sceneHeading}. Beat: {req.frame.title}. Camera: {req.frame.cameraAngle}. "
        f"{req.frame.visualPrompt} "
        f"Reference bindings: {' '.join(role_notes)} "
        f"Art direction & continuity: {sb_skill_guidance} "
        f"Color harmony preserving {primary} and {accent} brand accents. "
        f"Strictly avoid: {req.styleGuidelines.unacceptableUses}. "
        "Single unbroken cinematic film still (NOT a grid or collage), zero text labels, zero watermarks."
    )

    raw_bytes, mime, model_used = generate_gemini_image(
        prompt=full_prompt,
        ref_images=ref_images,
        aspect_ratio=req.aspectRatio,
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
        original_name=f"storyboard_f{req.frame.index}_{asset_id[:6]}{ext}",
        stored_filename=stored,
        mime_type=mime,
        size_bytes=len(raw_bytes),
        width=w,
        height=h,
    )
    return {"mode": "live_gemini", "model": model_used, "asset": media}
