import Image from "next/image";
import styles from "./StorySection.module.css";
import type { PublicSitePayload } from "@/lib/data/public-site";

const STORY_HIGHLIGHTS = [
  {
    icon: (
      <svg
        viewBox="0 0 92 66"
        aria-hidden="true"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.35"
        strokeLinecap="round"
        strokeLinejoin="round"
      >
        <path d="M7 46Q46 51 85 46Q81 54 62 57L59 60H33L30 57Q13 54 7 46ZM14 46Q13 39 24 38Q25 30 36 31Q45 23 54 31Q65 28 69 37Q79 38 79 46M19 46Q25 36 37 37T58 34Q66 33 73 46M24 46Q31 39 43 41T67 39M33 46Q40 43 52 46T70 44M29 36Q35 31 45 34T63 32M49 28L79 8Q82 7 83 10L55 31M45 27Q35 23 36 17Q45 16 45 27ZM46 26Q46 15 56 15Q55 23 46 26Z" />
      </svg>
    ),
    title: "Authentische Rezepte",
    line: "Traditionelle italienische Aromen, mit Sorgfalt und hochwertigen Zutaten zubereitet.",
  },
  {
    icon: (
      <svg
        viewBox="0 0 92 66"
        aria-hidden="true"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.35"
        strokeLinecap="round"
        strokeLinejoin="round"
      >
        <defs>
          <g id="adria-story-glass">
            <path d="M18 10H40C40 22 43 33 29 35C15 33 18 22 18 10ZM29 35V55M19 57Q29 53 39 57ZM19 21Q24 19 29 21T40 21M22 25Q22 30 27 31" />
          </g>
        </defs>
        <use href="#adria-story-glass" transform="rotate(19 29 35)" />
        <use
          href="#adria-story-glass"
          transform="translate(92 0) scale(-1 1) rotate(19 29 35)"
        />
        <path d="M46 9V3M41 10L38 6M51 10L54 6" />
      </svg>
    ),
    title: "Familiäre Atmosphäre",
    line: "Ein herzlicher Ort, an dem sich Gäste wie ein Teil der Familie fühlen.",
  },
  {
    icon: (
      <svg
        viewBox="0 0 92 66"
        aria-hidden="true"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.35"
        strokeLinecap="round"
        strokeLinejoin="round"
      >
        <path d="M10 58H82M17 56V30M75 56V30M18 18V7H74V18M16 18H76L81 28H11ZM11 28q5 9 10 0q5 9 10 0q5 9 10 0q5 9 10 0q5 9 10 0q5 9 10 0q5 9 10 0M21 28L25 18M31 28L34 18M41 28L42 18M51 28L50 18M61 28L58 18M71 28L67 18M39 58V42a7 7 0 0 1 14 0V58M22 36H34V49H22ZM58 36H70V49H58ZM22 45H34M58 45H70M49 48V50M21 52H35M57 52H71" />
        <text
          x="46"
          y="15.5"
          textAnchor="middle"
          fill="currentColor"
          stroke="none"
          fontSize="9"
          letterSpacing="2"
        >
          ADRIA
        </text>
      </svg>
    ),
    title: "Trier-Quint seit 2008",
    line: "Ein Treffpunkt im Viertel für Pizza, Pasta und gemeinsame Momente.",
  },
] as const;

export function StorySection({
  restaurant,
}: {
  restaurant: PublicSitePayload["restaurant"];
}) {
  const storyParagraphs =
    restaurant.story
      ?.split(/\n{2,}/)
      .map((paragraph) => paragraph.trim())
      .filter(Boolean) ?? [];
  const hasStory = storyParagraphs.length > 0;

  return (
    <section
      id="about"
      aria-labelledby="about-title"
      className={`bg-public-dark-surface ${styles.about}`}
    >
      <div className={styles.layout}>
        <header>
          <small>Unsere Geschichte</small>
          <h2 id="about-title">
            Ein Stück Italien. <i>Mitten in Quint.</i>
          </h2>
        </header>
        <figure>
          <Image
            src="/images/about4.jpeg"
            alt="Sonnenterrasse"
            width={1600}
            height={1200}
            sizes="(max-width: 720px) 90vw, 36vw"
          />
          <Image
            src="/images/about1.jpeg"
            alt="Gedeckte Tische am Fenster"
            width={1600}
            height={1200}
            sizes="(max-width: 720px) 90vw, 36vw"
          />
          <Image
            src="/images/about3.jpeg"
            alt="Detail der gedeckten Tafel"
            width={1200}
            height={1600}
            sizes="(max-width: 720px) 90vw, 36vw"
          />
        </figure>
        <article>
          <svg className={styles.seal} viewBox="0 0 120 120" aria-hidden="true">
            <circle
              cx="60"
              cy="60"
              r="59"
              fill="#21150e"
              stroke="currentColor"
            />
            <circle
              cx="60"
              cy="60"
              r="39"
              fill="none"
              stroke="#946f46"
              strokeWidth=".6"
            />
            <defs>
              <path
                id="adria-story-ring"
                d="M60 60m-46 0a46 46 0 1 1 92 0a46 46 0 1 1 -92 0"
              />
            </defs>
            <text fill="currentColor" fontSize="9" letterSpacing="2">
              <textPath href="#adria-story-ring" textLength="285">
                RISTORANTE ADRIA ✦ TRIER-QUINT ✦{" "}
              </textPath>
            </text>
            <text
              x="60"
              y="51"
              fill="currentColor"
              textAnchor="middle"
              fontSize="10"
              letterSpacing="2"
            >
              SEIT
            </text>
            <text
              x="60"
              y="76"
              fill="currentColor"
              textAnchor="middle"
              fontSize="30"
              fontStyle="italic"
              fontFamily="var(--font-cormorant-italic)"
            >
              2008
            </text>
          </svg>
          <h3>
            Ein herzlicher Ort für italienisches Essen, gemeinsame Momente und{" "}
            <em>ehrliche Gastfreundschaft.</em>
          </h3>
          <div className={styles.story}>
            {hasStory ? (
              storyParagraphs.map((paragraph, index) => (
                <p key={index}>{paragraph}</p>
              ))
            ) : (
              <>
                <p>
                  Von Anfang an war die Vision einfach: authentische
                  italienische Aromen, traditionelle Rezepte und eine einladende
                  Atmosphäre nach Trier-Quint bringen.
                </p>
                <p>
                  Heute ist die Pizzeria Adria weiterhin ein familiengeführtes
                  Restaurant, in dem jedes Gericht Sorgfalt, Handwerk und das
                  Gefühl von Zuhause trägt.
                </p>
              </>
            )}
          </div>
          <blockquote>
            „Die schönsten Erinnerungen entstehen gemeinsam am Tisch.“
            <footer>
              <b>Familie Adria</b>
              <span>Seit 2008</span>
            </footer>
          </blockquote>
        </article>
        <aside>
          {STORY_HIGHLIGHTS.map(({ title, line, icon }) => (
            <section key={title}>
              {icon}
              <h3>{title}</h3>
              <p>{line}</p>
            </section>
          ))}
        </aside>
      </div>
    </section>
  );
}
