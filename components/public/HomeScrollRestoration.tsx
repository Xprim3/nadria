import { homeScrollRestorationScript } from "@/lib/public/home-scroll-restoration";

/** Early homepage script: reload opens at the hero, not the last scroll position. */
export function HomeScrollRestoration() {
  return (
    <script
      dangerouslySetInnerHTML={{ __html: homeScrollRestorationScript() }}
    />
  );
}