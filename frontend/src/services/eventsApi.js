import { apiFetch } from './api';

export function fetchEvents(size = 50) {
  return apiFetch(`/events?size=${encodeURIComponent(size)}`);
}

export function fetchPopularEvents(limit = 4) {
  return apiFetch(`/events/popular?limit=${encodeURIComponent(limit)}`);
}

export function fetchTicketsBookedCount() {
  return apiFetch('/events/tickets-booked-count');
}

export function searchEvents(criteria = {}) {
  const params = new URLSearchParams();
  if (criteria.category) params.set('category', criteria.category);
  if (criteria.city) params.set('city', criteria.city);
  if (criteria.keyword) params.set('keyword', criteria.keyword);
  if (criteria.dateFrom) params.set('dateFrom', criteria.dateFrom);
  if (criteria.dateTo) params.set('dateTo', criteria.dateTo);
  if (criteria.minPrice !== '' && criteria.minPrice !== undefined) params.set('minPrice', criteria.minPrice);
  if (criteria.maxPrice !== '' && criteria.maxPrice !== undefined) params.set('maxPrice', criteria.maxPrice);
  if (criteria.sort) params.set('sort', criteria.sort);

  const query = params.toString();
  return apiFetch(`/events/search${query ? `?${query}` : ''}`);
}

export function deleteEventById(eventId) {
  return apiFetch(`/events/${eventId}`, { method: 'DELETE' });
}
