const CONFIRM_TAIL_MS = 600;
const KITCHEN_CHIME_TAIL_MS = 3200;

const KITCHEN_NOTES_HZ = [880, 1175, 1568] as const;

async function withAudioContext(
  run: (ctx: AudioContext, destination: AudioNode) => Promise<void>,
): Promise<void> {
  let ctx: AudioContext | null = null;
  try {
    ctx = new AudioContext();
    if (ctx.state === "suspended") {
      await ctx.resume();
    }
    const compressor = ctx.createDynamicsCompressor();
    compressor.threshold.value = -12;
    compressor.knee.value = 18;
    compressor.ratio.value = 8;
    compressor.attack.value = 0.003;
    compressor.release.value = 0.12;
    compressor.connect(ctx.destination);
    await run(ctx, compressor);
    await new Promise<void>((resolve) => {
      window.setTimeout(resolve, 80);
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

function scheduleKitchenBellStrike(
  ctx: AudioContext,
  destination: AudioNode,
  startAt: number,
  frequency: number,
  peakGain: number,
  durationSec: number,
): void {
  const sine = ctx.createOscillator();
  sine.type = "sine";
  sine.frequency.value = frequency;

  const triangle = ctx.createOscillator();
  triangle.type = "triangle";
  triangle.frequency.value = frequency * 1.002;

  const strikeGain = ctx.createGain();
  strikeGain.gain.setValueAtTime(0.0001, startAt);
  strikeGain.gain.exponentialRampToValueAtTime(peakGain, startAt + 0.012);
  strikeGain.gain.exponentialRampToValueAtTime(0.0001, startAt + durationSec);

  sine.connect(strikeGain);
  triangle.connect(strikeGain);
  strikeGain.connect(destination);

  sine.start(startAt);
  triangle.start(startAt);
  sine.stop(startAt + durationSec + 0.04);
  triangle.stop(startAt + durationSec + 0.04);
}

function playKitchenBellSequence(
  ctx: AudioContext,
  destination: AudioNode,
  sequenceStart: number,
  peakGain: number,
): void {
  let t = sequenceStart;
  const noteDuration = 0.22;
  const noteGap = 0.06;
  for (const hz of KITCHEN_NOTES_HZ) {
    scheduleKitchenBellStrike(ctx, destination, t, hz, peakGain, noteDuration);
    t += noteDuration + noteGap;
  }
}

/** Loud kitchen service bell for new pending orders. */
export async function playAdminChime(): Promise<void> {
  await withAudioContext(async (ctx, destination) => {
    const now = ctx.currentTime + 0.02;
    const peakGain = 0.82;
    playKitchenBellSequence(ctx, destination, now, peakGain);
    playKitchenBellSequence(ctx, destination, now + 1.05, peakGain * 0.92);
    await new Promise<void>((resolve) => {
      window.setTimeout(resolve, KITCHEN_CHIME_TAIL_MS);
    });
  });
}

/** Clear two-tone confirmation when enabling sound in the admin UI. */
export async function playAdminConfirmChime(): Promise<void> {
  await withAudioContext(async (ctx, destination) => {
    const peakGain = 0.55;
    const playConfirmStrike = (frequency: number, startAt: number, durationSec: number) => {
      scheduleKitchenBellStrike(ctx, destination, startAt, frequency, peakGain, durationSec);
    };
    const t0 = ctx.currentTime + 0.02;
    playConfirmStrike(740, t0, 0.16);
    playConfirmStrike(988, t0 + 0.2, 0.22);
    playConfirmStrike(1175, t0 + 0.48, 0.28);
    await new Promise<void>((resolve) => {
      window.setTimeout(resolve, CONFIRM_TAIL_MS);
    });
  });
}