package com.deskhub.repository;

import com.deskhub.model.ExtensionLog;
import java.util.List;
import org.springframework.data.jpa.repository.JpaRepository;

public interface ExtensionLogRepository extends JpaRepository<ExtensionLog, Long> {
  List<ExtensionLog> findByBookingIdOrderByIdAsc(Long bookingId);
}
