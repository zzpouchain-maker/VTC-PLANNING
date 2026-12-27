import {AvailabilitySlot, Booking, BookingConflict, BookingStatus} from '../types';
import {DAYS_FR_FULL, DAYS_FR_SHORT, MONTHS_FR} from './constants';

export function toISODate(date: Date): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function parseISODate(iso: string): Date {
  const [y, m, d] = iso.split('-').map(Number);
  return new Date(y, (m || 1) - 1, d || 1);
}

export function timeToMinutes(time: string): number {
  const [h, m] = time.split(':').map(Number);
  return (h || 0) * 60 + (m || 0);
}

export function minutesToTime(totalMinutes: number): string {
  const wrapped = ((totalMinutes % 1440) + 1440) % 1440;
  const h = Math.floor(wrapped / 60);
  const m = wrapped % 60;
  return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`;
}

export function getBookingEndTime(booking: Pick<Booking, 'pickupTime' | 'durationMinutes'>): string {
  return minutesToTime(timeToMinutes(booking.pickupTime) + (booking.durationMinutes || 45));
}

export function formatCurrency(amount: number): string {
  return new Intl.NumberFormat('fr-FR', {
    style: 'currency',
    currency: 'EUR',
    minimumFractionDigits: amount % 1 === 0 ? 0 : 2,
    maximumFractionDigits: 2,
  }).format(amount);
}

export function formatDuration(minutes: number): string {
  if (minutes < 60) return `${minutes} min`;
  const h = Math.floor(minutes / 60);
  const m = minutes % 60;
  return m === 0 ? `${h}h` : `${h}h${String(m).padStart(2, '0')}`;
}

export function formatDateLongFR(iso: string): string {
  const d = parseISODate(iso);
  return `${DAYS_FR_FULL[d.getDay()]} ${d.getDate()} ${MONTHS_FR[d.getMonth()].toLowerCase()} ${d.getFullYear()}`;
}

export function formatDateShortFR(iso: string): string {
  const d = parseISODate(iso);
  return `${DAYS_FR_SHORT[d.getDay()]} ${d.getDate()} ${MONTHS_FR[d.getMonth()].slice(0, 4).toLowerCase()}`;
}

export function formatDateRelativeFR(iso: string): string {
  const today = toISODate(new Date());
  if (iso === today) return "Aujourd'hui";
  const tomorrow = addDaysISO(today, 1);
  if (iso === tomorrow) return 'Demain';
  const yesterday = addDaysISO(today, -1);
  if (iso === yesterday) return 'Hier';
  return formatDateShortFR(iso);
}

export function addDaysISO(iso: string, days: number): string {
  const d = parseISODate(iso);
  d.setDate(d.getDate() + days);
  return toISODate(d);
}

export function getStartOfWeekISO(iso: string): string {
  const d = parseISODate(iso);
  const day = d.getDay();
  const diff = day === 0 ? -6 : 1 - day; // Lundi start
  d.setDate(d.getDate() + diff);
  return toISODate(d);
}

export function getWeekDatesISO(iso: string): string[] {
  const monday = getStartOfWeekISO(iso);
  return Array.from({length: 7}, (_, i) => addDaysISO(monday, i));
}

export function getMonthGridISO(year: number, monthIndex: number): {date: string; inCurrentMonth: boolean}[] {
  const firstOfMonth = new Date(year, monthIndex, 1);
  const startDay = firstOfMonth.getDay();
  const offset = startDay === 0 ? -6 : 1 - startDay; // Lundi first column
  const gridStart = new Date(year, monthIndex, 1 + offset);
  const cells: {date: string; inCurrentMonth: boolean}[] = [];
  for (let i = 0; i < 42; i++) {
    const d = new Date(gridStart.getFullYear(), gridStart.getMonth(), gridStart.getDate() + i);
    cells.push({
      date: toISODate(d),
      inCurrentMonth: d.getMonth() === monthIndex,
    });
  }
  return cells;
}

export function sortBookings(bookings: Booking[]): Booking[] {
  return [...bookings].sort((a, b) => {
    if (a.date !== b.date) return a.date.localeCompare(b.date);
    return timeToMinutes(a.pickupTime) - timeToMinutes(b.pickupTime);
  });
}

export function getBookingDateTime(booking: Pick<Booking, 'date' | 'pickupTime'>): Date {
  const [y, m, d] = booking.date.split('-').map(Number);
  const [hh, mm] = booking.pickupTime.split(':').map(Number);
  return new Date(y, (m || 1) - 1, d || 1, hh || 0, mm || 0, 0, 0);
}

export function getMinutesUntil(booking: Pick<Booking, 'date' | 'pickupTime'>, now = new Date()): number {
  return Math.round((getBookingDateTime(booking).getTime() - now.getTime()) / 60000);
}

export function formatCountdown(minutes: number): string {
  if (minutes < -60) return `Passée`;
  if (minutes < 0) return `En cours (${Math.abs(minutes)} min)`;
  if (minutes === 0) return `Maintenant`;
  if (minutes < 60) return `Dans ${minutes} min`;
  const h = Math.floor(minutes / 60);
  const m = minutes % 60;
  if (h < 24) return m === 0 ? `Dans ${h}h` : `Dans ${h}h${String(m).padStart(2, '0')}`;
  const days = Math.floor(h / 24);
  return days === 1 ? 'Dans 1 jour' : `Dans ${days} jours`;
}

/**
 * Detects time overlaps and tight buffer gaps between non-cancelled bookings on the same date.
 */
export function detectAllConflicts(bookings: Booking[]): Map<string, BookingConflict[]> {
  const map = new Map<string, BookingConflict[]>();
  const active = bookings.filter((b) => b.status !== BookingStatus.CANCELLED);

  const byDate = new Map<string, Booking[]>();
  for (const b of active) {
    const arr = byDate.get(b.date) || [];
    arr.push(b);
    byDate.set(b.date, arr);
  }

  for (const dayList of byDate.values()) {
    const sorted = [...dayList].sort((a, b) => timeToMinutes(a.pickupTime) - timeToMinutes(b.pickupTime));
    for (let i = 0; i < sorted.length; i++) {
      for (let j = i + 1; j < sorted.length; j++) {
        const a = sorted[i];
        const b = sorted[j];
        const aStart = timeToMinutes(a.pickupTime);
        const aEnd = aStart + (a.durationMinutes || 45);
        const bStart = timeToMinutes(b.pickupTime);
        const requiredBuffer = a.bufferMinutes ?? 15;
        const gap = bStart - aEnd; // negative means overlap

        if (gap < 0) {
          const entryA: BookingConflict = {
            bookingId: a.id,
            otherBookingId: b.id,
            otherClientName: b.clientName,
            otherTime: b.pickupTime,
            kind: 'overlap',
            gapMinutes: gap,
            requiredBuffer,
          };
          const entryB: BookingConflict = {
            bookingId: b.id,
            otherBookingId: a.id,
            otherClientName: a.clientName,
            otherTime: a.pickupTime,
            kind: 'overlap',
            gapMinutes: gap,
            requiredBuffer,
          };
          map.set(a.id, [...(map.get(a.id) || []), entryA]);
          map.set(b.id, [...(map.get(b.id) || []), entryB]);
        } else if (gap < requiredBuffer) {
          const entryA: BookingConflict = {
            bookingId: a.id,
            otherBookingId: b.id,
            otherClientName: b.clientName,
            otherTime: b.pickupTime,
            kind: 'tight_buffer',
            gapMinutes: gap,
            requiredBuffer,
          };
          const entryB: BookingConflict = {
            bookingId: b.id,
            otherBookingId: a.id,
            otherClientName: a.clientName,
            otherTime: a.pickupTime,
            kind: 'tight_buffer',
            gapMinutes: gap,
            requiredBuffer,
          };
          map.set(a.id, [...(map.get(a.id) || []), entryA]);
          map.set(b.id, [...(map.get(b.id) || []), entryB]);
        }
      }
    }
  }

  return map;
}

export function detectDraftConflicts(
  draft: Pick<Booking, 'id' | 'date' | 'pickupTime' | 'durationMinutes' | 'bufferMinutes' | 'status'>,
  existing: Booking[]
): BookingConflict[] {
  if (draft.status === BookingStatus.CANCELLED) return [];
  const tempId = draft.id || '__draft__';
  const list = existing.filter((b) => b.id !== draft.id);
  const candidate: Booking = {
    id: tempId,
    clientName: 'Nouvelle course',
    clientPhone: '',
    date: draft.date,
    pickupTime: draft.pickupTime,
    durationMinutes: draft.durationMinutes || 45,
    bufferMinutes: draft.bufferMinutes ?? 15,
    pickupAddress: '',
    destination: '',
    serviceType: 'city' as Booking['serviceType'],
    price: 0,
    notes: '',
    status: draft.status,
    reminderMinutes: 30,
    createdAt: '',
    updatedAt: '',
  };
  const conflicts = detectAllConflicts([...list, candidate]);
  return conflicts.get(tempId) || [];
}

export function findUnavailableSlotOverlap(
  date: string,
  pickupTime: string,
  durationMinutes: number,
  availabilities: AvailabilitySlot[]
): AvailabilitySlot | undefined {
  const start = timeToMinutes(pickupTime);
  const end = start + (durationMinutes || 45);
  return availabilities.find((slot) => {
    if (slot.date !== date || slot.type !== 'unavailable') return false;
    const s = timeToMinutes(slot.startTime);
    const e = timeToMinutes(slot.endTime);
    return start < e && end > s;
  });
}
