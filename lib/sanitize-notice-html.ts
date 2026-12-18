import sanitizeHtml from "sanitize-html";

const ALLOWED_TAGS = [
  "p",
  "br",
  "strong",
  "b",
  "em",
  "i",
  "u",
  "s",
  "ul",
  "ol",
  "li",
  "a",
] as const;

function externalHref(href: string | undefined) {
  if (!href) return false;
  return href.startsWith("http://") || href.startsWith("https://");
}

export function sanitizeNoticeHtml(dirty: string | null | undefined): string {
  if (!dirty?.trim()) return "";
  return sanitizeHtml(dirty, {
    allowedTags: [...ALLOWED_TAGS],
    allowedAttributes: {
      a: ["href", "rel", "target"],
    },
    allowedSchemes: ["http", "https", "mailto", "tel"],
    allowProtocolRelative: false,
    transformTags: {
      a: (_tag, attribs) => {
        const href = attribs.href?.trim();
        return {
          tagName: "a",
          attribs: {
            href,
            rel: "noopener noreferrer",
            ...(externalHref(href) ? { target: "_blank" } : {}),
          },
        };
      },
    },
  });
}