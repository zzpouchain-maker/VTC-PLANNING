import {
  AlertTriangle,
  ArrowRight,
  CalendarPlus,
  CheckCircle2,
  Clock,
  FileDown,
  MapPin,
  Phone,
  Plus,
} from 'lucide-react';
import {useMemo} from 'react';
import {
  AvailabilitySlot,
  Booking,
  BookingConflict,
  BookingStatus,
  DriverProfile,
  ServiceType,
  ViewId,
} from '../types';
import {BOOKING_STATUSES, DAYS_FR_SHORT, SERVICE_TYPES} from '../lib/constants';
import {
  formatCountdown,
  formatCurrency,
  formatDateLongFR,
  formatDuration,
  getBookingEndTime,
  getMinutesUntil,
  getWeekDatesISO,
  parseISODate,
  sortBookings,
  timeToMinutes,
  toISODate,
} from '../lib/dateUtils';
import {exportPlanningPDF} from '../lib/exports';
import {QUICK_SERVICE_CARDS, SERVICE_TYPE_IMAGES, VTC_MEDIA} from '../lib/media';
import {SafeImage} from './SafeImage';

interface DashboardViewProps {
  bookings: Booking[];
  availabilities: AvailabilitySlot[];
  conflictsMap: Map<string, BookingConflict[]>;
  driver: DriverProfile;
  now: Date;
  onSelectBooking: (booking: Booking) => void;
  onNewBooking: (prefillDate?: string, prefillTime?: string, prefillService?: ServiceType) => void;
  onQuickStatus: (bookingId: string, status: BookingStatus) => void;
  onNavigate: (view: ViewId) => void;
  onAddAvailability: (date: string) => void;
}

const TIMELINE_START = 6 * 60; // 06:00
const TIMELINE_END = 23 * 60; // 23:00
const TIMELINE_SPAN = TIMELINE_END - TIMELINE_START;

export function DashboardView({
  bookings,
  availabilities,
  conflictsMap,
  driver,
  now,
  onSelectBooking,
  onNewBooking,
  onQuickStatus,
  onNavigate,
  onAddAvailability,
}: DashboardViewProps) {
  const todayISO = toISODate(now);
  const todayBookings = sortBookings(bookings.filter((b) => b.date === todayISO));
  const todayActive = todayBookings.filter((b) => b.status !== BookingStatus.CANCELLED);
  const todayCompleted = todayBookings.filter((b) => b.status === BookingStatus.COMPLETED);
  const todayRevenueExpected = todayActive.reduce((s, b) => s + (b.price || 0), 0);
  const todayRevenueDone = todayCompleted.reduce((s, b) => s + (b.price || 0), 0);

  const todayAvailabilities = availabilities
    .filter((a) => a.date === todayISO)
    .sort((a, b) => timeToMinutes(a.startTime) - timeToMinutes(b.startTime));

  const upcomingAll = sortBookings(
    bookings.filter(
      (b) =>
        (b.status === BookingStatus.UPCOMING || b.status === BookingStatus.CONFIRMED) &&
        getMinutesUntil(b, now) >= -30
    )
  );
  const nextBooking = upcomingAll[0] || null;
  const nextMinutes = nextBooking ? getMinutesUntil(nextBooking, now) : null;

  const conflictAlerts: {booking: Booking; conflicts: BookingConflict[]}[] = [];
  for (const b of bookings) {
    if (b.status === BookingStatus.CANCELLED || b.date < todayISO) continue;
    const list = conflictsMap.get(b.id);
    if (list && list.length > 0) {
      conflictAlerts.push({booking: b, conflicts: list});
    }
  }
  const hasOverlap = conflictAlerts.some((c) => c.conflicts.some((item) => item.kind === 'overlap'));

  // Weekly revenue mini chart data (Mon-Sun)
  const weekStats = useMemo(() => {
    const dates = getWeekDatesISO(todayISO);
    return dates.map((iso) => {
      const d = parseISODate(iso);
      const dayList = bookings.filter(
        (b) => b.date === iso && b.status !== BookingStatus.CANCELLED
      );
      const revenue = dayList.reduce((s, b) => s + (b.price || 0), 0);
      return {
        iso,
        label: DAYS_FR_SHORT[d.getDay()],
        dayNum: d.getDate(),
        count: dayList.length,
        revenue,
        isToday: iso === todayISO,
      };
    });
  }, [bookings, todayISO]);

  const maxWeekRevenue = Math.max(100, ...weekStats.map((d) => d.revenue));
  const weekTotalRevenue = weekStats.reduce((s, d) => s + d.revenue, 0);
  const weekTotalCount = weekStats.reduce((s, d) => s + d.count, 0);

  // Current time marker on daily ribbon
  const nowMinutes = now.getHours() * 60 + now.getMinutes();
  const nowPct = Math.max(0, Math.min(100, ((nowMinutes - TIMELINE_START) / TIMELINE_SPAN) * 100));
  const showNowMarker = nowMinutes >= TIMELINE_START && nowMinutes <= TIMELINE_END;

  const greetingName = driver.name ? `, ${driver.name.split(' ')[0]}` : '';

  return (
    <div className="space-y-6">
      {/* Photographic Hero Banner */}
      <section className="relative overflow-hidden rounded-2xl border border-slate-200/80 dark:border-slate-800 bg-[#071226] text-white shadow-sm min-h-[200px] sm:min-h-[220px] flex items-end">
        <SafeImage
          src={VTC_MEDIA.heroBanner}
          alt="Berline VTC devant un terminal d'aéroport au crépuscule"
          eager
          className="absolute inset-0 h-full w-full object-cover object-center"
        />
        <div
          className="absolute inset-0 bg-gradient-to-r from-[#050E24]/95 via-[#071530]/80 to-[#071530]/30"
          aria-hidden="true"
        />
        <div
          className="absolute inset-0 bg-gradient-to-t from-[#050E24]/85 via-transparent to-transparent"
          aria-hidden="true"
        />

        <div className="relative z-10 w-full p-5 sm:p-7 flex flex-col md:flex-row md:items-end justify-between gap-5">
          <div className="max-w-xl">
            <p className="text-xs sm:text-sm font-medium text-sky-300 first-letter:uppercase">
              {formatDateLongFR(todayISO)}
            </p>
            <h1 className="font-display mt-1 text-2xl sm:text-3xl font-bold tracking-tight text-white">
              Bonjour{greetingName}
            </h1>
            <p className="mt-1.5 text-sm text-slate-200 leading-relaxed">
              {todayActive.length === 0
                ? 'Aucune course planifiée aujourd’hui — profitez-en pour organiser vos disponibilités.'
                : `${todayActive.length} course${todayActive.length > 1 ? 's' : ''} au programme · ${formatCurrency(todayRevenueExpected)} prévus sur la journée.`}
            </p>
          </div>

          <div className="flex items-center gap-2.5 flex-wrap shrink-0">
            <button
              type="button"
              onClick={() =>
                exportPlanningPDF(
                  todayBookings,
                  driver,
                  `Feuille de route — ${formatDateLongFR(todayISO)}`
                )
              }
              className="inline-flex items-center gap-2 rounded-lg bg-white/15 backdrop-blur-md border border-white/20 px-3.5 py-2.5 text-sm font-medium text-white hover:bg-white/25 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <FileDown className="h-4 w-4" />
              PDF du jour
            </button>
            <button
              type="button"
              onClick={() => onNewBooking(todayISO)}
              className="inline-flex items-center gap-2 rounded-lg bg-sky-500 px-4 py-2.5 text-sm font-semibold text-white hover:bg-sky-400 transition-colors whitespace-nowrap shrink-0 cursor-pointer shadow-sm"
            >
              <Plus className="h-4 w-4" />
              Nouvelle course
            </button>
          </div>
        </div>
      </section>

      {/* Overlap / Tight buffer alert banner */}
      {conflictAlerts.length > 0 && (
        <div
          className={`flex flex-col sm:flex-row sm:items-center justify-between gap-3 rounded-xl border p-4 ${
            hasOverlap
              ? 'border-rose-200 dark:border-rose-900 bg-rose-50/90 dark:bg-rose-950/40 text-rose-900 dark:text-rose-100'
              : 'border-amber-200 dark:border-amber-900 bg-amber-50/90 dark:bg-amber-950/40 text-amber-900 dark:text-amber-100'
          }`}
        >
          <div className="flex items-start gap-3">
            <AlertTriangle className="h-5 w-5 shrink-0 mt-0.5" />
            <div>
              <p className="text-sm font-semibold">
                {hasOverlap
                  ? 'Chevauchement horaire détecté dans votre planning'
                  : 'Temps de battement court entre deux courses'}
              </p>
              <p className="text-xs opacity-90 mt-0.5">
                {conflictAlerts.length} réservation(s) à vérifier — ouvrez le calendrier pour ajuster l’horaire ou le battement.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => onNavigate('calendar')}
            className="inline-flex items-center gap-1.5 text-xs font-semibold underline underline-offset-4 whitespace-nowrap shrink-0 cursor-pointer"
          >
            Vérifier dans le calendrier
            <ArrowRight className="h-3.5 w-3.5" />
          </button>
        </div>
      )}

      {/* KPI summary row */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
        <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0E1A30] p-4">
          <p className="text-xs font-medium text-slate-500 dark:text-slate-400">Courses du jour</p>
          <p className="mt-2 font-display text-2xl sm:text-3xl font-bold text-slate-900 dark:text-white tabular-nums">
            {todayActive.length}
          </p>
          <p className="mt-1 text-xs text-slate-500 dark:text-slate-400 tabular-nums">
            {todayCompleted.length} terminée{todayCompleted.length > 1 ? 's' : ''}
          </p>
        </div>

        <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0E1A30] p-4">
          <p className="text-xs font-medium text-slate-500 dark:text-slate-400">CA prévu aujourd’hui</p>
          <p className="mt-2 font-display text-2xl sm:text-3xl font-bold text-slate-900 dark:text-white tabular-nums">
            {formatCurrency(todayRevenueExpected)}
          </p>
          <p className="mt-1 text-xs text-slate-500 dark:text-slate-400 tabular-nums">
            {formatCurrency(todayRevenueDone)} encaissé
          </p>
        </div>

        <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0E1A30] p-4">
          <p className="text-xs font-medium text-slate-500 dark:text-slate-400">Semaine en cours</p>
          <p className="mt-2 font-display text-2xl sm:text-3xl font-bold text-slate-900 dark:text-white tabular-nums">
            {formatCurrency(weekTotalRevenue)}
          </p>
          <p className="mt-1 text-xs text-slate-500 dark:text-slate-400 tabular-nums">
            {weekTotalCount} course{weekTotalCount > 1 ? 's' : ''} prévue{weekTotalCount > 1 ? 's' : ''}
          </p>
        </div>

        <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0E1A30] p-4">
          <p className="text-xs font-medium text-slate-500 dark:text-slate-400">Alertes planning</p>
          <p
            className={`mt-2 font-display text-2xl sm:text-3xl font-bold tabular-nums ${
              conflictAlerts.length > 0
                ? hasOverlap
                  ? 'text-rose-600 dark:text-rose-400'
                  : 'text-amber-600 dark:text-amber-400'
                : 'text-emerald-600 dark:text-emerald-400'
            }`}
          >
            {conflictAlerts.length}
          </p>
          <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
            {conflictAlerts.length === 0 ? 'Aucun conflit horaire' : 'Chevauchement / battement'}
          </p>
        </div>
      </div>

      {/* Visual Day Ribbon (06:00 → 23:00) */}
      <section className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0E1A30] p-5">
        <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
          <div>
            <h2 className="font-display text-sm font-semibold text-slate-900 dark:text-white">
              Frise visuelle de la journée
            </h2>
            <p className="text-[11px] text-slate-500 dark:text-slate-400">
              Cliquez sur un bloc coloré pour ouvrir la fiche réservation
            </p>
          </div>
          <div className="flex items-center gap-3 text-[11px] text-slate-500 dark:text-slate-400">
            <span className="inline-flex items-center gap-1.5">
              <span className="h-2.5 w-2.5 rounded-sm bg-emerald-400/60" /> Libre
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="h-2.5 w-2.5 rounded-sm bg-slate-300 dark:bg-slate-600" /> Indispo
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="h-2.5 w-0.5 bg-rose-500" /> Maintenant
            </span>
          </div>
        </div>

        <div className="relative h-12 rounded-xl bg-slate-100 dark:bg-slate-900 overflow-hidden border border-slate-200/70 dark:border-slate-800">
          {/* Hourly ticks */}
          {[8, 10, 12, 14, 16, 18, 20, 22].map((h) => {
            const left = ((h * 60 - TIMELINE_START) / TIMELINE_SPAN) * 100;
            return (
              <div
                key={h}
                style={{left: `${left}%`}}
                className="absolute top-0 bottom-0 w-px bg-slate-200/80 dark:bg-slate-800"
              />
            );
          })}

          {/* Availability slots */}
          {todayAvailabilities.map((slot) => {
            const s = Math.max(TIMELINE_START, timeToMinutes(slot.startTime));
            const e = Math.min(TIMELINE_END, timeToMinutes(slot.endTime));
            if (e <= s) return null;
            const left = ((s - TIMELINE_START) / TIMELINE_SPAN) * 100;
            const width = ((e - s) / TIMELINE_SPAN) * 100;
            return (
              <div
                key={slot.id}
                style={{left: `${left}%`, width: `${width}%`}}
                title={`${slot.startTime}–${slot.endTime} · ${slot.label || (slot.type === 'free' ? 'Libre' : 'Indisponible')}`}
                className={`absolute top-1.5 bottom-1.5 rounded-md ${
                  slot.type === 'free'
                    ? 'bg-emerald-400/25 border border-emerald-400/60'
                    : 'bg-slate-400/30 border border-slate-400/60'
                }`}
              />
            );
          })}

          {/* Booking blocks */}
          {todayActive.map((b) => {
            const s = Math.max(TIMELINE_START, timeToMinutes(b.pickupTime));
            const e = Math.min(TIMELINE_END, s + (b.durationMinutes || 45));
            if (e <= TIMELINE_START || s >= TIMELINE_END) return null;
            const left = ((s - TIMELINE_START) / TIMELINE_SPAN) * 100;
            const width = Math.max(3, ((e - s) / TIMELINE_SPAN) * 100);
            const service = SERVICE_TYPES[b.serviceType];
            return (
              <button
                key={b.id}
                type="button"
                onClick={() => onSelectBooking(b)}
                style={{left: `${left}%`, width: `${width}%`, backgroundColor: service.hex}}
                title={`${b.pickupTime}–${getBookingEndTime(b)} · ${b.clientName} (${service.label})`}
                className="absolute top-1.5 bottom-1.5 rounded-lg text-white text-[10px] font-semibold px-1.5 truncate shadow-sm hover:brightness-110 transition-all cursor-pointer flex items-center"
              >
                <span className="truncate">{b.pickupTime}</span>
              </button>
            );
          })}

          {/* Live "now" line */}
          {showNowMarker && (
            <div
              style={{left: `${nowPct}%`}}
              className="absolute top-0 bottom-0 w-0.5 bg-rose-500 z-10 pointer-events-none"
            />
          )}
        </div>

        <div className="mt-1.5 flex justify-between font-mono text-[10px] text-slate-400 tabular-nums">
          <span>06:00</span>
          <span>09:00</span>
          <span>12:00</span>
          <span>15:00</span>
          <span>18:00</span>
          <span>21:00</span>
          <span>23:00</span>
        </div>
      </section>

      {/* Main 2-column grid */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left: Today's timeline with photo thumbnails */}
        <section className="lg:col-span-8 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0E1A30] overflow-hidden">
          <div className="flex items-center justify-between gap-4 border-b border-slate-200 dark:border-slate-800 px-5 py-4">
            <div>
              <h2 className="font-display text-base font-semibold text-slate-900 dark:text-white">
                Planning détaillé du jour
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                {todayActive.length} prestation{todayActive.length > 1 ? 's' : ''} active{todayActive.length > 1 ? 's' : ''} avec temps de battement
              </p>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('calendar')}
              className="text-xs font-medium text-sky-700 dark:text-sky-400 hover:underline underline-offset-4 whitespace-nowrap shrink-0 cursor-pointer"
            >
              Ouvrir le calendrier
            </button>
          </div>

          {todayBookings.length === 0 ? (
            <div className="p-6">
              <div className="relative overflow-hidden rounded-xl border border-slate-200 dark:border-slate-800 min-h-[180px] flex items-center justify-center text-center p-6">
                <SafeImage
                  src={VTC_MEDIA.roadTwilight}
                  alt="Route dégagée au crépuscule"
                  className="absolute inset-0 h-full w-full object-cover"
                />
                <div className="absolute inset-0 bg-[#050E24]/75" aria-hidden="true" />
                <div className="relative z-10 text-white">
                  <p className="text-base font-semibold">Aucune course prévue aujourd’hui</p>
                  <p className="mt-1 text-xs text-slate-200">
                    Ajoutez une réservation ou marquez vos disponibilités pour organiser votre journée.
                  </p>
                  <button
                    type="button"
                    onClick={() => onNewBooking(todayISO)}
                    className="mt-4 inline-flex items-center gap-2 rounded-lg bg-sky-500 px-4 py-2 text-sm font-medium text-white hover:bg-sky-400 cursor-pointer"
                  >
                    <Plus className="h-4 w-4" />
                    Ajouter une réservation
                  </button>
                </div>
              </div>
            </div>
          ) : (
            <div className="divide-y divide-slate-100 dark:divide-slate-800/80">
              {todayBookings.map((booking, idx) => {
                const service = SERVICE_TYPES[booking.serviceType];
                const status = BOOKING_STATUSES[booking.status];
                const endTime = getBookingEndTime(booking);
                const conflicts = conflictsMap.get(booking.id) || [];
                const prevActive = idx > 0 ? todayBookings[idx - 1] : null;
                let gapFromPrev: number | null = null;
                if (
                  prevActive &&
                  prevActive.status !== BookingStatus.CANCELLED &&
                  booking.status !== BookingStatus.CANCELLED
                ) {
                  gapFromPrev =
                    timeToMinutes(booking.pickupTime) -
                    (timeToMinutes(prevActive.pickupTime) + prevActive.durationMinutes);
                }

                return (
                  <div key={booking.id}>
                    {gapFromPrev !== null && (
                      <div className="flex items-center gap-2 bg-slate-50/70 dark:bg-slate-900/40 px-5 py-1.5 text-[11px] font-medium">
                        <Clock className="h-3 w-3 text-slate-400" />
                        {gapFromPrev < 0 ? (
                          <span className="text-rose-600 dark:text-rose-400 tabular-nums">
                            Chevauchement de {Math.abs(gapFromPrev)} min avec {prevActive?.clientName}
                          </span>
                        ) : gapFromPrev < (prevActive?.bufferMinutes ?? 15) ? (
                          <span className="text-amber-700 dark:text-amber-400 tabular-nums">
                            Battement court : {gapFromPrev} min (souhaité {prevActive?.bufferMinutes ?? 15} min)
                          </span>
                        ) : (
                          <span className="text-slate-500 dark:text-slate-400 tabular-nums">
                            Battement disponible : {formatDuration(gapFromPrev)}
                          </span>
                        )}
                      </div>
                    )}

                    <div
                      role="button"
                      tabIndex={0}
                      onClick={() => onSelectBooking(booking)}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter' || e.key === ' ') {
                          e.preventDefault();
                          onSelectBooking(booking);
                        }
                      }}
                      className={`group flex flex-col sm:flex-row sm:items-center gap-3 sm:gap-4 px-5 py-4 hover:bg-slate-50 dark:hover:bg-slate-800/40 transition-colors cursor-pointer ${
                        booking.status === BookingStatus.CANCELLED ? 'opacity-60' : ''
                      }`}
                    >
                      {/* Photo thumbnail */}
                      <div className="hidden sm:block h-14 w-20 rounded-lg overflow-hidden shrink-0 border border-slate-200/70 dark:border-slate-700">
                        <SafeImage
                          src={SERVICE_TYPE_IMAGES[booking.serviceType]}
                          alt={service.label}
                          fallbackLabel={service.shortLabel}
                          className="h-full w-full object-cover group-hover:scale-105 transition-transform duration-300"
                        />
                      </div>

                      {/* Time column */}
                      <div className="sm:w-24 shrink-0">
                        <div className="font-mono text-sm font-semibold text-slate-900 dark:text-white tabular-nums">
                          {booking.pickupTime}
                        </div>
                        <div className="text-[11px] font-mono text-slate-500 dark:text-slate-400 tabular-nums">
                          → {endTime}
                        </div>
                      </div>

                      {/* Main info */}
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-2 flex-wrap">
                          <span
                            className={`h-2.5 w-2.5 rounded-full shrink-0 ${service.dotClass}`}
                            title={service.label}
                          />
                          <span className="font-semibold text-sm text-slate-900 dark:text-white truncate">
                            {booking.clientName}
                          </span>
                          <span className="text-slate-300 dark:text-slate-600" aria-hidden="true">·</span>
                          <span className={`text-xs font-medium ${service.textClass}`}>
                            {service.shortLabel}
                          </span>
                          <span className="text-slate-300 dark:text-slate-600" aria-hidden="true">·</span>
                          <span className={`text-xs font-medium ${status.textClass}`}>
                            {status.label}
                          </span>
                          {conflicts.length > 0 && (
                            <AlertTriangle
                              className={`h-3.5 w-3.5 shrink-0 ${
                                conflicts.some((c) => c.kind === 'overlap')
                                  ? 'text-rose-600 dark:text-rose-400'
                                  : 'text-amber-600 dark:text-amber-400'
                              }`}
                            />
                          )}
                        </div>
                        <div className="mt-1 flex items-center gap-1.5 text-xs text-slate-600 dark:text-slate-300 truncate">
                          <MapPin className="h-3.5 w-3.5 text-slate-400 shrink-0" />
                          <span className="truncate">{booking.pickupAddress}</span>
                          <ArrowRight className="h-3 w-3 text-slate-400 shrink-0" />
                          <span className="truncate">{booking.destination}</span>
                        </div>
                      </div>

                      {/* Price & quick action */}
                      <div className="flex items-center justify-between sm:justify-end gap-3 shrink-0">
                        <span className="font-mono text-sm font-semibold text-slate-900 dark:text-white tabular-nums">
                          {formatCurrency(booking.price)}
                        </span>
                        {booking.status !== BookingStatus.COMPLETED && booking.status !== BookingStatus.CANCELLED && (
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              onQuickStatus(booking.id, BookingStatus.COMPLETED);
                            }}
                            title="Marquer comme terminé"
                            className="inline-flex items-center gap-1 rounded-lg border border-slate-200 dark:border-slate-700 px-2.5 py-1.5 text-xs font-medium text-slate-700 dark:text-slate-200 hover:bg-emerald-50 hover:text-emerald-700 hover:border-emerald-200 dark:hover:bg-emerald-950/60 dark:hover:text-emerald-300 transition-colors whitespace-nowrap cursor-pointer"
                          >
                            <CheckCircle2 className="h-3.5 w-3.5" />
                            Terminer
                          </button>
                        )}
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </section>

        {/* Right column: Photographic Next Ride card + Weekly Chart + Availabilities */}
        <div className="lg:col-span-4 space-y-5">
          {/* Next ride spotlight card with matching photo */}
          <section className="rounded-xl border border-slate-200 dark:border-slate-800 bg-[#0B1938] text-white overflow-hidden">
            <div className="relative h-32">
              <SafeImage
                src={
                  nextBooking
                    ? SERVICE_TYPE_IMAGES[nextBooking.serviceType]
                    : VTC_MEDIA.roadTwilight
                }
                alt={nextBooking ? SERVICE_TYPES[nextBooking.serviceType].label : 'Prochaine course'}
                className="absolute inset-0 h-full w-full object-cover"
              />
              <div
                className="absolute inset-0 bg-gradient-to-t from-[#0B1938] via-[#0B1938]/55 to-transparent"
                aria-hidden="true"
              />
              <div className="relative z-10 flex items-center justify-between p-4">
                <p className="text-xs font-semibold text-white drop-shadow">Prochaine course</p>
                {nextMinutes !== null && (
                  <span className="font-mono text-xs font-semibold text-cyan-200 bg-[#050E24]/70 px-2 py-0.5 rounded-md tabular-nums">
                    {formatCountdown(nextMinutes)}
                  </span>
                )}
              </div>
            </div>

            <div className="p-5 pt-2">
              {nextBooking ? (
                <div>
                  <div className="flex items-baseline justify-between gap-2">
                    <p className="font-display text-2xl font-bold tabular-nums">
                      {nextBooking.pickupTime}
                    </p>
                    <p className="font-mono text-sm font-medium text-sky-200 tabular-nums">
                      {formatCurrency(nextBooking.price)}
                    </p>
                  </div>
                  <p className="mt-1 text-base font-semibold text-white">
                    {nextBooking.clientName}
                  </p>
                  <p className="text-xs text-slate-300">
                    {SERVICE_TYPES[nextBooking.serviceType].label} ·{' '}
                    {nextBooking.date === todayISO ? "Aujourd'hui" : nextBooking.date}
                  </p>

                  <div className="mt-4 space-y-2 border-t border-white/10 pt-3 text-xs text-slate-200">
                    <div className="flex items-start gap-2">
                      <span className="text-slate-400 shrink-0 w-12">Départ</span>
                      <span className="leading-snug">{nextBooking.pickupAddress}</span>
                    </div>
                    <div className="flex items-start gap-2">
                      <span className="text-slate-400 shrink-0 w-12">Arrivée</span>
                      <span className="leading-snug">{nextBooking.destination}</span>
                    </div>
                  </div>

                  <div className="mt-4 flex items-center gap-2">
                    {nextBooking.clientPhone && (
                      <a
                        href={`tel:${nextBooking.clientPhone.replace(/\s+/g, '')}`}
                        className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-lg bg-white/10 px-3 py-2 text-xs font-medium text-white hover:bg-white/20 transition-colors"
                      >
                        <Phone className="h-3.5 w-3.5" />
                        Appeler
                      </a>
                    )}
                    <button
                      type="button"
                      onClick={() => onSelectBooking(nextBooking)}
                      className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-lg bg-sky-500 px-3 py-2 text-xs font-semibold text-white hover:bg-sky-400 transition-colors cursor-pointer"
                    >
                      Ouvrir la fiche
                    </button>
                  </div>
                </div>
              ) : (
                <div>
                  <p className="text-sm text-slate-200">
                    Aucune course à venir pour le moment.
                  </p>
                  <button
                    type="button"
                    onClick={() => onNewBooking(todayISO)}
                    className="mt-3 inline-flex items-center gap-1.5 rounded-lg bg-sky-500 px-3.5 py-2 text-xs font-semibold text-white hover:bg-sky-400 transition-colors cursor-pointer"
                  >
                    <Plus className="h-3.5 w-3.5" />
                    Planifier une course
                  </button>
                </div>
              )}
            </div>
          </section>

          {/* Weekly Revenue Bar Chart */}
          <section className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0E1A30] p-5">
            <div className="flex items-baseline justify-between gap-2 mb-4">
              <div>
                <h2 className="font-display text-sm font-semibold text-slate-900 dark:text-white">
                  Activité de la semaine
                </h2>
                <p className="text-[11px] text-slate-500 dark:text-slate-400 tabular-nums">
                  {weekTotalCount} courses · {formatCurrency(weekTotalRevenue)}
                </p>
              </div>
              <button
                type="button"
                onClick={() => onNavigate('calendar')}
                className="text-xs font-medium text-sky-700 dark:text-sky-400 hover:underline cursor-pointer"
              >
                Semaine
              </button>
            </div>

            <div className="grid grid-cols-7 gap-2 items-end h-28 pt-2">
              {weekStats.map((day) => {
                const pct = day.revenue > 0 ? Math.max(12, Math.round((day.revenue / maxWeekRevenue) * 100)) : 4;
                return (
                  <div
                    key={day.iso}
                    className="flex flex-col items-center justify-end h-full gap-1.5"
                    title={`${day.label} ${day.dayNum} : ${day.count} course(s) · ${formatCurrency(day.revenue)}`}
                  >
                    <span className="font-mono text-[10px] text-slate-500 dark:text-slate-400 tabular-nums leading-none">
                      {day.revenue > 0 ? `${Math.round(day.revenue)}€` : ''}
                    </span>
                    <div className="w-full flex-1 flex items-end justify-center">
                      <div
                        style={{height: `${pct}%`}}
                        className={`w-full max-w-[26px] rounded-t-md transition-all ${
                          day.isToday
                            ? 'bg-sky-500'
                            : day.revenue > 0
                            ? 'bg-[#0B1938]/85 dark:bg-sky-400/50'
                            : 'bg-slate-200 dark:bg-slate-800'
                        }`}
                      />
                    </div>
                    <span
                      className={`text-[11px] leading-none ${
                        day.isToday
                          ? 'font-bold text-sky-600 dark:text-sky-400'
                          : 'text-slate-500 dark:text-slate-400'
                      }`}
                    >
                      {day.label}
                    </span>
                  </div>
                );
              })}
            </div>
          </section>

          {/* Today's availability slots */}
          <section className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0E1A30] p-5">
            <div className="flex items-center justify-between gap-2">
              <h2 className="font-display text-sm font-semibold text-slate-900 dark:text-white">
                Disponibilités du jour
              </h2>
              <button
                type="button"
                onClick={() => onAddAvailability(todayISO)}
                className="inline-flex items-center gap-1 text-xs font-medium text-sky-700 dark:text-sky-400 hover:underline underline-offset-4 cursor-pointer"
              >
                <CalendarPlus className="h-3.5 w-3.5" />
                Ajouter
              </button>
            </div>

            {todayAvailabilities.length === 0 ? (
              <p className="mt-3 text-xs text-slate-500 dark:text-slate-400 leading-relaxed">
                Aucun créneau spécifique indiqué aujourd’hui. Ajoutez vos périodes libres ou indisponibilités (pause, entretien).
              </p>
            ) : (
              <ul className="mt-3 divide-y divide-slate-100 dark:divide-slate-800/80">
                {todayAvailabilities.map((slot) => (
                  <li key={slot.id} className="flex items-center justify-between gap-3 py-2.5 text-xs">
                    <div className="flex items-center gap-2 min-w-0">
                      <span
                        className={`h-2 w-2 rounded-full shrink-0 ${
                          slot.type === 'free' ? 'bg-emerald-500' : 'bg-slate-400'
                        }`}
                      />
                      <span className="truncate font-medium text-slate-800 dark:text-slate-200">
                        {slot.label || (slot.type === 'free' ? 'Période libre' : 'Indisponible')}
                      </span>
                    </div>
                    <span className="font-mono text-slate-500 dark:text-slate-400 tabular-nums shrink-0">
                      {slot.startTime}–{slot.endTime}
                    </span>
                  </li>
                ))}
              </ul>
            )}
          </section>
        </div>
      </div>

      {/* Visual Quick-Book Service Cards */}
      <section className="space-y-3">
        <div className="flex items-baseline justify-between gap-2">
          <h2 className="font-display text-base font-semibold text-slate-900 dark:text-white">
            Création rapide par type de prestation
          </h2>
          <span className="text-xs text-slate-500 dark:text-slate-400">
            Touchez une vignette pour pré-remplir une course
          </span>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3 sm:gap-4">
          {QUICK_SERVICE_CARDS.map((card) => (
            <button
              key={card.serviceType}
              type="button"
              onClick={() => onNewBooking(todayISO, undefined, card.serviceType)}
              className="group relative aspect-[4/3] w-full overflow-hidden rounded-xl border border-slate-200 dark:border-slate-800 text-left cursor-pointer"
            >
              <SafeImage
                src={card.image}
                alt={card.title}
                fallbackLabel={card.title}
                className="absolute inset-0 h-full w-full object-cover group-hover:scale-105 transition-transform duration-300"
              />
              <div
                className="absolute inset-0 bg-gradient-to-t from-[#050E24]/90 via-[#050E24]/35 to-transparent"
                aria-hidden="true"
              />
              <div className="relative z-10 flex h-full flex-col justify-end p-4 text-white">
                <div className="flex items-center gap-1.5">
                  <span
                    className={`h-2 w-2 rounded-full ${SERVICE_TYPES[card.serviceType].dotClass}`}
                  />
                  <span className="font-display text-sm font-bold leading-tight">
                    {card.title}
                  </span>
                </div>
                <p className="mt-0.5 text-[11px] text-slate-200">{card.subtitle}</p>
              </div>
            </button>
          ))}
        </div>
      </section>
    </div>
  );
}
