---
id: path_control_camera
name: Path-Controlled Camera
kind: specialist
category: Cinematography
always_on: false
stages: [Storyboard, Video Clips]
gemini_models: [gemini-4-hydrogen, gemini-nano-banana-2.1, gemini-omni-1.2-flash]
when_to_use: >
  Use when designing sweeping single-take FPV drone flythroughs, continuous architectural tracking
  shots, or dynamic foreground-to-hero camera paths where the camera must travel smoothly between
  named spatial landmarks and land on a crisp stopping cue.
description: >
  Choreographs continuous single-path camera travel anchored to visible landmarks
  ([anchor] -> [motion] -> [anchor]), preserving ambient world life and ending on a decisive stopping cue.
adapted_from: path-control-camera.md
---

# Path-Controlled Camera

## When to Use
Enable **Path-Controlled Camera** in the Skills Drawer for flagship architectural flythroughs, automotive/footwear tracking shots, venue showcases, or continuous one-take transitions that sweep past foreground landmarks straight onto the canonical Hero Product.

## Target Gemini Stack
- **Spatial Sightline Composition**: `gemini-nano-banana-2.1`
- **Continuous Trajectory Motion**: `gemini-omni-1.2-flash` (inside `SEQUENCE:` and `EACH SHOT:` of the 4-Part Structure)

## Core Rules
1. **Open-corridor spatial staging (Nano Banana 2.1).** Compose storyboard frames with strong **foreground → midground → background** depth layers and clear open air corridors between recognizable landmarks so the camera has a clean physical route to travel.
2. **Visible Anchor Law (`[anchor] -> [motion] -> [anchor]`).** Never write anchorless motion (`"fly fast and swoop dramatically"`). Every camera segment must link concrete objects already visible in the reference frame (e.g., `"skims past the travertine archway, banks gently left around the brass lamp, and decelerates into a tight hero framing on the bottle"`).
3. **Choose one clear camera mode per clip:**
   - **POV / FPV Glide** (immersive architectural flythrough)
   - **Third-Person Tracking** (smooth gimbal tracking a moving talent or product)
   - **Subject + Orbit** (following a subject while curving into an end-moment reveal)
4. **Preserve World & Subject Life (anti-"dead diorama" rule).** Explicitly keep secondary ambient motion alive during complex camera moves (drifting dust motes, gentle water ripples, soft fabric sway, shifting specular highlights) so the world does not freeze while the camera moves.
5. **Decisive stopping cue.** Always state the exact moment and visual landmark where the camera decelerates and locks onto the Hero Product.

## Prompt Directives

### Visual Directive
Compose deep spatial sightlines (foreground anchor -> open midground corridor -> hero subject destination) supporting continuous forward camera travel without visual obstruction.

### Video Directive
SKILL — PATH-CONTROLLED CAMERA: Choreograph one smooth, uninterrupted physical camera path using visible landmarks ([anchor] -> [motion] -> [anchor]). Specify exact entry height, lateral/elevation turn points, natural ambient world motion (so the scene never freezes like a diorama), what stays anchored in frame, and a decisive camera stopping cue on the Hero Product.

## Guardrails & Anti-Patterns
- Never draw or keep visible navigation arrows/red lines inside rendered video frames.
- Never write anchorless camera verbs disconnected from visible objects in the storyboard frame.
- Never let complex camera travel warp or melt the Hero Product's rigid 3D geometry.
