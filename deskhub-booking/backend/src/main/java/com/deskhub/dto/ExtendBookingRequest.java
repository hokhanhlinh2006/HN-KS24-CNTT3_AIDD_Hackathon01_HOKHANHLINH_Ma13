package com.deskhub.dto;

import com.fasterxml.jackson.databind.JsonNode;

/**
 * Keeps extraDays as raw JSON so non-integer numbers (e.g. 2.5) and strings (e.g. "3")
 * are rejected instead of being coerced by Jackson.
 */
public class ExtendBookingRequest {
  private JsonNode extraDays;

  public Integer getExtraDays() {
    if (extraDays == null || !extraDays.isIntegralNumber() || !extraDays.canConvertToInt()) {
      return null;
    }
    return extraDays.intValue();
  }

  public void setExtraDays(JsonNode extraDays) {
    this.extraDays = extraDays;
  }
}
