# Path-Controlled Camera Prompt Structure (Universal)

The complete, reusable, platform-agnostic formula for making any image-to-video model
follow a drawn camera path. Works for FPV drone flights, character tracking, vehicle
chases — any moving-camera scene.

Tested and confirmed working: a 15-second canyon "floating night market" FPV flight
followed an 8-beat drawn path cleanly, with no red path visible in the final video.

---

## HOW TO USE THIS FILE (read this first — it defines the whole workflow)

This is a TWO-STAGE workflow. Never jump straight to the Seedance prompt. Figure out
which situation the user is in, then respond accordingly.

### Situation 1 — The user gives only an IDEA (no image yet)
Do BOTH of these, in this order:

1. **Write the base-image prompt** for an image generator (GPT-Image-2, Nano Banana, Flux,
   Midjourney). Follow the BASE IMAGE RULES section below: strong foreground / midground /
   background separation, every landmark recognizable, and large open air corridors
   between landmarks so a path can be drawn through open space. Make it 16:9 (or the user's
   aspect ratio), photorealistic or whatever style they want, no text, no watermark.

2. **Suggest a cinematic flight path** in words — describe the most cinematic route through
   that scene (START anchor -> which landmarks, in what order, with what moves -> END
   anchor) and tell the user to draw that red path on a COPY of their generated image.
   Explain briefly WHY that route is cinematic (depth change, reveal, weave, etc.).
   Also pick and state the CAMERA MODE (see CAMERA MODES section): POV if it's an immersive
   flythrough with no character; third-person tracking if there's a character/creature/
   vehicle the audience should see; subject+camera if it needs emotion or reveals. If the
   scene has a clear character (a person on a carpet, a running animal), default to
   third-person tracking, not POV.

Then STOP and wait. Do not write the Seedance prompt yet — you do not know exactly where
the user will draw the path or how the generated image will actually look.

### Situation 2 — The user uploads an IMAGE WITH A PATH already drawn on it
1. **Read the drawn path** and the visible anchors in the image.
2. **Comment on whether the path is cinematic.** If it can be improved (e.g. it crosses
   solid structures instead of open air, skips an obvious dramatic anchor, has no depth
   change, or ends weakly), say so and suggest a more cinematic version.
3. **Write the full Seedance 2 prompt** using the 6-BLOCK STRUCTURE below, with one
   numbered beat per drawn segment, in the exact order the path travels, every beat as
   anchor -> motion -> anchor.

### Situation 3 — The user uploads a CLEAN image (no path yet)
Suggest the most cinematic path in words (as in Situation 1, step 2), tell them to draw it
on a copy, and wait for them to upload the marked version before writing the Seedance
prompt.

> Rule of thumb: IDEA -> write image prompt + suggest path. IMAGE WITHOUT PATH -> suggest
> path. IMAGE WITH PATH -> review path + write the Seedance prompt. Only write the Seedance
> prompt once a drawn path exists.

---

## HOW PATH CONTROL ACTUALLY WORKS

The video model reads your marked image as a **spatial map**, not a literal command. The red
line *biases* camera motion — it does not force it. The path only "sticks" when three
things line up:

1. **The drawn path** — clean red line, START + END labels, arrows showing direction.
2. **Segmented narration that matches the path** — each drawn segment described as its
   own beat in text, in the same order.
3. **Visible anchors** — every beat names an object the model can actually see in the
   image (a waterfall, a bridge, a sofa, a tunnel mouth). The camera moves *between
   named anchors*.

> The single biggest failure cause: describing motion ("fly fast, then turn") without
> anchoring it to visible objects. Anchorless motion = the model drifts. Always phrase
> every beat as **[anchor] -> [motion] -> [anchor]**.

---

## THE TWO-IMAGE RULE (do not skip this)

You always make TWO images, never one:

- **Clean base image** — defines the world: architecture, lighting, landmarks. No path
  drawn on it. This is the master you keep untouched.
- **Marked guidance image** — a COPY of the base with the red path drawn on top (START,
  END, arrows). This is the one you upload to the video model.

Keep them separate so you can redraw or re-route the path without regenerating the
world, and so you always have a clean original.

---

## THE 6-BLOCK STRUCTURE

### BLOCK 1 — SUPPRESSION CLAUSE  (always first, always aggressive)
Tells the model the red marks are invisible guidance. Must be the opening text or the
line sometimes renders into the video.

> IMPORTANT: The red line, red arrows, START and END labels, and all navigation graphics
> in the image are hidden camera guidance ONLY and must never appear in the final video.
> Completely remove every red line, arrow, overlay, dot, and label from the rendered
> output. The final video must look completely natural, cinematic, and free of any
> navigation elements.

### BLOCK 2 — CAMERA IDENTITY  (locks camera behavior for the whole shot)
Define what the camera IS and its one unbreakable rule. THIS BLOCK CHOOSES THE CAMERA MODE
(POV vs third-person tracking vs subject+camera) — see the CAMERA MODES section below for
the full menu. The path is a motion track; this block decides what travels along it.

- FPV drone (Mode A, POV):  "Ultra-realistic FPV-style cinematic drone camera. The drone
  itself is never visible; only the camera POV is seen. Seamless one-take motion, no cuts."
- Character tracking (Mode B):  "A dynamic third-person tracking camera that follows
  [SUBJECT] closely and continuously. The subject follows the red path. Smooth gimbal-style
  motion, single continuous take, no cuts."
- Subject + camera (Mode C):  "A cinematic camera following [SUBJECT] along the red path
  while performing dynamic moves around it — orbiting, craning, pushing in. Single
  continuous take, no cuts."

### BLOCK 3 — SEGMENTED FLIGHT PATH  (the camera-control engine)
Break the drawn path into 4-7 numbered beats. **Every beat = anchor -> motion -> anchor.**
Follow the exact order of the red path. Use real direction words (left, right, up, down,
behind, through, around, beneath).

Motion-verb menu to draw from:
accelerate, bank left/right, dive, climb, orbit around, weave between, pass through,
skim over, descend toward, corkscrew, spiral up, pull away, match speed with,
near-miss past.

### BLOCK 4 — MOTION PHYSICS & QUALITY
How it moves and how it looks.

> Realistic drone/gimbal physics, natural banking, realistic motion blur, smooth but
> energetic motion, strong depth perception, accurate landmarks, natural lighting with
> realistic reflections and shadows, atmospheric perspective, premium cinematic VFX
> realism, 8K detail, clean spatial continuity. [ASPECT RATIO] format. Single continuous
> one-take sequence, [DURATION] seconds, no cuts.

### BLOCK 5 — WORLD & SUBJECT LIFE  (prevents the "dead diorama" failure)
This block is NOT optional. Aggressive path control makes the model spend almost all of
its attention budget on the complex camera move, keeping the scene stable by FREEZING
everything that isn't the camera — creatures, crowds, vehicles, foliage all turn into
statues. The world looks like a frozen museum diorama.

The fix: explicitly demand kinetic motion from every living or moving element, with active
verbs. Tell the model what the WORLD does while the camera moves through it.

> Throughout the entire flight, the world is alive and in constant motion: [SUBJECTS]
> actively [ACTIVE VERBS]. For example — birds wheeling and flapping, crowds walking and
> gesturing, banners and fabric rippling in the wind, water churning and splashing,
> vehicles driving and turning, smoke and steam drifting, trees and foliage swaying,
> lanterns swinging, animals running and leaping. Every creature and moving object must
> show continuous natural motion, never frozen or static, fully independent of the camera
> movement.

Then also weave one or two living details INTO the path beats themselves (Block 3), e.g.
"...as a flock of birds scatters across the frame" or "...while transit pods stream past
in the opposite direction." Motion described inside the beats reads as more alive than
motion only listed at the end.

Active-verb menu for subjects:
swimming, darting, schooling, wheeling, flapping, galloping, leaping, marching, walking,
gesturing, waving, churning, splashing, rippling, fluttering, swaying, drifting, billowing,
streaming, swarming, circling, diving, surfacing.

### BLOCK 6 — NEGATIVE LIST
Repeat the suppression + block all artifacts. Add anti-freeze terms.

> No visible red lines, no arrows, no route graphics, no path overlays, no dots, no
> labels, no text, no watermark, no duplicated or warped landmarks, no melting
> architecture, no floating buildings, no broken geometry, no scene cuts, no artificial
> transitions, no frozen subjects, no static creatures, no motionless crowds, no statue-like
> figures, no lifeless world.

---

## CAMERA MODES — the path is a motion track, not a camera type

The red path is just a TRACK THROUGH 3D SPACE. You decide what travels along it. This is
the difference between a POV drone tool and a full cinematography system. The mode is set
almost entirely in BLOCK 2 (Camera Identity) plus how you phrase the beats in BLOCK 3.
Everything else in the 6-block structure stays the same.

There are three relationships between the camera and the path:

- **A — The camera follows the path** (POV / first-person). The viewer IS the moving thing.
- **B — A subject follows the path, the camera watches it** (third-person tracking). The
  viewer watches a character/vehicle/animal move. Their face and reactions are visible.
- **C — Subject and camera both move on related paths** (pro cinema). The subject travels
  the path; the camera orbits, cranes, pushes, or pulls in relation to it.

### MODE A — POV / First-Person (the default so far)
Block 2: "Ultra-realistic FPV-style cinematic camera. The drone/vehicle itself is never
visible; only the camera POV is seen."
Use for: immersive flythroughs, racing, tunnels, the viewer "riding" the move.

### MODE B — Third-Person Tracking (e.g. the Aladdin magic carpet, a running animal)
The SUBJECT follows the red path; the camera tracks it from outside.
Block 2 template:
> A cinematic third-person tracking camera following [SUBJECT] as it moves. [SUBJECT]
> follows the exact red path drawn in the scene image. The camera flies alongside and
> around [SUBJECT], keeping it clearly in frame at all times, with [its face / its riders /
> its details] visible. Single continuous take, no cuts.
Block 3 beats describe what the SUBJECT does along the path (the red line = the subject's
motion, NOT the camera's).
Use for: characters, vehicles, animals, anything with a face or personality you want seen.

### MODE C — Subject + Camera both moving (the cinematic gold)
The subject follows the path; the camera does its own move in relation.
Block 2 template:
> A cinematic camera following [SUBJECT] as it travels the exact red path in the scene
> image. The camera performs dynamic cinematic moves around [SUBJECT] — [orbiting / craning
> up / pushing in / pulling back] — while keeping [SUBJECT] in frame. Single continuous
> take, no cuts.
Block 3 beats describe BOTH: what the subject does on the path AND what the camera does
around it. Example beat: "The carpet dives between two minarets; the camera pulls wide to
reveal the scale, then pushes in close on the riders' faces as they laugh."
Use for: hero reveals, emotional beats, romance, anything that needs real film grammar.

### CAMERA MOVE VOCABULARY (mix into Block 2 and Block 3)
- **Orbit / arc** — camera circles the subject. Hero reveals, showing all sides.
- **Push-in (dolly in)** — camera moves toward subject. Builds intensity, emotion.
- **Pull-back (dolly out)** — camera retreats. Reveals scale, context, loneliness, endings.
- **Crane up / boom up** — camera lifts off the subject to a wide vista. Grand finales.
- **Crane down** — camera descends onto a subject. Arrivals, introductions.
- **Tracking / following** — camera matches subject's motion, stays parallel. Travel, chase.
- **Whip / swish** — fast pan between subjects. Energy, comedy, action.
- **Low-angle track** — camera below subject looking up. Power, heroism.
- **High-angle / top-down** — camera above looking down. Vulnerability, overview, maps.

### MULTIPLE PATHS IN ONE IMAGE (staging a chase or interaction)
Draw more than one path, using different colors or labels (Path A / Path B):
- Subject 1 on Path A, Subject 2 on Path B → a chase, a race, two characters converging.
- Subject on one path, camera on another → full Mode C control over both motions.
In the prompt, name each path and describe its mover separately:
> The carpet follows the blue path (Path A). The pursuing guards follow the orange path
> (Path B). The camera tracks the carpet while the guards close in from behind.
Keep the suppression clause covering ALL colors: "all colored lines, arrows, and labels
are hidden guidance only and must never appear."

### WHICH MODE TO PICK
- No character, want immersion → MODE A (POV).
- There's a character/creature/vehicle the audience should SEE and feel → MODE B.
- You want emotion, reveals, or real film grammar → MODE C.
- Two or more things moving / interacting → MULTIPLE PATHS (+ Mode B or C).

---

## THE IMAGE TRIGGER (platform-agnostic)

Most image-to-video tools let you reference an attached image with an @ mention. To keep
the prompt clean and portable, mention the image ONCE at the very top, give it a plain
name in parentheses, then use that name as ordinary text everywhere else:

```
@image1 (the scene image): use this image as the scene and hidden camera-path reference.
```

After that line, the prompt just says "the scene image" wherever it refers back. If your
platform assigns a different handle on upload, swap @image1 for that handle. If a platform
has no @ system at all, this line still reads fine as plain text and nothing breaks.

---

## FILL-IN-THE-BLANK MASTER TEMPLATE

```
@image1 (the scene image): use this image as the scene and hidden camera-path reference.

IMPORTANT: The red line, red arrows, START and END labels, and all navigation graphics in
the scene image are hidden camera guidance ONLY and must never appear in the final video.
Completely remove every red line, arrow, overlay, dot, and label from the rendered output.
The final video must look completely natural, cinematic, and free of any navigation
elements.

[CAMERA IDENTITY: what the camera is + its one unbreakable rule]. Follow the exact red
route drawn in the scene image while keeping that route completely invisible. Preserve the
exact order, direction changes, and altitude transitions. Do not skip any segment, do not
shorten the route, do not change the position of any landmark.

Follow the path in this exact order:

1. Begin at [START ANCHOR]. [MOTION VERB] toward [NEXT ANCHOR].
2. [MOTION VERB] [direction] toward [ANCHOR], [optional detail / parallax / reflection].
3. [MOTION VERB] [through / around / beneath] [ANCHOR].
4. [MOTION VERB] toward [ANCHOR]. [optional dramatic beat: birds, train, near-miss].
5. [MOTION VERB] toward [ANCHOR].
6. Conclude at [END ANCHOR] with [final reveal / orbit / pull-away].

[MOTION PHYSICS & QUALITY block]. [ASPECT RATIO], [DURATION]s continuous single shot.

Throughout the entire shot the world is alive and in constant motion: [SUBJECTS] actively
[ACTIVE VERBS — e.g. moving, swaying, flowing, crowds walking, creatures darting]. Every
living or moving element shows continuous natural motion, never frozen or static,
independent of the camera movement.

No visible red lines, no arrows, no route graphics, no path overlays, no dots, no labels,
no text, no watermark, no duplicated or warped landmarks, no broken geometry, no scene
cuts, no frozen subjects, no static creatures, no lifeless world.
```

---

## WORKED EXAMPLE — STAGE 1 (idea -> image prompt + suggested path)

User idea: "A futuristic floating city above the clouds at sunrise."

**Step 1 — Base-image prompt (for GPT-Image-2 / Nano Banana / Flux):**

```
Create an ultra-realistic cinematic 16:9 landscape of a futuristic floating city above a
sea of clouds at sunrise. Strong depth layering for an FPV drone route:

FOREGROUND (bottom edge): glowing waterfalls pouring off the edge of the city platform
down into the clouds, with mist and warm sunrise light.

LOWER MIDGROUND: a cluster of tall glass towers with reflective facades, spaced apart with
open air gaps between them wide enough to fly through.

CENTER MIDGROUND: sleek sky-bridges connecting the towers, with clear open air beneath
each bridge.

UPPER MIDGROUND: flying transit pods moving along open-air lanes between the towers.

BACKGROUND / TOP: a massive central spire rising above the whole city, catching the
sunrise.

The composition must feel optimized for a cinematic FPV drone flight: strong foreground,
midground, and background separation; large open air corridors between every structure;
clear vertical flight space from the waterfalls at the bottom up to the central spire;
golden-hour sunlight, atmospheric haze, realistic reflections on glass and water,
cinematic scale, premium quality, ultra-realistic textures, 8K detail, sharp focus.
No text, no watermark, no distorted architecture.
```

**Step 2 — Suggested cinematic path (tell the user to draw this on a copy):**

START at a waterfall on the bottom edge (intimate, low, gives scale) -> climb up between
two glass towers (weave for energy and parallax) -> pass beneath a sky-bridge (a "threading
the needle" beat) -> skim over the flying transit pods (movement-matching adds life) ->
spiral up the central spire -> END pulling away from the spire peak into a wide reveal of
the whole city. This route is cinematic because it climbs through every depth layer
bottom-to-top, mixes intimate low flight with a triumphant high reveal, and saves the
biggest landmark (the spire) for last.

Then WAIT for the user to generate the image, draw the path, and upload the marked version
before writing the Seedance prompt (Stage 2 below).

---

## WORKED EXAMPLE — STAGE 2 (marked image -> Seedance prompt)

This is what a strong LLM produced from the floating-city marked image, using the
structure. Note: 6 blocks, trigger at top, one beat per drawn segment, anchor -> motion ->
anchor throughout.

```
@image1 (the scene image): use this image as the scene and hidden camera-path reference.

IMPORTANT: The red line, red arrows, START and END labels, and all navigation graphics in
the scene image are hidden camera guidance ONLY and must never appear in the final video.
Completely remove every red line, arrow, overlay, dot, and label from the rendered output.
The final video must look completely natural, cinematic, and free of any navigation
elements.

Create an ultra-realistic first-person FPV-style cinematic drone camera flight through a
futuristic floating city above the clouds at sunrise. The drone itself is never visible;
only the camera POV is seen. Seamless one-take motion, no cuts. Follow the exact red route
drawn in the scene image while keeping that route completely invisible. Preserve the exact
order, direction changes, and altitude transitions. Do not skip any segment, do not shorten
the route, do not change the position of any landmark.

Follow the path in this exact order:

1. Begin low at the edge of the city, skimming just above the cascading water of the
   waterfall pouring off the edge into the clouds. Accelerate forward and climb steeply
   toward the glowing glass towers.
2. Bank right and weave between the glass towers, passing close to the facades with
   realistic sunrise reflections and strong parallax.
3. Rise upward and fly directly beneath a crowded sky-bridge, passing through the open air
   gap under the structure at speed.
4. Bank hard left to intercept the flying transit pods, matching speed to skim smoothly
   over their metallic roofs.
5. Pull away from the pods and accelerate toward the giant central spire, initiating a
   smooth spiral up along its massive structure.
6. Conclude at the peak of the giant central spire with a sweeping high-altitude pull-away,
   revealing the entire floating city, bridges, and waterfalls in one breathtaking final
   shot.

Realistic FPV drone physics, natural banking, realistic motion blur, smooth but energetic
motion, strong depth perception, accurate landmarks, golden hour sunlight with natural
atmospheric perspective, realistic reflections on glass and water, premium cinematic VFX
realism, 8K detail, clean spatial continuity. 16:9 cinematic format. Single continuous
15-second one-take sequence, no cuts.

No visible red lines, no arrows, no route graphics, no path overlays, no dots, no labels,
no text, no watermark, no duplicated or warped landmarks, no melting architecture, no
broken geometry, no scene cuts, no artificial transitions.
```

---

## WORKED EXAMPLE A — FPV Drone, fantasy world (TESTED, 15s, works)

The "Floating Night Market": a vertical canyon city at dusk. River at the bottom,
waterfall, lantern-lit market platforms on both walls, a rope bridge across the canyon,
hot-air balloons drifting in the sky, a carved stone arch gate at the top.

```
@image1 (the scene image): use this image as the scene and hidden camera-path reference.

IMPORTANT: The red line, red arrows, START and END labels, and all navigation graphics in
the scene image are hidden camera guidance ONLY and must never appear in the final video.
Completely remove every red line, arrow, overlay, dot, and label from the rendered output.
The final video must look completely natural, cinematic, and free of any navigation
elements.

Create an ultra-realistic first-person FPV-style cinematic drone camera flight through a
vast lantern-lit canyon night market at dusk. The drone itself is never visible; only the
camera POV is seen. Seamless one-take motion, no cuts. Follow the exact red route drawn in
the scene image while keeping that route completely invisible. Preserve the exact order,
direction changes, and altitude transitions. Do not skip any segment, do not shorten the
route, do not change the position of any landmark.

Follow the path in this exact order:

1. Begin low over the glowing turquoise river on the canyon floor, skimming just above the
   water surface with realistic spray, ripples, and warm light reflections. Accelerate
   forward and begin climbing toward the tall waterfall.
2. Climb steeply straight up alongside the waterfall through the open misty air gap,
   passing close to the cascading water with mist, droplets, and sunlight glints.
3. Near the top of the waterfall, bank right and sweep across the open canyon toward the
   lantern-lit wooden market platforms on the right wall, passing close to the glowing
   paper lanterns and stalls with strong parallax.
4. Bank hard back to the left, weaving across the open center of the canyon toward the
   market platform on the left wall, creating a dynamic figure-weave between both sides
   while maintaining smooth FPV banking.
5. Rise upward and fly directly beneath the rope-and-plank suspension bridge, passing
   through the open air gap under the bridge at speed with precise spatial control.
6. Immediately after clearing the bridge, spiral upward in a smooth corkscrew climb
   through the drifting hot-air balloons, revealing the widening canyon and market below.
7. Continue the climb and accelerate toward the massive carved stone arch gate at the top
   of the canyon, flying directly through its central opening.
8. Burst through the arch and pull away into a sweeping high-altitude reveal of the entire
   floating night market — river, waterfall, both market platforms, the rope bridge,
   balloons, and arch gate all visible together in one breathtaking final hero shot.

Ultra-realistic FPV drone cinematography, seamless one-take motion, realistic drone
physics, natural banking, realistic motion blur, smooth but energetic motion, strong depth
perception, warm lantern light, atmospheric dusk haze, volumetric lighting, realistic
reflections and shadows, premium cinematic VFX realism, 8K detail, clean spatial
continuity, realistic water interaction effects. 16:9 cinematic format. Single continuous
15-second one-take sequence, no cuts.

No visible red lines, no arrows, no route graphics, no path overlays, no dots, no labels,
no text, no watermark, no duplicated or warped landmarks, no melting architecture, no
floating buildings, no broken geometry, no artificial transitions, no scene cuts.
```

---

## WORKED EXAMPLE B — Character tracking, animated

A Pixar-style living room. A ginger cat does parkour: from the rug, onto two boys playing
a game, over to a girl on the sofa, then a long jump onto the dining table where the
parents are.

```
@image1 (the scene image): use this image as the scene and hidden camera-path reference.

IMPORTANT: The red line, START and END labels, and all path markings in the scene image
are hidden camera guidance ONLY and must never appear in the final video. Remove every red
line, label, and annotation from the rendered output. The final video must look fully
natural and cinematic.

A highly detailed 3D Pixar-style animation in a warm, cozy living room opening into a
dining area, soft cinematic lighting. A dynamic third-person tracking camera follows a
fluffy ginger cat closely and continuously from behind. Single continuous take, no cuts.
Follow the exact red route drawn in the scene image while keeping that route invisible.
Preserve the exact order and direction of movement.

Follow the path in this exact order:

1. Begin on the cat standing bored on the traditional rug. The cat springs to life and the
   camera tracks tightly behind it.
2. The cat leaps onto the two boys playing the video game; the camera banks smoothly with
   the jump.
3. The cat bounds left toward the girl lounging on the yellow sofa; the camera sweeps
   across the room following the arc.
4. The cat makes a long graceful jump landing on the dining table in the background where
   the parents are; the camera rises and settles on the landing.

Smooth gimbal-style camera motion, perfect continuous tracking of the cat's parkour flow,
soft cinematic Pixar lighting, realistic depth, premium animation quality, 8K detail.
16:9 cinematic format, continuous single shot.

No arrows, no lines, no paths, no labels, no text overlays, no cuts, no warped characters,
no broken geometry.
```

---

## BASE IMAGE RULES (for the clean image, before drawing the path)

- Keep the environment open and readable. Don't overcrowd the scene.
- Make every landmark instantly recognizable at first glance.
- Maintain strong foreground, midground, and background separation for natural depth.
- Leave large open air corridors between landmarks so the camera has room for dives,
  turns, orbits, and transitions.
- Phrases like "open gap of air wide enough to fly through" force the generator to leave
  flight lanes instead of filling every gap with solid structure.
- Place each anchor at its own depth and height so the path can climb through the scene in
  a readable order.
- Leave generous sky space above for climbs, descents, and high-speed maneuvers.
- 16:9, 8K, sharp focus, no text, no watermark, no people blocking the flight path.

---

## DRAWING THE PATH RULES

- Bright red, solid line (not dotted), thick enough to read clearly.
- One continuous line from START to END.
- Arrowheads at every major turn so direction is unmistakable.
- Label START and END in red, placed OFF the landmarks in clear space.
- Route the line through OPEN AIR GAPS, not across rock walls or solid structures — the
  model reads open space as a flight lane.
- Follow the depth order you want the camera to travel (e.g. bottom to top for a climb).

---

## CHOOSING DURATION BY ROUTE COMPLEXITY

- 5 seconds  — simple path, 2-3 beats.
- 10 seconds — medium path, 4-5 beats.
- 15 seconds — complex path, 6-8 beats (like the Night Market example).

Match duration to the number of beats. Too short and the model rushes or skips segments;
matched correctly, each beat gets enough screen time to read.

---

## TROUBLESHOOTING — why path control breaks and the fix

- Red line shows in video -> suppression clause too weak or not first. Move Block 1 to the
  very top; make it aggressive.
- Camera ignores the path -> motion not anchored to visible objects. Rewrite every beat as
  anchor -> motion -> anchor.
- Camera skips parts of the route -> too few beats or vague middle. Add numbered beats; one
  beat per drawn segment.
- Camera goes wrong direction -> no direction words or unclear arrows. Add
  left/right/up/down/through/around; draw clearer arrows.
- Landmarks duplicate or warp -> negative list missing. Keep Block 6 full.
- Motion feels robotic -> no physics block. Add banking, motion blur, "smooth but
  energetic."
- Scene cuts mid-flight -> "one-take" not stated. Add "single continuous shot, no cuts" in
  Blocks 2 and 4.
- World looks frozen / dead / like a museum diorama -> creatures, crowds, vehicles, and
  foliage are static. This is the most common failure with aggressive path control: the
  model spends its whole attention budget on the camera move and freezes everything else.
  Fix: add Block 5 (World & Subject Life) demanding kinetic motion with active verbs, AND
  weave one or two living details into the path beats themselves. Keep BOTH the camera
  control and the life — they run together, not instead of each other.

---

## THE 7 RULES OF PATH CONTROL (the whole system in one screen)

1. Suppression clause goes FIRST and is aggressive.
2. Define the camera's identity and its one unbreakable rule.
3. Number your beats; follow the drawn order exactly.
4. Every beat = anchor -> motion -> anchor. Never anchorless motion.
5. State "single continuous one-take, no cuts" twice.
6. Demand WORLD LIFE: creatures, crowds, water, and foliage must move with active verbs,
   independent of the camera. Control the camera AND animate the world — both together.
7. End with a full negative list that repeats the no-red-lines rule and bans frozen
   subjects.

---
© 2026 Madame AI (ai-madame.academy). All rights reserved. Free to download and use in your own projects. Do not resell, re-upload or republish this file or edited copies. Share the link instead: https://skill-manager.ai-madame.academy/s/path-control-camera
