# FirstFeels — Brief triển khai v1

> Cập nhật 2026-12-02: brief này đã được chỉnh cho khớp với bản demo hiện tại — bản demo "gom điểm mạnh" của các bản Út/Grok/Claude/GPT/Gemini/Manus (file "FirstFeels — Demo giao diện.html" cùng thư mục Drive này là bản chuẩn để đối chiếu giao diện).

## 1. Tổng quan

- **Tên app:** FirstFeels — "Ghi lại cảm giác lần đầu của bạn."
- **Ý tưởng cốt lõi:** Khi đã hiểu/quen một việc rồi, người ta không còn nhớ nổi cảm giác lúc mình chưa hiểu nó. FirstFeels cho người dùng "đóng băng" cảm giác lần đầu đó (trước khi trải qua mình tưởng tượng sao, trải qua rồi cảm giác thật thế nào), hẹn ngày quay lại viết tiếp cảm giác "sau khi đã quen", tạo thành cặp Trước/Sau. Đây là điểm khác biệt chính, mọi tính năng khác xoay quanh nó.
- **Đối tượng:** Nghĩa dùng cho bản thân trước; kiến trúc đa người dùng ngay từ đầu để sau này người khác tham gia được mà không phải làm lại.
- **Giao diện chuẩn:** bám theo bản demo hiện tại (file "FirstFeels — Demo giao diện.html" cùng thư mục Drive; mô tả bằng chữ ở file "FirstFeels — Miêu tả giao diện"). Mobile-first, tiếng Việt.
- **Phong cách hình ảnh (theo bản demo hiện tại):** nền kem, thẻ pastel bo tròn mềm, tiêu đề lớn dùng font serif (Lora), điểm nhấn màu đất nung, giọng văn ấm áp, chậm rãi — cảm giác "sống chậm", không phán xét.

## 2. Công nghệ

- Bộ **MERN** giống TodoXM-app: MongoDB + Express + React + Node.js.
- Tài khoản: đăng ký/đăng nhập bằng email + mật khẩu (băm bcrypt), JWT phiên đăng nhập — làm giống hệ thống tài khoản của TodoXM-app.
- Deploy: Vercel (frontend + backend như TodoXM-app), PWA cài lên màn hình điện thoại được.
- Ảnh: v1 cho phép đính kèm vài ảnh/bài nhật ký; lưu ảnh dạng URL/base64 gọn nhẹ, chưa cần dịch vụ lưu trữ riêng.

## 3. Cấu trúc app

Thanh điều hướng cố định ở dưới, 4 mục: **Cảm xúc** (mục chính, màn hình mặc định khi mở app), **Nhật kí**, **Chi tiêu**, **Chia sẻ**.

### 3.1. Mục Cảm xúc (mục chính)

- **Thẻ "Ngày này năm trước":** đầu trang hiện lại thẻ cảm xúc người dùng đã ghi đúng ngày này năm trước (nếu có).
- **Tạo thẻ "Lần đầu"** với các trường:
  - Việc gì lần đầu? (tiêu đề việc trải nghiệm)
  - Trước đó mình tưởng nó sẽ... (tưởng tượng trước khi trải qua)
  - Thật ra cảm giác là... (cảm giác thật sau khi trải qua)
  - Mức độ lạ: thang trượt "lạ hoắc ↔ quen thuộc", hiển thị và lưu dạng phần trăm (0–100%)
  - Hẹn viết phần Sau: chọn mốc 1 tuần / 1 tháng / tự chọn ngày
  - Công tắc chia sẻ lên thư viện: **mặc định TẮT**. Khi BẬT công tắc này mới hiện chip chọn chủ đề (học tập, công việc, du lịch, cuộc sống...) để người dùng chọn 1 chủ đề cho thẻ trong thư viện.
- **Album Trước/Sau:** danh sách thẻ của người dùng, mới nhất trước.
  - Thẻ tới hạn hẹn mà chưa có phần Sau: trạng thái "Đến hạn", có nút "Viết phần Sau ngay" mở form ngay trên thẻ; phần Sau gồm: cảm giác bây giờ sau khi đã quen + mức độ lạ hiện tại.
  - Thẻ đã có phần Sau: hiển thị cặp Trước/Sau cùng nhau, có mốc thời gian giữa hai phần.
- **Đường cong cảm xúc:** biểu đồ đường theo tuần (4 tuần gần nhất) từ mức độ lạ/cảm xúc của các thẻ đã ghi.
- **Lọc theo chủ đề** và xem riêng tất cả thẻ "Lần đầu" như một album.

### 3.2. Mục Nhật kí (mục phụ)

- Mỗi ngày tối đa 1 bài nhật ký: nội dung chữ + vài ảnh.
- Danh sách bài theo ngày, mới nhất trước; thêm/sửa bài của chính mình.

### 3.3. Mục Quản lí chi tiêu (mục phụ — RIÊNG TƯ TUYỆT ĐỐI)

- Giao dịch thu/chi: số tiền, loại (thu/chi), danh mục, ngày, ghi chú.
- Khoản cố định lặp lại hằng tháng (tiền nhà, điện thoại...): khai báo 1 lần, tự tính vào tổng kết tháng.
- Tổng kết tháng hiện tại: tổng thu / tổng chi / còn lại + chi theo danh mục + giao dịch gần đây.
- **Không có bất kỳ API hay nút chia sẻ nào cho dữ liệu chi tiêu.** Banner trong mục ghi rõ "Mục này chỉ mình bạn thấy".

### 3.4. Mục Chia sẻ (thư viện kinh nghiệm)

- Hiển thị các thẻ "Lần đầu" của mọi người dùng **đã bật công tắc chia sẻ**; thẻ bật chia sẻ là tự xuất hiện trong thư viện. Có chip lọc theo chủ đề.
- Cách trình bày mỗi thẻ trong thư viện (theo bản demo hiện tại): hai khối tách riêng "Trước đó tưởng" và "Thật ra cảm giác là", kèm mức độ lạ dạng % và số tim.
- Thả tim (mỗi tài khoản 1 lần/thẻ) và **trả lời tự do**: dưới mỗi thẻ có khung trả lời, người đọc gõ nội dung tự do để rep người đăng; các câu trả lời hiện ngay dưới thẻ và người đăng xem được hết. Chưa có follow, chưa có feed cá nhân hóa, chưa có nhắn tin riêng (DM).
- Không hiển thị dữ liệu nhật ký hay chi tiêu của bất kỳ ai trong mục này.

## 4. Mô hình dữ liệu (gợi ý)

- **User:** email, passwordHash, displayName, createdAt.
- **FeelingCard:** userId, title (việc gì lần đầu), imagined (trước đó tưởng...), actualFeeling (thật ra cảm giác...), strangeLevel (0–100, phần trăm độ lạ), topic, followUpDate, afterFeeling (phần Sau, có thể trống), afterStrangeLevel (0–100), shared (boolean, mặc định false), likes (danh sách userId), createdAt.
- **CardReply:** cardId, userId, content, createdAt. (Câu trả lời tự do dưới thẻ đã chia sẻ.)
- **DiaryEntry:** userId, date (duy nhất theo user + ngày), content, photos[], createdAt.
- **Transaction:** userId, type (thu/chi), amount, category, date, note.
- **RecurringCost:** userId, name, amount, type, dayOfMonth, category.

## 5. Quy tắc riêng tư (bắt buộc)

- Mọi dữ liệu mặc định là riêng tư; người dùng chỉ xem được dữ liệu của chính mình (kiểm tra quyền theo userId ở mọi API, giống cách TodoXM-app trả 404 khi truy cập dữ liệu của người khác).
- Thẻ cảm xúc chỉ xuất hiện ở mục Chia sẻ khi chính chủ bật `shared = true`; tắt lại là rút khỏi thư viện ngay.
- Chi tiêu: không chia sẻ trong mọi trường hợp.

## 6. Ngoài phạm vi v1

- Follow, nhắn tin riêng (DM) giữa người dùng. (Trả lời tự do dưới thẻ chia sẻ thì CÓ trong v1 — xem mục 3.4.)
- Thông báo đẩy (push) — nhắc viết phần Sau hiển thị trong app là đủ cho v1.
- Đăng nhập bằng Google/mạng xã hội.

## 7. Thứ tự làm gợi ý

1. Khung app + tài khoản (đăng ký/đăng nhập) + thanh điều hướng 4 mục.
2. Mục Cảm xúc: tạo thẻ, Album Trước/Sau, viết phần Sau, đường cong, "Ngày này năm trước".
3. Mục Chi tiêu: giao dịch + khoản cố định + tổng kết tháng.
4. Mục Nhật kí: bài theo ngày + ảnh.
5. Mục Chia sẻ: danh sách thẻ shared + thả tim + trả lời tự do.
6. PWA + deploy Vercel, kiểm tra trên điện thoại thật.

## 8. Các bản tiếp theo

- **v2:** xem file riêng "FirstFeels — Brief v2.md" cùng thư mục.
- **v3:** xem file riêng "FirstFeels — Brief v3.md" cùng thư mục.
