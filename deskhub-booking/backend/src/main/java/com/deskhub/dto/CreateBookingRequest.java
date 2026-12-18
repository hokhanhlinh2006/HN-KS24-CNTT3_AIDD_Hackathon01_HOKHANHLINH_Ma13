package com.deskhub.dto;

public class CreateBookingRequest {
  private Long zoneId;
  private String customerName;
  private String startDate;
  private String endDate;

  public Long getZoneId() { return zoneId; }
  public void setZoneId(Long zoneId) { this.zoneId = zoneId; }

  public String getCustomerName() { return customerName; }
  public void setCustomerName(String customerName) { this.customerName = customerName; }

  public String getStartDate() { return startDate; }
  public void setStartDate(String startDate) { this.startDate = startDate; }

  public String getEndDate() { return endDate; }
  public void setEndDate(String endDate) { this.endDate = endDate; }
}
