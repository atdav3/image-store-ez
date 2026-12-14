import { NextRequest, NextResponse } from "next/server";
import fs from "node:fs/promises";
import path from "node:path";
import { getLocalFilePath } from "@/lib/storage";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const MIME_BY_EXT: Record<string, string> = {
  ".jpg": "image/jpeg",
  ".jpeg": "image/jpeg",
  ".png": "image/png",
  ".webp": "image/webp",
  ".gif": "image/gif",
  ".avif": "image/avif",
};

export async function GET(
  request: NextRequest,
  context: { params: Promise<{ filename: string }> }
) {
  try {
    const { filename } = await context.params;
    const decoded = decodeURIComponent(filename);
    const fullPath = getLocalFilePath(decoded);

    if (!fullPath) {
      return NextResponse.json({ error: "Tên tệp không hợp lệ." }, { status: 400 });
    }

    const fileBuffer = await fs.readFile(fullPath);
    const ext = path.extname(decoded).toLowerCase();
    const contentType = MIME_BY_EXT[ext] ?? "application/octet-stream";
    const isDownload = request.nextUrl.searchParams.get("download") === "1";

    const headers = new Headers();
    headers.set("Content-Type", contentType);
    headers.set("Cache-Control", "public, max-age=31536000, immutable");

    if (isDownload) {
      const displayName = decoded.replace(/^\d+-/, "");
      headers.set(
        "Content-Disposition",
        `attachment; filename*=UTF-8''${encodeURIComponent(displayName)}`
      );
    }

    return new NextResponse(fileBuffer, { status: 200, headers });
  } catch {
    return NextResponse.json({ error: "Không tìm thấy ảnh." }, { status: 404 });
  }
}
