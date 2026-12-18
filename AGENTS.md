# AGENTS.md — DeskHub Booking

Tài liệu quy ước làm việc dành cho AI Coding Agent và kỹ sư phát triển dự án **DeskHub Booking** (Đề 13 – AIDD Hackathon 01).

---

## 1. Công nghệ & Môi trường

- **Backend**: Java 17 + Spring Boot 3.3.5 + Spring Data JPA (Gradle Wrapper `./gradlew`), chạy cổng `8080`.
- **Database**: MySQL 8+ (`deskhub_db`), schema gốc trong `deskhub-booking/database/init.sql`.
- **Frontend**: React 18 + Vite 5 (`npm run dev` / `npm run build`), chạy cổng `5173`, proxy `/api` -> `http://localhost:8080`.
- **Biến môi trường**: Đọc từ `deskhub-booking/.env` (`DB_URL`, `DB_USERNAME`, `DB_PASSWORD`, `DESKHUB_TODAY=2026-12-15`).

---

## 2. Cấu trúc dự án

```text
starter-kit/
├── AGENTS.md
├── SPEC.md
├── PLAN.md
├── sample-agent.diff          # KHÔNG ĐƯỢC SỬA
├── submission.md              # Phiếu nộp bài & bằng chứng chạy thật
└── deskhub-booking/
    ├── .env                   # KHÔNG COMMIT
    ├── .env.example
    ├── .gitignore
    ├── database/
    │   └── init.sql
    ├── backend/
    │   ├── build.gradle
    │   ├── gradlew
    │   └── src/main/java/com/deskhub/
    │       ├── controller/    # HealthController, ZoneController, BookingController, ReportController
    │       ├── dto/           # Request/Response DTOs
    │       ├── exception/     # ApiException, GlobalExceptionHandler
    │       ├── model/         # JPA Entities & Enums
    │       ├── repository/    # Spring Data JPA Repositories
    │       └── service/       # BookingService (business logic)
    └── frontend/
        ├── package.json
        ├── vite.config.js
        └── src/
            ├── api/bookingsApi.js
            ├── App.jsx
            └── styles.css
```

---

## 3. Quy tắc nghiệp vụ cốt lõi

1. **Ngày hệ thống (`TODAY`)**: Đọc từ `DESKHUB_TODAY` (mặc định `2026-12-15`). Không sửa giá trị này trong `.env`.
2. **Kỳ thuê**: Tính cả `startDate` và `endDate`: `days = endDate - startDate + 1`.
3. **Trạng thái giữ chỗ**: Chỉ `RESERVED` và `ACTIVE` giữ chỗ. `CANCELLED` và `COMPLETED` không giữ chỗ.
4. **Sức chứa khu**: Kiểm tra theo từng ngày; tổng số đơn giữ chỗ (`RESERVED` + `ACTIVE`) không được vượt quá `zone.seatCount`.
5. **Khách hàng**: So khớp `customerName` chính xác khi tính hạn mức 20 ngày; tìm kiếm `q` không phân biệt hoa/thường và `trim()`.
6. **Tiền tệ**: Số nguyên VND, làm tròn đến đồng (`Math.round` khi nhân 70%).
7. **HTTP Status & Error Format**:
   - `400 Bad Request`: Dữ liệu đầu vào sai/thiếu/sai kiểu.
   - `404 Not Found`: Không tìm thấy bản ghi.
   - `409 Conflict`: Vi phạm trạng thái hoặc quy tắc nghiệp vụ.
   - Body lỗi thống nhất: `{"error": "..."}`.
8. **Không hardcode**: Mọi tính toán (giá ngày, tiền cọc, sức chứa, hạn mức, lịch sử, báo cáo) phải truy vấn động từ MySQL để hoạt động đúng với mọi bộ `init.sql`.

---

## 4. Quy tắc viết code

- Tên file, class, biến, hàm, bảng và cột mới phải dùng tiếng Anh có nghĩa.
- Xử lý toàn bộ nghiệp vụ và validation ở Backend; Frontend chỉ hỗ trợ nhập liệu và hiển thị lỗi rõ ràng từ API.
- Không sửa thực thể JPA được quản lý (`Zone`, v.v.) trừ khi có chủ đích lưu xuống DB (tránh lỗi mutating `zone.setDailyRate(...)` khi tính phí gia hạn).
- Parse các trường số nguyên (`extraDays`) và boolean (`cardReturned`) chặt chẽ (dùng `JsonNode` để tránh Jackson tự ép kiểu `"3"` -> `3`, `2.5` -> `2`, hoặc `"true"` -> `true`, `1` -> `true`).
- Không phá vỡ các endpoint hiện có (`GET /api/health`, `GET /api/zones`, `GET /api/bookings`, `POST /api/bookings`).
- Không chỉnh sửa `sample-agent.diff`.

---

## 5. Quy trình kiểm thử & kiểm chứng

- Chạy `./gradlew test` cho unit/integration tests Backend.
- Chạy Backend + MySQL thật với `init.sql`, thực hiện `curl` kiểm thử tất cả ca thành công và ca lỗi cho 4.1, 4.2, 4.3.
- Chạy `npm run build` trong `deskhub-booking/frontend/` để đảm bảo Frontend build không lỗi.
- Kiểm thử thao tác trên giao diện Frontend (tìm kiếm, lọc, check-in, gia hạn, xem lịch sử, trả chỗ, báo cáo tháng, reload trang).
- Chỉ ghi kết quả `PASS` vào `submission.md` sau khi đã chạy thật và quan sát output thực tế.

---

## 6. Quy tắc bảo mật & Git

- Không commit `.env`, mật khẩu, thông tin bí mật, `backend/build/`, `backend/.gradle/`, `frontend/node_modules/`, `frontend/dist/`.
- Commit đầu tiên phải là starter-kit nguyên bản.
- Tạo các commit rõ ràng theo tiến độ (ít nhất 3 commit sau baseline).
- Không force push, không xóa lịch sử Git.
