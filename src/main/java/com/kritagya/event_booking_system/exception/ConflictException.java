package com.kritagya.event_booking_system.exception;

/**
 * Thrown when an operation conflicts with the current state or uniqueness constraints of a resource (HTTP 409).
 */
public class ConflictException extends RuntimeException {

    public ConflictException(final String message) {
        super(message);
    }
}
