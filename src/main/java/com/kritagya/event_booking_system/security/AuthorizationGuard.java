package com.kritagya.event_booking_system.security;

import com.kritagya.event_booking_system.entity.Booking;
import com.kritagya.event_booking_system.entity.User;
import com.kritagya.event_booking_system.enums.Role;
import org.springframework.security.access.AccessDeniedException;

import java.util.Objects;

/**
 * Shared stateless authorization guard for booking and ticket ownership checks.
 */
public final class AuthorizationGuard {

    private AuthorizationGuard() {
    }

    public static void assertBookingOwnerOrAdmin(final Booking booking,
                                                 final User currentUser,
                                                 final String errorMessage) {
        assertBookingAccess(booking, currentUser, false, errorMessage);
    }

    public static void assertBookingAccess(final Booking booking,
                                           final User currentUser,
                                           final boolean allowOrganizer,
                                           final String errorMessage) {
        if (currentUser == null) {
            return;
        }
        final boolean isOwner = booking != null
                && booking.getUser() != null
                && Objects.equals(booking.getUser().getId(), currentUser.getId());
        final boolean isAdmin = currentUser.getRole() == Role.ADMIN;
        final boolean isOrganizerAllowed = allowOrganizer && currentUser.getRole() == Role.ORGANIZER;

        if (!isOwner && !isAdmin && !isOrganizerAllowed) {
            throw new AccessDeniedException(errorMessage);
        }
    }
}
