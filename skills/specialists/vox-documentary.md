---
id: vox_documentary
name: Vox Editorial Collage
kind: specialist
category: Style Pack
always_on: false
stages: [Script, Assets, Storyboard, Video Clips]
gemini_models: [gemini-4-hydrogen, gemini-nano-banana-2.1, gemini-omni-1.2-flash, gemini-3.8-flash-tts]
when_to_use: >
  Use for smart documentary-style brand explainers, fintech/SaaS/tech storytelling, sustainability
  reports, or editorial campaign pieces that blend tactile cut-paper collage, halftone cutouts,
  physical drop shadows, and crisp 1.5–2 s visual beat progressions native to Gemini Omni Flash.
description: >
  Gemini Omni Flash native paper-collage editorial motion design (Part A grammar): textured
  newsprint/grid surfaces, crisp cut-out drop shadows, and self-assembling visual beats.
adapted_from: vox-documentary-dual-engine-skill (Part A — Gemini Omni Flash Grammar)
---

# Vox Editorial Collage

## When to Use
Enable **Vox Editorial Collage** when your commercial communicates an insight, innovation story, provenance map, or category comparison with crisp editorial journalism polish rather than standard live-action alone.

## Target Gemini Stack
- **Editorial Storyboard & Collage Keyframes**: `gemini-nano-banana-2.1`
- **Self-Assembling Motion Design**: `gemini-omni-1.2-flash` (Part A Gemini Omni Grammar inside the 4-Part Structure)
- **Editorial Narrator**: `gemini-3.8-flash-tts` (`Charon` / `Kore`)

## Core Rules (Gemini Omni Flash Part A Grammar)
1. **Name exact physical collage ingredients (never vague "motion graphics"):**
   - **Aged newsprint / architectural grid-paper backdrop** — off-white textured matte paper with faint grid lines, light grain, and soft edge vignette.
   - **Halftone cut-outs** — archival photography, diagrams, or accent shapes rendered with crisp printed dot texture.
   - **Physical drop-shadowed cut edges** — every layered element carries a sharp paper-cut outline and real tactile drop shadow so it reads as a physical piece resting above the surface.
2. **Self-assembling 1.5–2 s beat progressions.** Rather than a passive slow zoom over a static graphic, direct elements to physically slide in, snap cleanly into position, highlight with bold brand accent color, or peel back to reveal the canonical Hero Product.
3. **Hero Product remains sharp and authentic.** Anchor the canonical 3D Hero Product cleanly as the unmistakable hero focal object framed by editorial collage layers and brand palette highlights.
4. **Crisp spoken narrative rhythm.** Keep voiceover tight (≤ 8 words per 3 s beat) and pair collage snaps with subtle paper-slide and mechanical-click foley in `SOUND:`.

## Prompt Directives

### Visual Directive
SKILL — VOX EDITORIAL COLLAGE (Nano Banana 2.1): Incorporate tactile off-white textured newsprint or architectural grid-paper backdrops, crisp paper-cut outlines with physical drop shadows, duotone halftone editorial accents in the brand palette, and bold graphic clarity framing the canonical Hero Product.

### Video Directive
SKILL — VOX DOCUMENTARY MOTION (Gemini Omni 1.2 Flash Part A Grammar): Use self-assembling tactile paper-collage elements with crisp physical drop-shadows, purposeful 1.5–2s visual beat progressions (elements sliding, snapping, or layering cleanly into place), subtle paper-cut foley, and bold editorial reveals rather than passive flat zooms.

## Guardrails & Anti-Patterns
- Never mix Seedance-only timeline syntax into Gemini Omni prompts; use native Gemini Omni visual-beat prose inside the 4-Part Structure.
- Avoid cluttered unreadable walls of micro-text; rely on bold visual metaphors, clean shapes, and the sharp Hero Product.
