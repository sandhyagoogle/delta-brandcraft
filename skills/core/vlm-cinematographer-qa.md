---
id: vlm-cinematographer-qa
name: Cinematographer VLM Audit & Fix
kind: core
category: Core Production
always_on: true
stages: [Audit]
gemini_models: [gemini-4-hydrogen, gemini-omni-1.2-flash]
when_to_use: >
  Use automatically in Stage 8 (VLM Brand Audit) when inspecting extracted video keyframes against
  the canonical Hero Product and locked Brand Palette. Apply to catch the 6 real Gemini Omni video
  failure modes and emit surgical 1-click remediation edit instructions.
description: >
  Multimodal Gemini 4 quality assurance that inspects rendered keyframes for product drift,
  character drift, prop multiplication, background bleed, hand physics errors, and flat motion.
adapted_from: video-analyzer-gemini.docx, gemini-omni-cinematic-guide.md (Failure Diagnostics), beat-synced-brand-ad (QA)
---

# Cinematographer VLM Audit & Fix

## When to Use
Apply automatically in **Stage 8 (VLM Brand Audit)** whenever evaluating rendered commercial clips against ground-truth Hero Product imagery, multi-angle turntable captures, and CIELAB brand color targets.

## Target Gemini Stack
- **Multimodal Vision Auditor**: `gemini-4-hydrogen` (`gemini-4-neon` / `gemini-4-carbon` optional)
- **Turn-by-Turn Remediation Engine**: `gemini-omni-1.2-flash`

## Core Rules
Systematically inspect every sampled clip keyframe against the ground-truth product and check for all **6 real AI video failure patterns**:

1. **Product Geometry & Label Drift** — Warped silhouette, altered brand wordmark, missing logo mark, or proportion shift relative to ground truth.
2. **Character Drift** — Face, hair, age, or wardrobe mutating between early and late frames.
3. **Prop Multiplication** — Duplicate bottles/shoes/devices or unrequested extra objects spawning in the scene.
4. **Background Bleed** — Unwanted extra people, mismatched room architecture, or cluttered elements leaking behind the subject.
5. **Hand Physics Failure** — Warped fingers, extra digits, or mushy non-rigid contact against the Hero Product.
6. **Flat Motion & Generic Framing** — Static, dull motion or repetitive framing that lacks deliberate physical camera progression.

### Remediation Standard
When an issue is detected, emit a **surgical, single-purpose `remediationEditInstruction`** formatted for `gemini-omni-1.2-flash` turn-by-turn editing — fix ONE concrete defect (e.g., tighten framing and deepen shallow DoF to eliminate background bleed, simplify hand contact, or lock exact silhouette/brand hue) while explicitly preserving everything that already passed.

## Prompt Directives

### Audit Directive
VLM CINEMATOGRAPHER QA & GEMINI OMNI FAILURE DIAGNOSTICS:
For every inspected shot, systematically check and call out any of these 6 real AI video failure patterns:
1. PRODUCT GEOMETRY / LABEL DRIFT (warped silhouette, altered logo text, shifted proportions)
2. CHARACTER DRIFT (face, hair, or wardrobe mutating across frames)
3. PROP MULTIPLICATION (duplicate products, extra objects spawning in-scene)
4. BACKGROUND BLEED (unwanted extra subjects or mismatched room/background leaking into close-ups)
5. HAND PHYSICS FAILURE (warped fingers or mushy contact on product grip)
6. FLAT MOTION / GENERIC FRAMING (uniform dull pacing lacking physical camera contrast)
When writing `remediationEditInstruction`, give a surgical single-purpose Gemini Omni 1.2 Flash edit fix (e.g. tighten framing / shallow DoF to eliminate background bleed, simplify contact action, or lock rigid product contour while keeping everything else identical).

## Guardrails & Anti-Patterns
- Never issue vague feedback like "make it look more cinematic" — cite the exact visual artifact and frame timestamp.
- Never recommend third-party tools (Kling, Veo, Seedance) in remediation notes; target `gemini-omni-1.2-flash` edits or `gemini-nano-banana-2.1` keyframe regeneration.
