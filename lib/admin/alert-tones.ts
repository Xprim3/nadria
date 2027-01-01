export const tones = [
  {
    id: "classic",
    name: "Kitchen bell",
    hz: [880, 1175, 1568],
    step: 0.28,
    ring: 0.22,
    repeats: 1,
    pause: 0,
  },
  {
    id: "double",
    name: "Double doorbell",
    hz: [784, 587],
    step: 0.45,
    ring: 0.54,
    repeats: 2,
    pause: 0.45,
  },
  {
    id: "pulse",
    name: "Service pulse",
    hz: [1200, 1200, 900],
    step: 0.25,
    ring: 0.24,
    repeats: 5,
    pause: 0.42,
  },
  {
    id: "long",
    name: "Extended kitchen call",
    hz: [960, 1440, 960, 1440],
    step: 0.32,
    ring: 0.34,
    repeats: 6,
    pause: 0.56,
  },
] as const;
export type Tone = (typeof tones)[number];
export type AlertKind = "orders" | "reservations";
const key = "adria.admin.alert-tones.v1";
export function toneFor(id: unknown): Tone {
  return tones.find((t) => t.id === id) ?? tones[0];
}
export function duration(t: Tone) {
  return (
    (t.repeats - 1) * (t.hz.length * t.step + t.pause) +
    (t.hz.length - 1) * t.step +
    t.ring
  );
}
export function readTone(kind: AlertKind) {
  try {
    return toneFor(JSON.parse(localStorage.getItem(key) ?? "{}")?.[kind]);
  } catch {
    return tones[0];
  }
}
export function saveTones(data: FormData) {
  localStorage.setItem(
    key,
    JSON.stringify({
      orders: toneFor(data.get("orders")).id,
      reservations: toneFor(data.get("reservations")).id,
    }),
  );
}
