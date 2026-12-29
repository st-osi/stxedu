let audioCtx: AudioContext | null = null;

function ctx(): AudioContext | null {
  if (typeof window === 'undefined') return null;
  try {
    const Ctor = window.AudioContext || (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!Ctor) return null;
    if (!audioCtx) audioCtx = new Ctor();
    if (audioCtx.state === 'suspended') void audioCtx.resume();
    return audioCtx;
  } catch {
    return null;
  }
}

function tone(
  freq: number,
  startOffset: number,
  duration: number,
  type: OscillatorType = 'sine',
  volume = 0.12,
): void {
  const ac = ctx();
  if (!ac) return;
  const start = ac.currentTime + startOffset;
  const osc = ac.createOscillator();
  const gain = ac.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, start);
  gain.gain.setValueAtTime(0.0001, start);
  gain.gain.exponentialRampToValueAtTime(volume, start + 0.015);
  gain.gain.exponentialRampToValueAtTime(0.0001, start + duration);
  osc.connect(gain);
  gain.connect(ac.destination);
  osc.start(start);
  osc.stop(start + duration + 0.02);
}

export function playClick(enabled: boolean): void {
  if (!enabled) return;
  tone(520, 0, 0.06, 'sine', 0.06);
}

export function playKey(enabled: boolean): void {
  if (!enabled) return;
  tone(440, 0, 0.04, 'sine', 0.035);
}

export function playCorrect(enabled: boolean, fluent: boolean): void {
  if (!enabled) return;
  tone(523.25, 0, 0.14, 'triangle', 0.13);
  tone(659.25, 0.07, 0.16, 'triangle', 0.12);
  tone(783.99, 0.14, 0.22, 'triangle', 0.12);
  if (fluent) tone(1046.5, 0.21, 0.24, 'sine', 0.1);
}

export function playRetryCorrect(enabled: boolean): void {
  if (!enabled) return;
  tone(587.33, 0, 0.12, 'triangle', 0.11);
  tone(880, 0.08, 0.2, 'triangle', 0.11);
}

export function playWrong(enabled: boolean): void {
  if (!enabled) return;
  tone(330, 0, 0.16, 'sine', 0.1);
  tone(262, 0.13, 0.24, 'sine', 0.09);
}

export function playCountdownBeep(enabled: boolean, go = false): void {
  if (!enabled) return;
  tone(go ? 880 : 587.33, 0, go ? 0.25 : 0.13, 'triangle', 0.11);
}

export function playComplete(enabled: boolean): void {
  if (!enabled) return;
  const notes = [523.25, 659.25, 783.99, 1046.5];
  notes.forEach((n, i) => tone(n, i * 0.11, i === notes.length - 1 ? 0.45 : 0.18, 'triangle', 0.13));
  tone(783.99, 0.33, 0.4, 'sine', 0.07);
}

export function unlockAudio(): void {
  ctx();
}

export function speakText(text: string): void {
  try {
    if (typeof window === 'undefined' || !('speechSynthesis' in window)) return;
    window.speechSynthesis.cancel();
    const clean = text
      .replace(/□/g, ' blank ')
      .replace(/−/g, ' minus ')
      .replace(/×/g, ' times ')
      .replace(/=/g, ' equals ')
      .replace(/\+/g, ' plus ');
    const utter = new SpeechSynthesisUtterance(clean);
    utter.rate = 0.9;
    utter.pitch = 1.05;
    window.speechSynthesis.speak(utter);
  } catch {
    // Speech is an optional enhancement.
  }
}

export function stopSpeaking(): void {
  try {
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) window.speechSynthesis.cancel();
  } catch {
    // ignore
  }
}
