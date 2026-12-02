---
id: lipsync_music_performance
name: Lip-Sync & Musical Performance
kind: specialist
category: Audio & Music
always_on: false
stages: [Script, Assets, Video Clips, Final Cut]
gemini_models: [gemini-4-hydrogen, gemini-omni-1.2-flash, lyria-3.5, gemini-3.8-flash-tts]
when_to_use: >
  Use for musical brand jingles, singing characters/mascots, music-video commercials, or
  performance spots where sung lyrics, held notes, explicit non-singing instrumental gaps, and
  camera cut points must stay tightly synchronized to one locked soundtrack.
description: >
  Precision musical-performance & lip-sync timing: single-soundtrack lock, timed lyric blocks,
  held-note durations, explicit instrumental-only gaps, and beat-aligned camera cuts.
adapted_from: seedance-lipsync-music-section-instructions.md
---

# Lip-Sync & Musical Performance

## When to Use
Enable **Lip-Sync & Musical Performance** when a commercial features a singing performer, musical brand jingle, rhythmic vocal hook, or music-video style performance where lip movement and cut points must align cleanly to the song.

## Target Gemini Stack
- **Lyric-Timing & Cut Planner**: `gemini-4-hydrogen`
- **Performance Video**: `gemini-omni-1.2-flash` (inside `SOUND:` and `EACH SHOT:` of the 4-Part Structure)
- **Audio & Scoring**: `lyria-3.5` + `gemini-3.8-flash-tts`

## Core Rules
1. **Lock one single soundtrack from frame 0 to the end.** Explicitly prohibit tempo drift, pitch shifts, remixes, or replacing the planned track inside the `SOUND:` block.
2. **Start cleanly on beat `0.0 s` (or mark instrumental intros explicitly).** Never leave unmarked silent lead-ins; whenever a beat is purely instrumental, state explicitly: `"X–Y s: music only, nobody sings."`
3. **One unambiguous singer block per line.** Specify exactly WHO sings (`CHARACTER sings, START–END s:`), keep lines crisp and short, and call out held final notes explicitly (`"2.85–3.3s held note"`).
4. **Cut on musical phrasing, never mid-syllable.** Time shot transitions cleanly to bar boundaries, breaths, or instrumental hits—and use tight close-ups only when the performer is actively singing the lyric clearly in frame.
5. **Keep background music and vocals distinct in Final Cut.** When using BrandCraft's dedicated voice/vocal layer over instrumental `lyria-3.5` backing, enable smooth auto-ducking so lyrics cut through effortlessly.

## Prompt Directives

### Visual Directive
SKILL — LIP-SYNC & MUSICAL PERFORMANCE (Nano Banana 2.1): Frame the performer cleanly at eye-level medium/close-up with unobstructed mouth visibility, stage/editorial rim lighting, and natural visual integration of the Hero Product in the performance space.

### Video Directive
SKILL — LIP-SYNC & MUSICAL PERFORMANCE (Gemini Omni 1.2 Flash): Inside SOUND:, lock one continuous soundtrack with zero tempo/pitch drift, specify exact performer singing windows with clear word cadence and held notes, explicitly mark every instrumental-only segment ('music only, nobody sings'), and cut camera angles cleanly on musical bar boundaries—never mid-syllable.

## Guardrails & Anti-Patterns
- Never leave ambiguous silent gaps without stating `"music only, nobody sings"` (otherwise video models invent random mouth movements).
- Never assign two overlapping singers inside a single 4-second commercial beat.
