const CHIME_TAIL_MS = 400;

async function runTone(
  frequency: number,
  durationSec: number,
  gainPeak: number,
): Promise<void> {
  let ctx: AudioContext | null = null;
  try {
    ctx = new AudioContext();
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = "sine";
    osc.frequency.value = frequency;
    gain.gain.value = gainPeak;
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start();
    gain.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + durationSec);
    osc.stop(ctx.currentTime + durationSec + 0.05);
    await new Promise<void>((resolve) => {
      window.setTimeout(() => resolve(), CHIME_TAIL_MS);
    });
  } catch {
    // Audio unavailable
  } finally {
    if (ctx) {
      try {
        await ctx.close();
      } catch {
        // ignore
      }
    }
  }
}

/** Gentle two-note chime when order status changes (customer opt-in). */
export async function playTrackingStatusChime(): Promise<void> {
  await runTone(523.25, 0.14, 0.05);
  await new Promise<void>((r) => window.setTimeout(r, 70));
  await runTone(659.25, 0.22, 0.06);
}