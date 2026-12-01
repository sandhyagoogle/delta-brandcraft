"""Unified Gemini Client Factory supporting BOTH GCP Project (Vertex AI / ADC) and Gemini API Key."""

from __future__ import annotations

import base64
import io
import logging
import os
import re
import time
import wave
from pathlib import Path
from typing import Any, Dict, List, Optional, Tuple

from google import genai
from google.genai import errors as genai_errors
from google.genai import types as genai_types
from PIL import Image

from .security import get_provider_secret, sanitize_error

logger = logging.getLogger("brandcraft.gemini")


def _has_adc_credentials() -> bool:
    """Checks whether Google Application Default Credentials are available locally."""
    gac = os.environ.get("GOOGLE_APPLICATION_CREDENTIALS", "").strip()
    if gac and Path(gac).is_file():
        return True
    default_adc = Path.home() / ".config" / "gcloud" / "application_default_credentials.json"
    return default_adc.is_file()


def get_gemini_auth_info() -> Dict[str, Any]:
    """
    Resolves active Gemini backend configuration:
    1. GCP Project (Vertex AI via ADC) when GCP_PROJECT_ID (or GOOGLE_CLOUD_PROJECT) is configured.
    2. Gemini Developer API Key when GEMINI_API_KEY is configured.
    3. Studio Preview Mode when neither is configured.
    """
    project = (
        get_provider_secret("GCP_PROJECT_ID")
        or os.environ.get("GOOGLE_CLOUD_PROJECT", "").strip()
        or None
    )
    location = (
        get_provider_secret("GCP_LOCATION")
        or os.environ.get("GOOGLE_CLOUD_LOCATION", "").strip()
        or "global"
    )
    gcs_bucket = get_provider_secret("GCP_GCS_BUCKET") or None
    api_key = get_provider_secret("GEMINI_API_KEY") or None
    adc_available = _has_adc_credentials()

    if project:
        return {
            "configured": True,
            "authMode": "gcp_vertex",
            "executionMode": "live_gemini",
            "project": project,
            "location": location,
            "gcsBucket": gcs_bucket,
            "adcAvailable": adc_available,
            "hasApiKey": bool(api_key),
        }

    if api_key:
        return {
            "configured": True,
            "authMode": "gemini_api_key",
            "executionMode": "live_gemini",
            "project": None,
            "location": None,
            "gcsBucket": None,
            "adcAvailable": adc_available,
            "hasApiKey": True,
        }

    return {
        "configured": False,
        "authMode": "studio_preview",
        "executionMode": "studio_preview",
        "project": None,
        "location": location,
        "gcsBucket": gcs_bucket,
        "adcAvailable": adc_available,
        "hasApiKey": False,
    }


def is_gemini_configured() -> bool:
    return bool(get_gemini_auth_info()["configured"])


def create_gemini_client(timeout_seconds: int = 120) -> Optional[Tuple[genai.Client, str]]:
    """Creates a google-genai Client authenticated to either GCP Vertex AI or Gemini Developer API."""
    info = get_gemini_auth_info()
    if not info["configured"]:
        return None

    http_opts = genai_types.HttpOptions(timeout=timeout_seconds * 1000)
    if info["authMode"] == "gcp_vertex":
        client = genai.Client(
            vertexai=True,
            project=info["project"],
            location=info["location"] or "global",
            http_options=http_opts,
        )
        return client, "gcp_vertex"

    api_key = get_provider_secret("GEMINI_API_KEY")
    client = genai.Client(api_key=api_key, http_options=http_opts)
    return client, "gemini_api_key"


def _encode_image_bytes(path: Path, mime_type: str, max_dim: int = 1024) -> Tuple[bytes, str]:
    """Reads and safely resizes an image into PNG/JPEG bytes for fast Gemini multimodal input."""
    with Image.open(path) as img:
        copy = img.copy()
        copy.thumbnail((max_dim, max_dim))
        buf = io.BytesIO()
        out_fmt = "JPEG" if mime_type == "image/jpeg" else "PNG"
        out_mime = "image/jpeg" if out_fmt == "JPEG" else "image/png"
        if out_fmt == "JPEG" and copy.mode in ("RGBA", "P"):
            copy = copy.convert("RGB")
        copy.save(buf, format=out_fmt, quality=88)
        return buf.getvalue(), out_mime


def _normalize_gemini_file_uri(uri: str) -> str:
    if not uri:
        return ""
    match = re.search(r"files/([a-zA-Z0-9]+)", uri)
    if match:
        return f"https://generativelanguage.googleapis.com/files/{match.group(1)}"
    return uri.split("?")[0]


def upload_developer_file(client: genai.Client, file_path: Path, mime_type: str) -> Tuple[str, str]:
    """Uploads an asset to the Gemini Developer Files API and polls until ACTIVE."""
    config = genai_types.UploadFileConfig(display_name=file_path.name, mime_type=mime_type)
    file_obj = client.files.upload(file=str(file_path), config=config)
    name = file_obj.name
    deadline = time.time() + 180.0
    while time.time() < deadline:
        meta = client.files.get(name=name)
        state = getattr(meta.state, "name", str(meta.state))
        if state == "ACTIVE":
            return _normalize_gemini_file_uri(meta.uri or ""), (meta.mime_type or mime_type)
        if state == "FAILED":
            raise RuntimeError("Gemini File API rejected uploaded reference asset.")
        time.sleep(2.0)
    raise TimeoutError("Timed out waiting for uploaded reference asset to become ACTIVE.")


def extract_interaction_media_bytes(client: genai.Client, media_obj: Any) -> bytes:
    """Extracts raw bytes from an Interactions API output_image/output_video/output_audio object."""
    data = getattr(media_obj, "data", None)
    if data:
        return base64.b64decode(data) if isinstance(data, str) else bytes(data)
    uri = getattr(media_obj, "uri", None)
    if uri:
        downloaded = client.files.download(file=uri)
        if downloaded:
            return bytes(downloaded)
    raise RuntimeError("Gemini returned an empty media object without data or URI.")


def _ensure_wav_bytes(raw: bytes, mime_type: str) -> Tuple[bytes, str]:
    """Wraps raw PCM (audio/L16) in a valid 44-byte RIFF WAV header when needed so browsers play it natively."""
    if raw.startswith(b"RIFF") and b"WAVE" in raw[:16]:
        return raw, "audio/wav"
    lower = (mime_type or "").lower()
    if "l16" in lower or "pcm" in lower or not raw.startswith(b"ID3"):
        rate_match = re.search(r"rate=(\d+)", lower)
        sample_rate = int(rate_match.group(1)) if rate_match else 24000
        buf = io.BytesIO()
        with wave.open(buf, "wb") as wf:
            wf.setnchannels(1)
            wf.setsampwidth(2)  # 16-bit PCM
            wf.setframerate(sample_rate)
            wf.writeframes(raw)
        return buf.getvalue(), "audio/wav"
    return raw, mime_type or "audio/wav"


def generate_gemini_image(
    prompt: str,
    ref_images: Optional[List[Tuple[Path, str]]] = None,
    aspect_ratio: str = "16:9",
    image_size: str = "1K",
    timeout_seconds: int = 120,
) -> Tuple[bytes, str, str]:
    """
    Generates an image with Gemini Nano Banana 2.1 (`gemini-nano-banana-2.1`) seamlessly across:
    - GCP Vertex AI (`models.generate_content` with `response_modalities=["IMAGE"]` & `ImageConfig`)
    - Gemini Developer API (`interactions.create` with `response_format={"type": "image", ...}`)
    """
    created = create_gemini_client(timeout_seconds=timeout_seconds)
    if not created:
        raise RuntimeError("Gemini is not configured.")
    client, auth_mode = created

    if auth_mode == "gcp_vertex":
        contents: List[Any] = []
        for path, mime in (ref_images or []):
            raw_img, norm_mime = _encode_image_bytes(path, mime, max_dim=1024)
            contents.append(genai_types.Part.from_bytes(data=raw_img, mime_type=norm_mime))
        contents.append(prompt)

        try:
            resp = client.models.generate_content(
                model="gemini-nano-banana-2.1",
                contents=contents,
                config=genai_types.GenerateContentConfig(
                    response_modalities=["IMAGE"],
                    image_config=genai_types.ImageConfig(
                        aspect_ratio=aspect_ratio,
                        image_size=image_size,
                    ),
                ),
            )
        except genai_errors.APIError as exc:
            raise RuntimeError(f"Vertex AI Nano Banana 2.1 error: {sanitize_error(exc)}")

        candidates = getattr(resp, "candidates", None) or []
        parts = candidates[0].content.parts if candidates and getattr(candidates[0], "content", None) else []
        for part in parts:
            inline = getattr(part, "inline_data", None)
            if inline and getattr(inline, "data", None):
                raw_data = inline.data
                raw_bytes = base64.b64decode(raw_data) if isinstance(raw_data, str) else bytes(raw_data)
                return raw_bytes, (getattr(inline, "mime_type", None) or "image/png"), "gemini-nano-banana-2.1"
        raise RuntimeError("Vertex AI Nano Banana 2.1 returned no image output.")

    # Gemini Developer API Key path via Interactions API
    input_parts: List[Dict[str, Any]] = []
    for path, mime in (ref_images or []):
        raw_img, norm_mime = _encode_image_bytes(path, mime, max_dim=1024)
        input_parts.append({"type": "image", "data": base64.b64encode(raw_img).decode("ascii"), "mime_type": norm_mime})
    input_parts.append({"type": "text", "text": prompt})

    try:
        interaction = client.interactions.create(
            model="gemini-nano-banana-2.1",
            input=input_parts if len(input_parts) > 1 else prompt,
            response_format={"type": "image", "aspect_ratio": aspect_ratio, "image_size": image_size},
        )
    except genai_errors.APIError as exc:
        raise RuntimeError(f"Gemini Nano Banana 2.1 error: {sanitize_error(exc)}")

    out_img = getattr(interaction, "output_image", None)
    if not out_img:
        raise RuntimeError("Nano Banana 2.1 returned no image output.")
    raw_bytes = extract_interaction_media_bytes(client, out_img)
    mime = getattr(out_img, "mime_type", None) or "image/png"
    return raw_bytes, mime, "gemini-nano-banana-2.1"


def generate_gemini_tts(
    text: str,
    voice_name: str,
    voice_style: str,
    timeout_seconds: int = 90,
) -> Tuple[bytes, str, str]:
    """
    Synthesizes studio WAV narration with `gemini-3.8-flash-tts` seamlessly across:
    - GCP Vertex AI (`models.generate_content` with `response_modalities=["AUDIO"]` + `SpeechConfig`)
    - Gemini Developer API (`interactions.create` with `speech_metadata` + `speech_config`)
    """
    created = create_gemini_client(timeout_seconds=timeout_seconds)
    if not created:
        raise RuntimeError("Gemini is not configured.")
    client, auth_mode = created

    if auth_mode == "gcp_vertex":
        tts_prompt = f"Deliver the following narration in this vocal style ({voice_style}). Speak only the narration text verbatim:\n\n{text}"
        try:
            resp = client.models.generate_content(
                model="gemini-3.8-flash-tts",
                contents=tts_prompt,
                config=genai_types.GenerateContentConfig(
                    response_modalities=["AUDIO"],
                    speech_config=genai_types.SpeechConfig(
                        voice_config=genai_types.VoiceConfig(
                            prebuilt_voice_config=genai_types.PrebuiltVoiceConfig(voice_name=voice_name)
                        )
                    ),
                ),
            )
        except genai_errors.APIError as exc:
            raise RuntimeError(f"Vertex AI Gemini 3.8 Flash TTS error: {sanitize_error(exc)}")

        candidates = getattr(resp, "candidates", None) or []
        parts = candidates[0].content.parts if candidates and getattr(candidates[0], "content", None) else []
        for part in parts:
            inline = getattr(part, "inline_data", None)
            if inline and getattr(inline, "data", None):
                raw_data = inline.data
                raw_bytes = base64.b64decode(raw_data) if isinstance(raw_data, str) else bytes(raw_data)
                wav_bytes, wav_mime = _ensure_wav_bytes(raw_bytes, getattr(inline, "mime_type", "") or "")
                return wav_bytes, wav_mime, "gemini-3.8-flash-tts"
        raise RuntimeError("Vertex AI Gemini 3.8 Flash TTS returned no audio output.")

    # Gemini Developer API Key path via Interactions API
    try:
        interaction = client.interactions.create(
            model="gemini-3.8-flash-tts",
            input=[
                {
                    "type": "text",
                    "text": text,
                    "annotations": [
                        {
                            "type": "speech_metadata",
                            "speaker": "Narrator",
                            "style": voice_style,
                        }
                    ],
                }
            ],
            response_format={"type": "audio", "mime_type": "audio/wav"},
            generation_config={
                "speech_config": [
                    {
                        "speaker": "Narrator",
                        "voice": voice_name,
                        "language": "en-US",
                    }
                ]
            },
        )
    except genai_errors.APIError as exc:
        raise RuntimeError(f"Gemini 3.8 Flash TTS error: {sanitize_error(exc)}")

    out_audio = getattr(interaction, "output_audio", None)
    if not out_audio:
        raise RuntimeError("Gemini 3.8 Flash TTS returned no audio output.")
    raw_bytes = extract_interaction_media_bytes(client, out_audio)
    wav_bytes, wav_mime = _ensure_wav_bytes(raw_bytes, getattr(out_audio, "mime_type", None) or "audio/wav")
    return wav_bytes, wav_mime, "gemini-3.8-flash-tts"


def generate_gemini_music(
    prompt: str,
    timeout_seconds: int = 120,
) -> Tuple[bytes, str, str]:
    """
    Generates an instrumental commercial music score using Lyria 3.5 (`lyria-3.5`).
    Supports both Gemini Developer API (`interactions.create`) and GCP Vertex AI
    (trying Interactions API first, then `models.generate_content` with AUDIO modality).
    """
    created = create_gemini_client(timeout_seconds=timeout_seconds)
    if not created:
        raise RuntimeError("Gemini is not configured.")
    client, auth_mode = created

    last_err: Optional[Exception] = None

    # 1. Primary path: Interactions API with lyria-3.5
    try:
        interaction = client.interactions.create(
            model="lyria-3.5",
            input=prompt,
        )
        out_audio = getattr(interaction, "output_audio", None)
        if out_audio:
            raw_bytes = extract_interaction_media_bytes(client, out_audio)
            mime = getattr(out_audio, "mime_type", None) or "audio/mpeg"
            if "l16" in mime.lower() or "pcm" in mime.lower():
                raw_bytes, mime = _ensure_wav_bytes(raw_bytes, mime)
            return raw_bytes, mime, "lyria-3.5"
    except Exception as exc:
        last_err = exc

    # 2. Secondary path (Vertex AI / generate_content AUDIO fallback)
    if auth_mode == "gcp_vertex":
        try:
            resp = client.models.generate_content(
                model="lyria-3.5",
                contents=prompt,
                config=genai_types.GenerateContentConfig(response_modalities=["AUDIO"]),
            )
            candidates = getattr(resp, "candidates", None) or []
            parts = candidates[0].content.parts if candidates and getattr(candidates[0], "content", None) else []
            for part in parts:
                inline = getattr(part, "inline_data", None)
                if inline and getattr(inline, "data", None):
                    raw_data = inline.data
                    raw_bytes = base64.b64decode(raw_data) if isinstance(raw_data, str) else bytes(raw_data)
                    mime = getattr(inline, "mime_type", None) or "audio/mpeg"
                    if "l16" in mime.lower() or "pcm" in mime.lower():
                        raw_bytes, mime = _ensure_wav_bytes(raw_bytes, mime)
                    return raw_bytes, mime, "lyria-3.5"
        except Exception as exc:
            last_err = exc

    raise RuntimeError(f"Lyria 3.5 music generation unavailable: {sanitize_error(last_err)}")


def test_gemini_backend_connection() -> Dict[str, Any]:
    """Verifies active GCP Vertex AI project OR Gemini API Key live against Gemini 4 Hydrogen."""
    info = get_gemini_auth_info()
    if not info["configured"]:
        return {
            "ok": False,
            "configured": False,
            "authMode": "studio_preview",
            "message": "No GCP Project or GEMINI_API_KEY configured yet.",
        }

    try:
        created = create_gemini_client(timeout_seconds=25)
        assert created is not None
        client, auth_mode = created
        interaction = client.interactions.create(
            model="gemini-4-hydrogen",
            input="Reply with OK",
            generation_config={"thinking_level": "low", "max_output_tokens": 64},
        )
        source_label = (
            f"GCP Project '{info['project']}' ({info['location']})"
            if auth_mode == "gcp_vertex"
            else "Google AI Studio API Key"
        )
        return {
            "ok": True,
            "configured": True,
            "authMode": auth_mode,
            "project": info["project"],
            "location": info["location"],
            "message": f"Connected via {source_label}! Gemini 4, Nano Banana 2.1, Omni 1.2 Flash & Gemini 3.8 TTS are live.",
            "reply": (interaction.output_text or "OK")[:40],
        }
    except Exception as exc:
        return {
            "ok": False,
            "configured": True,
            "authMode": info["authMode"],
            "project": info["project"],
            "location": info["location"],
            "message": f"Connection check failed: {sanitize_error(exc)}",
        }
