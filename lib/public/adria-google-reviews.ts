import type { ReviewRow } from "@/lib/data/public-site";

/**
 * Real Google reviews of Pizzeria Adria (Koblenzer Str. 1F, Trier),
 * republished by restaurant-in-der-nähe.de with explicit `source=google`
 * attribution (fetched 2026-12-27). Text is unchanged aside from whitespace
 * normalization. Do not invent or edit quotes.
 *
 * Source page:
 * https://xn--restaurant-in-der-nhe-o2b.de/f/pizzeria-adria-307018/
 */
export const ADRIA_GOOGLE_REVIEW_SOURCE_URL =
  "https://xn--restaurant-in-der-nhe-o2b.de/f/pizzeria-adria-307018/" as const;

/**
 * Prefer active rows from `public.review`. When that table has none, fall back
 * to the verified Google quotes so the homepage carousel can render.
 */
export function resolvePublicReviews(
  dbReviews: readonly ReviewRow[],
): ReviewRow[] {
  const active = dbReviews.filter((review) => review.is_active);
  if (active.length > 0) {
    return active;
  }
  return ADRIA_VERIFIED_GOOGLE_REVIEWS.filter((review) => review.is_active);
}

export const ADRIA_VERIFIED_GOOGLE_REVIEWS: ReviewRow[] = [
  {
    id: "google-sabri-i1407-2026-04-17",
    name: "sabri i1407",
    detail: "Google-Bewertung",
    is_active: true,
    sort_order: 1,
    quote:
      "Einfach nur zu empfehlen wir gehen schon sehr lange dahin 2-3 mal im Jahr immer wenn wir in Trier sind gehen wir dort essen. Einfach ein Restaurant Mit Herz. Essen immer super selbst gemachte Nudeln was für ein Traum! Egal ob Fleisch Pizza egal was Jeder findet was womit man glücklich wird. Mein Motto gutes guter Tag !",
  },
  {
    id: "google-steffen-engler-2026-04-05",
    name: "Steffen Engler",
    detail: "Google-Bewertung",
    is_active: true,
    sort_order: 2,
    quote:
      "Sehr nette Bedienung 😀. Wir haben uns für die Fischplatte für zwei entschieden 👍. Leider war kein Zander mehr vorhanden, aber das wurde uns freundlich mitgeteilt. Vorher gab es, wie es sein sollte 😉 Bruschetta. Die 🐟 Fischplatte war mit Lachs, Garnelen 🍤 und Tintenfisch 🐙 ausreichend belegt 😋. Regionale Weine werden auch gereicht, was wir natürlich probiert haben. Alles in allem können wir das Restaurant mit seinem Chef 👍 sehr empfehlen. PS: Für mich neu: Crema di Limoncello lecker 😋",
  },
  {
    id: "google-ce-haustechnik-2026-03-15",
    name: "CE Haustechnik",
    detail: "Google-Bewertung",
    is_active: true,
    sort_order: 3,
    quote:
      "Sehr leckeres Essen. Grosse Portionen. Egal ob Pizza, schnitzel oder Nudeln es schmeckt alles sehr gut. Als Beilagen sind auch Kroketten möglich. Man fühlt sich hier als gern gesehener Gast. Das Personal ist sehr freundlich.",
  },
  {
    id: "google-martin-w-2025-12-04",
    name: "Martin W.",
    detail: "Google-Bewertung",
    is_active: true,
    sort_order: 4,
    quote:
      "Wir waren kürzlich in der Pizzeria Adria und wurden nicht enttäuscht. Das Ambiente ist angenehm, und der Service war freundlich und schnell. Ich hatte die Pizza Donna (mit Garnelen, Spinat und Thunfisch) und war sehr zufrieden mit der Qualität. Der Teig: Er war perfekt zubereitet – schön fluffig und leicht, mit einem guten, leicht knusprigen Rand. Man merkt, dass hier auf Handwerk geachtet wird. Der Belag: Die Kombination aus Thunfisch, frischem Spinat und Garnelen war sehr gelungen. Die Pizza war gut belegt, ohne dabei überladen zu wirken, und die Zutaten schmeckten frisch und aromatisch. Der Käse: Ein wichtiger Pluspunkt war, dass der Käse nicht übertrieben viel war. Er ergänzte die anderen Beläge ideal und ließ den Geschmack der Meeresfrüchte und des Gemüses zur Geltung kommen. Insgesamt ein sehr guter Besuch. Wer eine qualitativ hochwertige, ausgewogene Pizza mit einem tollen Teig sucht, ist bei Adria richtig. Eine klare Empfehlung!",
  },
  {
    id: "google-thorsten-plorin-2026-08-11",
    name: "Thorsten Plorin",
    detail: "Google-Bewertung",
    is_active: true,
    sort_order: 5,
    quote:
      "Pizza war super, allerdings mit 14,90€ schon etwas teuer wenn man andere im umkreis im Vergleich betrachtet. Personal super freundlich. Plätze draußen durch die Straße nicht so gemütlich da es leider relativ laut ist, ein Lärmschutz aus Glas wäre vielleicht eine coole Sache.",
  },
];
