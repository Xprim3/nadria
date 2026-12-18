import { revalidatePath } from "next/cache";

export const MENU_REVALIDATE_PATHS = [
  "/",
  "/bestellen",
  "/speisekarte",
  "/admin/menu",
] as const;

export function revalidateMenuPaths() {
  for (const path of MENU_REVALIDATE_PATHS) {
    revalidatePath(path);
  }
}