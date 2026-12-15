import { apiFetch } from './api';

export function addToWishlist(eventId) {
  return apiFetch(`/wishlist/${eventId}`, { method: 'POST' });
}

export function joinWaitlist(eventId) {
  return apiFetch(`/waitlist/${eventId}`, { method: 'POST' });
}

export function fetchVenueSeats(venueId) {
  return apiFetch(`/seats/venue/${venueId}`);
}

export function validateCouponCode(code, bookingAmount) {
  const params = new URLSearchParams({
    code,
    bookingAmount: String(bookingAmount),
  });
  return apiFetch(`/coupons/validate?${params.toString()}`, { method: 'POST' });
}

export function createBooking(payload) {
  return apiFetch('/bookings', {
    method: 'POST',
    body: JSON.stringify(payload),
  });
}

export function createPayment(payload) {
  return apiFetch('/payments', {
    method: 'POST',
    body: JSON.stringify(payload),
  });
}
