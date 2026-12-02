# BrandCraft Studio — Complete Gemini-Native Skills Library (31 Skills)

All **31 production skills** in this directory share one uniform **Markdown + YAML frontmatter** schema (with `when_to_use` right at the top of every file) and are **100% adapted for Google's Gemini model stack**:

- **Director / Script / Storyboard / Audio Planning / VLM QA**: `gemini-4-hydrogen` (`gemini-4-neon` / `gemini-4-carbon`)
- **Character, Location, Prop Sheets & Storyboard Keyframes**: `gemini-nano-banana-2.1`
- **Commercial Video Generation & Turn-by-Turn Remediation**: `gemini-omni-1.2-flash` (enforcing the mandatory 4-Part `REFERENCES` → `SEQUENCE` → `EACH SHOT` → `SOUND` prompt architecture)
- **Single Locked Voiceover**: `gemini-3.8-flash-tts`
- **Instrumental Commercial Score**: `lyria-3.5`

> **Single Source of Truth:** `backend/app/skills_registry.py` dynamically loads every `.md` file from `skills/core/`, `skills/formats/`, and `skills/specialists/` at runtime. Editing any file's `when_to_use` or `## Prompt Directives` updates BrandCraft Studio immediately.

---

## 1. Always-On Core Skills (`skills/core/` — 5 Skills)

| Skill File | Stages | When to Use |
| :--- | :--- | :--- |
| [nano-banana-visual-bible.md](core/nano-banana-visual-bible.md) | Brand, Assets, Storyboard | Always on for `gemini-nano-banana-2.1` character sheets, 2×2 locations, isolated props, and storyboard keyframes. |
| [cinema-continuity-camera.md](core/cinema-continuity-camera.md) | Script, Storyboard, Video Clips | Always on for deliberate shot-scale contrast, 180° continuity, and motivated camera stopping cues. |
| [omni-cinematic-core.md](core/omni-cinematic-core.md) | Video Clips, Audit | Always on for `gemini-omni-1.2-flash` 4-part prompts: one shot = one job, physical verbs, prop isolation, anti-bleed, and state locks. |
| [audio-pacing-ducking.md](core/audio-pacing-ducking.md) | Assets, Final Cut | Always on for `gemini-3.8-flash-tts` + `lyria-3.5`: ≤ 8 words per 3 s narration budget, launch-film step-downs, and auto-ducking swells. |
| [vlm-cinematographer-qa.md](core/vlm-cinematographer-qa.md) | Audit | Always on in Stage 8 Audit to catch the 6 real Omni video failure modes and emit 1-click edit fixes. |

---

## 2. Selectable Commercial Ad Formats (`skills/formats/` — 8 Formats)

| Skill File | Transition / Score | When to Use |
| :--- | :--- | :--- |
| [tv-spot-luxury.md](formats/tv-spot-luxury.md) | `crossfade` · `luxury_minimal` | Flagship luxury, fragrance, watch, automotive, or prestige brand films. |
| [beat-synced-ad.md](formats/beat-synced-ad.md) | `cut` · `kinetic_athletic` | High-energy music-locked spots with an instant 0.5–1.0 s visual hook. |
| [unboxing-reveal.md](formats/unboxing-reveal.md) | `crossfade` · `tech_keynote` | Tactile curiosity-building packaging reveals into sculptural hero lockups. |
| [product-demo.md](formats/product-demo.md) | `cut` · `tech_keynote` | Clear 3-step functional visual proof isolating one active feature per shot. |
| [origin-craft.md](formats/origin-craft.md) | `dip_black` · `warm_editorial` | Artisanal/heritage stories built on raw material macros and tactile foley. |
| [social-ugc.md](formats/social-ugc.md) | `cut` · `playful_spark` | 9:16 Reels/TikTok/Shorts scroll-stoppers with fast lifestyle proof and punchy VO. |
| [explainer-infographic.md](formats/explainer-infographic.md) | `cut` · `tech_keynote` | Step-by-step "how it works" product/science explainers anchored to one hero object. |
| [app-ui-promo.md](formats/app-ui-promo.md) | `cut` · `kinetic_athletic` | Software, mobile app, SaaS, and digital UI launch promos cut cleanly to kicks. |

---

## 3. Toggleable Specialist Director Skills (`skills/specialists/` — 18 Skills)

| Skill File | Category | Stages | When to Use |
| :--- | :--- | :--- | :--- |
| [ai-actor-emotion.md](specialists/ai-actor-emotion.md) | Performance | Script, Storyboard, Video Clips | Close-up human performances directed via quantified physical micro-expressions. |
| [path-control-camera.md](specialists/path-control-camera.md) | Cinematography | Storyboard, Video Clips | Sweeping single-take FPV/tracking camera paths anchored to visible landmarks. |
| [fashion-editorial.md](specialists/fashion-editorial.md) | Aesthetic | Assets, Storyboard, Video Clips | Couture chiaroscuro lighting, rectilinear primes, and anti-ghosting garment physics. |
| [claymation-stopmotion.md](specialists/claymation-stopmotion.md) | Style Pack | Script, Assets, Storyboard, Video Clips | Tactile handcrafted miniature clay stop-motion tuned for Gemini Omni 1.2 Flash. |
| [omni-storybook-collage.md](specialists/omni-storybook-collage.md) | Style Pack | Script, Assets, Storyboard, Video Clips | Full-frame felt/paper/knit handmade storybook tales with all 10 Omni failure-log laws. |
| [vox-documentary.md](specialists/vox-documentary.md) | Style Pack | Script, Assets, Storyboard, Video Clips | Vox-style cut-paper collage explainers with physical drop shadows and 1.5–2 s beats. |
| [painted-oil-film.md](specialists/painted-oil-film.md) | Style Pack | Assets, Storyboard, Video Clips | Moving impasto oil-and-gouache cinema for heritage or storybook campaigns. |
| [comic-graphic-novel.md](specialists/comic-graphic-novel.md) | Style Pack | Script, Assets, Storyboard, Video Clips | Native Nano Banana 2.1 inked graphic-novel panels, rolling style lock & motion-comics. |
| [anime-dynamic-action.md](specialists/anime-dynamic-action.md) | Style Pack | Script, Assets, Storyboard, Video Clips | Theatrical cel-shaded anime spots with side-profile character sheets & sakuga timing. |
| [universal-multicam.md](specialists/universal-multicam.md) | Cinematography | Storyboard, Video Clips | Virtual Studio Cuts & ~0.3 s Orbit Swings for founder/creator talking-head ads. |
| [viral-remix-swap.md](specialists/viral-remix-swap.md) | Performance | Assets, Storyboard, Video Clips | Viral trend remixes and clean subject/product/environment swaps via Enumerated References. |
| [complex-motion-choreography.md](specialists/complex-motion-choreography.md) | Cinematography | Script, Storyboard, Video Clips | Motion-category-accurate physics (Sport, Dance, Parkour, Action) + authentic SFX. |
| [two-character-blocking.md](specialists/two-character-blocking.md) | Performance | Script, Storyboard, Video Clips | Two-character + Hero Product spatial triangles, eyelines, and screen-side locks. |
| [plate-to-video-compositing.md](specialists/plate-to-video-compositing.md) | Cinematography | Assets, Storyboard, Video Clips, Audit | Elevating 3D turntable/blockout plates into photorealistic commercial footage. |
| [continuous-saga-chaining.md](specialists/continuous-saga-chaining.md) | Cinematography | Script, Storyboard, Video Clips | Multi-scene continuous film chaining with bridge-frame handoffs & 5 s visual hooks. |
| [microdrama-serialized-hooks.md](specialists/microdrama-serialized-hooks.md) | Performance | Script, Storyboard, Video Clips | Serialized vertical 9:16 brand episodes with Rendered-Frame-Wins continuity. |
| [lipsync-music-performance.md](specialists/lipsync-music-performance.md) | Audio & Music | Script, Assets, Video Clips, Final Cut | Singing jingles & music-video spots with timed lyrics, held notes, and silent gaps. |
| [gemini-model-routing.md](specialists/gemini-model-routing.md) | Production Workflow | Script, Storyboard, Video Clips, Audit | Budget/quality discipline: 720p trials before 1080p/4K & Gemini 4 tier routing. |

---

## Complete 39-of-39 `skills_original/` Coverage Audit (Zero Skills Lost)

Every single file from `skills_original/` was unzipped, read, and accounted for:

| # | Original File in `skills_original/` | Preserved In Gemini Skill(s) |
|---|---|---|
| 1 | `ai-actor-emotion.md` | `specialists/ai-actor-emotion.md` |
| 2 | `ai-comic-director-gem.docx` | `specialists/comic-graphic-novel.md` |
| 3 | `beat-synced-brand-ad.zip` | `formats/beat-synced-ad.md`, `formats/tv-spot-luxury.md`, `formats/origin-craft.md`, `core/audio-pacing-ducking.md` |
| 4 | `can-ai-act-the-prompt-pack-9-models-7-scenes.zip` | `specialists/ai-actor-emotion.md`, `specialists/anime-dynamic-action.md` |
| 5 | `cinema-studio-2-shot-planner.docx` | `core/cinema-continuity-camera.md` |
| 6 | `cinema-studio-4-director-gem-v3.md` | `core/cinema-continuity-camera.md`, `core/nano-banana-visual-bible.md` |
| 7 | `cinema-studio-4-director-v3.zip` | `core/cinema-continuity-camera.md`, `core/nano-banana-visual-bible.md` |
| 8 | `claymation-explainer-director.zip` | `specialists/claymation-stopmotion.md`, `core/omni-cinematic-core.md`, `core/audio-pacing-ducking.md` |
| 9 | `explainer-card-director-5.zip` | `formats/explainer-infographic.md`, `core/audio-pacing-ducking.md` |
| 10 | `gem-trio-cinematic-look.docx` | `core/nano-banana-visual-bible.md` |
| 11 | `gemini-omni-cinematic-guide.md` | `core/omni-cinematic-core.md`, `core/vlm-cinematographer-qa.md` |
| 12 | `genjutsu-video-prompts.zip` | `specialists/viral-remix-swap.md` |
| 13 | `i-gave-this-ai-a-trend-it-made-the-video-viral-genjutsu.docx` | `specialists/viral-remix-swap.md` |
| 14 | `image-to-json-gem.docx` | `core/nano-banana-visual-bible.md` |
| 15 | `katana-madame-ai-improved.zip` | `formats/app-ui-promo.md`, `formats/beat-synced-ad.md`, `specialists/gemini-model-routing.md` |
| 16 | `madame-ai-academy-multi-agent-orchestrator.zip` | `specialists/gemini-model-routing.md` |
| 17 | `madame-mcp-connect.zip` | *External Claude Desktop → MadameFX Studio MCP setup note only (not a filmmaking skill; N/A for BrandCraft's native Gemini stack)* |
| 18 | `madame-storyboard-fashion.md` | `specialists/fashion-editorial.md` |
| 19 | `madmae-plate-to-video.zip` | `specialists/plate-to-video-compositing.md`, `core/vlm-cinematographer-qa.md` |
| 20 | `madmae-starting-pack.zip` | `core/nano-banana-visual-bible.md`, `core/cinema-continuity-camera.md`, `formats/*` |
| 21 | `microdrama-series.zip` | `specialists/microdrama-serialized-hooks.md`, `core/omni-cinematic-core.md` |
| 22 | `minimax-h3-explainer-skill.zip` | `formats/explainer-infographic.md` |
| 23 | `omni-storybook-director.zip` | `specialists/omni-storybook-collage.md`, `core/omni-cinematic-core.md`, `core/audio-pacing-ducking.md` |
| 24 | `painted-story-films-v2-madame-ai.zip` | `specialists/painted-oil-film.md` |
| 25 | `path-control-camera.md` | `specialists/path-control-camera.md` |
| 26 | `seedance-complex-motion-control.docx` | `specialists/complex-motion-choreography.md` |
| 27 | `seedance-lipsync-music-section-instructions.md` | `specialists/lipsync-music-performance.md` |
| 28 | `seedance-master-director.zip` | `core/nano-banana-visual-bible.md`, `core/cinema-continuity-camera.md`, `formats/*` |
| 29 | `seedance-saga-director.zip` | `specialists/continuous-saga-chaining.md` |
| 30 | `seedance2-director-fixed-1.zip` | `core/cinema-continuity-camera.md`, `core/omni-cinematic-core.md` |
| 31 | `seedance25-director.zip` | `core/cinema-continuity-camera.md` |
| 32 | `seedance25-path-director.zip` | `specialists/path-control-camera.md`, `core/cinema-continuity-camera.md` |
| 33 | `story-prompt-generator-gem.docx` | `specialists/continuous-saga-chaining.md`, `core/nano-banana-visual-bible.md` |
| 34 | `storyboard-prompt-builder-skill.zip` | `core/cinema-continuity-camera.md` |
| 35 | `two-character-storyboard-seedance.docx` | `specialists/two-character-blocking.md`, `core/omni-cinematic-core.md` |
| 36 | `universal-multicam-skill.zip` | `specialists/universal-multicam.md` |
| 37 | `video-analyzer-gemini.docx` | `core/vlm-cinematographer-qa.md` |
| 38 | `vidu-anime-actor.docx` | `specialists/anime-dynamic-action.md` |
| 39 | `vox-documentary-dual-engine-skill.zip` | `specialists/vox-documentary.md` |
