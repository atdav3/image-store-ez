import ImageGalleryClient from "@/components/ImageGalleryClient";
import { getStorageMode, listImages } from "@/lib/storage";

export const dynamic = "force-dynamic";

export default async function HomePage() {
  const storageMode = getStorageMode();
  const initialImages = await listImages();

  return (
    <ImageGalleryClient
      initialImages={initialImages}
      storageMode={storageMode}
    />
  );
}
