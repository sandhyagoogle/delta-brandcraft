/**
 * Client-side Studio Video Engine:
 * 1. Renders real animated multi-angle Studio Preview clips on Canvas when no Gemini API key is set yet.
 * 2. Stitches multiple commercial clips (Omni 1.2 Flash MP4s OR Studio Previews) with real crossfade/dip-to-black
 *    transitions + WebAudio mixing + Branded Typography/Logo Outro End-Card.
 * 3. Extracts real PNG/JPEG keyframes at exact timestamps from rendered videos for Step 7 VLM Auditing.
 */

import type {
  AudioMixMode,
  BrandMusicConfig,
  BrandPalette,
  MusicCue,
  StyleGuidelines,
  TransitionStyle,
} from '../types';
import type { StudioPreviewRecipe } from './api';

/**
 * Scans a decoded voiceover AudioBuffer (80 ms RMS windows) to find active speech intervals
 * so background music ducks down precisely while the narrator speaks and swells up smoothly
 * during pauses and clip tails.
 */
function detectSpeechSpans(buf: AudioBuffer): Array<{ start: number; end: number }> {
  const ch = buf.getChannelData(0);
  const sr = buf.sampleRate || 24000;
  const winSamples = Math.max(256, Math.round(sr * 0.08));
  const rawActive: Array<{ start: number; end: number }> = [];
  const threshold = 0.014;

  for (let offset = 0; offset < ch.length; offset += winSamples) {
    const end = Math.min(ch.length, offset + winSamples);
    let sumSq = 0;
    for (let i = offset; i < end; i++) {
      const v = ch[i];
      sumSq += v * v;
    }
    const rms = Math.sqrt(sumSq / Math.max(1, end - offset));
    if (rms >= threshold) {
      rawActive.push({ start: offset / sr, end: end / sr });
    }
  }

  if (rawActive.length === 0) {
    return [{ start: 0, end: buf.duration }];
  }

  // Merge brief natural word pauses (< 0.65s) so music doesn't pump erratically between words
  const merged: Array<{ start: number; end: number }> = [rawActive[0]];
  for (let i = 1; i < rawActive.length; i++) {
    const prev = merged[merged.length - 1];
    const curr = rawActive[i];
    if (curr.start - prev.end <= 0.65) {
      prev.end = curr.end;
    } else {
      merged.push({ ...curr });
    }
  }
  return merged;
}

function pickSupportedRecorderMime(): string {
  const candidates = [
    'video/mp4;codecs=avc1.42E01E,mp4a.40.2',
    'video/mp4;codecs=avc1',
    'video/mp4',
    'video/webm;codecs=vp9,opus',
    'video/webm;codecs=vp8,opus',
    'video/webm',
  ];
  for (const c of candidates) {
    if (typeof MediaRecorder !== 'undefined' && MediaRecorder.isTypeSupported(c)) {
      return c;
    }
  }
  return 'video/webm';
}

function loadImage(url: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error(`Unable to load image asset: ${url}`));
    img.src = url;
  });
}

function hexToRgba(hex: string, alpha: number): string {
  const c = hex.replace('#', '');
  const r = parseInt(c.slice(0, 2), 16) || 200;
  const g = parseInt(c.slice(2, 4), 16) || 164;
  const b = parseInt(c.slice(4, 6), 16) || 93;
  return `rgba(${r}, ${g}, ${b}, ${alpha})`;
}

function easeInOutCubic(t: number): number {
  return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
}

/**
 * Generates a real animated studio commercial preview clip from actual Hero + Multi-Angle reference photos.
 */
export async function renderStudioPreviewClip(
  recipe: StudioPreviewRecipe,
  onProgress?: (pct: number) => void
): Promise<Blob> {
  const width = recipe.aspectRatio === '16:9' ? 960 : 540;
  const height = recipe.aspectRatio === '16:9' ? 540 : 960;
  const fps = 30;
  const durationSec = Math.min(Math.max(recipe.durationSeconds, 3), 8);
  const totalFrames = Math.round(durationSec * fps);

  const urls = [recipe.heroUrl, ...recipe.angleUrls].filter(Boolean);
  const loadedImages = await Promise.all(urls.map((u) => loadImage(u).catch(() => null)));
  const imgs = loadedImages.filter((i): i is HTMLImageElement => i !== null);
  if (imgs.length === 0) {
    throw new Error('No product reference images available to render studio preview.');
  }

  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('Canvas 2D context unavailable.');

  const stream = canvas.captureStream(fps);
  const mimeType = pickSupportedRecorderMime();
  const recorder = new MediaRecorder(stream, { mimeType, videoBitsPerSecond: 3_600_000 });
  const chunks: BlobPart[] = [];
  recorder.ondataavailable = (ev) => {
    if (ev.data && ev.data.size > 0) chunks.push(ev.data);
  };

  const done = new Promise<Blob>((resolve, reject) => {
    recorder.onstop = () => resolve(new Blob(chunks, { type: mimeType.split(';')[0] }));
    recorder.onerror = () => reject(new Error('Studio preview video recorder failed.'));
  });

  recorder.start();

  const camLower = recipe.cameraTrajectory.toLowerCase();
  const isOrbit = camLower.includes('orbit') || camLower.includes('360');
  const isPush = camLower.includes('push') || camLower.includes('dolly') || camLower.includes('zoom');
  const isRise = camLower.includes('pedestal') || camLower.includes('rise') || camLower.includes('crane');
  const isPan = camLower.includes('pan') || camLower.includes('lateral');

  const drawProductFrame = (img: HTMLImageElement, alpha: number, scale: number, dx: number, dy: number) => {
    ctx.save();
    ctx.globalAlpha = alpha;
    const maxW = width * 0.68;
    const maxH = height * 0.68;
    const ratio = Math.min(maxW / img.width, maxH / img.height);
    const drawW = img.width * ratio * scale;
    const drawH = img.height * ratio * scale;
    const x = (width - drawW) / 2 + dx;
    const y = (height - drawH) / 2 + dy;

    // Grounded studio contact shadow
    ctx.save();
    ctx.fillStyle = 'rgba(0,0,0,0.48)';
    ctx.beginPath();
    ctx.ellipse(width / 2 + dx, y + drawH + 10, drawW * 0.36, Math.max(10, drawH * 0.06), 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();

    ctx.drawImage(img, x, y, drawW, drawH);
    ctx.restore();
  };

  const frameDelayMs = Math.round(1000 / fps);
  for (let f = 0; f < totalFrames; f++) {
    const rawT = f / Math.max(1, totalFrames - 1);
    const t = easeInOutCubic(rawT);

    // 1. Studio Obsidian Backdrop + Brand Atmospheric Gradient
    const bgGrad = ctx.createRadialGradient(
      width * (0.35 + t * 0.3),
      height * 0.35,
      width * 0.05,
      width * 0.5,
      height * 0.5,
      Math.max(width, height) * 0.85
    );
    bgGrad.addColorStop(0, hexToRgba(recipe.primaryHex, 0.24));
    bgGrad.addColorStop(0.45, hexToRgba(recipe.secondaryHex, 0.22));
    bgGrad.addColorStop(1, recipe.neutralDarkHex || '#080A0F');
    ctx.fillStyle = recipe.neutralDarkHex || '#080A0F';
    ctx.fillRect(0, 0, width, height);
    ctx.fillStyle = bgGrad;
    ctx.fillRect(0, 0, width, height);

    // 2. Architectural Studio Podium Horizon
    const horizonY = Math.round(height * 0.75 + (isRise ? (t - 0.5) * 28 : 0));
    const podiumGrad = ctx.createLinearGradient(0, horizonY, 0, height);
    podiumGrad.addColorStop(0, 'rgba(255,255,255,0.06)');
    podiumGrad.addColorStop(1, 'rgba(0,0,0,0.85)');
    ctx.fillStyle = podiumGrad;
    ctx.fillRect(0, horizonY, width, height - horizonY);

    ctx.strokeStyle = hexToRgba(recipe.primaryHex, 0.35);
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(width * 0.08, horizonY);
    ctx.lineTo(width * 0.92, horizonY);
    ctx.stroke();

    // 3. Sweeping Cinematic Rim Light Beam
    ctx.save();
    const beamX = -width * 0.3 + rawT * width * 1.6;
    const beamGrad = ctx.createLinearGradient(beamX - 110, 0, beamX + 110, height);
    beamGrad.addColorStop(0, 'rgba(255,255,255,0)');
    beamGrad.addColorStop(0.5, hexToRgba(recipe.accentHex, 0.14));
    beamGrad.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.fillStyle = beamGrad;
    ctx.fillRect(0, 0, width, height);
    ctx.restore();

    // 4. Camera-Only Motion Kinematics on Rigid Product Subject
    let scale = 1.0;
    let dx = 0;
    let dy = -height * 0.03;

    if (isPush) {
      scale = 0.94 + t * 0.18;
    } else if (isRise) {
      scale = 1.02 - t * 0.04;
      dy = -height * 0.03 + (0.5 - t) * 44;
    } else if (isPan) {
      scale = 1.02;
      dx = (t - 0.5) * 64;
    } else {
      scale = 0.97 + Math.sin(rawT * Math.PI) * 0.07;
      dx = Math.sin(rawT * Math.PI * 2) * 18;
    }

    // If Orbit and multiple angle photos exist, smoothly transition across perspectives
    if (isOrbit && imgs.length > 1) {
      const seg = rawT * (imgs.length - 1);
      const idxA = Math.min(imgs.length - 1, Math.floor(seg));
      const idxB = Math.min(imgs.length - 1, idxA + 1);
      const blend = easeInOutCubic(seg - idxA);
      drawProductFrame(imgs[idxA], 1 - blend, scale, dx, dy);
      if (idxB !== idxA) {
        drawProductFrame(imgs[idxB], blend, scale, dx, dy);
      }
    } else {
      const chosenImg = imgs[(recipe.shotIndex - 1) % imgs.length];
      drawProductFrame(chosenImg, 1.0, scale, dx, dy);
    }

    // 5. Subtle Film Vignette
    const vig = ctx.createRadialGradient(
      width / 2,
      height / 2,
      Math.min(width, height) * 0.35,
      width / 2,
      height / 2,
      Math.max(width, height) * 0.72
    );
    vig.addColorStop(0, 'rgba(0,0,0,0)');
    vig.addColorStop(1, 'rgba(0,0,0,0.42)');
    ctx.fillStyle = vig;
    ctx.fillRect(0, 0, width, height);

    if (onProgress && f % 4 === 0) {
      onProgress(Math.round((f / totalFrames) * 100));
    }
    await new Promise((r) => setTimeout(r, frameDelayMs));
  }

  recorder.stop();
  if (onProgress) onProgress(100);
  return done;
}

/**
 * Stitches multiple rendered video clips into a single continuous Master Commercial video
 * with real Crossfade / Dip-to-Black / Cut transitions + WebAudio clip-ambience & single-voice VO mixing
 * + optional Branded Typography & Logo Outro End-Card.
 */
export async function stitchCommercialClips(
  clipUrls: string[],
  options: {
    aspectRatio: '16:9' | '9:16';
    transition: TransitionStyle;
    transitionDurationSec?: number;
    includeEndCard: boolean;
    endCardDurationSec?: number;
    audioMixMode?: AudioMixMode;
    palette: BrandPalette;
    guidelines: StyleGuidelines;
    logoUrl?: string | null;
    clipAudioUrls?: Array<string | null>;
    musicUrl?: string | null;
    musicConfig?: BrandMusicConfig | null;
    clipMusicCues?: Array<{ cue?: MusicCue | null; hasScriptedVoice?: boolean }>;
    onProgress?: (label: string, pct: number) => void;
  }
): Promise<Blob> {
  if (clipUrls.length === 0) {
    throw new Error('At least one rendered clip is required to stitch.');
  }

  const width = options.aspectRatio === '16:9' ? 1280 : 720;
  const height = options.aspectRatio === '16:9' ? 720 : 1280;
  const fps = 30;
  const mixMode: AudioMixMode = options.audioMixMode || 'vo_music_ambience';
  const configuredTransitionSec = Math.min(1.2, Math.max(0.15, options.transitionDurationSec ?? 0.45));
  const configuredEndCardSec = Math.min(5.0, Math.max(1.2, options.endCardDurationSec ?? 2.4));

  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('Canvas 2D context unavailable for stitching.');

  // Optional logo image for end-card
  let logoImg: HTMLImageElement | null = null;
  if (options.includeEndCard && options.logoUrl) {
    logoImg = await loadImage(options.logoUrl).catch(() => null);
  }

  // Ensure webfonts are loaded before drawing branded end-card
  if (document.fonts && document.fonts.ready) {
    await document.fonts.ready;
  }

  // Web Audio bus: mixes single-voice WAV narration + auto-ducking background music + subtle native clip ambience
  const rawAudioUrls = options.clipAudioUrls || [];
  const wantsVo = mixMode !== 'clip_audio_only';
  const wantsClipAudio = mixMode === 'vo_music_ambience' || mixMode === 'vo_plus_ambience' || mixMode === 'clip_audio_only';
  const wantsMusic =
    Boolean(options.musicUrl && options.musicConfig?.enabled !== false) &&
    (mixMode === 'vo_music_ambience' || mixMode === 'vo_and_music' || mixMode === 'vo_plus_ambience');

  const musicCfg = options.musicConfig;
  const openMusicGain = Math.min(0.95, Math.max(0.12, musicCfg?.baseVolume ?? 0.6));
  const swellMusicGain = Math.min(0.98, openMusicGain * 1.15);
  const duckedMusicGain =
    musicCfg?.autoDuck === false
      ? openMusicGain
      : Math.min(openMusicGain - 0.06, Math.max(0.05, musicCfg?.duckedVolume ?? 0.17));
  const duckAttackSec = Math.min(0.9, Math.max(0.08, (musicCfg?.attackMs ?? 260) / 1000));
  const duckReleaseSec = Math.min(1.4, Math.max(0.15, (musicCfg?.releaseMs ?? 520) / 1000));

  let audioCtx: AudioContext | null = null;
  let audioDest: MediaStreamAudioDestinationNode | null = null;
  let musicBuffer: AudioBuffer | null = null;
  let musicSource: AudioBufferSourceNode | null = null;
  let musicGain: GainNode | null = null;
  const decodedAudioBuffers: Array<AudioBuffer | null> = [];

  if (typeof AudioContext !== 'undefined') {
    try {
      audioCtx = new AudioContext();
      if (audioCtx.state === 'suspended') {
        await audioCtx.resume().catch(() => {});
      }
      audioDest = audioCtx.createMediaStreamDestination();

      if (wantsVo) {
        for (let i = 0; i < clipUrls.length; i++) {
          const aUrl = rawAudioUrls[i];
          if (!aUrl) {
            decodedAudioBuffers.push(null);
            continue;
          }
          try {
            const resp = await fetch(aUrl);
            if (!resp.ok) {
              decodedAudioBuffers.push(null);
              continue;
            }
            const arrBuf = await resp.arrayBuffer();
            const decoded = await audioCtx.decodeAudioData(arrBuf);
            decodedAudioBuffers.push(decoded);
          } catch {
            decodedAudioBuffers.push(null);
          }
        }
      }

      if (wantsMusic && options.musicUrl) {
        try {
          const mResp = await fetch(options.musicUrl);
          if (mResp.ok) {
            musicBuffer = await audioCtx.decodeAudioData(await mResp.arrayBuffer());
          }
        } catch {
          musicBuffer = null;
        }
      }
    } catch {
      if (audioCtx) {
        audioCtx.close().catch(() => {});
      }
      audioCtx = null;
      audioDest = null;
    }
  }

  const canvasStream = canvas.captureStream(fps);
  const combinedTracks: MediaStreamTrack[] = [...canvasStream.getVideoTracks()];
  const hasAudioBus = Boolean(audioDest && (decodedAudioBuffers.some(Boolean) || Boolean(musicBuffer) || wantsClipAudio));
  if (audioDest && hasAudioBus) {
    combinedTracks.push(...audioDest.stream.getAudioTracks());
  }
  const outputStream = new MediaStream(combinedTracks);

  const mimeType = pickSupportedRecorderMime();
  const recorder = new MediaRecorder(outputStream, { mimeType, videoBitsPerSecond: 5_000_000 });
  const chunks: BlobPart[] = [];
  recorder.ondataavailable = (e) => {
    if (e.data && e.data.size > 0) chunks.push(e.data);
  };
  const finished = new Promise<Blob>((resolve, reject) => {
    recorder.onstop = () => resolve(new Blob(chunks, { type: mimeType.split(';')[0] }));
    recorder.onerror = () => reject(new Error('Master commercial stitcher failed.'));
  });

  recorder.start();

  // Start continuous looping background score bus with dynamic auto-ducking GainNode
  if (audioCtx && audioDest && musicBuffer) {
    musicSource = audioCtx.createBufferSource();
    musicSource.buffer = musicBuffer;
    musicSource.loop = true;
    musicGain = audioCtx.createGain();
    const t0 = audioCtx.currentTime;
    musicGain.gain.setValueAtTime(0.001, t0);
    musicGain.gain.linearRampToValueAtTime(openMusicGain, t0 + 0.35);
    musicSource.connect(musicGain);
    musicGain.connect(audioDest);
    musicSource.start(t0);
  }

  const rampMusicGain = (target: number, durationSec: number, atTime?: number) => {
    if (!audioCtx || !musicGain) return;
    const t = atTime ?? audioCtx.currentTime;
    musicGain.gain.cancelScheduledValues(t);
    musicGain.gain.setValueAtTime(Math.max(0.001, musicGain.gain.value), t);
    musicGain.gain.linearRampToValueAtTime(Math.max(0.001, target), t + Math.max(0.04, durationSec));
  };

  // Hold last frame snapshot for real crossfade blending
  const prevFrameCanvas = document.createElement('canvas');
  prevFrameCanvas.width = width;
  prevFrameCanvas.height = height;
  const prevCtx = prevFrameCanvas.getContext('2d')!;
  let hasPrevFrame = false;

  const drawVideoCover = (video: HTMLVideoElement, alpha = 1.0) => {
    ctx.save();
    ctx.globalAlpha = alpha;
    const vw = video.videoWidth || width;
    const vh = video.videoHeight || height;
    const scale = Math.max(width / vw, height / vh);
    const dw = vw * scale;
    const dh = vh * scale;
    ctx.drawImage(video, (width - dw) / 2, (height - dh) / 2, dw, dh);
    ctx.restore();
  };

  const totalSteps = clipUrls.length + (options.includeEndCard ? 1 : 0);

  try {
    for (let i = 0; i < clipUrls.length; i++) {
      options.onProgress?.(`Stitching Clip ${i + 1} of ${clipUrls.length}...`, Math.round((i / totalSteps) * 100));

      const video = document.createElement('video');
      video.crossOrigin = 'anonymous';
      video.playsInline = true;
      video.src = clipUrls[i];

      const clipAudioBuf = wantsVo ? decodedAudioBuffers[i] || null : null;

      // Route native clip audio via Web Audio API when enabled (ducked cleanly beneath VO if both play)
      let mediaSource: MediaElementAudioSourceNode | null = null;
      let clipGain: GainNode | null = null;
      if (audioCtx && audioDest && wantsClipAudio) {
        video.muted = false;
        video.volume = 1.0;
        try {
          mediaSource = audioCtx.createMediaElementSource(video);
          clipGain = audioCtx.createGain();
          const targetClipGain = clipAudioBuf ? 0.34 : 0.95;
          const now = audioCtx.currentTime;
          clipGain.gain.setValueAtTime(0.01, now);
          clipGain.gain.linearRampToValueAtTime(targetClipGain, now + 0.14);
          mediaSource.connect(clipGain);
          clipGain.connect(audioDest);
        } catch {
          video.muted = true;
        }
      } else {
        video.muted = true;
      }

      await new Promise<void>((resolve, reject) => {
        video.onloadedmetadata = () => resolve();
        video.onerror = () => reject(new Error(`Unable to decode video clip #${i + 1}`));
      });

      // Trigger synchronized single-voice WAV track + sidechain music ducking envelope for this clip
      const clipCueMeta = options.clipMusicCues?.[i];
      const clipCue = clipCueMeta?.cue || null;
      const hasScriptedVo = Boolean(clipCueMeta?.hasScriptedVoice);

      let activeVoNode: AudioBufferSourceNode | null = null;
      if (audioCtx && audioDest && clipAudioBuf) {
        const clipStartAudio = audioCtx.currentTime;
        activeVoNode = audioCtx.createBufferSource();
        const voGain = audioCtx.createGain();
        voGain.gain.setValueAtTime(1.0, clipStartAudio);
        activeVoNode.buffer = clipAudioBuf;
        activeVoNode.connect(voGain);
        voGain.connect(audioDest);
        activeVoNode.start(clipStartAudio);

        // Real RMS speech-envelope auto-ducking: lowers music smoothly during every spoken phrase,
        // and raises music smoothly during pauses & after narration finishes!
        if (musicGain) {
          const spans = detectSpeechSpans(clipAudioBuf);
          const recoverTarget = clipCue === 'build' || clipCue === 'swell' ? swellMusicGain : openMusicGain;
          musicGain.gain.cancelScheduledValues(clipStartAudio);
          musicGain.gain.setValueAtTime(Math.max(0.001, musicGain.gain.value), clipStartAudio);
          for (const span of spans) {
            const duckAt = clipStartAudio + Math.max(0, span.start - duckAttackSec * 0.35);
            const riseAt = clipStartAudio + span.end;
            musicGain.gain.linearRampToValueAtTime(duckedMusicGain, duckAt + duckAttackSec);
            musicGain.gain.setValueAtTime(duckedMusicGain, Math.max(duckAt + duckAttackSec, riseAt));
            musicGain.gain.linearRampToValueAtTime(recoverTarget, riseAt + duckReleaseSec);
          }
        }
      } else if (audioCtx && musicGain) {
        // No WAV VO on this clip: let the music rise/swell/build/resolve smoothly!
        const clipStartAudio = audioCtx.currentTime;
        if (clipCue === 'swell' || (!hasScriptedVo && clipCue !== 'duck')) {
          rampMusicGain(swellMusicGain, duckReleaseSec, clipStartAudio);
        } else if (clipCue === 'build') {
          const clipDurEst = Number.isFinite(video.duration) && video.duration > 0 ? video.duration : 4.0;
          rampMusicGain(swellMusicGain, Math.max(0.8, clipDurEst * 0.8), clipStartAudio);
        } else if (clipCue === 'duck' || hasScriptedVo) {
          rampMusicGain(duckedMusicGain, duckAttackSec, clipStartAudio);
        } else {
          rampMusicGain(openMusicGain, duckReleaseSec, clipStartAudio);
        }
      }

      await video.play();
      const transitionSec = options.transition === 'cut' ? 0 : configuredTransitionSec;
      const clipStartPerf = performance.now();

      await new Promise<void>((resolve) => {
        const renderTick = () => {
          if (video.ended || video.paused) {
            // Capture final frame for next clip crossfade
            prevCtx.clearRect(0, 0, width, height);
            prevCtx.drawImage(canvas, 0, 0);
            hasPrevFrame = true;
            resolve();
            return;
          }

          const elapsed = (performance.now() - clipStartPerf) / 1000;
          ctx.fillStyle = '#000000';
          ctx.fillRect(0, 0, width, height);

          if (hasPrevFrame && transitionSec > 0 && elapsed < transitionSec) {
            const p = Math.min(1, elapsed / transitionSec);
            if (options.transition === 'crossfade') {
              ctx.drawImage(prevFrameCanvas, 0, 0);
              drawVideoCover(video, easeInOutCubic(p));
            } else if (options.transition === 'dip_black') {
              if (p < 0.5) {
                ctx.save();
                ctx.globalAlpha = 1 - p * 2;
                ctx.drawImage(prevFrameCanvas, 0, 0);
                ctx.restore();
              } else {
                drawVideoCover(video, (p - 0.5) * 2);
              }
            }
          } else {
            drawVideoCover(video, 1.0);
          }
          requestAnimationFrame(renderTick);
        };
        requestAnimationFrame(renderTick);
      });

      if (activeVoNode) {
        try {
          activeVoNode.stop();
        } catch {
          // Already ended naturally
        }
      }
      if (mediaSource) {
        try {
          mediaSource.disconnect();
        } catch {
          // Ignore disconnect errors
        }
      }
      if (clipGain) {
        try {
          clipGain.disconnect();
        } catch {
          // Ignore disconnect errors
        }
      }
      video.pause();
      video.removeAttribute('src');
      video.load();
    }

    // Optional Branded Typography & Logo Outro End-Card
    if (options.includeEndCard) {
      // Swell background music cleanly into the branded end-card, then silky fade-out
      if (audioCtx && musicGain) {
        const outroStart = audioCtx.currentTime;
        const fadeLen = Math.min(0.95, configuredEndCardSec * 0.4);
        musicGain.gain.cancelScheduledValues(outroStart);
        musicGain.gain.setValueAtTime(Math.max(0.001, musicGain.gain.value), outroStart);
        musicGain.gain.linearRampToValueAtTime(swellMusicGain, outroStart + Math.min(0.45, configuredEndCardSec * 0.25));
        musicGain.gain.setValueAtTime(swellMusicGain, outroStart + Math.max(0.2, configuredEndCardSec - fadeLen));
        musicGain.gain.linearRampToValueAtTime(0.001, outroStart + configuredEndCardSec);
      }
      options.onProgress?.('Rendering Branded End-Card...', Math.round(((totalSteps - 0.5) / totalSteps) * 100));
      const endFrames = Math.round(configuredEndCardSec * fps);
      const frameMs = Math.round(1000 / fps);
      const darkBg = options.palette.neutralDarkHex || '#0B0E14';
      const lightFg = options.palette.neutralLightHex || '#F7F4EE';
      const primary = options.palette.primaryHex || '#C8A45D';
      const accent = options.palette.accentHex || '#F59E0B';
      const displayFont = options.palette.primaryFont || 'Playfair Display';
      const bodyFont = options.palette.secondaryFont || 'Inter';

      for (let f = 0; f < endFrames; f++) {
        const t = f / Math.max(1, endFrames - 1);
        const fadeIn = Math.min(1, t / 0.25);

        ctx.fillStyle = darkBg;
        ctx.fillRect(0, 0, width, height);

        if (hasPrevFrame && fadeIn < 1) {
          ctx.save();
          ctx.globalAlpha = 1 - easeInOutCubic(fadeIn);
          ctx.drawImage(prevFrameCanvas, 0, 0);
          ctx.restore();
        }

        // Subtle radial glow
        const glow = ctx.createRadialGradient(width / 2, height / 2, 20, width / 2, height / 2, width * 0.55);
        glow.addColorStop(0, hexToRgba(primary, 0.16 * fadeIn));
        glow.addColorStop(1, 'rgba(0,0,0,0)');
        ctx.fillStyle = glow;
        ctx.fillRect(0, 0, width, height);

        ctx.save();
        ctx.globalAlpha = easeInOutCubic(fadeIn);
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';

        let centerY = height * 0.48;
        if (logoImg) {
          const lh = Math.round(height * 0.14);
          const lw = Math.round((logoImg.width / Math.max(1, logoImg.height)) * lh);
          ctx.drawImage(logoImg, (width - lw) / 2, centerY - lh - 36, lw, lh);
          centerY += 36;
        }

        // Brand Name in Primary Display Font
        const titleSize = Math.round(width * 0.052);
        ctx.font = `600 ${titleSize}px "${displayFont}", serif`;
        ctx.fillStyle = lightFg;
        ctx.fillText(options.guidelines.brandName || 'BRANDCRAFT', width / 2, centerY);

        // Animated Brand Rule Line
        const ruleW = Math.round(width * 0.14 * easeInOutCubic(Math.min(1, t / 0.45)));
        ctx.fillStyle = primary;
        ctx.fillRect(width / 2 - ruleW / 2, centerY + titleSize * 0.65, ruleW, 2);

        // Tagline in Secondary Body Font
        const tagSize = Math.round(width * 0.02);
        ctx.font = `500 ${tagSize}px "${bodyFont}", sans-serif`;
        ctx.fillStyle = accent;
        ctx.fillText((options.guidelines.tagline || '').toUpperCase(), width / 2, centerY + titleSize * 1.15);

        ctx.restore();
        await new Promise((r) => setTimeout(r, frameMs));
      }
    }
  } finally {
    if (musicSource) {
      try {
        musicSource.stop();
        musicSource.disconnect();
      } catch {
        // Ignore already stopped
      }
    }
    if (musicGain) {
      try {
        musicGain.disconnect();
      } catch {
        // Ignore disconnect
      }
    }
    recorder.stop();
    if (audioCtx) {
      audioCtx.close().catch(() => {});
    }
  }

  options.onProgress?.('Finalizing Master Commercial...', 100);
  return finished;
}

/**
 * Extracts REAL PNG/JPEG keyframes at exact evenly-spaced timestamps from a rendered video URL
 * so Step 7's VLM Compliance Audit inspects genuine rendered pixels (never faked).
 */
export async function extractKeyframesFromVideo(
  videoUrl: string,
  shotId: string,
  shotTitle: string,
  count = 4
): Promise<Array<{ shotId: string; shotTitle: string; timestampSeconds: number; dataUrl: string }>> {
  const video = document.createElement('video');
  video.crossOrigin = 'anonymous';
  video.muted = true;
  video.playsInline = true;
  video.preload = 'auto';
  video.src = videoUrl;

  await new Promise<void>((resolve, reject) => {
    video.onloadedmetadata = () => resolve();
    video.onerror = () => reject(new Error(`Unable to load video for frame extraction: ${shotTitle}`));
  });

  // Handle WebM streams where duration can be Infinity until seeked
  let duration = video.duration;
  if (!Number.isFinite(duration) || duration <= 0) {
    video.currentTime = 1e6;
    await new Promise<void>((resolve) => {
      const done = () => resolve();
      video.onseeked = done;
      setTimeout(done, 400);
    });
    duration = Number.isFinite(video.duration) && video.duration > 0 ? video.duration : 4.0;
    video.currentTime = 0;
  }

  const targetW = 640;
  const aspect = (video.videoHeight || 360) / Math.max(1, video.videoWidth || 640);
  const targetH = Math.max(180, Math.round(targetW * aspect));
  const canvas = document.createElement('canvas');
  canvas.width = targetW;
  canvas.height = targetH;
  const ctx = canvas.getContext('2d')!;

  const frames: Array<{ shotId: string; shotTitle: string; timestampSeconds: number; dataUrl: string }> = [];
  const fractions = count === 4 ? [0.12, 0.38, 0.64, 0.88] : Array.from({ length: count }, (_, i) => (i + 0.5) / count);

  for (const frac of fractions) {
    const ts = Math.max(0.05, Math.min(duration - 0.05, duration * frac));
    await new Promise<void>((resolve) => {
      let settled = false;
      const onSeeked = () => {
        if (settled) return;
        settled = true;
        resolve();
      };
      video.onseeked = onSeeked;
      video.currentTime = ts;
      setTimeout(onSeeked, 800);
    });
    ctx.drawImage(video, 0, 0, targetW, targetH);
    const dataUrl = canvas.toDataURL('image/jpeg', 0.88);
    frames.push({
      shotId,
      shotTitle,
      timestampSeconds: Number(ts.toFixed(2)),
      dataUrl,
    });
  }

  video.removeAttribute('src');
  video.load();
  return frames;
}
