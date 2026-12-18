package com.deskhub.controller;

import com.deskhub.dto.CheckoutBookingRequest;
import com.deskhub.dto.CreateBookingRequest;
import com.deskhub.dto.ExtendBookingRequest;
import com.deskhub.model.Booking;
import com.deskhub.service.BookingService;
import java.util.List;
import java.util.Map;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/bookings")
public class BookingController {
  private final BookingService bookingService;

  public BookingController(BookingService bookingService) {
    this.bookingService = bookingService;
  }

  @GetMapping
  public Map<String, List<Booking>> listBookings(
      @RequestParam(required = false) String status,
      @RequestParam(required = false) String zoneType,
      @RequestParam(required = false) String q) {
    return Map.of("bookings", bookingService.listBookings(status, zoneType, q));
  }

  @GetMapping("/{id}")
  public Map<String, Object> getBookingDetail(@PathVariable Long id) {
    return bookingService.getBookingDetail(id);
  }

  @PostMapping
  public ResponseEntity<Map<String, Booking>> createBooking(@RequestBody CreateBookingRequest request) {
    Booking created = bookingService.createBooking(request);
    return ResponseEntity.status(HttpStatus.CREATED).body(Map.of("booking", created));
  }

  @PostMapping("/{id}/checkin")
  public Map<String, Booking> checkInBooking(@PathVariable Long id) {
    return Map.of("booking", bookingService.checkInBooking(id));
  }

  @PostMapping("/{id}/extend")
  public Map<String, Object> extendBooking(
      @PathVariable Long id,
      @RequestBody(required = false) ExtendBookingRequest request) {
    Integer extraDays = request != null ? request.getExtraDays() : null;
    return bookingService.extendBooking(id, extraDays);
  }

  @PostMapping("/{id}/checkout")
  public Map<String, Booking> checkOutBooking(
      @PathVariable Long id,
      @RequestBody(required = false) CheckoutBookingRequest request) {
    Boolean cardReturned = request != null ? request.getCardReturned() : null;
    return Map.of("booking", bookingService.checkOutBooking(id, cardReturned));
  }
}
