"""Commercial Background Music Engine: Lyria 3.5 AI Score + Curated Presets + Warm Stereo Studio Synth."""

from __future__ import annotations

import array
import io
import logging
import math
import os
import re
import uuid
import wave
from typing import Any, Dict, List, Optional, Tuple

from .database import insert_media_asset
from .gemini_client import generate_gemini_music, is_gemini_configured
from .models import GenerateMusicRequest
from .security import RENDERS_DIR, safe_resolve_path, sanitize_error

logger = logging.getLogger("brandcraft.music")

MUSIC_PRESETS: List[Dict[str, Any]] = [
    {
        "id": "luxury_minimal",
        "title": "Obsidian Minimal",
        "genre": "Minimalist Luxury Score",
        "mood": "Poised, sculptural, warm restraint",
        "bpm": 86,
        "instruments": "Felt piano, warm sustained cello, deep sub-bass pad, subtle shimmer",
        "defaultPrompt": "Minimalist luxury commercial score with intimate felt piano, warm sustained cello pad, subtle architectural shimmer, calm poised motion, strictly instrumental, no vocals.",
        "defaultBaseVolume": 0.60,
        "defaultDuckedVolume": 0.17,
        "chordProgression": [
            [146.83, 220.00, 261.63, 329.63],  # Dm9
            [116.54, 174.61, 220.00, 293.66],  # Bbmaj7
            [130.81, 196.00, 246.94, 329.63],  # Cmaj7
            [110.00, 164.81, 220.00, 261.63],  # Am7
        ],
        "pulseStyle": "soft_pad",
    },
    {
        "id": "tech_keynote",
        "title": "Titanium Pulse",
        "genre": "Precision Electronic",
        "mood": "Crisp, modern, architectural clarity",
        "bpm": 108,
        "instruments": "Muted analog synth plucks, glass Rhodes pad, clean sub pulse, airy high shimmer",
        "defaultPrompt": "Sleek modern technology product keynote score, crisp muted analog synth plucks, clean architectural sub pulse, luminous glass pad, confident precision, strictly instrumental, no vocals.",
        "defaultBaseVolume": 0.58,
        "defaultDuckedVolume": 0.16,
        "chordProgression": [
            [130.81, 196.00, 246.94, 293.66],  # Cmaj9
            [110.00, 164.81, 196.00, 246.94],  # Am9
            [174.61, 220.00, 261.63, 329.63],  # Fmaj7
            [146.83, 196.00, 246.94, 293.66],  # G6/D
        ],
        "pulseStyle": "tech_arp",
    },
    {
        "id": "kinetic_athletic",
        "title": "Momentum Drive",
        "genre": "Kinetic Hybrid Beat",
        "mood": "Driven, bold, energetic forward propulsion",
        "bpm": 124,
        "instruments": "Punchy deep sub-kick pulse, rhythmic muted synth bass, rising wide stabs",
        "defaultPrompt": "High-energy athletic commercial score, driving rhythmic bass pulse, crisp percussion groove, uplifting wide modern synth chords, unstoppable momentum, strictly instrumental, no vocals.",
        "defaultBaseVolume": 0.64,
        "defaultDuckedVolume": 0.18,
        "chordProgression": [
            [110.00, 164.81, 220.00, 261.63],  # Am
            [130.81, 196.00, 261.63, 329.63],  # C
            [146.83, 220.00, 293.66, 349.23],  # Dm
            [164.81, 196.00, 246.94, 329.63],  # Em
        ],
        "pulseStyle": "kinetic_drive",
    },
    {
        "id": "warm_editorial",
        "title": "Golden Hour Acoustic",
        "genre": "Warm Editorial Acoustic",
        "mood": "Sun-drenched, authentic, inviting warmth",
        "bpm": 96,
        "instruments": "Fingerpicked warm acoustic harmonics, soft electric piano, organic warm bass",
        "defaultPrompt": "Warm sunlit editorial commercial music, gentle acoustic guitar plucks, mellow Rhodes chords, organic warm bass glow, authentic human feel, strictly instrumental, no vocals.",
        "defaultBaseVolume": 0.62,
        "defaultDuckedVolume": 0.18,
        "chordProgression": [
            [196.00, 246.94, 293.66, 369.99],  # Gmaj7
            [164.81, 196.00, 246.94, 293.66],  # Em7
            [130.81, 164.81, 196.00, 246.94],  # Cmaj7
            [146.83, 220.00, 293.66, 369.99],  # Dadd9
        ],
        "pulseStyle": "acoustic_pluck",
    },
    {
        "id": "cinematic_epic",
        "title": "Horizon Swell",
        "genre": "Cinematic Orchestral",
        "mood": "Awe-inspiring, resonant, flagship grandeur",
        "bpm": 92,
        "instruments": "Wide lush string ensemble, deep brass horn swell, resonant cinematic sub-pulse",
        "defaultPrompt": "Cinematic flagship launch trailer score, sweeping orchestral strings, resonant warm horn swells, deep controlled sub-bass pulse building to an iconic reveal, strictly instrumental, no vocals.",
        "defaultBaseVolume": 0.65,
        "defaultDuckedVolume": 0.16,
        "chordProgression": [
            [130.81, 196.00, 261.63, 311.13],  # Cm
            [103.83, 155.56, 207.65, 261.63],  # Abmaj7
            [155.56, 233.08, 311.13, 392.00],  # Eb
            [116.54, 174.61, 233.08, 293.66],  # Bb
        ],
        "pulseStyle": "cinematic_swell",
    },
    {
        "id": "playful_spark",
        "title": "Bright Pop Spark",
        "genre": "Upbeat Modern Pop",
        "mood": "Joyful, breezy, crisp playful sparkle",
        "bpm": 116,
        "instruments": "Crisp marimba plucks, bouncy warm bass, bright electric keys, light snap rhythm",
        "defaultPrompt": "Joyful upbeat commercial instrumental track, crisp marimba plucks, bright sunny chords, light modern snap groove, refreshing optimistic energy, strictly instrumental, no vocals.",
        "defaultBaseVolume": 0.60,
        "defaultDuckedVolume": 0.17,
        "chordProgression": [
            [174.61, 220.00, 261.63, 329.63],  # Fmaj7
            [196.00, 246.94, 293.66, 392.00],  # G6
            [164.81, 196.00, 246.94, 329.63],  # Em7
            [110.00, 164.81, 220.00, 261.63],  # Am7
        ],
        "pulseStyle": "bright_marimba",
    },
]

MUSIC_PRESETS_BY_ID: Dict[str, Dict[str, Any]] = {p["id"]: p for p in MUSIC_PRESETS}


def list_music_presets() -> List[Dict[str, Any]]:
    """Returns curated commercial background score presets for Stage 4 Assets & Stage 7 Final Cut."""
    return [
        {
            "id": p["id"],
            "title": p["title"],
            "genre": p["genre"],
            "mood": p["mood"],
            "bpm": p["bpm"],
            "instruments": p["instruments"],
            "defaultPrompt": p["defaultPrompt"],
            "defaultBaseVolume": p["defaultBaseVolume"],
            "defaultDuckedVolume": p["defaultDuckedVolume"],
        }
        for p in MUSIC_PRESETS
    ]


def resolve_music_preset(preset_id: Optional[str]) -> Dict[str, Any]:
    if preset_id and preset_id in MUSIC_PRESETS_BY_ID:
        return MUSIC_PRESETS_BY_ID[preset_id]
    return MUSIC_PRESETS[0]


def _synthesize_studio_instrumental_wav(
    preset: Dict[str, Any],
    bpm: int,
    duration_seconds: float = 20.0,
    brightness_hint: float = 0.5,
) -> bytes:
    """
    Synthesizes a warm, stereo, genuinely musical commercial score WAV (22.05 kHz 16-bit stereo)
    with rich harmonic pad, warm sub-bass, gentle rhythmic arpeggio plucks, subtle pulse,
    and smooth studio fade-in/out. Guaranteed zero clicks and pleasant acoustic balance under voiceover.
    """
    sample_rate = 22050
    clamped_bpm = max(64, min(144, int(bpm or preset["bpm"])))
    clamped_dur = max(10.0, min(30.0, float(duration_seconds)))
    total_samples = int(sample_rate * clamped_dur)

    beat_sec = 60.0 / clamped_bpm
    bar_sec = beat_sec * 4.0
    chords = preset["chordProgression"]
    style = preset["pulseStyle"]

    # Deterministic gentle stereo harmonic synthesis using fast Python array('h')
    two_pi = 2.0 * math.pi
    buf = array.array("h", [0] * (total_samples * 2))

    # Slight harmonic warmth tuning based on style
    arp_div = 2.0 if style in ("tech_arp", "kinetic_drive", "bright_marimba") else 1.0
    step_sec = beat_sec / arp_div
    has_kick = style in ("kinetic_drive", "tech_arp", "bright_marimba")
    has_swell = style in ("cinematic_swell", "soft_pad")

    for i in range(total_samples):
        t = i / sample_rate
        bar_idx = int(t / bar_sec)
        bar_pos = (t % bar_sec) / bar_sec
        chord = chords[bar_idx % len(chords)]

        # Smooth chord crossfade envelope near bar boundaries so chord changes never click
        chord_env = 1.0
        if bar_pos < 0.04:
            chord_env = bar_pos / 0.04
        elif bar_pos > 0.96:
            chord_env = (1.0 - bar_pos) / 0.04

        # Global fade-in (0.6s) and gentle tail fade-out (1.2s) for seamless looping
        global_env = 1.0
        if t < 0.6:
            global_env = t / 0.6
        elif t > clamped_dur - 1.2:
            global_env = max(0.0, (clamped_dur - t) / 1.2)

        # Gentle breathing macro-motion across bars
        breath = 0.84 + 0.16 * math.sin(two_pi * (t / (bar_sec * 2.0)))

        # 1. Warm sub-bass root (octave below lowest chord note)
        root_hz = chord[0] * 0.5
        bass = math.sin(two_pi * root_hz * t) * 0.24 + math.sin(two_pi * (root_hz * 2.0) * t) * 0.08

        # 2. Stereo detuned warm harmonic pad (Lush left/right chorus spread)
        pad_l = 0.0
        pad_r = 0.0
        for idx, hz in enumerate(chord):
            detune = 1.0 + (0.0022 if idx % 2 == 0 else -0.0022)
            # Soft fundamental + gentle 2nd harmonic
            w_l = math.sin(two_pi * hz * t) + (0.18 + 0.12 * brightness_hint) * math.sin(two_pi * hz * 2.0 * t)
            w_r = math.sin(two_pi * hz * detune * t + 0.35) + (0.18 + 0.12 * brightness_hint) * math.sin(
                two_pi * hz * detune * 2.0 * t + 0.2
            )
            weight = 0.095 if idx > 0 else 0.115
            pad_l += w_l * weight
            pad_r += w_r * weight

        if has_swell:
            swell_mod = 0.72 + 0.28 * math.sin(math.pi * bar_pos)
            pad_l *= swell_mod
            pad_r *= swell_mod

        # 3. Delicate melodic pluck / felt-piano arpeggio (panned subtly L/R)
        step_idx = int(t / step_sec)
        step_t = t - step_idx * step_sec
        note_hz = chord[(step_idx + (step_idx // 4)) % len(chord)] * (2.0 if style in ("bright_marimba", "tech_arp") else 1.0)
        decay_rate = 6.5 if style in ("bright_marimba", "tech_arp", "acoustic_pluck") else 3.8
        pluck_env = math.exp(-step_t * decay_rate) * min(1.0, step_t / 0.008)
        pluck_tone = (
            math.sin(two_pi * note_hz * step_t) * 0.65
            + math.sin(two_pi * note_hz * 2.0 * step_t) * 0.22
            + math.sin(two_pi * note_hz * 3.0 * step_t) * 0.06
        )
        pluck_gain = 0.14 if style in ("bright_marimba", "acoustic_pluck", "tech_arp") else 0.09
        pan = 0.35 + 0.30 * (step_idx % 2)
        pluck_l = pluck_tone * pluck_env * pluck_gain * (1.0 - pan * 0.45)
        pluck_r = pluck_tone * pluck_env * pluck_gain * (0.55 + pan * 0.45)

        # 4. Subtle cinematic low pulse / soft kick on downbeats when rhythmic
        kick = 0.0
        if has_kick:
            beat_t = t % beat_sec
            if beat_t < 0.14:
                # Pitch-dropping warm sine thump (110 Hz -> 46 Hz)
                k_env = math.exp(-beat_t * 24.0) * min(1.0, beat_t / 0.004)
                k_phase = two_pi * (46.0 * beat_t + 64.0 * (1.0 - math.exp(-beat_t * 28.0)) / 28.0)
                k_amp = 0.24 if style == "kinetic_drive" else 0.13
                kick = math.sin(k_phase) * k_env * k_amp

        sample_l = ((bass + pad_l) * chord_env * breath + pluck_l + kick) * global_env
        sample_r = ((bass + pad_r) * chord_env * breath + pluck_r + kick) * global_env

        # Soft tanh saturation limiter so output stays warm and never clips
        out_l = int(math.tanh(sample_l * 1.15) * 28500)
        out_r = int(math.tanh(sample_r * 1.15) * 28500)
        buf[i * 2] = max(-32767, min(32767, out_l))
        buf[i * 2 + 1] = max(-32767, min(32767, out_r))

    out = io.BytesIO()
    with wave.open(out, "wb") as wf:
        wf.setnchannels(2)
        wf.setsampwidth(2)
        wf.setframerate(sample_rate)
        wf.writeframes(buf.tobytes())
    return out.getvalue()


def generate_commercial_music(req: GenerateMusicRequest) -> Dict[str, Any]:
    """
    Generates a full stereo instrumental background score for the ad:
    - Tries live Lyria 3.5 (`lyria-3.5`) when Gemini/GCP is configured.
    - Seamlessly falls back to BrandCraft's Stereo Studio Score Synthesizer when offline/preview
      or when Lyria is unavailable on the project, so the user always gets a real playable audio track
      with smooth auto-ducking beneath narration.
    """
    preset = resolve_music_preset(req.presetId)
    bpm = max(60, min(150, int(req.bpm or preset["bpm"])))
    title = (req.title or preset["title"]).strip()[:100]
    genre = (req.genre or preset["genre"]).strip()[:100]
    mood = (req.mood or preset["mood"]).strip()[:160]
    instruments = (req.instruments or preset["instruments"]).strip()[:240]
    raw_prompt = (req.prompt or preset["defaultPrompt"]).strip()

    full_prompt = (
        f"{raw_prompt} "
        f"Style: {genre}. Mood: {mood}. Instruments: {instruments}. Tempo: {bpm} BPM. "
        "Strictly instrumental commercial underscore with clean midrange space for voiceover narration; NO vocals, NO lyrics, NO singing."
    )[:1200]

    mode = "studio_synth"
    model_used = "BrandCraft Stereo Studio Composer"
    raw_audio: Optional[bytes] = None
    mime_type = "audio/wav"
    ext = ".wav"
    fallback_note: Optional[str] = None

    if is_gemini_configured():
        try:
            raw_audio, mime_type, model_used = generate_gemini_music(full_prompt, timeout_seconds=120)
            mode = "live_lyria"
            ext = ".mp3" if ("mpeg" in mime_type or "mp3" in mime_type) else ".wav"
        except Exception as exc:
            fallback_note = f"Lyria 3.5 unavailable ({sanitize_error(exc)}); rendered stereo studio score locally."
            logger.warning(fallback_note)

    if raw_audio is None:
        lower_prompt = full_prompt.lower()
        brightness = 0.78 if any(w in lower_prompt for w in ("bright", "spark", "upbeat", "kinetic", "crisp")) else (
            0.25 if any(w in lower_prompt for w in ("dark", "deep", "obsidian", "minimal", "slow")) else 0.5
        )
        raw_audio = _synthesize_studio_instrumental_wav(
            preset=preset,
            bpm=bpm,
            duration_seconds=float(req.durationSeconds or 20),
            brightness_hint=brightness,
        )
        mime_type = "audio/wav"
        ext = ".wav"

    asset_id = uuid.uuid4().hex
    stored = f"{asset_id}{ext}"
    out_path = safe_resolve_path(RENDERS_DIR, stored)
    out_path.write_bytes(raw_audio)
    try:
        os.chmod(out_path, 0o600)
    except OSError:
        pass

    safe_label = re.sub(r"[^A-Za-z0-9_\-]", "_", title.lower())[:48] or "commercial_score"
    asset = insert_media_asset(
        asset_id=asset_id,
        category="music",
        original_name=f"{safe_label}{ext}",
        stored_filename=stored,
        mime_type=mime_type,
        size_bytes=len(raw_audio),
        width=None,
        height=None,
    )

    return {
        "mode": mode,
        "model": model_used,
        "fallbackNote": fallback_note,
        "music": {
            "enabled": True,
            "presetId": preset["id"],
            "title": title,
            "genre": genre,
            "mood": mood,
            "bpm": bpm,
            "instruments": instruments,
            "prompt": raw_prompt,
            "source": "lyria" if mode == "live_lyria" else "studio_synth",
            "audioAssetId": asset["id"],
            "audioUrl": asset["url"],
            "autoDuck": True,
            "baseVolume": preset["defaultBaseVolume"],
            "duckedVolume": preset["defaultDuckedVolume"],
            "attackMs": 260,
            "releaseMs": 520,
        },
        "asset": asset,
    }
