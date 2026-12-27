import { BRAND_LOGO_SRC } from "@/lib/brand-logo";
import Link from "next/link";
import type { PublicSitePayload } from "@/lib/data/public-site";
import { isSafeHttpsUrlForRender } from "@/lib/validate-https-url";
import { OpenReservationModalLink } from "@/components/public/OpenReservationModalLink";
import { luxuryWrapClass } from "@/components/public/luxury/styles";

const fallbackAddress = ["Koblenzer Str. 1F", "54293 Trier", "Deutschland"];
const fallbackPhone = "+49 651 966 45 88";
const fallbackEmail = "pizzeria@adriatrier.de";

const FALLBACK_HOURS = [
  { label: "Montag", value: "Geschlossen" },
  { label: "Dienstag bis Sonntag", value: "11:00 bis 14:00 und 17:00 bis 22:00" },
] as const;

export function SiteFooter({
  restaurant,
  telHref,
  mailtoHref,
}: {
  restaurant: PublicSitePayload["restaurant"];
  telHref: string | null;
  mailtoHref: string | null;
}) {
  const footerNav = [
    { href: "#about", label: "Über uns" },
    { href: "#teller", label: "Teller" },
    { href: "#reviews", label: "Bewertungen" },
    { href: "#contact", label: "Kontakt" },
  ] as const;
  const addressParts = [
    restaurant.address_line,
    [restaurant.postal_code, restaurant.city].filter(Boolean).join(" "),
    restaurant.country,
  ].filter((x) => x && String(x).trim());
  const addressLines =
    addressParts.length > 1 ? addressParts : fallbackAddress;
  const phone = restaurant.phone?.trim() || fallbackPhone;
  const email = restaurant.email?.trim() || fallbackEmail;
  const brandName = restaurant.name?.trim() || "Pizzeria Adria";
  const footerDescription =
    restaurant.story
      ?.split(/\n+/)
      .map((line) => line.trim())
      .find(Boolean) ||
    "Authentische italienische Küche, herzliche Gastfreundschaft und entspannte Abende in Trier-Quint.";
  const socialLinks = [
    isSafeHttpsUrlForRender(restaurant.social_instagram)
      ? { href: restaurant.social_instagram!, label: "Instagram" }
      : null,
    isSafeHttpsUrlForRender(restaurant.social_facebook)
      ? { href: restaurant.social_facebook!, label: "Facebook" }
      : null,
  ].filter((link): link is { href: string; label: string } => Boolean(link));

  return (
    <footer
      id="footer"
      className="relative mt-16 overflow-hidden border-t border-luxury-gold/20 bg-public-dark-surface text-luxury-cream sm:mt-24"
    >
      <div
        className="pointer-events-none select-none overflow-hidden pt-12 text-center font-luxury-serif text-[clamp(6rem,24vw,24rem)] leading-[0.9] tracking-[0.08em] text-luxury-gold-fill opacity-90 pl-[0.08em] [mask-image:linear-gradient(180deg,#000_0%,#000_22%,rgba(0,0,0,0.06)_100%)]"
        aria-hidden
      >
        ADRIA
      </div>
      <div className={`${luxuryWrapClass} relative pb-8`}>
        <div className="grid gap-10 pt-4 sm:grid-cols-2 lg:grid-cols-4 lg:gap-12">
          <div>
            <div className="mb-5 flex h-[7.5rem] w-[7.5rem] items-center justify-center overflow-hidden rounded-full border border-luxury-gold/35 bg-luxury-dark/80 p-3 shadow-[0_12px_40px_rgba(0,0,0,0.35)]">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={BRAND_LOGO_SRC}
                alt=""
                width={120}
                height={120}
                className="h-full w-full object-contain"
                decoding="async"
              />
            </div>
            <p className="font-luxury-serif text-lg text-luxury-cream">{brandName}</p>
            <p className="mt-2 max-w-xs font-luxury-sans text-[0.95rem] leading-relaxed text-luxury-cream/75">
              {footerDescription}
            </p>
            {socialLinks.length > 0 ? (
              <div className="mt-6 flex flex-wrap gap-3">
                {socialLinks.map((link) => (
                  <a
                    key={link.href}
                    href={link.href}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="rounded-full border border-luxury-gold/30 px-4 py-2 font-luxury-sans text-sm text-luxury-cream/85 transition hover:border-luxury-gold hover:text-luxury-gold"
                  >
                    {link.label}
                  </a>
                ))}
              </div>
            ) : null}
          </div>

          <nav aria-label="Footer navigation">
            <h3 className="font-luxury-sans text-[0.74rem] font-medium tracking-[0.24em] text-luxury-gold uppercase">
              Entdecken
            </h3>
            <ul className="mt-5 grid gap-2.5 font-luxury-sans text-[0.95rem] text-luxury-cream/75">
              {footerNav.map((item) => (
                <li key={item.href}>
                  <Link href={item.href} className="transition hover:text-luxury-gold">
                    {item.label}
                  </Link>
                </li>
              ))}
            </ul>
          </nav>

          <div>
            <h3 className="font-luxury-sans text-[0.74rem] font-medium tracking-[0.24em] text-luxury-gold uppercase">
              Öffnungszeiten
            </h3>
            <dl className="mt-5 grid grid-cols-[auto_1fr] gap-x-5 gap-y-2 font-luxury-sans text-[0.95rem] text-luxury-cream/75">
              {FALLBACK_HOURS.map((row) => (
                <div key={row.label} className="contents">
                  <dt>{row.label}</dt>
                  <dd className="text-right">{row.value}</dd>
                </div>
              ))}
            </dl>
          </div>

          <div>
            <h3 className="font-luxury-sans text-[0.74rem] font-medium tracking-[0.24em] text-luxury-gold uppercase">
              Kontakt
            </h3>
            <div className="mt-5 space-y-2 font-luxury-sans text-[0.95rem] leading-relaxed text-luxury-cream/75">
              {addressLines.map((line) => (
                <p key={line}>{line}</p>
              ))}
              <p>
                <a href={telHref ?? "tel:+496519664588"} className="transition hover:text-luxury-gold">
                  {phone}
                </a>
              </p>
              <p>
                <a
                  href={mailtoHref ?? "mailto:pizzeria@adriatrier.de"}
                  className="wrap-break-word transition hover:text-luxury-gold"
                >
                  {email}
                </a>
              </p>
              <p>
                <OpenReservationModalLink className="transition hover:text-luxury-gold">
                  Tisch reservieren
                </OpenReservationModalLink>
              </p>
              <p>
                <Link href="/bestellen" className="transition hover:text-luxury-gold">
                  Online bestellen
                </Link>
              </p>
            </div>
          </div>
        </div>

        <div className="mt-12 flex flex-col gap-4 border-t border-luxury-gold/20 pt-6 font-luxury-sans text-[0.85rem] text-luxury-cream/50 sm:flex-row sm:items-center sm:justify-between">
          <p>
            © {new Date().getFullYear()} {brandName}. Alle Rechte vorbehalten.
          </p>
          <nav className="flex flex-wrap gap-x-5 gap-y-2" aria-label="Legal">
            <Link className="transition hover:text-luxury-cream" href="/imprint">
              Impressum
            </Link>
            <Link className="transition hover:text-luxury-cream" href="/privacy">
              Datenschutz
            </Link>
            <Link className="transition hover:text-luxury-cream" href="/agb">
              AGB
            </Link>
          </nav>
        </div>
      </div>
    </footer>
  );
}