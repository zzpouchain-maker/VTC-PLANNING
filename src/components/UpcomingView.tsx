import {
  AlertTriangle,
  ArrowRight,
  Calendar,
  CheckCircle2,
  FileDown,
  Plus,
  Search,
} from 'lucide-react';
import {useMemo, useState} from 'react';
import {Booking, BookingConflict, BookingStatus, DriverProfile, ServiceType} from '../types';
import {BOOKING_STATUSES, SERVICE_TYPE_LIST, SERVICE_TYPES} from '../lib/constants';
import {
  formatCurrency,
  formatDateRelativeFR,
  formatDuration,
  getBookingEndTime,
  sortBookings,
  toISODate,
} from '../lib/dateUtils';
import {downloadICS, exportPlanningPDF} from '../lib/exports';
import {SERVICE_TYPE_IMAGES} from '../lib/media';
import {SafeImage} from './SafeImage';

interface UpcomingViewProps {
  bookings: Booking[];
  conflictsMap: Map<string, BookingConflict[]>;
  driver: DriverProfile;
  globalSearch: string;
  onSelectBooking: (booking: Booking) => void;
  onNewBooking: () => void;
  onQuickStatus: (id: string, status: BookingStatus) => void;
}

type PeriodFilter = 'upcoming' | 'all' | 'past';

export function UpcomingView({
  bookings,
  conflictsMap,
  driver,
  globalSearch,
  onSelectBooking,
  onNewBooking,
  onQuickStatus,
}: UpcomingViewProps) {
  const [localSearch, setLocalSearch] = useState('');
  const [period, setPeriod] = useState<PeriodFilter>('upcoming');
  const [statusFilter, setStatusFilter] = useState<string>('all');
  const [typeFilter, setTypeFilter] = useState<string>('all');
  const todayISO = toISODate(new Date());

  const query = (localSearch || globalSearch).trim().toLowerCase();

  const filtered = useMemo(() => {
    const base = bookings.filter((b) => {
      if (period === 'upcoming' && b.date < todayISO) return false;
      if (period === 'past' && b.date >= todayISO) return false;
      if (statusFilter !== 'all' && b.status !== statusFilter) return false;
      if (typeFilter !== 'all' && b.serviceType !== typeFilter) return false;
      if (query) {
        const hay = `${b.clientName} ${b.clientPhone} ${b.pickupAddress} ${b.destination} ${b.notes} ${b.date}`.toLowerCase();
        if (!hay.includes(query)) return false;
      }
      return true;
    });
    const sorted = sortBookings(base);
    return period === 'past' ? sorted.reverse() : sorted;
  }, [bookings, period, statusFilter, typeFilter, query, todayISO]);

  const totalPrice = filtered
    .filter((b) => b.status !== BookingStatus.CANCELLED)
    .reduce((sum, b) => sum + b.price, 0);

  return (
    <div className="space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl font-bold text-slate-900 dark:text-white">
            Liste des courses
          </h1>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5 tabular-nums">
            {filtered.length} prestation{filtered.length > 1 ? 's' : ''} affichée{filtered.length > 1 ? 's' : ''} · Total actif {formatCurrency(totalPrice)}
          </p>
        </div>

        <div className="flex items-center gap-2 flex-wrap">
          <button
            type="button"
            onClick={() => exportPlanningPDF(filtered, driver, 'Liste des réservations')}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#0E1A30] px-3 py-2 text-xs font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 cursor-pointer whitespace-nowrap"
          >
            <FileDown className="h-3.5 w-3.5" />
            Export PDF
          </button>
          <button
            type="button"
            onClick={() => downloadICS(filtered, `vtc-planning-liste.ics`)}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#0E1A30] px-3 py-2 text-xs font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 cursor-pointer whitespace-nowrap"
          >
            <Calendar className="h-3.5 w-3.5" />
            Export .ICS
          </button>
          <button
            type="button"
            onClick={onNewBooking}
            className="inline-flex items-center gap-1.5 rounded-lg bg-[#0B1938] dark:bg-sky-600 px-3.5 py-2 text-xs font-medium text-white hover:bg-[#132957] cursor-pointer whitespace-nowrap"
          >
            <Plus className="h-3.5 w-3.5" />
            Nouvelle course
          </button>
        </div>
      </div>

      {/* Filters */}
      <div className="flex flex-col lg:flex-row gap-3">
        <div className="relative flex-1">
          <Search className="h-4 w-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="search"
            value={localSearch}
            onChange={(e) => setLocalSearch(e.target.value)}
            placeholder="Recherche rapide (client, téléphone, adresse, note, date...)"
            className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#0E1A30] pl-9 pr-3 py-2 text-sm text-slate-900 dark:text-white focus:border-sky-500 focus:outline-none"
          />
        </div>

        <div className="flex items-center gap-2 flex-wrap">
          <div className="inline-flex items-center rounded-lg bg-slate-200/70 dark:bg-slate-800/80 p-1">
            {(
              [
                {id: 'upcoming', label: 'À venir'},
                {id: 'all', label: 'Toutes'},
                {id: 'past', label: 'Passées'},
              ] as {id: PeriodFilter; label: string}[]
            ).map((p) => (
              <button
                key={p.id}
                type="button"
                onClick={() => setPeriod(p.id)}
                className={`rounded-md px-2.5 py-1 text-xs font-medium whitespace-nowrap cursor-pointer ${
                  period === p.id
                    ? 'bg-white dark:bg-[#0E1A30] text-slate-900 dark:text-white shadow-sm'
                    : 'text-slate-600 dark:text-slate-400'
                }`}
              >
                {p.label}
              </button>
            ))}
          </div>

          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#0E1A30] px-2.5 py-2 text-xs font-medium text-slate-700 dark:text-slate-200"
          >
            <option value="all">Tous statuts</option>
            {Object.values(BOOKING_STATUSES).map((st) => (
              <option key={st.id} value={st.id}>
                {st.label}
              </option>
            ))}
          </select>

          <select
            value={typeFilter}
            onChange={(e) => setTypeFilter(e.target.value)}
            className="rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#0E1A30] px-2.5 py-2 text-xs font-medium text-slate-700 dark:text-slate-200"
          >
            <option value="all">Tous types</option>
            {SERVICE_TYPE_LIST.map((s) => (
              <option key={s.id as ServiceType} value={s.id}>
                {s.label}
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* Table / List */}
      <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0E1A30] overflow-hidden">
        {filtered.length === 0 ? (
          <div className="px-6 py-12 text-center">
            <p className="text-sm font-medium text-slate-700 dark:text-slate-200">
              Aucune réservation ne correspond à vos critères
            </p>
            <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
              Modifiez les filtres ou ajoutez une nouvelle prestation.
            </p>
          </div>
        ) : (
          <div className="divide-y divide-slate-100 dark:divide-slate-800/80">
            {filtered.map((b) => {
              const service = SERVICE_TYPES[b.serviceType];
              const status = BOOKING_STATUSES[b.status];
              const conflicts = conflictsMap.get(b.id) || [];
              return (
                <div
                  key={b.id}
                  role="button"
                  tabIndex={0}
                  onClick={() => onSelectBooking(b)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' || e.key === ' ') {
                      e.preventDefault();
                      onSelectBooking(b);
                    }
                  }}
                  className={`group flex flex-col md:flex-row md:items-center gap-3 md:gap-4 px-5 py-4 hover:bg-slate-50 dark:hover:bg-slate-800/40 transition-colors cursor-pointer ${
                    b.status === BookingStatus.CANCELLED ? 'opacity-60' : ''
                  }`}
                >
                  <div className="hidden md:block h-12 w-16 rounded-lg overflow-hidden shrink-0 border border-slate-200/70 dark:border-slate-700">
                    <SafeImage
                      src={SERVICE_TYPE_IMAGES[b.serviceType]}
                      alt={service.label}
                      fallbackLabel={service.shortLabel}
                      className="h-full w-full object-cover group-hover:scale-105 transition-transform duration-300"
                    />
                  </div>
                  <div className="md:w-32 shrink-0">
                    <p className="text-xs font-semibold text-slate-900 dark:text-white first-letter:uppercase">
                      {formatDateRelativeFR(b.date)}
                    </p>
                    <p className="font-mono text-xs text-slate-500 dark:text-slate-400 tabular-nums mt-0.5">
                      {b.pickupTime}–{getBookingEndTime(b)} ({formatDuration(b.durationMinutes)})
                    </p>
                  </div>

                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className={`h-2.5 w-2.5 rounded-full shrink-0 ${service.dotClass}`} />
                      <span className="text-sm font-semibold text-slate-900 dark:text-white">
                        {b.clientName}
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
                    <p className="mt-1 flex items-center gap-1.5 text-xs text-slate-600 dark:text-slate-300 truncate">
                      <span className="truncate">{b.pickupAddress}</span>
                      <ArrowRight className="h-3 w-3 text-slate-400 shrink-0" />
                      <span className="truncate">{b.destination}</span>
                    </p>
                  </div>

                  <div className="flex items-center justify-between md:justify-end gap-3 shrink-0">
                    <span className="font-mono text-sm font-semibold text-slate-900 dark:text-white tabular-nums">
                      {formatCurrency(b.price)}
                    </span>
                    {b.status !== BookingStatus.COMPLETED && b.status !== BookingStatus.CANCELLED && (
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          onQuickStatus(b.id, BookingStatus.COMPLETED);
                        }}
                        className="inline-flex items-center gap-1 rounded-lg border border-slate-200 dark:border-slate-700 px-2.5 py-1.5 text-xs font-medium text-slate-700 dark:text-slate-200 hover:bg-emerald-50 hover:text-emerald-700 hover:border-emerald-200 dark:hover:bg-emerald-950/60 dark:hover:text-emerald-300 cursor-pointer whitespace-nowrap"
                      >
                        <CheckCircle2 className="h-3.5 w-3.5" />
                        Terminer
                      </button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
