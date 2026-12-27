import {AlertTriangle, Clock, X} from 'lucide-react';
import {FormEvent, useEffect, useMemo, useState} from 'react';
import {
  AppSettings,
  AvailabilitySlot,
  Booking,
  BookingStatus,
  Client,
  ServiceType,
} from '../types';
import {
  BOOKING_STATUS_LIST,
  REMINDER_OPTIONS,
  SERVICE_TYPE_LIST,
  SERVICE_TYPES,
} from '../lib/constants';
import {
  detectDraftConflicts,
  findUnavailableSlotOverlap,
  getBookingEndTime,
  toISODate,
} from '../lib/dateUtils';
import {SERVICE_TYPE_IMAGES} from '../lib/media';
import {SafeImage} from './SafeImage';

interface BookingModalProps {
  isOpen: boolean;
  editingBooking: Booking | null;
  prefillDate?: string;
  prefillTime?: string;
  prefillClient?: Client | null;
  prefillService?: ServiceType;
  existingBookings: Booking[];
  availabilities: AvailabilitySlot[];
  clients: Client[];
  settings: AppSettings;
  onClose: () => void;
  onSave: (booking: Omit<Booking, 'createdAt' | 'updatedAt'> & {createdAt?: string}) => void;
}

export function BookingModal({
  isOpen,
  editingBooking,
  prefillDate,
  prefillTime,
  prefillClient,
  prefillService,
  existingBookings,
  availabilities,
  clients,
  settings,
  onClose,
  onSave,
}: BookingModalProps) {
  const [clientName, setClientName] = useState('');
  const [clientPhone, setClientPhone] = useState('');
  const [clientId, setClientId] = useState<string | undefined>(undefined);
  const [date, setDate] = useState(toISODate(new Date()));
  const [pickupTime, setPickupTime] = useState('09:00');
  const [durationMinutes, setDurationMinutes] = useState(settings.defaultDurationMinutes);
  const [bufferMinutes, setBufferMinutes] = useState(settings.defaultBufferMinutes);
  const [pickupAddress, setPickupAddress] = useState('');
  const [destination, setDestination] = useState('');
  const [serviceType, setServiceType] = useState<ServiceType>(ServiceType.AIRPORT);
  const [price, setPrice] = useState('');
  const [notes, setNotes] = useState('');
  const [status, setStatus] = useState<BookingStatus>(BookingStatus.CONFIRMED);
  const [reminderMinutes, setReminderMinutes] = useState(settings.defaultReminderMinutes);
  const [showSuggestions, setShowSuggestions] = useState(false);

  useEffect(() => {
    if (!isOpen) return;
    if (editingBooking) {
      setClientName(editingBooking.clientName);
      setClientPhone(editingBooking.clientPhone);
      setClientId(editingBooking.clientId);
      setDate(editingBooking.date);
      setPickupTime(editingBooking.pickupTime);
      setDurationMinutes(editingBooking.durationMinutes);
      setBufferMinutes(editingBooking.bufferMinutes);
      setPickupAddress(editingBooking.pickupAddress);
      setDestination(editingBooking.destination);
      setServiceType(editingBooking.serviceType);
      setPrice(String(editingBooking.price));
      setNotes(editingBooking.notes);
      setStatus(editingBooking.status);
      setReminderMinutes(editingBooking.reminderMinutes);
    } else {
      setClientName(prefillClient?.name || '');
      setClientPhone(prefillClient?.phone || '');
      setClientId(prefillClient?.id);
      setDate(prefillDate || toISODate(new Date()));
      setPickupTime(prefillTime || '09:00');
      setDurationMinutes(settings.defaultDurationMinutes);
      setBufferMinutes(settings.defaultBufferMinutes);
      setPickupAddress(prefillClient?.preferredAddress || '');
      setDestination('');
      setServiceType(prefillService || ServiceType.AIRPORT);
      setPrice('');
      setNotes('');
      setStatus(BookingStatus.UPCOMING);
      setReminderMinutes(settings.defaultReminderMinutes);
    }
    setShowSuggestions(false);
  }, [isOpen, editingBooking, prefillDate, prefillTime, prefillClient, prefillService, settings]);

  const matchingClients = useMemo(() => {
    const q = clientName.trim().toLowerCase();
    if (!q) return [];
    return clients
      .filter((c) => c.name.toLowerCase().includes(q) || c.phone.includes(q))
      .slice(0, 5);
  }, [clientName, clients]);

  const draftConflicts = useMemo(
    () =>
      detectDraftConflicts(
        {
          id: editingBooking?.id || '__draft__',
          date,
          pickupTime,
          durationMinutes: Number(durationMinutes) || 45,
          bufferMinutes: Number(bufferMinutes) || 0,
          status,
        },
        existingBookings
      ),
    [editingBooking, date, pickupTime, durationMinutes, bufferMinutes, status, existingBookings]
  );

  const unavailableHit = useMemo(
    () => findUnavailableSlotOverlap(date, pickupTime, Number(durationMinutes) || 45, availabilities),
    [date, pickupTime, durationMinutes, availabilities]
  );

  if (!isOpen) return null;

  const estimatedEnd = getBookingEndTime({pickupTime, durationMinutes: Number(durationMinutes) || 45});

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    if (!clientName.trim() || !date || !pickupTime || !pickupAddress.trim() || !destination.trim()) {
      return;
    }

    onSave({
      id: editingBooking?.id || `bk-${Date.now()}`,
      clientId,
      clientName: clientName.trim(),
      clientPhone: clientPhone.trim(),
      date,
      pickupTime,
      durationMinutes: Math.max(10, Number(durationMinutes) || 45),
      bufferMinutes: Math.max(0, Number(bufferMinutes) || 0),
      pickupAddress: pickupAddress.trim(),
      destination: destination.trim(),
      serviceType,
      price: Math.max(0, parseFloat(price.replace(',', '.')) || 0),
      notes: notes.trim(),
      status,
      reminderMinutes: Number(reminderMinutes) || 0,
      createdAt: editingBooking?.createdAt,
    });
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-slate-950/60 backdrop-blur-sm p-0 sm:p-4">
      <div className="w-full sm:max-w-2xl max-h-[92vh] flex flex-col rounded-t-2xl sm:rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0E1A30] shadow-2xl overflow-hidden">
        {/* Visual photographic header */}
        <div className="relative h-28 sm:h-32 shrink-0 overflow-hidden bg-[#071226]">
          <SafeImage
            src={SERVICE_TYPE_IMAGES[serviceType]}
            alt={SERVICE_TYPES[serviceType].label}
            className="absolute inset-0 h-full w-full object-cover transition-all duration-300"
          />
          <div
            className="absolute inset-0 bg-gradient-to-t from-[#050E24]/95 via-[#050E24]/60 to-[#050E24]/25"
            aria-hidden="true"
          />
          <div className="relative z-10 flex h-full items-end justify-between px-5 py-4 text-white">
            <div>
              <p className="text-[11px] font-medium text-sky-300">
                {SERVICE_TYPES[serviceType].label}
              </p>
              <h2 className="font-display text-lg font-bold text-white">
                {editingBooking ? 'Modifier la réservation' : 'Nouvelle réservation'}
              </h2>
            </div>
            <button
              type="button"
              onClick={onClose}
              className="rounded-lg bg-black/30 p-2 text-white hover:bg-black/50 backdrop-blur-sm cursor-pointer self-start"
              aria-label="Fermer"
            >
              <X className="h-5 w-5" />
            </button>
          </div>
        </div>

        {/* Scrollable form */}
        <form onSubmit={handleSubmit} className="flex-1 overflow-y-auto px-5 py-5 space-y-5">
          {/* Live conflict alerts */}
          {(draftConflicts.length > 0 || unavailableHit) && (
            <div className="space-y-2">
              {draftConflicts.map((c, idx) => (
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
                    {c.kind === 'overlap' ? (
                      <>
                        <strong>Chevauchement horaire</strong> de {Math.abs(c.gapMinutes)} min avec{' '}
                        <strong>{c.otherClientName}</strong> ({c.otherTime}).
                      </>
                    ) : (
                      <>
                        <strong>Battement serré</strong> : seulement {c.gapMinutes} min entre cette course et{' '}
                        <strong>{c.otherClientName}</strong> ({c.otherTime}), recommandé {c.requiredBuffer} min.
                      </>
                    )}
                  </p>
                </div>
              ))}
              {unavailableHit && (
                <div className="flex items-start gap-2.5 rounded-xl border border-amber-200 dark:border-amber-900 bg-amber-50 dark:bg-amber-950/50 px-3.5 py-2.5 text-xs text-amber-900 dark:text-amber-200">
                  <Clock className="h-4 w-4 shrink-0 mt-0.5" />
                  <p>
                    Ce créneau chevauche une indisponibilité déclarée ({unavailableHit.startTime}–
                    {unavailableHit.endTime}
                    {unavailableHit.label ? ` · ${unavailableHit.label}` : ''}).
                  </p>
                </div>
              )}
            </div>
          )}

          {/* Client info */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="relative">
              <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5">
                Nom du client *
              </label>
              <input
                type="text"
                required
                value={clientName}
                onChange={(e) => {
                  setClientName(e.target.value);
                  setClientId(undefined);
                  setShowSuggestions(true);
                }}
                onFocus={() => setShowSuggestions(true)}
                onBlur={() => setTimeout(() => setShowSuggestions(false), 150)}
                placeholder="Ex. Claire Moreau"
                className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-2 text-sm text-slate-900 dark:text-white focus:border-sky-500 focus:outline-none focus:ring-2 focus:ring-sky-500/20"
              />
              {showSuggestions && matchingClients.length > 0 && (
                <div className="absolute left-0 right-0 top-full z-20 mt-1 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 shadow-lg overflow-hidden">
                  {matchingClients.map((c) => (
                    <button
                      key={c.id}
                      type="button"
                      onMouseDown={() => {
                        setClientId(c.id);
                        setClientName(c.name);
                        setClientPhone(c.phone);
                        if (!pickupAddress && c.preferredAddress) {
                          setPickupAddress(c.preferredAddress);
                        }
                        setShowSuggestions(false);
                      }}
                      className="flex w-full items-center justify-between px-3 py-2 text-left text-xs hover:bg-slate-50 dark:hover:bg-slate-800 cursor-pointer"
                    >
                      <span className="font-medium text-slate-900 dark:text-white">{c.name}</span>
                      <span className="font-mono text-slate-500">{c.phone}</span>
                    </button>
                  ))}
                </div>
              )}
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5">
                Téléphone
              </label>
              <input
                type="tel"
                value={clientPhone}
                onChange={(e) => setClientPhone(e.target.value)}
                placeholder="06 12 34 56 78"
                className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-2 text-sm font-mono text-slate-900 dark:text-white focus:border-sky-500 focus:outline-none focus:ring-2 focus:ring-sky-500/20"
              />
            </div>
          </div>

          {/* Date, Time, Duration, Buffer */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            <div className="col-span-2 sm:col-span-1">
              <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5">
                Date *
              </label>
              <input
                type="date"
                required
                value={date}
                onChange={(e) => setDate(e.target.value)}
                className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-2.5 py-2 text-sm font-mono text-slate-900 dark:text-white focus:border-sky-500 focus:outline-none focus:ring-2 focus:ring-sky-500/20"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5">
                Prise en charge *
              </label>
              <input
                type="time"
                required
                value={pickupTime}
                onChange={(e) => setPickupTime(e.target.value)}
                className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-2.5 py-2 text-sm font-mono text-slate-900 dark:text-white focus:border-sky-500 focus:outline-none focus:ring-2 focus:ring-sky-500/20"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5">
                Durée (min)
              </label>
              <input
                type="number"
                min={10}
                max={1440}
                step={5}
                value={durationMinutes}
                onChange={(e) => setDurationMinutes(Number(e.target.value))}
                className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-2.5 py-2 text-sm font-mono tabular-nums text-slate-900 dark:text-white focus:border-sky-500 focus:outline-none focus:ring-2 focus:ring-sky-500/20"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5">
                Battement (min)
              </label>
              <input
                type="number"
                min={0}
                max={240}
                step={5}
                value={bufferMinutes}
                onChange={(e) => setBufferMinutes(Number(e.target.value))}
                className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-2.5 py-2 text-sm font-mono tabular-nums text-slate-900 dark:text-white focus:border-sky-500 focus:outline-none focus:ring-2 focus:ring-sky-500/20"
              />
            </div>
          </div>
          <p className="-mt-3 text-[11px] text-slate-500 dark:text-slate-400 tabular-nums">
            Fin estimée à <strong className="font-mono text-slate-700 dark:text-slate-200">{estimatedEnd}</strong> · Créneau protégé avec +{bufferMinutes} min de battement avant la course suivante.
          </p>

          {/* Addresses */}
          <div className="space-y-3">
            <div>
              <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5">
                Adresse de départ *
              </label>
              <input
                type="text"
                required
                value={pickupAddress}
                onChange={(e) => setPickupAddress(e.target.value)}
                placeholder="Adresse complète, hôtel, gare, terminal..."
                className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-2 text-sm text-slate-900 dark:text-white focus:border-sky-500 focus:outline-none focus:ring-2 focus:ring-sky-500/20"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5">
                Destination *
              </label>
              <input
                type="text"
                required
                value={destination}
                onChange={(e) => setDestination(e.target.value)}
                placeholder="Adresse d’arrivée, aéroport, lieu événement..."
                className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-2 text-sm text-slate-900 dark:text-white focus:border-sky-500 focus:outline-none focus:ring-2 focus:ring-sky-500/20"
              />
            </div>
          </div>

          {/* Service type color selector */}
          <div>
            <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-2">
              Type de prestation (code couleur)
            </label>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
              {SERVICE_TYPE_LIST.map((s) => {
                const active = serviceType === s.id;
                return (
                  <button
                    key={s.id}
                    type="button"
                    onClick={() => setServiceType(s.id)}
                    className={`flex items-center gap-2 rounded-lg border px-2.5 py-2 text-left text-xs font-medium transition-colors cursor-pointer ${
                      active
                        ? `${SERVICE_TYPES[s.id].bgClass} ${SERVICE_TYPES[s.id].borderClass} ${SERVICE_TYPES[s.id].textClass}`
                        : 'border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800/50'
                    }`}
                  >
                    <span className={`h-2.5 w-2.5 rounded-full shrink-0 ${s.dotClass}`} />
                    <span className="truncate">{s.shortLabel}</span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Price, Status, Reminder */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div>
              <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5">
                Tarif prévu (€)
              </label>
              <input
                type="number"
                min={0}
                step="0.5"
                value={price}
                onChange={(e) => setPrice(e.target.value)}
                placeholder="Ex. 65"
                className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-2 text-sm font-mono tabular-nums text-slate-900 dark:text-white focus:border-sky-500 focus:outline-none focus:ring-2 focus:ring-sky-500/20"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5">
                Statut
              </label>
              <select
                value={status}
                onChange={(e) => setStatus(e.target.value as BookingStatus)}
                className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-2 text-sm text-slate-900 dark:text-white focus:border-sky-500 focus:outline-none focus:ring-2 focus:ring-sky-500/20"
              >
                {BOOKING_STATUS_LIST.map((st) => (
                  <option key={st.id} value={st.id}>
                    {st.label}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5">
                Rappel
              </label>
              <select
                value={reminderMinutes}
                onChange={(e) => setReminderMinutes(Number(e.target.value))}
                className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-2 text-sm text-slate-900 dark:text-white focus:border-sky-500 focus:outline-none focus:ring-2 focus:ring-sky-500/20"
              >
                {REMINDER_OPTIONS.map((opt) => (
                  <option key={opt.value} value={opt.value}>
                    {opt.label}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {/* Notes */}
          <div>
            <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5">
              Commentaires / Notes
            </label>
            <textarea
              rows={3}
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="N° de vol ou de train, siège bébé, bagages volumineux, mode de paiement, consigne d'accueil..."
              className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-2 text-sm text-slate-900 dark:text-white focus:border-sky-500 focus:outline-none focus:ring-2 focus:ring-sky-500/20 resize-none"
            />
          </div>

          {/* Submit bar */}
          <div className="flex items-center justify-end gap-2.5 border-t border-slate-200 dark:border-slate-800 pt-4">
            <button
              type="button"
              onClick={onClose}
              className="rounded-lg border border-slate-300 dark:border-slate-700 px-4 py-2.5 text-sm font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 cursor-pointer"
            >
              Annuler
            </button>
            <button
              type="submit"
              className="rounded-lg bg-[#0B1938] dark:bg-sky-600 px-5 py-2.5 text-sm font-medium text-white hover:bg-[#132957] dark:hover:bg-sky-500 transition-colors cursor-pointer"
            >
              {editingBooking ? 'Enregistrer les modifications' : 'Ajouter la réservation'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
