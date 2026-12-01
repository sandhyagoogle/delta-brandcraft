---
id: fashion_editorial
name: Fashion Editorial Framing
kind: specialist
category: Aesthetic
always_on: false
stages: [Assets, Storyboard, Video Clips]
gemini_models: [gemini-4-hydrogen, gemini-nano-banana-2.1, gemini-omni-1.2-flash]
when_to_use: >
  Use for couture, apparel, footwear, eyewear, jewelry, fragrance, or high-fashion lookbook ads
  requiring chiaroscuro lighting, architectural negative space, authentic garment drape physics,
  and poised editorial stillness.
description: >
  High-fashion chiaroscuro lighting, architectural negative space, rectilinear prime compression,
  anti-ghosting garment physics, and poised editorial stillness.
adapted_from: madame-storyboard-fashion.md (Madame AI)
---

# Fashion Editorial Framing

## When to Use
Enable **Fashion Editorial Framing** for luxury apparel, accessories, footwear, jewelry, fragrance, or beauty commercials where magazine-grade art direction, sculptural shadows, and authentic fabric behavior define brand equity.

## Target Gemini Stack
- **Lookbook Reference & Storyboard Frames**: `gemini-nano-banana-2.1`
- **Poised Editorial Motion**: `gemini-omni-1.2-flash` (4-Part Prompt Structure)

## Core Rules
1. **Editorial optical & lighting discipline.** Frame with rectilinear prime lenses (50mm–85mm compression, zero barrel distortion), architectural negative space, sculpted chiaroscuro rim lighting (e.g., warm 5600K directional window light vs. deep matte shadow), and subtle 16mm/35mm organic film texture.
2. **Garment Physics Protocol (Anti-Ghosting).** Whenever clothing or textiles hang on a rack or are held as a prop rather than worn on a body, explicitly direct flat, limp natural drape: *"Gravity pulls the empty fabric straight down naturally with zero invisible mannequin fill or phantom torso volume."*
3. **Authentic skin & material micro-contrast.** Preserve real fabric weave, brushed hardware reflections, and natural unretouched skin pores/asymmetries rather than waxy plastic smoothing.
4. **Poised editorial motion.** In `gemini-omni-1.2-flash`, favor unhurried slow-motion dolly glides, crisp rack-focus pulls across luxury textiles/hardware, sweeping directional light bars, and composed editorial stillness at the stopping cue.
5. **Diegetic luxury soundscape.** Pair editorial visuals with crisp foley (silk rustle, leather heel step, clasp click, quiet loft room tone) underneath minimalist scoring.

## Prompt Directives

### Visual Directive
SKILL — FASHION EDITORIAL: Compose with architectural negative space, sculpted chiaroscuro rim lighting, 85mm rectilinear prime compression, natural fabric/metal/skin micro-texture, and poised high-fashion magazine art direction. Any unworn hanging or held garment drapes flat and limp under gravity with zero invisible mannequin fill.

### Video Directive
SKILL — FASHION EDITORIAL MOTION: Favor poised slow-motion dolly glides, sharp focus pulls across luxury textures and hardware, dramatic chiaroscuro light sweeps, authentic flat fabric physics for unworn garments, and deliberate high-fashion stillness at the end moment.

## Guardrails & Anti-Patterns
- Never allow waxy, airbrushed plastic skin or floating "ghost torso" clothing volume on racks.
- Avoid jittery action-cam shakes or cluttered retail backgrounds.
