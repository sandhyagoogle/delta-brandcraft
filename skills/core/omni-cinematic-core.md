---
id: omni-cinematic-core
name: Gemini Omni Cinematic Core
kind: core
category: Core Production
always_on: true
stages: [Video Clips, Audit]
gemini_models: [gemini-omni-1.2-flash, gemini-4-hydrogen]
when_to_use: >
  Use automatically on every video prompt synthesis, auto-motion prompt generation, and Gemini Omni
  1.2 Flash video render. Apply to guarantee strict 4-Part prompt adherence (REFERENCES -> SEQUENCE ->
  EACH SHOT -> SOUND), rigid hero product permanence, clean hand physics, and first-take quality.
description: >
  Native Gemini Omni 1.2 Flash shot-engine craft inside the mandatory 4-part commercial prompt
  structure: one shot = one job, physical verbs over hype adjectives, prop isolation, and anti-drift locks.
adapted_from: gemini-omni-cinematic-guide.md, claymation-explainer-director/failure-log.md & flow-notes.md
---

# Gemini Omni Cinematic Core

## When to Use
Apply automatically on **every video prompt and render** in **Stage 6 (Video Clips)** and as the baseline diagnostic rubric in **Stage 8 (Audit)**.

## Target Gemini Stack
- **Video Generation & Turn-by-Turn Edit/Extend**: `gemini-omni-1.2-flash`
- **4-Part Prompt Compiler & Linter**: `gemini-4-hydrogen` + deterministic `video_prompt_builder`

## Core Rules
1. **Mandatory 4-Part Commercial Prompt Structure.** Every video prompt MUST follow this exact ordered structure:
   - `REFERENCES:` — Natural-language job assignment for every uploaded image (`Image 1`, `Image 2`, …). Never use `@image1`, `<<<image_1>>>`, or XML ref tags.
   - `SEQUENCE:` — Total duration, single-take vs. cut plan, continuous time, rigid Hero Product geometry permanence, and camera rhythm.
   - `EACH SHOT:` — Start framing (what is already in frame), ordered physical action, and the exact stopping cue / end moment.
   - `SOUND:` — Chronological diegetic foley, ambient room tone, locked single-voice narration (or off-screen voiceover), and music duck/swell cues.
2. **One shot = one job.** Assign every clip ONE unmistakable physical reveal or camera action. Never ask one generation to act, light, block, and edit an entire multi-beat montage.
3. **Physical verbs over hype adjectives.** Direct actions the model can physically animate (`turns, lowers, grips, glides, settles, illuminates, reveals`) instead of empty hype words (`epic cinematic energy, breathtaking masterpiece`).
4. **References beat redundant description.** Let the attached storyboard keyframe and Hero Product pack carry visual identity; focus motion prose on movement, lighting shift, and timing so identity does not drift.
5. **Single active prop isolation.** Never crowd multiple competing objects or duplicate props in one shot; keep ONE active Hero Product or prop cleanly anchored.
6. **Hand physics & anti-bleed discipline.** Simplify hand-to-product contact (gentle palm rest, clean lift, or hands-free architectural reveal) and prevent background bleed via tight framing and shallow depth of field before relying on negative prompts.
7. **State prop continuity explicitly.** When a lid opens, liquid pours, or product lands on a surface, state what remains in its new state through the end moment.
8. **Never leak filenames into prompt prose.** Always use plain natural descriptions (`"the stone terrace"`, never `"terrace_sheet_01.png"`) so technical filenames never accidentally render as visible signage.
9. **Let the storyboard frame carry geometry & staging.** When animating an approved storyboard keyframe, avoid contradicting positions or lighting already visible in the image—focus motion prose on camera travel, physical action beats, speed, SFX, and dialogue.
10. **Rendered-frame-wins continuity across cuts.** When chaining consecutive clips, treat the observed final state of Clip N (positions, lighting, prop state) as ground truth for Clip N+1.

## Prompt Directives

### Video Directive
GEMINI OMNI CINEMATIC CORE RULES (mandatory inside the 4-part structure):
- ONE SHOT = ONE JOB: Give this clip ONE clear primary physical action/reveal; do not cram multiple competing plots into one clip.
- PHYSICAL VERBS OVER HYPE ADJECTIVES: Use concrete, animatable physical verbs (glides, turns, lowers, settles, illuminates, reveals) instead of vague words like 'epic energy' or 'cinematic masterpiece'.
- ANTI-DRIFT & PROP ISOLATION: Do not redescribe already-anchored reference details excessively; keep ONE active prop/hero product focused so duplicate props never spawn.
- HAND PHYSICS & ANTI-BLEED: Keep any hand-product interaction simple and clean (avoid intricate multi-finger manipulation); keep background depth clean with shallow DoF or tight framing.

## Guardrails & Anti-Patterns
- Never use morph, warp, melt, distort, or transform verbs on the Hero Product.
- Never invent extra product units, altered logos, or unrequested floating text overlays inside video renders.
- Never break the 4-Part `REFERENCES / SEQUENCE / EACH SHOT / SOUND` section order.
