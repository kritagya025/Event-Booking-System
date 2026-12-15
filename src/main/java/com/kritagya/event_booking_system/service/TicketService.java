package com.kritagya.event_booking_system.service;

import com.kritagya.event_booking_system.dto.TicketResponseDTO;
import com.kritagya.event_booking_system.entity.Booking;
import com.kritagya.event_booking_system.entity.Ticket;
import com.kritagya.event_booking_system.entity.User;
import com.kritagya.event_booking_system.enums.BookingStatus;
import com.kritagya.event_booking_system.enums.Role;
import com.kritagya.event_booking_system.enums.TicketStatus;
import com.kritagya.event_booking_system.exception.BookingNotFoundException;
import com.kritagya.event_booking_system.exception.ResourceNotFoundException;
import com.kritagya.event_booking_system.mapper.TicketMapper;
import com.kritagya.event_booking_system.repository.BookingRepository;
import com.kritagya.event_booking_system.repository.TicketRepository;
import com.kritagya.event_booking_system.service.pdf.TicketPdfRenderer;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.security.access.AccessDeniedException;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.List;
import java.util.UUID;
import java.util.stream.Collectors;

@Service
public class TicketService {

    private static final Logger log = LoggerFactory.getLogger(TicketService.class);

    private final TicketRepository ticketRepository;
    private final BookingRepository bookingRepository;
    private final QrCodeService qrCodeService;
    private final TicketPdfRenderer ticketPdfRenderer;

    public TicketService(final TicketRepository ticketRepository,
                         final BookingRepository bookingRepository,
                         final QrCodeService qrCodeService,
                         final TicketPdfRenderer ticketPdfRenderer) {
        this.ticketRepository = ticketRepository;
        this.bookingRepository = bookingRepository;
        this.qrCodeService = qrCodeService;
        this.ticketPdfRenderer = ticketPdfRenderer;
    }

    @Transactional
    public List<TicketResponseDTO> generateTickets(final Long bookingId) {
        return generateTickets(bookingId, null);
    }

    @Transactional
    public List<TicketResponseDTO> generateTickets(final Long bookingId, final User currentUser) {
        final Booking booking = bookingRepository.findById(bookingId)
                .orElseThrow(() -> new BookingNotFoundException(bookingId));

        assertBookingAccess(booking, currentUser, false, "Access denied: You are not authorized to generate tickets for this booking.");

        final List<Ticket> existingTickets = ticketRepository.findByBookingId(bookingId);
        if (!existingTickets.isEmpty()) {
            log.info("Tickets already exist for booking ID: {}, returning {} existing tickets", bookingId, existingTickets.size());
            return existingTickets.stream()
                    .map(TicketMapper::toDTO)
                    .collect(Collectors.toList());
        }

        final List<Ticket> tickets = new ArrayList<>();
        for (int i = 0; i < booking.getQuantity(); i++) {
            final String ticketCode = "TKT-" + UUID.randomUUID().toString().substring(0, 8).toUpperCase();
            tickets.add(new Ticket(ticketCode, LocalDateTime.now(), TicketStatus.ACTIVE, booking));
        }

        final List<Ticket> savedTickets = ticketRepository.saveAll(tickets);
        log.info("Generated {} tickets for booking ID: {}", savedTickets.size(), bookingId);
        return savedTickets.stream()
                .map(TicketMapper::toDTO)
                .collect(Collectors.toList());
    }

    @Transactional(readOnly = true)
    public List<TicketResponseDTO> getTicketsByBooking(final Long bookingId) {
        return getTicketsByBooking(bookingId, null);
    }

    @Transactional(readOnly = true)
    public List<TicketResponseDTO> getTicketsByBooking(final Long bookingId, final User currentUser) {
        final Booking booking = bookingRepository.findById(bookingId)
                .orElseThrow(() -> new BookingNotFoundException(bookingId));

        assertBookingAccess(booking, currentUser, false, "Access denied: You are not authorized to view tickets for this booking.");

        return ticketRepository.findByBookingId(bookingId)
                .stream()
                .map(TicketMapper::toDTO)
                .collect(Collectors.toList());
    }

    @Transactional(readOnly = true)
    public TicketResponseDTO getTicket(final Long id) {
        return getTicket(id, null);
    }

    @Transactional(readOnly = true)
    public TicketResponseDTO getTicket(final Long id, final User currentUser) {
        final Ticket ticket = findTicketOrThrow(id);
        assertBookingAccess(ticket.getBooking(), currentUser, true, "Access denied: You are not authorized to view this ticket.");
        return TicketMapper.toDTO(ticket);
    }

    @Transactional(readOnly = true)
    public TicketResponseDTO validateTicket(final String qrCode) {
        log.debug("Validating ticket with QR code: {}", qrCode);
        final Ticket ticket = ticketRepository.findByQrCode(qrCode)
                .orElseThrow(() -> new ResourceNotFoundException("Ticket not found with QR code: " + qrCode));
        assertTicketActiveForValidation(ticket);
        return TicketMapper.toDTO(ticket);
    }

    @Transactional
    public TicketResponseDTO checkIn(final String qrCode) {
        final Ticket ticket = ticketRepository.findByQrCode(qrCode)
                .orElseThrow(() -> new ResourceNotFoundException("Ticket not found with QR code: " + qrCode));
        final Ticket savedTicket = markTicketCheckedIn(ticket);
        log.info("Ticket checked in successfully. QR code: {}, Booking ID: {}", qrCode, ticket.getBooking().getId());
        return TicketMapper.toDTO(savedTicket);
    }

    @Transactional(readOnly = true)
    public TicketResponseDTO validateTicketById(final Long ticketId) {
        log.debug("Validating ticket by ID: {}", ticketId);
        final Ticket ticket = findTicketOrThrow(ticketId);
        assertTicketActiveForValidation(ticket);
        return TicketMapper.toDTO(ticket);
    }

    @Transactional
    public TicketResponseDTO checkInById(final Long ticketId) {
        final Ticket ticket = findTicketOrThrow(ticketId);
        final Ticket savedTicket = markTicketCheckedIn(ticket);
        log.info("Ticket checked in successfully. Ticket ID: {}, Booking ID: {}", ticketId, ticket.getBooking().getId());
        return TicketMapper.toDTO(savedTicket);
    }

    @Transactional(readOnly = true)
    public byte[] generateTicketQrCode(final Long ticketId) {
        return generateTicketQrCode(ticketId, null);
    }

    @Transactional(readOnly = true)
    public byte[] generateTicketQrCode(final Long ticketId, final User currentUser) {
        final Ticket ticket = findTicketOrThrow(ticketId);
        assertBookingAccess(ticket.getBooking(), currentUser, true,
                "Access denied: You are not authorized to view QR code for this ticket.");
        return qrCodeService.generateQrCodeImage(ticket.getQrCode());
    }

    @Transactional(readOnly = true)
    public byte[] generateTicketPdf(final Long ticketId) {
        return generateTicketPdf(ticketId, null);
    }

    @Transactional(readOnly = true)
    public byte[] generateTicketPdf(final Long ticketId, final User currentUser) {
        final Ticket ticket = findTicketOrThrow(ticketId);
        assertBookingAccess(ticket.getBooking(), currentUser, false,
                "Access denied: You are not authorized to download PDF for this ticket.");

        if (ticket.getTicketStatus() == TicketStatus.CANCELLED
                || ticket.getBooking().getBookingStatus() == BookingStatus.CANCELLED) {
            log.warn("PDF generation rejected - ticket or booking cancelled. Ticket ID: {}", ticketId);
            throw new IllegalStateException("Cannot download PDF for a cancelled ticket");
        }

        return ticketPdfRenderer.renderTicketPdf(ticket);
    }

    @Transactional
    public byte[] generateBookingPdf(final Long bookingId) {
        return generateBookingPdf(bookingId, null);
    }

    @Transactional
    public byte[] generateBookingPdf(final Long bookingId, final User currentUser) {
        final Booking booking = bookingRepository.findById(bookingId)
                .orElseThrow(() -> new BookingNotFoundException(bookingId));

        assertBookingAccess(booking, currentUser, false,
                "Access denied: You are not authorized to download PDF for this booking.");

        if (booking.getBookingStatus() == BookingStatus.CANCELLED) {
            log.warn("PDF generation rejected - booking cancelled. Booking ID: {}", bookingId);
            throw new IllegalStateException("Cannot generate PDF for a cancelled booking");
        }

        List<Ticket> tickets = ticketRepository.findByBookingId(bookingId);
        if (tickets.isEmpty()) {
            generateTickets(bookingId, currentUser);
            tickets = ticketRepository.findByBookingId(bookingId);
        }

        return ticketPdfRenderer.renderBookingPdf(booking, tickets);
    }

    private Ticket findTicketOrThrow(final Long ticketId) {
        return ticketRepository.findById(ticketId)
                .orElseThrow(() -> new ResourceNotFoundException("Ticket not found with id: " + ticketId));
    }

    private void assertTicketActiveForValidation(final Ticket ticket) {
        if (ticket.getTicketStatus() == TicketStatus.USED) {
            throw new IllegalArgumentException("Ticket has already been used");
        }
        if (ticket.getTicketStatus() == TicketStatus.CANCELLED) {
            throw new IllegalArgumentException("Ticket has been cancelled");
        }
    }

    private Ticket markTicketCheckedIn(final Ticket ticket) {
        if (ticket.getTicketStatus() == TicketStatus.USED) {
            log.warn("Ticket check-in rejected - already used. Ticket ID: {}", ticket.getId());
            throw new IllegalArgumentException("Ticket has already been used for check-in");
        }
        if (ticket.getTicketStatus() == TicketStatus.CANCELLED) {
            log.warn("Ticket check-in rejected - cancelled. Ticket ID: {}", ticket.getId());
            throw new IllegalArgumentException("Cannot check in a cancelled ticket");
        }

        ticket.setTicketStatus(TicketStatus.USED);
        ticket.setCheckInTime(LocalDateTime.now());
        return ticketRepository.save(ticket);
    }

    private void assertBookingAccess(final Booking booking,
                                     final User currentUser,
                                     final boolean allowOrganizer,
                                     final String errorMessage) {
        if (currentUser == null) {
            return;
        }
        final boolean isOwner = booking.getUser().getId().equals(currentUser.getId());
        final boolean isAdmin = currentUser.getRole() == Role.ADMIN;
        final boolean isOrganizerAllowed = allowOrganizer && currentUser.getRole() == Role.ORGANIZER;
        if (!isOwner && !isAdmin && !isOrganizerAllowed) {
            throw new AccessDeniedException(errorMessage);
        }
    }
}
