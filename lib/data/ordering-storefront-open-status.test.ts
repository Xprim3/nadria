import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { attachPublicSiteOpenStatus } from "@/lib/data/public-site";
import type { PublicSitePayloadCached } from "@/lib/data/public-site";
import { getOpenStatus } from "@/lib/open-status";
import type { HoursRow } from "@/lib/ordering/hours";

const weekdayHours: HoursRow[] = [
  {
    day_of_week: 0,
    is_closed: false,
    open_time: "11:00",
    close_time: "22:00",
    second_open_time: null,
    second_close_time: null,
  },
];

const cachedSiteStub = {
  restaurant: {} as PublicSitePayloadCached["restaurant"],
  notices: [],
  heroNotice: null,
  hours: weekdayHours,
  hoursByDay: [],
  menuCategories: [],
  featuredItems: [],
  gallery: [],
  reviews: [],
  googleReviewSummary: {
    rating: 4.5,
    ratingLabelDe: "4,5",
    reviewCount: 0,
    reviewCountLabelDe: "0",
    listingUrl: "https://example.com",
    writeReviewUrl: "https://example.com/review",
  },
  promoPosters: [],
  directionsUrl: null,
  telHref: null,
  mailtoHref: null,
  slotIntervalMinutes: 15,
} satisfies PublicSitePayloadCached;

describe("public open status after cache", () => {
  it("recomputes open status from cached hours on each request", () => {
    const mondayNoon = new Date("2026-01-05T12:00:00+01:00");
    const status = getOpenStatus(mondayNoon, weekdayHours);
    assert.equal(status.state, "open");

    const payload = attachPublicSiteOpenStatus(cachedSiteStub, mondayNoon);
    assert.equal(payload.openStatus.state, "open");
  });
});