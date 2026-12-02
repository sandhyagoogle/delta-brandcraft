---
id: explainer_infographic
name: Explainer & Infographic
kind: ad_format
category: Commercial Format
always_on: false
stages: [Script, Storyboard, Audio, Video Clips, Final Cut]
gemini_models: [gemini-4-hydrogen, gemini-nano-banana-2.1, gemini-omni-1.2-flash, gemini-3.8-flash-tts, lyria-3.5]
badge: How-It-Works
recommended_transition: cut
recommended_music_preset: tech_keynote
when_to_use: >
  Use for step-by-step product explainers, "how it works" breakdowns, feature comparisons,
  science/engineering stories, or educational brand reels where one persistent anchor visual
  is explained cleanly beat by beat with bold visual callouts and pro launch-film audio step-downs.
description: >
  Structured visual explainer: persistent hero anchor object + clean step-by-step visual proof
  cards, crisp 1-narrator teaching cadence, and launch-film sound restraint.
adapted_from: explainer-card-director-5.zip, minimax-h3-explainer-skill.zip
---

# Explainer & Infographic

## When to Use
Select **Explainer & Infographic** whenever a campaign teaches *why* or *how* a product works—engineering breakthroughs, ingredient science, fintech/health/sustainability explainers, or structured 3-to-5-step commercial walk-throughs.

## Target Gemini Stack
- **Teaching Script & Step Blueprint**: `gemini-4-hydrogen`
- **Clean Anchor & Step Keyframes**: `gemini-nano-banana-2.1`
- **Animated Explainer Beats**: `gemini-omni-1.2-flash` (4-Part Prompt Structure)
- **Single Locked Narrator & Score**: `gemini-3.8-flash-tts` (`Charon` / `Leda`) + `lyria-3.5` (`tech_keynote`)

## Core Rules
1. **Persistent anchor object.** Keep ONE recognizable anchor subject (the Hero Product or its signature core mechanism) visually anchored across scenes so the explanation happens *to* it instead of jumping between unrelated metaphors.
2. **One concept per beat, 2–4 word visual callouts.** Let the locked narrator speak the full sentence (≤ 2.5 words/sec) while any on-screen visual motif stays clean, iconic, and uncluttered.
3. **Structured 4-beat teaching arc:**
   - **Hook Question / Tension** (instant 1 s visual intrigue)
   - **Step 1 → Step 2 → Step 3 Visual Proof** (clean numbered progression showing physical cause-and-effect)
   - **Payoff Summary & Hero Lockup** (crisp takeaway landing on the canonical Hero Product)
4. **Launch-film sound design restraint.** Step music energy down right before a major proof hit, punctuate transitions with subtle crisp foley clicks/whooshes, and duck cleanly under every spoken teaching line.

## Prompt Directives

### Script Directive
AD FORMAT — EXPLAINER & INFOGRAPHIC (adapted for Gemini 4 + Nano Banana 2.1 + Omni 1.2 Flash): Structure as a crystal-clear step-by-step explanation anchored to ONE persistent Hero Product/mechanism: (1) Immediate curiosity hook, (2) Sequential numbered proof beats showing clear visual cause-and-effect (one fact per shot, zero visual clutter), (3) Clean summary payoff on the canonical Hero Product. Keep spoken narration crisp (<= 8 words per 3s beat) with one locked narrator.

### Cut Craft Directive
Crisp hard cuts between sequential proof steps; briefly step music energy down before the reveal hit and duck cleanly under every spoken explanation.

## Guardrails & Anti-Patterns
- Never cram multiple unrelated metaphors or dense walls of tiny text into one shot.
- Never let narration outrun the 2.5 words/second teaching ceiling.
