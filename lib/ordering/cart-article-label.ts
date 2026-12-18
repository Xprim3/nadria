/** German label for cart item count in checkout UI. */
export function formatCartArticleCount(count: number): string {
  if (count === 1) return "1 Artikel";
  return `${count} Artikel`;
}