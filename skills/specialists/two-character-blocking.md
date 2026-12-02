---
id: two_character_blocking
name: Two-Character Blocking & Staging
kind: specialist
category: Performance
always_on: false
stages: [Script, Storyboard, Video Clips]
gemini_models: [gemini-4-hydrogen, gemini-nano-banana-2.1, gemini-omni-1.2-flash]
when_to_use: >
  Use whenever a commercial scene features two people interacting with each other and the Hero
  Product (gifting, sharing, conversation, consultation, duel/contrast) so screen sides, eyelines,
  identities, and handoffs stay rock-solid without identity blending or redundant prompt clutter.
description: >
  Locks two-character + Hero Product spatial triangles in storyboard frames so video prompts add
  only camera motion, speed, reaction beats, dialogue, and SFX without contradicting framing.
adapted_from: two-character-storyboard-seedance.docx
---

# Two-Character Blocking & Staging

## When to Use
Enable **Two-Character Blocking & Staging** whenever two characters share the screen—luxury gifting moments, café/beverage sharing, founder-and-customer exchanges, or dialogue commercials where keeping both identities and screen positions clean is critical.

## Target Gemini Stack
- **Blocking & Eyeline Planner**: `gemini-4-hydrogen`
- **Cinematic Movie-Frame Storyboards**: `gemini-nano-banana-2.1`
- **Focused Motion Layer**: `gemini-omni-1.2-flash` (4-Part Prompt Structure)

## Core Rules
1. **Every storyboard frame is a finished movie frame, not a pose chart.** Compose Character A, Character B, and the Hero Product together inside real directional lighting and depth so `gemini-nano-banana-2.1` locks exact screen sides, eyelines, heights, and spatial distances first.
2. **Don't re-describe what the storyboard already locks.** Once the storyboard frame establishes environment, camera angle, and standing positions, the `gemini-omni-1.2-flash` motion prompt concentrates on what the still cannot show: **physical action progression, camera move, timing/speed, reaction beats, dialogue, and SFX**.
3. **Explicit screen-side & 180-degree axis lock.** Always keep Character A and Character B on their established screen sides across cuts (`"Character A remains on frame-left facing right; Character B remains on frame-right facing left; keep camera on the same side of the eyeline axis"`).
4. **Visually contrasting character anchors.** Give Character A and Character B distinct silhouettes, hair colors, and wardrobe tones so the video model never swaps faces or merges outfits during interaction.
5. **Clean product handoff choreography.** Keep any pass/gifting of the Hero Product simple—set down on a shared surface or clean single-beat reach—so hands never tangle mid-frame.

## Prompt Directives

### Visual Directive
SKILL — TWO-CHARACTER BLOCKING (Nano Banana 2.1): Compose a finished cinematic movie frame locking Character A (frame-left) and Character B (frame-right) in a clear spatial triangle with the canonical Hero Product, distinct silhouettes/wardrobes, natural eyelines, and coherent directional lighting.

### Video Directive
SKILL — TWO-CHARACTER BLOCKING (Gemini Omni 1.2 Flash): Treat the storyboard keyframe as authoritative for positions, camera angle, and environment—focus motion prose strictly on ordered action beats, camera travel, speed, reaction timing, dialogue, and SFX. Lock screen sides and the 180-degree eyeline axis strictly with zero unscripted side-swaps or identity blending.

## Guardrails & Anti-Patterns
- Never re-specify contradictory room layouts or body poses in video prose that fight the attached storyboard keyframe.
- Never allow two similarly dressed characters to cross paths closely in front of the Hero Product.
