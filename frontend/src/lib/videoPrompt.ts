import type {
  BrandMusicConfig,
  BrandPalette,
  BrandVoiceConfig,
  GenerationMode,
  MusicCue,
  StyleGuidelines,
  WorldAsset,
} from '../types';

export interface StructuredPromptSection {
  key: 'REFERENCES' | 'SEQUENCE' | 'EACH SHOT' | 'SOUND';
  body: string;
}

/**
 * Parses a structured 4-part video prompt into labeled sections for clean scannable display.
 * Returns null if the prompt does not follow the 4-part headers.
 */
export function parseFourPartVideoPrompt(prompt: string): StructuredPromptSection[] | null {
  const text = (prompt || '').trim();
  const headers: Array<'REFERENCES' | 'SEQUENCE' | 'EACH SHOT' | 'SOUND'> = [
    'REFERENCES',
    'SEQUENCE',
    'EACH SHOT',
    'SOUND',
  ];
  const upper = text.toUpperCase();
  const positions: number[] = [];

  for (const h of headers) {
    const idx = upper.indexOf(`${h}:`);
    if (idx < 0) return null;
    if (positions.length > 0 && idx < positions[positions.length - 1]) return null;
    positions.push(idx);
  }

  return headers.map((key, i) => {
    const start = positions[i] + key.length + 1;
    const end = i < headers.length - 1 ? positions[i + 1] : text.length;
    return {
      key,
      body: text.slice(start, end).trim(),
    };
  });
}

/**
 * Mirrors backend `video_prompt_builder.build_commercial_video_prompt` so every clip card
 * starts with a complete 4-part commercial director prompt even before clicking Auto-Prompt.
 */
export function buildDefaultCommercialVideoPrompt(params: {
  shotTitle: string;
  durationSeconds: number;
  sceneHeading: string;
  cameraAngle: string;
  cameraTrajectory: string;
  visualBeat: string;
  lightingSetup: string;
  dialogue: string;
  palette: BrandPalette;
  guidelines: StyleGuidelines;
  voice: BrandVoiceConfig;
  music?: BrandMusicConfig | null;
  musicCue?: MusicCue | null;
  generationMode: GenerationMode;
  hasStoryboardFrame: boolean;
  includeHeroProduct: boolean;
  worldAssets: WorldAsset[];
  angleCount: number;
}): string {
  const brand = (params.guidelines.brandName || 'the brand').trim();
  const dur = Math.max(3, Math.min(15, params.durationSeconds || 4));
  const primary = params.palette.primaryHex || '#C8A45D';
  const accent = params.palette.accentHex || '#F59E0B';
  const darkHex = params.palette.neutralDarkHex || '#0B0E14';

  // 1. REFERENCES
  const refLines: string[] = ['REFERENCES:'];
  let slot = 1;
  if (params.hasStoryboardFrame) {
    const modeNote =
      params.generationMode === 'i2v_loop'
        ? 'Use as BOTH the starting frame and final frame for a seamless loop. '
        : params.generationMode === 'i2v_first_frame'
        ? 'Use as the literal starting frame. '
        : '';
    refLines.push(
      `- Image ${slot++} (Storyboard Keyframe): ${modeNote}Establishes opening framing, camera height, set layout, and brand lighting mood.`
    );
  }
  if (params.includeHeroProduct) {
    refLines.push(
      `- Image ${slot++} (Canonical Hero Product — ${brand}): Defines exact rigid 3D silhouette, proportions, surface finish, and brand mark; keep optically anchored with zero warping or label drift.`
    );
  }
  for (const wa of params.worldAssets) {
    if (slot > 5) break;
    const job =
      wa.category === 'character'
        ? `Locks ${wa.name}'s facial identity, hair, and wardrobe proportions consistently.`
        : wa.category === 'location'
        ? `Defines where we are standing and locks the ${wa.name} architectural environment.`
        : `Locks exact materials and scale of prop '${wa.name}'.`;
    refLines.push(`- Image ${slot++} (${wa.category[0].toUpperCase()}${wa.category.slice(1)} — ${wa.name}): ${job}`);
  }
  for (let i = 0; i < params.angleCount && slot <= 6; i++) {
    refLines.push(
      `- Image ${slot++} (Hero Product 3D Angle #${i + 2}): Locks accurate side/rear/top 3D contours of the ${brand} product during camera motion.`
    );
  }
  if (refLines.length === 1) {
    refLines.push(
      `- Canonical Subject (${brand}): Render the ${brand} product with optically rigid geometry and clean studio finish.`
    );
  }

  // 2. SEQUENCE
  const takeOrg =
    params.generationMode === 'i2v_loop'
      ? 'Seamless looping single unbroken take (continuous time)'
      : 'Single unbroken continuous take (continuous time, zero unintended jump cuts)';
  const rigidRule = params.includeHeroProduct
    ? `RESTRICTION: The canonical ${brand} hero product stays physically rigid, optically anchored, and stationary while only the camera and studio light move — zero morphing, warping, or label distortion.`
    : 'Maintain strict physical continuity and natural motion discipline with zero warping.';

  const sequenceBlock =
    `SEQUENCE:\n` +
    `${dur}s continuous commercial clip. ${takeOrg}. ${rigidRule} ` +
    `Brand color lock: ${primary} primary, ${accent} accent highlights, grounded against ${darkHex} depth.`;

  // 3. EACH SHOT
  const scene = (params.sceneHeading || params.shotTitle || 'Commercial Studio').trim();
  const camAngle = (params.cameraAngle || 'Eye-level medium hero framing').trim().replace(/\.$/, '');
  const camMove = (params.cameraTrajectory || 'slow studio dolly push-in').trim().replace(/\.$/, '');
  const beat = (params.visualBeat || '').replace(/\s+/g, ' ').trim().replace(/\.$/, '');
  const light = (params.lightingSetup || `calibrated studio key and rim light preserving ${primary} highlights`)
    .trim()
    .replace(/\.$/, '');

  const startFrame = params.includeHeroProduct
    ? `${camAngle} inside ${scene}. Already in frame: the canonical ${brand} hero product rests cleanly anchored in its hero position under ${light}.`
    : `${camAngle} inside ${scene}, illuminated by ${light}.`;

  const actionMotion = beat
    ? `Camera motion (${camMove}) while the hero product stays completely still and unaltered. In chronological order: ${beat.slice(0, 220)}. Specular light glides smoothly across materials.`
    : `Camera motion (${camMove}) while the hero product stays completely still and unaltered; ${primary} and ${accent} specular highlights sweep cleanly across the contour.`;

  const stopCue = params.includeHeroProduct
    ? `Camera decelerates to a steady, optically locked hero composition as key light settles across the ${brand} silhouette and emblem, holding poised for the transition cut.`
    : 'Camera eases smoothly to a composed stopping frame, holding the final visual beat cleanly for the cut.';

  const eachShotBlock =
    `EACH SHOT:\n` +
    `Shot 1 (0.0s–${dur.toFixed(1)}s — ${params.shotTitle}):\n` +
    `- Start Frame: ${startFrame}\n` +
    `- Action & Motion: ${actionMotion}\n` +
    `- Stopping Cue & End Moment: ${stopCue}`;

  // 4. SOUND
  const spoken = (params.dialogue || '').trim();
  const cue = (params.musicCue || (spoken ? 'duck' : 'swell')).toUpperCase();
  const scoreLabel = params.music?.enabled && params.music.title ? `'${params.music.title}'` : 'the background score';
  const tStart = Math.min(0.8, Number((dur * 0.2).toFixed(1)));
  const tEnd = Math.max(tStart + 1.0, Number((dur - 0.6).toFixed(1)));

  const midSound =
    params.voice.voiceMode === 'dedicated_vo'
      ? spoken
        ? `Tactile ambient foley ONLY inside the video track; NO spoken voice or singing (locked single narrator '${params.voice.voiceName}' delivers VO on master bus while ${scoreLabel} ducks smoothly underneath).`
        : `Rich natural ambient texture and tactile foley ONLY; NO spoken voice (open visual breathing beat so ${scoreLabel} swells UP smoothly on the master bus).`
      : spoken
      ? `Locked single narrator '${params.voice.voiceName}' (${params.voice.voiceStyle}) speaks cleanly: "${spoken.slice(0, 180)}", over quiet room tone (${scoreLabel} ducks underneath).`
      : `Pure ambient soundscape and tactile foley with zero speech so ${scoreLabel} swells cleanly.`;

  const soundBlock =
    `SOUND:\n` +
    `- 0.0s–${tStart.toFixed(1)}s (Opening Cue): Crisp studio room tone and subtle tactile material foley draw attention into ${scene.toLowerCase()}.\n` +
    `- ${tStart.toFixed(1)}s–${tEnd.toFixed(1)}s (Voice & Mix — ${cue}): ${midSound}\n` +
    `- ${tEnd.toFixed(1)}s–${dur.toFixed(1)}s (End Moment): Clean quiet tail settling smoothly into the transition cut.`;

  return `${refLines.join('\n')}\n\n${sequenceBlock}\n\n${eachShotBlock}\n\n${soundBlock}`;
}
