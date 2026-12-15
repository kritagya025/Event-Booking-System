package com.kritagya.event_booking_system.domain.event;

import java.math.BigDecimal;

/**
 * Domain event published when a new booking is created.
 */
public record BookingCreatedEvent(
        Long bookingId,
        String userEmail,
        Long eventId,
        int quantity,
        BigDecimal totalAmount,
        Integer remainingSeats
) {
}
