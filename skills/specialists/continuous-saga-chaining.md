---
id: continuous_saga_chaining
name: Continuous Multi-Scene Saga
kind: specialist
category: Cinematography
always_on: false
stages: [Script, Storyboard, Video Clips]
gemini_models: [gemini-4-hydrogen, gemini-nano-banana-2.1, gemini-omni-1.2-flash]
when_to_use: >
  Use when producing longer multi-scene brand films (30s–90s+) where Scene 2, Scene 3, and
  Scene 4 must flow continuously from the prior scene via shared bridge frames, a continuous
  world clock, locked lighting/wardrobe/grade, and rhythmic ~5-second visual hooks.
description: >
  Chains multi-scene commercials seamlessly with bridge-frame handoffs, continuous world clock,
  locked wardrobe/grade/prop state, and 5-second visual suspense hooks.
adapted_from: seedance-saga-director.zip, story-prompt-generator-gem.docx
---

# Continuous Multi-Scene Saga

## When to Use
Enable **Continuous Multi-Scene Saga** whenever you are producing a longer narrative commercial or brand short film (4–12+ sequential clips) where every scene must feel cut from the exact same shoot rather than stitched from disconnected clips.

## Target Gemini Stack
- **Multi-Scene Continuity Planner**: `gemini-4-hydrogen`
- **Bridge-Frame Storyboard Sheets**: `gemini-nano-banana-2.1`
- **Seamless Scene-to-Scene Video**: `gemini-omni-1.2-flash` (4-Part Structure + Extend API)

## Core Rules
1. **Shared Bridge-Frame Handoff.** End Scene N on a clean, composed visual anchor (position, light angle, Hero Product orientation) and open Scene N+1 directly from that exact continuity bridge—changing shot size or angle across the cut without resetting the world.
2. **Continuous world clock & environment lock.** Maintain consistent time-of-day sun angle, weather, architectural layout, color grade, and wardrobe state across every scene unless a deliberate time jump is scripted.
3. **5-second visual hook cadence.** In extended brand films, introduce a fresh visual discovery, reveal, or emotional turn roughly every 4–5 seconds so viewer attention never flatlines.
4. **Carry character & prop anchor summaries forward.** Keep concise visual anchor markers consistent across every scene's storyboard and `REFERENCES:` header so characters and Hero Product never drift over long runtimes.

## Prompt Directives

### Visual Directive
SKILL — CONTINUOUS MULTI-SCENE SAGA (Nano Banana 2.1): Preserve identical time-of-day lighting angle, color grade, wardrobe, architectural landmarks, and Hero Product placement from the previous scene's closing bridge frame while introducing a fresh shot-scale contrast.

### Video Directive
SKILL — CONTINUOUS MULTI-SCENE SAGA (Gemini Omni 1.2 Flash): Open seamlessly from the prior beat's closing visual bridge state (continuous world clock, exact lighting direction, wardrobe, and prop placement), deliver one fresh narrative or product reveal every ~4–5s, and finish on a clean bridge moment that hands off smoothly to the next scene.

## Guardrails & Anti-Patterns
- Never reset sun direction, wardrobe details, or color grade between adjacent scenes in a continuous sequence.
- Never repeat the exact same static framing across consecutive scenes—change shot scale at the bridge cut.
