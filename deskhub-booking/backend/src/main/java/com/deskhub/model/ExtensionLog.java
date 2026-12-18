package com.deskhub.model;

import jakarta.persistence.*;
import java.time.LocalDate;

@Entity
@Table(name = "extension_logs")
public class ExtensionLog {
  @Id
  @GeneratedValue(strategy = GenerationType.IDENTITY)
  private Long id;

  @Column(name = "booking_id", nullable = false)
  private Long bookingId;

  @Column(name = "old_end_date", nullable = false)
  private LocalDate oldEndDate;

  @Column(name = "new_end_date", nullable = false)
  private LocalDate newEndDate;

  @Column(name = "extra_days", nullable = false)
  private int extraDays;

  @Column(nullable = false)
  private int fee;

  @Column(name = "created_at", nullable = false)
  private LocalDate createdAt;

  public Long getId() { return id; }
  public void setId(Long id) { this.id = id; }

  public Long getBookingId() { return bookingId; }
  public void setBookingId(Long bookingId) { this.bookingId = bookingId; }

  public LocalDate getOldEndDate() { return oldEndDate; }
  public void setOldEndDate(LocalDate oldEndDate) { this.oldEndDate = oldEndDate; }

  public LocalDate getNewEndDate() { return newEndDate; }
  public void setNewEndDate(LocalDate newEndDate) { this.newEndDate = newEndDate; }

  public int getExtraDays() { return extraDays; }
  public void setExtraDays(int extraDays) { this.extraDays = extraDays; }

  public int getFee() { return fee; }
  public void setFee(int fee) { this.fee = fee; }

  public LocalDate getCreatedAt() { return createdAt; }
  public void setCreatedAt(LocalDate createdAt) { this.createdAt = createdAt; }
}
