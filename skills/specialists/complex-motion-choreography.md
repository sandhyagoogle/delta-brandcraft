---
id: complex_motion_choreography
name: Complex Motion & Action Physics
kind: specialist
category: Cinematography
always_on: false
stages: [Script, Storyboard, Video Clips]
gemini_models: [gemini-4-hydrogen, gemini-nano-banana-2.1, gemini-omni-1.2-flash]
when_to_use: >
  Use for dynamic physical commercials featuring athletics, running, dance choreography, parkour,
  martial arts, stunts, or high-speed physical kinetics where accurate movement vocabulary,
  momentum physics, and category-specific foley make the motion look genuinely real.
description: >
  Detects the exact physical motion category (Sport, Dance, Combat, Parkour, Stunt) and locks
  domain-accurate physical verbs, momentum/landing physics, camera energy, and authentic SFX.
adapted_from: seedance-complex-motion-control.docx
---

# Complex Motion & Action Physics

## When to Use
Enable **Complex Motion & Action Physics** for sportswear, sneaker, energy drink, automotive, dance, stunt, or high-intensity lifestyle commercials where generic "moves dramatically" prompts produce floaty, weightless AI physics.

## Target Gemini Stack
- **Motion Category Planner**: `gemini-4-hydrogen`
- **Action Keyframes**: `gemini-nano-banana-2.1`
- **Kinetic Physics Rendering**: `gemini-omni-1.2-flash` (4-Part Prompt Structure)

## Core Rules
1. **Motion Category Detection (never use generic dance language on sports or stunts).** Identify the exact physical discipline first and lock ALL verbs, camera energy, and SFX to that discipline:
   - **Sport / Athletics** — Verbs: *sprint, plant, pivot, drive, wind-up, release, strike, land, absorb, follow-through*. SFX: *crisp footfalls on wet asphalt, leather/rubber grip, controlled breath, equipment contact*.
   - **Dance / Choreography** — Verbs: *count-hit, isolation, pop, lock, freeze, glide, wave, snap, spin-settle*. SFX: *shoe scuff, fabric snap, rhythmic body percussion, tight beat lock*.
   - **Parkour / Stunt / Acrobatics** — Verbs: *vault, plant, push-off, tuck, extend, land-absorb, redirect, roll-recover*. SFX: *surface slap, air rush, sole compression, fabric billow*.
   - **Combat / Action** — Verbs: *slip, parry, pivot, strike, recoil, brace, boot-plant, recover guard*. SFX: *crisp impact thud, air displacement, ground skid, sharp exhale*.
   - **Cinematic Physical Reveal** — Verbs: *turn, reach, lower, grip, settle, pause, steady*. SFX: *tactile contact foley, quiet room tone*.
2. **Weight, momentum, and ground contact.** Specify heel/foot plant, weight transfer, gravity absorption on landing, and secondary fabric/hair/spray follow-through so bodies and products obey real Newtonian inertia.
3. **One clean kinetic peak per clip.** Build up → peak physical contact/extension → decisive follow-through stopping cue so `gemini-omni-1.2-flash` maintains crisp anatomy and rigid Hero Product integrity throughout high speed.

## Prompt Directives

### Visual Directive
SKILL — COMPLEX MOTION PHYSICS (Nano Banana 2.1): Stage dynamic asymmetrical body posture mid-momentum with crisp grounded weight contact, realistic fabric/splash inertia, and unobstructed Hero Product visibility.

### Video Directive
SKILL — COMPLEX MOTION PHYSICS (Gemini Omni 1.2 Flash): Match physical verbs, camera energy, and SFX strictly to the scene's true motion category (Sport: plant/drive/absorb; Dance: isolate/hit/freeze; Parkour: vault/push-off/land; Action: pivot/brace/recover). Direct real weight transfer, ground contact, natural follow-through, and a crisp momentum stopping cue while keeping anatomy and Hero Product geometry 100% solid.

## Guardrails & Anti-Patterns
- Never use floaty, weightless verbs ("glides effortlessly through thin air") on grounded athletic footwear or sprint scenes.
- Never apply dance vocabulary to athletic or mechanical product demonstrations.
