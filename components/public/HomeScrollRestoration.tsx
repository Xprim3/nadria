import { homeScrollRestorationScript } from "@/lib/public/home-scroll-restoration";

/** Early homepage script: reload opens at the hero, not the last scroll position. */
export function HomeScrollRestoration({
  nonce,
}: {
  nonce: string | undefined;
}) {
  return (
    <script
      nonce={nonce}
      dangerouslySetInnerHTML={{ __html: homeScrollRestorationScript() }}
    />
  );
}