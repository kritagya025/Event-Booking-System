import { useState, useEffect, useRef, useMemo, useCallback } from 'react';
import { Film, Laptop, Music, Sparkles, Theater, Trophy } from 'lucide-react';
import { fetchEvents, fetchPopularEvents, fetchTicketsBookedCount, searchEvents } from '../services/eventsApi';
import { isCinemaEvent } from '../utils/eventUtils';
import { mockEvents } from '../data/mockEvents';

const INITIAL_FILTERS = {
  category: '',
  city: '',
  keyword: '',
  dateFrom: '',
  dateTo: '',
  minPrice: '',
  maxPrice: '',
  sort: '',
};

const CATEGORIES = [
  { id: '', key: 'ALL', label: 'All Shows', icon: Sparkles },
  { id: 'CINEMA', key: 'CINEMA', label: 'Cinema & IMAX', icon: Film },
  { id: 'MUSIC', key: 'MUSIC', label: 'Concerts & Music', icon: Music },
  { id: 'THEATER', key: 'THEATER', label: 'Theater & Stage', icon: Theater },
  { id: 'TECH', key: 'TECH', label: 'Tech & Summits', icon: Laptop },
  { id: 'SPORTS', key: 'SPORTS', label: 'Sports & eSports', icon: Trophy },
];

export function useEventCatalog(catalogRef) {
  const [events, setEvents] = useState([]);
  const [allMasterEvents, setAllMasterEvents] = useState([]);
  const [popularEvents, setPopularEvents] = useState([]);
  const [loading, setLoading] = useState(false);
  const [totalTicketsBooked, setTotalTicketsBooked] = useState(null);
  const [filters, setFilters] = useState(INITIAL_FILTERS);

  const filtersRef = useRef(filters);
  const allMasterEventsRef = useRef([]);
  const backendOnlineRef = useRef(true);

  useEffect(() => {
    filtersRef.current = filters;
  }, [filters]);

  const hasActiveFilters = useCallback(
    (criteria) => Object.values(criteria).some((value) => value !== ''),
    []
  );

  const sortEvents = useCallback(
    (list, sort = filtersRef.current.sort) => {
      if (!sort) return list;
      const [field, direction] = sort.split(',');
      const multiplier = direction === 'desc' ? -1 : 1;
      return [...list].sort((left, right) => {
        const leftValue = left[field];
        const rightValue = right[field];
        if (leftValue == null && rightValue == null) return 0;
        if (leftValue == null) return 1;
        if (rightValue == null) return -1;
        const comparison =
          field === 'ticketPrice'
            ? Number(leftValue) - Number(rightValue)
            : String(leftValue).localeCompare(String(rightValue));
        return comparison * multiplier;
      });
    },
    []
  );

  const applyLiveFilter = useCallback(
    (criteria = filtersRef.current, sourceList = null) => {
      const masterSource =
        sourceList ||
        (allMasterEventsRef.current.length > 0
          ? allMasterEventsRef.current
          : allMasterEvents.length > 0
            ? allMasterEvents
            : mockEvents);
      let list = [...masterSource];

      if (criteria.category) {
        if (criteria.category === 'CINEMA') {
          list = list.filter((e) => isCinemaEvent(e));
        } else {
          list = list.filter((e) => e.category === criteria.category);
        }
      }
      if (criteria.city && criteria.city.trim()) {
        const ctLower = criteria.city.trim().toLowerCase();
        list = list.filter((e) => e.venueAddress && e.venueAddress.toLowerCase().includes(ctLower));
      }
      if (criteria.keyword && criteria.keyword.trim()) {
        const tokens = criteria.keyword.trim().toLowerCase().split(/\s+/).filter(Boolean);
        list = list.filter((e) => {
          const searchableText = [
            e.name,
            e.description,
            e.category,
            e.venueName,
            e.venueAddress,
            e.currency,
          ]
            .filter(Boolean)
            .join(' ')
            .toLowerCase();

          return tokens.some((token) => searchableText.includes(token));
        });
      }
      if (criteria.dateFrom) list = list.filter((e) => e.eventDate >= criteria.dateFrom);
      if (criteria.dateTo) list = list.filter((e) => e.eventDate <= criteria.dateTo);
      if (criteria.minPrice !== '') list = list.filter((e) => Number(e.ticketPrice) >= Number(criteria.minPrice));
      if (criteria.maxPrice !== '') list = list.filter((e) => Number(e.ticketPrice) <= Number(criteria.maxPrice));

      setEvents(sortEvents(list, criteria.sort));
    },
    [allMasterEvents, sortEvents]
  );

  const fetchCatalogData = useCallback(
    async (isSilent = false) => {
      if (!isSilent) setLoading(true);
      try {
        const [allEv, popEv, ticketsStat] = await Promise.all([
          fetchEvents(50).catch(() => null),
          fetchPopularEvents(4).catch(() => null),
          fetchTicketsBookedCount().catch(() => null),
        ]);

        if (ticketsStat && typeof ticketsStat.totalTicketsBooked === 'number') {
          setTotalTicketsBooked(ticketsStat.totalTicketsBooked);
        } else {
          const localBookings = JSON.parse(localStorage.getItem('my_local_bookings') || '[]');
          const localCount = localBookings.reduce(
            (sum, b) => sum + (b.quantity || b.seats?.length || 1),
            0
          );
          setTotalTicketsBooked((prev) => (prev !== null ? prev : localCount));
        }

        let freshList = [];
        if (allEv && Array.isArray(allEv.content) && allEv.content.length > 0) {
          freshList = allEv.content;
          backendOnlineRef.current = true;
        } else {
          freshList = mockEvents;
          if (!allEv) backendOnlineRef.current = false;
        }

        setAllMasterEvents(freshList);
        allMasterEventsRef.current = freshList;

        const currentFilters = filtersRef.current;
        if (hasActiveFilters(currentFilters) || currentFilters.sort) {
          applyLiveFilter(currentFilters, freshList);
        } else {
          setEvents(freshList);
        }

        if (popEv && Array.isArray(popEv) && popEv.length > 0) {
          setPopularEvents(popEv);
        } else {
          setPopularEvents(mockEvents.slice(0, 3));
        }
      } catch {
        backendOnlineRef.current = false;
        setAllMasterEvents(mockEvents);
        allMasterEventsRef.current = mockEvents;
        setEvents(mockEvents);
        setPopularEvents(mockEvents.slice(0, 3));
        const localBookings = JSON.parse(localStorage.getItem('my_local_bookings') || '[]');
        const localCount = localBookings.reduce(
          (sum, b) => sum + (b.quantity || b.seats?.length || 1),
          0
        );
        setTotalTicketsBooked((prev) => (prev !== null ? prev : localCount));
      } finally {
        if (!isSilent) setLoading(false);
      }
    },
    [applyLiveFilter, hasActiveFilters]
  );

  useEffect(() => {
    fetchCatalogData();

    const interval = setInterval(() => {
      if (backendOnlineRef.current) {
        fetchCatalogData(true);
      }
    }, 10000);

    const onTicketBooked = () => fetchCatalogData(true);
    window.addEventListener('ticket-booked', onTicketBooked);
    return () => {
      clearInterval(interval);
      window.removeEventListener('ticket-booked', onTicketBooked);
    };
  }, [fetchCatalogData]);

  const scrollToResults = useCallback(() => {
    if (catalogRef?.current) {
      catalogRef.current.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  }, [catalogRef]);

  const handleSearchAndFilter = useCallback(
    async (criteria = filtersRef.current) => {
      setLoading(true);
      try {
        const res = await searchEvents(criteria);
        if (res && Array.isArray(res.content)) {
          setEvents(sortEvents(res.content, criteria.sort));
        } else {
          applyLiveFilter(criteria);
        }
        if (hasActiveFilters(criteria)) {
          scrollToResults();
        }
      } catch {
        applyLiveFilter(criteria);
        scrollToResults();
      } finally {
        setLoading(false);
      }
    },
    [applyLiveFilter, hasActiveFilters, scrollToResults, sortEvents]
  );

  const handleClearSearch = useCallback(() => {
    const clearedFilters = { ...INITIAL_FILTERS };
    filtersRef.current = clearedFilters;
    setFilters(clearedFilters);
    setEvents(allMasterEventsRef.current.length > 0 ? allMasterEventsRef.current : mockEvents);
    fetchCatalogData();
  }, [fetchCatalogData]);

  const categoryCounts = useMemo(() => {
    const master =
      allMasterEvents.length > 0
        ? allMasterEvents
        : allMasterEventsRef.current.length > 0
          ? allMasterEventsRef.current
          : mockEvents;
    const counts = { ALL: master.length, CINEMA: 0, MUSIC: 0, THEATER: 0, TECH: 0, SPORTS: 0 };
    master.forEach((e) => {
      if (isCinemaEvent(e)) {
        counts.CINEMA = (counts.CINEMA || 0) + 1;
      } else if (counts[e.category] !== undefined) {
        counts[e.category] = (counts[e.category] || 0) + 1;
      }
    });
    return counts;
  }, [allMasterEvents]);

  return {
    events,
    setEvents,
    popularEvents,
    setPopularEvents,
    loading,
    totalTicketsBooked,
    filters,
    setFilters,
    filtersRef,
    categories: CATEGORIES,
    categoryCounts,
    hasActiveFilters,
    applyLiveFilter,
    handleSearchAndFilter,
    handleClearSearch,
    fetchCatalogData,
    scrollToResults,
  };
}
