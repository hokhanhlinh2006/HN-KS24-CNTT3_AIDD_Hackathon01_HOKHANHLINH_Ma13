# PHIẾU NỘP BÀI – HACKATHON 01

- **Mã đề:** 13
- **Họ và tên:** Ho Khanh Linh
- **Lớp:** HN-KS24-CNTT3
- **Link repository GitHub:** https://github.com/hokhanhlinh2006/HN-KS24-CNTT3_AIDD_Hackathon01_HOKHANHLINH_Ma13
- **Hệ điều hành:** macOS
- **Phiên bản Java, Node.js:** Java 17.0.2, Node.js v24.5.0

---

## 1. Tài liệu chuẩn bị trước khi giao việc cho agent (mục 4.5)

Ghi đường dẫn các tệp quy ước dự án, đặc tả và kế hoạch trong repository (giảng viên chấm trực tiếp trên các tệp này). Ghi rõ tệp và mục chứa quyết định của bạn về trường hợp gia hạn khi khu đã hết chỗ (mục 4.3):

```text
- Quy ước dự án: AGENTS.md
- Đặc tả hệ thống: SPEC.md
- Kế hoạch triển khai: PLAN.md
- Quy tắc tự quyết (gia hạn khi khu hết chỗ - mục 4.3.G): SPEC.md -> Mục "5. Quy tắc tự quyết: Gia hạn khi khu hết chỗ (Mục 4.3.G)"
  (Không cho phép gia hạn nếu bất kỳ ngày nào trong khoảng ngày thêm đã hết chỗ khi tính các đơn RESERVED/ACTIVE khác cùng khu; trả HTTP 409, không cập nhật đơn, không ghi lịch sử, không thu phí.)
```

---

## 2. Bằng chứng chạy thật – mục 4.1 (Tìm tên khách, lọc loại khu, check-in)

Ghi đầu vào và kết quả chạy thật: ca thành công và ca lỗi (VD: tìm `bui`, tìm có dấu cách ở đầu, loại khu sai, check-in chưa tới ngày, check-in đơn không tồn tại).

```shell
# Khởi động MySQL (init.sql) và Spring Boot (DESKHUB_TODAY=2026-12-15)
GET  /api/zones
GET  /api/bookings?q=bui
GET  /api/bookings?q=%20%20bui%20%20
GET  /api/bookings?q=%20%20%20
GET  /api/bookings?status=ACTIVE&zoneType=QUIET&q=bui
GET  /api/bookings?zoneType=INVALID
POST /api/bookings/1/checkin
POST /api/bookings/2/checkin
POST /api/bookings/3/checkin
POST /api/bookings/999/checkin
```

```text
1. GET /api/zones -> HTTP 200 (6 zones)
2. GET /api/bookings?q=bui -> HTTP 200, IDs: [8, 22]
3. GET /api/bookings?q=%20%20bui%20%20 -> HTTP 200, IDs: [8, 22]
4. GET /api/bookings?q=%20%20%20 -> HTTP 200, 22 bookings (trả về tất cả)
5. GET /api/bookings?status=ACTIVE&zoneType=QUIET&q=bui -> HTTP 200, [(8, 'ACTIVE', 'QUIET', 'Bui Thanh Mai')]
6. GET /api/bookings?zoneType=INVALID -> HTTP 400, {"error": "Invalid zoneType filter"}
7. POST /api/bookings/1/checkin -> HTTP 200, id=1, status=ACTIVE
8. POST /api/bookings/2/checkin (startDate 2026-12-17 > TODAY) -> HTTP 409, {"error": "Check-in is only allowed during the booking period"}
9. POST /api/bookings/3/checkin (đã ACTIVE) -> HTTP 409, {"error": "Only RESERVED bookings can be checked in"}
10. POST /api/bookings/999/checkin -> HTTP 404, {"error": "Booking not found"}
```

---

## 3. Bằng chứng chạy thật – mục 4.2 (Gia hạn và lịch sử)

Ghi các ca: thêm 1–5 ngày, thêm từ 6 ngày, vượt hạn mức 20 ngày của khách, khách có đơn đã huỷ, gia hạn lần 4, số ngày thêm sai, đơn quá hạn, xem lịch sử.

```shell
POST /api/bookings/8/extend   {"extraDays": 5}
GET  /api/bookings/8
POST /api/bookings/10/extend  {"extraDays": 7}
POST /api/bookings/1/extend   {"extraDays": 5}
POST /api/bookings/1/extend   {"extraDays": 1}
POST /api/bookings/11/extend  {"extraDays": 10}
POST /api/bookings/9/extend   {"extraDays": 1}
POST /api/bookings/5/extend   {"extraDays": 1}
POST /api/bookings/10/extend  {"extraDays": 2.5}
POST /api/bookings/10/extend  {"extraDays": "3"}
POST /api/bookings/10/extend  {"extraDays": 0}
POST /api/bookings/10/extend  {"extraDays": 11}
POST /api/bookings/10/extend  {}
```

```text
1. extend #8 (endDate == TODAY, 5 ngày, Zone 3 dailyRate=150000): HTTP 200, endDate=2026-12-20, extensionFee=750000
   GET /api/bookings/8 -> HTTP 200, history có 1 bản ghi (2026-12-15 -> 2026-12-20, extraDays=5, fee=750000)
2. extend #10 (7 ngày, Zone 2 dailyRate=100000): HTTP 200, fee=640000 (5*100000 + 2*70000), newEnd=2026-12-27
3. extend #1 (Nguyen Minh Anh: #1 5d + #7 10d + thêm 5d = đúng 20d): HTTP 200, fee=600000, newEnd=2026-12-24
4. extend #1 (+1d -> 21d): HTTP 409, {"error": "Customer would hold more than 20 days of bookings"}
5. extend #11 (Ly Hoang Yen có đơn #12 CANCELLED 12d; #11 4d + 10d = 14d <= 20d): HTTP 200, fee=1530000, newEnd=2026-12-29
6. extend #9 (đã gia hạn 3 lần -> lần 4): HTTP 409, {"error": "Maximum extension limit (3) reached"}
7. extend #5 (endDate 2026-12-14 < TODAY): HTTP 409, {"error": "Booking is overdue; check it out instead of extending"}
8. extraDays=2.5 / "3" / 0 / 11 / thiếu: đều trả HTTP 400, {"error": "extraDays must be a whole number from 1 to 10"}
```

---

## 4. Bằng chứng chạy thật – mục 4.3 (Trả chỗ và báo cáo)

Ghi các ca: quá hạn 1–3 ngày, quá hạn từ 4 ngày (chạm trần 3 ngày), mất thẻ, thiếu `cardReturned`, trả chỗ đơn chưa check-in, gia hạn khi khu đã hết chỗ (theo quyết định của bạn), báo cáo một tháng, báo cáo sai tham số.

```shell
POST /api/bookings/3/extend   {"extraDays": 1}
POST /api/bookings/3/extend   {"extraDays": 1}
POST /api/bookings/5/checkout {"cardReturned": true}
POST /api/bookings/6/checkout {"cardReturned": false}
POST /api/bookings/5/checkout {"cardReturned": true}
POST /api/bookings/2/checkout {"cardReturned": true}
POST /api/bookings/999/checkout {"cardReturned": true}
POST /api/bookings/9/checkout {}
POST /api/bookings/9/checkout {"cardReturned": "true"}
GET  /api/reports/monthly?month=2026-11
GET  /api/reports/monthly?month=2026-12
GET  /api/reports/monthly?month=2026-13
GET  /api/reports/monthly
```

```text
1. extend #3 (+1d tới 2026-12-17, Zone 5 còn trống): HTTP 200, newEnd=2026-12-17
2. extend #3 (+1d tới 2026-12-18, Zone 5 có đơn #4 giữ đủ 1/1 chỗ): HTTP 409, {"error": "The zone has no free seat on at least one day of the extension period"}
3. checkout #5 (quá hạn 1 ngày, Zone 2 dailyRate=100000, deposit=200000, trả thẻ): HTTP 200, status=COMPLETED, overstayFee=100000, cardFee=0, refundAmount=100000, extraCharge=0
4. checkout #6 (quá hạn 5 ngày -> trần 3 ngày, Zone 4 dailyRate=180000, deposit=500000, mất thẻ): HTTP 200, status=COMPLETED, overstayFee=540000, cardFee=200000, refundAmount=0, extraCharge=240000
5. checkout #5 lần 2 (COMPLETED): HTTP 409, {"error": "Only ACTIVE bookings can be checked out"}
6. checkout #2 (RESERVED, chưa check-in): HTTP 409, {"error": "Only ACTIVE bookings can be checked out"}
7. checkout #999: HTTP 404, {"error": "Booking not found"}
8. checkout thiếu cardReturned hoặc "true": HTTP 400, {"error": "cardReturned must be a boolean"}
9. report 2026-11: HTTP 200, totalBookings=4, totalRevenue=4190000 (OPEN: 2 đơn / 1340000, QUIET: 1 đơn / 750000, PRIVATE: 1 đơn / 2100000)
10. report 2026-12: HTTP 200, totalBookings=5, totalRevenue=6890000 (OPEN: 2 đơn / 1300000, QUIET: 2 đơn / 3590000, PRIVATE: 1 đơn / 2000000)
11. report 2026-13: HTTP 400, {"error": "month is not a valid calendar month"}
12. report thiếu month: HTTP 400, {"error": "month must be in YYYY-MM format"}
```

---

## 5. Phản biện mã agent – mục 4.4 (`sample-agent.diff`)

| STT | Đoạn mã lỗi | Hậu quả khi chạy thật (ví dụ bằng dữ liệu mẫu) | Cách sửa đúng |
|---|---|---|---|
| 1 | `BookingService.calculateExtensionFee`: `zone.setDailyRate((int) Math.round(zone.getDailyRate() * 0.7));` (dòng 216) | Sửa trực tiếp `dailyRate` trên thực thể JPA `Zone` đang được quản lý trong `@Transactional`, làm Hibernate ghi đè cột `zones.daily_rate` xuống MySQL thành 70% giá gốc vĩnh viễn. Ví dụ: Gia hạn đơn #10 (Zone 2, `daily_rate = 100000`) thêm 7 ngày làm `zones.daily_rate` của Zone 2 bị đổi thành `70000`; mọi đơn tạo mới hoặc gia hạn sau đó trên Zone 2 đều bị tính sai giá ngày `70000`. | Không gọi `zone.setDailyRate(...)`. Đọc `int dailyRate = zone.getDailyRate();` vào biến cục bộ rồi tính `fullDays * dailyRate + (int) Math.round(discountedDays * dailyRate * 0.7)`. |
| 2 | `BookingRepository.findByCustomerNameAndStatusNot(customerName, BookingStatus.COMPLETED)` dùng trong `heldDaysOfOtherActiveBookings` (dòng 141, 298) | Đếm cả các đơn `CANCELLED` vào tổng số ngày giữ chỗ (hạn mức 20 ngày) của khách hàng, trái quy tắc chỉ tính `RESERVED` và `ACTIVE`. Ví dụ: Khách `Ly Hoang Yen` có đơn #11 (`RESERVED`, 4 ngày) và đơn #12 (`CANCELLED`, 12 ngày). Khi gia hạn #11 thêm 10 ngày (tổng hợp lệ = 14 ngày), code sai cộng cả 12 ngày của #12 thành 26 > 20 và từ chối oan HTTP 409. | Thay bằng `findByCustomerNameAndStatusIn(booking.getCustomerName(), ACTIVE_STATUSES)` với `ACTIVE_STATUSES = List.of(BookingStatus.RESERVED, BookingStatus.ACTIVE)`. |
| 3 | `heldDaysOfOtherActiveBookings(booking)` không loại trừ `booking.getId()`, nhưng `extendBooking` lại cộng `heldDaysOfOtherBookings(booking) + lengthOf(booking.getStartDate(), newEndDate)` (dòng 297–301, 321) | Đếm trùng toàn bộ số ngày ban đầu của chính đơn đang gia hạn (1 lần trong `heldDaysOfOtherBookings`, 1 lần trong `lengthOf(startDate, newEndDate)`). Ví dụ: Khách `Nguyen Minh Anh` có đơn #1 (5 ngày) và đơn #7 (10 ngày), tổng thực tế = 15 ngày. Khi gia hạn #1 thêm 5 ngày (tổng mới đúng = 20 ngày, hợp lệ), code sai tính `(5 + 10) + 10 = 25 > 20` và từ chối sai HTTP 409. | Lọc bỏ chính đơn hiện tại trong `heldDaysOfOtherActiveBookings`: `.filter(other -> !other.getId().equals(booking.getId()))`. |

---

## 6. Git, phạm vi sửa và build (mục 4.5)

Dán kết quả `git log --oneline`, `git diff --stat <commit đầu> HEAD`, `git status` và `npm run build` (trong `frontend/`). Ghi 1–2 câu nhận xét: có tệp nào bị sửa ngoài phạm vi không.

```text
$ git log --oneline
dca941f feat: implement 4.1, 4.2, 4.3 backend APIs, unit tests, and React UI
82a0284 docs: add AGENTS.md, SPEC.md, and PLAN.md
c9a19f8 chore: initial starter-kit baseline

$ git diff --stat c9a19f8 HEAD
 AGENTS.md                                          |  95 ++++++
 PLAN.md                                            |  69 +++++
 SPEC.md                                            | 150 ++++++++++
 .../com/deskhub/controller/BookingController.java  |  31 +-
 .../com/deskhub/controller/ReportController.java   |  23 ++
 .../com/deskhub/dto/CheckoutBookingRequest.java    |  22 ++
 .../java/com/deskhub/dto/ExtendBookingRequest.java |  22 ++
 .../main/java/com/deskhub/model/ExtensionLog.java  |  51 ++++
 .../com/deskhub/repository/BookingRepository.java  |   4 +
 .../deskhub/repository/ExtensionLogRepository.java |   9 +
 .../java/com/deskhub/service/BookingService.java   | 218 +++++++++++++-
 .../test/java/com/deskhub/BookingServiceTest.java  | 177 ++++++++++++
 deskhub-booking/frontend/src/App.jsx               | 321 ++++++++++++++++++++-
 deskhub-booking/frontend/src/api/bookingsApi.js    |  43 ++-
 deskhub-booking/frontend/src/styles.css            |   6 +

$ ./gradlew test --no-daemon
BUILD SUCCESSFUL in 25s (6/6 tests passed)

$ npm run build (trong deskhub-booking/frontend/)
vite v5.4.21 building for production...
✓ 32 modules transformed.
dist/index.html                   0.42 kB │ gzip:  0.29 kB
dist/assets/index-DoYGtBfy.css    1.25 kB │ gzip:  0.56 kB
dist/assets/index-CRaa38E5.js   153.12 kB │ gzip: 48.89 kB
✓ built in 300ms

Nhận xét: Không có tệp nào bị sửa ngoài phạm vi; `sample-agent.diff`, `.env` và `DESKHUB_TODAY=2026-12-15` được giữ nguyên vẹn, các thư mục build/node_modules/.env không bị commit.
```

---

## 7. Kiểm thử giao diện thực tế bằng trình duyệt (Playwright E2E QA)

- **Công cụ**: Playwright (`@playwright/test`, Chromium Headless) chạy trên `http://localhost:5173` kết nối Backend Spring Boot + MySQL thật (`init.sql`, `DESKHUB_TODAY=2026-12-15`).
- **Kết quả chạy**: `1 passed (6.5s)` (0 FAIL, 0 BLOCKED, 0 JS `pageerror`).
- **Các nhóm đã kiểm chứng trên trình duyệt**:
  - **A. Quản lý đơn & Bộ lọc**: Danh sách 22 đơn, tìm kiếm `bui` và `  bui  `, lọc `status`, lọc `zoneType` (`OPEN`, `QUIET`, `PRIVATE`), kết hợp 3 bộ lọc, trạng thái rỗng (`Không tìm thấy đơn nào phù hợp.`).
  - **B. Check-in**: Đơn ngoài kỳ thuê (#2) báo lỗi `Check-in is only allowed during the booking period`; đơn hợp lệ (#1) chuyển `Đang ngồi`.
  - **C. Gia hạn & Lịch sử**: Gia hạn 5 ngày (#8, `750.000 VND`), 6 ngày (#10, `570.000 VND`), vượt hạn mức 20 ngày (#1), lần thứ 4 (#9), khu hết chỗ (#3), tải lại trang (`page.reload()`) lịch sử gia hạn #8 vẫn hiển thị đầy đủ từ MySQL.
  - **D. Trả chỗ**: Trả thẻ (#5, hoàn cọc `100.000 VND`), mất thẻ & quá hạn chạm trần 3 ngày (#6, thu thêm `240.000 VND`), đơn `COMPLETED` ẩn nút Check-in/Gia hạn.
  - **E. Báo cáo tháng**: Tháng `2026-11` (`OPEN` 1.340.000, `QUIET` 750.000, `PRIVATE` 2.100.000, tổng `4.190.000 VND`), tháng trống `2026-01`, tháng sai `2026-13` báo lỗi.
  - **Đối chiếu 3 nơi (UI ↔ API ↔ MySQL)**: Khớp 100% trên các đơn #5, #6, #8, #10.
  - **Responsive**: Không tràn ngang (`scrollWidth <= innerWidth`) trên Desktop `1440x900`, Tablet `768x1024`, Mobile `390x844`.
- **Lỗi phát hiện & đã sửa trong quá trình QA trình duyệt**:
  1. `App.jsx`: State `filters` bị stale closure khi đổi nhiều bộ lọc liên tiếp nhanh -> sửa sang `setFilters(prev => ...)` + `useEffect(..., [filters])` và thêm hiển thị trạng thái rỗng.
  2. `styles.css`: Tràn ngang (`416px > 390px`) trên Mobile `390x844` -> thêm `box-sizing: border-box`, `.table-wrap { overflow-x: auto }`, `max-width: 100%; min-width: 0` và `@media (max-width: 768px)`.
- **Bằng chứng**: Lưu tại `test-results/screenshots/` (8 ảnh chụp), `test-results/reports/` (JSON + HTML report) và `test-results/playwright/deskhub.spec.js`.
