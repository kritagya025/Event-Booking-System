package com.kritagya.event_booking_system.domain.event;

import com.kritagya.event_booking_system.entity.Booking;
import com.kritagya.event_booking_system.entity.User;

/**
 * Domain event published when an existing booking is cancelled and seats are released.
 */
public record BookingCancelledEvent(
        Long bookingId,
        Long eventId,
        Integer availableSeats,
        User user,
        Booking booking
) {
}
