# BrandCraft Studio

A standalone 7-stage **Brand-Consistent Commercial Video Ad Director & VLM Auditing Orchestrator**, engineered as a full upgrade over the Google Flow prototype.

## Quick Start

### 1. Run Production Studio (Single Server on `http://127.0.0.1:8787`)
```bash
cd backend
uv run uvicorn app.main:app --host 127.0.0.1 --port 8787
```
Open **http://127.0.0.1:8787** in your browser.

### 2. Development Mode (Hot-Reload Frontend + Backend)
```bash
./start.sh
```
- Frontend UI: `http://127.0.0.1:5173`
- Backend BFF API: `http://127.0.0.1:8787`

## Live Gemini API vs. Zero-Key Studio Preview Mode

- **Studio Preview Mode (Zero-Key Default)**: Works immediately out of the box with interactive Three.js 3D product turntable capture, real Pillow color quantization & WCAG 2.1 contrast analysis, 6-rule R2V prompt linting, smooth Canvas multi-angle video preview renders, real multi-clip crossfade stitching with Branded End-Cards, and real extracted-keyframe CIELAB ΔE pixel auditing.
- **Live Gemini API Mode**: Set `GEMINI_API_KEY` in your shell environment OR configure it inside the top-bar **Provider Settings Vault** (stored server-side in gitignored `backend/.brandcraft.env` with `0600` permissions) to activate:
  - **`gemini-4-hydrogen` / `gemini-4-neon` / `gemini-4-carbon`**: Multimodal Creative Director R2V prompt synthesis, storyboard choreography, brand guide drafting, and frame-by-frame VLM compliance auditing.
  - **`gemini-omni-1.2-flash`**: True up-to-6-image Ingredients/Reference-to-Video (R2V), First-Frame I2V, Seamless Keyframe Loops, `3s`–`15s`, up to `4k`, plus turn-by-turn remediation edits and extensions via `previous_interaction_id`.
  - **`gemini-nano-banana-2.1`**: Low-cost storyboard keyframe pre-visualization before rendering video.
  - **External Video Providers**: Configurable server-side adapters for Runway Gen-4, Luma Ray 2, Kling Cinema, and Custom HTTPS REST video inference endpoints.
