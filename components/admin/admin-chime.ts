import {
  readTone,
  duration,
  type Tone,
  type AlertKind,
} from "@/lib/admin/alert-tones";
const CONFIRM_TAIL_MS = 420;

const AUDIO_RESUME_TIMEOUT_MS = 500;

let sharedAudioContext: AudioContext | null = null;
let sharedCompressor: DynamicsCompressorNode | null = null;

function wireCompressor(ctx: AudioContext): DynamicsCompressorNode {
  const compressor = ctx.createDynamicsCompressor();
  compressor.threshold.value = -12;
  compressor.knee.value = 18;
  compressor.ratio.value = 8;
  compressor.attack.value = 0.003;
  compressor.release.value = 0.12;
  compressor.connect(ctx.destination);
  return compressor;
}

async function resumeAudioContextWithTimeout(ctx: AudioContext): Promise<void> {
  if (ctx.state !== "suspended") {
    return;
  }
  try {
    await Promise.race([
      ctx.resume(),
      new Promise<void>((resolve) => {
        window.setTimeout(resolve, AUDIO_RESUME_TIMEOUT_MS);
      }),
    ]);
  } catch {
    // Audio resume denied or unavailable
  }
}

async function ensureSharedAudioContext(): Promise<{
  ctx: AudioContext;
  destination: DynamicsCompressorNode;
} | null> {
  try {
    if (
      !sharedAudioContext ||
      sharedAudioContext.state === "closed" ||
      !sharedCompressor
    ) {
      sharedAudioContext = new AudioContext();
      sharedCompressor = wireCompressor(sharedAudioContext);
    }
    await resumeAudioContextWithTimeout(sharedAudioContext);
    return { ctx: sharedAudioContext, destination: sharedCompressor };
  } catch {
    return null;
  }
}

async function withSharedAudioContext(
  run: (ctx: AudioContext, destination: AudioNode) => Promise<void>,
): Promise<void> {
  const audio = await ensureSharedAudioContext();
  if (!audio) {
    return;
  }
  try {
    await run(audio.ctx, audio.destination);
    await new Promise<void>((resolve) => {
      window.setTimeout(resolve, 80);
    });
  } catch {
    // Audio unavailable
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

// Each channel owns its output so stopping a preview never silences a live alert.
const outputs = new Map<AlertKind | "preview", GainNode>();
export async function playTone(
  t: Tone,
  channel: AlertKind | "preview",
  signal?: AbortSignal,
) {
  const audio = await ensureSharedAudioContext();
  if (!audio || audio.ctx.state !== "running" || signal?.aborted) return false;
  const { ctx, destination } = audio;
  outputs.get(channel)?.disconnect();
  const output = ctx.createGain();
  output.connect(destination);
  outputs.set(channel, output);
  function stop() {
    output.disconnect();
    if (outputs.get(channel) === output) outputs.delete(channel);
    signal?.removeEventListener("abort", stop);
    window.clearTimeout(timer);
  }
  const timer = window.setTimeout(stop, (duration(t) + 0.1) * 1000);
  signal?.addEventListener("abort", stop, { once: true });
  const start = ctx.currentTime + 0.02;
  for (let r = 0; r < t.repeats; r++) {
    const offset = r * (t.hz.length * t.step + t.pause);
    t.hz.forEach((hz, i) =>
      scheduleKitchenBellStrike(
        ctx,
        output,
        start + offset + i * t.step,
        hz,
        0.82,
        t.ring,
      ),
    );
  }
  return true;
}
const live = new Map<AlertKind, AbortController>();
export function stopAdminChime(kind: AlertKind) {
  live.get(kind)?.abort();
  live.delete(kind);
}
export async function playAdminChime(kind: AlertKind = "orders") {
  try {
    stopAdminChime(kind);
    const controller = new AbortController();
    live.set(kind, controller);
    await playTone(readTone(kind), kind, controller.signal);
  } catch {
    /* Alerts remain visible when audio is unavailable. */
  }
}

/** Single confirmation strike when enabling POS alerts. */
export async function playAdminConfirmChime(): Promise<void> {
  await withSharedAudioContext(async (ctx, destination) => {
    const peakGain = 0.62;
    const t0 = ctx.currentTime + 0.02;
    scheduleKitchenBellStrike(ctx, destination, t0, 988, peakGain, 0.32);
    await new Promise<void>((resolve) => {
      window.setTimeout(resolve, CONFIRM_TAIL_MS);
    });
  });
}
