import { GalleryManager } from "@/components/admin/GalleryManager";
import { getGalleryImages } from "@/lib/admin/data";

export const metadata = { title: "Gallery" };
export const dynamic = "force-dynamic";

export default async function AdminGalleryPage() {
  return <GalleryManager images={await getGalleryImages()} />;
}
