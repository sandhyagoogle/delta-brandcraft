---
id: claymation_stopmotion
name: Handmade Stop-Motion / Claymation
kind: specialist
category: Style Pack
always_on: false
stages: [Script, Assets, Storyboard, Video Clips]
gemini_models: [gemini-4-hydrogen, gemini-nano-banana-2.1, gemini-omni-1.2-flash, gemini-3.8-flash-tts]
when_to_use: >
  Use when crafting charming, tactile handcrafted claymation or miniature tabletop stop-motion
  brand explainers, playful seasonal spots, or family stories specifically tuned to Gemini Omni
  1.2 Flash's strongest stylized stop-motion capabilities.
description: >
  Tactile handcrafted clay/miniature stop-motion look tuned directly to Gemini Omni 1.2 Flash,
  incorporating real flow-tested rules for background locks, prop state, and off-screen narration.
adapted_from: claymation-explainer-director (failure-log.md & flow-notes.md)
---

# Handmade Stop-Motion / Claymation

## When to Use
Enable **Handmade Stop-Motion / Claymation** when you want an unmistakable handcrafted plasticine/miniature tabletop commercial aesthetic—especially effective for playful explainers, food & beverage origin stories, seasonal gift campaigns, and whimsical brand storytelling.

## Target Gemini Stack
- **Miniature Set & Character Sheets**: `gemini-nano-banana-2.1`
- **Stop-Motion Animation**: `gemini-omni-1.2-flash` (4-Part Prompt Structure)
- **Off-Screen Narrator**: `gemini-3.8-flash-tts` (`Puck` / `Aoede`)

## Core Rules (Distilled from Real Gemini Omni Flash Tests)
1. **Attach a locked tabletop set image.** Never animate miniature stop-motion cold from text alone—always bind the storyboard/set reference image so tabletop scale and handmade lighting stay locked.
2. **One big transformation + camera move per shot.** Small timid verbs feel stiff in stop-motion; choreograph one joyful, unmistakable physical set transformation paired with a smooth miniature camera push or tilt.
3. **Name what is behind AND what must NOT appear.** Close-ups and low angles in claymation tend to invent unwanted full kitchens or rooms unless you explicitly state the backdrop boundary (`"warm matte ceramic studio backdrop behind; nothing else appears behind"`).
4. **Explicit prop-state persistence.** If a lid pops open or an ingredient moves, state explicitly: `"From this moment the lid stays resting on the table"` so it never snaps back.
5. **Keep full subject framed with headroom.** State `"entire miniature subject fully in frame with clean breathing space above"` to prevent top-edge crop cutoffs.
6. **Off-screen narration + zero punctuation in clay labels.** Keep voiceover off-screen (`"nothing on screen speaks"`, ≤ 8 words per 3 s shot) and avoid commas or tiny punctuation on physical clay signage.
7. **Keep the canonical Hero Product crisp and recognizable** even as supporting sets, characters, and miniature props embrace warm sculpted clay, felt, and tactile fingerprint-matte craft.

## Prompt Directives

### Visual Directive
SKILL — HANDMADE STOP-MOTION (Nano Banana 2.1): Render supporting environments, characters, and props in tactile handcrafted plasticine clay, felt, and miniature tabletop diorama textures with warm practical miniature lighting and clean top headroom (while keeping the canonical Hero Product crisp and recognizable).

### Video Directive
SKILL — HANDMADE STOP-MOTION (Gemini Omni 1.2 Flash): Animate with tactile stop-motion charm, subtle handcrafted frame cadence, one clear physical set transformation + motivated camera move per shot, explicit background boundaries ('nothing else appears behind'), persistent prop states, and off-screen narration ('nothing on screen speaks').

## Guardrails & Anti-Patterns
- Never put tiny punctuation-heavy sentences on sculpted clay signs.
- Never allow flat vector clip-art styling to bleed into the handcrafted physical miniature lighting.
- Never let onscreen clay characters lip-sync long dialogue blocks—keep narration cleanly off-screen.
