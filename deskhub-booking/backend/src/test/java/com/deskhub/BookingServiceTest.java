package com.deskhub;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.*;

import com.deskhub.dto.CheckoutBookingRequest;
import com.deskhub.dto.ExtendBookingRequest;
import com.deskhub.exception.ApiException;
import com.deskhub.model.Booking;
import com.deskhub.model.BookingStatus;
import com.deskhub.model.ExtensionLog;
import com.deskhub.model.Zone;
import com.deskhub.model.ZoneType;
import com.deskhub.repository.BookingRepository;
import com.deskhub.repository.ExtensionLogRepository;
import com.deskhub.repository.ZoneRepository;
import com.deskhub.service.BookingService;
import com.fasterxml.jackson.databind.ObjectMapper;
import java.time.LocalDate;
import java.util.List;
import java.util.Map;
import java.util.Optional;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.http.HttpStatus;

@ExtendWith(MockitoExtension.class)
class BookingServiceTest {

  @Mock private BookingRepository bookingRepository;
  @Mock private ZoneRepository zoneRepository;
  @Mock private ExtensionLogRepository extensionLogRepository;

  private BookingService service;
  private Zone openZone;
  private Zone quietZone;
  private Zone privateZone;

  @BeforeEach
  void setUp() {
    service = new BookingService(bookingRepository, zoneRepository, extensionLogRepository, "2026-12-15");
    openZone = makeZone(1L, "Open Hall A", ZoneType.OPEN, 4, 120000, 300000);
    quietZone = makeZone(3L, "Quiet Room 1", ZoneType.QUIET, 2, 150000, 400000);
    privateZone = makeZone(5L, "Private Booth 1", ZoneType.PRIVATE, 1, 300000, 800000);
  }

  private Zone makeZone(Long id, String name, ZoneType type, int seats, int rate, int deposit) {
    Zone z = new Zone();
    z.setId(id);
    z.setName(name);
    z.setZoneType(type);
    z.setSeatCount(seats);
    z.setDailyRate(rate);
    z.setDeposit(deposit);
    return z;
  }

  private Booking makeBooking(Long id, Zone zone, String customer, String start, String end, BookingStatus status) {
    Booking b = new Booking();
    b.setId(id);
    b.setZone(zone);
    b.setCustomerName(customer);
    b.setStartDate(LocalDate.parse(start));
    b.setEndDate(LocalDate.parse(end));
    b.setBookingFee(BookingService.lengthOf(b.getStartDate(), b.getEndDate()) * zone.getDailyRate());
    b.setDeposit(zone.getDeposit());
    b.setStatus(status);
    return b;
  }

  @Test
  void listBookings_trimsCaseInsensitiveAndFiltersZoneType() {
    Booking b1 = makeBooking(1L, openZone, "Bui Thanh Mai", "2026-12-15", "2026-12-16", BookingStatus.RESERVED);
    Booking b2 = makeBooking(2L, quietZone, "Bui Thanh Mai", "2026-12-15", "2026-12-16", BookingStatus.ACTIVE);
    when(bookingRepository.findAllByOrderByIdAsc()).thenReturn(List.of(b1, b2));

    List<Booking> result = service.listBookings("ACTIVE", "QUIET", "  bui  ");
    assertEquals(1, result.size());
    assertEquals(2L, result.get(0).getId());

    List<Booking> allOnSpaces = service.listBookings(null, null, "   ");
    assertEquals(2, allOnSpaces.size());

    ApiException ex = assertThrows(ApiException.class, () -> service.listBookings(null, "VIP", null));
    assertEquals(HttpStatus.BAD_REQUEST, ex.getStatus());
  }

  @Test
  void checkInBooking_validAndInvalidCases() {
    Booking b = makeBooking(1L, openZone, "Nguyen Minh Anh", "2026-12-15", "2026-12-19", BookingStatus.RESERVED);
    when(bookingRepository.findById(1L)).thenReturn(Optional.of(b));
    when(bookingRepository.save(any())).thenAnswer(inv -> inv.getArgument(0));

    Booking checkedIn = service.checkInBooking(1L);
    assertEquals(BookingStatus.ACTIVE, checkedIn.getStatus());

    Booking future = makeBooking(2L, quietZone, "Tran Quoc Bao", "2026-12-17", "2026-12-20", BookingStatus.RESERVED);
    when(bookingRepository.findById(2L)).thenReturn(Optional.of(future));
    ApiException ex = assertThrows(ApiException.class, () -> service.checkInBooking(2L));
    assertEquals(HttpStatus.CONFLICT, ex.getStatus());
  }

  @Test
  void extendBooking_tierPricingDoesNotMutateZoneRate() {
    Booking b = makeBooking(1L, openZone, "Khach A", "2026-12-15", "2026-12-19", BookingStatus.ACTIVE);
    when(bookingRepository.findById(1L)).thenReturn(Optional.of(b));
    when(bookingRepository.findByCustomerNameAndStatusIn("Khach A", List.of(BookingStatus.RESERVED, BookingStatus.ACTIVE)))
        .thenReturn(List.of(b));
    when(bookingRepository.findByZoneIdAndStatusIn(1L, List.of(BookingStatus.RESERVED, BookingStatus.ACTIVE)))
        .thenReturn(List.of(b));
    when(bookingRepository.save(any())).thenAnswer(inv -> inv.getArgument(0));
    when(extensionLogRepository.save(any())).thenAnswer(inv -> inv.getArgument(0));
    when(extensionLogRepository.findByBookingIdOrderByIdAsc(1L)).thenReturn(List.of());

    // 7 days: 5 * 120000 + 2 * 120000 * 0.7 = 600000 + 168000 = 768000
    Map<String, Object> res = service.extendBooking(1L, 7);
    assertEquals(768000, res.get("fee"));
    assertEquals(120000, openZone.getDailyRate());
    assertEquals(LocalDate.parse("2026-12-26"), b.getEndDate());
    assertEquals(1, b.getExtensionCount());
  }

  @Test
  void extendBooking_rejectsWhenZoneFullDuringExtension() {
    Booking b3 = makeBooking(3L, privateZone, "Pham Gia Huy", "2026-12-10", "2026-12-16", BookingStatus.ACTIVE);
    Booking b4 = makeBooking(4L, privateZone, "Le Thu Ha", "2026-12-18", "2026-12-22", BookingStatus.RESERVED);
    when(bookingRepository.findById(3L)).thenReturn(Optional.of(b3));
    when(bookingRepository.findByCustomerNameAndStatusIn("Pham Gia Huy", List.of(BookingStatus.RESERVED, BookingStatus.ACTIVE)))
        .thenReturn(List.of(b3));
    when(bookingRepository.findByZoneIdAndStatusIn(5L, List.of(BookingStatus.RESERVED, BookingStatus.ACTIVE)))
        .thenReturn(List.of(b3, b4));

    ApiException ex = assertThrows(ApiException.class, () -> service.extendBooking(3L, 2));
    assertEquals(HttpStatus.CONFLICT, ex.getStatus());
    verify(bookingRepository, never()).save(any());
    verify(extensionLogRepository, never()).save(any());
  }

  @Test
  void checkOutBooking_overstayCappedAt3DaysAndLostCard() {
    Booking b = makeBooking(6L, quietZone, "Hoang Duc Anh", "2026-12-01", "2026-12-10", BookingStatus.ACTIVE);
    // overstay = 5 days -> capped at 3 * 150000 = 450000; lost card = 200000; total = 650000; deposit = 400000 -> extra = 250000
    when(bookingRepository.findById(6L)).thenReturn(Optional.of(b));
    when(bookingRepository.save(any())).thenAnswer(inv -> inv.getArgument(0));

    Booking out = service.checkOutBooking(6L, false);
    assertEquals(BookingStatus.COMPLETED, out.getStatus());
    assertEquals(450000, out.getOverstayFee());
    assertEquals(200000, out.getCardFee());
    assertEquals(0, out.getRefundAmount());
    assertEquals(250000, out.getExtraCharge());
    assertEquals(LocalDate.parse("2026-12-15"), out.getCheckoutDate());
  }

  @Test
  void strictJsonDtoValidation() throws Exception {
    ObjectMapper mapper = new ObjectMapper();
    ExtendBookingRequest decimal = mapper.readValue("{\"extraDays\": 2.5}", ExtendBookingRequest.class);
    assertNull(decimal.getExtraDays());

    ExtendBookingRequest str = mapper.readValue("{\"extraDays\": \"3\"}", ExtendBookingRequest.class);
    assertNull(str.getExtraDays());

    ExtendBookingRequest valid = mapper.readValue("{\"extraDays\": 3}", ExtendBookingRequest.class);
    assertEquals(3, valid.getExtraDays());

    CheckoutBookingRequest badBool = mapper.readValue("{\"cardReturned\": \"true\"}", CheckoutBookingRequest.class);
    assertNull(badBool.getCardReturned());

    CheckoutBookingRequest goodBool = mapper.readValue("{\"cardReturned\": false}", CheckoutBookingRequest.class);
    assertEquals(false, goodBool.getCardReturned());
  }
}
