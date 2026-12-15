package com.kritagya.event_booking_system.domain.event;

import com.kritagya.event_booking_system.entity.Booking;
import com.kritagya.event_booking_system.entity.Event;
import com.kritagya.event_booking_system.entity.User;
import com.kritagya.event_booking_system.enums.BookingStatus;
import com.kritagya.event_booking_system.enums.Role;
import com.kritagya.event_booking_system.service.EmailService;
import com.kritagya.event_booking_system.service.WaitlistService;
import com.kritagya.event_booking_system.websocket.SeatUpdatePublisher;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

import java.math.BigDecimal;
import java.time.LocalDateTime;

import static org.mockito.Mockito.*;

@ExtendWith(MockitoExtension.class)
class BookingDomainEventListenerTest {

    @Mock
    private EmailService emailService;

    @Mock
    private WaitlistService waitlistService;

    @Mock
    private SeatUpdatePublisher seatUpdatePublisher;

    @InjectMocks
    private BookingDomainEventListener listener;

    @Test
    @DisplayName("onBookingCreated broadcasts BOOKED seat availability update")
    void onBookingCreated_PublishesSeatUpdate() {
        BookingCreatedEvent event = new BookingCreatedEvent(10L, "alice@test.com", 5L, 2, BigDecimal.TEN, 48);

        listener.onBookingCreated(event);

        verify(seatUpdatePublisher).publishSeatUpdate(5L, null, "BOOKED", 48);
    }

    @Test
    @DisplayName("onBookingCancelled sends email, promotes waitlist, and broadcasts AVAILABLE update")
    void onBookingCancelled_DispatchesAllSideEffects() {
        User user = new User("Alice", "Test", "alice@test.com", "pass", "123", Role.CUSTOMER);
        Booking booking = new Booking(LocalDateTime.now(), BookingStatus.CANCELLED, 2, BigDecimal.TEN, user, new Event());
        BookingCancelledEvent event = new BookingCancelledEvent(10L, 5L, 50, user, booking);

        listener.onBookingCancelled(event);

        verify(emailService).sendBookingCancellationEmail(user, booking);
        verify(waitlistService).autoPromoteFirstWaitingUser(5L);
        verify(seatUpdatePublisher).publishSeatUpdate(5L, null, "AVAILABLE", 50);
    }

    @Test
    @DisplayName("onBookingCancelled isolates email failure so waitlist and WebSocket still execute")
    void onBookingCancelled_IsolatesFailures() {
        User user = new User("Alice", "Test", "alice@test.com", "pass", "123", Role.CUSTOMER);
        Booking booking = new Booking(LocalDateTime.now(), BookingStatus.CANCELLED, 2, BigDecimal.TEN, user, new Event());
        BookingCancelledEvent event = new BookingCancelledEvent(10L, 5L, 50, user, booking);

        doThrow(new RuntimeException("SMTP down")).when(emailService).sendBookingCancellationEmail(user, booking);

        listener.onBookingCancelled(event);

        verify(waitlistService).autoPromoteFirstWaitingUser(5L);
        verify(seatUpdatePublisher).publishSeatUpdate(5L, null, "AVAILABLE", 50);
    }
}
