import { headers } from "next/headers";

export async function getCspNonce(): Promise<string | undefined> {
  const headerList = await headers();
  return headerList.get("x-nonce")?.trim() || undefined;
}