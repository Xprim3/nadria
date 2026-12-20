import { updateRestaurantSettings } from "@/app/admin/actions";
import Image from "@/components/AppImage";
import {
  AdminField,
  AdminInput,
  AdminPageHeader,
  AdminSection,
  AdminSubmitButton,
  AdminTextarea,
  fileInputClass,
} from "@/components/admin/ui";
import { getRestaurant } from "@/lib/admin/data";

export const metadata = { title: "Settings" };
export const dynamic = "force-dynamic";

const checkboxInputClass =
  "mt-1 h-5 w-5 shrink-0 rounded border-border-strong text-admin-accent accent-admin-accent admin-focus-ring";

export default async function AdminSettingsPage() {
  const restaurant = await getRestaurant();

  return (
    <div className="space-y-8">
      <AdminPageHeader
        title="Restaurant settings"
        description="Edit the core content used across the homepage, contact area, footer, and legal pages."
      />

      <form action={updateRestaurantSettings} className="space-y-6">
        <AdminSection title="Identity">
          <div className="grid gap-4 md:grid-cols-2">
            <AdminField label="Restaurant name" id="restaurant-name">
              <AdminInput
                id="restaurant-name"
                name="name"
                required
                defaultValue={restaurant.name}
              />
            </AdminField>
            <AdminField label="Tagline" id="restaurant-tagline">
              <AdminInput
                id="restaurant-tagline"
                name="tagline"
                defaultValue={restaurant.tagline ?? ""}
                placeholder="Modern Italian kitchen"
              />
            </AdminField>
            <div className="md:col-span-2">
              <AdminField label="Story" id="restaurant-story">
                <AdminTextarea
                  id="restaurant-story"
                  className="min-h-36"
                  name="story"
                  defaultValue={restaurant.story ?? ""}
                  placeholder="Tell visitors what makes this restaurant special."
                />
              </AdminField>
            </div>
          </div>
        </AdminSection>

        <AdminSection
          title="About section images"
          description="Upload the two images used in the public About us section."
        >
          <div className="grid gap-5 md:grid-cols-2">
            <AdminField label="Main about image" id="about-image">
              <div className="space-y-3">
                {restaurant.aboutImageUrl ? (
                  <div className="relative aspect-4/3 overflow-hidden rounded-control bg-surface-muted">
                    <Image
                      src={restaurant.aboutImageUrl}
                      alt="Current main about image"
                      fill
                      className="object-cover"
                      sizes="(min-width: 768px) 40vw, 100vw"
                    />
                  </div>
                ) : null}
                <AdminInput
                  id="about-image"
                  name="about_image"
                  type="file"
                  accept="image/*"
                  className={fileInputClass}
                />
              </div>
            </AdminField>
            <AdminField label="Small detail image" id="about-detail-image">
              <div className="space-y-3">
                {restaurant.aboutDetailImageUrl ? (
                  <div className="relative aspect-4/3 overflow-hidden rounded-control bg-surface-muted">
                    <Image
                      src={restaurant.aboutDetailImageUrl}
                      alt="Current small about image"
                      fill
                      className="object-cover"
                      sizes="(min-width: 768px) 40vw, 100vw"
                    />
                  </div>
                ) : null}
                <AdminInput
                  id="about-detail-image"
                  name="about_detail_image"
                  type="file"
                  accept="image/*"
                  className={fileInputClass}
                />
              </div>
            </AdminField>
          </div>
        </AdminSection>

        <AdminSection
          title="Homepage sections"
          description="Choose which optional content blocks should appear on the public homepage."
        >
          <div className="divide-y divide-border">
            <label className="flex min-h-[44px] items-start gap-3 py-3 text-admin-body text-ink-muted">
              <input
                className={checkboxInputClass}
                name="show_notices"
                type="checkbox"
                defaultChecked={restaurant.show_notices}
              />
              <span>
                <span className="block font-semibold text-ink">
                  Show notices section
                </span>
                <span className="mt-1 block">
                  Turn this off when you do not have current announcements.
                </span>
              </span>
            </label>
            <label className="flex min-h-[44px] items-start gap-3 py-3 text-admin-body text-ink-muted">
              <input
                className={checkboxInputClass}
                name="show_daily_menu"
                type="checkbox"
                defaultChecked={restaurant.show_daily_menu}
              />
              <span>
                <span className="block font-semibold text-ink">
                  Show hosted menu PDFs
                </span>
                <span className="mt-1 block">
                  When enabled, menu cards link to your uploaded PDFs in object
                  storage instead of DigMenu and Skanom.
                </span>
              </span>
            </label>
          </div>
        </AdminSection>

        <AdminSection title="Contact and location">
          <div className="grid gap-4 md:grid-cols-2">
            <AdminField label="Phone" id="restaurant-phone">
              <AdminInput
                id="restaurant-phone"
                name="phone"
                defaultValue={restaurant.phone ?? ""}
                placeholder="+49 ..."
              />
            </AdminField>
            <AdminField label="Email" id="restaurant-email">
              <AdminInput
                id="restaurant-email"
                name="email"
                type="email"
                defaultValue={restaurant.email ?? ""}
              />
            </AdminField>
            <AdminField label="Address line" id="restaurant-address">
              <AdminInput
                id="restaurant-address"
                name="address_line"
                defaultValue={restaurant.address_line ?? ""}
              />
            </AdminField>
            <AdminField label="City" id="restaurant-city">
              <AdminInput
                id="restaurant-city"
                name="city"
                defaultValue={restaurant.city ?? ""}
              />
            </AdminField>
            <AdminField label="Postal code" id="restaurant-postal">
              <AdminInput
                id="restaurant-postal"
                name="postal_code"
                defaultValue={restaurant.postal_code ?? ""}
              />
            </AdminField>
            <AdminField label="Country" id="restaurant-country">
              <AdminInput
                id="restaurant-country"
                name="country"
                defaultValue={restaurant.country ?? "Germany"}
              />
            </AdminField>
            <div className="md:col-span-2">
              <AdminField
                label="Google Maps URL"
                hint="Use a normal maps URL for directions, or a google.com/maps/embed URL to show an embedded map."
                id="restaurant-maps"
              >
                <AdminInput
                  id="restaurant-maps"
                  name="maps_url"
                  defaultValue={restaurant.maps_url ?? ""}
                />
              </AdminField>
            </div>
          </div>
        </AdminSection>

        <AdminSection title="Social links">
          <div className="grid gap-4 md:grid-cols-2">
            <AdminField label="Instagram" id="social-instagram">
              <AdminInput
                id="social-instagram"
                name="social_instagram"
                type="url"
                defaultValue={restaurant.social_instagram ?? ""}
                placeholder="https://instagram.com/..."
              />
            </AdminField>
            <AdminField label="Facebook" id="social-facebook">
              <AdminInput
                id="social-facebook"
                name="social_facebook"
                type="url"
                defaultValue={restaurant.social_facebook ?? ""}
                placeholder="https://facebook.com/..."
              />
            </AdminField>
          </div>
        </AdminSection>

        <AdminSection
          title="Legal copy"
          description="These fields power the public Imprint, Privacy, and Terms pages."
        >
          <div className="grid gap-4">
            <AdminField label="Imprint content" id="legal-imprint">
              <AdminTextarea
                id="legal-imprint"
                className="min-h-40"
                name="impressum_content"
                defaultValue={restaurant.impressum_content ?? ""}
              />
            </AdminField>
            <AdminField label="Privacy content" id="legal-privacy">
              <AdminTextarea
                id="legal-privacy"
                className="min-h-40"
                name="datenschutz_content"
                defaultValue={restaurant.datenschutz_content ?? ""}
              />
            </AdminField>
            <AdminField label="Terms content (AGB)" id="legal-agb">
              <AdminTextarea
                id="legal-agb"
                className="min-h-40"
                name="agb_content"
                defaultValue={restaurant.agb_content ?? ""}
              />
            </AdminField>
          </div>
        </AdminSection>

        <div className="sticky bottom-4 z-10 flex justify-end">
          <AdminSubmitButton className="shadow-lg">Save settings</AdminSubmitButton>
        </div>
      </form>
    </div>
  );
}