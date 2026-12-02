---
id: microdrama_serialized_hooks
name: Microdrama Serialized Episodes
kind: specialist
category: Performance
always_on: false
stages: [Script, Storyboard, Video Clips]
gemini_models: [gemini-4-hydrogen, gemini-nano-banana-2.1, gemini-omni-1.2-flash]
when_to_use: >
  Use for serialized 9:16 social mini-dramas, episodic brand storytelling, or high-retention
  short-form narrative campaigns (30–60s episodes) that rely on an opening disturbance, emotional
  escalation, strict rendered-frame continuity, and a cliffhanger hook.
description: >
  Serialized vertical microdrama structure: opening disturbance -> rising stakes -> decisive
  choice -> ending hook, enforced by the Rendered-Frame-Wins visual continuity protocol.
adapted_from: microdrama-series.zip (series-framework.md, continuity.md, content-gates.md)
---

# Microdrama Serialized Episodes

## When to Use
Enable **Microdrama Serialized Episodes** when building episodic vertical (`9:16`) brand drama series or story-first social commercials designed to hook viewers in the first 3–5 seconds and leave them eager for the next beat or episode.

## Target Gemini Stack
- **Series Bible & Episode Architect**: `gemini-4-hydrogen`
- **Grounded Drama Keyframes**: `gemini-nano-banana-2.1`
- **Continuity-Locked Drama Clips**: `gemini-omni-1.2-flash` (4-Part Prompt Structure)

## Core Rules
1. **High-retention microdrama episode arc (scalable from 15s to 60s):**
   - **Opening Disturbance (0–10%)** — Immediate tension or intriguing discovery involving the brand world.
   - **Local Goal & Context (10–25%)** — Establish two contrasting characters, stakes, and space cleanly.
   - **Pressure & Choice (25–60%)** — Meaningful state change (trust, discovery, possession, or decision).
   - **Reversal / Payoff & Ending Hook (60–100%)** — Deliver one crisp emotional satisfaction plus an intriguing closing beat featuring the Hero Product.
2. **Rendered-Frame-Wins Continuity Protocol.** A planned ending is only a hypothesis—the *rendered* final frame of Clip N is ground truth. Always start Clip N+1 from the observed screen sides, body facing, hand holds, prop resting positions, and light direction of the previous clip.
3. **Strict staging & axis lock.** Lock character marks explicitly (`"both leads hold their marks unless a scripted move occurs; zero unscripted side-swaps; keep camera on the same side of the eyeline line"`).
4. **Junction cuts change framing, not position.** At every clip boundary, vary shot size or camera angle while keeping physical staging continuous.

## Prompt Directives

### Visual Directive
SKILL — MICRODRAMA SERIALIZED EPISODES (Nano Banana 2.1): Stage grounded, intimate vertical-friendly dramatic cinema framing with crisp eyeline contrast, observable prop state, and consistent directional room light across sequential beats.

### Video Directive
SKILL — MICRODRAMA SERIALIZED EPISODES (Gemini Omni 1.2 Flash): Open strictly from the prior beat's exact observed staging (screen sides, body facing, prop resting spots, light direction), enforce zero unscripted side-swaps across the 180-degree axis, escalate one clear emotional or story state change, and land on an unforgettable closing hook.

## Guardrails & Anti-Patterns
- Never introduce random new locations or unmotivated twists inside a 30–60s episode.
- Never ignore actual rendered ending positions when extending or continuing a dramatic scene.
