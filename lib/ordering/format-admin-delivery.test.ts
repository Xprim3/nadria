import assert from "node:assert/strict";
import test from "node:test";
import { formatAdminDeliveryAddress } from "@/lib/ordering/format-admin-delivery";

test("formatAdminDeliveryAddress omits zone when it matches city", () => {
  const line = formatAdminDeliveryAddress({
    delivery_street: "Hauptstr.",
    delivery_house_number: "12",
    delivery_postal_code: "54293",
    delivery_city: "Ehranger",
    delivery_zone_name: "Ehranger",
  });
  assert.equal(line, "Hauptstr. 12, 54293 Ehranger");
});

test("formatAdminDeliveryAddress keeps zone when it differs from city", () => {
  const line = formatAdminDeliveryAddress({
    delivery_street: "Hauptstr.",
    delivery_house_number: "12",
    delivery_postal_code: "54293",
    delivery_city: "Trier",
    delivery_zone_name: "Ehranger",
  });
  assert.equal(line, "Hauptstr. 12, 54293 Trier (Ehranger)");
});