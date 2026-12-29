import type { PublicSitePayload } from "../data/public-site";
import { getSiteUrl } from "../seo";
import { isSafeHttpsUrlForRender } from "../validate-https-url";
import { publicPages } from "./public-pages";

const days = ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday"];

export function openingHours(hours: PublicSitePayload["hours"]) {
  // Match the contact section's schedule when no hours have been configured.
  const rows = hours.length ? hours : days.slice(1).map((_, i) => ({
    day_of_week: i + 1, is_closed: false,
    open_time: "11:00", close_time: "14:00", second_open_time: "17:00", second_close_time: "22:00",
  }));
  return rows.flatMap(row => {
    const day = days[row.day_of_week];
    if (row.is_closed || !day) return [];
    return [[row.open_time, row.close_time], [row.second_open_time, row.second_close_time]]
      .flatMap(([start, end]) => start && end ? [{
        "@type": "OpeningHoursSpecification", dayOfWeek: "https://schema.org/" + day,
        opens: start.slice(0, 5), closes: end.slice(0, 5),
      }] : []);
  });
}

export function restaurantSchema(
  { restaurant: r, hours, directionsUrl }: Pick<PublicSitePayload, "restaurant" | "hours" | "directionsUrl">,
  menu: string,
  reservationsEnabled: boolean,
) {
  const url = getSiteUrl();
  const absolute = (path: string) => new URL(path, url).href;
  const sameAs = [r.social_instagram, r.social_facebook].filter(isSafeHttpsUrlForRender);
  const latitude = Number(r.latitude);
  const longitude = Number(r.longitude);
  const phone = r.phone?.replace(/[^+\d]/g, "") || "+496519664588";
  const country = r.country?.trim();
  return {
    "@context": "https://schema.org", "@type": "Restaurant", "@id": absolute("/#restaurant"),
    name: r.name, url: absolute("/"), description: publicPages["/"].description,
    image: [absolute("/images/menu/pizza.jpeg"), absolute("/images/adria-pasta.jpg"), absolute("/share/adria.jpg")],
    logo: absolute("/images/brand-logo.png"), hasMenu: absolute(menu),
    hasMap: isSafeHttpsUrlForRender(directionsUrl) ? directionsUrl : undefined,
    acceptsReservations: reservationsEnabled,
    telephone: phone.replace(/^00/, "+").replace(/^0/, "+49"),
    email: r.email?.trim() || "pizzeria@adriatrier.de",
    servesCuisine: "Italian", priceRange: "$$",
    address: {
      "@type": "PostalAddress",
      streetAddress: r.address_line?.trim() || "Koblenzer Str. 1F",
      postalCode: r.postal_code?.trim() || "54293",
      addressLocality: r.city?.trim() || "Trier",
      addressCountry: !country || /^(Deutschland|Germany|DE)$/i.test(country) ? "DE" : country,
    },
    geo: latitude && longitude && Math.abs(latitude) <= 90 && Math.abs(longitude) <= 180
      ? { "@type": "GeoCoordinates", latitude, longitude } : undefined,
    openingHoursSpecification: openingHours(hours),
    sameAs: sameAs.length ? sameAs : undefined,
  };
}
