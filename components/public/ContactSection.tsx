import {
  PublicEyebrow,
  PublicSection,
  PublicSectionContainer,
  PublicSectionHeader,
} from "@/components/public/ui";
import type { PublicSitePayload } from "@/lib/data/public-site";
import { isSafeHttpsUrlForRender } from "@/lib/validate-https-url";

const fallbackAddress = ["Koblenzer Str. 1F", "54293 Trier", "Deutschland"];
const fallbackPhone = "+49 651 966 45 88";
const fallbackTelHref = "tel:+496519664588";
const fallbackEmail = "pizzeria@adriatrier.de";
const fallbackMailtoHref = "mailto:pizzeria@adriatrier.de";

const contactCardClass =
  "rounded-4xl border border-luxury-gold/20 bg-[rgba(255,247,235,0.03)] p-6 shadow-[0_24px_80px_rgba(0,0,0,0.22)] sm:p-8";

export function ContactSection({
  restaurant,
  hoursByDay,
  telHref,
  mailtoHref,
}: {
  restaurant: PublicSitePayload["restaurant"];
  hoursByDay: PublicSitePayload["hoursByDay"];
  telHref: string | null;
  mailtoHref: string | null;
}) {
  const configuredAddressParts = [
    restaurant.address_line,
    [restaurant.postal_code, restaurant.city].filter(Boolean).join(" "),
    restaurant.country,
  ].filter((x) => x && String(x).trim());
  const addressParts =
    configuredAddressParts.length > 1 ? configuredAddressParts : fallbackAddress;
  const line = addressParts.join("\n");
  const mapQuery =
    addressParts.length > 1
      ? addressParts.join(", ")
      : "Pizzeria Adria Trier-Quint, Deutschland";
  const mapSrc = mapEmbedSrc(restaurant.maps_url, mapQuery);
  const phoneText = restaurant.phone?.trim() || fallbackPhone;
  const phoneLink = telHref ?? fallbackTelHref;
  const emailText = restaurant.email?.trim() || fallbackEmail;
  const emailLink = mailtoHref ?? fallbackMailtoHref;
  const hasConfiguredHours = hoursByDay.some((row) => row.line !== "—");
  const displayHours = hasConfiguredHours
    ? hoursByDay
    : [
        { day: 0, label: "Montag", line: "Geschlossen" },
        {
          day: 1,
          label: "Dienstag – Sonntag",
          line: "11:00 – 14:00 und 17:00 – 22:00",
        },
      ];

  return (
    <PublicSection
      id="contact"
      surface="cream"
      className="[scroll-margin-top:calc(var(--site-header-h,5.25rem)+1.35rem)]"
    >
      <PublicSectionContainer>
        <PublicSectionHeader
          className="mb-12"
          eyebrow="Besuche uns"
          eyebrowTone="onDarkSubtle"
          title={
            <>
              Öffnungszeiten &{" "}
              <span className="font-luxury-display text-luxury-gold italic">Standort</span>
            </>
          }
          titleClassName="font-luxury-serif font-normal tracking-tight text-luxury-cream"
          titleInverse
          titleTopClass="mt-3"
          leadOnDark
          description="Besuche unser Restaurant in Trier. Wir sind mit dem Auto oder öffentlichen Verkehrsmitteln gut erreichbar."
        />

        <div className="grid gap-6 lg:grid-cols-[0.86fr_1.14fr] lg:gap-8">
          <div className="grid gap-6">
            <article className={contactCardClass}>
              <PublicEyebrow tone="onDarkSubtle" tracking="tight">
                Öffnungszeiten
              </PublicEyebrow>
              <ul className="mt-6 space-y-0">
                {displayHours.map((row) => (
                  <li
                    key={row.day}
                    className="flex items-center justify-between gap-4 border-t border-luxury-gold/15 py-3 text-sm first:border-t-0 first:pt-0"
                  >
                    <span className="font-medium text-luxury-cream">{row.label}</span>
                    <span className="text-right text-luxury-cream/75">{row.line}</span>
                  </li>
                ))}
              </ul>
            </article>

            <article className={contactCardClass}>
              <PublicEyebrow tone="onDarkSubtle" tracking="tight">
                Kontakt
              </PublicEyebrow>
              <div className="mt-6 space-y-5">
                {line ? (
                  <div>
                    <p className="text-sm font-semibold text-luxury-gold">Adresse</p>
                    <p className="mt-1 whitespace-pre-line leading-relaxed text-luxury-cream/75">
                      {line}
                    </p>
                  </div>
                ) : null}
                <div>
                  <p className="text-sm font-semibold text-luxury-gold">Telefon</p>
                  <a
                    className="mt-1 inline-block font-medium text-luxury-cream underline-offset-4 transition hover:text-luxury-gold hover:underline"
                    href={phoneLink}
                  >
                    {phoneText}
                  </a>
                </div>
                <div>
                  <p className="text-sm font-semibold text-luxury-gold">E-Mail</p>
                  <a
                    className="wrap-break-word mt-1 inline-block font-medium text-luxury-cream underline-offset-4 transition hover:text-luxury-gold hover:underline"
                    href={emailLink}
                  >
                    {emailText}
                  </a>
                </div>
              </div>
            </article>
          </div>

          <div className="min-h-[420px] overflow-hidden rounded-4xl border border-luxury-gold/20 bg-luxury-dark/40 shadow-[0_24px_80px_rgba(0,0,0,0.28)] lg:min-h-full">
            {mapSrc ? (
              <iframe
                title={`${restaurant.name} Standortkarte`}
                className="h-full min-h-[420px] w-full"
                src={mapSrc}
                loading="lazy"
                referrerPolicy="no-referrer-when-downgrade"
                allowFullScreen
              />
            ) : (
              <div className="flex h-full min-h-[420px] flex-col items-center justify-center gap-3 p-6 text-center">
                <p className="text-sm text-luxury-cream/75">
                  Füge in den Einstellungen eine Adresse oder Google-Maps-URL hinzu, damit die Karte hier angezeigt wird.
                </p>
              </div>
            )}
          </div>
        </div>
      </PublicSectionContainer>
    </PublicSection>
  );
}

function mapEmbedSrc(mapsUrl: string | null, address: string) {
  if (isSafeHttpsUrlForRender(mapsUrl)) {
    if (mapsUrl!.includes("google.com/maps/embed")) return mapsUrl;
    if (mapsUrl!.includes("mapbox.com") && mapsUrl!.includes("html")) {
      return mapsUrl;
    }
  }
  if (address) {
    return `https://www.google.com/maps?q=${encodeURIComponent(address)}&output=embed`;
  }
  return null;
}