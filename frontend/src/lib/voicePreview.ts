/**
 * Clean dual-mode voice audition helper:
 * - Plays synthesized Gemini 3.8 Flash TTS WAV URLs when Live Mode is active.
 * - Falls back smoothly to browser Web SpeechSynthesis tuned to the selected persona in Preview Mode.
 */

let activeAudioEl: HTMLAudioElement | null = null;

export function stopVoiceAudition(): void {
  if (activeAudioEl) {
    activeAudioEl.pause();
    activeAudioEl.currentTime = 0;
    activeAudioEl = null;
  }
  if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
    window.speechSynthesis.cancel();
  }
}

export function playAudioUrl(url: string, onEnd?: () => void): void {
  stopVoiceAudition();
  const audio = new Audio(url);
  activeAudioEl = audio;
  audio.onended = () => {
    if (activeAudioEl === audio) activeAudioEl = null;
    onEnd?.();
  };
  audio.onerror = () => {
    if (activeAudioEl === audio) activeAudioEl = null;
    onEnd?.();
  };
  audio.play().catch(() => {
    if (activeAudioEl === audio) activeAudioEl = null;
    onEnd?.();
  });
}

export function speakBrowserVoicePreview(
  text: string,
  profile: { genderHint?: 'female' | 'male'; speechRate?: number; speechPitch?: number },
  onEnd?: () => void
): void {
  stopVoiceAudition();
  if (typeof window === 'undefined' || !('speechSynthesis' in window)) {
    onEnd?.();
    return;
  }

  const utterance = new SpeechSynthesisUtterance(text);
  utterance.rate = profile.speechRate ?? 0.96;
  utterance.pitch = profile.speechPitch ?? 1.0;

  const voices = window.speechSynthesis.getVoices();
  if (voices.length > 0) {
    const enVoices = voices.filter((v) => v.lang.toLowerCase().startsWith('en'));
    const pool = enVoices.length > 0 ? enVoices : voices;

    const femaleNames = ['samantha', 'karen', 'moira', 'victoria', 'serena', 'ava', 'allison', 'google us english', 'zira'];
    const maleNames = ['daniel', 'alex', 'oliver', 'aaron', 'arthur', 'fred', 'david', 'google uk english male'];
    const targets = profile.genderHint === 'male' ? maleNames : femaleNames;

    const match = pool.find((v) => targets.some((t) => v.name.toLowerCase().includes(t)));
    if (match) {
      utterance.voice = match;
    } else if (pool[0]) {
      utterance.voice = pool[0];
    }
  }

  utterance.onend = () => onEnd?.();
  utterance.onerror = () => onEnd?.();
  window.speechSynthesis.speak(utterance);
}
