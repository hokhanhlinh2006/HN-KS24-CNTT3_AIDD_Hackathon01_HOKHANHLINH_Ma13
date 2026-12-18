# PLAN.md — Kế hoạch triển khai DeskHub Booking

## Task 1: Sửa tìm kiếm khách hàng và thêm bộ lọc `zoneType` (4.1.A, 4.1.B)
- **Mục tiêu**: Chuẩn hóa tìm kiếm `q` (trim, không phân biệt hoa/thường, rỗng trả tất cả) và thêm lọc `zoneType` (`OPEN`, `QUIET`, `PRIVATE`; sai trả `400`).
- **File dự kiến thay đổi**: `BookingController.java`, `BookingService.java`.
- **Nội dung thực hiện**: Thêm `@RequestParam(required = false) String zoneType`, validate `ZoneType.valueOf`, `q.trim().toLowerCase(Locale.ROOT)`.
- **Kết quả mong đợi**: `GET /api/bookings?status=...&zoneType=...&q=...` lọc kết hợp chính xác, sai `zoneType` trả `400`.
- **Cách kiểm chứng**: Test unit + `curl` với `q=  bui  `, `zoneType=QUIET`, `zoneType=INVALID`.
- **Điều kiện hoàn thành**: Tất cả ca lọc hợp lệ và lỗi trả đúng status và kết quả.

## Task 2: Triển khai Check-in (4.1.C)
- **Mục tiêu**: Cho phép đơn `RESERVED` check-in thành `ACTIVE` khi `startDate <= TODAY <= endDate`.
- **File dự kiến thay đổi**: `BookingController.java`, `BookingService.java`.
- **Nội dung thực hiện**: Thêm `POST /api/bookings/{id}/checkin`, kiểm tra `404` nếu không tồn tại, `409` nếu trạng thái khác `RESERVED` hoặc ngoài kỳ thuê.
- **Kết quả mong đợi**: Đơn hợp lệ chuyển `ACTIVE`; sai trạng thái hoặc ngoài kỳ thuê trả `409`.
- **Cách kiểm chứng**: Test unit + `curl` với đơn #1 (hợp lệ), đơn #2 (chưa tới ngày -> 409), đơn #3 (ACTIVE -> 409), ID 999 (404).
- **Điều kiện hoàn thành**: Trạng thái lưu xuống MySQL chính xác.

## Task 3: Thiết kế bảng lịch sử gia hạn & Endpoint chi tiết đơn (4.2.E)
- **Mục tiêu**: Lưu và truy vấn lịch sử gia hạn từ MySQL.
- **File dự kiến thay đổi**: `ExtensionLog.java` (mới), `ExtensionLogRepository.java` (mới), `BookingController.java`, `BookingService.java`, `database/init.sql` (nếu cần bảng sẵn khi reset, hoặc JPA tự tạo).
- **Nội dung thực hiện**: Tạo entity `ExtensionLog` ánh xạ bảng `extension_logs`, thêm `GET /api/bookings/{id}` trả `booking` và `history`.
- **Kết quả mong đợi**: Bảng `extension_logs` tồn tại trong MySQL và `GET /api/bookings/{id}` trả đúng lịch sử.
- **Cách kiểm chứng**: Kiểm tra schema MySQL và gọi `GET /api/bookings/{id}`.
- **Điều kiện hoàn thành**: Lịch sử đọc/ghi bền vững qua restart/reload.

## Task 4: Gia hạn chỗ ngồi, tính phí, hạn mức 20 ngày, tối đa 3 lần, sức chứa (4.2 & 4.3.G)
- **Mục tiêu**: Triển khai `POST /api/bookings/{id}/extend` với đầy đủ 5 lớp kiểm tra và tính phí bậc thang.
- **File dự kiến thay đổi**: `ExtendBookingRequest.java` (mới), `BookingRepository.java`, `BookingController.java`, `BookingService.java`.
- **Nội dung thực hiện**:
  - Parse `extraDays` bằng `JsonNode` (chỉ nhận số nguyên `1..10`).
  - Kiểm tra `404`, trạng thái `RESERVED`/`ACTIVE`, `endDate >= TODAY`, `extensionCount < 3`.
  - Kiểm tra hạn mức 20 ngày chỉ trên các đơn `RESERVED`/`ACTIVE` cùng `customerName` (không cộng trùng đơn hiện tại, không tính `CANCELLED`/`COMPLETED`).
  - Kiểm tra sức chứa từ `oldEndDate + 1` đến `newEndDate` (loại trừ chính đơn đang gia hạn).
  - Tính phí `min(extraDays, 5) * dailyRate + round(max(extraDays - 5, 0) * dailyRate * 0.7)` không làm đổi `zone.dailyRate`.
  - Lưu `Booking` và `ExtensionLog` trong `@Transactional`.
- **Kết quả mong đợi**: Gia hạn thành công cập nhật DB và trả `{"booking", "fee", "history"}`; mọi vi phạm trả đúng `400`/`404`/`409`.
- **Cách kiểm chứng**: Unit test + `curl` tất cả ca biên (5 ngày, >=6 ngày, lần 4, quá hạn, vượt 20 ngày, khách có đơn huỷ, khu hết chỗ).
- **Điều kiện hoàn thành**: Toàn bộ test gia hạn pass.

## Task 5: Trả chỗ (Check-out) và Báo cáo tháng (4.3.A–F, 4.3.H)
- **Mục tiêu**: Triển khai `POST /api/bookings/{id}/checkout` và `GET /api/reports/monthly`.
- **File dự kiến thay đổi**: `CheckoutBookingRequest.java` (mới), `ReportController.java` (mới), `BookingController.java`, `BookingService.java`.
- **Nội dung thực hiện**:
  - Parse `cardReturned` bằng `JsonNode` (bắt buộc boolean).
  - Kiểm tra `404`, chỉ `ACTIVE` mới được trả chỗ (`409`).
  - Tính `overstayDays`, `overstayFee` (trần 3 ngày), `cardFee` (0 hoặc 200000), `refundAmount` / `extraCharge`, cập nhật `COMPLETED` và `checkoutDate = TODAY`.
  - Viết `GET /api/reports/monthly?month=YYYY-MM` validate `YearMonth`, lọc `COMPLETED` theo `checkoutDate`, trả đủ 3 nhóm `OPEN`, `QUIET`, `PRIVATE` và tổng.
- **Kết quả mong đợi**: Trả chỗ và báo cáo tháng chính xác 100% theo DB.
- **Cách kiểm chứng**: Unit test + `curl` các ca quá hạn 1-3 ngày, >=4 ngày, mất thẻ, thiếu `cardReturned`, trả chỗ đơn `RESERVED`, báo cáo tháng hợp lệ/sai.
- **Điều kiện hoàn thành**: Tất cả test 4.3 pass.

## Task 6: Hoàn thiện Frontend React (Giai đoạn 4)
- **Mục tiêu**: Đưa toàn bộ tính năng 4.1, 4.2, 4.3 lên giao diện React.
- **File dự kiến thay đổi**: `frontend/src/api/bookingsApi.js`, `frontend/src/App.jsx`, `frontend/src/styles.css`.
- **Nội dung thực hiện**:
  - Thêm bộ lọc `zoneType` kết hợp với `status` và `q`.
  - Nút Check-in cho đơn `RESERVED`.
  - Nút Gia hạn + form/modal nhập `extraDays` + khu vực xem lịch sử gia hạn lấy từ MySQL.
  - Nút Trả chỗ + lựa chọn trả thẻ/mất thẻ + hiển thị kết quả hoàn cọc / thu thêm.
  - Khu vực Báo cáo tháng (chọn tháng `YYYY-MM`, nút Xem báo cáo, bảng 3 nhóm + tổng).
- **Kết quả mong đợi**: UI chạy mượt trên cổng `5173`, `npm run build` thành công, reload vẫn giữ dữ liệu.
- **Cách kiểm chứng**: `npm run build` + kiểm thử trực tiếp trên trình duyệt / API.
- **Điều kiện hoàn thành**: Build sạch và thao tác đầy đủ các luồng.

## Task 7: Kiểm thử toàn diện, phản biện `sample-agent.diff`, hoàn thiện `submission.md` & Git
- **Mục tiêu**: Chạy regression + test toàn diện, ghi bằng chứng thật vào `submission.md`, phản biện 3 lỗi trong `sample-agent.diff`, commit và push lên GitHub.
- **File dự kiến thay đổi**: `submission.md`, test files trong `backend/src/test/`.
- **Điều kiện hoàn thành**: Toàn bộ test pass, `git status` sạch, đã push lên repo đích.
