# ImageStore — Website Lưu trữ Ảnh Đơn giản

Website lưu trữ ảnh đơn giản xây dựng bằng **Next.js (App Router)**, **Tailwind CSS** và **Vercel Blob**.

## Tính năng

- **Tải ảnh lên (Upload)**: Kéo thả hoặc chọn nhiều ảnh cùng lúc (JPG, PNG, WEBP, GIF, AVIF, tối đa 4.5 MB/ảnh).
- **Tải ảnh xuống (Download)**: Tải trực tiếp ảnh về máy từ thẻ ảnh hoặc cửa sổ xem trước.
- **Xem trước & Quản lý**: Xem ảnh toàn màn hình (Lightbox), tìm kiếm theo tên ảnh, sao chép liên kết và xóa ảnh.
- **Tự động chuyển đổi môi trường lưu trữ**:
  - **Local (máy cá nhân)**: Tự động lưu ảnh vào thư mục `.local-uploads/` khi chưa cấu hình `BLOB_READ_WRITE_TOKEN`.
  - **Vercel (Production)**: Lưu trữ bền vững trên **Vercel Blob Storage**.

## Chạy ở máy cá nhân (Local)

```bash
npm install
npm run dev
```

Mở trình duyệt tại `http://localhost:3000`.

## Đưa lên Vercel (Deploy)

1. Đưa mã nguồn lên GitHub / GitLab / Bitbucket (hoặc dùng `npx vercel`).
2. Vào **Vercel Dashboard** → **Add New Project** → Chọn repository này → Nhấn **Deploy**.
3. Sau khi deploy xong, vào dự án trên Vercel → tab **Storage** → **Create Database** → chọn **Blob**.
4. Kết nối Blob Store với dự án (Vercel sẽ tự thêm biến môi trường `BLOB_READ_WRITE_TOKEN`).
5. Vào tab **Deployments** → **Redeploy** bản mới nhất để kích hoạt lưu trữ Vercel Blob.
