package com.deskhub.model;

import jakarta.persistence.*;
import java.time.LocalDate;

@Entity
@Table(name = "bookings")
public class Booking {
  @Id
  @GeneratedValue(strategy = GenerationType.IDENTITY)
  private Long id;

  @ManyToOne(fetch = FetchType.EAGER, optional = false)
  @JoinColumn(name = "zone_id", nullable = false)
  private Zone zone;

  @Column(name = "customer_name", nullable = false, length = 100)
  private String customerName;

  @Column(name = "start_date", nullable = false)
  private LocalDate startDate;

  @Column(name = "end_date", nullable = false)
  private LocalDate endDate;

  @Column(name = "booking_fee", nullable = false)
  private int bookingFee;

  @Column(nullable = false)
  private int deposit;

  @Enumerated(EnumType.STRING)
  @Column(nullable = false, length = 20)
  private BookingStatus status = BookingStatus.RESERVED;

  @Column(name = "extension_count", nullable = false)
  private int extensionCount = 0;

  @Column(name = "extension_fee", nullable = false)
  private int extensionFee = 0;

  @Column(name = "overstay_fee", nullable = false)
  private int overstayFee = 0;

  @Column(name = "card_fee", nullable = false)
  private int cardFee = 0;

  @Column(name = "refund_amount", nullable = false)
  private int refundAmount = 0;

  @Column(name = "extra_charge", nullable = false)
  private int extraCharge = 0;

  @Column(name = "checkout_date")
  private LocalDate checkoutDate;

  public Long getId() { return id; }
  public void setId(Long id) { this.id = id; }

  public Zone getZone() { return zone; }
  public void setZone(Zone zone) { this.zone = zone; }

  public String getCustomerName() { return customerName; }
  public void setCustomerName(String customerName) { this.customerName = customerName; }

  public LocalDate getStartDate() { return startDate; }
  public void setStartDate(LocalDate startDate) { this.startDate = startDate; }

  public LocalDate getEndDate() { return endDate; }
  public void setEndDate(LocalDate endDate) { this.endDate = endDate; }

  public int getBookingFee() { return bookingFee; }
  public void setBookingFee(int bookingFee) { this.bookingFee = bookingFee; }

  public int getDeposit() { return deposit; }
  public void setDeposit(int deposit) { this.deposit = deposit; }

  public BookingStatus getStatus() { return status; }
  public void setStatus(BookingStatus status) { this.status = status; }

  public int getExtensionCount() { return extensionCount; }
  public void setExtensionCount(int extensionCount) { this.extensionCount = extensionCount; }

  public int getExtensionFee() { return extensionFee; }
  public void setExtensionFee(int extensionFee) { this.extensionFee = extensionFee; }

  public int getOverstayFee() { return overstayFee; }
  public void setOverstayFee(int overstayFee) { this.overstayFee = overstayFee; }

  public int getCardFee() { return cardFee; }
  public void setCardFee(int cardFee) { this.cardFee = cardFee; }

  public int getRefundAmount() { return refundAmount; }
  public void setRefundAmount(int refundAmount) { this.refundAmount = refundAmount; }

  public int getExtraCharge() { return extraCharge; }
  public void setExtraCharge(int extraCharge) { this.extraCharge = extraCharge; }

  public LocalDate getCheckoutDate() { return checkoutDate; }
  public void setCheckoutDate(LocalDate checkoutDate) { this.checkoutDate = checkoutDate; }
}
