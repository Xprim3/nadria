import assert from "node:assert/strict";
import { test } from "node:test";
import { existsSync } from "node:fs";
import { homepageLabRestaurant } from "../dev/homepage-lab-fixture";
import sitemap from "../../app/sitemap";
import { publicMetadata, publicPages } from "./public-pages";
import { openingHours, restaurantSchema } from "./restaurant";

test("each sitemap entry has a matching canonical and sharing URL", () => {
  const paths = Object.keys(publicPages) as (keyof typeof publicPages)[];
  const links = sitemap().map(entry => entry.url);
  assert.equal(new Set(links).size, paths.length);
  for (const path of paths) {
    const meta = publicMetadata(path);
    const canonical = String(meta.alternates?.canonical);
    assert.ok(links.includes(canonical));
    assert.equal(new URL(canonical).pathname, path);
    assert.equal(meta.openGraph?.url, canonical);
    assert.deepEqual(meta.twitter?.images, meta.openGraph?.images);
    const images = meta.openGraph?.images as {url: string}[];
    const asset = new URL(images[0].url).pathname;
    assert.ok(existsSync("public" + asset));
    assert.equal(asset, path === "/bestellen" ? "/share/bestellen.jpg" : "/share/adria.jpg");
  }
});

test("incomplete settings use the restaurant's published address without inventing geo data", () => {
  const restaurant = { ...homepageLabRestaurant, address_line: null, city: null, postal_code: null, phone: "0651 / 9664588" };
  const schema = restaurantSchema({ restaurant, hours: [], directionsUrl: null }, "/menus/dine-in-menu.pdf", false);
  assert.equal(schema.address.streetAddress, "Koblenzer Str. 1F");
  assert.equal(schema.address.postalCode, "54293");
  assert.equal(schema.address.addressLocality, "Trier");
  assert.equal(schema.telephone, "+496519664588");
  assert.equal(schema.geo, undefined);
  assert.equal(schema.openingHoursSpecification.length, 12);
  assert.equal(schema.acceptsReservations, false);
});

test("split hours retain the lunch break, skip closed days and start with Monday", () => {
  const row = {day_of_week: 0, is_closed: false, open_time: "11:00:00", close_time: "14:00:00", second_open_time: "17:00:00", second_close_time: "22:00:00"};
  const result = openingHours([row, {...row, day_of_week: 1, is_closed: true}]);
  assert.deepEqual(result.map(x => [x.dayOfWeek,x.opens,x.closes]), [
    ["https://schema.org/Monday","11:00","14:00"],
    ["https://schema.org/Monday","17:00","22:00"],
  ]);
});
