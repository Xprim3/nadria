import { homeScrollRestorationScript } from "@/lib/public/home-scroll-restoration";

/** Early homepage script: open/reload shows the hero unless a section hash is set. */
export function HomeScrollRestoration({
  nonce,
}: {
  nonce?: string | undefined;
}) {
  return (
    <script
      nonce={nonce}
      dangerouslySetInnerHTML={{ __html: homeScrollRestorationScript() }}
    />
  );
}
