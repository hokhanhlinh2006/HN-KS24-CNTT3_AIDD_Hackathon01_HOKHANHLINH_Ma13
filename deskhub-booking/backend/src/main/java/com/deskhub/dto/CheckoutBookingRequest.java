package com.deskhub.dto;

import com.fasterxml.jackson.databind.JsonNode;

/**
 * Keeps cardReturned as raw JSON so missing values, strings, or numbers
 * are rejected instead of being coerced to boolean by Jackson.
 */
public class CheckoutBookingRequest {
  private JsonNode cardReturned;

  public Boolean getCardReturned() {
    if (cardReturned == null || !cardReturned.isBoolean()) {
      return null;
    }
    return cardReturned.booleanValue();
  }

  public void setCardReturned(JsonNode cardReturned) {
    this.cardReturned = cardReturned;
  }
}
