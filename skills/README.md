# BrandCraft Studio — Gemini-Native Skills Library

All **18 production skills** in this directory share one uniform **Markdown + YAML frontmatter** schema and are **100% tailored to Google's Gemini model stack**:

- **Director / Script / Storyboard / Audio Planning / VLM QA**: `gemini-4-hydrogen`
- **Character, Location, Prop Sheets & Storyboard Keyframes**: `gemini-nano-banana-2.1`
- **Commercial Video Generation & Turn-by-Turn Remediation**: `gemini-omni-1.2-flash` (enforcing the mandatory 4-Part `REFERENCES` → `SEQUENCE` → `EACH SHOT` → `SOUND` prompt architecture)
- **Single Locked Voiceover**: `gemini-3.8-flash-tts`
- **Instrumental Commercial Score**: `lyria-3.5`

> **Single Source of Truth:** `backend/app/skills_registry.py` loads every `.md` file from `skills/core/`, `skills/formats/`, and `skills/specialists/` directly at runtime. Editing any file's frontmatter (`when_to_use`, `description`) or `## Prompt Directives` updates BrandCraft Studio immediately on restart.
>
> **Original Archive:** The 41 legacy source files (mixed `.docx`, `.zip`, and third-party Seedance/Kling/Higgsfield/Midjourney prompts) were removed from this directory so they can never be accidentally loaded; they remain safely preserved in Git history at commit `25f0305`.

---

## Uniform Skill File Schema

Every skill file in `core/`, `formats/`, and `specialists/` follows the exact same structure:

1. **YAML Frontmatter** at the top of the file: `id`, `name`, `kind`, `category`, `always_on`, `stages`, `gemini_models`, `when_to_use`, `description`, `adapted_from` (plus `badge`, `recommended_transition`, `recommended_music_preset` for ad formats).
2. **`## When to Use`** — Plain-language guidance on when and why to apply the skill.
3. **`## Target Gemini Stack`** — Exact Google Gemini models targeted.
4. **`## Core Rules`** — Concrete, Gemini-verified production craft principles.
5. **`## Prompt Directives`** — Clean stage-specific directives ingested directly by BrandCraft's backend (`Script`, `Visual`, `Video`, `Audio`, `Cut Craft`, `Audit`).
6. **`## Guardrails & Anti-Patterns`** — Failure modes and non-Gemini patterns strictly forbidden.

---

## 1. Always-On Core Skills (`skills/core/`)

| Skill File | Stages | When to Use |
| :--- | :--- | :--- |
| [nano-banana-visual-bible.md](core/nano-banana-visual-bible.md) | Brand, Assets, Storyboard | Always on for `gemini-nano-banana-2.1` character sheets, 2×2 locations, isolated props, and storyboard keyframes. |
| [cinema-continuity-camera.md](core/cinema-continuity-camera.md) | Script, Storyboard, Video Clips | Always on for deliberate shot-scale contrast, 180° continuity, and motivated camera stopping cues. |
| [omni-cinematic-core.md](core/omni-cinematic-core.md) | Video Clips, Audit | Always on for `gemini-omni-1.2-flash` 4-part prompts: one shot = one job, physical verbs, prop isolation, hand-physics safety. |
| [audio-pacing-ducking.md](core/audio-pacing-ducking.md) | Assets, Final Cut | Always on for `gemini-3.8-flash-tts` + `lyria-3.5`: ≤ 8 words per 3 s narration budget and auto-ducking swells. |
| [vlm-cinematographer-qa.md](core/vlm-cinematographer-qa.md) | Audit | Always on in Stage 8 Audit to catch the 6 real Omni video failure modes and output 1-click edit fixes. |

---

## 2. Selectable Commercial Ad Formats (`skills/formats/`)

| Skill File | Transition / Score | When to Use |
| :--- | :--- | :--- |
| [tv-spot-luxury.md](formats/tv-spot-luxury.md) | `crossfade` · `luxury_minimal` | Flagship luxury, fragrance, watch, automotive, or prestige brand films. |
| [beat-synced-ad.md](formats/beat-synced-ad.md) | `cut` · `kinetic_athletic` | High-energy music-locked spots with an instant 0.5–1.0 s visual hook. |
| [unboxing-reveal.md](formats/unboxing-reveal.md) | `crossfade` · `tech_keynote` | Tactile curiosity-building packaging reveals into sculptural hero lockups. |
| [product-demo.md](formats/product-demo.md) | `cut` · `tech_keynote` | Clear 3-step functional visual proof isolating one active feature per shot. |
| [origin-craft.md](formats/origin-craft.md) | `dip_black` · `warm_editorial` | Artisanal/heritage stories built on raw material macros and tactile foley. |
| [social-ugc.md](formats/social-ugc.md) | `cut` · `playful_spark` | 9:16 Reels/TikTok/Shorts scroll-stoppers with fast lifestyle proof and punchy VO. |

---

## 3. Optional Specialist Director Skills (`skills/specialists/`)

| Skill File | Stages | When to Use |
| :--- | :--- | :--- |
| [ai-actor-emotion.md](specialists/ai-actor-emotion.md) | Script, Storyboard, Video Clips | Close-up human performances directed via quantified physical micro-expressions instead of emotion labels. |
| [path-control-camera.md](specialists/path-control-camera.md) | Storyboard, Video Clips | Sweeping single-take FPV/tracking camera paths anchored to visible landmarks with ambient world life. |
| [fashion-editorial.md](specialists/fashion-editorial.md) | Assets, Storyboard, Video Clips | Couture/luxury editorial chiaroscuro lighting, rectilinear primes, and anti-ghosting garment physics. |
| [claymation-stopmotion.md](specialists/claymation-stopmotion.md) | Script, Assets, Storyboard, Video Clips | Tactile handcrafted miniature clay stop-motion tuned directly to Gemini Omni 1.2 Flash. |
| [vox-documentary.md](specialists/vox-documentary.md) | Script, Assets, Storyboard, Video Clips | Vox-style cut-paper collage explainers with physical drop shadows and 1.5–2 s self-assembling beats. |
| [painted-oil-film.md](specialists/painted-oil-film.md) | Assets, Storyboard, Video Clips | Living impasto oil-and-gouache cinema aesthetic for heritage or storybook campaigns. |
| [universal-multicam.md](specialists/universal-multicam.md) | Storyboard, Video Clips | Virtual multi-camera Studio Cuts & ~0.3 s Orbit Swings for founder or creator talking-head ads. |
