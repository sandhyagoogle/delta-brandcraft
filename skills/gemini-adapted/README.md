# BrandCraft Studio — Gemini-Adapted Skills Index

This directory contains the production skills extracted and adapted from the parent `skills/` library for **BrandCraft Studio's native Google Gemini model stack**:

- **Director / Script / Storyboard / Audio Planning / QA**: `gemini-4-hydrogen`
- **Character, Location, Prop Sheets & Storyboard Keyframes**: `gemini-nano-banana-2.1`
- **Commercial Video Generation & Turn-by-Turn Remediation**: `gemini-omni-1.2-flash` (enforcing the mandatory 4-part `REFERENCES` → `SEQUENCE` → `EACH SHOT` → `SOUND` architecture)
- **Single Locked Voiceover**: `gemini-3.8-flash-tts`
- **Background Music Score**: `lyria-3.5` (+ stereo studio composer fallback)

> Credit & Licensing: Several source skills (such as `beat-synced-brand-ad`, `claymation-explainer-director`, `vox-documentary-dual-engine`, `painted-story-films-v2-madame-ai`, and `cinema-studio-4-director`) originate from Madame AI Academy (CC BY 4.0) and community prompt guides. All Higgsfield/Seedance/Kling/Vidu/GPT Image/Veo references, `@image1` / `<<<image_1>>>` syntax, and MCP connector workflows were stripped and rewritten for native Gemini Interactions & natural-language multi-reference bindings.

## Active Integration Map (12 Primary Skills + 7 Toggleable Specialists)

### Always-On Core Skills (Auto-Applied by Stage)
| Core Skill ID | Source File(s) in `skills/` | Active Stages | Gemini Adaptation |
|---|---|---|---|
| `nano-banana-visual-bible` | `seedance-master-director` (`nano-banana-pro.md`), `gem-trio-cinematic-look.docx`, `image-to-json-gem.docx` | Step 2 Brand, Step 4 Assets, Step 5 Storyboard | Replaces Midjourney/DALL-E/Veo/GPT Image tags with stateless narrative sentences for `gemini-nano-banana-2.1`, 2-panel close-up + full-body character sheets, visually distinct cast silhouettes, and explicit background exclusions. |
| `cinema-continuity-camera` | `seedance-master-director` (`camera-bible.md`), `cinema-studio-4-director-v3.zip` (`scene-and-continuity.md`, `story-and-assets.md`), `storyboard-prompt-builder-skill.zip` | Step 3 Script, Step 5 Storyboard, Step 6 Video Clips | Adapts the 13 Camera Bible shot types, 12 camera movements, and cross-scene continuity locks directly to `gemini-4-hydrogen` planning and `gemini-omni-1.2-flash` single-beat shot contrast. |
| `omni-cinematic-core` | `gemini-omni-cinematic-guide.md`, `claymation-explainer-director.zip` (`failure-log.md`, `flow-notes.md`) | Step 6 Video Clips, Step 8 Audit | Native Gemini Omni rules: one shot = one job, physical verbs (`turns, lowers, grips, glides, settles`) instead of vague hype adjectives, single active prop isolation, hand-physics safety, and framing-first anti-bleed inside the 4-part `REFERENCES / SEQUENCE / EACH SHOT / SOUND` format. |
| `audio-pacing-ducking` | `beat-synced-brand-ad.zip` (`Style packs`, `Cut craft`), `claymation-explainer-director.zip` (`failure-log.md`) | Step 4 Audio Assets, Step 7 Final Cut | Maps beat-synced hold times, transition styles, and ≤ 8 words per 3 s narration pacing onto `gemini-3.8-flash-tts`, `lyria-3.5`, and Web Audio RMS sidechain auto-ducking. |
| `vlm-cinematographer-qa` | `video-analyzer-gemini.docx`, `gemini-omni-cinematic-guide.md` (Failure Diagnostics), `beat-synced-brand-ad.zip` (QA) | Step 8 Brand Audit | Replaces Kling/Veo breakdown instructions with `gemini-4-hydrogen` multimodal auditing for the 6 real Omni failure patterns (character drift, prop multiplication, background bleed, hand physics failure, flat motion, product geometry drift) + targeted Omni 1.2 Flash edit fixes. |

### Selectable Commercial Ad Formats (Step 3 Script)
Adapted from `beat-synced-brand-ad.zip` (Structure Templates & Style Packs) and `seedance-master-director.zip` (`higgsfield-ads-studio.md` — 8 Ad Formats):
1. `tv_spot_luxury` — **Cinematic TV Spot** (Setup → Sensory Reveal → Resolution → Brand Lockup)
2. `beat_synced_ad` — **Beat-Synced Brand Ad** (Setting → Logo Hit → Maker/Craft → Rapid Build → Hero Payoff)
3. `unboxing_reveal` — **Unboxing → Reveal** (Curiosity → Tactile Open → Sculptural Hero Reveal)
4. `product_demo` — **Hands-On Product Demo** (Hook Problem → 3-Step Visual Proof → Clean Outcome)
5. `origin_craft` — **Origin & Craft Macro** (Raw Material → Precision Detail → Finished Hero)
6. `social_ugc` — **UGC Social Hook (9:16)** (0.5 s Visual Hook → Relatable Proof → Quick CTA)

### Toggleable Specialist Director Skills (Director Skills Drawer + Step 3/6)
1. `ai_actor_emotion` (`ai-actor-emotion.md`) — Micro-expression physical acting cues (suppression → crack → recovery; quantified mm/0.3 s involuntary eye/breath/hand beats, never naming emotion labels) for talent-led commercials.
2. `path_control_camera` (`path-control-camera.md`) — Continuous camera route choreography with explicit stopping cue and what stays in frame.
3. `fashion_editorial` (`madame-storyboard-fashion.md`) — Architectural chiaroscuro luxury fashion/editorial framing and continuity.
4. `claymation_stopmotion` (`claymation-explainer-director.zip`) — Handmade stop-motion / claymation style pack tuned for `gemini-omni-1.2-flash`.
5. `vox_documentary` (`vox-documentary-dual-engine-skill.zip` — Part A: Gemini Omni Flash grammar) — Self-assembling paper-collage & editorial motion-design grammar native to Gemini Omni.
6. `painted_oil_film` (`painted-story-films-v2-madame-ai.zip`) — Moving impasto oil-and-gouache animated commercial style adapted from GPT Image 2 / Seedance to Nano Banana 2.1 + Omni 1.2 Flash.
7. `universal_multicam` (`universal-multicam-skill.zip`) — Studio Cuts & fast ~0.3 s Orbit Swings for founder/creator talking-head commercials.

## Audited & Intentionally Excluded Files (20 files)
- **Superseded duplicates**: `cinema-studio-4-director-gem-v3.md`, `cinema-studio-2-shot-planner.docx`, `seedance2-director-fixed-1.zip`, `seedance25-director.zip`, `seedance-saga-director.zip`, `seedance25-path-director.zip`, `seedance-complex-motion-control.docx`, `two-character-storyboard-seedance.docx`, `story-prompt-generator-gem.docx`.
- **External platform / MCP / non-ad workflows**: `madame-mcp-connect.zip`, `madamefx-reference-style-editor.zip`, `katana-madame-ai-improved.zip`, `minimax-h3-explainer-skill.zip`, `madame-ai-academy-multi-agent-orchestrator.zip`, `madame-ai-academy-explainer-video-production.zip`, `madmae-plate-to-video.zip`, `madmae-starting-pack.zip`, `genjutsu-video-prompts.zip`, `i-gave-this-ai-a-trend-it-made-the-video-viral-genjutsu.docx`, `vidu-anime-actor.docx`, `explainer-card-director-5.zip`, `can-ai-act-the-prompt-pack-9-models-7-scenes.zip`, `seedance-lipsync-music-section-instructions.md`, `microdrama-series.zip`, `ai-comic-director-gem.docx`, `omni-storybook-director.zip`.
