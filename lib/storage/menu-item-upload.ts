import { optimizeDishImage } from "@/lib/storage/optimize-dish-image";
import { uploadObject } from "@/lib/storage/s3";
import { validateImageUpload } from "@/lib/storage/validate-upload";

function menuItemObjectKey() {
  return `items/${crypto.randomUUID()}.webp`;
}

export async function uploadMenuItemImageFromFile(
  file: File,
): Promise<string> {
  const validated = await validateImageUpload(file);
  const optimized = await optimizeDishImage(validated.bytes);
  const path = menuItemObjectKey();
  await uploadObject(path, optimized, "image/webp");
  return path;
}

export type MenuItemImagePatchInput = {
  storedPath: string | null;
  file: File | null;
  clear: boolean;
};

export type MenuItemImagePatchAction = "keep" | "clear" | "replace";

/** Pure decision logic for dish image create/edit/remove (for tests and upload flow). */
export function resolveMenuItemImagePatch(
  input: MenuItemImagePatchInput,
): MenuItemImagePatchAction {
  if (input.clear) return "clear";
  if (input.file && input.file.size > 0) return "replace";
  return "keep";
}

export async function applyMenuItemImagePatch(
  input: MenuItemImagePatchInput,
): Promise<{ nextPath: string | null; deleteStoredPath: string | null }> {
  const action = resolveMenuItemImagePatch(input);

  if (action === "clear") {
    return { nextPath: null, deleteStoredPath: input.storedPath };
  }

  if (action === "replace" && input.file) {
    const nextPath = await uploadMenuItemImageFromFile(input.file);
    return { nextPath, deleteStoredPath: input.storedPath };
  }

  return { nextPath: input.storedPath, deleteStoredPath: null };
}