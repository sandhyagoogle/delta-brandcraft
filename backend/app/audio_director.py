"""AI Audio Director Agent: selects optimal brand voice, writes timed per-clip narration, and designs dynamic music ducking."""

from __future__ import annotations

import json
import logging
import re
from typing import Any, Dict, List, Optional

from .gemini_client import create_gemini_client
from .models import DirectAudioPlanRequest, GenerateMusicRequest
from .music_engine import MUSIC_PRESETS, MUSIC_PRESETS_BY_ID, generate_commercial_music, resolve_music_preset
from .security import sanitize_error
from .skills_registry import get_audio_skill_directive, resolve_ad_format
from .voice_engine import VOICE_PRESETS, VOICE_PRESETS_BY_ID, resolve_voice_preset

logger = logging.getLogger("brandcraft.audio_director")


def _extract_json_block(text: str) -> Optional[Dict[str, Any]]:
    """Extracts the outermost JSON object from model output safely."""
    if not text:
        return None
    cleaned = text.strip()
    if cleaned.startswith("```"):
        cleaned = re.sub(r"^```(?:json)?\s*", "", cleaned)
        cleaned = re.sub(r"\s*```$", "", cleaned)
    try:
        parsed = json.loads(cleaned)
        if isinstance(parsed, dict):
            return parsed
    except json.JSONDecodeError:
        pass
    start = cleaned.find("{")
    end = cleaned.rfind("}")
    if start >= 0 and end > start:
        try:
            parsed = json.loads(cleaned[start : end + 1])
            if isinstance(parsed, dict):
                return parsed
        except json.JSONDecodeError:
            return None
    return None


def _flatten_clip_targets(req: DirectAudioPlanRequest) -> List[Dict[str, Any]]:
    """Builds the ordered list of clip targets (storyboard frames if present, else scenes)."""
    targets: List[Dict[str, Any]] = []
    idx = 1
    for shot in req.shots:
        if shot.frames:
            for fi, frame in enumerate(shot.frames):
                existing_vo = frame.voiceoverText or (shot.dialogue if fi == 0 else "")
                targets.append({
                    "clipNumber": idx,
                    "shotId": shot.id,
                    "frameId": frame.id,
                    "title": frame.title,
                    "sceneHeading": shot.sceneHeading or shot.title,
                    "durationSeconds": shot.durationSeconds,
                    "visual": frame.visualPrompt or shot.scriptAction or shot.backgroundScene,
                    "existingVoiceover": existing_vo,
                    "isHero": frame.featuresHeroProduct,
                })
                idx += 1
        else:
            targets.append({
                "clipNumber": idx,
                "shotId": shot.id,
                "frameId": None,
                "title": shot.title,
                "sceneHeading": shot.sceneHeading or shot.title,
                "durationSeconds": shot.durationSeconds,
                "visual": shot.scriptAction or shot.backgroundScene,
                "existingVoiceover": shot.dialogue or "",
                "isHero": True,
            })
            idx += 1
    return targets


def _heuristic_audio_direction(req: DirectAudioPlanRequest, targets: List[Dict[str, Any]]) -> Dict[str, Any]:
    """
    Deterministic commercial audio direction fallback when offline or in Preview mode.
    Analyzes brand voice/tone, product keywords, and clip count to choose authentic voice,
    music preset, timed narration, and dynamic rise/ducking cues.
    """
    g = req.styleGuidelines
    blob = " ".join([
        g.brandName,
        g.tagline,
        g.voiceAndTone,
        g.brandStory,
        req.campaignConcept,
        req.scriptText[:800],
    ]).lower()

    # Select optimal voice persona + music preset by brand mood
    if any(w in blob for w in ("nike", "run", "sprint", "athlet", "sport", "kinetic", "energy", "speed", "momentum")):
        voice_id, music_id = "Leda", "kinetic_athletic"
        voice_rationale = "Selected Leda for crisp, kinetic athletic drive that matches fast-paced visual momentum."
        music_rationale = "Momentum Drive delivers a propulsive rhythmic bass bed that ducks tightly under punchy voice lines and surges between cuts."
    elif req.adFormat == "beat_synced_ad":
        voice_id, music_id = "Leda", "kinetic_athletic"
        voice_rationale = "Selected Leda for crisp, beat-tight commercial delivery matching Beat-Synced Brand Ad pacing."
        music_rationale = "Momentum Drive locks energetic rhythmic momentum to cuts while ducking tightly under concise narration."
    elif req.adFormat == "social_ugc":
        voice_id, music_id = "Puck", "playful_spark"
        voice_rationale = "Selected Puck for bright, approachable social-native energy that hooks viewers in the first second."
        music_rationale = "Bright Pop Spark adds buoyant modern bounce that ducks cleanly under conversational VO."
    elif any(w in blob for w in ("apple", "iphone", "leica", "titanium", "precision", "tech", "hardware", "camera", "optics", "xbox")):
        voice_id, music_id = "Charon", "tech_keynote"
        voice_rationale = "Selected Charon for calm, minimalist precision and effortless keynote authority."
        music_rationale = "Titanium Pulse provides clean architectural synth texture with open midrange space for crisp voiceover clarity."
    elif any(w in blob for w in ("playstation", "ps5", "rolex", "summit", "epic", "cinematic", "porsche", "power", "crown")):
        voice_id, music_id = "Fenrir", "cinematic_epic"
        voice_rationale = "Selected Fenrir for deep, resonant baritone gravitas suited to flagship reveals."
        music_rationale = "Horizon Swell builds dramatic orchestral tension, dipping cleanly beneath narration before swelling into hero product reveals."
    elif any(w in blob for w in ("nintendo", "playful", "coca-cola", "magic", "joy", "spark", "family", "frog", "kiki", "bright")):
        voice_id, music_id = "Puck", "playful_spark"
        voice_rationale = "Selected Puck for warm, upbeat storytelling energy that feels welcoming and memorable."
        music_rationale = "Bright Pop Spark adds buoyant melodic sparkle that lifts during visual reveals and tucks politely under narration."
    elif any(w in blob for w in ("ray-ban", "sun", "beach", "warm", "story", "acoustic", "golden", "mediterranean")):
        voice_id, music_id = "Aoede", "warm_editorial"
        voice_rationale = "Selected Aoede for luminous, human storytelling warmth with effortless flow."
        music_rationale = "Golden Hour Acoustic pairs warm organic plucks with gentle dynamic swells around each spoken phrase."
    else:
        voice_id, music_id = "Kore", "luxury_minimal"
        voice_rationale = "Selected Kore for poised, composed editorial authority calibrated to luxury commercial storytelling."
        music_rationale = "Obsidian Minimal lays an intimate felt-piano and cello bed that ducks smoothly under narration and breathes into the finale."

    vp = resolve_voice_preset(voice_id)
    mp = resolve_music_preset(music_id)
    brand = (g.brandName or "Your Brand").strip()
    tagline = (g.tagline or "Crafted without compromise.").strip().rstrip(".")

    # Build timed narration + dynamic music duck/swell plan across clips
    clip_plan: List[Dict[str, Any]] = []
    n = len(targets)
    for i, t in enumerate(targets):
        existing = (t["existingVoiceover"] or "").strip()
        is_first = i == 0
        is_last = i == n - 1
        # On 4+ clip spots, intentionally leave 1 dramatic middle hero clip open so music swells prominently!
        is_music_breather = n >= 4 and i == n - 2 and not existing

        if existing:
            vo_text = existing
            cue = "duck"
            level = mp["defaultDuckedVolume"]
            note = "Music ducks smoothly beneath existing script narration and lifts on the tail."
        elif is_music_breather:
            vo_text = ""
            cue = "swell"
            level = min(0.88, mp["defaultBaseVolume"] + 0.14)
            note = "Intentional breathing beat — no voiceover so the musical score swells up for visual impact."
        elif is_first:
            vo_text = f"Meet the new expression of {brand}."
            cue = "build"
            level = mp["defaultDuckedVolume"]
            note = "Score enters cleanly, ducks under the opening hook, and builds momentum."
        elif is_last:
            vo_text = f"{brand}. {tagline}."
            cue = "resolve"
            level = mp["defaultDuckedVolume"]
            note = "Music dips for the signature sign-off, then swells and resolves through the branded end-card."
        else:
            short_title = re.sub(r"[^A-Za-z0-9 '\-]", "", t["title"]).strip().lower()
            vo_text = f"Every contour engineered for {short_title or 'unmistakable presence'}."
            cue = "duck"
            level = mp["defaultDuckedVolume"]
            note = "Music lowers cleanly under narration so every word cuts through effortlessly."

        clip_plan.append({
            "shotId": t["shotId"],
            "frameId": t["frameId"],
            "clipNumber": t["clipNumber"],
            "clipTitle": t["title"],
            "voiceoverText": vo_text,
            "musicCue": cue,
            "musicLevelHint": round(float(level), 2),
            "directorNote": note,
        })

    return {
        "voiceId": vp["id"],
        "voiceStyle": vp["defaultStyle"],
        "voiceRationale": voice_rationale,
        "musicPresetId": mp["id"],
        "musicTitle": f"{brand} — {mp['title']}",
        "musicGenre": mp["genre"],
        "musicMood": mp["mood"],
        "musicBpm": mp["bpm"],
        "musicInstruments": mp["instruments"],
        "musicPrompt": mp["defaultPrompt"],
        "musicRationale": music_rationale,
        "baseVolume": mp["defaultBaseVolume"],
        "duckedVolume": mp["defaultDuckedVolume"],
        "attackMs": 260,
        "releaseMs": 520,
        "clipPlan": clip_plan,
    }


def direct_commercial_audio(req: DirectAudioPlanRequest) -> Dict[str, Any]:
    """
    Runs the AI Audio Director Agent (`gemini-4-hydrogen`) to holistically decide:
    1. Best single locked narrator voice + delivery style
    2. Best instrumental background music direction + auto-ducking levels
    3. Timed per-clip narration lines + dynamic music rise/duck cues across every clip
    Optionally synthesizes the actual background music track immediately.
    """
    targets = _flatten_clip_targets(req)
    mode = "studio_heuristic"
    model_used = "BrandCraft Audio Director (Local Heuristic)"
    decision: Optional[Dict[str, Any]] = None

    created = create_gemini_client(timeout_seconds=60)
    if created:
        client, _ = created
        voice_catalog = "\n".join(
            f"- {v['id']} ({v['label']}, {v['genderHint']}): {v['description']}" for v in VOICE_PRESETS
        )
        music_catalog = "\n".join(
            f"- {m['id']} ({m['title']} · {m['genre']} · {m['bpm']} BPM): {m['mood']} — {m['instruments']}"
            for m in MUSIC_PRESETS
        )
        clip_summary = "\n".join(
            f"Clip {t['clipNumber']} (shotId={t['shotId']}, frameId={t['frameId'] or 'null'}, {t['durationSeconds']}s): "
            f"{t['title']} | Scene: {t['sceneHeading']} | Visual: {t['visual'][:180]} | Existing VO: {t['existingVoiceover'][:120] or '(none)'}"
            for t in targets
        )

        audio_skill = get_audio_skill_directive(req.adFormat)
        system_prompt = (
            "You are an award-winning Executive Commercial Audio Director working inside Google Flow / BrandCraft Studio. "
            "Your job is to cast ONE cohesive narrator voice, design ONE bespoke instrumental background music track, "
            "write crisp duration-calibrated commercial narration lines for the clips, and choreograph how the music rises "
            "(swells) and lowers (ducks) dynamically around the voice so the commercial sounds cinema-grade.\n\n"
            f"{audio_skill}\n\n"
            "STRICT RULES:\n"
            "1. Choose voiceId STRICTLY from the allowed voice catalog.\n"
            "2. Choose musicPresetId STRICTLY from the allowed music preset catalog, and write a rich bespoke instrumental musicPrompt (NO vocals/lyrics in music).\n"
            "3. Calibrate every voiceoverText line to fit comfortably inside the clip's duration (~2 words/second max) with breathing room.\n"
            "4. For 3+ clip commercials, consider leaving 1 dramatic visual clip with empty voiceoverText (\"\") and musicCue=\"swell\" so the music visibly & audibly swells UP, while spoken clips use musicCue=\"duck\", \"build\", or \"resolve\" so the music dips gracefully beneath the voice.\n"
            "5. Always honor the brand's tone and guardrails. Output ONLY valid JSON matching the exact schema."
        )

        user_prompt = (
            f"BRAND: {req.styleGuidelines.brandName}\n"
            f"TAGLINE: {req.styleGuidelines.tagline}\n"
            f"TONE: {req.styleGuidelines.voiceAndTone}\n"
            f"STORY: {req.styleGuidelines.brandStory}\n"
            f"AUDIENCE: {req.styleGuidelines.targetAudience}\n"
            f"CONCEPT: {req.campaignConcept}\n"
            f"VISUAL STYLE: {req.visualStyle}\n"
            f"SCRIPT EXCERPT:\n{(req.scriptText or '(No screenplay yet — infer from clips above)')[:1800]}\n\n"
            f"ALLOWED VOICES:\n{voice_catalog}\n\n"
            f"ALLOWED MUSIC PRESETS:\n{music_catalog}\n\n"
            f"CLIPS ({len(targets)}):\n{clip_summary}\n\n"
            "Return ONLY a JSON object with this exact shape:\n"
            "{\n"
            '  "voiceId": "Kore|Aoede|Fenrir|Charon|Leda|Puck",\n'
            '  "voiceStyle": "concise delivery direction",\n'
            '  "voiceRationale": "1-sentence explanation of why this voice fits",\n'
            '  "musicPresetId": "luxury_minimal|tech_keynote|kinetic_athletic|warm_editorial|cinematic_epic|playful_spark",\n'
            '  "musicTitle": "short score title",\n'
            '  "musicGenre": "genre label",\n'
            '  "musicMood": "mood summary",\n'
            '  "musicBpm": 96,\n'
            '  "musicInstruments": "comma-separated instruments",\n'
            '  "musicPrompt": "detailed instrumental-only score prompt (no vocals)",\n'
            '  "musicRationale": "1-sentence explanation of score + ducking interplay",\n'
            '  "baseVolume": 0.62,\n'
            '  "duckedVolume": 0.18,\n'
            '  "attackMs": 260,\n'
            '  "releaseMs": 520,\n'
            '  "clipPlan": [\n'
            '    {"shotId": "...", "frameId": null, "voiceoverText": "...", "musicCue": "duck|swell|build|resolve", "musicLevelHint": 0.18, "directorNote": "..."}\n'
            "  ]\n"
            "}"
        )

        try:
            interaction = client.interactions.create(
                model="gemini-4-hydrogen",
                input=user_prompt,
                system_instruction=system_prompt,
                generation_config={"thinking_level": "low", "max_output_tokens": 2048},
            )
            parsed = _extract_json_block(interaction.output_text or "")
            if parsed and isinstance(parsed.get("clipPlan"), list):
                decision = parsed
                mode = "live_gemini"
                model_used = "gemini-4-hydrogen"
        except Exception as exc:
            logger.warning("Live Audio Director fell back to heuristic: %s", sanitize_error(exc))

    if decision is None:
        decision = _heuristic_audio_direction(req, targets)

    # Validate & normalize every field strictly against allow-lists
    vp = resolve_voice_preset(str(decision.get("voiceId") or ""))
    mp = resolve_music_preset(str(decision.get("musicPresetId") or ""))

    base_vol = max(0.30, min(0.95, float(decision.get("baseVolume") or mp["defaultBaseVolume"])))
    ducked_vol = max(0.05, min(min(0.45, base_vol - 0.10), float(decision.get("duckedVolume") or mp["defaultDuckedVolume"])))
    bpm = max(60, min(150, int(decision.get("musicBpm") or mp["bpm"])))
    attack_ms = max(80, min(800, int(decision.get("attackMs") or 260)))
    release_ms = max(150, min(1400, int(decision.get("releaseMs") or 520)))

    brand_voice = {
        "voiceId": vp["id"],
        "voiceName": vp["name"],
        "voiceLabel": vp["label"],
        "voiceStyle": str(decision.get("voiceStyle") or vp["defaultStyle"]).strip()[:320],
        "voiceMode": "dedicated_vo",
    }

    # Align clipPlan cleanly back onto every target clip
    raw_plan = decision.get("clipPlan") or []
    plan_by_key: Dict[str, Dict[str, Any]] = {}
    for entry in raw_plan:
        if not isinstance(entry, dict):
            continue
        k = f"{entry.get('shotId') or ''}::{entry.get('frameId') or ''}"
        plan_by_key[k] = entry

    normalized_plan: List[Dict[str, Any]] = []
    for idx, t in enumerate(targets):
        k = f"{t['shotId']}::{t['frameId'] or ''}"
        entry = plan_by_key.get(k) or (raw_plan[idx] if idx < len(raw_plan) and isinstance(raw_plan[idx], dict) else {})
        vo_text = str(entry.get("voiceoverText") if "voiceoverText" in entry else t["existingVoiceover"] or "").strip()[:400]
        cue_raw = str(entry.get("musicCue") or ("duck" if vo_text else "swell")).lower().strip()
        cue = cue_raw if cue_raw in ("duck", "swell", "build", "resolve") else ("duck" if vo_text else "swell")
        default_hint = ducked_vol if vo_text else min(0.9, base_vol + 0.10)
        try:
            level_hint = max(0.05, min(1.0, float(entry.get("musicLevelHint", default_hint))))
        except (TypeError, ValueError):
            level_hint = default_hint
        normalized_plan.append({
            "shotId": t["shotId"],
            "frameId": t["frameId"],
            "clipNumber": t["clipNumber"],
            "clipTitle": t["title"],
            "voiceoverText": vo_text,
            "musicCue": cue,
            "musicLevelHint": round(level_hint, 2),
            "directorNote": str(entry.get("directorNote") or ("Ducks beneath narration" if vo_text else "Swells into open visual beat")).strip()[:220],
        })

    music_title = str(decision.get("musicTitle") or f"{req.styleGuidelines.brandName} — {mp['title']}").strip()[:100]
    music_genre = str(decision.get("musicGenre") or mp["genre"]).strip()[:100]
    music_mood = str(decision.get("musicMood") or mp["mood"]).strip()[:160]
    music_instruments = str(decision.get("musicInstruments") or mp["instruments"]).strip()[:240]
    music_prompt = str(decision.get("musicPrompt") or mp["defaultPrompt"]).strip()[:1000]

    music_config: Dict[str, Any] = {
        "enabled": True,
        "presetId": mp["id"],
        "title": music_title,
        "genre": music_genre,
        "mood": music_mood,
        "bpm": bpm,
        "instruments": music_instruments,
        "prompt": music_prompt,
        "source": "studio_synth",
        "audioAssetId": None,
        "audioUrl": None,
        "autoDuck": True,
        "baseVolume": round(base_vol, 2),
        "duckedVolume": round(ducked_vol, 2),
        "attackMs": attack_ms,
        "releaseMs": release_ms,
    }
    music_asset = None
    music_mode = "not_generated"
    music_model = None
    fallback_note = None

    if req.generateMusicTrack:
        total_dur = max(16, min(30, sum(int(t["durationSeconds"]) for t in targets) + 4))
        gen = generate_commercial_music(
            GenerateMusicRequest(
                presetId=mp["id"],
                title=music_title,
                genre=music_genre,
                mood=music_mood,
                bpm=bpm,
                instruments=music_instruments,
                prompt=music_prompt,
                durationSeconds=total_dur,
                brandName=req.styleGuidelines.brandName,
            )
        )
        music_config.update(gen["music"])
        music_config["baseVolume"] = round(base_vol, 2)
        music_config["duckedVolume"] = round(ducked_vol, 2)
        music_config["attackMs"] = attack_ms
        music_config["releaseMs"] = release_ms
        music_asset = gen["asset"]
        music_mode = gen["mode"]
        music_model = gen["model"]
        fallback_note = gen.get("fallbackNote")

    return {
        "mode": mode,
        "model": model_used,
        "brandVoice": brand_voice,
        "voiceRationale": str(decision.get("voiceRationale") or "").strip()[:300],
        "brandMusic": music_config,
        "musicRationale": str(decision.get("musicRationale") or "").strip()[:300],
        "musicGenerationMode": music_mode,
        "musicModel": music_model,
        "musicFallbackNote": fallback_note,
        "musicAsset": music_asset,
        "clipPlan": normalized_plan,
    }
