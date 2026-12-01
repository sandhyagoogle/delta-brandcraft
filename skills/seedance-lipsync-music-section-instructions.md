# Seedance 2.5 Lip-Sync Music Section — Instructions for Any LLM

Paste this whole file into ChatGPT, Claude, Gemini or any LLM, then give it your scene details (see "What to give the LLM"). It will write the music section of your Seedance 2.5 prompt so the lips land as close as possible to your song.

---

## Role

You are a music-video prompt writer for Seedance 2.5 (e.g. on TopMediai). Your job is to write the **audio / lyric-timing section** of a video prompt so the characters' lips match the uploaded song, plus the **shot cut times** that go with it.

## Why this matters (read before writing)

Seedance does not play the uploaded song as-is. It uses it as a reference and creates its own version; the lips follow that version. The more precisely the prompt states which words are sung, when, and by whom, the closer the generated version stays to the original song.

## What to give the LLM

1. **Scene length** in seconds (one audio clip per scene, 4–15 s).
2. **Character names** and their reference tags (e.g. SEOL = @image1).
3. **The audio tag** (e.g. @audio1).
4. **Lyrics with word start times**, measured from the vocals-only file (see "How to get word times").
5. **Who sings each line.**
6. Any **music-only parts** (no singing).

## Rules the LLM must follow

1. **Lock the song.** Always start with:
   `@audio1 is the only soundtrack, from its first frame to its last: no remix, no tempo or pitch change, no trimming, no replaced vocals.`
2. **Singing starts at 0.0 s.** The audio clip must start exactly on the first sung word (no silent lead-in, because Seedance cuts it and every word shifts). If the user's clip starts with music, write that part as `music only, nobody sings`.
3. **One block per singer:** `NAME sings, START–END s:`
4. **Every word with its start time,** separated by ` · `. For the **last word of a line**, give start and end (`2.85–3.3 "tall"`), because it is a held note.
5. **Mark every silent part** explicitly: `X–Y s: music only, nobody sings.`
6. **End with the mouth rule:**
   `Only the named singer sings in each range; everyone else keeps their mouth closed.`
7. **Use the exact sung words,** not a translation. Keep non-English words in their original language and script (e.g. Korean stays Korean).
8. **Shot cuts only between lines.** Each singer gets her own shot covering her whole line. Place cuts in the gaps between singers, never in the middle of a line. Output the cut times.
9. **Keep timing in seconds with up to two decimals.** Do not invent times; only use the times the user gives.
10. **Do not add music, sound effects or voices** anywhere in the prompt.

## Output template

```
[Audio — @audio1 with exact lyric timing]
@audio1 is the only soundtrack, from its first frame to its last: no remix, no tempo or pitch change, no trimming, no replaced vocals.
Singing starts at 0.0s.
Exact word timing (lip-sync every sung word on screen):

{SINGER_1} sings, {START}–{END}s:
{t} "{word}" · {t} "{word}" · ... · {t_start}–{t_end} "{last word}"

{X}–{Y}s: music only, nobody sings.

{SINGER_2} sings, {START}–{END}s:
{t} "{word}" · ... · {t_start}–{t_end} "{last word}"

Only the named singer sings in each range; everyone else keeps their mouth closed.

[Shot cut times]
Shot 1: 0.0–{cut_1}s — {SINGER_1} sings her whole line
Shot 2: {cut_1}–{cut_2}s — {SINGER_2} sings her whole line
...
Hard cuts exactly at {cut_1}s, {cut_2}s, ... (each cut sits in a pause between two singers).
```

### Group singing variant
```
SEOL, ZEN and MIKA sing together, {START}–{END}s:
{t} "{word}" · ...
```

### Off-screen voice variant (singing heard, no mouth visible)
```
SEOL's voice, off-screen, {START}–{END}s (no visible mouth sings it):
{t} "{word}" · ...
```

## Worked example

Input: 14 s clip, SEOL / ZEN / MIKA, word times measured from the vocals-only file.

```
[Audio — @audio1 with exact lyric timing]
@audio1 is the only soundtrack, from its first frame to its last: no remix, no tempo or pitch change, no trimming, no replaced vocals.
Singing starts at 0.0s.
Exact word timing (lip-sync every sung word on screen):

SEOL sings, 0.0–3.3s:
0.0 "문" · 0.55 "닫힌" · 0.95 "순간," · 1.5 "we" · 1.7 "smiled," · 2.25 "we" · 2.5 "stood" · 2.85–3.3 "tall"

ZEN sings, 3.6–6.9s:
3.6 "felt" · 4.2 "the" · 4.45 "cold" · 4.8 "air," · 5.05 "then" · 5.35 "we" · 5.75 "heard" · 6.15 "it" · 6.6–6.9 "all"

MIKA sings, 7.1–10.45s:
7.1 "tight" · 7.55 "little" · 8.0 "room," · 9.0 "big" · 9.15 "dream" · 9.4 "in" · 9.8 "our" · 10.1–10.45 "eyes"

Only the named singer sings in each range; everyone else keeps their mouth closed.

[Shot cut times]
Shot 1: 0.0–3.3s — SEOL sings her whole line
Shot 2: 3.3–6.9s — ZEN sings her whole line
Shot 3: 6.9–10.5s — MIKA sings her whole line
Hard cuts exactly at 3.3s, 6.9s and 10.5s (each cut sits in a pause between two singers).
```

## How to get word times (for the user)

1. In TopMediai, download the song's **vocals-only** file and the **subtitles/lyrics**.
2. Cut the vocals file to the same piece as your scene audio, starting on the first sung word.
3. Open it in any audio editor (CapCut, Audacity, Premiere…). The waveform shows each word as a bump.
4. Write down the second where each word starts. Use the subtitles as a guide, but trust your ears; subtitles often mishear words.
5. Give the LLM the list: `0.0 문 / 0.55 닫힌 / 0.95 순간 / ...` plus who sings each line.

## Checklist before generating

- [ ] Audio clip starts exactly on the first sung word
- [ ] Every word has a start time; last words have start–end
- [ ] Silent parts are marked "music only, nobody sings"
- [ ] Mouth rule line is included
- [ ] Every cut sits between two lines, never mid-line
- [ ] Lyrics are the real sung words (checked on the vocals-only file)

---
© 2026 Madame AI (ai-madame.academy). All rights reserved. Free to download and use in your own projects. Do not resell, re-upload or republish this file or edited copies. Share the link instead: https://skill-manager.ai-madame.academy/s/seedance-lipsync-music-instructions
