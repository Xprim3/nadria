import { restaurantProfile, type RestaurantProfile } from "@/lib/restaurant-profile";
import { escapeHtml } from "@/lib/email/escape-html";

/** Hosted gold line logo for email clients that block inline SVG. */
export const CONFIRMATION_EMAIL_LOGO_PATH = "/images/email/logo-gold.png";

export const EMAIL_COLORS = {
  outerBg: "#21150e",
  panelBg: "#2c1d14",
  gold: "#e8c58e",
  cream: "#fff7eb",
  body: "#f3e6d4",
  border: "rgba(232,197,142,0.38)",
  ruleStrong: "rgba(232,197,142,0.28)",
  rule: "rgba(232,197,142,0.22)",
} as const;

/** Matches live site footer / approved mockups (not Digmenu). */
export function emailRestaurant(profile:RestaurantProfile=restaurantProfile()){
 return {...profile,addressLine:[profile.addressLine,profile.cityLine].filter(Boolean).join(", ")};
}
export const EMAIL_RESTAURANT=emailRestaurant();

export type EmailDetailRow = {
  label: string;
  value: string;
  emphasize?: boolean;
};

export type ThemedEmailShellInput = {
  eyebrow: string;
  headline: string;
  greetingName: string;
  intro: string;
  rows: EmailDetailRow[];
  closing: string;
  /** Absolute logo URL; required for real sends. Preview may pass a file/http URL. */
  logoUrl: string;
  preheader?: string;
  restaurant?: RestaurantProfile;
};

export function resolveConfirmationEmailLogoUrl(
  env: Record<string, string | undefined> = process.env,
): string | null {
  const base = env.NEXT_PUBLIC_SITE_URL?.trim().replace(/\/$/, "") || "";
  if (!base) return null;
  return `${base}${CONFIRMATION_EMAIL_LOGO_PATH}`;
}

export function buildThemedConfirmationHtml(
  input: ThemedEmailShellInput,
): string {
  const contact=emailRestaurant(input.restaurant);
  const logoUrl = escapeHtml(input.logoUrl);
  const preheader = escapeHtml(
    input.preheader ?? `${input.eyebrow}: ${input.headline}`,
  );
  const rowsHtml = input.rows
    .map((row, index) => {
      const top =
        index === 0
          ? ""
          : `border-top:1px solid ${EMAIL_COLORS.rule};`;
      const valueWeight = row.emphasize ? "font-weight:700;" : "font-weight:400;";
      return `
                  <tr>
                    <td style="${top}padding:13px 0;color:${EMAIL_COLORS.gold};font-family:Arial,Helvetica,sans-serif;font-size:12px;letter-spacing:0.14em;text-transform:uppercase;vertical-align:middle;">${escapeHtml(row.label)}</td>
                    <td style="${top}padding:13px 0;color:${EMAIL_COLORS.cream};font-family:Georgia,'Times New Roman',serif;font-size:18px;text-align:right;vertical-align:middle;${valueWeight}">${escapeHtml(row.value)}</td>
                  </tr>`;
    })
    .join("");

  return `<!DOCTYPE html>
<html lang="de">
<head>
  <meta http-equiv="Content-Type" content="text/html; charset=UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>${escapeHtml(input.headline)}</title>
</head>
<body style="margin:0;padding:0;background:${EMAIL_COLORS.outerBg};">
  <div style="display:none;max-height:0;overflow:hidden;opacity:0;color:transparent;">${preheader}</div>
  <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="background:${EMAIL_COLORS.outerBg};border-collapse:collapse;">
    <tr>
      <td align="center" style="padding:18px 12px 36px;">
        <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="max-width:560px;background:${EMAIL_COLORS.panelBg};border:1px solid ${EMAIL_COLORS.border};border-collapse:collapse;">
          <tr>
            <td align="center" style="padding:36px 28px 8px;">
              <img src="${logoUrl}" width="148" height="148" alt="${escapeHtml(contact.name)}" style="display:block;width:148px;height:148px;margin:0 auto;border:0;outline:none;text-decoration:none;background-color:${EMAIL_COLORS.panelBg};" />
            </td>
          </tr>
          <tr>
            <td align="center" style="padding:8px 28px 0;color:${EMAIL_COLORS.gold};font-family:Arial,Helvetica,sans-serif;font-size:12px;letter-spacing:0.28em;text-transform:uppercase;">
              ${escapeHtml(input.eyebrow)}
            </td>
          </tr>
          <tr>
            <td align="center" style="padding:14px 28px 0;color:${EMAIL_COLORS.cream};font-family:Georgia,'Times New Roman',serif;font-size:32px;line-height:1.15;">
              ${escapeHtml(input.headline)}
            </td>
          </tr>
          <tr>
            <td align="center" style="padding:16px 0 6px;">
              <div style="width:56px;height:1px;background:${EMAIL_COLORS.gold};margin:0 auto;line-height:1px;font-size:1px;">&nbsp;</div>
            </td>
          </tr>
          <tr>
            <td style="padding:18px 32px 0;color:${EMAIL_COLORS.cream};font-family:Georgia,'Times New Roman',serif;font-size:18px;line-height:1.5;">
              Hallo ${escapeHtml(input.greetingName)},
            </td>
          </tr>
          <tr>
            <td style="padding:8px 32px 0;color:${EMAIL_COLORS.body};font-family:Arial,Helvetica,sans-serif;font-size:16px;line-height:1.55;">
              ${escapeHtml(input.intro)}
            </td>
          </tr>
          <tr>
            <td style="padding:22px 32px 8px;">
              <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="border-top:1px solid ${EMAIL_COLORS.ruleStrong};border-bottom:1px solid ${EMAIL_COLORS.ruleStrong};border-collapse:collapse;">
                <tr>
                  <td style="padding:4px 0;">
                    <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="border-collapse:collapse;">
                      ${rowsHtml}
                    </table>
                  </td>
                </tr>
              </table>
            </td>
          </tr>
          <tr>
            <td align="center" style="padding:22px 32px 8px;color:${EMAIL_COLORS.cream};font-family:Georgia,'Times New Roman',serif;font-size:18px;line-height:1.5;font-style:italic;">
              ${escapeHtml(input.closing)}
            </td>
          </tr>
          <tr>
            <td style="padding:18px 32px 0;">
              <div style="border-top:1px solid ${EMAIL_COLORS.ruleStrong};line-height:1px;font-size:1px;">&nbsp;</div>
            </td>
          </tr>
          <tr>
            <td align="center" style="padding:18px 32px 36px;font-family:Arial,Helvetica,sans-serif;font-size:14px;line-height:1.55;">
              <div style="color:${EMAIL_COLORS.gold};font-weight:700;">${escapeHtml(contact.name)}</div>
              <div style="color:${EMAIL_COLORS.body};">${escapeHtml(contact.addressLine)}</div>
              <div style="color:${EMAIL_COLORS.body};">${escapeHtml(contact.phone)}</div>
              <div style="color:${EMAIL_COLORS.body};">${escapeHtml(contact.email)}</div>
            </td>
          </tr>
        </table>
      </td>
    </tr>
  </table>
</body>
</html>`;
}

export function buildConfirmationTextFooter(profile?:RestaurantProfile): string {
  const contact=emailRestaurant(profile);
  return [
    contact.name,
    contact.addressLine,
    contact.phone,
    contact.email,
  ].join("\n");
}
