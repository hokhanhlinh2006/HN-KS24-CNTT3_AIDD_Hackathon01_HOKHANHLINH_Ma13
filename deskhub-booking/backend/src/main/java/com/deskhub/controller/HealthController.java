package com.deskhub.controller;

import com.deskhub.service.BookingService;
import java.util.Map;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api")
public class HealthController {
  private final BookingService bookingService;

  public HealthController(BookingService bookingService) {
    this.bookingService = bookingService;
  }

  @GetMapping("/health")
  public Map<String, Object> health() {
    return Map.of("ok", true, "today", bookingService.getToday().toString());
  }
}
