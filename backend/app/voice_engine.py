"""Single Locked Brand Voice Engine: curated Gemini 3.8 Flash TTS narrator personas + prompt locking."""

from __future__ import annotations

import base64
import logging
import os
import re
import uuid
from typing import Any, Dict, List, Optional

from .database import insert_media_asset
from .gemini_client import generate_gemini_tts, is_gemini_configured
from .models import BrandVoiceConfig, VoiceSynthesizeRequest
from .security import (
    RENDERS_DIR,
    safe_resolve_path,
)

logger = logging.getLogger("brandcraft.voice")

VOICE_PRESETS: List[Dict[str, Any]] = [
    {
        "id": "Kore",
        "name": "Kore",
        "label": "Firm & Editorial",
        "description": "Poised, warm, luxury commercial narration with composed authority.",
        "defaultStyle": "Warm, poised, cinema-grade commercial narration with measured pacing",
        "genderHint": "female",
        "speechRate": 0.94,
        "speechPitch": 1.0,
    },
    {
        "id": "Aoede",
        "name": "Aoede",
        "label": "Warm & Storyteller",
        "description": "Breezy, expressive storytelling voice ideal for heartfelt & lifestyle films.",
        "defaultStyle": "Warm, luminous, gentle storyteller cadence with natural intimacy",
        "genderHint": "female",
        "speechRate": 0.96,
        "speechPitch": 1.06,
    },
    {
        "id": "Fenrir",
        "name": "Fenrir",
        "label": "Deep & Cinematic",
        "description": "Resonant, bold baritone suited for flagship reveals and dramatic hooks.",
        "defaultStyle": "Deep, commanding, resonant cinematic voiceover with quiet gravitas",
        "genderHint": "male",
        "speechRate": 0.91,
        "speechPitch": 0.84,
    },
    {
        "id": "Charon",
        "name": "Charon",
        "label": "Calm & Technical",
        "description": "Crisp, informative precision for industrial design and hardware launches.",
        "defaultStyle": "Crisp, calm, informative studio narration with clean articulation",
        "genderHint": "male",
        "speechRate": 0.98,
        "speechPitch": 0.92,
    },
    {
        "id": "Leda",
        "name": "Leda",
        "label": "Youthful & Bright",
        "description": "Fresh, articulate, approachable delivery for modern consumer campaigns.",
        "defaultStyle": "Fresh, bright, effortless modern commercial read",
        "genderHint": "female",
        "speechRate": 1.02,
        "speechPitch": 1.08,
    },
    {
        "id": "Puck",
        "name": "Puck",
        "label": "Upbeat & Playful",
        "description": "Charming, energetic, whimsical tone for animated and family stories.",
        "defaultStyle": "Warm, playful, lively storybook narration with gentle sparkle",
        "genderHint": "male",
        "speechRate": 1.04,
        "speechPitch": 1.05,
    },
]

VOICE_PRESETS_BY_ID: Dict[str, Dict[str, Any]] = {v["id"]: v for v in VOICE_PRESETS}


def list_voice_presets() -> List[Dict[str, Any]]:
    """Returns curated studio voice personas for Step 3 selection."""
    return VOICE_PRESETS


def resolve_voice_preset(voice_id: Optional[str]) -> Dict[str, Any]:
    """Resolves a voice ID safely to an allow-listed studio voice preset."""
    if voice_id and voice_id in VOICE_PRESETS_BY_ID:
        return VOICE_PRESETS_BY_ID[voice_id]
    return VOICE_PRESETS[0]


def clean_narration_text(raw: str) -> str:
    """Strips screenplay speaker prefixes & quotes into clean verbatim text for TTS."""
    text = (raw or "").strip()
    if not text:
        return ""
    # Convert screenplay summary like `NARRATOR (V.O.) (calm): "Hello world"` -> `Hello world`
    parts = [p.strip() for p in text.split("|") if p.strip()]
    cleaned_parts: List[str] = []
    for part in parts:
        # Remove leading ALLCAPS speaker + optional parenthetical + colon
        stripped = re.sub(
            r"^[A-Z][A-Z0-9 .'\-]{1,28}(?:\s*\([^)]{1,40}\))*\s*:\s*",
            "",
            part,
        ).strip()
        stripped = stripped.strip('"').strip("'").strip()
        if stripped:
            cleaned_parts.append(stripped)
    joined = " ".join(cleaned_parts) if cleaned_parts else text
    return re.sub(r"\s+", " ", joined).strip()[:1200]


def build_voice_prompt_directive(
    brand_voice: Optional[BrandVoiceConfig],
    dialogue: str = "",
) -> str:
    """
    Produces a consistent audio/voice directive applied identically across EVERY clip
    so voices never drift between shots.
    """
    voice = brand_voice or BrandVoiceConfig()
    preset = resolve_voice_preset(voice.voiceId)
    voice_name = preset["name"]
    voice_label = voice.voiceLabel or preset["label"]
    voice_style = (voice.voiceStyle or preset["defaultStyle"]).strip()
    spoken = clean_narration_text(dialogue)

    if voice.voiceMode == "dedicated_vo":
        return (
            "Audio: Rich natural ambient soundscape and subtle cinematic score ONLY; "
            f"NO spoken dialogue or narrator voice inside the video track "
            f"(locked single brand voiceover '{voice_name}' will be laid continuously across all clips)."
        )

    # Embedded Clip Voice mode: enforce the exact same locked single voice verbatim across every clip
    if spoken:
        return (
            f"Audio: Consistent single narrator voice locked across ALL clips — "
            f"Voice '{voice_name}' ({voice_label}), delivery: {voice_style}. "
            f'Spoken narration: "{spoken[:220]}". Subtle supporting natural ambience.'
        )
    return (
        f"Audio: Subtle natural ambient soundscape matching the scene; if any brief vocal warmth occurs, "
        f"keep strictly consistent with locked brand voice '{voice_name}' ({voice_label}: {voice_style})."
    )


def synthesize_brand_voice(req: VoiceSynthesizeRequest) -> Dict[str, Any]:
    """
    Synthesizes speech using the single locked brand voice:
    - Live Mode (GEMINI_API_KEY configured): calls Gemini 3.8 Flash TTS (`gemini-3.8-flash-tts`)
      via Interactions API (`annotations: [{"type": "speech_metadata", ...}]`, `speech_config` list)
      and persists the returned WAV (`audio/wav`) securely under a random UUID.
    - Studio Preview Mode (no key): returns clean structured playback metadata for immediate
      in-browser SpeechSynthesis auditioning.
    """
    preset = resolve_voice_preset(req.voiceId)
    voice_name = preset["name"]
    voice_style = (req.voiceStyle or preset["defaultStyle"]).strip()[:300]
    clean_text = clean_narration_text(req.text)
    if not clean_text:
        brand = (req.brandName or "BrandCraft Studio").strip()
        clean_text = f"{brand}. Crafted with unmistakable permanence in every frame."

    if not is_gemini_configured():
        return {
            "mode": "browser_speech_preview",
            "model": "Browser Voice Audition (Connect GCP Project or GEMINI_API_KEY for Gemini 3.8 Flash TTS)",
            "voiceId": preset["id"],
            "voiceName": voice_name,
            "voiceStyle": voice_style,
            "text": clean_text,
            "voiceProfile": {
                "genderHint": preset["genderHint"],
                "speechRate": preset["speechRate"],
                "speechPitch": preset["speechPitch"],
            },
            "asset": None,
        }

    raw_audio, mime_type, tts_model = generate_gemini_tts(
        text=clean_text,
        voice_name=voice_name,
        voice_style=voice_style,
        timeout_seconds=90,
    )
    ext = ".wav" if "wav" in mime_type else ".mp3" if "mpeg" in mime_type or "mp3" in mime_type else ".wav"

    asset_id = uuid.uuid4().hex
    stored = f"{asset_id}{ext}"
    out_path = safe_resolve_path(RENDERS_DIR, stored)
    out_path.write_bytes(raw_audio)
    try:
        os.chmod(out_path, 0o600)
    except OSError:
        pass

    safe_label = re.sub(r"[^A-Za-z0-9_\-]", "_", req.label or f"vo_{voice_name.lower()}")[:50] or "brand_vo"
    asset = insert_media_asset(
        asset_id=asset_id,
        category="voiceover",
        original_name=f"{safe_label}{ext}",
        stored_filename=stored,
        mime_type="audio/wav" if ext == ".wav" else mime_type,
        size_bytes=len(raw_audio),
        width=None,
        height=None,
    )

    return {
        "mode": "live_gemini_tts",
        "model": tts_model,
        "voiceId": preset["id"],
        "voiceName": voice_name,
        "voiceStyle": voice_style,
        "text": clean_text,
        "voiceProfile": {
            "genderHint": preset["genderHint"],
            "speechRate": preset["speechRate"],
            "speechPitch": preset["speechPitch"],
        },
        "asset": asset,
    }
