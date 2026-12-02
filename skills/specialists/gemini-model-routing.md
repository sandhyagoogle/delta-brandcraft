---
id: gemini_model_routing
name: Gemini Multi-Stage Efficiency
kind: specialist
category: Production Workflow
always_on: false
stages: [Script, Storyboard, Video Clips, Audit]
gemini_models: [gemini-4-hydrogen, gemini-4-neon, gemini-4-carbon, gemini-nano-banana-2.1, gemini-omni-1.2-flash]
when_to_use: >
  Use when optimizing multi-clip production speed, cost/quota efficiency, and quality gates across
  large commercial campaigns—enforcing 720p trial-before-upscale, concise first-take prompts,
  and smart routing across Gemini 4 tiers (Hydrogen, Neon, Carbon).
description: >
  Budget- and quality-aware Gemini production discipline: trial fast at 720p before 1080p/4K
  hero finals, lock keyframes before video renders, and keep prompts lean for first-take accuracy.
adapted_from: madame-ai-academy-multi-agent-orchestrator.zip, katana-madame-ai-improved.zip
---

# Gemini Multi-Stage Efficiency

## When to Use
Enable **Gemini Multi-Stage Efficiency** on larger multi-scene campaigns (4–12+ clips) when you want disciplined credit/quota efficiency, fast iteration, and reliable first-take renders across Google Gemini models.

## Target Gemini Stack
- **Fast / Balanced / Deep Reasoning**: `gemini-4-hydrogen` (default fast director) · `gemini-4-neon` (complex choreography) · `gemini-4-carbon` (flagship multimodal VLM QA)
- **Visual Plates First**: `gemini-nano-banana-2.1`
- **Video Renders**: `gemini-omni-1.2-flash` (`720p` trial → `1080p`/`4k` finals)

## Core Rules
1. **Plates first, video second—always.** Never burn video renders guessing visual design; solve character identity, lighting, framing, and Hero Product placement completely in `gemini-nano-banana-2.1` first.
2. **Trial at 720p, upscale only approved hero shots.** Validate motion, timing, and continuity at `720p` (faster & lighter), then promote approved hero clips or use turn-by-turn **Edit** passes rather than regenerating from scratch.
3. **One focused task per prompt.** Compact, crystal-clear 4-part prompts hit first-take accuracy far more reliably than bloated multi-page instructions.
4. **Right-size Gemini reasoning tier by stage:**
   - Routine script/beat extraction & motion drafting → `gemini-4-hydrogen`
   - Complex multi-character blocking & campaign architecture → `gemini-4-neon`
   - High-stakes brand compliance VLM audit & remediation → `gemini-4-hydrogen` or `gemini-4-carbon`
5. **Reuse locked assets across every shot.** Attach canonical Hero Product, turntable angles, and approved World Assets directly rather than regenerating bespoke backgrounds per clip.

## Prompt Directives

### Visual Directive
SKILL — GEMINI MULTI-STAGE EFFICIENCY: Lock exact framing, lighting, and Hero Product placement cleanly on the first Nano Banana 2.1 pass so downstream Omni 1.2 Flash video renders require minimal retries.

### Video Directive
SKILL — GEMINI MULTI-STAGE EFFICIENCY: Keep motion choreography ultra-focused, lean, and single-purpose for first-take Omni 1.2 Flash adherence; prefer surgical single-issue Edit passes over full re-rolls whenever a clip is 90% right.

## Guardrails & Anti-Patterns
- Never render full 4K video queues before validating storyboard keyframes and 720p motion pacing.
- Never cram multiple unrelated edits into one remediation pass.
