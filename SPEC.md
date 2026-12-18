# SPEC.md — Đặc tả hệ thống DeskHub Booking (Đề 13)

## 1. Tổng quan

**DeskHub Booking** là hệ thống quản lý đặt và thuê chỗ ngồi co-working gồm Backend (Spring Boot 3 + Java 17), Database (MySQL 8), và Frontend (React + Vite).

---

## 2. Phạm vi

### Chức năng hiện có (phải bảo toàn)
- `GET /api/health`: Trả về `{"ok": true, "today": "YYYY-MM-DD"}`.
- `GET /api/zones`: Danh sách các khu (`OPEN`, `QUIET`, `PRIVATE`) theo thứ tự `id` tăng dần.
- `GET /api/bookings`: Danh sách đơn đặt chỗ, hỗ trợ lọc `status` và tìm `q`.
- `POST /api/bookings`: Tạo đơn đặt chỗ mới (`RESERVED`), kiểm tra ngày (`startDate >= TODAY`, `endDate >= startDate`, tối đa 14 ngày), kiểm tra sức chứa từng ngày, tính `bookingFee = days * dailyRate`, gán `deposit = zone.deposit`.

### Yêu cầu mới (Mục 4.1, 4.2, 4.3)
1. **4.1**: Sửa tìm kiếm khách hàng `q`, thêm bộ lọc `zoneType`, thêm chức năng Check-in.
2. **4.2**: Gia hạn chỗ ngồi, tính phí bậc thang (5 ngày đầu 100%, từ ngày 6 là 70%), kiểm tra hạn mức 20 ngày/khách, tối đa 3 lần gia hạn, lưu lịch sử vào MySQL.
3. **4.3**: Trả chỗ (check-out), tính phí quá hạn (tối đa 3 ngày), tính phí mất thẻ (200.000 VND), tính hoàn cọc/thu thêm, báo cáo doanh thu tháng theo loại khu.

---

## 3. Thiết kế Database

### Bảng hiện có
- `zones(id, name, zone_type, seat_count, daily_rate, deposit)`
- `bookings(id, zone_id, customer_name, start_date, end_date, booking_fee, deposit, status, extension_count, extension_fee, overstay_fee, card_fee, refund_amount, extra_charge, checkout_date)`

### Bảng mới: `extension_logs`
Lưu lịch sử mỗi lần gia hạn thành công (tự tạo qua JPA `ddl-auto=update` hoặc SQL):

| Cột | Kiểu dữ liệu | Ràng buộc | Ý nghĩa |
|---|---|---|---|
| `id` | `BIGINT AUTO_INCREMENT` | `PRIMARY KEY` | Khóa chính |
| `booking_id` | `BIGINT` | `NOT NULL`, FK -> `bookings(id)` | ID đơn được gia hạn |
| `old_end_date` | `DATE` | `NOT NULL` | Ngày kết thúc trước gia hạn |
| `new_end_date` | `DATE` | `NOT NULL` | Ngày kết thúc sau gia hạn |
| `extra_days` | `INT` | `NOT NULL` | Số ngày thêm |
| `fee` | `INT` | `NOT NULL` | Phí lần gia hạn này (VND) |
| `created_at` | `DATE` | `NOT NULL` | Ngày thực hiện gia hạn (`TODAY`) |

---

## 4. Đặc tả API

### 4.1. Danh sách & Chi tiết đơn
- **`GET /api/bookings?status=&zoneType=&q=`**
  - `status` (tùy chọn): `RESERVED`, `ACTIVE`, `COMPLETED`, `CANCELLED`. Giá trị khác -> `400`.
  - `zoneType` (tùy chọn): `OPEN`, `QUIET`, `PRIVATE`. Giá trị khác -> `400`.
  - `q` (tùy chọn): `trim()` khoảng trắng 2 đầu, tìm chuỗi con không phân biệt hoa/thường trong `customerName`. Nếu rỗng hoặc toàn dấu cách -> không lọc theo tên.
  - Kết hợp đồng thời `status`, `zoneType`, `q` (AND).
- **`GET /api/bookings/{id}`**
  - Không tìm thấy -> `404`.
  - Trả về: `{"booking": {...}, "history": [...]}` (danh sách `ExtensionLog` theo `id` tăng dần).

### 4.2. Check-in
- **`POST /api/bookings/{id}/checkin`**
  - Không tìm thấy đơn -> `404`.
  - Trạng thái khác `RESERVED` -> `409`.
  - `TODAY < startDate` hoặc `TODAY > endDate` -> `409` (chỉ được check-in khi `startDate <= TODAY <= endDate`).
  - Thành công: chuyển `status = ACTIVE`, lưu DB, trả về `200` với `{"booking": ...}`.

### 4.3. Gia hạn chỗ ngồi
- **`POST /api/bookings/{id}/extend`**
  - Request body JSON: `{"extraDays": <int>}`.
  - Validation `extraDays`: Bắt buộc là số nguyên JSON (không chấp nhận `null`, thiếu trường, chuỗi `"3"`, số thực `2.5`, boolean), giá trị `1 <= extraDays <= 10`. Vi phạm -> `400`.
  - Không tìm thấy đơn -> `404`.
  - Trạng thái khác `RESERVED` và `ACTIVE` -> `409`.
  - `endDate < TODAY` -> `409` (nếu `endDate == TODAY` vẫn hợp lệ).
  - `extensionCount >= 3` -> `409` (tối đa 3 lần).
  - **Hạn mức 20 ngày/khách**:
    - Tính tổng số ngày thuê thực tế (`endDate - startDate + 1`) của tất cả đơn `RESERVED` hoặc `ACTIVE` có `customerName` trùng khớp chính xác, trong đó đơn hiện tại tính theo `newEndDate = oldEndDate + extraDays` (không cộng trùng đơn hiện tại, không tính `CANCELLED` và `COMPLETED`).
    - Nếu tổng `> 20` -> `409`. Tổng `== 20` -> hợp lệ.
  - **Kiểm tra sức chứa khu khi gia hạn** (xem Mục 5 - Quy tắc tự quyết):
    - Kiểm tra từng ngày từ `oldEndDate + 1` đến `newEndDate`, đếm các đơn `RESERVED`/`ACTIVE` khác cùng khu (`other.id != booking.id`). Nếu ngày nào `used >= zone.seatCount` -> `409`.
  - **Tính phí gia hạn** (tính riêng cho mỗi lần gia hạn, không làm đổi `zone.dailyRate`):
    - `fee = min(extraDays, 5) * dailyRate + (int) Math.round(max(extraDays - 5, 0) * dailyRate * 0.7)`
  - Cập nhật `booking`: `endDate = newEndDate`, `extensionCount += 1`, `extensionFee += fee`.
  - Tạo bản ghi `ExtensionLog(bookingId, oldEndDate, newEndDate, extraDays, fee, createdAt=TODAY)`.
  - Trả về `200`: `{"booking": ..., "fee": fee, "history": [...]}`.

### 4.4. Trả chỗ (Check-out)
- **`POST /api/bookings/{id}/checkout`**
  - Request body JSON: `{"cardReturned": <boolean>}`.
  - `cardReturned` bắt buộc phải là JSON boolean (`true` hoặc `false`). Thiếu body, thiếu trường, `null`, chuỗi `"true"`, số `1` -> `400`.
  - Không tìm thấy đơn -> `404`.
  - Trạng thái khác `ACTIVE` -> `409`.
  - Tính toán:
    - `overstayDays = max(ChronoUnit.DAYS.between(endDate, TODAY), 0)`
    - `overstayFee = dailyRate * Math.min(overstayDays, 3)`
    - `cardFee = cardReturned ? 0 : 200000`
    - `T = overstayFee + cardFee`
    - Nếu `booking.deposit >= T`: `refundAmount = booking.deposit - T`, `extraCharge = 0`
    - Nếu `booking.deposit < T`: `refundAmount = 0`, `extraCharge = T - booking.deposit`
  - Cập nhật `booking`: `overstayFee`, `cardFee`, `refundAmount`, `extraCharge`, `status = COMPLETED`, `checkoutDate = TODAY`.
  - Trả về `200`: `{"booking": ...}`.

### 4.5. Báo cáo tháng theo loại khu
- **`GET /api/reports/monthly?month=YYYY-MM`**
  - `month` bắt buộc, đúng định dạng `YYYY-MM` và là tháng hợp lệ (01–12). Thiếu/rỗng/sai định dạng/tháng không tồn tại -> `400`.
  - Chỉ xét các đơn có `status == COMPLETED` và `checkoutDate` thuộc tháng `YYYY-MM`.
  - Nhóm theo `zone.zoneType`, luôn trả đủ 3 nhóm `OPEN`, `QUIET`, `PRIVATE` (nhóm không có đơn trả `bookingCount: 0, revenue: 0`).
  - Doanh thu mỗi đơn: `bookingFee + extensionFee + overstayFee + cardFee`.
  - Trả về `200`:
    ```json
    {
      "month": "2026-12",
      "groups": [
        {"zoneType": "OPEN", "bookingCount": ..., "revenue": ...},
        {"zoneType": "QUIET", "bookingCount": ..., "revenue": ...},
        {"zoneType": "PRIVATE", "bookingCount": ..., "revenue": ...}
      ],
      "totalBookings": ...,
      "totalRevenue": ...
    }
    ```

---

## 5. Quy tắc tự quyết: Gia hạn khi khu hết chỗ (Mục 4.3.G)

1. **Câu hỏi nghiệp vụ chưa được đề quy định**:
   Khi khách yêu cầu gia hạn một đơn `RESERVED` hoặc `ACTIVE` thêm `extraDays` ngày, nhưng trong khoảng ngày gia hạn (`oldEndDate + 1` đến `newEndDate`), khu vực đó đã hết chỗ trống do có đơn khác giữ chỗ, hệ thống có cho phép gia hạn hay từ chối?
2. **Quyết định được lựa chọn**:
   **Không cho phép gia hạn nếu bất kỳ ngày nào trong khoảng ngày được thêm (`oldEndDate + 1` đến `newEndDate`) đã hết chỗ.** Khi kiểm tra, chỉ tính các đơn `RESERVED` và `ACTIVE` khác của cùng khu (không tính chính đơn đang gia hạn). Nếu số đơn giữ chỗ `>= seatCount` ở bất kỳ ngày nào, trả về **HTTP 409**, không cập nhật đơn, không ghi lịch sử và không thu phí.
3. **Lý do lựa chọn**:
   - Đảm bảo bất biến sức chứa của hệ thống ("tổng số đơn giữ chỗ trên mỗi khu trong mỗi ngày không vượt quá `seatCount`"), tránh tình trạng bán quá số chỗ (overbooking).
   - Nhất quán với quy tắc kiểm tra sức chứa khi tạo đơn mới (`POST /api/bookings`).
   - Bảo vệ giao dịch nguyên vẹn (atomic): nếu thất bại thì không thay đổi trạng thái DB.
4. **Ca kiểm thử chứng minh quyết định**:
   - Zone 5 (`Private Booth 1`, `seatCount = 1`) có đơn #3 (`Pham Gia Huy`, `ACTIVE`, `2026-12-10` -> `2026-12-16`) và đơn #4 (`Le Thu Ha`, `RESERVED`, `2026-12-18` -> `2026-12-22`).
   - Gia hạn đơn #3 thêm `1` ngày (`newEndDate = 2026-12-17`): ngày `2026-12-17` còn trống -> **Thành công (200)**.
   - Tiếp tục gia hạn đơn #3 thêm `1` ngày (`newEndDate = 2026-12-18`): ngày `2026-12-18` đã có đơn #4 giữ đủ `1/1` chỗ -> **Từ chối HTTP 409**, `endDate` giữ nguyên `2026-12-17`, `extensionCount` và `extension_logs` không tăng.

---

## 6. Trường hợp biên & Phạm vi không làm

- **Trường hợp biên**: `extraDays` là `2.5` hoặc `"3"` -> `400`; `cardReturned` thiếu hoặc `"true"` -> `400`; gia hạn khi `endDate == TODAY` -> hợp lệ; tổng ngày đúng `20` -> hợp lệ; `overstayDays >= 4` -> tính trần `3` ngày; trả chỗ sớm (`TODAY < endDate`) -> `overstayDays = 0`, không hoàn tiền thuê; `month=2026-13` -> `400`.
- **Phạm vi không làm**: Không thêm xác thực/đăng nhập, không thay đổi `DESKHUB_TODAY`, không thêm chức năng hủy đơn hoặc đổi khu ngoài yêu cầu đề bài.

---

## 7. Tiêu chí chấp nhận

- Toàn bộ API 4.1, 4.2, 4.3 hoạt động chính xác với dữ liệu động MySQL, trả đúng mã HTTP `200`/`201`/`400`/`404`/`409` và `{"error":"..."}`.
- Giao diện React hỗ trợ đầy đủ lọc `status` + `zoneType` + `q`, Check-in, Gia hạn + xem lịch sử, Trả chỗ (chọn trả thẻ/mất thẻ + hiển thị hoàn cọc/thu thêm), Báo cáo tháng.
- Reload trang vẫn giữ nguyên dữ liệu từ MySQL.
- `submission.md` có đủ bằng chứng chạy thật và phân tích 3 lỗi trong `sample-agent.diff`.
