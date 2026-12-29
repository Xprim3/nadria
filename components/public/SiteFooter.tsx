import { ShareButton } from "./ShareButton";
import Link from "next/link";
import type { PublicSitePayload } from "@/lib/data/public-site";
import { luxuryWrapClass } from "@/components/public/luxury/styles";

const fallbackAddressLine = "Koblenzer Str. 1F, 54293 Trier, Deutschland";
const fallbackPhone = "0651 / 9664588";
const fallbackEmail = "pizzeria@adriatrier.de";
const footerTagline = "Italienische Küche seit 2008";
const footerDescription =
  "Authentische italienische Küche, herzliche Gastfreundschaft und entspannte Abende in Trier-Quint.";

const footerNav = [
  { href: "#about", label: "Über uns" },
  { href: "#teller", label: "Galerie" },
  { href: "#reviews", label: "Bewertungen" },
  { href: "#contact", label: "Kontakt" },
] as const;

function formatFooterAddress(restaurant: PublicSitePayload["restaurant"]) {
  const street = restaurant.address_line?.trim();
  if (!street) {
    return fallbackAddressLine;
  }
  const cityLine = [restaurant.postal_code?.trim(), restaurant.city?.trim()]
    .filter(Boolean)
    .join(" ");
  const country = restaurant.country?.trim();
  return [street, cityLine, country].filter(Boolean).join(", ");
}

function formatFooterPhone(phone: string) {
  const compact = phone.replace(/[^\d+]/g, "");
  if (compact === "06519664588" || compact === "+496519664588") {
    return "0651 / 9664588";
  }
  return phone;
}

export function SiteFooter({
  restaurant,
  telHref,
  mailtoHref,
}: {
  restaurant: PublicSitePayload["restaurant"];
  telHref: string | null;
  mailtoHref: string | null;
}) {
  const brandName = restaurant.name?.trim() || "Pizzeria Adria";
  const addressLine = formatFooterAddress(restaurant);
  const phoneRaw = restaurant.phone?.trim() || fallbackPhone;
  const phone = formatFooterPhone(phoneRaw);
  const email = restaurant.email?.trim() || fallbackEmail;

  return (
    <footer
      id="footer"
      className="relative overflow-hidden bg-public-dark-surface text-luxury-cream"
    >
      <div className={`${luxuryWrapClass} relative py-16 sm:py-20`}>
        <div className="grid gap-12 sm:grid-cols-2 sm:items-start sm:gap-x-10 lg:grid-cols-3 lg:gap-x-16">
          <div className="min-w-0 lg:max-w-sm">
            <p className="font-luxury-serif text-[clamp(1.85rem,3vw,2.35rem)] leading-tight font-normal tracking-tight text-luxury-gold">
              {brandName}
            </p>
            <p className="mt-3 font-luxury-sans text-[0.68rem] font-medium tracking-[0.28em] text-luxury-gold uppercase sm:text-[0.72rem]">
              {footerTagline}
            </p>
            <p className="mt-5 max-w-md font-luxury-sans text-[0.95rem] leading-relaxed text-luxury-cream/80">
              {footerDescription}
            </p>
          </div>

          <nav aria-label="Footer navigation" className="min-w-0">
            <h3 className="font-luxury-sans text-[0.72rem] font-medium tracking-[0.26em] text-luxury-gold uppercase">
              Entdecken
            </h3>
            <ul className="mt-5 grid gap-3 font-luxury-sans text-[0.95rem] text-luxury-cream/85">
              {footerNav.map((item) => (
                <li key={item.href}>
                  <Link href={item.href} className="transition hover:text-luxury-gold">
                    {item.label}
                  </Link>
                </li>
              ))}
              <li><ShareButton /></li>
            </ul>
          </nav>

          <div className="min-w-0 sm:col-span-2 lg:col-span-1">
            <h3 className="font-luxury-sans text-[0.72rem] font-medium tracking-[0.26em] text-luxury-gold uppercase">
              Kontakt
            </h3>
            <div className="mt-5 space-y-3 font-luxury-sans text-[0.95rem] leading-relaxed text-luxury-cream/85">
              <p>{addressLine}</p>
              <p>
                <a
                  href={telHref ?? "tel:+496519664588"}
                  className="transition hover:text-luxury-gold"
                >
                  {phone}
                </a>
              </p>
              <p>
                <a
                  href={mailtoHref ?? `mailto:${fallbackEmail}`}
                  className="wrap-break-word transition hover:text-luxury-gold"
                >
                  {email}
                </a>
              </p>
            </div>
          </div>
        </div>

        <div className="mt-14 flex flex-col gap-4 border-t border-luxury-cream/15 pt-6 font-luxury-sans text-[0.85rem] text-luxury-cream/55 sm:mt-16 sm:flex-row sm:items-center sm:justify-between sm:gap-6">
          <p className="min-w-0">
            © {new Date().getFullYear()} {brandName}. Alle Rechte vorbehalten.
          </p>
          <nav
            className="flex flex-wrap gap-x-5 gap-y-2 sm:justify-end"
            aria-label="Legal"
          >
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
