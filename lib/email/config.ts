export type ResendMailConfig = {
  apiKey: string;
  fromEmail: string;
};

type EnvLike = Record<string, string | undefined>;

/** Reads server-side Resend settings. No Digmenu defaults; from must be configured. */
export function getResendMailConfig(
  env: EnvLike = process.env,
): ResendMailConfig | null {
  const apiKey = env.RESEND_API_KEY?.trim() || "";
  const fromEmail = env.RESEND_FROM_EMAIL?.trim() || "";
  if (!apiKey || !fromEmail) {
    return null;
  }
  return { apiKey, fromEmail };
}
