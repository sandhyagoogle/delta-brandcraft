---
id: cinema-continuity-camera
name: Cinema Continuity & Camera Bible
kind: core
category: Core Production
always_on: true
stages: [Script, Storyboard, Video Clips]
gemini_models: [gemini-4-hydrogen, gemini-nano-banana-2.1, gemini-omni-1.2-flash]
when_to_use: >
  Use automatically when writing commercial scripts, breaking scenes into beat-by-beat storyboard
  frames, and defining camera trajectories for video clips. Apply whenever shots must cut together
  with deliberate scale contrast, clear screen direction, and continuous spatial geography.
description: >
  Enforces deliberate shot-size contrast across beats (Wide -> Medium -> Macro -> Reaction -> Hero),
  motivated camera trajectories with stopping cues, and strict cross-scene spatial continuity.
adapted_from: camera-bible.md, scene-and-continuity.md, storyboard-prompt-builder-skill
---

# Cinema Continuity & Camera Bible

## When to Use
Apply automatically across **Stage 3 (Script)**, **Stage 5 (Storyboard)**, and **Stage 6 (Video Clips)** so consecutive shots feel directed and cuttable rather than repetitive.

## Target Gemini Stack
- **Script & Shot Choreography**: `gemini-4-hydrogen`
- **Keyframe Composition**: `gemini-nano-banana-2.1`
- **Camera Motion Execution**: `gemini-omni-1.2-flash`

## Core Rules
1. **Answer 3 diagnostic questions before choosing a camera:**
   - What single feeling should this beat evoke?
   - What visual element holds authority (hero product, craft detail, or human reaction)?
   - Where must the viewer's eye land at the end of the shot?
2. **Deliberate shot-size contrast.** Never repeat identical framing on adjacent frames. Contrast scales intentionally across beats using the Cinema Shot Menu:
   - `EWS` / `WS` (environment scale, arrival, placement)
   - `MWS` / `MS` (posture, physical storytelling, conversational honesty)
   - `MCU` / `CU` (emotional investment, human reaction, product prominence)
   - `ECU` (tactile macro detail: brushed metal, condensation, weave, emblem)
   - `OTS` / `POV` (spatial connection, immersive reveal)
3. **180-degree axis and spatial continuity.** Lock screen direction, lighting key side, architectural sightlines, and prop state across consecutive shots ("from this moment the cap stays on the table").
4. **Motivated camera moves with explicit stopping cues.** Specify what moves (camera vs. subject), the exact physical path (slow dolly-in, lateral slider glide, low-angle tilt-up, subtle arc), and the exact visual stopping cue that locks the frame before the cut.
5. **Editing creates cinema.** Let each shot do one clean visual job and rely on scale/rhythm contrast between shots rather than cramming multiple disconnected camera moves into one clip.

## Prompt Directives

### Script Directive
CINEMA CONTINUITY & CAMERA BIBLE: Build deliberate visual contrast across scenes (Wide establishing -> Macro detail -> Medium narrative/reaction -> Symmetrical Hero Lockup). Maintain consistent lighting direction, architectural sightlines, and prop state across cuts, and keep voiceover tight and breathable (<= 8 words per 3 seconds of scene runtime).

### Storyboard Visual Directive
CINEMA CONTINUITY & CAMERA BIBLE: Vary shot scale deliberately across consecutive frames (WS/MWS establishing -> MS/OTS narrative -> CU/ECU macro detail -> Hero Lockup) so no two adjacent frames repeat identical framing. Keep spatial layout, lighting direction, and prop state continuous across frames; isolate at most ONE active prop per frame to prevent prop multiplication.

### Video Directive
CAMERA CONTINUITY: Specify exact start framing, a single motivated camera trajectory, what stays anchored in frame, and a decisive stopping cue that prepares the edit cut cleanly.

## Guardrails & Anti-Patterns
- Never place two identical medium front-on shots back to back.
- Never reverse lighting direction or flip left/right product orientation arbitrarily between adjacent beats.
- Never combine contradictory camera moves (e.g., rapid zoom-out + orbital whip pan) in one 4–5 second commercial shot.
