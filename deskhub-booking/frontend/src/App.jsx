import { useEffect, useState } from "react";
import {
  checkInBooking,
  checkOutBooking,
  createBooking,
  extendBooking,
  fetchBookingDetail,
  fetchBookings,
  fetchHealth,
  fetchMonthlyReport,
  fetchZones,
} from "./api/bookingsApi";

const INITIAL_FORM = {
  zoneId: "1",
  customerName: "",
  startDate: "2026-12-20",
  endDate: "2026-12-21",
};

const STATUS_LABELS = {
  RESERVED: "Đã đặt",
  ACTIVE: "Đang ngồi",
  COMPLETED: "Đã trả chỗ",
  CANCELLED: "Đã huỷ",
};

const ZONE_TYPES = ["OPEN", "QUIET", "PRIVATE"];

const money = (value) => `${Number(value || 0).toLocaleString("vi-VN")} VND`;

export default function App() {
  const [today, setToday] = useState("...");
  const [zones, setZones] = useState([]);
  const [bookings, setBookings] = useState([]);
  const [form, setForm] = useState(INITIAL_FORM);
  const [filters, setFilters] = useState({ status: "", zoneType: "", q: "" });
  const [banner, setBanner] = useState(null);

  // Extension state
  const [extendTarget, setExtendTarget] = useState(null);
  const [extraDays, setExtraDays] = useState("1");

  // History state
  const [historyData, setHistoryData] = useState(null);

  // Checkout state
  const [checkoutTarget, setCheckoutTarget] = useState(null);
  const [cardReturned, setCardReturned] = useState(true);
  const [checkoutResult, setCheckoutResult] = useState(null);

  // Monthly report state
  const [reportMonth, setReportMonth] = useState("2026-12");
  const [reportData, setReportData] = useState(null);

  async function refreshList(nextFilters = filters) {
    try {
      const [healthData, bookingsData] = await Promise.all([fetchHealth(), fetchBookings(nextFilters)]);
      setToday(healthData.today);
      setBookings(bookingsData.bookings);
    } catch (err) {
      setBanner({ type: "err", text: err.message });
    }
  }

  useEffect(() => {
    refreshList(filters);
  }, [filters]);

  useEffect(() => {
    fetchZones()
      .then((data) => setZones(data.zones))
      .catch((err) => setBanner({ type: "err", text: err.message }));
  }, []);

  async function handleCreate(event) {
    event.preventDefault();
    try {
      const data = await createBooking({ ...form, zoneId: Number(form.zoneId) });
      setBanner({ type: "ok", text: `Đã tạo đơn #${data.booking.id}` });
      setForm(INITIAL_FORM);
      await refreshList();
    } catch (err) {
      setBanner({ type: "err", text: err.message });
    }
  }

  function changeFilter(field, value) {
    setFilters((prev) => ({ ...prev, [field]: value }));
  }

  async function handleCheckIn(booking) {
    try {
      const data = await checkInBooking(booking.id);
      setBanner({ type: "ok", text: `Check-in thành công đơn #${data.booking.id} (${data.booking.customerName})` });
      await refreshList();
    } catch (err) {
      setBanner({ type: "err", text: err.message });
    }
  }

  async function handleExtendSubmit(event) {
    event.preventDefault();
    if (!extendTarget) return;
    try {
      const parsedDays = Number(extraDays);
      const data = await extendBooking(extendTarget.id, parsedDays);
      setBanner({
        type: "ok",
        text: `Gia hạn đơn #${data.booking.id} thành công (+${extraDays} ngày, phí ${money(data.fee)})`,
      });
      setHistoryData({ booking: data.booking, history: data.history });
      setExtendTarget(null);
      setExtraDays("1");
      await refreshList();
    } catch (err) {
      setBanner({ type: "err", text: err.message });
    }
  }

  async function handleViewHistory(booking) {
    try {
      const data = await fetchBookingDetail(booking.id);
      setHistoryData(data);
    } catch (err) {
      setBanner({ type: "err", text: err.message });
    }
  }

  async function handleCheckOutSubmit(event) {
    event.preventDefault();
    if (!checkoutTarget) return;
    try {
      const data = await checkOutBooking(checkoutTarget.id, cardReturned);
      const b = data.booking;
      setCheckoutResult(b);
      setBanner({
        type: "ok",
        text: `Trả chỗ đơn #${b.id} thành công · Hoàn cọc: ${money(b.refundAmount)} · Thu thêm: ${money(b.extraCharge)}`,
      });
      setCheckoutTarget(null);
      await refreshList();
    } catch (err) {
      setBanner({ type: "err", text: err.message });
    }
  }

  async function handleLoadReport(event) {
    event.preventDefault();
    try {
      const data = await fetchMonthlyReport(reportMonth);
      setReportData(data);
      setBanner(null);
    } catch (err) {
      setBanner({ type: "err", text: err.message });
    }
  }

  return (
    <div>
      <h1>DeskHub</h1>
      <div className="meta">Quản lý thuê chỗ ngồi co-working · Ngày hệ thống: {today}</div>

      {banner && <div className={`banner ${banner.type}`}>{banner.text}</div>}

      <div className="card">
        <h3>Tạo đơn thuê chỗ</h3>
        <form className="form-grid" onSubmit={handleCreate}>
          <select value={form.zoneId} onChange={(e) => setForm({ ...form, zoneId: e.target.value })}>
            {zones.map((zone) => (
              <option key={zone.id} value={zone.id}>
                {zone.name} ({zone.zoneType} · {money(zone.dailyRate)}/ngày · {zone.seatCount} chỗ)
              </option>
            ))}
          </select>
          <input
            placeholder="Tên khách"
            value={form.customerName}
            onChange={(e) => setForm({ ...form, customerName: e.target.value })}
          />
          <span />
          <label>
            Từ ngày <input type="date" value={form.startDate} onChange={(e) => setForm({ ...form, startDate: e.target.value })} />
          </label>
          <label>
            Đến ngày <input type="date" value={form.endDate} onChange={(e) => setForm({ ...form, endDate: e.target.value })} />
          </label>
          <button type="submit">Tạo đơn</button>
        </form>
      </div>

      {extendTarget && (
        <div className="card highlight">
          <h3>Gia hạn đơn #{extendTarget.id} — {extendTarget.customerName}</h3>
          <p className="meta">
            Khu: {extendTarget.zone?.name} · Kết thúc hiện tại: {extendTarget.endDate} · Đã gia hạn: {extendTarget.extensionCount}/3 lần
          </p>
          <form className="inline-form" onSubmit={handleExtendSubmit}>
            <label>
              Số ngày thêm (1–10):
              <input
                type="number"
                min="1"
                max="10"
                step="1"
                value={extraDays}
                onChange={(e) => setExtraDays(e.target.value)}
              />
            </label>
            <button type="submit">Xác nhận gia hạn</button>
            <button type="button" className="secondary" onClick={() => setExtendTarget(null)}>
              Đóng
            </button>
          </form>
        </div>
      )}

      {checkoutTarget && (
        <div className="card highlight">
          <h3>Trả chỗ đơn #{checkoutTarget.id} — {checkoutTarget.customerName}</h3>
          <p className="meta">
            Khu: {checkoutTarget.zone?.name} · Hạn trả: {checkoutTarget.endDate} · Cọc: {money(checkoutTarget.deposit)}
          </p>
          <form className="inline-form" onSubmit={handleCheckOutSubmit}>
            <label>
              <input
                type="radio"
                name="cardReturned"
                checked={cardReturned === true}
                onChange={() => setCardReturned(true)}
              />{" "}
              Đã trả thẻ (0 VND)
            </label>
            <label>
              <input
                type="radio"
                name="cardReturned"
                checked={cardReturned === false}
                onChange={() => setCardReturned(false)}
              />{" "}
              Mất thẻ (200.000 VND)
            </label>
            <button type="submit">Xác nhận trả chỗ</button>
            <button type="button" className="secondary" onClick={() => setCheckoutTarget(null)}>
              Đóng
            </button>
          </form>
        </div>
      )}

      {checkoutResult && (
        <div className="card">
          <h3>Kết quả trả chỗ đơn #{checkoutResult.id}</h3>
          <p>
            Ngày trả: <strong>{checkoutResult.checkoutDate}</strong> · Phí quá hạn:{" "}
            <strong>{money(checkoutResult.overstayFee)}</strong> · Phí thẻ:{" "}
            <strong>{money(checkoutResult.cardFee)}</strong> · Hoàn cọc:{" "}
            <strong>{money(checkoutResult.refundAmount)}</strong> · Thu thêm:{" "}
            <strong>{money(checkoutResult.extraCharge)}</strong>
          </p>
          <button type="button" className="secondary" onClick={() => setCheckoutResult(null)}>
            Ẩn kết quả
          </button>
        </div>
      )}

      {historyData && (
        <div className="card">
          <h3>Lịch sử gia hạn đơn #{historyData.booking.id} — {historyData.booking.customerName}</h3>
          {historyData.history.length === 0 ? (
            <p className="meta">Đơn này chưa có lần gia hạn nào.</p>
          ) : (
            <table>
              <thead>
                <tr>
                  <th>Lần</th>
                  <th>Ngày kết thúc cũ</th>
                  <th>Ngày kết thúc mới</th>
                  <th>Số ngày thêm</th>
                  <th>Phí gia hạn</th>
                  <th>Ngày thực hiện</th>
                </tr>
              </thead>
              <tbody>
                {historyData.history.map((item, idx) => (
                  <tr key={item.id}>
                    <td>{idx + 1}</td>
                    <td>{item.oldEndDate}</td>
                    <td>{item.newEndDate}</td>
                    <td>{item.extraDays}</td>
                    <td>{money(item.fee)}</td>
                    <td>{item.createdAt}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
          <div style={{ marginTop: "10px" }}>
            <button type="button" className="secondary" onClick={() => setHistoryData(null)}>
              Đóng lịch sử
            </button>
          </div>
        </div>
      )}

      <div className="card">
        <h3>Danh sách đơn thuê chỗ</h3>
        <div className="filter-row">
          <select value={filters.status} onChange={(e) => changeFilter("status", e.target.value)}>
            <option value="">Tất cả trạng thái</option>
            {Object.entries(STATUS_LABELS).map(([value, label]) => (
              <option key={value} value={value}>{label}</option>
            ))}
          </select>
          <select value={filters.zoneType} onChange={(e) => changeFilter("zoneType", e.target.value)}>
            <option value="">Tất cả loại khu</option>
            {ZONE_TYPES.map((type) => (
              <option key={type} value={type}>{type}</option>
            ))}
          </select>
          <input placeholder="Tìm tên khách" value={filters.q} onChange={(e) => changeFilter("q", e.target.value)} />
        </div>
        <div className="table-wrap">
          <table>
            <thead>
              <tr>
                <th>ID</th>
                <th>Khu</th>
                <th>Khách</th>
                <th>Thời gian</th>
                <th>Tiền thuê</th>
                <th>Cọc / Thanh toán</th>
                <th>Gia hạn</th>
                <th>Trạng thái</th>
                <th>Thao tác</th>
              </tr>
            </thead>
            <tbody>
              {bookings.length === 0 ? (
                <tr>
                  <td colSpan="9" style={{ textAlign: "center", color: "#64748b" }}>
                    Không tìm thấy đơn nào phù hợp.
                  </td>
                </tr>
              ) : (
                bookings.map((booking) => (
              <tr key={booking.id}>
                <td>{booking.id}</td>
                <td>
                  {booking.zone?.name}
                  <div className="sub">{booking.zone?.zoneType}</div>
                </td>
                <td>{booking.customerName}</td>
                <td>{booking.startDate} → {booking.endDate}</td>
                <td>{money(booking.bookingFee + booking.extensionFee)}</td>
                <td>
                  <div>Cọc: {money(booking.deposit)}</div>
                  {booking.status === "COMPLETED" && (
                    <div className="sub">
                      Hoàn: {money(booking.refundAmount)} · Thu thêm: {money(booking.extraCharge)}
                    </div>
                  )}
                </td>
                <td>{booking.extensionCount}/3</td>
                <td>{STATUS_LABELS[booking.status] || booking.status}</td>
                <td className="actions-cell">
                  {booking.status === "RESERVED" && (
                    <button type="button" onClick={() => handleCheckIn(booking)}>
                      Check-in
                    </button>
                  )}
                  {(booking.status === "RESERVED" || booking.status === "ACTIVE") && (
                    <button
                      type="button"
                      className="secondary"
                      onClick={() => {
                        setExtendTarget(booking);
                        setExtraDays("1");
                      }}
                    >
                      Gia hạn
                    </button>
                  )}
                  {booking.status === "ACTIVE" && (
                    <button
                      type="button"
                      onClick={() => {
                        setCheckoutTarget(booking);
                        setCardReturned(true);
                      }}
                    >
                      Trả chỗ
                    </button>
                  )}
                  <button type="button" className="secondary" onClick={() => handleViewHistory(booking)}>
                    Lịch sử
                  </button>
                </td>
              </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      <div className="card">
        <h3>Báo cáo doanh thu theo tháng</h3>
        <form className="inline-form" onSubmit={handleLoadReport}>
          <label>
            Tháng (YYYY-MM):
            <input
              type="text"
              placeholder="2026-12"
              value={reportMonth}
              onChange={(e) => setReportMonth(e.target.value)}
            />
          </label>
          <button type="submit">Xem báo cáo</button>
        </form>
        {reportData && (
          <table style={{ marginTop: "12px" }}>
            <thead>
              <tr>
                <th>Loại khu</th>
                <th>Số đơn hoàn tất</th>
                <th>Doanh thu</th>
              </tr>
            </thead>
            <tbody>
              {reportData.groups.map((g) => (
                <tr key={g.zoneType}>
                  <td>{g.zoneType}</td>
                  <td>{g.bookingCount}</td>
                  <td>{money(g.revenue)}</td>
                </tr>
              ))}
              <tr className="total-row">
                <td><strong>Tổng cộng ({reportData.month})</strong></td>
                <td><strong>{reportData.totalBookings}</strong></td>
                <td><strong>{money(reportData.totalRevenue)}</strong></td>
              </tr>
            </tbody>
          </table>
        )}
      </div>
    </div>
  );
}
