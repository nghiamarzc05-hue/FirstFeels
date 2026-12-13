# FirstFeels — Ghi lại cảm giác lần đầu của bạn

Ứng dụng web mobile-first **MERN** (MongoDB · Express · React · Node.js) giúp bạn "đóng băng" cảm giác lần đầu trải nghiệm một việc trước khi nó bị quên mất sau khi đã quen — kết hợp nhật kí hằng ngày, quản lí chi tiêu riêng tư, thư viện chia sẻ kinh nghiệm, và góc quản lý cá nhân (việc làm, sức khoẻ, ăn uống).

- **Live:** https://firstfeels.vercel.app
- **Phong cách:** Nền kem ấm, thẻ bo tròn mềm, tiêu đề serif (`Lora`), điểm nhấn đất nung, giọng văn chậm rãi và **riêng tư mặc định**.
- **Hành trình phát triển:** FirstFeels được ươm mầm và phát triển trên nền tảng kiến trúc MERN đa người dùng của dự án [TodoXM-app](https://github.com/nghiamarzc05-hue/TodoXM-app) — dự án đầu tay tự học qua YouTube ([MTikCode — Fullstack MERN](https://www.youtube.com/watch?v=L3a9c8M55Fo)), từ bài thực hành quản lý công việc vươn mình thành một cuốn sổ "sống chậm" giữ trọn những cảm giác lần đầu.

---

## Tính năng chính

### 1. Trang chủ (Dashboard)
- Tổng hợp nhanh trong ngày/tuần/tháng: số việc chưa xong & việc ưu tiên cao nhất, buổi tập & giấc ngủ trong tuần, tiến trình protein & ngân sách ăn uống trong ngày, cảm xúc lần đầu gần nhất và thu/chi tháng hiện tại.

### 2. Cảm xúc (Thẻ "Lần đầu" & Album Trước / Sau)
- **Tạo thẻ Lần đầu:** Việc gì lần đầu, *Trước đó mình tưởng…*, *Thật ra cảm giác là…*, thanh trượt mức độ lạ dạng phần trăm (`0–100%`), hẹn ngày viết phần Sau (`1 tuần`, `2 tuần`, `1 tháng`, `3 tháng`, tự chọn ngày), đính kèm ảnh (tối đa 4 ảnh/thẻ).
- **Quyền riêng tư 3 nấc:** *Riêng tư* (mặc định), *Vòng tròn riêng tư* (nhóm bạn thân/gia đình theo email), hoặc *Chia sẻ lên Thư viện* (chỉ hiện chip chọn chủ đề khi bật chia sẻ).
- **Album Trước / Sau:** Thẻ đến hạn hiện trạng thái chờ viết phần Sau ngay trên thẻ; sau khi viết xong sẽ khép cặp Trước / Sau kèm thanh so sánh độ lạ `%`.
- **Nhìn lại hành trình:** *Ngày này các năm trước* (nhiều năm), *Đường cong cảm xúc* (3 chế độ: 4 tuần / Theo tháng / Theo chủ đề), *Tổng kết năm*, *Gợi ý lần đầu mới*, và **Cuốn sổ Lần đầu** hỗ trợ in / xuất PDF.

### 3. Nhật kí
- Tối đa 1 bài/ngày cho mỗi tài khoản (`upsert` theo ngày), hỗ trợ văn bản, tâm trạng và đính kèm tối đa 4 ảnh (tự nén phía trình duyệt hoặc dán URL).
- Tìm kiếm theo từ khoá và lọc theo tháng.

### 4. Quản lí chi tiêu (Riêng tư tuyệt đối)
- Mặc định đơn vị **Yên Nhật (`¥`)**, cho phép chuyển đổi nhanh sang **Việt Nam Đồng (`₫`)** hoặc **Đô la Mỹ (`$`)** (lưu đồng bộ theo tài khoản). Có banner khóa *"Mục này chỉ mình bạn thấy"*.
- **Không có API hay nút chia sẻ** trong mọi trường hợp; dữ liệu cô lập hoàn toàn theo tài khoản.
- Tổng kết tháng (Tổng thu / Tổng chi / Còn lại), chi theo danh mục, khai báo khoản cố định lặp lại hằng tháng và giao dịch gần đây.

### 5. Quản lý cá nhân (Sức khoẻ · Việc làm · Ăn uống)
- **Sức khoẻ:** Ghi buổi tập (kèm nút nhanh *Tập xong*), giấc ngủ, cân nặng và biểu đồ tuần.
- **Việc làm:** Chấm điểm ưu tiên theo trọng số **50% tác động / 30% gấp / 20% phù hợp**, tự động xếp hạng việc cần làm và đánh dấu quá hạn.
- **Ăn uống:** Theo dõi lượng protein & ngân sách ăn uống hằng ngày kèm gợi ý món ăn phù hợp phần ngân sách/protein còn thiếu.

### 6. Thư viện chia sẻ
- Chỉ hiển thị các thẻ đã bật chia sẻ công khai hoặc thuộc Vòng tròn riêng tư của bạn.
- Trình bày 2 khối tách riêng *Trước đó tưởng* / *Thật ra cảm giác là*, lọc theo chủ đề, tìm kiếm từ khoá, sắp xếp mới nhất / nhiều tim nhất, thả tim, trả lời tự do, **Bookmark riêng tư** (*Đã lưu*) và **Follow nhẹ** tác giả (không có DM hay bảng xếp hạng).

### 7. Tiện ích & PWA
- Tài khoản Email + Mật khẩu (`bcryptjs` + JWT) và hỗ trợ đăng nhập Google (khi cấu hình OAuth).
- Thông báo trong app (nhắc thẻ đến hạn, lượt tim, trả lời mới, bài mới từ người đang theo dõi) & Service Worker PWA (`manifest.webmanifest`, `sw.js`, shortcut `/?quick=1`).
- Ghi offline trước, tự động đồng bộ khi có mạng lại (cô lập hàng đợi theo từng tài khoản).
- Xuất toàn bộ thẻ cảm xúc & nhật kí ra file JSON; Cài đặt cá nhân (đổi tên, đổi mật khẩu, giao diện sáng/tối/hệ thống, đa ngôn ngữ **VI / JP / EN**).

---

## Công nghệ sử dụng

- **Frontend:** React 19, Vite 6, Axios, CSS custom properties (nền kem / tối dịu), PWA + Service Worker.
- **Backend:** Node.js, Express 4, Mongoose 8, `bcryptjs`, `jsonwebtoken`.
- **Database:** MongoDB Atlas (có chế độ fallback lưu trữ local/in-memory tại `backend/.data/local-db.json` khi chưa cấu hình `MONGO_URI`).
- **Deploy:** Vercel (`vercel.json` + serverless entry `api/index.js`).

---

## Cấu trúc thư mục

```text
api/
  index.js              # Entry serverless cho Vercel
backend/
  src/
    config/             # Kết nối MongoDB & memoryStore local
    controllers/        # Xử lý logic auth, feelings, diary, money, share, life, dashboard, notifications, circles
    lib/                # Helpers (dates, priority, validators, lifeStore, foodCatalog)
    middleware/         # Xác thực JWT (requireAuth)
    models/             # Mongoose schemas
    routes/             # Express routers (/api/*)
    server.js           # Khởi tạo Express app
frontend/
  public/               # PWA manifest, Service Worker (sw.js), icon.svg
  src/
    components/         # Các màn hình & component UI
    lib/                # Axios client, i18n (VI/JP/EN), offlineQueue, utils, constants
scripts/
  dev.mjs               # Chạy đồng thời backend + frontend
  smoke-api.mjs         # Bộ kiểm tra tự động API (npm run smoke)
  reset-password.mjs    # Đặt lại mật khẩu an toàn từ CLI
vercel.json             # Cấu hình build và rewrite trên Vercel
```

---

## Biến môi trường

Xem mẫu tại [.env.example](.env.example) và [backend/.env.example](backend/.env.example):

| Biến | Mô tả |
|---|---|
| `MONGO_URI` | Chuỗi kết nối MongoDB Atlas (nên để tên DB `/firstfeels` ở cuối; để trống khi chạy local in-memory) |
| `JWT_SECRET` | Chuỗi bí mật ký JWT phiên đăng nhập |
| `PORT` | Cổng chạy backend local (mặc định `5001`) |
| `CLIENT_URL` | Origin frontend được phép CORS |
| `VITE_GOOGLE_CLIENT_ID` | *(Tuỳ chọn)* Client ID Google OAuth nếu bật đăng nhập Google thật |
| `GOOGLE_CLIENT_ID` | *(Tuỳ chọn)* Client ID phía backend để xác thực Google ID Token |

---

## Cách chạy ở máy Local

### 1. Cài đặt dependencies
```bash
npm run install:all
```

### 2. Chạy cả Backend & Frontend
```bash
npm run dev
```
Hoặc chạy riêng từng phần:
```bash
npm run dev:backend    # http://localhost:5001
npm run dev:frontend   # http://localhost:5173
```

### 3. Kiểm tra tự động & Build
```bash
npm run smoke          # Chạy smoke test API (backend phải đang bật hoặc script tự kiểm)
npm run build          # Build production frontend (frontend/dist)
```

---

## Deploy lên Vercel

1. Import repository `nghiamarzc05-hue/FirstFeels` vào Vercel.
2. Cấu hình **Environment Variables** cho môi trường `Production`:
   - `MONGO_URI` (trỏ tới database `/firstfeels`)
   - `JWT_SECRET`
3. Deploy — Vercel tự dùng `vercel.json` để build `frontend/dist` và định tuyến `/api/*` tới `api/index.js`.
