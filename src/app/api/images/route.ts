import { NextRequest, NextResponse } from "next/server";
import {
  deleteImage,
  getStorageMode,
  listImages,
  uploadImage,
} from "@/lib/storage";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET() {
  try {
    const mode = getStorageMode();
    const images = await listImages();
    return NextResponse.json({ images, mode });
  } catch (error) {
    const message =
      error instanceof Error ? error.message : "Không thể tải danh sách ảnh.";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}

export async function POST(request: NextRequest) {
  try {
    const formData = await request.formData();
    const files = formData
      .getAll("files")
      .filter((item): item is File => item instanceof File);

    const singleFile = formData.get("file");
    if (singleFile instanceof File) {
      files.push(singleFile);
    }

    if (files.length === 0) {
      return NextResponse.json(
        { error: "Vui lòng chọn ít nhất 1 tệp ảnh." },
        { status: 400 }
      );
    }

    const uploaded = [];
    for (const file of files) {
      const saved = await uploadImage(file);
      uploaded.push(saved);
    }

    return NextResponse.json({ images: uploaded }, { status: 201 });
  } catch (error) {
    const message =
      error instanceof Error ? error.message : "Tải ảnh lên thất bại.";
    return NextResponse.json({ error: message }, { status: 400 });
  }
}

export async function DELETE(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    let id = searchParams.get("id");

    if (!id) {
      const body = (await request.json().catch(() => null)) as {
        id?: string;
      } | null;
      id = body?.id ?? null;
    }

    if (!id) {
      return NextResponse.json(
        { error: "Thiếu mã ảnh cần xóa." },
        { status: 400 }
      );
    }

    await deleteImage(id);
    return NextResponse.json({ ok: true });
  } catch (error) {
    const message =
      error instanceof Error ? error.message : "Không thể xóa ảnh.";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
