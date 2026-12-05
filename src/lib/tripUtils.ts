import { Trip, TripStatus } from '../types';

const parseLocalDate = (dateStr: string): Date => {
  const [y, m, d] = dateStr.split('-').map(Number);
  return new Date(y, (m || 1) - 1, d || 1);
};

const todayMidnight = (): Date => {
  const now = new Date();
  return new Date(now.getFullYear(), now.getMonth(), now.getDate());
};

export const getTripStatus = (trip: Trip): TripStatus => {
  if (!trip.startDate) return 'upcoming';
  const today = todayMidnight();
  const start = parseLocalDate(trip.startDate);
  const end = parseLocalDate(trip.endDate || trip.startDate);
  if (today < start) return 'upcoming';
  if (today > end) return 'past';
  return 'active';
};

export const getDaysRelativeLabel = (trip: Trip): string => {
  if (!trip.startDate) return 'Dates TBD';
  const today = todayMidnight();
  const start = parseLocalDate(trip.startDate);
  const end = parseLocalDate(trip.endDate || trip.startDate);
  const msPerDay = 86400000;

  if (today < start) {
    const days = Math.round((start.getTime() - today.getTime()) / msPerDay);
    if (days === 1) return 'Tomorrow';
    if (days < 30) return `In ${days} days`;
    const months = Math.round(days / 30);
    return months === 1 ? 'In ~1 month' : `In ~${months} months`;
  }
  if (today <= end) {
    const dayNum = Math.round((today.getTime() - start.getTime()) / msPerDay) + 1;
    const totalDays = Math.round((end.getTime() - start.getTime()) / msPerDay) + 1;
    return `Day ${dayNum} of ${totalDays}`;
  }
  const daysAgo = Math.round((today.getTime() - end.getTime()) / msPerDay);
  if (daysAgo < 30) return `${daysAgo}d ago`;
  const monthsAgo = Math.round(daysAgo / 30);
  if (monthsAgo < 12) return `${monthsAgo}mo ago`;
  return `${start.getFullYear()}`;
};

export const formatDateRange = (startDate: string, endDate: string): string => {
  if (!startDate) return 'Dates TBD';
  const start = parseLocalDate(startDate);
  const end = parseLocalDate(endDate || startDate);
  const optsShort: Intl.DateTimeFormatOptions = { month: 'short', day: 'numeric' };
  const optsWithYear: Intl.DateTimeFormatOptions = { month: 'short', day: 'numeric', year: 'numeric' };

  if (startDate === endDate || !endDate) {
    return start.toLocaleDateString('en-US', optsWithYear);
  }
  if (start.getFullYear() === end.getFullYear()) {
    if (start.getMonth() === end.getMonth()) {
      return `${start.toLocaleDateString('en-US', { month: 'short' })} ${start.getDate()}–${end.getDate()}, ${start.getFullYear()}`;
    }
    return `${start.toLocaleDateString('en-US', optsShort)} – ${end.toLocaleDateString('en-US', optsWithYear)}`;
  }
  return `${start.toLocaleDateString('en-US', optsWithYear)} – ${end.toLocaleDateString('en-US', optsWithYear)}`;
};

export const formatSingleDate = (dateStr: string): string => {
  if (!dateStr) return '';
  const d = parseLocalDate(dateStr);
  return d.toLocaleDateString('en-US', {
    weekday: 'short',
    month: 'short',
    day: 'numeric',
  });
};

export const getTripNights = (trip: Trip): number => {
  if (!trip.startDate || !trip.endDate) return 0;
  const start = parseLocalDate(trip.startDate);
  const end = parseLocalDate(trip.endDate);
  return Math.max(0, Math.round((end.getTime() - start.getTime()) / 86400000));
};

export const getTripTotalCost = (trip: Trip): number => {
  const flightCost = trip.flights.reduce((s, f) => s + (f.cost || 0), 0);
  const accCost = trip.accommodations.reduce((s, a) => s + (a.cost || 0), 0);
  const trnCost = trip.transport.reduce((s, t) => s + (t.cost || 0), 0);
  return flightCost + accCost + trnCost;
};

export const getPackingProgress = (trip: Trip) => {
  const total = trip.packedGarments.length + trip.packedEssentials.length;
  const packed =
    trip.packedGarments.filter((g) => g.packed).length +
    trip.packedEssentials.filter((e) => e.packed).length;
  return { packed, total };
};

export const getTodoProgress = (trip: Trip) => {
  const total = trip.todos.length;
  const done = trip.todos.filter((t) => t.done).length;
  return { done, total };
};

export const nextCatalogNumber = (trips: Trip[]): string => {
  let maxNum = 0;
  for (const t of trips) {
    const match = t.catalogNumber?.match(/(\d+)$/);
    if (match) {
      maxNum = Math.max(maxNum, parseInt(match[1], 10));
    }
  }
  return `ARC-TRV-${String(maxNum + 1).padStart(3, '0')}`;
};

export const makeId = (prefix: string): string =>
  `${prefix}-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;

export interface AnchorEvent {
  id: string;
  date: string;
  time: string;
  kind: 'flight' | 'stay' | 'transport' | 'schedule';
  title: string;
  subtitle?: string;
  code?: string;
  sourceId?: string;
}

export const buildAnchorSchedule = (trip: Trip): Map<string, AnchorEvent[]> => {
  const events: AnchorEvent[] = [];

  for (const f of trip.flights) {
    events.push({
      id: `anc-f-${f.id}`,
      date: f.departureDate,
      time: f.departureTime || '00:00',
      kind: 'flight',
      title: `${f.airline} ${f.flightNumber} · ${f.fromAirport} → ${f.toAirport}`,
      subtitle: [f.terminal, f.seat ? `Seat ${f.seat}` : ''].filter(Boolean).join(' · '),
      code: f.confirmationCode,
    });
  }

  for (const a of trip.accommodations) {
    if (a.checkInDate) {
      events.push({
        id: `anc-in-${a.id}`,
        date: a.checkInDate,
        time: a.checkInTime || '15:00',
        kind: 'stay',
        title: `Check-in · ${a.name}`,
        subtitle: a.address,
        code: a.confirmationCode,
      });
    }
    if (a.checkOutDate) {
      events.push({
        id: `anc-out-${a.id}`,
        date: a.checkOutDate,
        time: a.checkOutTime || '11:00',
        kind: 'stay',
        title: `Check-out · ${a.name}`,
        subtitle: a.address,
        code: a.confirmationCode,
      });
    }
  }

  for (const tr of trip.transport) {
    events.push({
      id: `anc-tr-${tr.id}`,
      date: tr.date,
      time: tr.time || '09:00',
      kind: 'transport',
      title: tr.title || `${tr.provider} (${tr.type})`,
      subtitle: tr.dropoffLocation
        ? `${tr.pickupLocation} → ${tr.dropoffLocation}`
        : tr.pickupLocation,
      code: tr.confirmationCode,
    });
  }

  for (const sc of trip.scheduleItems) {
    events.push({
      id: `anc-sc-${sc.id}`,
      date: sc.date,
      time: sc.time || '12:00',
      kind: 'schedule',
      title: sc.title,
      subtitle: sc.location || sc.notes,
      code: sc.confirmationCode,
      sourceId: sc.id,
    });
  }

  events.sort((a, b) => {
    const cmp = a.date.localeCompare(b.date);
    if (cmp !== 0) return cmp;
    return a.time.localeCompare(b.time);
  });

  const grouped = new Map<string, AnchorEvent[]>();
  for (const ev of events) {
    if (!ev.date) continue;
    const list = grouped.get(ev.date) || [];
    list.push(ev);
    grouped.set(ev.date, list);
  }
  return grouped;
};

export const mapsSearchUrl = (query: string): string =>
  `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(query)}`;
