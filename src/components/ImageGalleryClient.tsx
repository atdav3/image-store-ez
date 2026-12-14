"use client";

import React, { useCallback, useMemo, useRef, useState } from "react";
import {
  AlertTriangle,
  Check,
  Copy,
  Download,
  Image as ImageIcon,
  Loader2,
  RefreshCw,
  Search,
  Trash2,
  UploadCloud,
  X,
} from "lucide-react";
import type { StoredImage } from "@/lib/storage";

interface ImageGalleryClientProps {
  initialImages: StoredImage[];
  storageMode: "vercel-blob" | "local" | "unconfigured-vercel";
}

function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

function formatDate(iso: string): string {
  try {
    return new Intl.DateTimeFormat("vi-VN", {
      dateStyle: "short",
      timeStyle: "short",
    }).format(new Date(iso));
  } catch {
    return iso;
  }
}

export default function ImageGalleryClient({
  initialImages,
  storageMode,
}: ImageGalleryClientProps) {
  const [images, setImages] = useState<StoredImage[]>(initialImages);
  const [search, setSearch] = useState("");
  const [isDragging, setIsDragging] = useState(false);
  const [isUploading, setIsUploading] = useState(false);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [previewImage, setPreviewImage] = useState<StoredImage | null>(null);
  const [feedback, setFeedback] = useState<{
    type: "success" | "error";
    message: string;
  } | null>(null);

  const fileInputRef = useRef<HTMLInputElement>(null);

  const showFeedback = useCallback(
    (type: "success" | "error", message: string) => {
      setFeedback({ type, message });
      setTimeout(() => {
        setFeedback((prev) => (prev?.message === message ? null : prev));
      }, 4500);
    },
    []
  );

  const refreshImages = useCallback(async () => {
    setIsRefreshing(true);
    try {
      const res = await fetch("/api/images", { cache: "no-store" });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Không thể tải danh sách ảnh.");
      setImages(data.images ?? []);
    } catch (err) {
      showFeedback(
        "error",
        err instanceof Error ? err.message : "Không thể làm mới danh sách."
      );
    } finally {
      setIsRefreshing(false);
    }
  }, [showFeedback]);

  const handleFilesUpload = useCallback(
    async (fileList: FileList | File[]) => {
      const files = Array.from(fileList);
      if (files.length === 0) return;

      const formData = new FormData();
      for (const file of files) {
        formData.append("files", file);
      }

      setIsUploading(true);
      try {
        const res = await fetch("/api/images", {
          method: "POST",
          body: formData,
        });
        const data = await res.json();
        if (!res.ok) {
          throw new Error(data.error || "Tải ảnh lên thất bại.");
        }
        const newImages: StoredImage[] = data.images ?? [];
        setImages((prev) => [...newImages, ...prev]);
        showFeedback(
          "success",
          `Đã tải lên thành công ${newImages.length} ảnh.`
        );
      } catch (err) {
        showFeedback(
          "error",
          err instanceof Error ? err.message : "Tải ảnh lên thất bại."
        );
      } finally {
        setIsUploading(false);
        if (fileInputRef.current) {
          fileInputRef.current.value = "";
        }
      }
    },
    [showFeedback]
  );

  const handleDelete = useCallback(
    async (image: StoredImage) => {
      if (!window.confirm(`Bạn có chắc muốn xóa ảnh "${image.name}"?`)) {
        return;
      }

      setDeletingId(image.id);
      try {
        const res = await fetch("/api/images", {
          method: "DELETE",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ id: image.id }),
        });
        const data = await res.json();
        if (!res.ok) throw new Error(data.error || "Không thể xóa ảnh.");

        setImages((prev) => prev.filter((item) => item.id !== image.id));
        if (previewImage?.id === image.id) {
          setPreviewImage(null);
        }
        showFeedback("success", `Đã xóa "${image.name}".`);
      } catch (err) {
        showFeedback(
          "error",
          err instanceof Error ? err.message : "Không thể xóa ảnh."
        );
      } finally {
        setDeletingId(null);
      }
    },
    [previewImage, showFeedback]
  );

  const handleCopyLink = useCallback(
    async (image: StoredImage) => {
      try {
        const fullUrl = image.url.startsWith("http")
          ? image.url
          : `${window.location.origin}${image.url}`;
        await navigator.clipboard.writeText(fullUrl);
        setCopiedId(image.id);
        setTimeout(() => setCopiedId(null), 2000);
      } catch {
        showFeedback("error", "Không thể sao chép liên kết.");
      }
    },
    [showFeedback]
  );

  const handleDownload = useCallback(async (image: StoredImage) => {
    try {
      const res = await fetch(image.downloadUrl);
      if (!res.ok) throw new Error("Download failed");
      const blob = await res.blob();
      const objectUrl = URL.createObjectURL(blob);
      const link = document.createElement("a");
      link.href = objectUrl;
      link.download = image.name;
      document.body.appendChild(link);
      link.click();
      link.remove();
      URL.revokeObjectURL(objectUrl);
    } catch {
      window.open(image.downloadUrl, "_blank", "noopener,noreferrer");
    }
  }, []);

  const filteredImages = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return images;
    return images.filter((img) => img.name.toLowerCase().includes(q));
  }, [images, search]);

  return (
    <div className="min-h-screen flex flex-col">
      {/* Header */}
      <header className="sticky top-0 z-30 border-b border-slate-200 bg-white/85 backdrop-blur-md">
        <div className="mx-auto flex max-w-6xl items-center justify-between px-4 py-3.5 sm:px-6">
          <div className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-indigo-600 text-white shadow-sm">
              <ImageIcon className="h-5 w-5" />
            </div>
            <div>
              <h1 className="text-lg font-bold tracking-tight text-slate-900">
                ImageStore
              </h1>
              <p className="text-xs text-slate-500">
                Lưu trữ, tải lên & tải xuống ảnh nhanh chóng
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <span
              className={`hidden sm:inline-flex items-center rounded-full px-2.5 py-1 text-xs font-medium ${
                storageMode === "vercel-blob"
                  ? "bg-emerald-50 text-emerald-700 ring-1 ring-emerald-200"
                  : storageMode === "local"
                  ? "bg-sky-50 text-sky-700 ring-1 ring-sky-200"
                  : "bg-amber-50 text-amber-700 ring-1 ring-amber-200"
              }`}
            >
              {storageMode === "vercel-blob"
                ? "Vercel Blob Storage"
                : storageMode === "local"
                ? "Lưu trữ Local (Dev)"
                : "Chưa cấu hình Vercel Blob"}
            </span>
            <button
              type="button"
              onClick={refreshImages}
              disabled={isRefreshing}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-sm font-medium text-slate-700 shadow-xs transition hover:bg-slate-50 disabled:opacity-50"
              title="Làm mới danh sách"
            >
              <RefreshCw
                className={`h-4 w-4 ${isRefreshing ? "animate-spin" : ""}`}
              />
              <span className="hidden sm:inline">Làm mới</span>
            </button>
          </div>
        </div>
      </header>

      <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-6 sm:px-6 sm:py-8">
        {/* Setup warning if deployed on Vercel without BLOB_READ_WRITE_TOKEN */}
        {storageMode === "unconfigured-vercel" && (
          <div className="mb-6 flex items-start gap-3 rounded-xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-900">
            <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0 text-amber-600" />
            <div>
              <p className="font-semibold">
                Chưa kết nối Vercel Blob Storage
              </p>
              <p className="mt-1 text-amber-800">
                Vào <strong>Vercel Dashboard → Project → Storage → Create Database → Blob</strong> để tạo Blob Store. Vercel sẽ tự động thêm biến môi trường{" "}
                <code className="rounded bg-amber-100 px-1 py-0.5 font-mono text-xs">
                  BLOB_READ_WRITE_TOKEN
                </code>
                , sau đó Redeploy lại ứng dụng.
              </p>
            </div>
          </div>
        )}

        {/* Toast Feedback */}
        {feedback && (
          <div
            className={`mb-6 flex items-center justify-between rounded-xl border px-4 py-3 text-sm font-medium shadow-xs ${
              feedback.type === "success"
                ? "border-emerald-200 bg-emerald-50 text-emerald-800"
                : "border-rose-200 bg-rose-50 text-rose-800"
            }`}
          >
            <span>{feedback.message}</span>
            <button
              type="button"
              onClick={() => setFeedback(null)}
              className="ml-4 rounded p-1 hover:bg-black/5"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        )}

        {/* Upload Dropzone */}
        <section
          onDragOver={(e) => {
            e.preventDefault();
            setIsDragging(true);
          }}
          onDragLeave={() => setIsDragging(false)}
          onDrop={(e) => {
            e.preventDefault();
            setIsDragging(false);
            if (e.dataTransfer.files?.length) {
              handleFilesUpload(e.dataTransfer.files);
            }
          }}
          onClick={() => !isUploading && fileInputRef.current?.click()}
          className={`group relative cursor-pointer rounded-2xl border-2 border-dashed p-8 text-center transition-all ${
            isDragging
              ? "border-indigo-500 bg-indigo-50/70"
              : "border-slate-300 bg-white hover:border-indigo-400 hover:bg-slate-50/60"
          } ${isUploading ? "pointer-events-none opacity-75" : ""}`}
        >
          <input
            ref={fileInputRef}
            type="file"
            accept="image/jpeg,image/png,image/webp,image/gif,image/avif"
            multiple
            className="hidden"
            onChange={(e) => {
              if (e.target.files?.length) {
                handleFilesUpload(e.target.files);
              }
            }}
          />

          <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-indigo-50 text-indigo-600 transition group-hover:scale-105">
            {isUploading ? (
              <Loader2 className="h-7 w-7 animate-spin" />
            ) : (
              <UploadCloud className="h-7 w-7" />
            )}
          </div>

          <h2 className="mt-4 text-base font-semibold text-slate-900">
            {isUploading
              ? "Đang tải ảnh lên..."
              : "Kéo thả ảnh vào đây hoặc nhấn để chọn ảnh"}
          </h2>
          <p className="mt-1.5 text-sm text-slate-500">
            Hỗ trợ JPG, PNG, WEBP, GIF, AVIF • Tối đa 4.5 MB / ảnh • Có thể chọn nhiều ảnh
          </p>
        </section>

        {/* Toolbar */}
        <div className="mt-8 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-center gap-2">
            <h3 className="text-base font-semibold text-slate-900">
              Thư viện ảnh
            </h3>
            <span className="rounded-full bg-slate-200/80 px-2.5 py-0.5 text-xs font-semibold text-slate-700">
              {filteredImages.length}
            </span>
          </div>

          <div className="relative w-full sm:w-72">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Tìm theo tên ảnh..."
              className="w-full rounded-xl border border-slate-200 bg-white py-2 pl-9 pr-3 text-sm text-slate-900 placeholder:text-slate-400 focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
            />
          </div>
        </div>

        {/* Image Grid */}
        {filteredImages.length === 0 ? (
          <div className="mt-6 flex flex-col items-center justify-center rounded-2xl border border-slate-200 bg-white py-16 text-center">
            <div className="flex h-12 w-12 items-center justify-center rounded-full bg-slate-100 text-slate-400">
              <ImageIcon className="h-6 w-6" />
            </div>
            <p className="mt-3 text-sm font-medium text-slate-700">
              {search
                ? "Không tìm thấy ảnh nào khớp với từ khóa."
                : "Chưa có ảnh nào được lưu trữ."}
            </p>
            <p className="mt-1 text-xs text-slate-500">
              {search
                ? "Thử tìm với từ khóa khác."
                : "Hãy tải ảnh đầu tiên của bạn lên bằng khung phía trên."}
            </p>
          </div>
        ) : (
          <div className="mt-5 grid grid-cols-1 gap-4 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4">
            {filteredImages.map((image) => (
              <div
                key={image.id}
                className="group overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-xs transition hover:shadow-md"
              >
                <div
                  onClick={() => setPreviewImage(image)}
                  className="relative aspect-4/3 cursor-pointer overflow-hidden bg-slate-100"
                >
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={image.url}
                    alt={image.name}
                    loading="lazy"
                    className="h-full w-full object-cover transition duration-300 group-hover:scale-105"
                  />
                </div>

                <div className="p-3">
                  <p
                    className="truncate text-sm font-medium text-slate-900"
                    title={image.name}
                  >
                    {image.name}
                  </p>
                  <p className="mt-0.5 text-xs text-slate-500">
                    {formatBytes(image.size)} • {formatDate(image.uploadedAt)}
                  </p>

                  <div className="mt-3 flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => handleDownload(image)}
                      className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-lg bg-indigo-600 px-2.5 py-1.5 text-xs font-medium text-white transition hover:bg-indigo-700"
                    >
                      <Download className="h-3.5 w-3.5" />
                      Tải xuống
                    </button>

                    <button
                      type="button"
                      onClick={() => handleCopyLink(image)}
                      className="inline-flex items-center justify-center rounded-lg border border-slate-200 p-1.5 text-slate-600 transition hover:bg-slate-100"
                      title="Sao chép liên kết"
                    >
                      {copiedId === image.id ? (
                        <Check className="h-4 w-4 text-emerald-600" />
                      ) : (
                        <Copy className="h-4 w-4" />
                      )}
                    </button>

                    <button
                      type="button"
                      onClick={() => handleDelete(image)}
                      disabled={deletingId === image.id}
                      className="inline-flex items-center justify-center rounded-lg border border-slate-200 p-1.5 text-slate-600 transition hover:border-rose-200 hover:bg-rose-50 hover:text-rose-600 disabled:opacity-50"
                      title="Xóa ảnh"
                    >
                      {deletingId === image.id ? (
                        <Loader2 className="h-4 w-4 animate-spin" />
                      ) : (
                        <Trash2 className="h-4 w-4" />
                      )}
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </main>

      {/* Lightbox Modal */}
      {previewImage && (
        <div
          onClick={() => setPreviewImage(null)}
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/80 p-4 backdrop-blur-xs"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="relative flex max-h-[90vh] w-full max-w-4xl flex-col overflow-hidden rounded-2xl bg-white shadow-2xl"
          >
            <div className="flex items-center justify-between border-b border-slate-200 px-4 py-3">
              <div className="min-w-0 pr-4">
                <p className="truncate text-sm font-semibold text-slate-900">
                  {previewImage.name}
                </p>
                <p className="text-xs text-slate-500">
                  {formatBytes(previewImage.size)} •{" "}
                  {formatDate(previewImage.uploadedAt)}
                </p>
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => handleDownload(previewImage)}
                  className="inline-flex items-center gap-1.5 rounded-lg bg-indigo-600 px-3 py-1.5 text-xs font-medium text-white hover:bg-indigo-700"
                >
                  <Download className="h-3.5 w-3.5" />
                  Tải xuống
                </button>
                <button
                  type="button"
                  onClick={() => setPreviewImage(null)}
                  className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100"
                >
                  <X className="h-5 w-5" />
                </button>
              </div>
            </div>

            <div className="flex flex-1 items-center justify-center overflow-auto bg-slate-900 p-4">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={previewImage.url}
                alt={previewImage.name}
                className="max-h-[72vh] max-w-full rounded-lg object-contain"
              />
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
