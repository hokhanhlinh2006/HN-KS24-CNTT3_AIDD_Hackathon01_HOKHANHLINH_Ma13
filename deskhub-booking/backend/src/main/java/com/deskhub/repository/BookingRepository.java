package com.deskhub.repository;

import com.deskhub.model.Booking;
import com.deskhub.model.BookingStatus;
import java.util.List;
import org.springframework.data.jpa.repository.JpaRepository;

public interface BookingRepository extends JpaRepository<Booking, Long> {
  List<Booking> findAllByOrderByIdAsc();

  List<Booking> findByZoneIdAndStatusIn(Long zoneId, List<BookingStatus> statuses);
}
