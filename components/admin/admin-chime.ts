const CHIME_TAIL_MS = 450;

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

/** Default new-order / new-reservation alert. */
export function playAdminChime(): Promise<void> {
  return runTone(880, 0.35, 0.08);
}

/** Short confirmation when enabling sound in the admin UI. */
export async function playAdminConfirmChime(): Promise<void> {
  await runTone(660, 0.12, 0.06);
  await new Promise<void>((r) => window.setTimeout(r, 80));
  await runTone(990, 0.18, 0.07);
}