package com.kritagya.event_booking_system.domain.event;

import com.kritagya.event_booking_system.service.EmailService;
import com.kritagya.event_booking_system.service.WaitlistService;
import com.kritagya.event_booking_system.websocket.SeatUpdatePublisher;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.stereotype.Component;
import org.springframework.transaction.annotation.Propagation;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.transaction.event.TransactionPhase;
import org.springframework.transaction.event.TransactionalEventListener;

/**
 * Handles booking domain events strictly after database transaction commit so
 * external notifications and WebSocket updates never leak from rolled-back transactions.
 */
@Component
public class BookingDomainEventListener {

    private static final Logger log = LoggerFactory.getLogger(BookingDomainEventListener.class);

    private final EmailService emailService;
    private final WaitlistService waitlistService;
    private final SeatUpdatePublisher seatUpdatePublisher;

    public BookingDomainEventListener(final EmailService emailService,
                                      final WaitlistService waitlistService,
                                      final SeatUpdatePublisher seatUpdatePublisher) {
        this.emailService = emailService;
        this.waitlistService = waitlistService;
        this.seatUpdatePublisher = seatUpdatePublisher;
    }

    @TransactionalEventListener(phase = TransactionPhase.AFTER_COMMIT, fallbackExecution = true)
    public void onBookingCreated(final BookingCreatedEvent event) {
        publishSeatUpdateSafely(event.eventId(), "BOOKED", event.remainingSeats());
    }

    @Transactional(propagation = Propagation.REQUIRES_NEW)
    @TransactionalEventListener(phase = TransactionPhase.AFTER_COMMIT, fallbackExecution = true)
    public void onBookingCancelled(final BookingCancelledEvent event) {
        try {
            emailService.sendBookingCancellationEmail(event.user(), event.booking());
        } catch (Exception e) {
            log.warn("Failed to send cancellation email for booking {}: {}", event.bookingId(), e.getMessage());
        }

        try {
            waitlistService.autoPromoteFirstWaitingUser(event.eventId());
        } catch (Exception e) {
            log.warn("Failed to auto-promote waitlist user for event {}: {}", event.eventId(), e.getMessage());
        }

        publishSeatUpdateSafely(event.eventId(), "AVAILABLE", event.availableSeats());
    }

    private void publishSeatUpdateSafely(final Long eventId, final String status, final Integer availableSeats) {
        try {
            seatUpdatePublisher.publishSeatUpdate(eventId, null, status, availableSeats);
        } catch (Exception e) {
            log.warn("Failed to broadcast WebSocket seat update for event {}: {}", eventId, e.getMessage());
        }
    }
}
