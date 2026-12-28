import { Resend } from "resend";
import { getResendMailConfig } from "@/lib/email/config";

export type OutboundEmail = {
  to: string;
  subject: string;
  html: string;
  text: string;
  idempotencyKey: string;
};

export type SendEmailOutcome =
  | { ok: true; id: string }
  | { ok: false; error: string; code?: string };

export type SendEmailFn = (message: OutboundEmail) => Promise<SendEmailOutcome>;

type EnvLike = Record<string, string | undefined>;

/** Sends via Resend when configured. Does not throw on API errors. */
export async function sendEmailWithResend(
  message: OutboundEmail,
  env: EnvLike = process.env,
): Promise<SendEmailOutcome> {
  const config = getResendMailConfig(env);
  if (!config) {
    return {
      ok: false,
      error: "Resend is not configured (RESEND_API_KEY / RESEND_FROM_EMAIL).",
      code: "not_configured",
    };
  }

  const resend = new Resend(config.apiKey);
  const { data, error } = await resend.emails.send(
    {
      from: config.fromEmail,
      to: [message.to],
      subject: message.subject,
      html: message.html,
      text: message.text,
    },
    { idempotencyKey: message.idempotencyKey },
  );

  if (error) {
    return {
      ok: false,
      error: error.message || "Resend send failed.",
      code: "name" in error ? String(error.name) : undefined,
    };
  }

  if (!data?.id) {
    return { ok: false, error: "Resend returned no email id.", code: "no_id" };
  }

  return { ok: true, id: data.id };
}
