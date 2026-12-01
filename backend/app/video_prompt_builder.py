"""4-Part Commercial Video Prompt Architecture: REFERENCES -> SEQUENCE -> EACH SHOT -> SOUND.

Adapts director-grade multi-reference video prompting (explicit reference jobs, shot organization,
start-frame / step-by-step motion / stopping-cue end-moment beats, and chronological sound design)
specifically for Brand Advertising with rigid product permanence, single locked narrator voice,
and dynamic auto-ducking score coordination.
"""

from __future__ import annotations

import re
from typing import Any, Dict, List, Optional, Sequence, Tuple

from .models import BrandPaletteModel, BrandVoiceConfig, StyleGuidelinesModel, WorldAssetModel
from .security import validate_hex_color
from .skills_registry import resolve_ad_format, resolve_specialist_skills
from .voice_engine import clean_narration_text, resolve_voice_preset

REQUIRED_SECTION_HEADERS = ("REFERENCES:", "SEQUENCE:", "EACH SHOT:", "SOUND:")

COMMERCIAL_VIDEO_PROMPT_SYSTEM_INSTRUCTION = """You are a Master Commercial Video Director writing precision video generation prompts for Gemini Omni 1.2 Flash brand advertising clips.

EVERY SINGLE video generation prompt you produce MUST strictly follow this exact 4-part structure, in this exact order, using these exact uppercase section headers:

REFERENCES:
- Assign every attached reference image its exact job at the very top using clear natural-language slots (e.g., Image 1, Image 2, ...). NEVER use deprecated XML tags like <FIRST_FRAME> or <IMAGE_REF_1>.
- Explicitly bind the Storyboard Keyframe (opening framing & camera height), the Canonical Hero Product (exact rigid 3D geometry, proportions, surface finish, and logo — zero morphing, warping, or label drift), and any attached Character, Location, Prop, or 3D Product Angle sheets.

SEQUENCE:
- State exact clip duration (e.g., 4s continuous commercial clip), shot organization (Single unbroken continuous take in continuous time with zero unintended jump cuts, or seamless loop when requested), strict camera-vs-subject separation (what moves vs. what stays completely still and rigid), and locked brand color highlights + guardrails.

EACH SHOT:
- Break the shot into exact chronological order with three explicit labeled lines:
  - Start Frame: State camera height/framing and what is ALREADY in frame before motion begins (where the Hero Product rests, who/what is present).
  - Action & Motion: Describe step-by-step in order what moves and what stays still (camera trajectory, light sweep, or step-by-step talent/hand interaction — e.g., what is already there, who moves first, what reacts next). Keep the Hero Product optically anchored and 100% rigid.
  - Stopping Cue & End Moment: Give the camera an explicit stopping cue and describe the exact end frame / resting hero lockup that motivates the cut.

SOUND:
- List audio in the exact chronological order heard, timed alongside the visual action:
  - Opening / Foley cue pulling the viewer into the frame.
  - Strictly obey the Single Locked Brand Voice rule (in Dedicated VO mode: ambient tactile foley ONLY in the video track with zero spoken dialogue so the single locked narrator & auto-ducking music mix cleanly; in Embedded Voice mode: place the exact verbatim spoken line with the locked voice persona plus quiet reaction room).
  - Closing cue / breathing beat matching whether the commercial music ducks down under narration or swells up on an open visual reveal.

Output clean plain text starting immediately with `REFERENCES:` (no markdown code fences, no surrounding quotes)."""


def has_four_part_structure(prompt: str) -> bool:
    """Checks whether a prompt already contains all 4 required uppercase section headers in order."""
    if not prompt:
        return False
    upper = prompt.upper()
    pos = -1
    for header in REQUIRED_SECTION_HEADERS:
        idx = upper.find(header)
        if idx < 0 or idx < pos:
            return False
        pos = idx
    return True


def _format_references_block(
    ref_roles: Sequence[Tuple[str, str]],
    brand_name: str,
    generation_mode: str,
) -> str:
    """Formats the top `REFERENCES:` block assigning every image slot its exact job."""
    lines: List[str] = ["REFERENCES:"]
    if not ref_roles:
        lines.append(
            f"- Canonical Subject ({brand_name}): No visual upload attached; render the {brand_name} product "
            "with optically rigid geometry, crisp studio materials, and clean brand proportions."
        )
        return "\n".join(lines)

    for idx, (slot_title, job_desc) in enumerate(ref_roles[:6], start=1):
        prefix = f"Image {idx} ({slot_title})"
        if idx == 1 and generation_mode == "i2v_loop":
            lines.append(f"- {prefix}: Use as BOTH the starting frame and the final frame for a seamless loop. {job_desc}")
        elif idx == 1 and generation_mode == "i2v_first_frame":
            lines.append(f"- {prefix}: Use as the literal starting frame. {job_desc}")
        else:
            lines.append(f"- {prefix}: {job_desc}")

    if generation_mode == "r2v" and len(ref_roles) > 1:
        lines.append(
            "- Binding Rule: Use all reference images above as strict multi-angle visual ingredients preserving exact "
            f"{brand_name} product silhouette, surface finish, and cast/set continuity rather than static slides."
        )
    return "\n".join(lines)


def build_default_reference_roles(
    *,
    brand_name: str,
    has_storyboard_frame: bool,
    include_hero_product: bool,
    world_assets: Sequence[WorldAssetModel] = (),
    angle_count: int = 0,
) -> List[Tuple[str, str]]:
    """Builds ordered `(Slot Title, Job Description)` tuples mirroring render_shot_video's 6-slot allocator."""
    roles: List[Tuple[str, str]] = []

    if has_storyboard_frame:
        roles.append((
            "Storyboard Keyframe",
            "Establishes opening framing, camera height, set layout, and brand lighting mood.",
        ))

    if include_hero_product:
        roles.append((
            f"Canonical Hero Product — {brand_name}",
            "Defines exact rigid 3D silhouette, proportions, surface finish, and brand mark; "
            "keep optically anchored with zero geometry warping or label changes.",
        ))

    for wa in world_assets:
        if len(roles) >= 5:
            break
        if wa.category == "character":
            job = f"Locks {wa.name}'s facial identity, hair, and wardrobe proportions consistently across every frame."
        elif wa.category == "location":
            job = f"Defines where we are standing and locks the {wa.name} architectural environment and depth."
        else:
            job = f"Locks the exact materials, shape, and scale of prop '{wa.name}' in-scene."
        roles.append((f"{wa.category.title()} — {wa.name}", job))

    for idx in range(min(angle_count, max(0, 6 - len(roles)))):
        roles.append((
            f"Hero Product 3D Angle #{idx + 2}",
            f"Locks accurate side/rear/top 3D contours of the {brand_name} product during camera movement.",
        ))

    return roles[:6]


def build_commercial_video_prompt(
    *,
    shot_title: str,
    duration_seconds: int,
    scene_heading: str,
    camera_angle: str,
    camera_trajectory: str,
    visual_beat: str,
    lighting_setup: str,
    audio_cue: str,
    dialogue: str,
    palette: BrandPaletteModel,
    guidelines: StyleGuidelinesModel,
    generation_mode: str = "r2v",
    ref_roles: Optional[Sequence[Tuple[str, str]]] = None,
    has_storyboard_frame: bool = False,
    include_hero_product: bool = True,
    world_assets: Sequence[WorldAssetModel] = (),
    angle_count: int = 0,
    music_cue: Optional[str] = None,
    music_title: Optional[str] = None,
    ad_format_id: Optional[str] = None,
    active_skill_ids: Optional[Sequence[str]] = None,
) -> str:
    """
    Constructs a high-precision, director-grade 4-part commercial video prompt:
      1. REFERENCES
      2. SEQUENCE
      3. EACH SHOT (Start Frame / Action & Motion / Stopping Cue & End Moment)
      4. SOUND (Chronological Foley + Locked Single Voice + Auto-Ducking Music Cue)
    """
    brand = (guidelines.brandName or "the brand").strip()
    primary = validate_hex_color(palette.primaryHex)
    accent = validate_hex_color(palette.accentHex)
    dark_hex = validate_hex_color(palette.neutralDarkHex, "#0B0E14")
    dur = max(3, min(15, int(duration_seconds or 4)))

    roles = list(ref_roles) if ref_roles is not None else build_default_reference_roles(
        brand_name=brand,
        has_storyboard_frame=has_storyboard_frame,
        include_hero_product=include_hero_product,
        world_assets=world_assets,
        angle_count=angle_count,
    )

    # 1. REFERENCES
    references_section = _format_references_block(roles, brand, generation_mode)

    ad_fmt = resolve_ad_format(ad_format_id)
    specialists = resolve_specialist_skills(active_skill_ids)
    spec_ids = {s["id"] for s in specialists}

    # 2. SEQUENCE
    if generation_mode == "i2v_loop":
        take_org = "Seamless looping single unbroken take (continuous time, returns cleanly to opening framing)"
    else:
        take_org = "Single unbroken continuous take (continuous time, zero unintended jump cuts)"

    rigid_rule = (
        f"RESTRICTION: One shot, one clear job. The canonical {brand} hero product stays physically rigid, optically anchored, and stationary "
        "while only the camera and studio light move — zero morphing, warping, duplicate props, or label distortion."
        if include_hero_product
        else "One shot, one clear job. Maintain strict physical continuity with zero warping, prop multiplication, or background bleed."
    )
    guardrail_hint = (guidelines.unacceptableUses or "").strip()[:160]
    avoid_clause = f" Avoid: {guardrail_hint.rstrip('.')}." if guardrail_hint else ""
    style_tags = ", ".join(s["name"] for s in specialists)
    skill_clause = f" Active Director Skills: {style_tags}." if style_tags else ""

    sequence_section = (
        "SEQUENCE:\n"
        f"{dur}s continuous commercial clip ({ad_fmt['name']}). {take_org}. {rigid_rule} "
        f"Brand color lock: {primary} primary, {accent} accent highlights, grounded against {dark_hex} depth.{skill_clause}{avoid_clause}"
    )

    # 3. EACH SHOT (Start Frame -> Action & Motion -> Stopping Cue & End Moment)
    clean_scene = (scene_heading or shot_title or "Commercial Studio").strip()
    clean_cam_angle = (camera_angle or "Eye-level medium hero framing").strip().rstrip(".")
    clean_cam_move = (camera_trajectory or "slow studio dolly push-in").strip().rstrip(".")
    clean_visual = re.sub(r"\s+", " ", (visual_beat or "").strip()).rstrip(".")
    clean_light = (lighting_setup or f"calibrated studio key and rim light preserving {primary} highlights").strip().rstrip(".")

    if include_hero_product:
        start_anchor = (
            f"{clean_cam_angle} inside {clean_scene}. Already in frame: the canonical {brand} hero product "
            f"rests cleanly anchored in its hero position under {clean_light}."
        )
    else:
        start_anchor = f"{clean_cam_angle} inside {clean_scene}, illuminated by {clean_light}."

    skill_motion_notes: List[str] = []
    if "ai_actor_emotion" in spec_ids:
        skill_motion_notes.append("Talent expresses via subtle involuntary micro-movements (gaze shift, 1mm eyelid lift, quiet breath) with restrained composure.")
    if "path_control_camera" in spec_ids:
        skill_motion_notes.append("Follow one uninterrupted spatial camera path from foreground anchor to hero destination.")
    if "claymation_stopmotion" in spec_ids:
        skill_motion_notes.append("Animate in tactile handcrafted stop-motion cadence with explicit set boundaries.")
    if "vox_documentary" in spec_ids:
        skill_motion_notes.append("Use crisp self-assembling paper-collage reveals with clean physical drop-shadows.")
    if "painted_oil_film" in spec_ids:
        skill_motion_notes.append("Move hand-painted impasto oil brushwork smoothly through warm chiaroscuro light.")
    if "universal_multicam" in spec_ids:
        skill_motion_notes.append("Execute a clean motivated studio camera switch or crisp ~0.3s orbit swing keeping subject position locked.")
    extra_motion = (" " + " ".join(skill_motion_notes)) if skill_motion_notes else ""

    if clean_visual:
        action_motion = (
            f"Camera motion ({clean_cam_move}) while the hero product stays completely still and unaltered. "
            f"In chronological order: {clean_visual[:240]}. Specular light glides smoothly across materials without disturbing geometry.{extra_motion}"
        )
    else:
        action_motion = (
            f"Camera motion ({clean_cam_move}) while the hero product stays completely still and unaltered; "
            f"calibrated {primary} and {accent} specular reflections sweep smoothly across the product contour.{extra_motion}"
        )

    stopping_cue = (
        f"Camera decelerates to a steady, optically locked hero composition as key light settles cleanly across "
        f"the {brand} silhouette and emblem, holding poised for the transition cut."
        if include_hero_product
        else "Camera eases smoothly to a composed stopping frame, holding the final visual beat cleanly for the cut."
    )

    each_shot_section = (
        "EACH SHOT:\n"
        f"Shot 1 (0.0s–{dur:.1f}s — {shot_title or 'Commercial Beat'}):\n"
        f"- Start Frame: {start_anchor}\n"
        f"- Action & Motion: {action_motion}\n"
        f"- Stopping Cue & End Moment: {stopping_cue}"
    )

    # 4. SOUND (Chronological Foley + Locked Single Voice + Auto-Ducking Music Cue)
    voice_cfg: BrandVoiceConfig = guidelines.brandVoice or BrandVoiceConfig()
    voice_preset = resolve_voice_preset(voice_cfg.voiceId)
    voice_name = voice_preset["name"]
    voice_style = (voice_cfg.voiceStyle or voice_preset["defaultStyle"]).strip()
    spoken = clean_narration_text(dialogue)

    t_mid_start = round(min(0.8, dur * 0.2), 1)
    t_mid_end = round(max(t_mid_start + 1.0, dur - 0.6), 1)
    raw_foley = re.sub(r"(?i)\bno dialogue\b", "", (audio_cue or "").strip()).strip(" ,.;:-")
    foley_opening = (
        raw_foley[:140]
        if raw_foley and not raw_foley.lower().startswith("dialogue/vo:")
        else f"Subtle crisp studio room tone and tactile material foley drawing attention into {clean_scene.lower()}"
    )

    effective_cue = (music_cue or ("duck" if spoken else "swell")).lower()
    score_label = f"'{music_title}'" if music_title else "the background commercial score"

    if voice_cfg.voiceMode == "dedicated_vo":
        if spoken:
            mid_sound = (
                f"Tactile ambient foley ONLY inside the video track; NO spoken voice or singing "
                f"(locked single brand voiceover '{voice_name}' delivers narration on the master bus while {score_label} ducks smoothly underneath)."
            )
            closing_sound = (
                f"Quiet resonant ambient tail settling cleanly into the cut so {score_label} lifts naturally after speech."
            )
        else:
            mid_sound = (
                f"Rich natural ambient texture and subtle tactile foley ONLY; NO spoken voice "
                f"(open visual breathing beat so {score_label} swells UP smoothly on the master bus)."
            )
            closing_sound = (
                f"Clean atmospheric hold carrying the '{effective_cue}' momentum smoothly into the next shot."
            )
    else:
        if spoken:
            mid_sound = (
                f"Locked single narrator voice '{voice_name}' ({voice_style}) speaks cleanly: \"{spoken[:200]}\", "
                f"over quiet natural room tone ({score_label} ducks underneath)."
            )
            closing_sound = "Brief quiet hold after the final word, letting the hero visual settle before the cut."
        else:
            mid_sound = (
                f"Pure ambient soundscape and subtle tactile foley with zero speech, allowing {score_label} to swell cleanly."
            )
            closing_sound = "Clean atmospheric tail easing into the transition."

    sound_section = (
        "SOUND:\n"
        f"- 0.0s–{t_mid_start:.1f}s (Opening Cue): {foley_opening}.\n"
        f"- {t_mid_start:.1f}s–{t_mid_end:.1f}s (Voice & Mix — {effective_cue.upper()}): {mid_sound}\n"
        f"- {t_mid_end:.1f}s–{dur:.1f}s (End Moment): {closing_sound}"
    )

    return f"{references_section}\n\n{sequence_section}\n\n{each_shot_section}\n\n{sound_section}"


def ensure_four_part_video_prompt(
    existing_prompt: str,
    *,
    shot_title: str,
    duration_seconds: int,
    scene_heading: str,
    camera_angle: str,
    camera_trajectory: str,
    visual_beat: str,
    lighting_setup: str,
    audio_cue: str,
    dialogue: str,
    palette: BrandPaletteModel,
    guidelines: StyleGuidelinesModel,
    generation_mode: str,
    live_ref_roles: Sequence[Tuple[str, str]],
    include_hero_product: bool = True,
    music_cue: Optional[str] = None,
    music_title: Optional[str] = None,
    ad_format_id: Optional[str] = None,
    active_skill_ids: Optional[Sequence[str]] = None,
) -> str:
    """
    Guarantees that EVERY video prompt dispatched to Omni 1.2 Flash (or external providers)
    follows the exact 4-part structure (`REFERENCES` -> `SEQUENCE` -> `EACH SHOT` -> `SOUND`)
    AND synchronizes the top `REFERENCES:` block 1-to-1 with the exact attached image slots!
    """
    brand = (guidelines.brandName or "the brand").strip()
    cleaned = (existing_prompt or "").strip()

    if has_four_part_structure(cleaned):
        # Preserve the director's SEQUENCE / EACH SHOT / SOUND verbatim, while syncing REFERENCES to live slots!
        seq_idx = cleaned.upper().find("SEQUENCE:")
        fresh_refs = _format_references_block(live_ref_roles, brand, generation_mode)
        return f"{fresh_refs}\n\n{cleaned[seq_idx:].strip()}"

    # Upgrade unstructured or legacy single-paragraph prompt cleanly into the 4-part structure
    merged_visual = cleaned if cleaned else visual_beat
    return build_commercial_video_prompt(
        shot_title=shot_title,
        duration_seconds=duration_seconds,
        scene_heading=scene_heading,
        camera_angle=camera_angle,
        camera_trajectory=camera_trajectory,
        visual_beat=merged_visual,
        lighting_setup=lighting_setup,
        audio_cue=audio_cue,
        dialogue=dialogue,
        palette=palette,
        guidelines=guidelines,
        generation_mode=generation_mode,
        ref_roles=live_ref_roles,
        include_hero_product=include_hero_product,
        music_cue=music_cue,
        music_title=music_title,
        ad_format_id=ad_format_id,
        active_skill_ids=active_skill_ids,
    )
