"""Gemini-Native Production Skills Registry for BrandCraft Studio.

Loads all uniform Markdown skills directly from `<repo>/skills/{core,formats,specialists}/*.md`
so the `skills/` directory is the single live source of truth for:
- gemini-4-hydrogen (Director, Script, Storyboard Planning, Audio Direction, VLM QA)
- gemini-nano-banana-2.1 (Character/Location/Prop Reference Sheets & Multi-Ref Storyboard Frames)
- gemini-omni-1.2-flash (4-Part REFERENCES / SEQUENCE / EACH SHOT / SOUND Commercial Video)
- gemini-3.8-flash-tts + lyria-3.5 (Locked Single Brand Voice + Auto-Ducking Commercial Score)

All third-party model syntax (Seedance @image1, Genjutsu <<<image_1>>>, Higgsfield MCP, Kling,
Vidu, GPT Image, Veo, Midjourney) has been removed; every loaded skill is strictly Gemini-native.
"""

from __future__ import annotations

import logging
import re
from pathlib import Path
from typing import Any, Dict, List, Optional, Sequence, Tuple

logger = logging.getLogger("brandcraft.skills")

SKILLS_ROOT = Path(__file__).resolve().parents[2] / "skills"

# Canonical UI ordering; any extra Gemini .md skill dropped into core/formats/specialists
# is automatically discovered and appended alphabetically.
_CORE_ORDER = [
    "nano-banana-visual-bible",
    "cinema-continuity-camera",
    "omni-cinematic-core",
    "audio-pacing-ducking",
    "vlm-cinematographer-qa",
]

_FORMAT_ORDER = [
    "tv_spot_luxury",
    "beat_synced_ad",
    "unboxing_reveal",
    "product_demo",
    "origin_craft",
    "social_ugc",
    "explainer_infographic",
    "app_ui_promo",
]

_SPECIALIST_ORDER = [
    "ai_actor_emotion",
    "path_control_camera",
    "fashion_editorial",
    "claymation_stopmotion",
    "omni_storybook_collage",
    "vox_documentary",
    "painted_oil_film",
    "comic_graphic_novel",
    "anime_dynamic_action",
    "universal_multicam",
    "viral_remix_swap",
    "complex_motion_choreography",
    "two_character_blocking",
    "plate_to_video_compositing",
    "continuous_saga_chaining",
    "microdrama_serialized_hooks",
    "lipsync_music_performance",
    "gemini_model_routing",
]


def _parse_frontmatter_and_body(raw_text: str) -> Tuple[Dict[str, Any], str]:
    """Lightweight, zero-dependency YAML frontmatter parser for uniform skill .md files."""
    text = raw_text.lstrip("\ufeff")
    if not text.startswith("---"):
        return {}, text

    match = re.match(r"^---\s*\n(.*?)\n---\s*\n?(.*)$", text, flags=re.DOTALL)
    if not match:
        return {}, text

    fm_block, body = match.group(1), match.group(2)
    meta: Dict[str, Any] = {}
    lines = fm_block.splitlines()
    idx = 0
    while idx < len(lines):
        line = lines[idx]
        if not line.strip() or line.lstrip().startswith("#"):
            idx += 1
            continue
        kv = re.match(r"^([A-Za-z0-9_-]+)\s*:\s*(.*)$", line)
        if not kv:
            idx += 1
            continue
        key, val = kv.group(1).strip(), kv.group(2).strip()

        # Folded (>) or literal (|) multiline block scalar
        if val in (">", "|", ">-", "|-"):
            block_lines: List[str] = []
            idx += 1
            while idx < len(lines):
                nxt = lines[idx]
                if nxt.startswith((" ", "\t")):
                    block_lines.append(nxt.strip())
                    idx += 1
                elif not nxt.strip():
                    block_lines.append("")
                    idx += 1
                else:
                    break
            joiner = "\n" if val.startswith("|") else " "
            meta[key] = re.sub(r"\s+", " ", joiner.join(block_lines)).strip() if joiner == " " else "\n".join(block_lines).strip()
            continue

        # Inline bracket array: [A, B, C]
        if val.startswith("[") and val.endswith("]"):
            inner = val[1:-1].strip()
            meta[key] = [
                item.strip().strip('"').strip("'")
                for item in inner.split(",")
                if item.strip()
            ] if inner else []
        elif val.lower() in ("true", "false"):
            meta[key] = val.lower() == "true"
        else:
            meta[key] = val.strip('"').strip("'")
        idx += 1

    return meta, body


def _parse_directives(body: str) -> Dict[str, str]:
    """Extracts `### <Title>` subsections inside `## Prompt Directives`."""
    section_match = re.search(
        r"^##\s+Prompt Directives\s*\n(.*?)(?=^##\s+|\Z)",
        body,
        flags=re.MULTILINE | re.DOTALL,
    )
    if not section_match:
        return {}
    block = section_match.group(1)
    directives: Dict[str, str] = {}
    for sub in re.finditer(
        r"^###\s+([^\n]+)\n(.*?)(?=^###\s+|\Z)",
        block,
        flags=re.MULTILINE | re.DOTALL,
    ):
        heading = sub.group(1).strip().lower()
        content = sub.group(2).strip()
        directives[heading] = content
    return directives


def _ordered(items: List[Dict[str, Any]], preferred_ids: Sequence[str]) -> List[Dict[str, Any]]:
    rank = {sid: i for i, sid in enumerate(preferred_ids)}
    return sorted(items, key=lambda x: (rank.get(x["id"], 999), x["id"]))


def _load_skills_from_disk() -> Tuple[List[Dict[str, Any]], List[Dict[str, Any]], List[Dict[str, Any]]]:
    """Loads all Gemini-native `.md` skill files from skills/{core,formats,specialists}/."""
    core_list: List[Dict[str, Any]] = []
    format_list: List[Dict[str, Any]] = []
    specialist_list: List[Dict[str, Any]] = []

    allowed_subdirs = (
        ("core", "core"),
        ("formats", "ad_format"),
        ("specialists", "specialist"),
    )

    for subdir, default_kind in allowed_subdirs:
        folder = (SKILLS_ROOT / subdir).resolve()
        if not folder.is_dir() or SKILLS_ROOT.resolve() not in folder.parents:
            continue
        for md_path in sorted(folder.glob("*.md")):
            if md_path.name.lower() == "readme.md":
                continue
            try:
                raw = md_path.read_text(encoding="utf-8")
                meta, body = _parse_frontmatter_and_body(raw)
                directives = _parse_directives(body)
                sid = str(meta.get("id") or md_path.stem).strip()
                if not sid:
                    continue
                rel_file = f"skills/{subdir}/{md_path.name}"
                kind = str(meta.get("kind") or default_kind).strip()
                when_to_use = str(meta.get("when_to_use") or meta.get("description") or "").strip()
                description = str(meta.get("description") or when_to_use).strip()
                stages = meta.get("stages") if isinstance(meta.get("stages"), list) else []
                models = meta.get("gemini_models") if isinstance(meta.get("gemini_models"), list) else []
                adapted_from = str(meta.get("adapted_from") or "").strip()
                source_files = [s.strip() for s in adapted_from.split(",") if s.strip()] if adapted_from else [rel_file]

                if kind == "core":
                    core_list.append({
                        "id": sid,
                        "name": str(meta.get("name") or sid),
                        "stages": stages,
                        "models": models,
                        "whenToUse": when_to_use,
                        "summary": description,
                        "adaptation": when_to_use,
                        "skillFile": rel_file,
                        "sourceFiles": source_files,
                        "directives": directives,
                    })
                elif kind == "ad_format":
                    format_list.append({
                        "id": sid,
                        "name": str(meta.get("name") or sid),
                        "badge": str(meta.get("badge") or "Commercial"),
                        "sourceSkill": rel_file,
                        "skillFile": rel_file,
                        "whenToUse": when_to_use,
                        "description": description,
                        "recommendedTransition": str(meta.get("recommended_transition") or "crossfade"),
                        "recommendedMusicPreset": str(meta.get("recommended_music_preset") or "luxury_minimal"),
                        "scriptDirective": directives.get("script directive", ""),
                        "cutCraftHint": directives.get("cut craft directive", ""),
                        "directives": directives,
                    })
                else:
                    specialist_list.append({
                        "id": sid,
                        "name": str(meta.get("name") or sid),
                        "category": str(meta.get("category") or "Director"),
                        "stages": stages,
                        "sourceFile": rel_file,
                        "skillFile": rel_file,
                        "whenToUse": when_to_use,
                        "description": description,
                        "visualDirective": directives.get("visual directive", ""),
                        "videoDirective": directives.get("video directive", ""),
                        "directives": directives,
                    })
            except Exception as exc:
                logger.warning("Failed to parse skill markdown %s: %s", md_path, exc)

    return (
        _ordered(core_list, _CORE_ORDER),
        _ordered(format_list, _FORMAT_ORDER),
        _ordered(specialist_list, _SPECIALIST_ORDER),
    )


CORE_SKILLS, AD_FORMATS, SPECIALIST_SKILLS = _load_skills_from_disk()
CORE_SKILLS_BY_ID: Dict[str, Dict[str, Any]] = {s["id"]: s for s in CORE_SKILLS}
AD_FORMATS_BY_ID: Dict[str, Dict[str, Any]] = {f["id"]: f for f in AD_FORMATS}
SPECIALIST_SKILLS_BY_ID: Dict[str, Dict[str, Any]] = {s["id"]: s for s in SPECIALIST_SKILLS}

logger.info(
    "Loaded %d core, %d ad-format, and %d specialist Gemini skills from %s",
    len(CORE_SKILLS),
    len(AD_FORMATS),
    len(SPECIALIST_SKILLS),
    SKILLS_ROOT,
)


def reload_skills() -> Dict[str, int]:
    """Reloads all skill .md files from disk into memory."""
    global CORE_SKILLS, AD_FORMATS, SPECIALIST_SKILLS
    global CORE_SKILLS_BY_ID, AD_FORMATS_BY_ID, SPECIALIST_SKILLS_BY_ID
    CORE_SKILLS, AD_FORMATS, SPECIALIST_SKILLS = _load_skills_from_disk()
    CORE_SKILLS_BY_ID = {s["id"]: s for s in CORE_SKILLS}
    AD_FORMATS_BY_ID = {f["id"]: f for f in AD_FORMATS}
    SPECIALIST_SKILLS_BY_ID = {s["id"]: s for s in SPECIALIST_SKILLS}
    return {
        "core": len(CORE_SKILLS),
        "formats": len(AD_FORMATS),
        "specialists": len(SPECIALIST_SKILLS),
    }


def resolve_ad_format(ad_format_id: Optional[str]) -> Dict[str, Any]:
    if ad_format_id and ad_format_id in AD_FORMATS_BY_ID:
        return AD_FORMATS_BY_ID[ad_format_id]
    if AD_FORMATS:
        return AD_FORMATS[0]
    return {
        "id": "tv_spot_luxury",
        "name": "Cinematic TV Spot",
        "badge": "Brand Film",
        "sourceSkill": "skills/formats/tv-spot-luxury.md",
        "skillFile": "skills/formats/tv-spot-luxury.md",
        "whenToUse": "Flagship brand films with editorial pacing.",
        "description": "Atmospheric setup -> tactile macro -> emotional payoff -> hero lockup.",
        "recommendedTransition": "crossfade",
        "recommendedMusicPreset": "luxury_minimal",
        "scriptDirective": "AD FORMAT — CINEMATIC TV SPOT: Setup -> Macro -> Payoff -> Hero Lockup.",
        "cutCraftHint": "Hold wide shots >= 1.5s; favor smooth Crossfades into Hero Lockup.",
    }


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
    """Returns the complete Gemini-native skills catalog for the UI Skills Drawer and Step 3 Ad Format bar."""
    return {
        "coreSkills": [
            {
                "id": s["id"],
                "name": s["name"],
                "stages": s["stages"],
                "models": s["models"],
                "sourceFiles": s["sourceFiles"],
                "skillFile": s["skillFile"],
                "whenToUse": s["whenToUse"],
                "adaptation": s["adaptation"],
                "summary": s["summary"],
            }
            for s in CORE_SKILLS
        ],
        "adFormats": [
            {
                "id": f["id"],
                "name": f["name"],
                "badge": f["badge"],
                "sourceSkill": f["sourceSkill"],
                "skillFile": f["skillFile"],
                "whenToUse": f["whenToUse"],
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
                "skillFile": s["skillFile"],
                "whenToUse": s["whenToUse"],
                "description": s["description"],
            }
            for s in SPECIALIST_SKILLS
        ],
    }


def _core_directive(skill_id: str, subsection: str, fallback: str) -> str:
    sk = CORE_SKILLS_BY_ID.get(skill_id)
    if sk:
        val = (sk.get("directives") or {}).get(subsection.lower(), "").strip()
        if val:
            return val
    return fallback


def get_script_skill_directive(ad_format_id: Optional[str], active_skill_ids: Optional[Sequence[str]] = None) -> str:
    """Combines selected Ad Format blueprint + Cinema Continuity & Camera Bible + active specialist skills for Step 3 Script."""
    fmt = resolve_ad_format(ad_format_id)
    specialists = resolve_specialist_skills(active_skill_ids)
    cinema_rule = _core_directive(
        "cinema-continuity-camera",
        "script directive",
        "CINEMA CONTINUITY & CAMERA BIBLE: Build deliberate visual contrast across scenes "
        "(Wide establishing -> Macro detail -> Medium narrative/reaction -> Symmetrical Hero Lockup). "
        "Keep voiceover tight and breathable (<= 8 words per 3 seconds of scene runtime).",
    )
    parts = [fmt["scriptDirective"], cinema_rule]
    for sp in specialists:
        parts.append(f"ACTIVE SPECIALIST SKILL ({sp['name']}): {sp['description']}")
    return "\n".join(p for p in parts if p)


def get_asset_skill_directive(
    category: str,
    active_skill_ids: Optional[Sequence[str]] = None,
) -> str:
    """Returns Nano Banana 2.1 Visual Bible rules + active style-pack directives for Step 4 Assets."""
    sub_map = {
        "character": (
            "character asset directive",
            "NANO BANANA 2.1 VISUAL BIBLE (Character): Write concrete narrative visual details rather than keyword soup. "
            "2-panel layout (left: close-up portrait; right: full-body front view).",
        ),
        "location": (
            "location asset directive",
            "NANO BANANA 2.1 VISUAL BIBLE (Location): Maintain strict spatial continuity across all 4 quadrants of the 2x2 sheet.",
        ),
        "prop": (
            "prop asset directive",
            "NANO BANANA 2.1 VISUAL BIBLE (Prop): Isolate ONE single physical prop cleanly with zero duplicate items or hands.",
        ),
    }
    sub_key, default_rule = sub_map.get(
        category,
        (
            "storyboard visual directive",
            "NANO BANANA 2.1 VISUAL BIBLE: Stateless, concrete full-sentence visual clarity with zero clutter.",
        ),
    )
    base_rule = _core_directive("nano-banana-visual-bible", sub_key, default_rule)
    extra = [sp["visualDirective"] for sp in resolve_specialist_skills(active_skill_ids) if sp.get("visualDirective")]
    return " ".join([base_rule, *extra]).strip()


def get_storyboard_skill_directive(
    ad_format_id: Optional[str],
    active_skill_ids: Optional[Sequence[str]] = None,
) -> str:
    """Returns Camera Bible shot contrast + Nano Banana clarity + active visual skills for Step 5 Storyboard."""
    fmt = resolve_ad_format(ad_format_id)
    specialists = resolve_specialist_skills(active_skill_ids)
    cam_rule = _core_directive(
        "cinema-continuity-camera",
        "storyboard visual directive",
        "CINEMA CONTINUITY & CAMERA BIBLE: Vary shot scale deliberately across consecutive frames "
        "(WS/MWS establishing -> MS/OTS narrative -> CU/ECU macro detail -> Hero Lockup).",
    )
    nb_rule = _core_directive("nano-banana-visual-bible", "storyboard visual directive", "")
    parts = [cam_rule]
    if nb_rule:
        parts.append(nb_rule)
    parts.append(f"AD FORMAT PACING ({fmt['name']}): {fmt['cutCraftHint']}")
    for sp in specialists:
        if sp.get("visualDirective"):
            parts.append(sp["visualDirective"])
    return "\n".join(p for p in parts if p)


def get_video_skill_directive(
    ad_format_id: Optional[str],
    active_skill_ids: Optional[Sequence[str]] = None,
    has_character: bool = False,
) -> str:
    """
    Returns Gemini Omni Cinematic Core rules + active specialist skill directives
    loaded from `skills/` to fit cleanly inside the 4-part REFERENCES / SEQUENCE / EACH SHOT / SOUND structure.
    """
    fmt = resolve_ad_format(ad_format_id)
    specialists = resolve_specialist_skills(active_skill_ids)
    omni_rule = _core_directive(
        "omni-cinematic-core",
        "video directive",
        "GEMINI OMNI CINEMATIC CORE RULES: One shot = one job; physical verbs over hype adjectives; "
        "single active prop isolation; clean hand physics and anti-bleed framing.",
    )
    lines = [
        omni_rule,
        f"- AD FORMAT RHYTHM ({fmt['name']}): {fmt['cutCraftHint']}",
    ]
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
    audio_rule = _core_directive(
        "audio-pacing-ducking",
        "audio directive",
        "NARRATION TIMING LAW: keep spoken lines ultra-crisp (<= 8 words per 3 seconds of clip runtime) "
        "and pair spoken clips with 'duck' while leaving hero reveals open for 'swell'.",
    )
    return (
        f"AUDIO & PACING SKILL ({fmt['name']}): Recommended score family = '{fmt['recommendedMusicPreset']}'. "
        f"{fmt['cutCraftHint']} {audio_rule}"
    )


def get_audit_skill_directive() -> str:
    """Returns VLM Cinematographer QA + 6 Gemini Omni Failure Diagnostics for Step 8 Brand Audit."""
    return _core_directive(
        "vlm-cinematographer-qa",
        "audit directive",
        "VLM CINEMATOGRAPHER QA: Inspect every frame for Product Geometry Drift, Character Drift, "
        "Prop Multiplication, Background Bleed, Hand Physics Failure, and Flat Motion.",
    )
