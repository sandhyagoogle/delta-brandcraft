"""BrandCraft Studio FastAPI BFF Server (strictly bound to 127.0.0.1)."""

from __future__ import annotations

import base64
import logging
import os
import re
import uuid
from contextlib import asynccontextmanager
from pathlib import Path
from typing import Any, Dict, List

from fastapi import FastAPI, File, Form, HTTPException, Query, UploadFile
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import FileResponse, JSONResponse
from fastapi.staticfiles import StaticFiles

from .ai_providers import (
    choreograph_storyboard_shots,
    draft_style_guidelines,
    edit_or_extend_shot,
    generate_director_script,
    generate_frame_motion_prompt,
    generate_storyboard_previz,
    lint_shot_prompt,
    parse_screenplay_to_shots,
    render_shot_video,
    run_vlm_compliance_audit,
    synthesize_storyboard_prompts,
    test_gemini_connection,
)
from .color_science import color_profile, extract_brand_palette_from_image, wcag_contrast_ratio
from .pdf_extractor import extract_brand_guide_from_pdf
from .world_assets import extract_world_assets_from_script, generate_world_asset_image
from .storyboard_engine import plan_scene_storyboard, render_storyboard_frame
from .voice_engine import list_voice_presets, synthesize_brand_voice
from .music_engine import generate_commercial_music, list_music_presets
from .audio_director import direct_commercial_audio
from .skills_registry import list_skills_catalog
from .gemini_client import get_gemini_auth_info
from .product_examples import (
    list_product_examples,
    resolve_example_image_path,
    resolve_example_model_path,
    select_product_example,
)
from .database import (
    delete_brand_kit,
    get_media_asset,
    init_db,
    insert_media_asset,
    list_brand_kits,
    list_campaigns,
    save_campaign,
    upsert_brand_kit,
)
from .models import (
    AutoMotionPromptRequest,
    BrandKitUpsertRequest,
    CampaignSaveRequest,
    ChoreographShotsRequest,
    DirectAudioPlanRequest,
    DraftGuidelinesRequest,
    EditOrExtendShotRequest,
    ExtractWorldAssetsRequest,
    GenerateMusicRequest,
    GenerateScriptRequest,
    GenerateWorldAssetImageRequest,
    PaletteContrastRequest,
    ParseScriptRequest,
    PlanSceneStoryboardRequest,
    PrevizKeyframeRequest,
    ProviderSettingsUpdateRequest,
    RenderShotRequest,
    RenderStoryboardFrameRequest,
    RunAuditRequest,
    SnapshotUploadRequest,
    SynthesizePromptsRequest,
    VoiceSynthesizeRequest,
)
from .security import (
    FRAMES_DIR,
    MEDIA_DIR,
    RENDERS_DIR,
    RateLimiterMiddleware,
    SecurityHeadersMiddleware,
    get_provider_secret,
    mask_secret,
    safe_resolve_path,
    sanitize_error,
    save_local_provider_keys,
    validate_and_save_upload,
    validate_asset_id,
    validate_hex_color,
)

logging.basicConfig(level=logging.INFO, format="%(asctime)s [%(levelname)s] %(name)s: %(message)s")
logger = logging.getLogger("brandcraft.server")

MAX_RENDER_VIDEO_BYTES = 100 * 1024 * 1024  # 100 MB
SAFE_FRAME_NAME_RE = re.compile(r"^frame_[a-f0-9]{32}\.(png|jpg)$")
SAFE_KIT_ID_RE = re.compile(r"^[A-Za-z0-9_\-]{3,64}$")


@asynccontextmanager
async def lifespan(_app: FastAPI):
    init_db()
    logger.info("BrandCraft Studio BFF initialized on localhost.")
    yield


# TODO(security): Local single-user workstation architecture does not enable multi-tenant OAuth/RBAC/cookie sessions.
# Before any shared or remote deployment, add OIDC authentication, HttpOnly/Secure __Host- sessions with CSRF tokens,
# per-user resource ownership authorization checks, and KMS-backed API key management.
app = FastAPI(title="BrandCraft Studio BFF", version="2.0.0", lifespan=lifespan)

app.add_middleware(SecurityHeadersMiddleware)
app.add_middleware(RateLimiterMiddleware, max_requests=240, window_seconds=60)
app.add_middleware(
    CORSMiddleware,
    allow_origins=[
        "http://127.0.0.1:5173",
        "http://localhost:5173",
        "http://127.0.0.1:8787",
        "http://localhost:8787",
    ],
    allow_credentials=False,
    allow_methods=["GET", "POST", "PUT", "DELETE", "OPTIONS"],
    allow_headers=["Content-Type"],
)


def _compute_palette_analysis(p: Dict[str, str]) -> Dict[str, Any]:
    keys = [
        ("primary", "Primary", validate_hex_color(p["primaryHex"])),
        ("secondary", "Secondary", validate_hex_color(p["secondaryHex"])),
        ("accent", "Accent", validate_hex_color(p["accentHex"])),
        ("neutralDark", "Neutral Dark", validate_hex_color(p["neutralDarkHex"], "#0B0E14")),
        ("neutralLight", "Neutral Light", validate_hex_color(p["neutralLightHex"], "#F7F4EE")),
    ]
    profiles = {k: color_profile(hx) for k, _, hx in keys}

    # Key WCAG contrast pairs used in broadcast/digital brand compliance
    pairs = [
        ("Neutral Light on Neutral Dark", keys[4][2], keys[3][2]),
        ("Primary on Neutral Dark", keys[0][2], keys[3][2]),
        ("Accent on Neutral Dark", keys[2][2], keys[3][2]),
        ("Primary on Neutral Light", keys[0][2], keys[4][2]),
        ("Secondary on Neutral Light", keys[1][2], keys[4][2]),
        ("Neutral Dark on Primary", keys[3][2], keys[0][2]),
        ("Neutral Light on Primary", keys[4][2], keys[0][2]),
    ]
    matrix = []
    for label, fg, bg in pairs:
        ratio = wcag_contrast_ratio(fg, bg)
        grade = "AAA" if ratio >= 7.0 else ("AA" if ratio >= 4.5 else ("AA Large" if ratio >= 3.0 else "FAIL"))
        matrix.append({
            "label": label,
            "foreground": fg,
            "background": bg,
            "ratio": ratio,
            "grade": grade,
            "passesAA": ratio >= 4.5,
        })
    return {"profiles": profiles, "contrastMatrix": matrix}


@app.get("/api/health")
def health() -> Dict[str, Any]:
    auth = get_gemini_auth_info()
    return {
        "status": "ok",
        "app": "BrandCraft Studio",
        "geminiConfigured": auth["configured"],
        "executionMode": auth["executionMode"],
        "authMode": auth["authMode"],
        "gcpProject": auth["project"],
        "gcpLocation": auth["location"],
        "models": {
            "director": "gemini-4-hydrogen",
            "auditor": "gemini-4-hydrogen",
            "previz": "gemini-nano-banana-2.1",
            "video": "gemini-omni-1.2-flash",
            "tts": "gemini-3.8-flash-tts",
        },
    }


@app.get("/api/settings/providers")
def get_provider_settings() -> Dict[str, Any]:
    def _status(name: str, is_plain: bool = False) -> Dict[str, Any]:
        val = get_provider_secret(name)
        from_env = bool(os.environ.get(name, "").strip())
        return {
            "configured": bool(val),
            "source": "environment" if from_env else ("local_vault" if val else "unset"),
            "masked": val if (is_plain and val) else mask_secret(val),
        }

    auth = get_gemini_auth_info()
    return {
        "executionMode": auth["executionMode"],
        "authMode": auth["authMode"],
        "gcpProject": auth["project"],
        "gcpLocation": auth["location"],
        "adcAvailable": auth["adcAvailable"],
        "providers": {
            "GCP_PROJECT_ID": _status("GCP_PROJECT_ID", is_plain=True),
            "GCP_LOCATION": _status("GCP_LOCATION", is_plain=True),
            "GCP_GCS_BUCKET": _status("GCP_GCS_BUCKET", is_plain=True),
            "GEMINI_API_KEY": _status("GEMINI_API_KEY"),
            "RUNWAY_API_KEY": _status("RUNWAY_API_KEY"),
            "LUMA_API_KEY": _status("LUMA_API_KEY"),
            "KLING_API_KEY": _status("KLING_API_KEY"),
            "CUSTOM_VIDEO_ENDPOINT": _status("CUSTOM_VIDEO_ENDPOINT", is_plain=True),
            "CUSTOM_VIDEO_API_KEY": _status("CUSTOM_VIDEO_API_KEY"),
        },
    }


@app.post("/api/settings/providers")
def update_provider_settings(req: ProviderSettingsUpdateRequest) -> Dict[str, Any]:
    save_local_provider_keys(req.model_dump())
    return get_provider_settings()


@app.post("/api/settings/test-gemini")
def api_test_gemini_connection() -> Dict[str, Any]:
    return test_gemini_connection()


@app.post("/api/media/upload")
async def upload_media(
    file: UploadFile = File(...),
    category: str = Form("hero"),
) -> Dict[str, Any]:
    content = await file.read()
    asset_id, stored, mime, width, height = validate_and_save_upload(
        content=content,
        original_filename=file.filename or "upload.png",
        category=category,
    )
    return insert_media_asset(
        asset_id=asset_id,
        category=category,
        original_name=os.path.basename(file.filename or stored)[:160],
        stored_filename=stored,
        mime_type=mime,
        size_bytes=len(content),
        width=width,
        height=height,
    )


@app.post("/api/media/snapshot")
def upload_3d_snapshot(req: SnapshotUploadRequest) -> Dict[str, Any]:
    match = re.match(r"^data:(image/(?:png|jpeg|webp));base64,(.+)$", req.dataUrl)
    if not match:
        raise HTTPException(status_code=400, detail="Snapshot must be a valid PNG, JPEG, or WebP data URL.")
    try:
        raw = base64.b64decode(match.group(2))
    except Exception:
        raise HTTPException(status_code=400, detail="Invalid base64 snapshot encoding.")
    asset_id, stored, mime, width, height = validate_and_save_upload(
        content=raw,
        original_filename=req.filename,
        category=req.category,
    )
    return insert_media_asset(
        asset_id=asset_id,
        category=req.category,
        original_name=os.path.basename(req.filename)[:160],
        stored_filename=stored,
        mime_type=mime,
        size_bytes=len(raw),
        width=width,
        height=height,
    )


@app.post("/api/media/upload-render")
async def upload_rendered_video(
    file: UploadFile = File(...),
    label: str = Form("commercial_render"),
) -> Dict[str, Any]:
    """Persists client-composited Studio Preview or stitched master commercial video (strict MP4/WebM magic check)."""
    content = await file.read()
    if not content or len(content) > MAX_RENDER_VIDEO_BYTES:
        raise HTTPException(status_code=413, detail="Video exceeds 100 MB safety limit or is empty.")

    # Sniff real video container magic bytes (EBML/WebM or ISO BMFF MP4)
    is_webm = content.startswith(b"\x1a\x45\xdf\xa3")
    is_mp4 = len(content) >= 12 and content[4:8] == b"ftyp"
    if not is_webm and not is_mp4:
        raise HTTPException(status_code=400, detail="Uploaded video must be a valid MP4 or WebM container.")

    ext = ".mp4" if is_mp4 else ".webm"
    mime = "video/mp4" if is_mp4 else "video/webm"
    asset_id = uuid.uuid4().hex
    stored = f"{asset_id}{ext}"
    out_path = safe_resolve_path(RENDERS_DIR, stored)
    out_path.write_bytes(content)
    try:
        os.chmod(out_path, 0o600)
    except OSError:
        pass

    safe_label = re.sub(r"[^A-Za-z0-9_\-]", "_", label)[:60] or "brandcraft_video"
    return insert_media_asset(
        asset_id=asset_id,
        category="render",
        original_name=f"{safe_label}{ext}",
        stored_filename=stored,
        mime_type=mime,
        size_bytes=len(content),
        width=None,
        height=None,
    )


@app.get("/api/media/{asset_id}")
def serve_media(asset_id: str, download: int = Query(default=0)):
    validate_asset_id(asset_id)
    record = get_media_asset(asset_id)
    if not record:
        raise HTTPException(status_code=404, detail="Media asset not found.")
    stored = record["stored_filename"]
    file_path = None
    for base in (MEDIA_DIR, RENDERS_DIR):
        cand = safe_resolve_path(base, stored)
        if cand.exists():
            file_path = cand
            break
    if not file_path:
        raise HTTPException(status_code=404, detail="Stored asset file missing.")

    headers = {"X-Content-Type-Options": "nosniff"}
    safe_dl_name = re.sub(r"[^A-Za-z0-9._\-]", "_", record["original_name"])[:100] or stored
    if download == 1:
        headers["Content-Disposition"] = f'attachment; filename="{safe_dl_name}"'
    return FileResponse(path=str(file_path), media_type=record["mime_type"], headers=headers)


@app.get("/api/frames/{filename}")
def serve_audit_frame(filename: str):
    if not SAFE_FRAME_NAME_RE.match(filename):
        raise HTTPException(status_code=400, detail="Invalid frame filename.")
    fpath = safe_resolve_path(FRAMES_DIR, filename)
    if not fpath.exists():
        raise HTTPException(status_code=404, detail="Audit keyframe not found.")
    mime = "image/jpeg" if filename.endswith(".jpg") else "image/png"
    return FileResponse(path=str(fpath), media_type=mime, headers={"X-Content-Type-Options": "nosniff"})


@app.post("/api/palette/extract/{asset_id}")
def extract_palette(asset_id: str) -> Dict[str, Any]:
    validate_asset_id(asset_id)
    record = get_media_asset(asset_id)
    if not record:
        raise HTTPException(status_code=404, detail="Hero asset not found.")
    path = safe_resolve_path(MEDIA_DIR, record["stored_filename"])
    if not path.exists():
        raise HTTPException(status_code=404, detail="Hero image file missing.")
    extracted = extract_brand_palette_from_image(path)
    analysis = _compute_palette_analysis(extracted)
    return {"extracted": extracted, "analysis": analysis}


@app.post("/api/palette/analyze")
def analyze_palette(req: PaletteContrastRequest) -> Dict[str, Any]:
    return _compute_palette_analysis(req.model_dump())


@app.post("/api/brand-guide/extract-pdf")
async def api_extract_brand_guide_pdf(file: UploadFile = File(...)) -> Dict[str, Any]:
    """Extracts complete Brand Palette + Corporate Style Guidelines from an uploaded Brand Book PDF."""
    content = await file.read()
    try:
        result = extract_brand_guide_from_pdf(content, file.filename or "brand_guidelines.pdf")
        pal = result.get("palette") or {}
        analysis_input = {
            "primaryHex": pal.get("primaryHex", "#C8A45D"),
            "secondaryHex": pal.get("secondaryHex", "#1F2937"),
            "accentHex": pal.get("accentHex", "#F59E0B"),
            "neutralDarkHex": pal.get("neutralDarkHex", "#0B0E14"),
            "neutralLightHex": pal.get("neutralLightHex", "#F7F4EE"),
        }
        result["analysis"] = _compute_palette_analysis(analysis_input)
        return result
    except HTTPException:
        raise
    except Exception as exc:
        logger.error("PDF brand guide extraction failed: %s", sanitize_error(exc))
        raise HTTPException(status_code=500, detail=sanitize_error(exc))


@app.get("/api/brand-kits")
def api_list_brand_kits() -> Dict[str, Any]:
    return {"kits": list_brand_kits()}


@app.post("/api/brand-kits")
def api_upsert_brand_kit(req: BrandKitUpsertRequest) -> Dict[str, Any]:
    if req.id and not SAFE_KIT_ID_RE.match(req.id):
        raise HTTPException(status_code=400, detail="Invalid brand kit ID.")
    kit = upsert_brand_kit(req.name, req.palette.model_dump(), req.guidelines.model_dump(), req.id)
    return {"kit": kit}


@app.delete("/api/brand-kits/{kit_id}")
def api_delete_brand_kit(kit_id: str) -> Dict[str, Any]:
    if not SAFE_KIT_ID_RE.match(kit_id):
        raise HTTPException(status_code=400, detail="Invalid brand kit ID.")
    deleted = delete_brand_kit(kit_id)
    if not deleted:
        raise HTTPException(status_code=404, detail="Brand kit not found.")
    return {"deleted": True}


@app.get("/api/campaigns")
def api_list_campaigns() -> Dict[str, Any]:
    return {"campaigns": list_campaigns()}


@app.post("/api/campaigns")
def api_save_campaign(req: CampaignSaveRequest) -> Dict[str, Any]:
    if req.id and not SAFE_KIT_ID_RE.match(req.id):
        raise HTTPException(status_code=400, detail="Invalid campaign ID.")
    return save_campaign(req.id, req.name, req.state)


@app.post("/api/guidelines/draft")
def api_draft_guidelines(req: DraftGuidelinesRequest) -> Dict[str, Any]:
    try:
        return draft_style_guidelines(req)
    except Exception as exc:
        logger.error("Draft guidelines failed: %s", sanitize_error(exc))
        raise HTTPException(status_code=500, detail=sanitize_error(exc))


@app.post("/api/director/script")
def api_generate_director_script(req: GenerateScriptRequest) -> Dict[str, Any]:
    try:
        return generate_director_script(req)
    except Exception as exc:
        logger.error("Director script generation failed: %s", sanitize_error(exc))
        raise HTTPException(status_code=500, detail=sanitize_error(exc))


@app.post("/api/director/parse-script")
def api_parse_director_script(req: ParseScriptRequest) -> Dict[str, Any]:
    try:
        primary_hex = validate_hex_color(req.brandPalette.primaryHex) if req.brandPalette else "#C8A45D"
        return parse_screenplay_to_shots(
            req.scriptText,
            duration_per_scene=req.durationPerScene,
            product_angle_ids=req.productAngleIds,
            primary_hex=primary_hex,
        )
    except Exception as exc:
        logger.error("Screenplay parse failed: %s", sanitize_error(exc))
        raise HTTPException(status_code=500, detail=sanitize_error(exc))


@app.post("/api/assets/extract-from-script")
def api_extract_world_assets(req: ExtractWorldAssetsRequest) -> Dict[str, Any]:
    try:
        return extract_world_assets_from_script(req)
    except Exception as exc:
        logger.error("World assets extraction failed: %s", sanitize_error(exc))
        raise HTTPException(status_code=500, detail=sanitize_error(exc))


@app.post("/api/assets/generate")
def api_generate_world_asset_image(req: GenerateWorldAssetImageRequest) -> Dict[str, Any]:
    try:
        return generate_world_asset_image(req)
    except Exception as exc:
        logger.error("World asset sheet generation failed: %s", sanitize_error(exc))
        raise HTTPException(status_code=500, detail=sanitize_error(exc))


@app.post("/api/storyboard/plan-scene")
def api_plan_scene_storyboard(req: PlanSceneStoryboardRequest) -> Dict[str, Any]:
    try:
        return plan_scene_storyboard(req)
    except Exception as exc:
        logger.error("Scene storyboard planning failed: %s", sanitize_error(exc))
        raise HTTPException(status_code=500, detail=sanitize_error(exc))


@app.post("/api/storyboard/render-frame")
def api_render_storyboard_frame(req: RenderStoryboardFrameRequest) -> Dict[str, Any]:
    try:
        return render_storyboard_frame(req)
    except Exception as exc:
        logger.error("Storyboard frame render failed: %s", sanitize_error(exc))
        raise HTTPException(status_code=500, detail=sanitize_error(exc))


@app.post("/api/storyboard/choreograph")
def api_choreograph_storyboard(req: ChoreographShotsRequest) -> Dict[str, Any]:
    try:
        return choreograph_storyboard_shots(req)
    except Exception as exc:
        logger.error("Choreograph storyboard failed: %s", sanitize_error(exc))
        raise HTTPException(status_code=500, detail=sanitize_error(exc))


@app.post("/api/prompts/synthesize")
def api_synthesize_prompts(req: SynthesizePromptsRequest) -> Dict[str, Any]:
    try:
        return synthesize_storyboard_prompts(req)
    except Exception as exc:
        logger.error("Prompt synthesis failed: %s", sanitize_error(exc))
        raise HTTPException(status_code=500, detail=sanitize_error(exc))


@app.post("/api/prompts/lint")
def api_lint_prompt(payload: Dict[str, Any]) -> Dict[str, Any]:
    prompt = str(payload.get("prompt", ""))[:5000]
    primary_hex = validate_hex_color(str(payload.get("primaryHex", "#C8A45D")))
    has_angles = bool(payload.get("hasAngles", False))
    return lint_shot_prompt(prompt, primary_hex, has_angles)


@app.post("/api/prompts/frame-motion")
def api_frame_motion_prompt(req: AutoMotionPromptRequest) -> Dict[str, Any]:
    try:
        return generate_frame_motion_prompt(req)
    except Exception as exc:
        logger.error("Auto motion prompt failed: %s", sanitize_error(exc))
        raise HTTPException(status_code=500, detail=sanitize_error(exc))


@app.post("/api/previz/keyframe")
def api_previz_keyframe(req: PrevizKeyframeRequest) -> Dict[str, Any]:
    try:
        return generate_storyboard_previz(req)
    except ValueError as exc:
        raise HTTPException(status_code=400, detail=str(exc))
    except Exception as exc:
        logger.error("Previz generation failed: %s", sanitize_error(exc))
        raise HTTPException(status_code=500, detail=sanitize_error(exc))


@app.post("/api/render/shot")
def api_render_shot(req: RenderShotRequest) -> Dict[str, Any]:
    try:
        return render_shot_video(req)
    except ValueError as exc:
        raise HTTPException(status_code=400, detail=str(exc))
    except Exception as exc:
        logger.error("Shot render failed: %s", sanitize_error(exc))
        raise HTTPException(status_code=500, detail=sanitize_error(exc))


@app.post("/api/render/refine")
def api_refine_shot(req: EditOrExtendShotRequest) -> Dict[str, Any]:
    try:
        return edit_or_extend_shot(req)
    except ValueError as exc:
        raise HTTPException(status_code=400, detail=str(exc))
    except Exception as exc:
        logger.error("Shot refine/extend failed: %s", sanitize_error(exc))
        raise HTTPException(status_code=500, detail=sanitize_error(exc))


@app.get("/api/voice/presets")
def api_list_voice_presets() -> Dict[str, Any]:
    return {"presets": list_voice_presets()}


@app.post("/api/voice/synthesize")
def api_synthesize_voice(req: VoiceSynthesizeRequest) -> Dict[str, Any]:
    try:
        return synthesize_brand_voice(req)
    except ValueError as exc:
        raise HTTPException(status_code=400, detail=str(exc))
    except Exception as exc:
        logger.error("Voice synthesis failed: %s", sanitize_error(exc))
        raise HTTPException(status_code=500, detail=sanitize_error(exc))


@app.get("/api/audio/music/presets")
def api_list_music_presets() -> Dict[str, Any]:
    return {"presets": list_music_presets()}


@app.post("/api/audio/music/generate")
def api_generate_music(req: GenerateMusicRequest) -> Dict[str, Any]:
    try:
        return generate_commercial_music(req)
    except ValueError as exc:
        raise HTTPException(status_code=400, detail=str(exc))
    except Exception as exc:
        logger.error("Music generation failed: %s", sanitize_error(exc))
        raise HTTPException(status_code=500, detail=sanitize_error(exc))


@app.post("/api/audio/direct")
def api_direct_commercial_audio(req: DirectAudioPlanRequest) -> Dict[str, Any]:
    try:
        return direct_commercial_audio(req)
    except ValueError as exc:
        raise HTTPException(status_code=400, detail=str(exc))
    except Exception as exc:
        logger.error("Audio Director Agent failed: %s", sanitize_error(exc))
        raise HTTPException(status_code=500, detail=sanitize_error(exc))


@app.get("/api/skills")
def api_list_skills() -> Dict[str, Any]:
    return list_skills_catalog()


@app.get("/api/examples/products")
def api_list_product_examples() -> Dict[str, Any]:
    return {"examples": list_product_examples()}


@app.get("/api/examples/products/{example_id}/image")
def api_get_product_example_image(example_id: str):
    file_path, media_type = resolve_example_image_path(example_id)
    return FileResponse(
        path=file_path,
        media_type=media_type,
        headers={
            "X-Content-Type-Options": "nosniff",
            "Cache-Control": "public, max-age=86400",
        },
    )


@app.get("/api/examples/products/{example_id}/model")
def api_get_product_example_model(example_id: str):
    file_path, media_type = resolve_example_model_path(example_id)
    return FileResponse(
        path=file_path,
        media_type=media_type,
        headers={
            "X-Content-Type-Options": "nosniff",
            "Cache-Control": "public, max-age=86400",
        },
    )


@app.post("/api/examples/products/{example_id}/select")
def api_select_product_example(example_id: str) -> Dict[str, Any]:
    return select_product_example(example_id)


@app.post("/api/audit/run")
def api_run_audit(req: RunAuditRequest) -> Dict[str, Any]:
    try:
        return run_vlm_compliance_audit(req)
    except ValueError as exc:
        raise HTTPException(status_code=400, detail=str(exc))
    except Exception as exc:
        logger.error("VLM audit failed: %s", sanitize_error(exc))
        raise HTTPException(status_code=500, detail=sanitize_error(exc))


# Serve built React production bundle if available (keeps API and static cleanly separated from data/)
FRONTEND_DIST = (Path(__file__).resolve().parent.parent.parent / "frontend" / "dist").resolve()
if FRONTEND_DIST.exists() and (FRONTEND_DIST / "index.html").exists():
    assets_dir = FRONTEND_DIST / "assets"
    if assets_dir.exists():
        app.mount("/assets", StaticFiles(directory=str(assets_dir)), name="assets")
    draco_dir = FRONTEND_DIST / "draco"
    if draco_dir.exists():
        app.mount("/draco", StaticFiles(directory=str(draco_dir)), name="draco")

    @app.get("/")
    def serve_spa_root():
        return FileResponse(str(FRONTEND_DIST / "index.html"))
