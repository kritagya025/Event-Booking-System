// Seat tier mapping, grid generation/expansion, auto-selection, and concession helpers

export const DEFAULT_SHOWTIMES = ['11:30 AM', '02:45 PM', '06:15 PM', '09:45 PM', '11:59 PM'];

export const CINEMA_CONCESSIONS = [
  {
    id: 'popcorn_tub',
    name: 'Buttered Mega Tub Popcorn',
    tag: 'CINEMA CLASSIC',
    description: 'Freshly popped warm golden kernels with real melted butter or caramel glaze',
    price: 8.50,
  },
  {
    id: 'nachos_supreme',
    name: 'Loaded Stadium Nachos',
    tag: 'CHEF SELECTION',
    description: 'Crisp tortilla corn chips served with hot jalapeño cheddar cheese dip & zesty salsa',
    price: 9.00,
  },
  {
    id: 'soda_duo',
    name: 'Fountain Soda Duo (2x 32oz)',
    tag: 'CHILLED REFRESH',
    description: 'Choice of Ice-Cold Cola, Lemon-Lime, Ginger Ale or Zero Sugar chilled with crushed ice',
    price: 6.50,
  },
  {
    id: 'sweet_box',
    name: 'Confectionery Sweet Box',
    tag: 'GOURMET CANDY',
    description: "Classic cinema candy box: Chocolate M&M's, Red Twizzlers & sour gummy ribbons",
    price: 5.50,
  },
  {
    id: 'directors_pack',
    name: "Director's Cut VIP Combo",
    tag: 'BEST VALUE // SAVE 20%',
    description: 'Mega Popcorn Tub + 2 Large Fountain Sodas + Loaded Nachos + Choice of Candy Box',
    price: 22.00,
  },
];

export function getRowLetter(idx) {
  if (idx < 26) return String.fromCharCode(65 + idx);
  return 'A' + String.fromCharCode(65 + (idx - 26));
}

export function resolveTierAndPrice(seatOrRowIndex, basePrice = 0) {
  let tier = 'GENERAL';
  if (typeof seatOrRowIndex === 'number') {
    if (seatOrRowIndex === 0) tier = 'ORCHESTRA';
    else if (seatOrRowIndex === 1) tier = 'MEZZANINE';
    else if (seatOrRowIndex === 2) tier = 'BALCONY';
  } else if (seatOrRowIndex) {
    const rawType = seatOrRowIndex.seatType;
    const row = seatOrRowIndex.rowNumber;
    if (rawType === 'ORCHESTRA' || rawType === 'VIP' || row === 'A') tier = 'ORCHESTRA';
    else if (rawType === 'MEZZANINE' || rawType === 'PREMIUM' || row === 'B') tier = 'MEZZANINE';
    else if (rawType === 'BALCONY' || row === 'C') tier = 'BALCONY';
    else tier = rawType || 'GENERAL';
  }

  let multiplier = 1;
  if (tier === 'ORCHESTRA') multiplier = 1.5;
  else if (tier === 'MEZZANINE') multiplier = 1.25;
  else if (tier === 'BALCONY') multiplier = 1.1;

  return {
    seatType: tier,
    price: multiplier === 1 ? basePrice : Math.round(basePrice * multiplier),
  };
}

export function formatBackendSeats(backendSeats, event) {
  return backendSeats.map((s) => {
    const { seatType, price } = resolveTierAndPrice(s, event.ticketPrice);
    return { ...s, seatType, price };
  });
}

export function appendMissingSeats(existingSeats, event) {
  const targetCount = event.availableSeats !== undefined ? event.availableSeats : 40;
  const isSoldOut = targetCount === 0;
  const countToGenerate = isSoldOut ? 40 : Math.min(targetCount, 300);

  if (existingSeats.length >= countToGenerate) {
    return existingSeats;
  }

  const seats = [...existingSeats];
  const existingNumbers = new Set(seats.map((s) => s.seatNumber));
  const seatsPerRow = 10;
  const totalRows = Math.ceil(countToGenerate / seatsPerRow);
  let counter = seats.length + 1;

  for (let r = 0; r < totalRows; r++) {
    const row = getRowLetter(r);
    const { seatType, price } = resolveTierAndPrice(r, event.ticketPrice);

    for (let num = 1; num <= seatsPerRow; num++) {
      if (seats.length >= countToGenerate) break;
      const seatNumber = `${row}${num}`;
      if (!existingNumbers.has(seatNumber)) {
        existingNumbers.add(seatNumber);
        seats.push({
          id: counter++,
          seatNumber,
          rowNumber: row,
          seatType,
          status: isSoldOut ? 'BOOKED' : 'AVAILABLE',
          price,
        });
      }
    }
  }

  return seats;
}

export function calculateSnacksTotal(selectedSnacks = {}) {
  return Object.entries(selectedSnacks).reduce((sum, [snackId, qty]) => {
    const item = CINEMA_CONCESSIONS.find((c) => c.id === snackId);
    return sum + (item ? item.price * qty : 0);
  }, 0);
}

export function findAutoSelectCandidates(seatMap, selectedSeats, count, targetType = null) {
  const availableSlots = 6 - selectedSeats.length;
  if (availableSlots <= 0) {
    return { status: 'MAX_REACHED', seats: [] };
  }

  const needed = Math.min(count, availableSlots);
  const selectedIds = new Set(selectedSeats.map((s) => s.id));

  if (needed >= 2) {
    const rows = Array.from(new Set(seatMap.map((s) => s.rowNumber || 'A'))).sort();
    for (const r of rows) {
      const rowSeats = seatMap
        .filter((s) => s.rowNumber === r && (!targetType || s.seatType === targetType))
        .sort((a, b) => {
          const numA = parseInt(a.seatNumber.replace(/\D/g, ''), 10) || 0;
          const numB = parseInt(b.seatNumber.replace(/\D/g, ''), 10) || 0;
          return numA - numB;
        });

      for (let i = 0; i <= rowSeats.length - needed; i++) {
        const windowSeats = rowSeats.slice(i, i + needed);
        const allAvailable = windowSeats.every(
          (s) => s.status === 'AVAILABLE' && !selectedIds.has(s.id)
        );
        if (!allAvailable) continue;

        let consecutive = true;
        for (let j = 0; j < windowSeats.length - 1; j++) {
          const curNum = parseInt(windowSeats[j].seatNumber.replace(/\D/g, ''), 10);
          const nextNum = parseInt(windowSeats[j + 1].seatNumber.replace(/\D/g, ''), 10);
          if (nextNum !== curNum + 1) {
            consecutive = false;
            break;
          }
        }
        if (consecutive) {
          return { status: 'ADJACENT', seats: windowSeats };
        }
      }
    }
  }

  const candidates = seatMap.filter(
    (s) =>
      s.status === 'AVAILABLE' &&
      !selectedIds.has(s.id) &&
      (!targetType || s.seatType === targetType)
  );
  if (candidates.length === 0) {
    return { status: 'NONE_AVAILABLE', seats: [] };
  }

  return { status: 'BEST_AVAILABLE', seats: candidates.slice(0, needed) };
}
