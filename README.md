# Đoán Xem Ai? (Guess Who Online)

Game **Guess Who** chạy trực tiếp trên trình duyệt web, xây dựng bằng **Vite + React + Socket.io (Node.js)**.

## Tính năng chính
- **Tạo phòng 1v1 bằng mã phòng / link mời** (gửi qua Zalo, Messenger, Discord là vào chơi ngay).
- **Chế độ Solo với Bot thông minh**: Bot tự chọn câu hỏi Có/Không tối ưu để loại trừ nhân vật.
- **Bộ 24 nhân vật minh hoạ có sẵn** (vẽ bằng SVG rõ ràng, không lo lỗi ảnh mạng, khớp 100% với đặc điểm: kính, mũ, râu, ria mép, màu tóc, kiểu tóc, khuyên tai, nụ cười...).
- **Tự tạo bộ nhân vật riêng** bằng cách tải ảnh lên (tự cắt vuông, nén nhẹ, lưu trên trình duyệt và đồng bộ được khi chơi 1v1 online).
- **Lật thẻ 3D mượt mà**, chat & hỏi–đáp nhanh Có/Không ngay trong phòng.

## Cách chạy trên máy (Development)

1. Cài đặt thư viện (nếu chưa cài):
   ```bash
   npm run install:all
   ```

2. Mở **2 terminal** tại thư mục gốc `Guess Who`:
   - Terminal 1 (Backend Socket.io — cổng `3001`):
     ```bash
     npm run dev:server
     ```
   - Terminal 2 (Frontend Vite — cổng `5173`):
     ```bash
     npm run dev:client
     ```

3. Mở trình duyệt tại: `http://localhost:5173`
   *(Mở thêm 1 tab ẩn danh để tự test chế độ 1v1 online!)*

## Build & chạy bản Production

```bash
npm run build
npm start
```
Server Express sẽ tự phục vụ cả frontend đã build và Socket.io tại `http://localhost:3001`.
