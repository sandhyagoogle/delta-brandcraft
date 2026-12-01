---
id: nano-banana-visual-bible
name: Nano Banana 2.1 Visual Bible
kind: core
category: Core Production
always_on: true
stages: [Brand, Assets, Storyboard]
gemini_models: [gemini-nano-banana-2.1, gemini-4-hydrogen]
when_to_use: >
  Use automatically whenever generating Character turnaround sheets, 2x2 Location sheets,
  isolated Prop cutouts, or multi-reference Storyboard frames with Gemini Nano Banana 2.1.
  Apply whenever visual consistency, distinct cast silhouettes, and exact product/brand fidelity matter.
description: >
  Stateless full-sentence visual prompts, visually distinct cast silhouettes, 2-panel character sheets,
  and explicit anti-bleed material locks tuned natively for Gemini Nano Banana 2.1.
adapted_from: nano-banana-pro.md, gem-trio-cinematic-look.docx, image-to-json-gem.docx
---

# Nano Banana 2.1 Visual Bible

## When to Use
Apply this core skill on every image-generation call in **Stage 2 (Brand)**, **Stage 4 (Assets)**, and **Stage 5 (Storyboard)**. Because `gemini-nano-banana-2.1` is stateless across generations, every reference sheet and storyboard keyframe must explicitly anchor subject details, materials, lighting physics, and spatial exclusions in natural prose.

## Target Gemini Stack
- **Primary Image Model**: `gemini-nano-banana-2.1`
- **Visual Spec & Prompt Planner**: `gemini-4-hydrogen`

## Core Rules
1. **Write narrative sentences, never keyword soup.** Full descriptive phrases covering subject, action, environment, lighting, lens, and texture consistently outperform comma-separated tag lists in `gemini-nano-banana-2.1`.
2. **Stateless completeness.** Never assume the model remembers a prior prompt; restate locked brand palette hex values, surface finishes, and wardrobe details cleanly whenever generating a new sheet.
3. **2-panel character reference sheets.** Frame characters on a neutral studio ground with a close-up portrait on the left (locking facial micro-details, hair, and skin texture) and a full-body front view on the right (locking proportions, wardrobe silhouette, and footwear).
4. **Visually distinct cast silhouettes.** Assign every character a distinct hair shape, build, and palette accent so multi-character frames never merge identities.
5. **Strict 2x2 location spatial continuity.** Every quadrant of a 2x2 environment sheet must preserve identical architecture, color temperature, and landmark sightlines while excluding stray people or clutter.
6. **Single-prop studio isolation.** Render supporting props solo on a clean studio backdrop with zero hands, zero duplicate items, and exact material finish.
7. **Anti-bleed background boundaries.** Name both what stands behind the subject and what must NOT appear in frame.

## Prompt Directives

### Character Asset Directive
NANO BANANA 2.1 VISUAL BIBLE (Character): Write concrete narrative visual details rather than keyword soup. Ensure visually distinct silhouette, hair, and wardrobe colors so cast members never blend across shots. Use a clean 2-panel layout (left: close-up portrait locking facial micro-details; right: full-body front view locking proportions and wardrobe).

### Location Asset Directive
NANO BANANA 2.1 VISUAL BIBLE (Location): Maintain strict architectural, lighting, and color-temperature continuity across all 4 quadrants of the 2x2 sheet; clearly anchor key background landmarks and exclude stray people or unrelated clutter.

### Prop Asset Directive
NANO BANANA 2.1 VISUAL BIBLE (Prop): Isolate ONE single physical prop cleanly on a neutral studio sweep with crisp material speculars, zero duplicate items, and zero floating hands.

### Storyboard Visual Directive
NANO BANANA 2.1 VISUAL BIBLE (Storyboard): Compose each keyframe in full narrative prose anchoring the canonical Hero Product's rigid unaltered geometry, brand palette accents, coherent lighting direction, and clean foreground-midground-background separation.

## Guardrails & Anti-Patterns
- Never use comma-separated quality spam (`masterpiece, 8k, ultra-detailed, trending`).
- Never mix Midjourney flags (`--ar`, `--sref`), Seedance `@image1` tags, or deprecated model names.
- Never allow multiple unrequested copies of the Hero Product or supporting props in a single frame.
