---
id: product_demo
name: Hands-On Product Demo
kind: ad_format
category: Commercial Format
always_on: false
stages: [Script, Storyboard, Audio, Video Clips, Final Cut]
gemini_models: [gemini-4-hydrogen, gemini-nano-banana-2.1, gemini-omni-1.2-flash, gemini-3.8-flash-tts, lyria-3.5]
badge: 3-Step Proof
recommended_transition: cut
recommended_music_preset: tech_keynote
when_to_use: >
  Use for functional hardware, appliances, headphones, cameras, skincare routines, or performance
  products where viewers need clear 3-step visual proof of what the product does and why it wins.
description: >
  Clear visual proof walkthrough: relatable hook -> isolated macro feature demonstrations
  (one active feature per shot) -> confident outcome and clean CTA lockup.
adapted_from: seedance-master-director (higgsfield-ads-studio), gemini-omni-cinematic-guide.md
---

# Hands-On Product Demo

## When to Use
Select **Hands-On Product Demo** when clarity, functional benefits, and visual proof matter most—consumer electronics, kitchen gear, wearables, tools, and problem-solution commercials.

## Target Gemini Stack
- **Script & Feature Breakdown**: `gemini-4-hydrogen`
- **Feature Macro Keyframes**: `gemini-nano-banana-2.1`
- **Demo Clips**: `gemini-omni-1.2-flash` (4-Part Prompt Structure)
- **Audio**: `gemini-3.8-flash-tts` (`Charon` / `Leda`) + `lyria-3.5` (`tech_keynote`)

## Core Rules
1. **3-Step Proof architecture:**
   - **Beat 1 — Relatable Tension / Hook**: Show the everyday moment clearly without clutter.
   - **Beat 2 — Isolated Macro Feature Proofs**: Demonstrate ONE concrete product detail per shot (e.g., magnetic snap, dial turn, cushioned sole compression, precision pour). Never crowd two features or two props into the same frame.
   - **Beat 3 — Effortless Outcome & CTA Lockup**: Show the clean finished result followed by the unobstructed Hero Product.
2. **Isolate one active prop per shot.** Strict prop isolation prevents Gemini Omni from duplicating parts or tangling hands.
3. **Crisp explanatory voiceover.** Keep narration direct, jargon-free, and under 2.2 words/second so viewers absorb the visual proof effortlessly.

## Prompt Directives

### Script Directive
AD FORMAT — HANDS-ON PRODUCT DEMO / TUTORIAL: Structure as crisp visual proof: (1) Relatable everyday tension/hook, (2) Clear macro feature demonstration isolating ONE active feature/prop per shot (never crowd multiple props), (3) Effortless payoff and clean hero product lockup with decisive tagline.

### Cut Craft Directive
Clean hard cuts between feature proof beats; keep voiceover crisp and under 2.2 words/second.

## Guardrails & Anti-Patterns
- Never try to demonstrate three separate product mechanisms in a single 4-second video clip.
- Never rely on tiny unreadable UI/text overlays generated inside video frames; show physical outcomes cleanly.
