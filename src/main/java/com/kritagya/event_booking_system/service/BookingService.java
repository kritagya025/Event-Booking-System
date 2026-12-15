package com.kritagya.event_booking_system.service;

import com.kritagya.event_booking_system.dto.BookingRequestDTO;
import com.kritagya.event_booking_system.dto.BookingResponseDTO;
import com.kritagya.event_booking_system.entity.Booking;
import com.kritagya.event_booking_system.entity.Event;
import com.kritagya.event_booking_system.entity.Seat;
import com.kritagya.event_booking_system.entity.User;
import com.kritagya.event_booking_system.entity.Ticket;
import com.kritagya.event_booking_system.enums.BookingStatus;
import com.kritagya.event_booking_system.enums.Role;
import com.kritagya.event_booking_system.enums.SeatStatus;
import com.kritagya.event_booking_system.enums.TicketStatus;
import com.kritagya.event_booking_system.exception.BookingNotFoundException;
import com.kritagya.event_booking_system.exception.EventNotFoundException;
import com.kritagya.event_booking_system.exception.SeatNotFoundException;
import com.kritagya.event_booking_system.exception.UserNotFoundException;
import com.kritagya.event_booking_system.logging.AuditLogger;
import com.kritagya.event_booking_system.mapper.BookingMapper;
import com.kritagya.event_booking_system.repository.BookingRepository;
import com.kritagya.event_booking_system.repository.EventRepository;
import com.kritagya.event_booking_system.repository.SeatRepository;
import com.kritagya.event_booking_system.repository.TicketRepository;
import com.kritagya.event_booking_system.repository.UserRepository;
import com.kritagya.event_booking_system.websocket.SeatUpdatePublisher;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.security.access.AccessDeniedException;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.HashSet;
import java.util.List;
import java.util.Objects;
import java.util.Set;
import java.util.stream.Collectors;

@Service
public class BookingService {

    private static final Logger log = LoggerFactory.getLogger(BookingService.class);

    private final BookingRepository bookingRepository;
    private final UserRepository userRepository;
    private final EventRepository eventRepository;
    private final SeatRepository seatRepository;
    private final TicketRepository ticketRepository;
    private final EmailService emailService;
    private final AuditLogger auditLogger;
    private final WaitlistService waitlistService;
    private final SeatUpdatePublisher seatUpdatePublisher;
    private final CouponService couponService;

    @Value("${app.seat.lock-timeout-minutes:10}")
    private int seatLockTimeoutMinutes;

    public BookingService(BookingRepository bookingRepository, UserRepository userRepository,
                          EventRepository eventRepository, SeatRepository seatRepository,
                          TicketRepository ticketRepository, EmailService emailService,
                          AuditLogger auditLogger, WaitlistService waitlistService,
                          SeatUpdatePublisher seatUpdatePublisher, CouponService couponService) {
        this.bookingRepository = bookingRepository;
        this.userRepository = userRepository;
        this.eventRepository = eventRepository;
        this.seatRepository = seatRepository;
        this.ticketRepository = ticketRepository;
        this.emailService = emailService;
        this.auditLogger = auditLogger;
        this.waitlistService = waitlistService;
        this.seatUpdatePublisher = seatUpdatePublisher;
        this.couponService = couponService;
    }

    @Transactional
    public BookingResponseDTO createBooking(BookingRequestDTO request) {
        User user = userRepository.findById(request.getUserId())
                .orElseThrow(() -> new UserNotFoundException(request.getUserId()));

        Event event = eventRepository.findByIdAndDeletedFalseWithLock(request.getEventId())
                .orElseThrow(() -> new EventNotFoundException(request.getEventId()));

        if (event.getRegistrationDeadline() != null && LocalDate.now().isAfter(event.getRegistrationDeadline())) {
            throw new IllegalArgumentException("Registration deadline has passed for this event");
        }

        if (event.getAvailableSeats() < request.getQuantity()) {
            throw new IllegalArgumentException("Not enough seats available");
        }

        if (request.getQuantity() > 10) {
            throw new IllegalArgumentException("Maximum of 10 tickets allowed per booking");
        }

        if (request.getSeatIds() != null && !request.getSeatIds().isEmpty()
                && request.getSeatIds().size() != request.getQuantity()) {
            throw new IllegalArgumentException("The number of selected seats (" + request.getSeatIds().size()
                    + ") must match the booking quantity (" + request.getQuantity() + ")");
        }

        BigDecimal originalTotal = event.getTicketPrice().multiply(BigDecimal.valueOf(request.getQuantity()));
        BigDecimal totalAmount = originalTotal;

        // Apply coupon discount if code provided
        if (request.getCouponCode() != null && !request.getCouponCode().isBlank()) {
            BigDecimal discount = couponService.calculateDiscount(request.getCouponCode(), originalTotal, event.getEventDate());
            totalAmount = originalTotal.subtract(discount);
            couponService.incrementUsage(request.getCouponCode());
            log.info("Coupon {} applied. Original: {}, Discount: {}, Final: {}",
                    request.getCouponCode(), originalTotal, discount, totalAmount);
        }

        Booking booking = new Booking(
                LocalDateTime.now(),
                BookingStatus.PENDING,
                request.getQuantity(),
                totalAmount,
                user,
                event
        );

        if (request.getSeatIds() != null && !request.getSeatIds().isEmpty()) {
            final Set<Long> uniqueSeatIds = new HashSet<>(request.getSeatIds());
            if (uniqueSeatIds.size() != request.getSeatIds().size()) {
                throw new IllegalArgumentException("Duplicate seat IDs are not allowed in a booking");
            }

            // Lock seats in deterministic ascending ID order to avoid lock-order deadlocks and N+1 lock queries
            final List<Long> sortedSeatIds = request.getSeatIds().stream().sorted().toList();
            final List<Seat> seatsToBook = seatRepository.findAllByIdInWithLock(sortedSeatIds);

            if (seatsToBook.size() != sortedSeatIds.size()) {
                final Set<Long> foundIds = seatsToBook.stream().map(Seat::getId).collect(Collectors.toSet());
                final Long missingSeatId = sortedSeatIds.stream()
                        .filter(id -> !foundIds.contains(id))
                        .findFirst()
                        .orElse(sortedSeatIds.get(0));
                throw new SeatNotFoundException(missingSeatId);
            }

            final LocalDateTime now = LocalDateTime.now();
            for (Seat seat : seatsToBook) {
                if (seat.getVenue() == null || event.getVenue() == null
                        || seat.getVenue().getId() == null
                        || !Objects.equals(seat.getVenue().getId(), event.getVenue().getId())) {
                    throw new IllegalArgumentException("Seat " + seat.getSeatNumber() + " (ID: " + seat.getId()
                            + ") does not belong to the venue for event: " + event.getName());
                }
                if (seat.getStatus() == SeatStatus.BOOKED) {
                    throw new IllegalArgumentException("Seat " + seat.getSeatNumber() + " is already booked");
                }
                if (seat.getStatus() == SeatStatus.LOCKED && seat.getLockedUntil() != null && seat.getLockedUntil().isAfter(now)) {
                    throw new IllegalArgumentException("Seat " + seat.getSeatNumber() + " is currently locked");
                }
                seat.setStatus(SeatStatus.BOOKED);
                seat.setLockedUntil(null);
            }

            seatRepository.saveAll(seatsToBook);
            booking.setSeats(seatsToBook);
        }

        int currentAvailable = event.getAvailableSeats() != null ? event.getAvailableSeats() : 0;
        event.setAvailableSeats(Math.max(0, currentAvailable - request.getQuantity()));
        eventRepository.save(event);

        Booking savedBooking = bookingRepository.save(booking);
        auditLogger.logBookingCreated(savedBooking.getId(), user.getEmail(), event.getId(), savedBooking.getQuantity(), savedBooking.getTotalAmount());
        log.info("Booking created successfully with ID: {} for user: {}", savedBooking.getId(), user.getEmail());
        // Broadcast real-time seat update over WebSocket
        try {
            seatUpdatePublisher.publishSeatUpdate(event.getId(), null, "BOOKED", event.getAvailableSeats());
        } catch (Exception e) {
            log.warn("Failed to broadcast WebSocket seat update for event {}: {}", event.getId(), e.getMessage());
        }

        return BookingMapper.toDTO(savedBooking);
    }

    @Transactional(readOnly = true)
    public List<BookingResponseDTO> getAllBookings() {
        return bookingRepository.findAllWithDetails()
                .stream()
                .map(BookingMapper::toDTO)
                .collect(Collectors.toList());
    }

    @Transactional(readOnly = true)
    public BookingResponseDTO getBooking(final Long id) {
        return getBooking(id, null);
    }

    @Transactional(readOnly = true)
    public BookingResponseDTO getBooking(final Long id, final User currentUser) {
        final Booking booking = bookingRepository.findByIdWithDetails(id)
                .orElseThrow(() -> new BookingNotFoundException(id));
        if (currentUser != null && !booking.getUser().getId().equals(currentUser.getId()) && currentUser.getRole() != Role.ADMIN) {
            throw new AccessDeniedException("Access denied: You are not authorized to access this booking.");
        }
        return BookingMapper.toDTO(booking);
    }

    @Transactional(readOnly = true)
    public List<BookingResponseDTO> getBookingsByUser(final Long userId) {
        if (!userRepository.existsById(userId)) {
            throw new UserNotFoundException(userId);
        }
        return bookingRepository.findByUserId(userId)
                .stream()
                .map(BookingMapper::toDTO)
                .collect(Collectors.toList());
    }

    @Transactional
    public BookingResponseDTO cancelBooking(final Long id) {
        return cancelBooking(id, null);
    }

    @Transactional
    public BookingResponseDTO cancelBooking(final Long id, final User currentUser) {
        final Booking booking = bookingRepository.findById(id)
                .orElseThrow(() -> new BookingNotFoundException(id));

        if (currentUser != null && !booking.getUser().getId().equals(currentUser.getId()) && currentUser.getRole() != Role.ADMIN) {
            throw new AccessDeniedException("Access denied: You are not authorized to cancel this booking.");
        }

        if (booking.getBookingStatus() == BookingStatus.CANCELLED) {
            throw new IllegalArgumentException("Booking is already cancelled");
        }

        booking.setBookingStatus(BookingStatus.CANCELLED);

        // Lock event first to prevent lost inventory updates against concurrent bookings
        final Event bookingEvent = booking.getEvent();
        final Event event = (bookingEvent != null && bookingEvent.getId() != null)
                ? eventRepository.findByIdAndDeletedFalseWithLock(bookingEvent.getId()).orElse(bookingEvent)
                : bookingEvent;

        // Cancel all associated tickets
        final List<Ticket> tickets = ticketRepository.findByBookingId(id);
        for (Ticket ticket : tickets) {
            ticket.setTicketStatus(TicketStatus.CANCELLED);
        }
        if (!tickets.isEmpty()) {
            ticketRepository.saveAll(tickets);
        }

        if (booking.getSeats() != null && !booking.getSeats().isEmpty()) {
            final List<Long> seatIds = booking.getSeats().stream()
                    .map(Seat::getId)
                    .filter(Objects::nonNull)
                    .distinct()
                    .sorted()
                    .toList();
            final List<Seat> seatsToRelease = seatIds.isEmpty()
                    ? booking.getSeats()
                    : seatRepository.findAllByIdInWithLock(seatIds);
            for (Seat seat : seatsToRelease) {
                seat.setStatus(SeatStatus.AVAILABLE);
                seat.setLockedUntil(null);
            }
            seatRepository.saveAll(seatsToRelease);
        }

        int currentSeats = event.getAvailableSeats() != null ? event.getAvailableSeats() : 0;
        int capacity = (event.getVenue() != null && event.getVenue().getCapacity() != null) ? event.getVenue().getCapacity() : Integer.MAX_VALUE;
        event.setAvailableSeats(Math.min(capacity, Math.max(0, currentSeats + booking.getQuantity())));
        eventRepository.save(event);

        Booking cancelledBooking = bookingRepository.save(booking);
        auditLogger.logBookingCancelled(cancelledBooking.getId(), booking.getUser().getEmail(), event.getId());
        log.info("Booking cancelled successfully with ID: {} for user: {}", cancelledBooking.getId(), booking.getUser().getEmail());
        emailService.sendBookingCancellationEmail(booking.getUser(), cancelledBooking);

        // Auto-promote first waiting user on waitlist when seats are freed
        try {
            waitlistService.autoPromoteFirstWaitingUser(event.getId());
        } catch (Exception e) {
            log.warn("Failed to auto-promote waitlist user for event {}: {}", event.getId(), e.getMessage());
        }

        // Broadcast real-time seat update over WebSocket
        try {
            seatUpdatePublisher.publishSeatUpdate(event.getId(), null, "AVAILABLE", event.getAvailableSeats());
        } catch (Exception e) {
            log.warn("Failed to broadcast WebSocket seat update for event {}: {}", event.getId(), e.getMessage());
        }

        return BookingMapper.toDTO(cancelledBooking);
    }

    public int getSeatLockTimeoutMinutes() {
        return seatLockTimeoutMinutes;
    }
}
