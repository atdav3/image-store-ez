import type { Metadata } from "next";
import { Inter } from "next/font/google";
import "./globals.css";

const inter = Inter({ subsets: ["latin", "vietnamese"] });

export const metadata: Metadata = {
  title: "ImageStore — Lưu trữ & Chia sẻ Ảnh Đơn giản",
  description:
    "Website lưu trữ ảnh đơn giản, hỗ trợ tải ảnh lên và tải ảnh xuống nhanh chóng, sẵn sàng triển khai lên Vercel.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="vi">
      <body className={inter.className}>{children}</body>
    </html>
  );
}
