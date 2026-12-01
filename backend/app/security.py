"""Security utilities, upload validation, secret vault, rate limiting, and headers."""

from __future__ import annotations

import io
import json
import logging
import os
import re
import time
import uuid
from collections import defaultdict, deque
from pathlib import Path
from typing import Dict, Optional, Tuple

from fastapi import HTTPException, Request
from PIL import Image
from starlette.middleware.base import BaseHTTPMiddleware
from starlette.responses import JSONResponse, Response

logger = logging.getLogger("brandcraft.security")

BASE_DIR = Path(__file__).resolve().parent.parent
DATA_DIR = (BASE_DIR / "data").resolve()
MEDIA_DIR = (DATA_DIR / "media").resolve()
RENDERS_DIR = (DATA_DIR / "renders").resolve()
FRAMES_DIR = (DATA_DIR / "frames").resolve()
EXAMPLES_DIR = (DATA_DIR / "examples").resolve()
ENV_FILE = (BASE_DIR / ".brandcraft.env").resolve()

for _d in (DATA_DIR, MEDIA_DIR, RENDERS_DIR, FRAMES_DIR, EXAMPLES_DIR):
    _d.mkdir(parents=True, exist_ok=True)
    # Configure media/storage directories as non-executable for others/group where supported.
    try:
        os.chmod(_d, 0o700)
    except OSError:
        pass

ALLOWED_IMAGE_EXTENSIONS = {".png": "image/png", ".jpg": "image/jpeg", ".jpeg": "image/jpeg", ".webp": "image/webp"}
ALLOWED_3D_EXTENSIONS = {".glb": "model/gltf-binary", ".gltf": "model/gltf+json"}
ALLOWED_AUDIO_EXTENSIONS = {".wav": "audio/wav", ".mp3": "audio/mpeg", ".ogg": "audio/ogg", ".m4a": "audio/mp4"}
MAX_IMAGE_BYTES = 15 * 1024 * 1024  # 15 MB
MAX_3D_BYTES = 30 * 1024 * 1024     # 30 MB
MAX_AUDIO_BYTES = 25 * 1024 * 1024  # 25 MB

ALLOWED_PROVIDER_KEY_NAMES = {
    "GCP_PROJECT_ID",
    "GCP_LOCATION",
    "GCP_GCS_BUCKET",
    "GEMINI_API_KEY",
    "RUNWAY_API_KEY",
    "LUMA_API_KEY",
    "KLING_API_KEY",
    "CUSTOM_VIDEO_ENDPOINT",
    "CUSTOM_VIDEO_API_KEY",
}

NON_SECRET_PROVIDER_KEYS = {"GCP_PROJECT_ID", "GCP_LOCATION", "GCP_GCS_BUCKET", "CUSTOM_VIDEO_ENDPOINT"}

HEX_RE = re.compile(r"^#[0-9A-Fa-f]{6}$")
UUID_ID_RE = re.compile(r"^[a-f0-9]{32}$")
SAFE_URL_RE = re.compile(r"^https://[A-Za-z0-9.\-_:]+(/[^\s\"'<>]*)?$")
SAFE_GCP_PROJECT_RE = re.compile(r"^[a-z][a-z0-9\-]{4,61}[a-z0-9]$")
SAFE_GCP_LOCATION_RE = re.compile(r"^(global|us|eu|[a-z]{2,12}-[a-z0-9]{2,12}[0-9]?)$")
SAFE_GCS_BUCKET_RE = re.compile(r"^(gs://)?[a-z0-9][a-z0-9._\-]{1,61}[a-z0-9](/[A-Za-z0-9._\-/]*)?$")


def validate_hex_color(value: str, fallback: str = "#4F46E5") -> str:
    """Validates and normalizes a 6-digit hex color string."""
    if not isinstance(value, str):
        return fallback
    cleaned = value.strip().upper()
    if not cleaned.startswith("#"):
        cleaned = f"#{cleaned}"
    return cleaned if HEX_RE.match(cleaned) else fallback


def validate_asset_id(asset_id: str) -> str:
    """Strictly validates a UUID hex asset identifier."""
    if not isinstance(asset_id, str) or not UUID_ID_RE.match(asset_id):
        raise HTTPException(status_code=400, detail="Invalid asset identifier format.")
    return asset_id


def safe_resolve_path(base_dir: Path, filename: str) -> Path:
    """Resolves a filename inside base_dir, preventing path traversal and prefix bypasses."""
    clean_name = os.path.basename(filename)
    if not clean_name or clean_name in (".", ".."):
        raise HTTPException(status_code=400, detail="Invalid file path.")
    base_resolved = base_dir.resolve()
    candidate = (base_resolved / clean_name).resolve()
    base_prefix = str(base_resolved) + os.sep
    if not str(candidate).startswith(base_prefix):
        raise HTTPException(status_code=403, detail="Access denied.")
    return candidate


def _sniff_image_magic(content: bytes) -> Optional[str]:
    """Inspects magic bytes for PNG, JPEG, or WebP."""
    if content.startswith(b"\x89PNG\r\n\x1a\n"):
        return "image/png"
    if content.startswith(b"\xff\xd8\xff"):
        return "image/jpeg"
    if len(content) >= 12 and content[:4] == b"RIFF" and content[8:12] == b"WEBP":
        return "image/webp"
    return None


def _sniff_3d_magic(content: bytes, ext: str) -> Optional[str]:
    """Validates GLB binary header or GLTF JSON schema without external traversal URIs."""
    if ext == ".glb":
        if len(content) >= 12 and content[:4] == b"glTF":
            version = int.from_bytes(content[4:8], "little")
            if version == 2:
                return "model/gltf-binary"
        return None
    if ext == ".gltf":
        try:
            doc = json.loads(content.decode("utf-8"))
        except (UnicodeDecodeError, json.JSONDecodeError):
            return None
        if not isinstance(doc, dict) or not isinstance(doc.get("asset"), dict):
            return None
        # Reject external network or relative-path traversal URIs inside .gltf buffers/images
        for section in ("buffers", "images"):
            items = doc.get(section, [])
            if isinstance(items, list):
                for item in items:
                    uri = item.get("uri", "") if isinstance(item, dict) else ""
                    if uri and not uri.startswith("data:"):
                        return None
        return "model/gltf+json"
    return None


def _sniff_audio_magic(content: bytes, ext: str) -> Optional[str]:
    """Validates binary audio container magic headers for WAV, MP3, OGG, or M4A."""
    if len(content) < 12:
        return None
    if ext == ".wav" and content[:4] == b"RIFF" and content[8:12] == b"WAVE":
        return "audio/wav"
    if ext == ".mp3" and (
        content[:3] == b"ID3"
        or (content[0] == 0xFF and (content[1] & 0xE0) == 0xE0)
    ):
        return "audio/mpeg"
    if ext == ".ogg" and content[:4] == b"OggS":
        return "audio/ogg"
    if ext == ".m4a" and content[4:8] == b"ftyp":
        return "audio/mp4"
    return None


def validate_and_save_upload(
    content: bytes,
    original_filename: str,
    category: str,
) -> Tuple[str, str, str, Optional[int], Optional[int]]:
    """
    Validates extension, size, magic bytes, and structural integrity.
    Saves under a random UUID filename outside the static web root with 0600 permissions.
    TODO(security): Integrate antivirus / malware scanning sandbox before persisting uploads in multi-user deployments.
    """
    if category not in {"hero", "angle", "logo", "model3d", "snapshot", "music"}:
        raise HTTPException(status_code=400, detail="Unsupported asset category.")

    safe_orig = os.path.basename(original_filename or "upload.bin")
    _, ext = os.path.splitext(safe_orig)
    ext = ext.lower()

    is_3d = category == "model3d"
    is_audio = category == "music"
    max_bytes = MAX_3D_BYTES if is_3d else (MAX_AUDIO_BYTES if is_audio else MAX_IMAGE_BYTES)
    if not content or len(content) > max_bytes:
        raise HTTPException(
            status_code=413,
            detail=f"File is empty or exceeds maximum allowed size ({max_bytes // (1024 * 1024)} MB).",
        )

    width: Optional[int] = None
    height: Optional[int] = None

    if is_3d:
        if ext not in ALLOWED_3D_EXTENSIONS:
            raise HTTPException(status_code=400, detail="Only .glb and self-contained .gltf 3D models are allowed.")
        detected_mime = _sniff_3d_magic(content, ext)
        if not detected_mime:
            raise HTTPException(status_code=400, detail="Invalid 3D model header or disallowed external URI references.")
    elif is_audio:
        if ext not in ALLOWED_AUDIO_EXTENSIONS:
            raise HTTPException(status_code=400, detail="Only WAV, MP3, OGG, and M4A audio tracks are supported.")
        detected_mime = _sniff_audio_magic(content, ext)
        if not detected_mime:
            raise HTTPException(status_code=400, detail="Uploaded audio file header does not match its format.")
    else:
        if ext not in ALLOWED_IMAGE_EXTENSIONS:
            raise HTTPException(status_code=400, detail="Only PNG, JPEG, and WebP images are supported.")
        detected_mime = _sniff_image_magic(content)
        if not detected_mime:
            raise HTTPException(status_code=400, detail="File content does not match an allowed image format.")
        # Structural verification via Pillow to block malformed/polyglot payloads
        try:
            with Image.open(io.BytesIO(content)) as img:
                img.verify()
            with Image.open(io.BytesIO(content)) as img:
                width, height = img.size
                if width > 10000 or height > 10000:
                    raise HTTPException(status_code=400, detail="Image dimensions exceed 10000px safety limit.")
        except HTTPException:
            raise
        except Exception:
            raise HTTPException(status_code=400, detail="Uploaded image failed structural validation.")
        # Normalize extension to match detected MIME
        ext = {"image/png": ".png", "image/jpeg": ".jpg", "image/webp": ".webp"}[detected_mime]

    asset_id = uuid.uuid4().hex
    stored_filename = f"{asset_id}{ext}"
    target_path = safe_resolve_path(MEDIA_DIR, stored_filename)
    target_path.write_bytes(content)
    try:
        os.chmod(target_path, 0o600)
    except OSError:
        pass

    return asset_id, stored_filename, detected_mime, width, height


def sanitize_error(err: object) -> str:
    """Redacts API keys, tokens, query parameters, and sensitive internals from error strings."""
    msg = str(err or "")
    for secret in get_all_active_secrets():
        if secret and len(secret) >= 8:
            msg = msg.replace(secret, "[REDACTED]")
    msg = re.sub(r"AIza[0-9A-Za-z_\-]{20,}", "[REDACTED_KEY]", msg)
    msg = re.sub(r"AQ\.[0-9A-Za-z_\-]{16,}", "[REDACTED_KEY]", msg)
    msg = re.sub(r"ya29\.[0-9A-Za-z_\-]+", "[REDACTED_TOKEN]", msg)
    msg = re.sub(r"Bearer\s+[A-Za-z0-9_\-\.]+", "Bearer [REDACTED]", msg, flags=re.IGNORECASE)
    msg = re.sub(r"([?&](?:key|api_key|apiKey|access_token|auth|signature)=)[^&\s\"'<>()]+", r"\1[REDACTED]", msg)
    msg = re.sub(r"\s+", " ", msg).strip()
    return msg[:420] + ("..." if len(msg) > 420 else "")


def mask_secret(value: Optional[str]) -> str:
    """Masks a secret so only the last 4 characters are shown in status UI."""
    if not value:
        return ""
    if len(value) <= 6:
        return "••••"
    return f"••••••••{value[-4:]}"


def _read_local_env_file() -> Dict[str, str]:
    """Reads server-side local provider key overrides from .brandcraft.env (0600)."""
    result: Dict[str, str] = {}
    if not ENV_FILE.exists():
        return result
    try:
        for line in ENV_FILE.read_text(encoding="utf-8").splitlines():
            line = line.strip()
            if not line or line.startswith("#") or "=" not in line:
                continue
            k, v = line.split("=", 1)
            k = k.strip()
            v = v.strip()
            if k in ALLOWED_PROVIDER_KEY_NAMES and v:
                result[k] = v
    except OSError:
        logger.warning("Unable to read local settings file.")
    return result


def get_provider_secret(key_name: str) -> Optional[str]:
    """Resolves provider credentials strictly server-side: process env first, then local .brandcraft.env."""
    if key_name not in ALLOWED_PROVIDER_KEY_NAMES:
        return None
    env_val = os.environ.get(key_name, "").strip()
    if env_val:
        return env_val
    return _read_local_env_file().get(key_name)


def get_all_active_secrets() -> list[str]:
    """Returns currently active secret values strictly for internal redaction (never logged/returned)."""
    secrets_list: list[str] = []
    for key in ALLOWED_PROVIDER_KEY_NAMES:
        if key in NON_SECRET_PROVIDER_KEYS:
            continue
        val = get_provider_secret(key)
        if val:
            secrets_list.append(val)
    return secrets_list


def save_local_provider_keys(updates: Dict[str, Optional[str]]) -> None:
    """
    Persists user-supplied provider settings/keys strictly on the local server (0600, gitignored).
    TODO(security): In multi-user production deployments, store API credentials in a managed KMS / Secret Manager rather than local disk.
    """
    current = _read_local_env_file()
    for key, val in updates.items():
        if key not in ALLOWED_PROVIDER_KEY_NAMES:
            continue
        if val is None:
            continue
        cleaned = val.strip()
        if cleaned == "":
            current.pop(key, None)
            continue
        if "\n" in cleaned or "\r" in cleaned:
            raise HTTPException(status_code=400, detail=f"Invalid characters in {key}.")
        if key == "CUSTOM_VIDEO_ENDPOINT":
            if not SAFE_URL_RE.match(cleaned):
                raise HTTPException(status_code=400, detail="Custom video endpoint must be a valid HTTPS URL.")
        elif key == "GCP_PROJECT_ID":
            if not SAFE_GCP_PROJECT_RE.match(cleaned):
                raise HTTPException(status_code=400, detail="Invalid GCP Project ID format (lowercase letters, digits, hyphens).")
        elif key == "GCP_LOCATION":
            if not SAFE_GCP_LOCATION_RE.match(cleaned):
                raise HTTPException(status_code=400, detail="Invalid GCP Location (e.g. global, us, eu, us-central1).")
        elif key == "GCP_GCS_BUCKET":
            if not SAFE_GCS_BUCKET_RE.match(cleaned):
                raise HTTPException(status_code=400, detail="Invalid GCS bucket path (e.g. gs://my-bucket or my-bucket).")
        current[key] = cleaned

    lines = ["# BrandCraft Studio Local Provider Configuration (gitignored, 0600)"]
    for k, v in sorted(current.items()):
        lines.append(f"{k}={v}")
    ENV_FILE.write_text("\n".join(lines) + "\n", encoding="utf-8")
    try:
        os.chmod(ENV_FILE, 0o600)
    except OSError:
        pass


class SecurityHeadersMiddleware(BaseHTTPMiddleware):
    """Applies strict security headers, CSP, anti-clickjacking, and no-store caching on sensitive endpoints."""

    async def dispatch(self, request: Request, call_next) -> Response:
        # Enforce allow-listed HTTP methods
        if request.method not in {"GET", "POST", "PUT", "DELETE", "OPTIONS", "HEAD"}:
            return JSONResponse({"detail": "Method not allowed"}, status_code=405)

        response = await call_next(request)
        response.headers["X-Content-Type-Options"] = "nosniff"
        response.headers["X-Frame-Options"] = "DENY"
        response.headers["Referrer-Policy"] = "no-referrer"
        response.headers["Permissions-Policy"] = "camera=(), microphone=(), geolocation=()"
        response.headers["Content-Security-Policy"] = (
            "default-src 'self'; "
            "script-src 'self'; "
            "worker-src 'self' blob:; "
            "style-src 'self' https://fonts.googleapis.com 'unsafe-inline'; "
            "font-src 'self' https://fonts.gstatic.com data:; "
            "img-src 'self' data: blob:; "
            "media-src 'self' blob:; "
            "connect-src 'self'; "
            "object-src 'none'; "
            "frame-ancestors 'none'; "
            "base-uri 'self';"
        )
        if request.url.path.startswith("/api/settings") or request.url.path.startswith("/api/audit"):
            response.headers["Cache-Control"] = "no-store"
        return response


class RateLimiterMiddleware(BaseHTTPMiddleware):
    """Simple per-client sliding-window rate limiter on all /api/* endpoints."""

    def __init__(self, app, max_requests: int = 180, window_seconds: int = 60):
        super().__init__(app)
        self.max_requests = max_requests
        self.window_seconds = window_seconds
        self._hits: Dict[str, deque] = defaultdict(deque)

    async def dispatch(self, request: Request, call_next) -> Response:
        if not request.url.path.startswith("/api/"):
            return await call_next(request)
        client_host = request.client.host if request.client else "127.0.0.1"
        now = time.monotonic()
        bucket = self._hits[client_host]
        cutoff = now - self.window_seconds
        while bucket and bucket[0] < cutoff:
            bucket.popleft()
        if len(bucket) >= self.max_requests:
            return JSONResponse({"detail": "Rate limit exceeded. Please retry shortly."}, status_code=429)
        bucket.append(now)
        return await call_next(request)
