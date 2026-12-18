package com.deskhub.controller;

import com.deskhub.model.Zone;
import com.deskhub.service.BookingService;
import java.util.List;
import java.util.Map;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/zones")
public class ZoneController {
  private final BookingService bookingService;

  public ZoneController(BookingService bookingService) {
    this.bookingService = bookingService;
  }

  @GetMapping
  public Map<String, List<Zone>> listZones() {
    return Map.of("zones", bookingService.listZones());
  }
}
