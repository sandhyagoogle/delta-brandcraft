---
id: audio-pacing-ducking
name: Beat-Synced Audio & Cut Craft
kind: core
category: Core Production
always_on: true
stages: [Assets, Final Cut]
gemini_models: [gemini-3.8-flash-tts, lyria-3.5, gemini-4-hydrogen]
when_to_use: >
  Use automatically whenever the AI Audio Director casts the locked brand voice, writes per-clip
  narration, scores background music with Lyria 3.5, or stitches the Final Cut with Web Audio
  sidechain auto-ducking. Apply to prevent narration overrun and give music intentional swells.
description: >
  Keeps commercial narration ultra-crisp (<= 8 words per 3 s beat), matches instrumental music BPM
  to the ad format, and choreographs smooth duck-under-voice / swell-on-reveal transitions.
adapted_from: beat-synced-brand-ad (Style packs & Cut craft), claymation-explainer-director/failure-log.md
---

# Beat-Synced Audio & Cut Craft

## When to Use
Apply automatically in **Stage 4 (Audio Assets / AI Audio Director)** and **Stage 7 (Final Cut Stitching)** whenever directing voiceover casting, per-clip dialogue timing, instrumental scoring, and dynamic music-vs-voice mixing.

## Target Gemini Stack
- **Audio Director Reasoning**: `gemini-4-hydrogen`
- **Single Locked Voiceover**: `gemini-3.8-flash-tts` (`Kore`, `Aoede`, `Fenrir`, `Charon`, `Leda`, `Puck`)
- **Instrumental Commercial Score**: `lyria-3.5` (+ stereo studio fallback & Web Audio RMS sidechain ducking)

## Core Rules
1. **Strict word-count budget per clip (from real Gemini Omni / Flow tests).** Keep spoken narration concise — **at most 8 words per 3 seconds** (~2.2–2.5 words/sec) — so lines land cleanly inside their shot without clipping or spilling across cuts.
2. **One locked brand narrator.** Maintain a single consistent voice persona and delivery style across the entire commercial.
3. **Breathe with music swells.** Never talk non-stop across every second of an ad. Pair spoken clips with `duck` (music dips smoothly to ~15–20% under speech) and intentionally leave at least one visual hero reveal or macro craft beat open for `swell` or `build` (music rises to 60–75%).
4. **Strictly instrumental scores.** Direct `lyria-3.5` to compose purely instrumental beds (`no vocals, no lyrics`) so background music never competes with the narrator's frequency range.
5. **Format-matched cut craft & launch-film sound restraint.** Align transition style, hold times, and pre-hit music step-downs to the chosen Commercial Ad Format:
   - High-BPM Beat-Synced / App UI / UGC / Product Demo → crisp `cut` on action/beat; 0.5–1.0 s immediate opening visual hook; brief energy dip right before the signature reveal hit.
   - Explainer / Infographic → clean `cut` between proof steps with restrained UI/tactile foley and clean voice clarity.
   - Cinematic TV Spot / Unboxing → poised `crossfade`, holding wide establishing shots ≥ 1.5 s and macro hits 0.6–1.2 s.
   - Origin & Craft → warm `dip_black` or slow `crossfade` with tactile foley prominence.

## Prompt Directives

### Audio Directive
NARRATION TIMING LAW (from real Gemini Omni / Flow failure logs): keep spoken lines ultra-crisp (<= 8 words per 3 seconds of clip runtime) so voiceover never spills across cuts, pair spoken clips with 'duck' while leaving at least one visual hero beat open for 'swell', and score purely instrumental music matching the ad format's BPM and mood.

## Guardrails & Anti-Patterns
- Never write dense 20+ word voiceover paragraphs for a 4-second video clip.
- Never request vocals, singing, or lyric tracks in background music prompts.
- Never mix multiple conflicting narrator voices within one brand commercial.
