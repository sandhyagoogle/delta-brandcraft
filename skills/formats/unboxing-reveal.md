---
id: unboxing_reveal
name: Unboxing -> Reveal
kind: ad_format
category: Commercial Format
always_on: false
stages: [Script, Storyboard, Audio, Video Clips, Final Cut]
gemini_models: [gemini-4-hydrogen, gemini-nano-banana-2.1, gemini-omni-1.2-flash, gemini-3.8-flash-tts, lyria-3.5]
badge: Curiosity
recommended_transition: crossfade
recommended_music_preset: tech_keynote
when_to_use: >
  Use for flagship product launches, consumer electronics, collectibles, packaging-forward beauty
  or beverage reveals where tactile anticipation builds from a sealed silhouette to the unmistakable
  unveiling of the canonical Hero Product.
description: >
  Builds tactile anticipation from architectural packaging silhouette to a clean hand-safe reveal
  and rim-lit sculptural Hero Product hero shot.
adapted_from: seedance-master-director (higgsfield-ads-studio), gemini-omni-cinematic-guide.md
---

# Unboxing -> Reveal

## When to Use
Select **Unboxing -> Reveal** when packaging craft, anticipation, and a dramatic first unveiling of the product silhouette are the centerpiece of the commercial.

## Target Gemini Stack
- **Script & Storyboard**: `gemini-4-hydrogen` + `gemini-nano-banana-2.1`
- **Reveal Motion**: `gemini-omni-1.2-flash` (4-Part Prompt Structure)
- **Audio**: `lyria-3.5` (`tech_keynote`) + `gemini-3.8-flash-tts` (`Charon` / `Kore`)

## Core Rules
1. **Three-act curiosity curve:**
   - **Act 1 — Sealed Silhouette Teaser**: Crisp box edges, architectural rim shadows, matte paper grain, and rising anticipation.
   - **Act 2 — Clean Tactile Opening**: Keep hand-to-box physics simple and clean (single lid lift gliding straight upward, or hands-free sculptural opening via cut-around) so Gemini Omni never warps fingers.
   - **Act 3 — Sculptural Hero Reveal**: Light sweeps across the newly revealed canonical Hero Product, locking rigid 3D geometry and exact label clarity.
2. **State open-lid continuity explicitly.** Once packaging opens, state clearly that the lid stays lifted/off-frame so it never snaps shut mid-shot.
3. **Tactile ASMR foley.** Include crisp paper slide, magnetic clasp release, and soft felt settle in the `SOUND:` block.

## Prompt Directives

### Script Directive
AD FORMAT — UNBOXING TO HERO REVEAL: Build tactile curiosity across acts: (1) Crisp sealed packaging / architectural shadow teaser, (2) Clean hands-free or simplified cut-around reveal (avoid complex multi-finger hand physics; cheat contact via tight cut), (3) Dramatic rim-lit sculptural hero reveal showcasing exact unaltered 3D product contours.

### Cut Craft Directive
Use tight macro-to-hero reveal contrast; cut cleanly around touch points for flawless hand physics.

## Guardrails & Anti-Patterns
- Never ask Gemini Omni to animate ten intricate fingers untying ribbons or peeling plastic wrap in a single continuous take.
- Never alter the Hero Product's proportions between the unboxing beat and the hero lockup.
