import type { Metadata } from "next";
import { getSiteUrl } from "../seo";

export const publicPages = {
  "/": {
    title: "Pizzeria Adria Trier-Quint | Pizza, Pasta & Restaurant",
    social: "Pizzeria Adria – Italien genießen in Trier-Quint",
    description: "Italienisches Restaurant in Trier-Quint seit 2008. Entdecke Pizza, Pasta und italienische Spezialitäten, reserviere einen Tisch oder bestelle online.",
  },
  "/bestellen": {
    title: "Pizza & Pasta online bestellen | Pizzeria Adria Trier-Quint",
    social: "Pizzeria Adria Trier-Quint – Online bestellen",
    description: "Wähle Pizza, Pasta und weitere italienische Spezialitäten aus der Speisekarte der Pizzeria Adria in Trier-Quint. Zur Abholung oder Lieferung bestellen.",
  },
  "/imprint": { title: "Impressum", description: "Kontakt und Anbieterangaben der Pizzeria Adria in Trier-Quint." },
  "/privacy": { title: "Datenschutz", description: "Informationen zum Datenschutz bei der Pizzeria Adria in Trier-Quint." },
  "/agb": { title: "AGB", description: "Allgemeine Geschäftsbedingungen der Pizzeria Adria in Trier-Quint." },
};

export function publicMetadata(path: keyof typeof publicPages): Metadata {
  const page = publicPages[path];
  const title = "social" in page ? page.social : page.title + " | Pizzeria Adria Trier-Quint";
  const url = new URL(path, getSiteUrl()).href;
  const order = path === "/bestellen";
  const image = {
    url: new URL(order ? "/share/bestellen.jpg" : "/share/adria.jpg", url).href,
    width: 1200, height: 630, type: "image/jpeg",
    alt: order ? "Pizza von Adria in Trier-Quint zur Abholung oder Lieferung" : "Pizza und Pasta bei Adria in Trier-Quint – seit 2008",
  };
  return {
    title: { absolute: "social" in page ? page.title : title },
    description: page.description,
    alternates: { canonical: url },
    openGraph: {
      type: "website", locale: "de_DE", siteName: "Pizzeria Adria Trier-Quint",
      url, title, description: page.description, images: [image],
    },
    twitter: { card: "summary_large_image", title, description: page.description, images: [image] },
  };
}
