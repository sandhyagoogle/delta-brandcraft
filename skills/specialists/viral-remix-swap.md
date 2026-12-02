---
id: viral_remix_swap
name: Viral Trend & Subject Swap
kind: specialist
category: Performance
always_on: false
stages: [Assets, Storyboard, Video Clips]
gemini_models: [gemini-4-hydrogen, gemini-nano-banana-2.1, gemini-omni-1.2-flash]
when_to_use: >
  Use when adapting a viral social trend, placing a brand mascot or hero product into a trending
  motion/scene template, or performing clean subject/object/background swaps during turn-by-turn
  video editing in Gemini Omni 1.2 Flash without pasted-on identity artifacts.
description: >
  Viral trend remixing and clean subject/object/environment swaps using the Enumerated Reference
  Rule so swapped characters and products integrate with natural lighting, perspective, and motion.
adapted_from: genjutsu-video-prompts.zip, i-gave-this-ai-a-trend-it-made-the-video-viral-genjutsu.docx
---

# Viral Trend & Subject Swap

## When to Use
Enable **Viral Trend & Subject Swap** when turning a social trend into a branded campaign—putting a stylized mascot, spokesperson, or Hero Product into a high-engagement viral beat, or using BrandCraft's turn-by-turn **Edit** pass to swap an environment or prop cleanly in `gemini-omni-1.2-flash`.

## Target Gemini Stack
- **Reference Enumeration & Prompt Architect**: `gemini-4-hydrogen`
- **Clean Subject & Environment References**: `gemini-nano-banana-2.1`
- **Subject / Background Swap & Motion Transfer**: `gemini-omni-1.2-flash` (4-Part Structure + Interactions Edit API)

## Core Rules
1. **The Enumerated Reference Rule (prevents plastic "pasted-on" faces & drift).** Simply pointing to a reference (`"use Image 2"`) without describing visible traits creates a stiff, pasted-on look; describing without a reference causes identity drift. Always combine **natural-language reference binding (`Image 1`, `Image 2`)** WITH a tight fixed-order enumeration of visible traits:
   - **Subject / Mascot**: face/species & eye details → hair/finish → silhouette & proportions → outfit/materials/accessories.
   - **Hero Product**: exact contour → primary surface material & color hex → label/emblem placement → rigid non-deforming hardware details.
2. **Physical scene integration.** Whenever placing a subject or Hero Product into a new background plate, explicitly lock matching camera perspective, grounded contact shadows, directional key light, ambient bounce tint, and matching depth of field.
3. **Preserve original timing & anatomical stability.** Keep gestures, rhythm, camera motion, hands/fingers, and proportions locked cleanly throughout the beat—explicitly prohibiting extra limbs, melting features, duplicate props, or morphing background objects.
4. **Never mix raw generation and edit syntax.** Keep `REFERENCES:` strictly natural-language (`Image 1`, `Image 2`, …) for Gemini Omni; never output legacy `<<<image_1>>>`, `@[Image 1](image_1)`, or `{{PLACEHOLDER}}` tokens.

## Prompt Directives

### Visual Directive
SKILL — VIRAL TREND & SUBJECT SWAP (Nano Banana 2.1): Isolate character/mascot and background plates cleanly with crisp lighting match, grounded contact shadows, and unmistakable silhouette traits ready for seamless motion integration.

### Video Directive
SKILL — VIRAL TREND & SUBJECT SWAP (Gemini Omni 1.2 Flash): Apply the Enumerated Reference Rule—bind each reference naturally (Image 1, Image 2...) AND enumerate key visible traits in fixed order (face/silhouette -> materials/color -> outfit/label -> proportions) so the subject/Hero Product integrates organically with matched perspective, grounded shadows, lighting, and anatomical stability; keep background geometry completely stable with zero morphing or extra characters.

## Guardrails & Anti-Patterns
- Never reference unuploaded slots or leave `{{placeholder}}` text inside prompts.
- Never use legacy `<<<image_1>>>` or `@[Image 1](image_1)` syntax; bind cleanly as `Image 1`, `Image 2`, etc. inside `REFERENCES:`.
