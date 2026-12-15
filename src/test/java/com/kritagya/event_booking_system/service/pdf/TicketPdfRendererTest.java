package com.kritagya.event_booking_system.service.pdf;

import com.itextpdf.kernel.pdf.PdfDocument;
import com.itextpdf.kernel.pdf.PdfReader;
import com.itextpdf.kernel.pdf.canvas.parser.PdfTextExtractor;
import com.kritagya.event_booking_system.entity.Booking;
import com.kritagya.event_booking_system.entity.Event;
import com.kritagya.event_booking_system.entity.Seat;
import com.kritagya.event_booking_system.entity.Ticket;
import com.kritagya.event_booking_system.entity.User;
import com.kritagya.event_booking_system.entity.Venue;
import com.kritagya.event_booking_system.enums.BookingStatus;
import com.kritagya.event_booking_system.enums.EventStatus;
import com.kritagya.event_booking_system.enums.Role;
import com.kritagya.event_booking_system.enums.SeatStatus;
import com.kritagya.event_booking_system.enums.SeatType;
import com.kritagya.event_booking_system.enums.TicketStatus;
import com.kritagya.event_booking_system.service.QrCodeService;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.springframework.test.util.ReflectionTestUtils;

import java.io.ByteArrayInputStream;
import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.time.LocalTime;
import java.util.List;

import static org.assertj.core.api.Assertions.assertThat;

class TicketPdfRendererTest {

    private TicketPdfRenderer pdfRenderer;
    private Booking booking;
    private Ticket ticket1;
    private Ticket ticket2;
    private Ticket ticket3;

    @BeforeEach
    void setUp() {
        pdfRenderer = new TicketPdfRenderer(new QrCodeService());

        Venue venue = new Venue("Omniplex IMAX Dome", "Lower Parel, Mumbai", 120, "Laser IMAX");
        ReflectionTestUtils.setField(venue, "id", 1L);

        User attendee = new User("Alice", "Verma", "alice@test.com", "pass", "9999999999", Role.CUSTOMER);
        attendee.setId(10L);

        Event event = new Event("Cyberpunk 2099 IMAX", "Midnight screening",
                LocalDate.now().plusDays(15), LocalTime.of(21, 0), LocalTime.of(23, 45),
                "CINEMA", EventStatus.PUBLISHED, new BigDecimal("550.00"), 100, venue);
        ReflectionTestUtils.setField(event, "id", 42L);

        Seat seat1 = new Seat("A1", "A", SeatType.VIP, SeatStatus.BOOKED, venue);
        Seat seat2 = new Seat("A2", "A", SeatType.VIP, SeatStatus.BOOKED, venue);
        Seat seat3 = new Seat("A3", "A", SeatType.VIP, SeatStatus.BOOKED, venue);

        booking = new Booking(LocalDateTime.now(), BookingStatus.CONFIRMED, 3, new BigDecimal("1650.00"), attendee, event);
        ReflectionTestUtils.setField(booking, "id", 501L);
        booking.setSeats(List.of(seat1, seat2, seat3));

        ticket1 = new Ticket("TKT-PASS0001", LocalDateTime.now(), TicketStatus.ACTIVE, booking);
        ReflectionTestUtils.setField(ticket1, "id", 1L);
        ticket2 = new Ticket("TKT-PASS0002", LocalDateTime.now(), TicketStatus.ACTIVE, booking);
        ReflectionTestUtils.setField(ticket2, "id", 2L);
        ticket3 = new Ticket("TKT-PASS0003", LocalDateTime.now(), TicketStatus.ACTIVE, booking);
        ReflectionTestUtils.setField(ticket3, "id", 3L);
    }

    @Test
    @DisplayName("renderTicketPdf produces valid single-page PDF document bytes")
    void renderTicketPdf_ValidPdf() throws Exception {
        byte[] pdfBytes = pdfRenderer.renderTicketPdf(ticket1);

        assertThat(pdfBytes).isNotEmpty();
        assertThat(new String(pdfBytes, 0, 4)).isEqualTo("%PDF");

        try (PdfDocument pdfDoc = new PdfDocument(new PdfReader(new ByteArrayInputStream(pdfBytes)))) {
            assertThat(pdfDoc.getNumberOfPages()).isEqualTo(1);
        }
    }

    @Test
    @DisplayName("renderBookingPdf paginates multiple active tickets and omits cancelled tickets")
    void renderBookingPdf_MultiPagePaginationAndSkipsCancelled() throws Exception {
        ticket2.setTicketStatus(TicketStatus.CANCELLED);
        byte[] twoActiveBytes = pdfRenderer.renderBookingPdf(booking, List.of(ticket1, ticket2, ticket3));
        StringBuilder twoActiveText = new StringBuilder();
        int twoActivePages;
        try (PdfDocument pdfDoc = new PdfDocument(new PdfReader(new ByteArrayInputStream(twoActiveBytes)))) {
            twoActivePages = pdfDoc.getNumberOfPages();
            for (int p = 1; p <= twoActivePages; p++) {
                twoActiveText.append(PdfTextExtractor.getTextFromPage(pdfDoc.getPage(p)));
            }
        }
        assertThat(twoActiveText.toString()).contains("EHB-42-1", "EHB-42-3");
        assertThat(twoActiveText.toString()).doesNotContain("EHB-42-2");

        ticket2.setTicketStatus(TicketStatus.ACTIVE);
        byte[] threeActiveBytes = pdfRenderer.renderBookingPdf(booking, List.of(ticket1, ticket2, ticket3));
        try (PdfDocument pdfDoc = new PdfDocument(new PdfReader(new ByteArrayInputStream(threeActiveBytes)))) {
            assertThat(pdfDoc.getNumberOfPages()).isGreaterThan(twoActivePages);
        }
    }
}
