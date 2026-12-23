/**
 * Lightweight Web Audio synthesizer for Red Power gaming intro & confirmation cues.
 * Fails silently if the browser autoplay policy blocks sound prior to user gesture.
 */
export function playGamingIntroSound(): void {
  if (typeof window === 'undefined') return;
  try {
    const activation = (navigator as Navigator & { userActivation?: { hasBeenActive?: boolean } })
      .userActivation;
    if (activation && !activation.hasBeenActive) return;

    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return;

    const ctx = new AudioCtx();
    if (ctx.state === 'suspended') {
      void ctx.close().catch(() => {});
      return;
    }

    const now = ctx.currentTime;

    // Deep sub-bass power rise
    const subOsc = ctx.createOscillator();
    const subGain = ctx.createGain();
    subOsc.type = 'sawtooth';
    subOsc.frequency.setValueAtTime(58, now);
    subOsc.frequency.exponentialRampToValueAtTime(145, now + 0.55);
    subOsc.frequency.exponentialRampToValueAtTime(48, now + 0.95);

    const lowpass = ctx.createBiquadFilter();
    lowpass.type = 'lowpass';
    lowpass.frequency.setValueAtTime(220, now);
    lowpass.frequency.exponentialRampToValueAtTime(1100, now + 0.5);
    lowpass.frequency.exponentialRampToValueAtTime(180, now + 0.95);

    subGain.gain.setValueAtTime(0.001, now);
    subGain.gain.linearRampToValueAtTime(0.09, now + 0.25);
    subGain.gain.exponentialRampToValueAtTime(0.0008, now + 0.98);

    subOsc.connect(lowpass);
    lowpass.connect(subGain);
    subGain.connect(ctx.destination);

    // Metallic slash harmonic ping at split moment
    const pingOsc = ctx.createOscillator();
    const pingGain = ctx.createGain();
    pingOsc.type = 'triangle';
    pingOsc.frequency.setValueAtTime(520, now + 0.55);
    pingOsc.frequency.exponentialRampToValueAtTime(880, now + 0.72);
    pingGain.gain.setValueAtTime(0.0001, now + 0.55);
    pingGain.gain.linearRampToValueAtTime(0.06, now + 0.6);
    pingGain.gain.exponentialRampToValueAtTime(0.0005, now + 1.05);

    pingOsc.connect(pingGain);
    pingGain.connect(ctx.destination);

    subOsc.start(now);
    subOsc.stop(now + 1.02);
    pingOsc.start(now + 0.55);
    pingOsc.stop(now + 1.08);

    window.setTimeout(() => {
      void ctx.close().catch(() => {});
    }, 1300);
  } catch {
    // Autoplay or AudioContext unavailable — silent fallback.
  }
}

export function playConfirmChime(): void {
  if (typeof window === 'undefined') return;
  try {
    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return;

    const ctx = new AudioCtx();
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(587.33, now);
    osc.frequency.setValueAtTime(880, now + 0.09);

    gain.gain.setValueAtTime(0.001, now);
    gain.gain.linearRampToValueAtTime(0.055, now + 0.03);
    gain.gain.exponentialRampToValueAtTime(0.0006, now + 0.34);

    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.36);

    window.setTimeout(() => {
      void ctx.close().catch(() => {});
    }, 500);
  } catch {
    // Silent fallback.
  }
}
