---
id: plate_to_video_compositing
name: 3D Plate-to-Video Finishing
kind: specialist
category: Cinematography
always_on: false
stages: [Assets, Storyboard, Video Clips, Audit]
gemini_models: [gemini-4-hydrogen, gemini-nano-banana-2.1, gemini-omni-1.2-flash]
when_to_use: >
  Use when transforming Stage 1 3D turntable renders, grey/studio 3D blockout plates, or clean
  multi-angle product cutouts into photorealistic live-action commercial environments via
  Nano Banana 2.1 + Gemini Omni 1.2 Flash without losing 3D perspective or geometry.
description: >
  Elevates 3D stage renders and blockout plates into photorealistic commercial footage using
  multi-view location sheets, matched perspective/lighting integration, and structured flaw fixes.
adapted_from: madmae-plate-to-video.zip
---

# 3D Plate-to-Video Finishing

## When to Use
Enable **3D Plate-to-Video Finishing** when starting from BrandCraft's **Stage 1 3D Stage** captures (or an uploaded `.GLB` turntable pack) and finishing them into grounded, photorealistic real-world commercial scenes with matched reflections, shadows, and camera perspective.

## Target Gemini Stack
- **Plate-to-Scene Director & Flaw Diagnostics**: `gemini-4-hydrogen`
- **Multi-View Location Sheets & Hero Composite Frames**: `gemini-nano-banana-2.1`
- **Photoreal Video Finishing**: `gemini-omni-1.2-flash` (4-Part Prompt Structure)

## Core Rules
1. **Always pair 3D plates with a multi-view Location Sheet (2x2), never a loose text-only room.** Multi-view location sheets give `gemini-nano-banana-2.1` and `gemini-omni-1.2-flash` true 3D room memory instead of flat wallpaper backgrounds.
2. **Match perspective, horizon line, and contact shadows.** Ground the 3D Hero Product plate cleanly onto real physical surfaces (honed travertine, wet asphalt, brushed walnut, studio glass) with true directional contact shadows, subtle environment reflections, and matching focal-length compression.
3. **Never alter the 3D plate's canonical geometry.** Surface reflections, ambient color bounce, condensation, and caustic highlights evolve naturally around the product, while every ridge, bevel, seam, and logo from the 3D render stays 100% rigid.
4. **Full-prompt revision discipline on fixes.** Whenever a rendered clip reveals floating shadows, mismatched scale, or material glare, issue a complete, surgical single-goal revision rather than patching contradictory fragments.

## Prompt Directives

### Visual Directive
SKILL — 3D PLATE-TO-VIDEO FINISHING (Nano Banana 2.1): Ground the canonical 3D Hero Product render physically into the multi-view location environment with exact perspective horizon alignment, authentic surface contact shadows, realistic environmental reflections across metal/glass finishes, and zero geometry alteration.

### Video Directive
SKILL — 3D PLATE-TO-VIDEO FINISHING (Gemini Omni 1.2 Flash): Preserve the 3D Hero Product's rigid perspective, scale, and proportions from Image 1/Image 2 while animating real-world light sweeps, grounded contact shadows, environmental reflections, and subtle atmospheric depth across the scene.

## Guardrails & Anti-Patterns
- Never leave a 3D product render looking "cut out" or floating above a surface without grounded contact shadow and bounce light.
- Never allow environment lighting to overwrite or distort canonical brand colors on the Hero Product itself.
