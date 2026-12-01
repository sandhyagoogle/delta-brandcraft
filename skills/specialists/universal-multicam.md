---
id: universal_multicam
name: Virtual Multi-Cam Cuts
kind: specialist
category: Cinematography
always_on: false
stages: [Storyboard, Video Clips]
gemini_models: [gemini-4-hydrogen, gemini-nano-banana-2.1, gemini-omni-1.2-flash]
when_to_use: >
  Use for founder stories, creator demonstrations, spokesperson testimonials, or studio talking-head
  commercials where a single setup should cut dynamically across virtual multi-camera angles
  (Studio Cuts or fast ~0.3s Orbit Swings) while freezing identity, room, and product continuity.
description: >
  Virtual studio camera cuts (front medium <-> 45-degree close-up) and crisp ~0.3s orbit swings
  that keep speaker identity, lighting, room, and Hero Product strictly locked.
adapted_from: universal-multicam-skill (Madame AI)
---

# Virtual Multi-Cam Cuts

## When to Use
Enable **Virtual Multi-Cam Cuts** whenever your ad features a founder, expert, host, or creator speaking directly to camera alongside the Hero Product and you want polished multi-camera studio coverage without identity drift.

## Target Gemini Stack
- **Balanced Studio Framing**: `gemini-nano-banana-2.1`
- **Virtual Multi-Camera Coverage**: `gemini-omni-1.2-flash` (4-Part Prompt Structure)

## Core Rules
1. **Freeze world, change only the virtual camera.** Every camera switch preserves identical subject identity, wardrobe, lighting direction, studio background, and Hero Product placement—only the camera angle and focal length shift.
2. **Two proven virtual camera modes:**
   - **Studio Cuts (hard instant angle switches)** — Best for founder stories, podcast-style explainers, and executive product intros: switch cleanly between Camera A (Eye-Level Medium Front), Camera B (45° Off-Axis Medium Close-Up), and Camera C (Tight Product/Detail Insert).
   - **Orbit Swings (~0.3 s crisp visible swing)** — Best for energetic creator hooks and social demos: brief controlled lateral/orbital swing settling cleanly onto the Hero Product or speaker reaction.
3. **Balanced three-point studio staging.** Compose keyframes with clean sightlines, consistent key-light side, and unobstructed desk/pedestal placement for the Hero Product so all virtual angles align spatially.
4. **Motivated cut timing.** Anchor every angle change to a clear physical cue (gesture completion, gaze turn toward the Hero Product, or pause between voiceover phrases) inside `SEQUENCE:` and `EACH SHOT:`.

## Prompt Directives

### Visual Directive
Frame subjects and Hero Product with clean studio three-point lighting, consistent key-light direction, and balanced 45-degree off-axis sightlines ready for seamless multi-camera angle switching.

### Video Directive
SKILL — VIRTUAL MULTI-CAM: Freeze subject identity, wardrobe, room architecture, lighting, and Hero Product placement while using disciplined Studio Cuts (clean motivated angle switches between front hero medium, 45-degree close-up, and product insert) or a crisp ~0.3s controlled Orbit Swing anchored to physical gesture cues.

## Guardrails & Anti-Patterns
- Never regenerate a different room, wardrobe, or lighting color temperature when switching virtual camera angles.
- Never cross the 180-degree eyeline axis unexpectedly between Studio Cuts.
