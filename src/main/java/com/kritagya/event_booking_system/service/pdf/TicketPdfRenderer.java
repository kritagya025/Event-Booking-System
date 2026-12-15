package com.kritagya.event_booking_system.service.pdf;

import com.itextpdf.io.image.ImageData;
import com.itextpdf.io.image.ImageDataFactory;
import com.itextpdf.kernel.colors.ColorConstants;
import com.itextpdf.kernel.colors.DeviceRgb;
import com.itextpdf.kernel.events.IEventHandler;
import com.itextpdf.kernel.events.PdfDocumentEvent;
import com.itextpdf.kernel.geom.PageSize;
import com.itextpdf.kernel.geom.Rectangle;
import com.itextpdf.kernel.pdf.PdfDocument;
import com.itextpdf.kernel.pdf.PdfPage;
import com.itextpdf.kernel.pdf.PdfWriter;
import com.itextpdf.kernel.pdf.canvas.PdfCanvas;
import com.itextpdf.layout.Document;
import com.itextpdf.layout.borders.Border;
import com.itextpdf.layout.borders.DashedBorder;
import com.itextpdf.layout.borders.SolidBorder;
import com.itextpdf.layout.element.AreaBreak;
import com.itextpdf.layout.element.Cell;
import com.itextpdf.layout.element.Image;
import com.itextpdf.layout.element.Paragraph;
import com.itextpdf.layout.element.Table;
import com.itextpdf.layout.element.Text;
import com.itextpdf.layout.properties.AreaBreakType;
import com.itextpdf.layout.properties.HorizontalAlignment;
import com.itextpdf.layout.properties.TextAlignment;
import com.itextpdf.layout.properties.UnitValue;
import com.kritagya.event_booking_system.entity.Booking;
import com.kritagya.event_booking_system.entity.Event;
import com.kritagya.event_booking_system.entity.Seat;
import com.kritagya.event_booking_system.entity.Ticket;
import com.kritagya.event_booking_system.enums.TicketStatus;
import com.kritagya.event_booking_system.service.QrCodeService;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.stereotype.Component;

import java.io.ByteArrayOutputStream;
import java.io.File;
import java.io.InputStream;
import java.net.URI;
import java.nio.file.Files;
import java.time.LocalDateTime;
import java.time.format.DateTimeFormatter;
import java.util.List;

/**
 * Renders high-contrast brutalist PDF admission passes for single tickets and full bookings.
 */
@Component
public class TicketPdfRenderer {

    private static final Logger log = LoggerFactory.getLogger(TicketPdfRenderer.class);

    private static final DeviceRgb COLOR_OBSIDIAN_BG = new DeviceRgb(10, 10, 14);
    private static final DeviceRgb COLOR_MIDNIGHT_CARD = new DeviceRgb(18, 20, 32);
    private static final DeviceRgb COLOR_SLATE_CONTAINER = new DeviceRgb(26, 30, 46);
    private static final DeviceRgb COLOR_ACID_YELLOW = new DeviceRgb(254, 240, 42);
    private static final DeviceRgb COLOR_ELECTRIC_CYAN = new DeviceRgb(0, 240, 255);
    private static final DeviceRgb COLOR_NEON_MAGENTA = new DeviceRgb(255, 0, 110);
    private static final DeviceRgb COLOR_EMERALD_GREEN = new DeviceRgb(16, 230, 140);
    private static final DeviceRgb COLOR_PURE_WHITE = new DeviceRgb(255, 255, 255);
    private static final DeviceRgb COLOR_CRISP_SNOW = new DeviceRgb(248, 250, 252);
    private static final DeviceRgb COLOR_TEXT_DIM = new DeviceRgb(148, 163, 184);
    private static final DeviceRgb COLOR_BORDER_MUTED = new DeviceRgb(51, 65, 85);

    private static final float[] HAZARD_COLUMN_WIDTHS = {
            4.16f, 4.16f, 4.16f, 4.16f, 4.16f, 4.16f, 4.16f, 4.16f,
            4.16f, 4.16f, 4.16f, 4.16f, 4.16f, 4.16f, 4.16f, 4.16f,
            4.16f, 4.16f, 4.16f, 4.16f, 4.16f, 4.16f, 4.16f, 4.32f
    };

    private final QrCodeService qrCodeService;

    public TicketPdfRenderer(final QrCodeService qrCodeService) {
        this.qrCodeService = qrCodeService;
    }

    /**
     * Generates a single-ticket PDF pass document.
     */
    public byte[] renderTicketPdf(final Ticket ticket) {
        final Booking booking = ticket.getBooking();
        final Event event = booking.getEvent();

        try (ByteArrayOutputStream baos = new ByteArrayOutputStream();
             PdfWriter writer = new PdfWriter(baos);
             PdfDocument pdf = new PdfDocument(writer);
             Document document = initializeDocument(pdf)) {

            document.add(createExecutiveHeader(booking, 1));
            final Seat seat = resolveSeat(booking, 0);
            renderBrutalistTicketPass(document, ticket, booking, event, seat, 0, 1);
            appendDocumentFooter(document);

            document.close();
            log.info("Generated brutalist PDF pass for ticket ID: {}", ticket.getId());
            return baos.toByteArray();
        } catch (Exception e) {
            log.error("Failed to generate ticket PDF for ticket ID: {}", ticket.getId(), e);
            throw new RuntimeException("Failed to generate ticket PDF", e);
        }
    }

    /**
     * Generates a unified multi-ticket PDF pass document for an entire booking.
     */
    public byte[] renderBookingPdf(final Booking booking, final List<Ticket> tickets) {
        final Event event = booking.getEvent();

        try (ByteArrayOutputStream baos = new ByteArrayOutputStream();
             PdfWriter writer = new PdfWriter(baos);
             PdfDocument pdf = new PdfDocument(writer);
             Document document = initializeDocument(pdf)) {

            final int totalValidTickets = (int) tickets.stream()
                    .filter(t -> t.getTicketStatus() != TicketStatus.CANCELLED)
                    .count();

            int renderedCount = 0;
            for (int i = 0; i < tickets.size(); i++) {
                final Ticket ticket = tickets.get(i);
                if (ticket.getTicketStatus() == TicketStatus.CANCELLED) {
                    continue;
                }
                if (renderedCount > 0 && renderedCount % 2 == 0) {
                    document.add(new AreaBreak(AreaBreakType.NEXT_PAGE));
                }
                if (renderedCount % 2 == 0) {
                    document.add(createExecutiveHeader(booking, totalValidTickets));
                }
                final Seat seat = resolveSeat(booking, i);
                renderBrutalistTicketPass(document, ticket, booking, event, seat, renderedCount, totalValidTickets);
                renderedCount++;
            }

            appendDocumentFooter(document);
            document.close();
            log.info("Generated brutalist booking PDF for booking ID: {} with {} tickets", booking.getId(), totalValidTickets);
            return baos.toByteArray();
        } catch (Exception e) {
            log.error("Failed to generate booking PDF for booking ID: {}", booking.getId(), e);
            throw new RuntimeException("Failed to generate booking PDF", e);
        }
    }

    private Document initializeDocument(final PdfDocument pdf) {
        pdf.addEventHandler(PdfDocumentEvent.START_PAGE, new PageBackgroundHandler());
        pdf.setDefaultPageSize(PageSize.A4);
        final Document document = new Document(pdf);
        document.setMargins(20f, 20f, 20f, 20f);
        return document;
    }

    private void appendDocumentFooter(final Document document) {
        document.add(createGateProtocolBox());
        final Paragraph pageFooter = new Paragraph("EVENTHUB OFFICIAL DIGITAL ADMISSION DOCUMENT // SEASON 2026 // ALL RIGHTS RESERVED")
                .setFontSize(5.5f)
                .setFontColor(COLOR_TEXT_DIM)
                .setTextAlignment(TextAlignment.CENTER)
                .setMarginTop(4f);
        document.add(pageFooter);
    }

    private Seat resolveSeat(final Booking booking, final int index) {
        final List<Seat> seats = booking.getSeats();
        if (seats == null || seats.isEmpty() || index < 0 || index >= seats.size()) {
            return null;
        }
        return seats.get(index);
    }

    private static class PageBackgroundHandler implements IEventHandler {
        @Override
        public void handleEvent(final com.itextpdf.kernel.events.Event event) {
            final PdfDocumentEvent docEvent = (PdfDocumentEvent) event;
            final PdfPage page = docEvent.getPage();
            final PdfCanvas canvas = new PdfCanvas(page.newContentStreamBefore(), page.getResources(), docEvent.getDocument());
            final Rectangle area = page.getPageSize();
            canvas.saveState()
                    .setFillColor(COLOR_OBSIDIAN_BG)
                    .rectangle(area.getLeft(), area.getBottom(), area.getWidth(), area.getHeight())
                    .fill()
                    .restoreState();
        }
    }

    private Table createHazardTape(final float height) {
        final Table hazard = new Table(UnitValue.createPercentArray(HAZARD_COLUMN_WIDTHS)).useAllAvailableWidth();
        for (int h = 0; h < 24; h++) {
            final DeviceRgb color;
            if (h % 4 == 0) {
                color = COLOR_ACID_YELLOW;
            } else if (h % 4 == 2) {
                color = COLOR_NEON_MAGENTA;
            } else {
                color = COLOR_OBSIDIAN_BG;
            }
            hazard.addCell(new Cell().setHeight(height).setBorder(Border.NO_BORDER).setBackgroundColor(color));
        }
        return hazard;
    }

    private Table createExecutiveHeader(final Booking booking, final int totalTickets) {
        final Table header = new Table(UnitValue.createPercentArray(new float[]{62, 38}))
                .useAllAvailableWidth()
                .setBackgroundColor(COLOR_MIDNIGHT_CARD)
                .setBorder(new SolidBorder(COLOR_ELECTRIC_CYAN, 2f))
                .setPadding(6f)
                .setMarginBottom(8f);

        final Paragraph leftP = new Paragraph()
                .add(new Text("EVENTHUB ").setFontSize(13).setBold().setFontColor(COLOR_PURE_WHITE))
                .add(new Text(" VIP PASS NETWORK ").setFontSize(7.5f).setBold().setBackgroundColor(COLOR_ACID_YELLOW).setFontColor(COLOR_OBSIDIAN_BG))
                .add(new Text(" VERIFIED ").setFontSize(7f).setBold().setBackgroundColor(COLOR_EMERALD_GREEN).setFontColor(COLOR_OBSIDIAN_BG))
                .add(new Text("\nORDER NO: #EHB-" + booking.getId() + "  |  ISSUED: "
                        + LocalDateTime.now().format(DateTimeFormatter.ofPattern("dd MMM yyyy HH:mm")) + "  |  OFFICIAL PASS")
                        .setFontSize(6.5f).setFontColor(COLOR_TEXT_DIM))
                .setMargin(0);
        header.addCell(new Cell().add(leftP).setBorder(Border.NO_BORDER).setPadding(4f));

        final String totalPaid = booking.getTotalAmount() != null ? "$" + booking.getTotalAmount() : "$0.00";
        final Paragraph rightP = new Paragraph()
                .add(new Text("CONFIRMED CLEARANCE\n").setFontSize(6.5f).setFontColor(COLOR_ELECTRIC_CYAN))
                .add(new Text(totalTickets + (totalTickets > 1 ? " PASSES ISSUED" : " PASS ISSUED") + "  |  " + totalPaid)
                        .setFontSize(9.5f).setBold().setFontColor(COLOR_ACID_YELLOW))
                .setTextAlignment(TextAlignment.RIGHT)
                .setMargin(0);
        header.addCell(new Cell().add(rightP).setBorder(Border.NO_BORDER).setPadding(4f));

        return header;
    }

    private Table createGateProtocolBox() {
        final Table protocolBox = new Table(UnitValue.createPercentArray(new float[]{34, 33, 33}))
                .useAllAvailableWidth()
                .setBackgroundColor(COLOR_MIDNIGHT_CARD)
                .setBorder(new SolidBorder(COLOR_BORDER_MUTED, 1.5f))
                .setPadding(6f)
                .setMarginTop(8f)
                .setMarginBottom(4f);

        final Cell c1 = new Cell().setBorder(Border.NO_BORDER).setBorderTop(new SolidBorder(COLOR_ELECTRIC_CYAN, 3f)).setPadding(5f);
        c1.add(new Paragraph("01 // TURNSTILE ENTRY").setFontSize(8f).setBold().setFontColor(COLOR_ELECTRIC_CYAN).setMarginBottom(3f));
        c1.add(new Paragraph("[>] Present this physical pass or display on mobile screen at 100% brightness.\n[>] Align optical QR code or 1D barcode with gate scanner.\n[>] Walk through turnstile when indicator turns GREEN.")
                .setFontSize(6.5f).setFontColor(COLOR_PURE_WHITE).setMultipliedLeading(1.25f));
        protocolBox.addCell(c1);

        final Cell c2 = new Cell().setBorder(new DashedBorder(COLOR_BORDER_MUTED, 1f))
                .setBorderTop(new SolidBorder(COLOR_NEON_MAGENTA, 3f)).setBorderBottom(Border.NO_BORDER).setPadding(5f);
        c2.add(new Paragraph("02 // ADMISSION POLICY").setFontSize(8f).setBold().setFontColor(COLOR_NEON_MAGENTA).setMarginBottom(3f));
        c2.add(new Paragraph("[*] Government-issued photo ID required matching accredited attendee name.\n[*] Single-entry pass. Duplicate scans trigger automatic security lockout.\n[*] Issued wristbands must remain intact for re-entry.")
                .setFontSize(6.5f).setFontColor(COLOR_PURE_WHITE).setMultipliedLeading(1.25f));
        protocolBox.addCell(c2);

        final Cell c3 = new Cell().setBorder(Border.NO_BORDER).setBorderTop(new SolidBorder(COLOR_EMERALD_GREEN, 3f)).setPadding(5f);
        c3.add(new Paragraph("03 // ZERO OVERBOOKING").setFontSize(8f).setBold().setFontColor(COLOR_EMERALD_GREEN).setMarginBottom(3f));
        c3.add(new Paragraph("[#] Distributed real-time inventory locking eliminates double-booking.\n[#] Cryptographically signed gate token with SHA-256 verification.\n[#] On-site Gate Dispatch: support@eventhub.live")
                .setFontSize(6.5f).setFontColor(COLOR_PURE_WHITE).setMultipliedLeading(1.25f));
        protocolBox.addCell(c3);

        return protocolBox;
    }

    private byte[] loadEventImageBytes(final Event event) {
        if (event != null && event.getBannerImageUrl() != null && !event.getBannerImageUrl().isBlank()) {
            final String url = event.getBannerImageUrl().trim();
            try {
                if (url.startsWith("/") || url.contains(":\\") || url.startsWith("uploads") || url.startsWith("frontend")) {
                    final File file = new File(url);
                    if (file.exists() && file.canRead()) {
                        return Files.readAllBytes(file.toPath());
                    }
                }
                if (url.startsWith("http://") || url.startsWith("https://")) {
                    try (InputStream in = URI.create(url).toURL().openStream()) {
                        return in.readAllBytes();
                    }
                }
            } catch (Exception e) {
                log.debug("Could not load custom event banner from {}: {}", url, e.getMessage());
            }
        }

        String resourcePath = "/images/concert.jpg";
        if (event != null && event.getCategory() != null) {
            final String cat = event.getCategory().toUpperCase();
            if (cat.contains("TECH") || cat.contains("CONFERENCE") || cat.contains("SUMMIT") || cat.contains("WORKSHOP")) {
                resourcePath = "/images/tech.jpg";
            }
        }

        try (InputStream in = getClass().getResourceAsStream(resourcePath)) {
            if (in != null) {
                return in.readAllBytes();
            }
        } catch (Exception e) {
            log.debug("Could not load classpath image {}: {}", resourcePath, e.getMessage());
        }

        try {
            final File fallback = new File("frontend/public/images/concert.jpg");
            if (fallback.exists()) {
                return Files.readAllBytes(fallback.toPath());
            }
        } catch (Exception ignored) {
            // Best-effort fallback when running outside packaged jar
        }

        return null;
    }

    private void renderBrutalistTicketPass(final Document document,
                                           final Ticket ticket,
                                           final Booking booking,
                                           final Event event,
                                           final Seat seat,
                                           final int ticketIndex,
                                           final int totalTickets) throws Exception {
        final String serialCode = "EHB-" + (event.getId() != null ? event.getId() : "2026") + "-" + ticket.getId();
        final String attendeeName = (booking.getUser().getFirstName() + " " + booking.getUser().getLastName()).toUpperCase();
        final String seatNum = seat != null ? seat.getSeatNumber() : "GA-" + (ticketIndex + 1);
        final String seatTypeStr = seat != null && seat.getSeatType() != null ? seat.getSeatType().name() : "GENERAL";
        final String dateStr = event.getEventDate() != null
                ? event.getEventDate().format(DateTimeFormatter.ofPattern("dd MMM yyyy")).toUpperCase()
                : "SEASON 2026";
        final String timeStr = event.getStartTime() != null
                ? event.getStartTime().format(DateTimeFormatter.ofPattern("hh:mm a"))
                : "TBD";
        final String venueName = event.getVenue() != null ? event.getVenue().getName().toUpperCase() : "MAIN ARENA";
        final String venueAddr = event.getVenue() != null && event.getVenue().getAddress() != null
                ? event.getVenue().getAddress().toUpperCase()
                : "CENTRAL SECTOR";

        final Table passCard = new Table(UnitValue.createPercentArray(new float[]{100}))
                .useAllAvailableWidth()
                .setBackgroundColor(COLOR_MIDNIGHT_CARD)
                .setBorder(new SolidBorder(COLOR_ACID_YELLOW, 2.5f))
                .setMarginBottom(8f);

        passCard.addCell(new Cell().add(createHazardTape(5.5f)).setPadding(0).setBorder(Border.NO_BORDER));

        final Table twoPanel = new Table(UnitValue.createPercentArray(new float[]{70, 2, 28}))
                .useAllAvailableWidth()
                .setBorder(Border.NO_BORDER)
                .setPadding(0);

        final byte[] bannerBytes = loadEventImageBytes(event);
        twoPanel.addCell(buildLeftMainPanel(ticket, booking, event, serialCode, attendeeName, seatNum, seatTypeStr,
                dateStr, timeStr, venueName, venueAddr, bannerBytes, ticketIndex, totalTickets));

        twoPanel.addCell(new Cell().setBorder(Border.NO_BORDER)
                .setBorderLeft(new DashedBorder(COLOR_ELECTRIC_CYAN, 1.5f)).setPadding(0));

        twoPanel.addCell(buildRightTurnstileStub(ticket, serialCode, seatNum, bannerBytes));

        passCard.addCell(new Cell().add(twoPanel).setBorder(Border.NO_BORDER).setPadding(0));

        final Paragraph tearP = new Paragraph("--------------------- TEAR / SCAN AT GATE TURNSTILE ---------------------")
                .setFontSize(6.5f).setFontColor(COLOR_ELECTRIC_CYAN).setTextAlignment(TextAlignment.CENTER)
                .setMarginTop(3f).setMarginBottom(2f);
        passCard.addCell(new Cell().add(tearP).setBorder(Border.NO_BORDER));

        final Paragraph microP = new Paragraph("EVENTHUB INFRASTRUCTURE // SECURE SHA-256 DIGITAL GATE CREDENTIAL // NON-TRANSFERABLE ADMISSION PASS")
                .setFontSize(5.5f).setFontColor(COLOR_TEXT_DIM).setTextAlignment(TextAlignment.CENTER).setMarginBottom(3f);
        passCard.addCell(new Cell().add(microP).setBorder(Border.NO_BORDER));

        passCard.addCell(new Cell().add(createHazardTape(5.5f)).setPadding(0).setBorder(Border.NO_BORDER));
        document.add(passCard);
    }

    private Cell buildLeftMainPanel(final Ticket ticket,
                                    final Booking booking,
                                    final Event event,
                                    final String serialCode,
                                    final String attendeeName,
                                    final String seatNum,
                                    final String seatTypeStr,
                                    final String dateStr,
                                    final String timeStr,
                                    final String venueName,
                                    final String venueAddr,
                                    final byte[] bannerBytes,
                                    final int ticketIndex,
                                    final int totalTickets) {
        final Cell leftPanel = new Cell().setBorder(Border.NO_BORDER).setPadding(6f);

        final Table headerRow = new Table(UnitValue.createPercentArray(new float[]{60, 40}))
                .useAllAvailableWidth().setBorder(Border.NO_BORDER);

        final Paragraph brandP = new Paragraph()
                .add(new Text("EVENTHUB ").setFontSize(14).setBold().setFontColor(COLOR_PURE_WHITE))
                .add(new Text(" VIP PASS ").setFontSize(7.5f).setBold().setBackgroundColor(COLOR_ACID_YELLOW).setFontColor(COLOR_OBSIDIAN_BG))
                .add(new Text(" ALL-ACCESS ").setFontSize(7f).setBold().setBackgroundColor(COLOR_NEON_MAGENTA).setFontColor(COLOR_PURE_WHITE))
                .setMargin(0);
        final Paragraph subBrand = new Paragraph("AUTHENTICATED ADMISSION GATEWAY // REVENUE PASS")
                .setFontSize(6.5f).setFontColor(COLOR_TEXT_DIM).setMarginTop(1f).setMarginBottom(0);
        headerRow.addCell(new Cell().add(brandP).add(subBrand).setBorder(Border.NO_BORDER));

        final Paragraph serialP = new Paragraph()
                .add(new Text("SERIAL: " + serialCode + "\n").setFontSize(8f).setBold().setFontColor(COLOR_ACID_YELLOW))
                .add(new Text("STATUS: " + ticket.getTicketStatus().name() + " // VERIFIED").setFontSize(6.5f).setFontColor(COLOR_EMERALD_GREEN))
                .setTextAlignment(TextAlignment.RIGHT).setMargin(0);
        headerRow.addCell(new Cell().add(serialP).setBorder(Border.NO_BORDER));
        leftPanel.add(headerRow);

        if (bannerBytes != null && bannerBytes.length > 0) {
            try {
                final ImageData bannerImgData = ImageDataFactory.create(bannerBytes);
                final Image bannerImg = new Image(bannerImgData)
                        .setWidth(UnitValue.createPercentValue(100))
                        .setMaxHeight(85f)
                        .setHorizontalAlignment(HorizontalAlignment.CENTER);
                final Table bannerContainer = new Table(UnitValue.createPercentArray(new float[]{100}))
                        .useAllAvailableWidth()
                        .setBackgroundColor(COLOR_OBSIDIAN_BG)
                        .setBorder(new SolidBorder(COLOR_ELECTRIC_CYAN, 1.5f))
                        .setMarginTop(3f).setMarginBottom(3f).setPadding(0);
                bannerContainer.addCell(new Cell().add(bannerImg).setBorder(Border.NO_BORDER).setPadding(0));
                leftPanel.add(bannerContainer);
            } catch (Exception e) {
                log.debug("Event banner image render notice: {}", e.getMessage());
            }
        }

        final Table heroBox = new Table(UnitValue.createPercentArray(new float[]{100}))
                .useAllAvailableWidth()
                .setBackgroundColor(COLOR_SLATE_CONTAINER)
                .setBorder(new SolidBorder(COLOR_BORDER_MUTED, 1f))
                .setBorderLeft(new SolidBorder(COLOR_ELECTRIC_CYAN, 3.5f))
                .setPadding(4f).setMarginBottom(4f);
        heroBox.addCell(new Cell()
                .add(new Paragraph(event.getName().toUpperCase()).setFontSize(14).setBold().setFontColor(COLOR_PURE_WHITE).setMargin(0))
                .add(new Paragraph("LIVE ARENA CONCERT // OFFICIAL TOUR // ADMIT ONE")
                        .setFontSize(6.5f).setBold().setFontColor(COLOR_ELECTRIC_CYAN).setMarginTop(1f).setMarginBottom(0))
                .setBorder(Border.NO_BORDER));
        leftPanel.add(heroBox);

        final Table coordsGrid = new Table(UnitValue.createPercentArray(new float[]{34, 34, 32}))
                .useAllAvailableWidth().setBorder(Border.NO_BORDER).setMarginBottom(4f);

        final Cell dateCell = new Cell().setBackgroundColor(new DeviceRgb(20, 28, 48))
                .setBorder(new SolidBorder(COLOR_ELECTRIC_CYAN, 1.2f)).setPadding(3.5f);
        dateCell.add(new Paragraph("DATE & SHOWTIME:").setFontSize(6f).setBold().setFontColor(COLOR_ELECTRIC_CYAN).setMargin(0));
        dateCell.add(new Paragraph(dateStr).setFontSize(8.5f).setBold().setFontColor(COLOR_ACID_YELLOW).setMargin(0));
        dateCell.add(new Paragraph("DOORS: 18:30 // START: " + timeStr).setFontSize(6.5f).setFontColor(COLOR_PURE_WHITE).setMargin(0));
        coordsGrid.addCell(dateCell);

        final Cell venueCell = new Cell().setBackgroundColor(new DeviceRgb(36, 20, 36))
                .setBorder(new SolidBorder(COLOR_NEON_MAGENTA, 1.2f)).setPadding(3.5f);
        venueCell.add(new Paragraph("VENUE & AUDITORIUM:").setFontSize(6f).setBold().setFontColor(COLOR_NEON_MAGENTA).setMargin(0));
        venueCell.add(new Paragraph(venueName).setFontSize(8.5f).setBold().setFontColor(COLOR_PURE_WHITE).setMargin(0));
        venueCell.add(new Paragraph(venueAddr).setFontSize(6.5f).setFontColor(COLOR_TEXT_DIM).setMargin(0));
        coordsGrid.addCell(venueCell);

        final Cell clearCell = new Cell().setBackgroundColor(new DeviceRgb(16, 36, 30))
                .setBorder(new SolidBorder(COLOR_EMERALD_GREEN, 1.2f)).setPadding(3.5f);
        clearCell.add(new Paragraph("CLEARANCE SECTOR:").setFontSize(6f).setBold().setFontColor(COLOR_EMERALD_GREEN).setMargin(0));
        clearCell.add(new Paragraph("TIER: " + seatTypeStr).setFontSize(8.5f).setBold().setFontColor(COLOR_ACID_YELLOW).setMargin(0));
        clearCell.add(new Paragraph("GATE 01 // NORTH ENTRY").setFontSize(6.5f).setFontColor(COLOR_ELECTRIC_CYAN).setMargin(0));
        coordsGrid.addCell(clearCell);

        leftPanel.add(coordsGrid);

        final Table seatMaster = new Table(UnitValue.createPercentArray(new float[]{65, 35}))
                .useAllAvailableWidth().setBackgroundColor(COLOR_ACID_YELLOW)
                .setBorder(new SolidBorder(COLOR_OBSIDIAN_BG, 2f)).setPadding(4f).setMarginBottom(4f);
        seatMaster.addCell(new Cell().add(new Paragraph()
                .add(new Text("CONFIRMED SEAT ASSIGNMENT\n").setFontSize(6.5f).setBold().setFontColor(COLOR_OBSIDIAN_BG))
                .add(new Text(seatNum).setFontSize(13.5f).setBold().setFontColor(COLOR_OBSIDIAN_BG)).setMargin(0))
                .setBorder(Border.NO_BORDER));
        seatMaster.addCell(new Cell().add(new Paragraph()
                .add(new Text("SECTOR TIER\n").setFontSize(6.5f).setBold().setFontColor(COLOR_OBSIDIAN_BG))
                .add(new Text("VIP RESERVED").setFontSize(8.5f).setBold().setBackgroundColor(COLOR_NEON_MAGENTA).setFontColor(COLOR_PURE_WHITE))
                .setTextAlignment(TextAlignment.RIGHT).setMargin(0)).setBorder(Border.NO_BORDER));
        leftPanel.add(seatMaster);

        final Table attendeeRow = new Table(UnitValue.createPercentArray(new float[]{60, 40}))
                .useAllAvailableWidth().setBackgroundColor(COLOR_SLATE_CONTAINER)
                .setBorder(new SolidBorder(COLOR_BORDER_MUTED, 1f)).setPadding(3.5f).setMarginBottom(4f);
        attendeeRow.addCell(new Cell().add(new Paragraph()
                .add(new Text("ACCREDITED ATTENDEE:\n").setFontSize(6f).setFontColor(COLOR_TEXT_DIM))
                .add(new Text(attendeeName + "\n").setFontSize(8.5f).setBold().setFontColor(COLOR_PURE_WHITE))
                .add(new Text(booking.getUser().getEmail().toUpperCase()).setFontSize(6.5f).setFontColor(COLOR_ELECTRIC_CYAN))
                .setMargin(0)).setBorder(Border.NO_BORDER));
        attendeeRow.addCell(new Cell().add(new Paragraph()
                .add(new Text("BOOKING ORDER ID:\n").setFontSize(6f).setFontColor(COLOR_TEXT_DIM))
                .add(new Text("#EHB-" + booking.getId() + "\n").setFontSize(8.5f).setBold().setFontColor(COLOR_ACID_YELLOW))
                .add(new Text("TICKET PASS " + (ticketIndex + 1) + " OF " + totalTickets).setFontSize(6.5f).setFontColor(COLOR_EMERALD_GREEN))
                .setTextAlignment(TextAlignment.RIGHT).setMargin(0)).setBorder(Border.NO_BORDER));
        leftPanel.add(attendeeRow);

        final Paragraph badgesP = new Paragraph()
                .add(new Text("[ 10-MIN CART LOCK ]  ").setFontSize(6.5f).setBold().setFontColor(COLOR_ACID_YELLOW))
                .add(new Text("[ ZERO OVERBOOKING ]  ").setFontSize(6.5f).setBold().setFontColor(COLOR_EMERALD_GREEN))
                .add(new Text("[ SHA-256 ENCRYPTED ]  ").setFontSize(6.5f).setBold().setFontColor(COLOR_ELECTRIC_CYAN))
                .add(new Text("[ PHOTO ID REQ ]").setFontSize(6.5f).setBold().setFontColor(COLOR_NEON_MAGENTA))
                .setMargin(0);
        leftPanel.add(badgesP);

        return leftPanel;
    }

    private Cell buildRightTurnstileStub(final Ticket ticket,
                                         final String serialCode,
                                         final String seatNum,
                                         final byte[] bannerBytes) {
        final Cell rightStub = new Cell().setBorder(Border.NO_BORDER)
                .setBackgroundColor(COLOR_CRISP_SNOW).setPadding(5f);

        rightStub.add(new Paragraph("GATE TURNSTILE STUB")
                .setFontSize(8f).setBold().setFontColor(COLOR_OBSIDIAN_BG)
                .setTextAlignment(TextAlignment.CENTER).setMargin(0));
        rightStub.add(new Paragraph("ADMIT ONE // SCAN AT GATE")
                .setFontSize(6f).setBold().setFontColor(COLOR_NEON_MAGENTA)
                .setTextAlignment(TextAlignment.CENTER).setMarginBottom(2f));

        if (bannerBytes != null && bannerBytes.length > 0) {
            try {
                final ImageData thumbData = ImageDataFactory.create(bannerBytes);
                final Image thumbImg = new Image(thumbData)
                        .setWidth(UnitValue.createPercentValue(100))
                        .setMaxHeight(34f)
                        .setHorizontalAlignment(HorizontalAlignment.CENTER);
                final Table thumbBox = new Table(UnitValue.createPercentArray(new float[]{100}))
                        .useAllAvailableWidth().setBorder(new SolidBorder(COLOR_OBSIDIAN_BG, 1f))
                        .setPadding(0).setMarginBottom(3f);
                thumbBox.addCell(new Cell().add(thumbImg).setBorder(Border.NO_BORDER).setPadding(0));
                rightStub.add(thumbBox);
            } catch (Exception ignored) {
                // Skip optional thumbnail if image decoding fails
            }
        }

        final Table stubSeatBox = new Table(UnitValue.createPercentArray(new float[]{100}))
                .useAllAvailableWidth().setBackgroundColor(COLOR_ACID_YELLOW)
                .setBorder(new SolidBorder(COLOR_OBSIDIAN_BG, 1.2f)).setPadding(2f).setMarginBottom(4f);
        stubSeatBox.addCell(new Cell().add(new Paragraph("SEAT: " + seatNum)
                .setFontSize(9.5f).setBold().setFontColor(COLOR_OBSIDIAN_BG)
                .setTextAlignment(TextAlignment.CENTER).setMargin(0)).setBorder(Border.NO_BORDER));
        rightStub.add(stubSeatBox);

        final Table qrBox = new Table(UnitValue.createPercentArray(new float[]{100}))
                .useAllAvailableWidth().setBackgroundColor(ColorConstants.WHITE)
                .setBorder(new SolidBorder(COLOR_OBSIDIAN_BG, 1.5f)).setPadding(2f).setMarginBottom(4f);
        final byte[] qrBytes = qrCodeService.generateQrCodeImage(ticket.getQrCode());
        if (qrBytes != null && qrBytes.length > 0) {
            final Image qrImg = new Image(ImageDataFactory.create(qrBytes))
                    .setWidth(68).setHeight(68).setHorizontalAlignment(HorizontalAlignment.CENTER);
            qrBox.addCell(new Cell().add(qrImg).setBorder(Border.NO_BORDER).setPadding(1f));
        }
        qrBox.addCell(new Cell().add(new Paragraph("OPTICAL GATE TOKEN")
                .setFontSize(5.5f).setBold().setFontColor(COLOR_OBSIDIAN_BG)
                .setTextAlignment(TextAlignment.CENTER).setMargin(0)).setBorder(Border.NO_BORDER));
        rightStub.add(qrBox);

        final Table barcodeBox = new Table(UnitValue.createPercentArray(new float[]{100}))
                .useAllAvailableWidth().setBackgroundColor(ColorConstants.WHITE)
                .setBorder(new SolidBorder(COLOR_OBSIDIAN_BG, 1.2f)).setPadding(2f).setMarginBottom(3f);

        byte[] barcodeBytes = null;
        try {
            barcodeBytes = qrCodeService.generateBarcode128Image(serialCode, 140, 26);
        } catch (Exception e) {
            log.debug("Code-128 barcode fallback: {}", e.getMessage());
        }

        if (barcodeBytes != null && barcodeBytes.length > 0) {
            final Image bcImg = new Image(ImageDataFactory.create(barcodeBytes))
                    .setWidth(105).setHeight(20).setHorizontalAlignment(HorizontalAlignment.CENTER);
            barcodeBox.addCell(new Cell().add(bcImg).setBorder(Border.NO_BORDER).setPadding(1f));
        } else {
            barcodeBox.addCell(new Cell().add(new Paragraph("|| | ||| | || |||| | ||| | || | ||||")
                    .setFontSize(7.5f).setBold().setFontColor(COLOR_OBSIDIAN_BG)
                    .setTextAlignment(TextAlignment.CENTER).setMargin(0)).setBorder(Border.NO_BORDER));
        }
        barcodeBox.addCell(new Cell().add(new Paragraph("* " + serialCode + " *")
                .setFontSize(5.5f).setBold().setFontColor(COLOR_OBSIDIAN_BG)
                .setTextAlignment(TextAlignment.CENTER).setMargin(0)).setBorder(Border.NO_BORDER));
        rightStub.add(barcodeBox);

        rightStub.add(new Paragraph("SINGLE USE // TURNSTILE SCAN")
                .setFontSize(5.5f).setBold().setFontColor(new DeviceRgb(71, 85, 105))
                .setTextAlignment(TextAlignment.CENTER).setMargin(0));

        return rightStub;
    }
}
