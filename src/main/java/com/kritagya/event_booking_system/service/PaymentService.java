package com.kritagya.event_booking_system.service;

import com.kritagya.event_booking_system.dto.PaymentRequestDTO;
import com.kritagya.event_booking_system.dto.PaymentResponseDTO;
import com.kritagya.event_booking_system.entity.Booking;
import com.kritagya.event_booking_system.entity.Payment;
import com.kritagya.event_booking_system.entity.User;
import com.kritagya.event_booking_system.enums.BookingStatus;
import com.kritagya.event_booking_system.enums.PaymentMethod;
import com.kritagya.event_booking_system.enums.PaymentStatus;
import com.kritagya.event_booking_system.exception.BookingNotFoundException;
import com.kritagya.event_booking_system.exception.PaymentNotFoundException;
import com.kritagya.event_booking_system.logging.AuditLogger;
import com.kritagya.event_booking_system.mapper.PaymentMapper;
import com.kritagya.event_booking_system.repository.BookingRepository;
import com.kritagya.event_booking_system.repository.PaymentRepository;
import com.kritagya.event_booking_system.security.AuthorizationGuard;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;
import java.util.UUID;
import java.util.stream.Collectors;

@Service
public class PaymentService {

    private static final Logger log = LoggerFactory.getLogger(PaymentService.class);

    private final PaymentRepository paymentRepository;
    private final BookingRepository bookingRepository;
    private final AuditLogger auditLogger;
    private final TicketService ticketService;
    private final BookingService bookingService;

    public PaymentService(PaymentRepository paymentRepository, BookingRepository bookingRepository, AuditLogger auditLogger,
                          TicketService ticketService, BookingService bookingService) {
        this.paymentRepository = paymentRepository;
        this.bookingRepository = bookingRepository;
        this.auditLogger = auditLogger;
        this.ticketService = ticketService;
        this.bookingService = bookingService;
    }

    @Transactional
    public PaymentResponseDTO createPayment(PaymentRequestDTO request) {
        return createPayment(request, null);
    }

    @Transactional
    public PaymentResponseDTO createPayment(final PaymentRequestDTO request, final User currentUser) {
        final Booking booking = bookingRepository.findById(request.getBookingId())
                .orElseThrow(() -> new BookingNotFoundException(request.getBookingId()));

        AuthorizationGuard.assertBookingOwnerOrAdmin(booking, currentUser,
                "Access denied: You are not authorized to create payment for this booking.");

        if (booking.getBookingStatus() == BookingStatus.CANCELLED) {
            throw new IllegalStateException("Cannot process payment for a cancelled booking");
        }

        if (paymentRepository.findByBookingId(booking.getId()).isPresent()) {
            throw new IllegalStateException("Payment has already been processed for booking ID: " + booking.getId());
        }

        PaymentMethod paymentMethod;
        try {
            paymentMethod = PaymentMethod.valueOf(request.getPaymentMethod().toUpperCase());
        } catch (Exception e) {
            throw new IllegalArgumentException("Invalid payment method: " + request.getPaymentMethod() +
                    ". Allowed values: CREDIT_CARD, DEBIT_CARD, UPI, NET_BANKING");
        }

        Payment payment = new Payment(
                booking.getTotalAmount(),
                paymentMethod,
                PaymentStatus.COMPLETED,
                UUID.randomUUID().toString(),
                booking
        );

        Payment savedPayment = paymentRepository.save(payment);
        booking.setBookingStatus(BookingStatus.CONFIRMED);
        bookingRepository.save(booking);
        ticketService.generateTickets(booking.getId(), currentUser);
        auditLogger.logPaymentProcessed(savedPayment.getId(), booking.getId(),
                request.getPaymentMethod(), savedPayment.getPaymentStatus().name(), savedPayment.getAmount());
        log.info("Payment created successfully with ID: {} for booking ID: {}", savedPayment.getId(), booking.getId());

        return PaymentMapper.toDTO(savedPayment);
    }

    @Transactional(readOnly = true)
    public PaymentResponseDTO getPayment(final Long id) {
        return getPayment(id, null);
    }

    @Transactional(readOnly = true)
    public PaymentResponseDTO getPayment(final Long id, final User currentUser) {
        final Payment payment = paymentRepository.findById(id)
                .orElseThrow(() -> new PaymentNotFoundException(id));

        AuthorizationGuard.assertBookingOwnerOrAdmin(payment.getBooking(), currentUser,
                "Access denied: You are not authorized to view this payment.");

        return PaymentMapper.toDTO(payment);
    }

    @Transactional(readOnly = true)
    public PaymentResponseDTO getPaymentByBooking(final Long bookingId) {
        return getPaymentByBooking(bookingId, null);
    }

    @Transactional(readOnly = true)
    public PaymentResponseDTO getPaymentByBooking(final Long bookingId, final User currentUser) {
        final Booking booking = bookingRepository.findById(bookingId)
                .orElseThrow(() -> new BookingNotFoundException(bookingId));

        AuthorizationGuard.assertBookingOwnerOrAdmin(booking, currentUser,
                "Access denied: You are not authorized to view payment for this booking.");

        final Payment payment = paymentRepository.findByBookingId(bookingId)
                .orElseThrow(() -> new PaymentNotFoundException("Payment not found for booking id: " + bookingId));
        return PaymentMapper.toDTO(payment);
    }

    @Transactional(readOnly = true)
    public List<PaymentResponseDTO> getAllPayments() {
        return paymentRepository.findAll()
                .stream()
                .map(PaymentMapper::toDTO)
                .collect(Collectors.toList());
    }

    @Transactional
    public PaymentResponseDTO refundPayment(final Long id, final User currentUser) {
        final Payment payment = paymentRepository.findById(id)
                .orElseThrow(() -> new PaymentNotFoundException(id));

        AuthorizationGuard.assertBookingOwnerOrAdmin(payment.getBooking(), currentUser,
                "Access denied: You are not authorized to refund this payment.");

        if (payment.getPaymentStatus() == PaymentStatus.REFUNDED) {
            throw new IllegalStateException("Payment has already been refunded");
        }

        payment.setPaymentStatus(PaymentStatus.REFUNDED);
        Booking booking = payment.getBooking();

        // Ensure full cancellation lifecycle: seat release, ticket invalidation, availableSeats restoration, waitlist
        if (booking.getBookingStatus() != BookingStatus.CANCELLED) {
            bookingService.cancelBooking(booking.getId(), currentUser);
        } else {
            bookingRepository.save(booking);
        }

        Payment savedPayment = paymentRepository.save(payment);
        auditLogger.logPaymentProcessed(savedPayment.getId(), booking.getId(),
                savedPayment.getPaymentMethod().name(), PaymentStatus.REFUNDED.name(), savedPayment.getAmount());
        log.info("Payment refunded successfully with ID: {} for booking ID: {}", savedPayment.getId(), booking.getId());

        return PaymentMapper.toDTO(savedPayment);
    }

    @Transactional
    public PaymentResponseDTO refundPaymentByBooking(final Long bookingId, final User currentUser) {
        final Booking booking = bookingRepository.findById(bookingId)
                .orElseThrow(() -> new BookingNotFoundException(bookingId));

        AuthorizationGuard.assertBookingOwnerOrAdmin(booking, currentUser,
                "Access denied: You are not authorized to refund payment for this booking.");

        Payment payment = paymentRepository.findByBookingId(bookingId)
                .orElseThrow(() -> new PaymentNotFoundException("Payment not found for booking id: " + bookingId));

        return refundPayment(payment.getId(), currentUser);
    }
}
