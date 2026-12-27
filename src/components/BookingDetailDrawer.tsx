import {
  AlertTriangle,
  Calendar,
  Copy,
  ExternalLink,
  MessageSquare,
  Navigation,
  Pencil,
  Phone,
  Trash2,
  X,
} from 'lucide-react';
import {useEffect, useState} from 'react';
import {Booking, BookingConflict, BookingStatus} from '../types';
import {BOOKING_STATUS_LIST, BOOKING_STATUSES, SERVICE_TYPES} from '../lib/constants';
import {
  formatCurrency,
  formatDateLongFR,
  formatDuration,
  getBookingEndTime,
} from '../lib/dateUtils';
import {downloadICS, getGoogleCalendarUrl, getOutlookCalendarUrl} from '../lib/exports';
import {SERVICE_TYPE_IMAGES} from '../lib/media';
import {SafeImage} from './SafeImage';

interface BookingDetailDrawerProps {
  booking: Booking | null;
  conflicts: BookingConflict[];
  onClose: () => void;
  onEdit: (booking: Booking) => void;
  onDuplicate: (booking: Booking) => void;
  onDelete: (id: string) => void;
  onChangeStatus: (id: string, status: BookingStatus) => void;
  onUpdateNotes: (id: string, notes: string) => void;
}

export function BookingDetailDrawer({
  booking,
  conflicts,
  onClose,
  onEdit,
  onDuplicate,
  onDelete,
  onChangeStatus,
  onUpdateNotes,
}: BookingDetailDrawerProps) {
  const [notesDraft, setNotesDraft] = useState('');
  const [confirmDelete, setConfirmDelete] = useState(false);

  useEffect(() => {
    setNotesDraft(booking?.notes || '');
    setConfirmDelete(false);
  }, [booking]);

  if (!booking) return null;

  const service = SERVICE_TYPES[booking.serviceType];
  const endTime = getBookingEndTime(booking);
  const mapsUrl = `https://www.google.com/maps/dir/?api=1&origin=${encodeURIComponent(
    booking.pickupAddress
  )}&destination=${encodeURIComponent(booking.destination)}`;

  return (
    <div className="fixed inset-0 z-50 flex justify-end bg-slate-950/50 backdrop-blur-[2px]">
      <div className="absolute inset-0" onClick={onClose} aria-hidden="true" />
      <aside className="relative z-10 w-full max-w-lg h-full flex flex-col bg-white dark:bg-[#0E1A30] border-l border-slate-200 dark:border-slate-800 shadow-2xl">
        {/* Photographic top bar */}
        <div className="relative h-40 shrink-0 overflow-hidden bg-[#071226] text-white">
          <SafeImage
            src={SERVICE_TYPE_IMAGES[booking.serviceType]}
            alt={service.label}
            className="absolute inset-0 h-full w-full object-cover"
          />
          <div
            className="absolute inset-0 bg-gradient-to-t from-[#050E24]/95 via-[#050E24]/60 to-[#050E24]/25"
            aria-hidden="true"
          />
          <button
            type="button"
            onClick={onClose}
            className="absolute right-4 top-4 z-20 rounded-lg bg-black/35 p-2 text-white hover:bg-black/55 backdrop-blur-sm cursor-pointer"
            aria-label="Fermer la fiche"
          >
            <X className="h-5 w-5" />
          </button>
          <div className="relative z-10 flex h-full flex-col justify-end px-5 py-4 min-w-0">
            <div className="flex items-center gap-2 text-xs font-medium text-sky-200">
              <span className={`h-2.5 w-2.5 rounded-full ${service.dotClass}`} />
              <span>{service.label}</span>
              <span className="opacity-50" aria-hidden="true">·</span>
              <span>{BOOKING_STATUSES[booking.status].label}</span>
            </div>
            <h2 className="mt-1 font-display text-xl font-bold text-white truncate">
              {booking.clientName}
            </h2>
            <p className="text-xs text-slate-200 first-letter:uppercase">
              {formatDateLongFR(booking.date)} ·{' '}
              <span className="font-mono tabular-nums font-medium text-white">
                {booking.pickupTime} – {endTime}
              </span>
            </p>
          </div>
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto px-5 py-5 space-y-6">
          {/* Conflict alerts */}
          {conflicts.length > 0 && (
            <div className="space-y-2">
              {conflicts.map((c, idx) => (
                <div
                  key={`${c.otherBookingId}-${idx}`}
                  className={`flex items-start gap-2.5 rounded-xl border px-3.5 py-2.5 text-xs ${
                    c.kind === 'overlap'
                      ? 'border-rose-200 dark:border-rose-900 bg-rose-50 dark:bg-rose-950/50 text-rose-800 dark:text-rose-200'
                      : 'border-amber-200 dark:border-amber-900 bg-amber-50 dark:bg-amber-950/50 text-amber-900 dark:text-amber-200'
                  }`}
                >
                  <AlertTriangle className="h-4 w-4 shrink-0 mt-0.5" />
                  <p>
                    {c.kind === 'overlap'
                      ? `Chevauchement de ${Math.abs(c.gapMinutes)} min avec ${c.otherClientName} (${c.otherTime}).`
                      : `Battement réduit à ${c.gapMinutes} min avant/après ${c.otherClientName} (${c.otherTime}).`}
                  </p>
                </div>
              ))}
            </div>
          )}

          {/* Status switcher */}
          <div>
            <p className="text-xs font-medium text-slate-500 dark:text-slate-400 mb-2">
              Actualiser le statut
            </p>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-1.5 rounded-xl bg-slate-100 dark:bg-slate-900/70 p-1">
              {BOOKING_STATUS_LIST.map((st) => {
                const active = booking.status === st.id;
                return (
                  <button
                    key={st.id}
                    type="button"
                    onClick={() => onChangeStatus(booking.id, st.id)}
                    className={`rounded-lg py-2 text-xs font-medium transition-colors cursor-pointer ${
                      active
                        ? 'bg-white dark:bg-[#0E1A30] text-slate-900 dark:text-white shadow-sm'
                        : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
                    }`}
                  >
                    {st.label}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Key facts */}
          <div className="grid grid-cols-3 gap-3 border-y border-slate-200 dark:border-slate-800 py-4">
            <div>
              <p className="text-[11px] text-slate-500 dark:text-slate-400">Tarif prévu</p>
              <p className="mt-0.5 font-mono text-lg font-bold text-slate-900 dark:text-white tabular-nums">
                {formatCurrency(booking.price)}
              </p>
            </div>
            <div>
              <p className="text-[11px] text-slate-500 dark:text-slate-400">Durée estimée</p>
              <p className="mt-0.5 font-mono text-sm font-semibold text-slate-800 dark:text-slate-100 tabular-nums">
                {formatDuration(booking.durationMinutes)}
              </p>
            </div>
            <div>
              <p className="text-[11px] text-slate-500 dark:text-slate-400">Battement</p>
              <p className="mt-0.5 font-mono text-sm font-semibold text-slate-800 dark:text-slate-100 tabular-nums">
                +{booking.bufferMinutes} min
              </p>
            </div>
          </div>

          {/* Contact quick actions */}
          {booking.clientPhone && (
            <div className="flex items-center gap-2">
              <a
                href={`tel:${booking.clientPhone.replace(/\s+/g, '')}`}
                className="flex-1 inline-flex items-center justify-center gap-2 rounded-lg bg-[#0B1938] dark:bg-sky-600 px-3 py-2.5 text-xs font-medium text-white hover:bg-[#132957]"
              >
                <Phone className="h-3.5 w-3.5" />
                Appeler ({booking.clientPhone})
              </a>
              <a
                href={`sms:${booking.clientPhone.replace(/\s+/g, '')}`}
                className="inline-flex items-center justify-center gap-2 rounded-lg border border-slate-300 dark:border-slate-700 px-4 py-2.5 text-xs font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800"
              >
                <MessageSquare className="h-3.5 w-3.5" />
                SMS
              </a>
            </div>
          )}

          {/* Itinerary */}
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <p className="text-xs font-semibold text-slate-900 dark:text-white">Itinéraire</p>
              <a
                href={mapsUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1 text-xs font-medium text-sky-700 dark:text-sky-400 hover:underline"
              >
                <Navigation className="h-3.5 w-3.5" />
                Itinéraire Maps
              </a>
            </div>
            <div className="rounded-xl border border-slate-200 dark:border-slate-800 divide-y divide-slate-100 dark:divide-slate-800">
              <div className="p-3.5">
                <p className="text-[11px] text-slate-500 dark:text-slate-400">Départ</p>
                <p className="mt-0.5 text-sm font-medium text-slate-900 dark:text-white">
                  {booking.pickupAddress}
                </p>
              </div>
              <div className="p-3.5">
                <p className="text-[11px] text-slate-500 dark:text-slate-400">Destination</p>
                <p className="mt-0.5 text-sm font-medium text-slate-900 dark:text-white">
                  {booking.destination}
                </p>
              </div>
            </div>
          </div>

          {/* Notes */}
          <div>
            <div className="flex items-center justify-between mb-1.5">
              <label className="text-xs font-semibold text-slate-900 dark:text-white">
                Notes & commentaires
              </label>
              {notesDraft !== booking.notes && (
                <button
                  type="button"
                  onClick={() => onUpdateNotes(booking.id, notesDraft)}
                  className="text-xs font-semibold text-sky-700 dark:text-sky-400 hover:underline cursor-pointer"
                >
                  Enregistrer
                </button>
              )}
            </div>
            <textarea
              rows={3}
              value={notesDraft}
              onChange={(e) => setNotesDraft(e.target.value)}
              onBlur={() => {
                if (notesDraft !== booking.notes) onUpdateNotes(booking.id, notesDraft);
              }}
              placeholder="Ajouter des informations utiles pour cette course..."
              className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50/70 dark:bg-slate-900 px-3 py-2.5 text-sm text-slate-900 dark:text-white focus:border-sky-500 focus:outline-none resize-none"
            />
          </div>

          {/* Calendar Sync */}
          <div className="space-y-2.5 border-t border-slate-200 dark:border-slate-800 pt-4">
            <p className="text-xs font-semibold text-slate-900 dark:text-white">
              Synchroniser avec votre agenda externe
            </p>
            <p className="text-[11px] text-slate-500 dark:text-slate-400">
              Rappel prévu : {booking.reminderMinutes > 0 ? `${booking.reminderMinutes} min avant` : 'désactivé'} · Gratuit et compatible avec les alertes système lorsque le navigateur est fermé.
            </p>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
              <button
                type="button"
                onClick={() => downloadICS([booking], `course-${booking.date}-${booking.pickupTime.replace(':', '')}.ics`)}
                className="inline-flex items-center justify-center gap-1.5 rounded-lg border border-slate-200 dark:border-slate-700 px-3 py-2 text-xs font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 cursor-pointer"
              >
                <Calendar className="h-3.5 w-3.5" />
                Fichier .ICS
              </button>
              <a
                href={getGoogleCalendarUrl(booking)}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center justify-center gap-1.5 rounded-lg border border-slate-200 dark:border-slate-700 px-3 py-2 text-xs font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800"
              >
                Google Agenda
                <ExternalLink className="h-3 w-3" />
              </a>
              <a
                href={getOutlookCalendarUrl(booking)}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center justify-center gap-1.5 rounded-lg border border-slate-200 dark:border-slate-700 px-3 py-2 text-xs font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800"
              >
                Outlook
                <ExternalLink className="h-3 w-3" />
              </a>
            </div>
          </div>
        </div>

        {/* Footer actions */}
        <div className="flex items-center justify-between gap-2 border-t border-slate-200 dark:border-slate-800 px-5 py-3.5 shrink-0">
          {confirmDelete ? (
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => onDelete(booking.id)}
                className="rounded-lg bg-rose-600 px-3 py-2 text-xs font-medium text-white hover:bg-rose-700 cursor-pointer"
              >
                Confirmer la suppression
              </button>
              <button
                type="button"
                onClick={() => setConfirmDelete(false)}
                className="rounded-lg border border-slate-300 dark:border-slate-700 px-3 py-2 text-xs font-medium text-slate-700 dark:text-slate-200 cursor-pointer"
              >
                Annuler
              </button>
            </div>
          ) : (
            <button
              type="button"
              onClick={() => setConfirmDelete(true)}
              className="inline-flex items-center gap-1.5 rounded-lg px-2.5 py-2 text-xs font-medium text-rose-600 dark:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/50 cursor-pointer"
            >
              <Trash2 className="h-3.5 w-3.5" />
              Supprimer
            </button>
          )}

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => onDuplicate(booking)}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 dark:border-slate-700 px-3 py-2 text-xs font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 cursor-pointer"
            >
              <Copy className="h-3.5 w-3.5" />
              Dupliquer
            </button>
            <button
              type="button"
              onClick={() => onEdit(booking)}
              className="inline-flex items-center gap-1.5 rounded-lg bg-[#0B1938] dark:bg-sky-600 px-3.5 py-2 text-xs font-medium text-white hover:bg-[#132957] cursor-pointer"
            >
              <Pencil className="h-3.5 w-3.5" />
              Modifier
            </button>
          </div>
        </div>
      </aside>
    </div>
  );
}
