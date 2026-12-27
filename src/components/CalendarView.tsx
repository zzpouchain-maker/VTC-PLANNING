import {
  AlertTriangle,
  CalendarPlus,
  ChevronLeft,
  ChevronRight,
  Clock,
  FileDown,
  Plus,
  Trash2,
} from 'lucide-react';
import {useMemo, useState} from 'react';
import {
  AvailabilitySlot,
  Booking,
  BookingConflict,
  BookingStatus,
  CalendarViewMode,
  DriverProfile,
} from '../types';
import {DAYS_FR_SHORT, MONTHS_FR, SERVICE_TYPES} from '../lib/constants';
import {
  addDaysISO,
  formatCurrency,
  formatDateLongFR,
  formatDuration,
  getBookingEndTime,
  getMonthGridISO,
  getWeekDatesISO,
  parseISODate,
  sortBookings,
  timeToMinutes,
  toISODate,
} from '../lib/dateUtils';
import {downloadICS, exportPlanningPDF} from '../lib/exports';

interface CalendarViewProps {
  bookings: Booking[];
  availabilities: AvailabilitySlot[];
  conflictsMap: Map<string, BookingConflict[]>;
  driver: DriverProfile;
  selectedDate: string;
  onChangeDate: (iso: string) => void;
  onSelectBooking: (booking: Booking) => void;
  onNewBooking: (prefillDate?: string, prefillTime?: string) => void;
  onAddAvailability: (date: string) => void;
  onDeleteAvailability: (id: string) => void;
}

const WEEKDAY_HEADERS_LUN = ['Lun', 'Mar', 'Mer', 'Jeu', 'Ven', 'Sam', 'Dim'];
const HOURS = Array.from({length: 19}, (_, i) => i + 5); // 05:00 to 23:00

export function CalendarView({
  bookings,
  availabilities,
  conflictsMap,
  driver,
  selectedDate,
  onChangeDate,
  onSelectBooking,
  onNewBooking,
  onAddAvailability,
  onDeleteAvailability,
}: CalendarViewProps) {
  const [mode, setMode] = useState<CalendarViewMode>('week');
  const todayISO = toISODate(new Date());

  const dateObj = parseISODate(selectedDate);
  const weekDates = useMemo(() => getWeekDatesISO(selectedDate), [selectedDate]);
  const monthGrid = useMemo(
    () => getMonthGridISO(dateObj.getFullYear(), dateObj.getMonth()),
    [dateObj]
  );

  const visibleBookings = useMemo(() => {
    if (mode === 'day') return sortBookings(bookings.filter((b) => b.date === selectedDate));
    if (mode === 'week') {
      const set = new Set(weekDates);
      return sortBookings(bookings.filter((b) => set.has(b.date)));
    }
    const prefix = selectedDate.slice(0, 7);
    return sortBookings(bookings.filter((b) => b.date.startsWith(prefix)));
  }, [bookings, mode, selectedDate, weekDates]);

  const handlePrev = () => {
    if (mode === 'day') onChangeDate(addDaysISO(selectedDate, -1));
    else if (mode === 'week') onChangeDate(addDaysISO(selectedDate, -7));
    else {
      const d = new Date(dateObj.getFullYear(), dateObj.getMonth() - 1, 1);
      onChangeDate(toISODate(d));
    }
  };

  const handleNext = () => {
    if (mode === 'day') onChangeDate(addDaysISO(selectedDate, 1));
    else if (mode === 'week') onChangeDate(addDaysISO(selectedDate, 7));
    else {
      const d = new Date(dateObj.getFullYear(), dateObj.getMonth() + 1, 1);
      onChangeDate(toISODate(d));
    }
  };

  const periodTitle = useMemo(() => {
    if (mode === 'day') return formatDateLongFR(selectedDate);
    if (mode === 'week') {
      const start = parseISODate(weekDates[0]);
      const end = parseISODate(weekDates[6]);
      if (start.getMonth() === end.getMonth()) {
        return `${start.getDate()} – ${end.getDate()} ${MONTHS_FR[start.getMonth()]} ${start.getFullYear()}`;
      }
      return `${start.getDate()} ${MONTHS_FR[start.getMonth()].slice(0, 4)} – ${end.getDate()} ${MONTHS_FR[end.getMonth()].slice(0, 4)} ${end.getFullYear()}`;
    }
    return `${MONTHS_FR[dateObj.getMonth()]} ${dateObj.getFullYear()}`;
  }, [mode, selectedDate, weekDates, dateObj]);

  const dayBookings = sortBookings(bookings.filter((b) => b.date === selectedDate));
  const daySlots = availabilities
    .filter((s) => s.date === selectedDate)
    .sort((a, b) => timeToMinutes(a.startTime) - timeToMinutes(b.startTime));

  return (
    <div className="space-y-5">
      {/* Toolbar */}
      <div className="flex flex-col xl:flex-row xl:items-center justify-between gap-4">
        <div className="flex items-center gap-2 sm:gap-3 flex-wrap">
          <div className="inline-flex items-center rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#0E1A30] p-0.5">
            <button
              type="button"
              onClick={handlePrev}
              className="rounded-md p-1.5 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
              aria-label="Période précédente"
            >
              <ChevronLeft className="h-4 w-4" />
            </button>
            <button
              type="button"
              onClick={() => onChangeDate(todayISO)}
              className="rounded-md px-2.5 py-1 text-xs font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 whitespace-nowrap cursor-pointer"
            >
              Aujourd’hui
            </button>
            <button
              type="button"
              onClick={handleNext}
              className="rounded-md p-1.5 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
              aria-label="Période suivante"
            >
              <ChevronRight className="h-4 w-4" />
            </button>
          </div>
          <h1 className="font-display text-xl sm:text-2xl font-bold text-slate-900 dark:text-white first-letter:uppercase">
            {periodTitle}
          </h1>
        </div>

        <div className="flex items-center gap-2 flex-wrap">
          {/* Segmented Jour / Semaine / Mois */}
          <div className="inline-flex items-center rounded-lg bg-slate-200/70 dark:bg-slate-800/80 p-1">
            {(
              [
                {id: 'day', label: 'Jour'},
                {id: 'week', label: 'Semaine'},
                {id: 'month', label: 'Mois'},
              ] as {id: CalendarViewMode; label: string}[]
            ).map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setMode(tab.id)}
                className={`rounded-md px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  mode === tab.id
                    ? 'bg-white dark:bg-[#0E1A30] text-slate-900 dark:text-white shadow-sm'
                    : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>

          <button
            type="button"
            onClick={() => onAddAvailability(selectedDate)}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#0E1A30] px-3 py-2 text-xs font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 whitespace-nowrap shrink-0 cursor-pointer"
          >
            <CalendarPlus className="h-3.5 w-3.5" />
            Disponibilité
          </button>

          <button
            type="button"
            onClick={() => exportPlanningPDF(visibleBookings, driver, `Planning — ${periodTitle}`)}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#0E1A30] px-3 py-2 text-xs font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 whitespace-nowrap shrink-0 cursor-pointer"
          >
            <FileDown className="h-3.5 w-3.5" />
            PDF
          </button>

          <button
            type="button"
            onClick={() => downloadICS(visibleBookings, `vtc-planning-${selectedDate}.ics`)}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#0E1A30] px-3 py-2 text-xs font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 whitespace-nowrap shrink-0 cursor-pointer"
          >
            .ICS
          </button>

          <button
            type="button"
            onClick={() => onNewBooking(selectedDate)}
            className="inline-flex items-center gap-1.5 rounded-lg bg-[#0B1938] dark:bg-sky-600 px-3.5 py-2 text-xs font-medium text-white hover:bg-[#132957] dark:hover:bg-sky-500 whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Plus className="h-3.5 w-3.5" />
            Réserver
          </button>
        </div>
      </div>

      {/* Color Legend */}
      <div className="flex items-center gap-x-4 gap-y-1.5 flex-wrap text-xs text-slate-600 dark:text-slate-400">
        {Object.values(SERVICE_TYPES).map((s) => (
          <span key={s.id} className="inline-flex items-center gap-1.5">
            <span className={`h-2 w-2 rounded-full ${s.dotClass}`} />
            {s.shortLabel}
          </span>
        ))}
        <span className="inline-flex items-center gap-1.5 ml-auto text-emerald-700 dark:text-emerald-400">
          <span className="h-2 w-2 rounded-sm bg-emerald-400/50 border border-emerald-500" />
          Libre
        </span>
        <span className="inline-flex items-center gap-1.5 text-slate-500 dark:text-slate-400">
          <span className="h-2 w-2 rounded-sm bg-slate-300 dark:bg-slate-600" />
          Indisponible
        </span>
      </div>

      {/* DAY VIEW */}
      {mode === 'day' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
          <div className="lg:col-span-8 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0E1A30] overflow-hidden">
            <div className="divide-y divide-slate-100 dark:divide-slate-800/70">
              {HOURS.map((hour) => {
                const hh = String(hour).padStart(2, '0');
                const hourBookings = dayBookings.filter(
                  (b) => parseInt(b.pickupTime.split(':')[0], 10) === hour
                );
                const hourSlots = daySlots.filter((s) => {
                  const startH = Math.floor(timeToMinutes(s.startTime) / 60);
                  const endH = Math.ceil(timeToMinutes(s.endTime) / 60);
                  return hour >= startH && hour < endH;
                });

                const isFree = hourSlots.some((s) => s.type === 'free');
                const isUnavailable = hourSlots.some((s) => s.type === 'unavailable');

                return (
                  <div
                    key={hour}
                    className={`flex min-h-[60px] ${
                      isUnavailable
                        ? 'bg-slate-100/80 dark:bg-slate-900/70'
                        : isFree
                        ? 'bg-emerald-50/40 dark:bg-emerald-950/20'
                        : ''
                    }`}
                  >
                    <div className="w-16 shrink-0 border-r border-slate-100 dark:border-slate-800/70 px-3 py-2 font-mono text-xs text-slate-400 tabular-nums">
                      {hh}:00
                    </div>
                    <div className="flex-1 p-1.5 space-y-1.5">
                      {hourBookings.length === 0 ? (
                        <button
                          type="button"
                          onClick={() => onNewBooking(selectedDate, `${hh}:00`)}
                          className="w-full h-full min-h-[44px] flex items-center justify-between px-2 rounded-lg text-left text-xs text-transparent hover:text-slate-400 hover:bg-slate-50 dark:hover:bg-slate-800/40 transition-colors cursor-pointer"
                        >
                          <span>
                            {isUnavailable
                              ? 'Période indisponible'
                              : isFree
                              ? 'Créneau libre — cliquer pour réserver'
                              : '+ Ajouter à ' + hh + ':00'}
                          </span>
                        </button>
                      ) : (
                        hourBookings.map((b) => {
                          const service = SERVICE_TYPES[b.serviceType];
                          const conflicts = conflictsMap.get(b.id) || [];
                          return (
                            <button
                              key={b.id}
                              type="button"
                              onClick={() => onSelectBooking(b)}
                              className={`w-full rounded-lg border px-3 py-2 text-left transition-colors hover:brightness-95 cursor-pointer ${service.bgClass} ${service.borderClass} ${
                                b.status === BookingStatus.CANCELLED ? 'opacity-55 line-through' : ''
                              }`}
                            >
                              <div className="flex items-center justify-between gap-2">
                                <span className={`text-xs font-semibold ${service.textClass} truncate`}>
                                  <span className="font-mono tabular-nums">
                                    {b.pickupTime}–{getBookingEndTime(b)}
                                  </span>{' '}
                                  · {b.clientName}
                                </span>
                                <span className="flex items-center gap-1.5 shrink-0">
                                  {conflicts.length > 0 && (
                                    <AlertTriangle className="h-3.5 w-3.5 text-rose-600 dark:text-rose-400" />
                                  )}
                                  <span className={`font-mono text-xs font-semibold tabular-nums ${service.textClass}`}>
                                    {formatCurrency(b.price)}
                                  </span>
                                </span>
                              </div>
                              <p className="mt-0.5 text-[11px] text-slate-600 dark:text-slate-300 truncate">
                                {b.pickupAddress} → {b.destination}
                              </p>
                            </button>
                          );
                        })
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Right sidebar: day availabilities & buffer recap */}
          <div className="lg:col-span-4 space-y-4">
            <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0E1A30] p-4">
              <div className="flex items-center justify-between">
                <h2 className="font-display text-sm font-semibold text-slate-900 dark:text-white">
                  Créneaux de disponibilité
                </h2>
                <button
                  type="button"
                  onClick={() => onAddAvailability(selectedDate)}
                  className="text-xs font-medium text-sky-700 dark:text-sky-400 hover:underline cursor-pointer"
                >
                  + Ajouter
                </button>
              </div>
              {daySlots.length === 0 ? (
                <p className="mt-3 text-xs text-slate-500 dark:text-slate-400">
                  Aucun créneau défini ce jour.
                </p>
              ) : (
                <ul className="mt-3 space-y-2">
                  {daySlots.map((slot) => (
                    <li
                      key={slot.id}
                      className="flex items-center justify-between gap-2 rounded-lg border border-slate-200 dark:border-slate-700 px-3 py-2 text-xs"
                    >
                      <div className="min-w-0">
                        <p className="font-medium text-slate-800 dark:text-slate-100 truncate">
                          {slot.label || (slot.type === 'free' ? 'Période libre' : 'Indisponible')}
                        </p>
                        <p className="font-mono text-[11px] text-slate-500 tabular-nums">
                          {slot.startTime} – {slot.endTime} · {slot.type === 'free' ? 'Libre' : 'Indisponible'}
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() => onDeleteAvailability(slot.id)}
                        className="rounded p-1 text-slate-400 hover:text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/50 cursor-pointer"
                        aria-label="Supprimer le créneau"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </li>
                  ))}
                </ul>
              )}
            </div>

            <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0E1A30] p-4">
              <h2 className="font-display text-sm font-semibold text-slate-900 dark:text-white">
                Enchaînement des courses
              </h2>
              {dayBookings.filter((b) => b.status !== BookingStatus.CANCELLED).length < 2 ? (
                <p className="mt-2 text-xs text-slate-500 dark:text-slate-400">
                  Au moins 2 courses actives sont nécessaires pour afficher les temps de battement.
                </p>
              ) : (
                <ul className="mt-3 space-y-2 text-xs">
                  {dayBookings
                    .filter((b) => b.status !== BookingStatus.CANCELLED)
                    .map((b, idx, arr) => {
                      if (idx === 0) return null;
                      const prev = arr[idx - 1];
                      const gap =
                        timeToMinutes(b.pickupTime) -
                        (timeToMinutes(prev.pickupTime) + prev.durationMinutes);
                      const isBad = gap < 0;
                      const isTight = !isBad && gap < prev.bufferMinutes;
                      return (
                        <li
                          key={b.id}
                          className="flex items-start gap-2 rounded-lg bg-slate-50 dark:bg-slate-900/50 px-3 py-2"
                        >
                          <Clock
                            className={`h-3.5 w-3.5 mt-0.5 shrink-0 ${
                              isBad ? 'text-rose-500' : isTight ? 'text-amber-500' : 'text-emerald-500'
                            }`}
                          />
                          <div className="leading-snug">
                            <p className="font-medium text-slate-800 dark:text-slate-200">
                              {prev.clientName} → {b.clientName}
                            </p>
                            <p
                              className={`tabular-nums ${
                                isBad
                                  ? 'text-rose-600 dark:text-rose-400 font-semibold'
                                  : isTight
                                  ? 'text-amber-700 dark:text-amber-400 font-medium'
                                  : 'text-slate-500 dark:text-slate-400'
                              }`}
                            >
                              {isBad
                                ? `Chevauchement de ${Math.abs(gap)} min`
                                : `${formatDuration(gap)} de battement (min. ${prev.bufferMinutes} min)`}
                            </p>
                          </div>
                        </li>
                      );
                    })}
                </ul>
              )}
            </div>
          </div>
        </div>
      )}

      {/* WEEK VIEW */}
      {mode === 'week' && (
        <div className="grid grid-cols-1 md:grid-cols-7 gap-3">
          {weekDates.map((iso) => {
            const d = parseISODate(iso);
            const isToday = iso === todayISO;
            const isSelected = iso === selectedDate;
            const list = sortBookings(bookings.filter((b) => b.date === iso));
            const slots = availabilities.filter((s) => s.date === iso);
            const dayTotal = list
              .filter((b) => b.status !== BookingStatus.CANCELLED)
              .reduce((sum, b) => sum + b.price, 0);

            return (
              <div
                key={iso}
                className={`flex flex-col rounded-xl border bg-white dark:bg-[#0E1A30] overflow-hidden min-h-[220px] ${
                  isToday
                    ? 'border-sky-500 dark:border-sky-500'
                    : isSelected
                    ? 'border-slate-400 dark:border-slate-600'
                    : 'border-slate-200 dark:border-slate-800'
                }`}
              >
                <button
                  type="button"
                  onClick={() => {
                    onChangeDate(iso);
                    setMode('day');
                  }}
                  className={`flex items-center justify-between px-3 py-2.5 border-b border-slate-100 dark:border-slate-800 text-left cursor-pointer hover:bg-slate-50 dark:hover:bg-slate-800/40 ${
                    isToday ? 'bg-sky-50/70 dark:bg-sky-950/30' : ''
                  }`}
                >
                  <div>
                    <p className="text-[11px] font-medium text-slate-500 dark:text-slate-400">
                      {DAYS_FR_SHORT[d.getDay()]}
                    </p>
                    <p
                      className={`font-display text-lg font-bold leading-tight tabular-nums ${
                        isToday ? 'text-sky-700 dark:text-sky-400' : 'text-slate-900 dark:text-white'
                      }`}
                    >
                      {d.getDate()}
                    </p>
                  </div>
                  {dayTotal > 0 && (
                    <span className="font-mono text-[11px] font-medium text-slate-600 dark:text-slate-300 tabular-nums">
                      {formatCurrency(dayTotal)}
                    </span>
                  )}
                </button>

                <div className="flex-1 p-2 space-y-1.5">
                  {slots.map((slot) => (
                    <div
                      key={slot.id}
                      className={`rounded-md px-2 py-1 text-[10px] font-medium truncate ${
                        slot.type === 'free'
                          ? 'bg-emerald-50 text-emerald-700 dark:bg-emerald-950/40 dark:text-emerald-300'
                          : 'bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-300'
                      }`}
                    >
                      {slot.startTime}–{slot.endTime} · {slot.label || (slot.type === 'free' ? 'Libre' : 'Indispo.')}
                    </div>
                  ))}

                  {list.map((b) => {
                    const service = SERVICE_TYPES[b.serviceType];
                    const conflicts = conflictsMap.get(b.id) || [];
                    return (
                      <button
                        key={b.id}
                        type="button"
                        onClick={() => onSelectBooking(b)}
                        className={`w-full rounded-lg border px-2 py-1.5 text-left transition-colors hover:brightness-95 cursor-pointer ${service.bgClass} ${service.borderClass} ${
                          b.status === BookingStatus.CANCELLED ? 'opacity-50 line-through' : ''
                        }`}
                      >
                        <div className="flex items-center justify-between gap-1">
                          <span className={`font-mono text-[11px] font-semibold tabular-nums ${service.textClass}`}>
                            {b.pickupTime}
                          </span>
                          {conflicts.length > 0 && (
                            <AlertTriangle className="h-3 w-3 text-rose-600 dark:text-rose-400 shrink-0" />
                          )}
                        </div>
                        <p className="text-[11px] font-medium text-slate-900 dark:text-slate-100 truncate">
                          {b.clientName}
                        </p>
                        <p className="text-[10px] text-slate-500 dark:text-slate-400 truncate">
                          {service.shortLabel} · {formatCurrency(b.price)}
                        </p>
                      </button>
                    );
                  })}

                  <button
                    type="button"
                    onClick={() => onNewBooking(iso)}
                    className="w-full rounded-lg border border-dashed border-slate-200 dark:border-slate-700 py-1.5 text-[11px] text-slate-400 hover:text-slate-700 hover:border-slate-300 dark:hover:text-slate-200 transition-colors cursor-pointer"
                  >
                    + Ajouter
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* MONTH VIEW */}
      {mode === 'month' && (
        <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0E1A30] overflow-hidden">
          <div className="grid grid-cols-7 border-b border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900/50">
            {WEEKDAY_HEADERS_LUN.map((h) => (
              <div
                key={h}
                className="px-2 py-2.5 text-center text-xs font-semibold text-slate-600 dark:text-slate-300"
              >
                {h}
              </div>
            ))}
          </div>

          <div className="grid grid-cols-7 divide-x divide-y divide-slate-100 dark:divide-slate-800/80">
            {monthGrid.map(({date, inCurrentMonth}) => {
              const d = parseISODate(date);
              const isToday = date === todayISO;
              const list = sortBookings(bookings.filter((b) => b.date === date));
              const hasConflict = list.some((b) => (conflictsMap.get(b.id) || []).length > 0);

              return (
                <div
                  key={date}
                  className={`min-h-[88px] sm:min-h-[112px] p-1.5 sm:p-2 flex flex-col ${
                    inCurrentMonth
                      ? 'bg-white dark:bg-[#0E1A30]'
                      : 'bg-slate-50/60 dark:bg-slate-950/40 text-slate-400'
                  }`}
                >
                  <div className="flex items-center justify-between gap-1">
                    <button
                      type="button"
                      onClick={() => {
                        onChangeDate(date);
                        setMode('day');
                      }}
                      className={`inline-flex h-6 w-6 items-center justify-center rounded-full text-xs font-semibold tabular-nums cursor-pointer ${
                        isToday
                          ? 'bg-[#0B1938] text-white dark:bg-sky-500'
                          : 'hover:bg-slate-100 dark:hover:bg-slate-800'
                      }`}
                    >
                      {d.getDate()}
                    </button>
                    {hasConflict && (
                      <AlertTriangle className="h-3.5 w-3.5 text-rose-500 shrink-0" />
                    )}
                  </div>

                  <div className="mt-1 space-y-1 flex-1">
                    {list.slice(0, 3).map((b) => {
                      const service = SERVICE_TYPES[b.serviceType];
                      return (
                        <button
                          key={b.id}
                          type="button"
                          onClick={() => onSelectBooking(b)}
                          className={`w-full rounded px-1.5 py-0.5 text-left text-[10px] font-medium truncate cursor-pointer ${service.bgClass} ${service.textClass} ${
                            b.status === BookingStatus.CANCELLED ? 'opacity-50 line-through' : ''
                          }`}
                        >
                          <span className="font-mono tabular-nums">{b.pickupTime}</span>{' '}
                          <span className="hidden sm:inline">{b.clientName}</span>
                        </button>
                      );
                    })}
                    {list.length > 3 && (
                      <button
                        type="button"
                        onClick={() => {
                          onChangeDate(date);
                          setMode('day');
                        }}
                        className="text-[10px] font-medium text-sky-700 dark:text-sky-400 px-1 cursor-pointer"
                      >
                        +{list.length - 3} autre{list.length - 3 > 1 ? 's' : ''}
                      </button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}
