# FirstFeels — Ghi chú triển khai & Tổng kết (NOTES.md)

## 1. Tổng kết bản v1 — Đã hoàn thành những gì?

Toàn bộ chức năng và quy tắc trong [FirstFeels — Brief triển khai.md](file:///c:/Users/nghia/Desktop/FirtsFeels/FirstFeels%20%E2%80%94%20Brief%20tri%E1%BB%83n%20khai.md), [FirstFeels — Miêu tả giao diện.md](file:///c:/Users/nghia/Desktop/FirtsFeels/FirstFeels%20%E2%80%94%20Mi%C3%AAu%20t%E1%BA%A3%20giao%20di%E1%BB%87n.md) và [FirstFeels — Demo giao diện.html](file:///c:/Users/nghia/Desktop/FirtsFeels/FirstFeels%20%E2%80%94%20Demo%20giao%20di%E1%BB%87n.html) đã được triển khai theo đúng thứ tự mục 7:

1. **Khung app + Tài khoản + Điều hướng 4 mục:**
   - Stack MERN đồng bộ mô hình `TodoXM-app`: Express + Mongoose + bcryptjs + JWT (`14d`), React 19 + Vite, cấu trúc `backend/`, `frontend/`, `api/index.js` và `vercel.json`.
   - Đăng ký / đăng nhập bằng Email + Mật khẩu + Tên hiển thị (`displayName`), lưu phiên bằng JWT ở `localStorage`, tự khôi phục phiên qua `GET /api/auth/me`.
   - Giao diện mobile-first tiếng Việt bám sát bản demo: nền kem (`#f3ede3`), thẻ bo tròn mềm (`20px`), tiêu đề serif `Lora`, font nội dung `Be Vietnam Pro`, điểm nhấn đất nung (`#cf4517`) & xanh teal (`#0e7a66`), hỗ trợ giao diện sáng/tối.
   - Thanh điều hướng cố định dưới đáy gồm 4 mục: **Cảm xúc** (mục chính), **Nhật kí**, **Chi tiêu**, **Chia sẻ**.
2. **Mục Cảm xúc:** Thẻ *"Ngày này năm trước"*, form tạo thẻ *"Lần đầu"* (mức độ lạ lưu dạng `%` `0–100`, hẹn viết phần Sau, công tắc chia sẻ mặc định TẮT — bật mới hiện chip chủ đề), biểu đồ đường cong cảm xúc 4 tuần gần nhất, Album Trước/Sau với trạng thái *"Đến hạn — chờ viết phần Sau"* và nút *"Viết phần Sau ngay"*.
3. **Mục Quản lí chi tiêu (RIÊNG TƯ TUYỆT ĐỐI):** Đơn vị tiền tệ Yên Nhật (`¥`), banner *"Mục này chỉ mình bạn thấy"*, tuyệt đối không có API hay nút chia sẻ, cô lập dữ liệu theo `userId` (trả `404` nếu truy cập chéo), tổng kết tháng (Tổng thu / Tổng chi / Còn lại), chi theo danh mục, khoản cố định lặp lại hằng tháng và giao dịch gần đây.
4. **Mục Nhật kí:** Tối đa 1 bài/ngày theo người dùng (`upsert`), hỗ trợ chữ + tối đa 4 ảnh/bài (nén ảnh phía trình duyệt hoặc dán URL).
5. **Mục Chia sẻ (Thư viện):** Hiển thị các thẻ đã bật chia sẻ, lọc theo chủ đề, trình bày 2 khối *"Trước đó tưởng"* / *"Thật ra cảm giác là"*, mức độ lạ `%`, thả tim (1 lần/tài khoản/thẻ) và trả lời tự do dưới mỗi thẻ.
6. **PWA & Local/In-memory:** Cấu hình `manifest.webmanifest`, `icon.svg`, `.env.example`, và tự động dùng lưu trữ local (`backend/.data/local-db.json`) khi `MONGO_URI` chưa cấu hình.

---

## 2. Tổng kết bản v2 — Đã hoàn thành những gì?

Triển khai đầy đủ theo [FirstFeels — Brief v2.md](file:///c:/Users/nghia/Desktop/FirtsFeels/FirstFeels%20%E2%80%94%20Brief%20v2.md):

- **Thông báo trong app (`/api/notifications`):** chuông thông báo trên thanh trên cùng báo thẻ tới hạn viết phần Sau (`due_card`), thông báo khi có người thả tim (`like`) hoặc trả lời (`reply`) thẻ mình đã chia sẻ.
- **An toàn dữ liệu:**
  - Nút **Xuất** tải về toàn bộ dữ liệu cá nhân (thẻ cảm xúc + nhật kí) dạng file JSON (`GET /api/notifications/export`).
  - **Ghi offline trước, đồng bộ sau:** khi mất mạng (`!navigator.onLine` hoặc lỗi kết nối), tạo thẻ cảm xúc và viết nhật kí được lưu vào hàng đợi `localStorage` (`firstfeels-offline-queue`) và tự động đồng bộ khi có mạng lại hoặc bấm *"Đồng bộ ngay"*.
- **Thư viện mạnh hơn:** tìm kiếm theo từ khóa (`?q=...`), sắp xếp theo nhiều tim nhất (`?sort=top`) hoặc mới nhất, và thẻ cảm xúc đính kèm được tối đa 4 ảnh (hiển thị cả trong Album và Thư viện).
- **Tiện ích:** đăng nhập bằng Google (`POST /api/auth/google` — hỗ trợ verify `id_token` Google OAuth khi cấu hình `GOOGLE_CLIENT_ID`, và chế độ đăng nhập nhanh bằng email Google ở local dev); biểu đồ đường cong cảm xúc hỗ trợ 3 chế độ xem (**4 tuần**, **Theo tháng**, **Theo chủ đề**).

---

## 3. Tổng kết bản v3 — Đã hoàn thành những gì?

Triển khai đầy đủ theo [FirstFeels — Brief v3.md](file:///c:/Users/nghia/Desktop/FirtsFeels/FirstFeels%20%E2%80%94%20Brief%20v3.md):

- **Vòng tròn riêng tư (`/api/circles`):** nâng cấp quyền riêng tư thẻ thành 3 nấc (**Riêng tư**, **Vòng tròn riêng tư**, **Chia sẻ lên Thư viện**). Người dùng tạo nhóm (Bạn thân, Gia đình…) theo email thành viên và chia sẻ thẻ chỉ cho các thành viên trong vòng tròn đó đọc/tim/trả lời.
- **Follow nhẹ (`/api/share/follow/:targetUserId`):** theo dõi tác giả mình thích trong Thư viện, lọc xem thẻ của người đang theo dõi (`scope=following`), nhận thông báo khi họ có thẻ công khai mới (`new_shared_card`). Không feed thuật toán, không bảng xếp hạng, không DM.
- **Nhìn lại kiểu "hành trình":**
  - *"Ngày này các năm trước"* mở rộng hiển thị kỉ niệm nhiều năm trước.
  - *"Tổng kết cuối năm"* (`GET /api/feelings/year-review`): tổng số lần đầu trong năm, số cặp Trước/Sau đã hoàn thành, lần đầu lạ nhất, lần đầu đáng nhớ nhất.
- **Gợi ý lần đầu mới:** danh sách gợi ý trải nghiệm theo chủ đề ngay ở mục Cảm xúc, bấm *"Thử ngay"* để điền nhanh vào form tạo thẻ.
- **Widget ghi nhanh & Đa ngôn ngữ:** cấu hình PWA `shortcuts` (`/?quick=1`) tự focus vào ô tạo thẻ nhanh; thêm bộ chuyển ngôn ngữ **VI / JP / EN** ngay trên thanh trên cùng.

---

## 3b. Bản nâng cấp tiếp theo (PWA sâu hơn, Tìm kiếm Album/Nhật kí & Đa ngôn ngữ toàn app)

- **Service Worker PWA & Nhắc nhở (`frontend/public/sw.js`):** hỗ trợ cache app shell offline, nhận sự kiện `push` (Web Push) và `notificationclick`, kết hợp Notification API trình duyệt nhắc khi có thẻ đến hạn viết phần Sau.
- **Cài đặt cá nhân (`SettingsModal.jsx`, `PATCH /api/auth/me`, `POST /api/auth/push-subscribe`):** đổi tên hiển thị, đổi mật khẩu, bật/tắt nhắc nhở trình duyệt, chọn ngôn ngữ mặc định (`vi` / `ja` / `en`) và giao diện (`system` / `light` / `dark`).
- **Tìm kiếm & Lọc sâu hơn:** thêm ô tìm kiếm từ khóa trong **Album Trước/Sau** và tìm kiếm từ khóa + lọc theo tháng trong **Nhật kí**.
- **Đa ngôn ngữ toàn app (`frontend/src/lib/i18n.js`):** mở rộng từ điển đầy đủ cho các màn hình **Đăng nhập/Đăng ký**, **Cảm xúc**, **Nhật kí**, **Chi tiêu**, **Chia sẻ**, **Thông báo** và **Cài đặt** bằng Tiếng Việt, Tiếng Nhật (`日本語`) và Tiếng Anh (`English`).
- **Cuốn sổ Lần đầu & Bookmark riêng tư:**
  - **Bookmark riêng tư (`POST /api/share/:id/bookmark`):** lưu lại các thẻ hay trong Thư viện để đọc lại riêng tư qua bộ lọc *"Đã lưu"* (`scope=bookmarked`).
  - **Cuốn sổ Lần đầu (`MemoryBookModal.jsx`):** trình bày hành trình cặp Trước/Sau + ảnh theo bố cục kỷ niệm trang nhã và hỗ trợ **In / Xuất PDF** (`@media print`).

---

## 4. Các quyết định tự chọn & Còn thiếu gì

- **Google Login ở local:** Vì không dùng tài khoản/mật khẩu thật hay OAuth secret ngoài, `POST /api/auth/google` hỗ trợ xác thực `id_token` của Google khi có `GOOGLE_CLIENT_ID`, đồng thời ở môi trường local dev cho phép nhập nhanh email Google để kiểm thử ngay.
- **Đa ngôn ngữ VI/JP/EN:** Đã dịch các nhãn chính (tagline, thanh điều hướng 4 mục, tiêu đề form tạo thẻ, nút lưu). Các đoạn giải thích phụ sâu hơn giữ tiếng Việt ấm áp mặc định để hoàn thiện dần nếu mở rộng cho bạn bè quốc tế.
- **Chưa deploy lên Vercel** theo đúng yêu cầu giữ ở local.

---

## 5. Cách chạy ứng dụng ở máy Local

1. **Cấu hình `.env`:** File `backend/.env` đã được tạo sẵn (mẫu ở `.env.example` và `backend/.env.example`) với `MONGO_URI=` (chế độ local/in-memory chạy ngay) và `JWT_SECRET=firstfeels-local-dev-secret-2026`.
2. **Chạy Backend (cổng `5001`):**
   ```bash
   cd backend
   npm install
   npm run dev
   ```
3. **Chạy Frontend (cổng `5173`):**
   ```bash
   cd frontend
   npm install
   npm run dev
   ```
4. Mở trình duyệt tại `http://localhost:5173`.
5. **Kiểm tra build production frontend:**
   ```bash
   cd frontend
   npm run build
   ```
