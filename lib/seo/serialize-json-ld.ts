/**
 * JSON-LD embedded in a <script type="application/ld+json"> must not contain
 * raw `</script>` sequences, which would terminate the HTML script element early.
 */
export function serializeJsonLd(value: unknown): string {
  return JSON.stringify(value).replace(/</g, "\\u003c");
}