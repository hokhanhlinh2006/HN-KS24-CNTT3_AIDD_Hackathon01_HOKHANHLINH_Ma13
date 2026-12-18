package com.deskhub.model;

import jakarta.persistence.*;

@Entity
@Table(name = "zones")
public class Zone {
  @Id
  @GeneratedValue(strategy = GenerationType.IDENTITY)
  private Long id;

  @Column(nullable = false, length = 100)
  private String name;

  @Enumerated(EnumType.STRING)
  @Column(name = "zone_type", nullable = false, length = 10)
  private ZoneType zoneType;

  @Column(name = "seat_count", nullable = false)
  private int seatCount;

  @Column(name = "daily_rate", nullable = false)
  private int dailyRate;

  @Column(nullable = false)
  private int deposit;

  public Long getId() { return id; }
  public void setId(Long id) { this.id = id; }

  public String getName() { return name; }
  public void setName(String name) { this.name = name; }

  public ZoneType getZoneType() { return zoneType; }
  public void setZoneType(ZoneType zoneType) { this.zoneType = zoneType; }

  public int getSeatCount() { return seatCount; }
  public void setSeatCount(int seatCount) { this.seatCount = seatCount; }

  public int getDailyRate() { return dailyRate; }
  public void setDailyRate(int dailyRate) { this.dailyRate = dailyRate; }

  public int getDeposit() { return deposit; }
  public void setDeposit(int deposit) { this.deposit = deposit; }
}
