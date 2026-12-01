---
id: tv_spot_luxury
name: Cinematic TV Spot
kind: ad_format
category: Commercial Format
always_on: false
stages: [Script, Storyboard, Audio, Video Clips, Final Cut]
gemini_models: [gemini-4-hydrogen, gemini-nano-banana-2.1, gemini-omni-1.2-flash, gemini-3.8-flash-tts, lyria-3.5]
badge: Brand Film
recommended_transition: crossfade
recommended_music_preset: luxury_minimal
when_to_use: >
  Use when producing a flagship luxury, fragrance, watch, automotive, or prestige brand film
  that relies on poised architectural atmosphere, tactile material macros, restrained poetic
  narration, and a timeless sculptural Hero Product lockup.
description: >
  Classic editorial commercial arc: atmospheric setup -> tactile product craft -> emotional
  payoff -> signature hero lockup with smooth crossfades and breathing musical swells.
adapted_from: beat-synced-brand-ad (Cinematic Luxury style pack), higgsfield-ads-studio
---

# Cinematic TV Spot

## When to Use
Select **Cinematic TV Spot** in Stage 3 (Script) or the Skills Drawer whenever your campaign calls for flagship prestige storytelling rather than rapid social cuts. Ideal for luxury consumer goods, fragrances, timepieces, spirits, skincare, and minimalist industrial design.

## Target Gemini Stack
- **Script & Storyboard**: `gemini-4-hydrogen` + `gemini-nano-banana-2.1`
- **Video Motion**: `gemini-omni-1.2-flash` (4-Part Prompt Structure)
- **Audio**: `gemini-3.8-flash-tts` (`Kore` / `Fenrir`) + `lyria-3.5` (`luxury_minimal`)

## Core Rules
1. **Four-beat prestige arc:**
   - **Act 1 — Atmospheric Setup**: Wide architectural establishing shot setting golden-hour light, materiality, and mood.
   - **Act 2 — Tactile Craft Macro**: Extreme close-up of brushed metal, glass refraction, stone, or liquid highlight.
   - **Act 3 — Human / Lifestyle Payoff**: Quiet, unhurried emotional connection or subtle presence alongside the product.
   - **Act 4 — Symmetrical Hero Lockup**: Unmistakable, rim-lit canonical Hero Product holding still on the final beat.
2. **Deliberate shot-scale contrast.** Alternate Wide → Macro → Medium → Hero so the film feels cinema-graded.
3. **Poetic restraint in voiceover.** Keep narration sparse (≤ 8 words per 3 s beat) and leave at least one full visual reveal beat unspoken so the minimal score swells naturally.

## Prompt Directives

### Script Directive
AD FORMAT — CINEMATIC TV SPOT (adapted for Gemini 4 + Omni 1.2 Flash): Structure acts as: Atmospheric Establishing Setup -> Tactile Material/Craft Macro -> Human/Lifestyle Payoff -> Clean Symmetrical Hero Lockup. Use deliberate shot contrast (Wide -> Macro -> Medium -> Hero), restrained poetic voiceover (<= 8 words per 3s beat), and leave breathing space for musical swells.

### Cut Craft Directive
Hold wide shots >= 1.5s, macro details 0.6–1.2s; favor smooth Crossfades or Dip-to-Black into Hero Lockup.

## Guardrails & Anti-Patterns
- Avoid frantic rapid-fire jump cuts or hyper-salesy voiceover clichés.
- Never crowd multiple props around the Hero Product on the closing lockup.
