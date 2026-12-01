---
id: beat_synced_ad
name: Beat-Synced Brand Ad
kind: ad_format
category: Commercial Format
always_on: false
stages: [Script, Storyboard, Audio, Video Clips, Final Cut]
gemini_models: [gemini-4-hydrogen, gemini-nano-banana-2.1, gemini-omni-1.2-flash, gemini-3.8-flash-tts, lyria-3.5]
badge: Music-Driven
recommended_transition: cut
recommended_music_preset: kinetic_athletic
when_to_use: >
  Use when creating a high-energy, rhythm-driven commercial for sneakers, sportswear, food &
  beverage, consumer tech, or launch teasers where every visual hit lands crisply on musical beats
  starting with an instant 0.5–1.0 s visual hook.
description: >
  Music-locked commercial cadence: 0.5s visual hook -> identity hit -> tactile craft action ->
  kinetic build -> decisive hero payoff cut sharply on the beat.
adapted_from: beat-synced-brand-ad (CC BY 4.0, Madame AI Academy)
---

# Beat-Synced Brand Ad

## When to Use
Select **Beat-Synced Brand Ad** whenever music momentum drives the edit—athletic launches, QSR/beverage spots, energetic hardware reveals, and festival/social hero spots.

## Target Gemini Stack
- **Script & Beat Pacing**: `gemini-4-hydrogen`
- **Keyframes**: `gemini-nano-banana-2.1`
- **Kinetic Clips**: `gemini-omni-1.2-flash` (4-Part Prompt Structure)
- **Audio**: `lyria-3.5` (`kinetic_athletic`, ~120–128 BPM) + crisp `gemini-3.8-flash-tts` (`Leda` / `Fenrir`)

## Core Rules
1. **Never open cold on a static logo.** Put an immediate kinetic visual hook in the first **0.5–1.0 seconds** (heel strike, steam burst, light sweep, precision mechanical click).
2. **Proven 5-part beat architecture:**
   - **Setting / Hook** (0.5–1 s impact)
   - **Bold Brand Identity Hit** (macro emblem, silhouette, or signature color flash)
   - **Maker / Craft Action** (one bold physical motion)
   - **Kinetic Build** (tight rhythmic contrast between macro and action)
   - **Hero Payoff** (clean product lockup landing dead-on the final beat)
3. **One bold physical action per clip.** Fast music edits fail if a single clip tries to meander through multiple actions; give every shot one crisp, animatable motion with an unmistakable stopping cue.
4. **Hard cuts on action.** Pair energetic clips with hard `cut` transitions in Final Cut so transitions land cleanly on musical transients.

## Prompt Directives

### Script Directive
AD FORMAT — BEAT-SYNCED BRAND AD (adapted for Gemini Omni 1.2 Flash + Lyria 3.5): Structure scenes tightly for musical cut impact: (1) Immediate visual hook in first 0.5–1.0s (never open cold on a static logo), (2) Tactile maker/craft action or rapid feature reveal, (3) High-energy kinetic build with crisp physical movement, (4) Clean hero lockup landing cleanly on the closing beat. Keep every shot focused on ONE bold physical action.

### Cut Craft Directive
Prefer Hard Cuts on the beat; keep opening hook visual instant (0.5–1.0s) and land the Hero Outro cleanly.

## Guardrails & Anti-Patterns
- Never open with a slow 3-second fade-in on an empty room or static card.
- Never overload voiceover across fast kinetic build shots—let the instrumental score punch through on `swell` / `build` cues.
