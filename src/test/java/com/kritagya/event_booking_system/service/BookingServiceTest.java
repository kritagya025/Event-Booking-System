package com.kritagya.event_booking_system.service;

import com.kritagya.event_booking_system.domain.event.BookingCancelledEvent;
import com.kritagya.event_booking_system.domain.event.BookingCreatedEvent;
import com.kritagya.event_booking_system.dto.BookingRequestDTO;
import com.kritagya.event_booking_system.dto.BookingResponseDTO;
import com.kritagya.event_booking_system.entity.Booking;
import com.kritagya.event_booking_system.entity.Event;
import com.kritagya.event_booking_system.entity.Seat;
import com.kritagya.event_booking_system.entity.User;
import com.kritagya.event_booking_system.entity.Venue;
import com.kritagya.event_booking_system.enums.BookingStatus;
import com.kritagya.event_booking_system.enums.EventStatus;
import com.kritagya.event_booking_system.enums.Role;
import com.kritagya.event_booking_system.enums.SeatStatus;
import com.kritagya.event_booking_system.enums.SeatType;
import com.kritagya.event_booking_system.exception.BookingNotFoundException;
import com.kritagya.event_booking_system.exception.SeatNotFoundException;
import com.kritagya.event_booking_system.repository.BookingRepository;
import com.kritagya.event_booking_system.repository.EventRepository;
import com.kritagya.event_booking_system.repository.SeatRepository;
import com.kritagya.event_booking_system.repository.UserRepository;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.context.ApplicationEventPublisher;
import org.springframework.test.util.ReflectionTestUtils;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.time.LocalTime;
import java.util.List;
import java.util.Optional;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.*;

@ExtendWith(MockitoExtension.class)
class BookingServiceTest {

    @Mock
    private BookingRepository bookingRepository;

    @Mock
    private UserRepository userRepository;

    @Mock
    private EventRepository eventRepository;

    @Mock
    private SeatRepository seatRepository;

    @Mock
    private com.kritagya.event_booking_system.repository.TicketRepository ticketRepository;

    @Mock
    private com.kritagya.event_booking_system.logging.AuditLogger auditLogger;

    @Mock
    private CouponService couponService;

    @Mock
    private ApplicationEventPublisher eventPublisher;

    @InjectMocks
    private BookingService bookingService;

    private User user;
    private Event event;
    private Venue venue;
    private Booking booking;
    private BookingRequestDTO requestDTO;

    @BeforeEach
    void setUp() {
        venue = new Venue("Test Venue", "123 Test St", 500, "A test venue");

        user = new User("Jane", "Doe", "jane@example.com", "encoded", "1234567890", Role.CUSTOMER);

        event = new Event("Concert", "Live concert", LocalDate.now().plusDays(30),
                LocalTime.of(19, 0), LocalTime.of(23, 0), "MUSIC",
                EventStatus.PUBLISHED, BigDecimal.valueOf(100), 50, venue);

        booking = new Booking(LocalDateTime.now(), BookingStatus.CONFIRMED, 2,
                BigDecimal.valueOf(200), user, event);

        requestDTO = new BookingRequestDTO(1L, 1L, 2);
    }

    @Test
    @DisplayName("Should create booking and decrement available seats")
    void createBooking_Success() {
        when(userRepository.findById(1L)).thenReturn(Optional.of(user));
        when(eventRepository.findByIdAndDeletedFalseWithLock(1L)).thenReturn(Optional.of(event));
        when(eventRepository.save(any(Event.class))).thenReturn(event);
        when(bookingRepository.save(any(Booking.class))).thenReturn(booking);

        BookingResponseDTO result = bookingService.createBooking(requestDTO);

        assertThat(result).isNotNull();
        assertThat(result.getQuantity()).isEqualTo(2);
        assertThat(event.getAvailableSeats()).isEqualTo(48);
        verify(eventRepository).save(event);
        verify(eventPublisher).publishEvent(any(BookingCreatedEvent.class));
    }

    @Test
    @DisplayName("Should reject booking when not enough seats")
    void createBooking_NotEnoughSeats() {
        event.setAvailableSeats(1);
        when(userRepository.findById(1L)).thenReturn(Optional.of(user));
        when(eventRepository.findByIdAndDeletedFalseWithLock(1L)).thenReturn(Optional.of(event));

        assertThatThrownBy(() -> bookingService.createBooking(requestDTO))
                .isInstanceOf(IllegalArgumentException.class)
                .hasMessageContaining("Not enough seats available");
    }

    @Test
    @DisplayName("Should reject booking past registration deadline")
    void createBooking_PastDeadline() {
        event.setRegistrationDeadline(LocalDate.now().minusDays(1));
        when(userRepository.findById(1L)).thenReturn(Optional.of(user));
        when(eventRepository.findByIdAndDeletedFalseWithLock(1L)).thenReturn(Optional.of(event));

        assertThatThrownBy(() -> bookingService.createBooking(requestDTO))
                .isInstanceOf(IllegalArgumentException.class)
                .hasMessageContaining("Registration deadline has passed");
    }

    @Test
    @DisplayName("Should cancel booking and restore seats")
    void cancelBooking_Success() {
        when(bookingRepository.findById(1L)).thenReturn(Optional.of(booking));
        when(eventRepository.save(any(Event.class))).thenReturn(event);
        when(bookingRepository.save(any(Booking.class))).thenReturn(booking);

        int seatsBefore = event.getAvailableSeats();
        BookingResponseDTO result = bookingService.cancelBooking(1L);

        assertThat(result).isNotNull();
        assertThat(booking.getBookingStatus()).isEqualTo(BookingStatus.CANCELLED);
        assertThat(event.getAvailableSeats()).isEqualTo(seatsBefore + 2);
        verify(eventPublisher).publishEvent(any(BookingCancelledEvent.class));
    }

    @Test
    @DisplayName("Should reject cancelling already cancelled booking")
    void cancelBooking_AlreadyCancelled() {
        booking.setBookingStatus(BookingStatus.CANCELLED);
        when(bookingRepository.findById(1L)).thenReturn(Optional.of(booking));

        assertThatThrownBy(() -> bookingService.cancelBooking(1L))
                .isInstanceOf(IllegalArgumentException.class)
                .hasMessageContaining("already cancelled");
    }

    @Test
    @DisplayName("Should throw BookingNotFoundException")
    void getBooking_NotFound() {
        when(bookingRepository.findByIdWithDetails(99L)).thenReturn(Optional.empty());

        assertThatThrownBy(() -> bookingService.getBooking(99L))
                .isInstanceOf(BookingNotFoundException.class);
    }

    @Test
    @DisplayName("Should reject booking when quantity exceeds maximum allowed limit")
    void createBooking_QuantityExceedsLimit() {
        requestDTO.setQuantity(11);
        when(userRepository.findById(1L)).thenReturn(Optional.of(user));
        when(eventRepository.findByIdAndDeletedFalseWithLock(1L)).thenReturn(Optional.of(event));

        assertThatThrownBy(() -> bookingService.createBooking(requestDTO))
                .isInstanceOf(IllegalArgumentException.class)
                .hasMessageContaining("Maximum of 10 tickets allowed");
    }

    @Test
    @DisplayName("Should reject booking when selected seat count does not match ticket quantity")
    void createBooking_SeatCountMismatch() {
        requestDTO.setQuantity(2);
        requestDTO.setSeatIds(List.of(101L)); // Only 1 seat for 2 tickets
        when(userRepository.findById(1L)).thenReturn(Optional.of(user));
        when(eventRepository.findByIdAndDeletedFalseWithLock(1L)).thenReturn(Optional.of(event));

        assertThatThrownBy(() -> bookingService.createBooking(requestDTO))
                .isInstanceOf(IllegalArgumentException.class)
                .hasMessageContaining("must match the booking quantity");
    }

    @Test
    @DisplayName("Should reject booking when seat ID does not exist")
    void createBooking_SeatNotFound() {
        requestDTO.setQuantity(1);
        requestDTO.setSeatIds(List.of(999L));
        when(userRepository.findById(1L)).thenReturn(Optional.of(user));
        when(eventRepository.findByIdAndDeletedFalseWithLock(1L)).thenReturn(Optional.of(event));
        when(seatRepository.findAllByIdInWithLock(List.of(999L))).thenReturn(List.of());

        assertThatThrownBy(() -> bookingService.createBooking(requestDTO))
                .isInstanceOf(SeatNotFoundException.class);
    }

    @Test
    @DisplayName("Should reject booking when seat belongs to a different venue")
    void createBooking_SeatBelongsToDifferentVenue() {
        ReflectionTestUtils.setField(venue, "id", 10L);

        Venue wrongVenue = new Venue("Other Venue", "Other Address", 200, "Wrong");
        ReflectionTestUtils.setField(wrongVenue, "id", 20L);

        Seat foreignSeat = new Seat("A1", "A", SeatType.REGULAR, SeatStatus.AVAILABLE, wrongVenue);
        ReflectionTestUtils.setField(foreignSeat, "id", 101L);

        requestDTO.setQuantity(1);
        requestDTO.setSeatIds(List.of(101L));
        when(userRepository.findById(1L)).thenReturn(Optional.of(user));
        when(eventRepository.findByIdAndDeletedFalseWithLock(1L)).thenReturn(Optional.of(event));
        when(seatRepository.findAllByIdInWithLock(List.of(101L))).thenReturn(List.of(foreignSeat));

        assertThatThrownBy(() -> bookingService.createBooking(requestDTO))
                .isInstanceOf(IllegalArgumentException.class)
                .hasMessageContaining("does not belong to the venue");
    }

    @Test
    @DisplayName("Should reject booking containing duplicate seat IDs")
    void createBooking_DuplicateSeatIdsRejected() {
        requestDTO.setQuantity(2);
        requestDTO.setSeatIds(List.of(101L, 101L));
        when(userRepository.findById(1L)).thenReturn(Optional.of(user));
        when(eventRepository.findByIdAndDeletedFalseWithLock(1L)).thenReturn(Optional.of(event));

        assertThatThrownBy(() -> bookingService.createBooking(requestDTO))
                .isInstanceOf(IllegalArgumentException.class)
                .hasMessageContaining("Duplicate seat IDs");
        verify(seatRepository, never()).findAllByIdInWithLock(anyList());
    }

    @Test
    @DisplayName("Should batch-lock seats in deterministic ascending order to prevent deadlocks")
    void createBooking_LocksSeatsInSortedOrder() {
        ReflectionTestUtils.setField(venue, "id", 10L);
        Seat seatA = new Seat("A1", "A", SeatType.REGULAR, SeatStatus.AVAILABLE, venue);
        ReflectionTestUtils.setField(seatA, "id", 101L);
        Seat seatB = new Seat("A2", "A", SeatType.REGULAR, SeatStatus.AVAILABLE, venue);
        ReflectionTestUtils.setField(seatB, "id", 102L);

        requestDTO.setQuantity(2);
        requestDTO.setSeatIds(List.of(102L, 101L));
        when(userRepository.findById(1L)).thenReturn(Optional.of(user));
        when(eventRepository.findByIdAndDeletedFalseWithLock(1L)).thenReturn(Optional.of(event));
        when(seatRepository.findAllByIdInWithLock(List.of(101L, 102L))).thenReturn(List.of(seatA, seatB));
        when(eventRepository.save(any(Event.class))).thenReturn(event);
        when(bookingRepository.save(any(Booking.class))).thenReturn(booking);

        bookingService.createBooking(requestDTO);

        verify(seatRepository).findAllByIdInWithLock(List.of(101L, 102L));
        assertThat(seatA.getStatus()).isEqualTo(SeatStatus.BOOKED);
        assertThat(seatB.getStatus()).isEqualTo(SeatStatus.BOOKED);
    }
}
