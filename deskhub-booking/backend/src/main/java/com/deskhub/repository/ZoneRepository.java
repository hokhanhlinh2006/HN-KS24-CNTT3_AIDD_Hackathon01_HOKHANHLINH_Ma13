package com.deskhub.repository;

import com.deskhub.model.Zone;
import java.util.List;
import org.springframework.data.jpa.repository.JpaRepository;

public interface ZoneRepository extends JpaRepository<Zone, Long> {
  List<Zone> findAllByOrderByIdAsc();
}
