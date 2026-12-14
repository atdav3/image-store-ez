import { del, list, put } from "@vercel/blob";
import fs from "node:fs/promises";
import path from "node:path";

export interface StoredImage {
  id: string;
  name: string;
  url: string;
  downloadUrl: string;
  size: number;
  uploadedAt: string;
}

export const ALLOWED_MIME_TYPES = new Set([
  "image/jpeg",
  "image/png",
  "image/webp",
  "image/gif",
  "image/avif",
]);

export const MAX_FILE_SIZE_BYTES = 4.5 * 1024 * 1024; // 4.5MB (Vercel Serverless limit)

const LOCAL_UPLOAD_DIR = path.join(process.cwd(), ".local-uploads");
const BLOB_PREFIX = "images/";

export function getStorageMode(): "vercel-blob" | "local" | "unconfigured-vercel" {
  if (
    process.env.BLOB_READ_WRITE_TOKEN ||
    (process.env.BLOB_STORE_ID && process.env.VERCEL_OIDC_TOKEN)
  ) {
    return "vercel-blob";
  }
  if (process.env.VERCEL) {
    return "unconfigured-vercel";
  }
  return "local";
}

function sanitizeFilename(filename: string): string {
  const base = path.basename(filename).trim();
  const cleaned = base.replace(/[^a-zA-Z0-9._-]/g, "_");
  return cleaned || `image_${Date.now()}.png`;
}

function extractDisplayName(storedName: string): string {
  const withoutPrefix = storedName.startsWith(BLOB_PREFIX)
    ? storedName.slice(BLOB_PREFIX.length)
    : storedName;
  return withoutPrefix.replace(/^\d+-/, "");
}

export function validateImageFile(file: File): string | null {
  if (!ALLOWED_MIME_TYPES.has(file.type)) {
    return "Chỉ hỗ trợ định dạng ảnh JPG, PNG, WEBP, GIF hoặc AVIF.";
  }
  if (file.size > MAX_FILE_SIZE_BYTES) {
    return "Dung lượng ảnh tối đa là 4.5 MB.";
  }
  if (file.size === 0) {
    return "Tệp ảnh rỗng.";
  }
  return null;
}

async function ensureLocalDir(): Promise<void> {
  await fs.mkdir(LOCAL_UPLOAD_DIR, { recursive: true });
}

export function getLocalFilePath(filename: string): string | null {
  const safe = path.basename(filename);
  if (!safe || safe !== filename || safe.includes("..")) {
    return null;
  }
  return path.join(LOCAL_UPLOAD_DIR, safe);
}

export async function listImages(): Promise<StoredImage[]> {
  const mode = getStorageMode();

  if (mode === "unconfigured-vercel") {
    return [];
  }

  if (mode === "vercel-blob") {
    const { blobs } = await list({ prefix: BLOB_PREFIX, limit: 200 });
    return blobs
      .sort(
        (a, b) =>
          new Date(b.uploadedAt).getTime() - new Date(a.uploadedAt).getTime()
      )
      .map((blob) => ({
        id: blob.url,
        name: extractDisplayName(blob.pathname),
        url: blob.url,
        downloadUrl: blob.downloadUrl,
        size: blob.size,
        uploadedAt: new Date(blob.uploadedAt).toISOString(),
      }));
  }

  await ensureLocalDir();
  const entries = await fs.readdir(LOCAL_UPLOAD_DIR, { withFileTypes: true });
  const files = entries.filter((entry) => entry.isFile());

  const images = await Promise.all(
    files.map(async (file) => {
      const fullPath = path.join(LOCAL_UPLOAD_DIR, file.name);
      const stat = await fs.stat(fullPath);
      const encoded = encodeURIComponent(file.name);
      return {
        id: file.name,
        name: extractDisplayName(file.name),
        url: `/api/images/local/${encoded}`,
        downloadUrl: `/api/images/local/${encoded}?download=1`,
        size: stat.size,
        uploadedAt: stat.mtime.toISOString(),
      };
    })
  );

  return images.sort(
    (a, b) =>
      new Date(b.uploadedAt).getTime() - new Date(a.uploadedAt).getTime()
  );
}

export async function uploadImage(file: File): Promise<StoredImage> {
  const validationError = validateImageFile(file);
  if (validationError) {
    throw new Error(validationError);
  }

  const mode = getStorageMode();
  if (mode === "unconfigured-vercel") {
    throw new Error(
      "Chưa cấu hình Vercel Blob Storage (BLOB_READ_WRITE_TOKEN). Vui lòng kết nối Blob Store trong Vercel Dashboard."
    );
  }

  const safeName = sanitizeFilename(file.name);
  const storedFilename = `${Date.now()}-${safeName}`;

  if (mode === "vercel-blob") {
    const blob = await put(`${BLOB_PREFIX}${storedFilename}`, file, {
      access: "public",
      contentType: file.type,
    });
    return {
      id: blob.url,
      name: extractDisplayName(blob.pathname),
      url: blob.url,
      downloadUrl: blob.downloadUrl,
      size: file.size,
      uploadedAt: new Date().toISOString(),
    };
  }

  await ensureLocalDir();
  const buffer = Buffer.from(await file.arrayBuffer());
  const fullPath = path.join(LOCAL_UPLOAD_DIR, storedFilename);
  await fs.writeFile(fullPath, buffer);
  const encoded = encodeURIComponent(storedFilename);

  return {
    id: storedFilename,
    name: extractDisplayName(storedFilename),
    url: `/api/images/local/${encoded}`,
    downloadUrl: `/api/images/local/${encoded}?download=1`,
    size: buffer.byteLength,
    uploadedAt: new Date().toISOString(),
  };
}

export async function deleteImage(id: string): Promise<void> {
  const mode = getStorageMode();
  if (mode === "unconfigured-vercel") {
    throw new Error(
      "Chưa cấu hình Vercel Blob Storage (BLOB_READ_WRITE_TOKEN)."
    );
  }

  if (mode === "vercel-blob") {
    await del(id);
    return;
  }

  const fullPath = getLocalFilePath(id);
  if (!fullPath) {
    throw new Error("Tên tệp không hợp lệ.");
  }
  await fs.unlink(fullPath);
}
