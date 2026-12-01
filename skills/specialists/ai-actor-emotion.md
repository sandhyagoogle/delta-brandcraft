---
id: ai_actor_emotion
name: AI Actor Micro-Expressions
kind: specialist
category: Performance
always_on: false
stages: [Script, Storyboard, Video Clips]
gemini_models: [gemini-4-hydrogen, gemini-nano-banana-2.1, gemini-omni-1.2-flash]
when_to_use: >
  Use whenever a commercial features close-up human talent, emotional reactions, brand ambassadors,
  or founder moments where faces must look authentically alive instead of stiff or melodramatic.
description: >
  Replaces vague emotion labels with quantified involuntary physical acting cues (1mm eye/brow/breath
  beats, suppression -> crack -> recovery) for photoreal human performances in Gemini Omni.
adapted_from: ai-actor-emotion.md
---

# AI Actor Micro-Expressions

## When to Use
Enable **AI Actor Micro-Expressions** in the Skills Drawer whenever human faces carry emotional weight—reaction close-ups, luxury fragrance or skincare gazes, heartfelt brand stories, or quiet moments of recognition and relief.

## Target Gemini Stack
- **Acting Beat Writer**: `gemini-4-hydrogen`
- **Natural Portrait Keyframes**: `gemini-nano-banana-2.1`
- **Micro-Expression Motion**: `gemini-omni-1.2-flash` (inside `EACH SHOT:` of the 4-Part Structure)

## Core Rules
1. **Never name the emotion.** Writing `"looks amazed"` or `"feels proud"` yields generic theatrical expressions. Write the observable physical muscle events instead (`"lower eyelids soften, pupils contract to focus, a 1mm curve touches the lip corner before settling"`).
2. **Quantify physical micro-events.** Use crisp measurable units (`1mm lip trace`, `0.3s focus beat`, `upper eyelid lowers ~35%`, `one slow controlled exhale`, `shoulders settle one degree`).
3. **Physiology first, gesture second.** Involuntary signals (pupil focus, blink cadence, breath, swallow) always precede deliberate chosen gestures (turning head, resting fingers on the Hero Product).
4. **Suppression -> Crack -> Recovery arc.** Authentic human emotion comes from restraint:
   - **3–5 s clips**: 2-beat arc (composed baseline → subtle involuntary leak/reaction → quiet hold).
   - **8–12 s clips**: Full 3-beat arc (composed mask → involuntary micro-shift → poised recovery).
5. **Restraint amplifies realism.** Keep skin texture natural, avoid exaggerated grins or theatrical eyebrow raises, and let quiet silence carry close-up reaction beats.

## Prompt Directives

### Visual Directive
Direct human talent via subtle, natural posture, authentic skin micro-texture, and restrained composed facial expression rather than theatrical exaggeration.

### Video Directive
SKILL — AI ACTOR MICRO-EXPRESSIONS: Never write emotion labels (e.g. 'looks amazed' or 'feels confident'). Direct talent through ordered, measurable involuntary physical events: gaze shift -> subtle 1mm eyelid/brow lift -> controlled exhale -> quiet composed stillness. Physiology first, deliberate gesture second; restraint amplifies realism.

## Guardrails & Anti-Patterns
- Never direct AI faces with abstract mood adjectives ("radiating joyful awe", "bursting with ecstatic happiness").
- Never combine heavy mouth-talking lip-sync with subtle silent reaction micro-expressions in the same beat.
