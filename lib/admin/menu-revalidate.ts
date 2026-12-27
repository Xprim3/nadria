import { revalidatePath } from "next/cache";
import { revalidatePublicContentCache } from "@/lib/data/public-content-cache";

export const MENU_REVALIDATE_PATHS = [
  "/",
  "/bestellen",
  "/speisekarte",
  "/admin/menu",
] as const;

export function revalidateMenuPaths() {
  revalidatePublicContentCache();
  for (const path of MENU_REVALIDATE_PATHS) {
    revalidatePath(path);
  }
}