// Shared event classification, media fallback, and date formatting helpers

const CINEMA_NAME_REGEX = /imax|cinema|movie|film|screening|interstellar|blade runner|oppenheimer/i;

export function isCinemaEvent(event) {
  if (!event) return false;
  return (
    event.category === 'CINEMA' ||
    event.category === 'MOVIE' ||
    CINEMA_NAME_REGEX.test(event.name || '')
  );
}

export function getImageForEvent(ev, isCinema = isCinemaEvent(ev)) {
  if (!ev) return '/images/events/neon-horizon-music.jpg';

  const title = (ev.name || '').toLowerCase();
  const banner = ev.bannerImageUrl || '';

  const isFakeOrOutdated =
    banner.includes('1578632767115') ||
    banner.includes('1507676184212') ||
    banner.includes('1511512578047') ||
    banner === '/images/concert.jpg' ||
    banner === '/images/tech.jpg';

  if (banner && !isFakeOrOutdated) {
    return banner;
  }

  if (/cyberpunk/i.test(title)) {
    return '/images/events/cyberpunk-imax.jpg';
  }
  if (/interstellar/i.test(title)) {
    return '/images/events/interstellar-70mm.jpg';
  }
  if (/phantom|opera/i.test(title)) {
    return '/images/events/phantom-opera.jpg';
  }
  if (/esports|grand prix|gaming/i.test(title)) {
    return '/images/events/esports-championship.jpg';
  }
  if (/neon horizon|music festival/i.test(title)) {
    return '/images/events/neon-horizon-music.jpg';
  }
  if (/ai.*summit|autonomous.*summit|tech summit/i.test(title)) {
    return '/images/events/ai-tech-summit.jpg';
  }

  if (ev.category === 'CINEMA' || isCinema) {
    return '/images/events/cyberpunk-imax.jpg';
  }
  if (ev.category === 'MUSIC') {
    return '/images/events/neon-horizon-music.jpg';
  }
  if (ev.category === 'TECH') {
    return '/images/events/ai-tech-summit.jpg';
  }
  if (ev.category === 'THEATER') {
    return '/images/events/phantom-opera.jpg';
  }
  if (ev.category === 'SPORTS') {
    return '/images/events/esports-championship.jpg';
  }

  return '/images/events/neon-horizon-music.jpg';
}

export function formatEventDate(dateStr) {
  if (!dateStr) {
    return { weekday: 'Fri', month: 'OCT', day: '24', time: '8:00 PM', full: 'Fri, OCT 24 • 8:00 PM' };
  }
  try {
    const d = new Date(dateStr);
    if (Number.isNaN(d.getTime())) {
      return { weekday: 'Fri', month: 'OCT', day: '24', time: '8:00 PM', full: dateStr };
    }
    const day = String(d.getDate()).padStart(2, '0');
    const month = d.toLocaleDateString('en-US', { month: 'short' }).toUpperCase();
    const weekday = d.toLocaleDateString('en-US', { weekday: 'short' });
    return {
      weekday,
      month,
      day,
      time: '8:00 PM',
      full: `${weekday}, ${month} ${day} • 8:00 PM`,
    };
  } catch {
    return { weekday: 'Fri', month: 'OCT', day: '24', time: '8:00 PM', full: dateStr };
  }
}
