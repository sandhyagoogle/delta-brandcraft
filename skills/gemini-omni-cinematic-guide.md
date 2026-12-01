# Gemini Omni Cinematic Prompting Guide

A corrected Markdown guide for getting stronger cinematic results with Google Flow and Gemini Omni.

This version is based on your real workflow notes, your Gemini Omni troubleshooting history, and the repeated failure patterns you documented while building shots.

---

## Purpose

This guide is for creators who:
- build characters, props, and environments in Google Flow
- animate first frames or reference images in Gemini Omni
- want better cinematic motion without character drift
- need a reusable method instead of one lucky prompt

This guide is not about writing one giant “perfect prompt.”
It is about building better shots.

---

## Core idea

Gemini Omni works better when it is used like a shot engine inside a larger workflow.

That means:
- build visual ingredients first
- animate one beat at a time
- keep each shot focused
- use editing to create complexity

Do not ask one prompt to direct, animate, block, act, light, and edit a whole scene at once.

---

## Best workflow

### 1. Build in Google Flow first
Use Google Flow to create:
- character assets
- prop assets
- environment assets
- style references
- storyboard frames
- first-frame images

The more identity and design are solved before animation, the less Gemini Omni has to invent.

### 2. Animate in Gemini Omni second
Use Gemini Omni for:
- first-frame image-to-video
- short cinematic beats
- reaction shots
- inserts and detail shots
- atmosphere shots
- simple multi-shot sequences

Gemini Omni is strongest when the shot arrives with clear visual anchors and a clear motion task.

### 3. Edit outside the model
Use cuts to build the real cinematic feeling.

A strong sequence is often:
- entrance
- detail
- reaction
- impact
- aftermath

Do not force one generation to do the whole sequence.

---

## Main rules

### 1. Structure beats paragraphs
Do not write one overloaded paragraph.

Use this structure:
1. reference
2. subject or character lock
3. environment lock
4. action
5. camera
6. audio
7. constraints
8. output

### 2. One shot should do one job
Each shot should usually have one main purpose.

Examples:
- the master polishes the gem
- the apprentice lowers the ring into the vise
- the door opens
- blue light reflects in the thief’s eyes
- the shockwave throws debris outward

If a prompt tries to do all of those at once, Gemini Omni is more likely to blend actions, warp bodies, or flatten the pacing.

### 3. References beat extra description
If you already have the right frame, use it.

For image-to-video, do not keep redescribing the entire image unless identity drift is a problem.
A first frame should carry most of the identity work.

### 4. Use physical verbs
Better action language:
- turns
- lowers
- grips
- steps
- lunges
- flinches
- recoils
- braces
- lands

Weaker action language:
- epic cinematic energy
- explosive momentum
- emotional masterpiece
- dramatic intensity everywhere

Use words the model can animate physically.

### 5. Editing creates cinema
The most cinematic results often come from shot contrast, not prompt decoration.

Examples of useful contrast:
- wide shot to macro shot
- calm preparation to violent impact
- silhouette to eye reflection
- stillness to shockwave

Think like a director and editor, not only like a prompt writer.

---

## What usually goes wrong

### Character drift
Symptoms:
- hat disappears
- face changes
- species shifts
- wardrobe mutates

Fix:
- use a strong first frame or character asset
- keep identity anchors short
- avoid rewriting the full design every time
- in image-to-video, focus mostly on motion instead of redescribing the subject

### Prop multiplication
Symptoms:
- extra rings appear
- duplicate tools appear
- the same object shows up in multiple places

Fix:
- isolate one active prop per shot
- do not describe the same prop in two different roles
- remove passive duplicates when possible

### Background bleed
Symptoms:
- unwanted subject stays visible
- hidden character leaks into frame

Fix:
- crop tighter
- use macro close-up
- use shallow depth of field
- isolate the action in a separate shot
- solve with framing before relying on negative instructions

### Hand physics failure
Symptoms:
- warped fingers
- mushy contact
- ring insertion breaks
- fine motor action becomes unstable

Fix:
- simplify the action
- cheat the moment
- cut before contact
- cut after contact
- show the result instead of the exact micro-action

### Flat motion
Symptoms:
- the shot feels safe but dull
- everything moves evenly
- the camera feels generic

Fix:
- give the shot a stronger single purpose
- create more contrast across the sequence
- use inserts, reaction shots, and detail shots
- do not make every shot the same speed and framing

---

## Shot-building rules

### Keep each shot focused
Each shot should answer:
- what should the viewer notice first?
- what is the one main action?
- what must stay locked?
- where should the cut happen?

### Use parenthetical anchors carefully
Parenthetical anchors can help in text-led prompts and multi-shot prompts when multiple characters are active.

Example:
- the youthful goblin (beige tunic, aviator cap) lowers the ring
- the elderly goblin (burgundy coat, brass monocle) studies the gem

But in first-frame image-to-video, too much repeated description can cause redraws or warping.
So use anchors only when they actually help.

### Keep action visible
Good:
- tightens the vise handle slowly
- lifts the gemstone into the light
- steps back in shock
- crouches beside the bench

Weak:
- realizes destiny
- becomes heroic
- feels ancient power

### One prop focus per shot
If the shot is about the ring, keep it about the ring.
Do not make the same shot also about five tools, two bodies, and a big camera move unless the action is extremely simple.

### Cheat hard physics
Gemini Omni struggles with:
- exact ring placement
- threading
- complex finger contact
- overlapping collisions
- multiple characters performing precise motion at once

Safer approach:
- show approach
- cut to result
- isolate the object in close-up
- split the action into two shots

---

## Camera rules

Use real camera language.

Reliable terms:
- static camera
- locked-off shot
- medium close-up
- macro close-up
- extreme macro
- low angle
- over-the-shoulder
- slow push-in
- rack focus
- wide establishing shot
- lateral tracking

### Camera safety rule
The more complex the body motion or prop interaction, the simpler the camera should be.

If the shot already contains:
- difficult hand motion
- multiple active characters
- impact or debris
- risk of melted limbs

Then prefer:
- static camera
- locked-off framing
- short duration
- close crop

### Camera as a fix
Use framing to solve problems.

If the wrong character keeps appearing:
- crop tighter
- switch to macro
- use detail framing
- blur the background

If hands keep breaking:
- isolate the hands and prop
- remove unnecessary full-body complexity

---

## Audio rules

Audio should support the shot, not overload it.

Best practice:
- use ambience or foley for heavy action shots
- use dialogue for reaction or performance shots
- keep lip sync simple when physics are already difficult

If action, camera, and lip sync all fight each other, separate them into different shots.

---

## Negative constraints

Negative constraints help, but they are weaker than framing.

Useful examples:
- no extra rings
- no prop duplication
- no wardrobe changes
- no extra hands
- no camera drift
- no background music

Less reliable examples:
- do not show the other character
- remove the foreground subject

If a subject is strongly present in the source composition, change the framing instead of only writing a ban.

---

## Duration guide

Shorter clips usually hold together better.

Practical guide:
- 3 to 4 seconds for inserts and fine prop action
- 4 to 6 seconds for most controlled cinematic beats
- 6 to 8 seconds only when the action stays simple

If a shot falls apart near the end, shorten it first.

---

## Templates

## Template 1: first-frame image-to-video

```text
REFERENCE: [first frame image]
SHOT PURPOSE: [what this clip must communicate]

ACTION:
[one visible physical motion]

CAMERA:
[static, locked-off, macro, slow push-in, rack focus, etc.]

LIGHT OR FX:
[only changing light or effects]

AUDIO:
[ambience, foley, or brief dialogue]

NEGATIVE CONSTRAINTS:
[only the most necessary constraints]

OUTPUT:
[duration]
```

## Template 2: multi-shot Gemini Omni timeline

```text
SHOT 1 [time]
Purpose: [what the shot communicates]
Action: [single action]
Camera: [one camera choice]
Audio: [optional]

SHOT 2 [time]
Purpose: [what changes]
Action: [single action]
Camera: [one camera choice]
Audio: [optional]

SHOT 3 [time]
Purpose: [reaction, reveal, detail, impact]
Action: [single action]
Camera: [one camera choice]
Audio: [optional]
```

## Template 3: LLM instruction block

```text
Act as a prompt writer for Gemini Omni.
Write shot-based prompts, not story prose.
Prioritize first-frame fidelity, character consistency, prop clarity, simple physical motion, and controlled camera direction.
Use one main action per shot.
If this is image-to-video, do not redescribe the whole image unless drift is a problem.
Use plain physical verbs and real camera terms.
When the shot is too complex, split it into multiple shots.
Prefer framing solutions over long negative instructions.
Return prompts in a clean reusable template.
```

---

## Example prompts

## Example 1: workshop insert

```text
REFERENCE: Workshop_FirstFrame.jpeg
SHOT PURPOSE: Animate the apprentice preparing the ring in a controlled insert shot.

ACTION:
The youthful goblin carefully lowers the silver ring toward the metal vise, pauses for one breath, then secures it with gentle pressure.

CAMERA:
Extreme macro close-up on hands, ring, and vise. Static camera.

LIGHT OR FX:
Dust motes drift through volumetric sunlight. A faint blue glint travels across the silver surface.

AUDIO:
Soft metal contact and low workshop ambience. No music.

NEGATIVE CONSTRAINTS:
No extra rings. No prop duplication. No hand deformation. No camera drift.

OUTPUT:
6 seconds.
```

## Example 2: master reveal

```text
REFERENCE: Master_Frame.jpeg
SHOT PURPOSE: Establish the master as calm and precise.

ACTION:
The elderly goblin slowly polishes the gemstone with a white cloth and tilts it toward the light.

CAMERA:
Medium close-up. Static camera.

LIGHT OR FX:
The gemstone catches the sunlight and throws a faint controlled reflection.

AUDIO:
Soft cloth friction and room tone.

NEGATIVE CONSTRAINTS:
No extra hands. No prop duplication. No camera drift.

OUTPUT:
4 seconds.
```

## Example 3: entrance sequence

```text
SHOT 1 [0:00-0:02]
Purpose: Show the intruders entering with weight.
Action: The heavy workshop doors swing open and the thief steps through first.
Camera: Low-angle medium-wide shot.
Audio: Door groan and footsteps.

SHOT 2 [0:02-0:04]
Purpose: Shift attention to the magical object.
Action: The ring lifts slightly and pulses with blue light above the table.
Camera: Extreme macro close-up.
Audio: Low crystal hum.

SHOT 3 [0:04-0:06]
Purpose: Show recognition.
Action: Blue light reflects sharply in the thief’s eyes as he locks onto the ring.
Camera: Tight facial close-up.
Audio: Room tone only.
```

---

## Checklist

Before generating, ask:
1. What is the single purpose of this shot?
2. What is the single most important visible action?
3. Can the reference image carry the identity instead of more text?
4. Is the camera simpler than the action?
5. Am I describing the same prop twice?
6. Can editing solve this better than a longer prompt?
7. If it fails, which one variable should change first?

---

## Final takeaway

Gemini Omni becomes more cinematic when it is used as part of a structured workflow, not as a one-prompt magic tool.

Google Flow handles planning, design, and visual ingredients.
Gemini Omni works best when each shot arrives with locked references, one clear action, simple camera logic, and a reason for the cut.

A good prompt does not try to sound cinematic.
A good prompt gives the model a shot it can actually execute.

---
© 2026 Madame AI (ai-madame.academy). All rights reserved. Free to download and use in your own projects. Do not resell, re-upload or republish this file or edited copies. Share the link instead: https://skill-manager.ai-madame.academy/s/gemini-omni-cinematic-guide
