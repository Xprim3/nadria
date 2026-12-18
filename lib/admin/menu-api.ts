import { NextResponse } from "next/server";
import type {
  CreateMenuItemInput,
  MenuItemImageUploadOptions,
  PatchMenuItemInput,
} from "@/lib/admin/menu-service";

export async function readJsonBody<T>(request: Request): Promise<T> {
  try {
    return (await request.json()) as T;
  } catch {
    throw new Error("Invalid JSON body.");
  }
}

export function menuApiError(error: unknown) {
  const message =
    error instanceof Error ? error.message : "Something went wrong.";
  const isClient =
    message.includes("not found") ||
    message.includes("Invalid") ||
    message.includes("required") ||
    message.includes("must");
  if (!isClient) {
    console.error("[admin-menu-api]", error);
  }
  const body = isClient ? message : "Something went wrong.";
  return NextResponse.json({ error: body }, { status: isClient ? 400 : 500 });
}

function formText(formData: FormData, key: string) {
  const value = formData.get(key);
  return typeof value === "string" ? value.trim() : "";
}

function formModifierGroupIds(formData: FormData) {
  return formData
    .getAll("modifier_group_ids")
    .filter(
      (value): value is string => typeof value === "string" && value.length > 0,
    );
}

function formVatRate(formData: FormData) {
  const raw = Number.parseInt(formText(formData, "vat_rate"), 10);
  return raw === 19 ? 19 : 7;
}

function formImageFile(formData: FormData): File | null {
  const image = formData.get("image");
  return image instanceof File && image.size > 0 ? image : null;
}

function formClearImage(formData: FormData) {
  const value = formText(formData, "clear_image");
  return value === "true" || value === "1" || value === "on";
}

export function requestUsesMultipart(request: Request) {
  return (request.headers.get("content-type") ?? "").includes(
    "multipart/form-data",
  );
}

export async function readCreateMenuItemRequest(
  request: Request,
): Promise<CreateMenuItemInput> {
  if (!requestUsesMultipart(request)) {
    return readJsonBody<CreateMenuItemInput>(request);
  }

  const formData = await request.formData();
  return {
    category_id: formText(formData, "category_id"),
    name: formText(formData, "name"),
    item_number: formText(formData, "item_number") || null,
    price: formText(formData, "price"),
    description: formText(formData, "description") || null,
    vat_rate: formVatRate(formData),
    modifier_group_ids: formModifierGroupIds(formData),
    image: formImageFile(formData),
  };
}

export async function readPatchMenuItemRequest(request: Request): Promise<{
  patch: PatchMenuItemInput;
  imageOptions?: MenuItemImageUploadOptions;
}> {
  if (!requestUsesMultipart(request)) {
    return { patch: await readJsonBody<PatchMenuItemInput>(request) };
  }

  const formData = await request.formData();
  const patch: PatchMenuItemInput = {};

  const category_id = formText(formData, "category_id");
  if (category_id) patch.category_id = category_id;
  const name = formText(formData, "name");
  if (name) patch.name = name;
  if (formData.has("item_number")) {
    patch.item_number = formText(formData, "item_number") || null;
  }
  if (formData.has("price")) {
    patch.price = formText(formData, "price");
  }
  if (formData.has("description")) {
    patch.description = formText(formData, "description") || null;
  }
  if (formData.has("vat_rate")) {
    patch.vat_rate = formVatRate(formData);
  }
  if (formData.has("is_available")) {
    patch.is_available = formText(formData, "is_available") === "true";
  }
  if (formText(formData, "modifier_group_ids_present") === "1") {
    patch.modifier_group_ids = formModifierGroupIds(formData);
  }

  const hasImageField =
    formData.has("image") ||
    formData.has("clear_image") ||
    formClearImage(formData);

  return {
    patch,
    imageOptions: hasImageField
      ? {
          file: formImageFile(formData),
          clear: formClearImage(formData),
        }
      : undefined,
  };
}