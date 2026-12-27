import {Mail, MapPin, MessageSquare, Pencil, Phone, Plus, Search, Trash2, X} from 'lucide-react';
import {FormEvent, useMemo, useState} from 'react';
import {Booking, BookingStatus, Client} from '../types';
import {BOOKING_STATUSES, SERVICE_TYPES} from '../lib/constants';
import {formatCurrency, formatDateShortFR, sortBookings} from '../lib/dateUtils';

interface ClientsViewProps {
  clients: Client[];
  bookings: Booking[];
  onSaveClient: (client: Client) => void;
  onDeleteClient: (id: string) => void;
  onNewBookingForClient: (client: Client) => void;
  onSelectBooking: (booking: Booking) => void;
}

export function ClientsView({
  clients,
  bookings,
  onSaveClient,
  onDeleteClient,
  onNewBookingForClient,
  onSelectBooking,
}: ClientsViewProps) {
  const [search, setSearch] = useState('');
  const [selectedId, setSelectedId] = useState<string | null>(clients[0]?.id || null);
  const [editingClient, setEditingClient] = useState<Client | null>(null);
  const [showForm, setShowForm] = useState(false);

  // Form states
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [email, setEmail] = useState('');
  const [company, setCompany] = useState('');
  const [preferredAddress, setPreferredAddress] = useState('');
  const [notes, setNotes] = useState('');

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    const list = [...clients].sort((a, b) => a.name.localeCompare(b.name, 'fr'));
    if (!q) return list;
    return list.filter(
      (c) =>
        c.name.toLowerCase().includes(q) ||
        c.phone.toLowerCase().includes(q) ||
        (c.company || '').toLowerCase().includes(q) ||
        (c.email || '').toLowerCase().includes(q)
    );
  }, [clients, search]);

  const selectedClient = clients.find((c) => c.id === selectedId) || filtered[0] || null;

  const clientBookings = useMemo(() => {
    if (!selectedClient) return [];
    return sortBookings(
      bookings.filter(
        (b) =>
          b.clientId === selectedClient.id ||
          b.clientName.toLowerCase() === selectedClient.name.toLowerCase()
      )
    ).reverse();
  }, [bookings, selectedClient]);

  const clientRevenue = clientBookings
    .filter((b) => b.status !== BookingStatus.CANCELLED)
    .reduce((sum, b) => sum + b.price, 0);

  const openCreate = () => {
    setEditingClient(null);
    setName('');
    setPhone('');
    setEmail('');
    setCompany('');
    setPreferredAddress('');
    setNotes('');
    setShowForm(true);
  };

  const openEdit = (client: Client) => {
    setEditingClient(client);
    setName(client.name);
    setPhone(client.phone);
    setEmail(client.email || '');
    setCompany(client.company || '');
    setPreferredAddress(client.preferredAddress || '');
    setNotes(client.notes || '');
    setShowForm(true);
  };

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return;
    const saved: Client = {
      id: editingClient?.id || `cli-${Date.now()}`,
      name: name.trim(),
      phone: phone.trim(),
      email: email.trim() || undefined,
      company: company.trim() || undefined,
      preferredAddress: preferredAddress.trim() || undefined,
      notes: notes.trim(),
      createdAt: editingClient?.createdAt || new Date().toISOString(),
    };
    onSaveClient(saved);
    setSelectedId(saved.id);
    setShowForm(false);
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl font-bold text-slate-900 dark:text-white">
            Fiches clients
          </h1>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5 tabular-nums">
            {clients.length} client{clients.length > 1 ? 's' : ''} enregistré{clients.length > 1 ? 's' : ''} localement
          </p>
        </div>
        <button
          type="button"
          onClick={openCreate}
          className="inline-flex items-center gap-2 rounded-lg bg-[#0B1938] dark:bg-sky-600 px-4 py-2 text-sm font-medium text-white hover:bg-[#132957] cursor-pointer whitespace-nowrap shrink-0"
        >
          <Plus className="h-4 w-4" />
          Nouveau client
        </button>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        {/* Directory list */}
        <section className="lg:col-span-5 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0E1A30] overflow-hidden">
          <div className="p-3 border-b border-slate-200 dark:border-slate-800">
            <div className="relative">
              <Search className="h-4 w-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="search"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Rechercher un nom, téléphone, société..."
                className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 pl-9 pr-3 py-2 text-sm text-slate-900 dark:text-white focus:border-sky-500 focus:outline-none"
              />
            </div>
          </div>

          {filtered.length === 0 ? (
            <div className="p-8 text-center text-xs text-slate-500 dark:text-slate-400">
              Aucun client trouvé.
            </div>
          ) : (
            <ul className="divide-y divide-slate-100 dark:divide-slate-800/80 max-h-[600px] overflow-y-auto">
              {filtered.map((client) => {
                const isSelected = selectedClient?.id === client.id;
                const count = bookings.filter(
                  (b) =>
                    b.clientId === client.id ||
                    b.clientName.toLowerCase() === client.name.toLowerCase()
                ).length;

                return (
                  <li key={client.id}>
                    <button
                      type="button"
                      onClick={() => setSelectedId(client.id)}
                      className={`w-full px-4 py-3.5 text-left transition-colors cursor-pointer ${
                        isSelected
                          ? 'bg-sky-50/70 dark:bg-sky-950/30'
                          : 'hover:bg-slate-50 dark:hover:bg-slate-800/40'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <p className="font-semibold text-sm text-slate-900 dark:text-white truncate">
                          {client.name}
                        </p>
                        <span className="text-[11px] text-slate-500 dark:text-slate-400 tabular-nums shrink-0">
                          {count} course{count > 1 ? 's' : ''}
                        </span>
                      </div>
                      <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400 truncate">
                        <span className="font-mono">{client.phone || 'Sans téléphone'}</span>
                        {client.company ? ` · ${client.company}` : ''}
                      </p>
                    </button>
                  </li>
                );
              })}
            </ul>
          )}
        </section>

        {/* Client detail pane */}
        <section className="lg:col-span-7 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0E1A30] p-5 sm:p-6">
          {selectedClient ? (
            <div className="space-y-6">
              <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4">
                <div>
                  <h2 className="font-display text-xl font-bold text-slate-900 dark:text-white">
                    {selectedClient.name}
                  </h2>
                  {selectedClient.company && (
                    <p className="text-sm text-slate-500 dark:text-slate-400">
                      {selectedClient.company}
                    </p>
                  )}
                </div>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => openEdit(selectedClient)}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 dark:border-slate-700 px-3 py-2 text-xs font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 cursor-pointer"
                  >
                    <Pencil className="h-3.5 w-3.5" />
                    Modifier
                  </button>
                  <button
                    type="button"
                    onClick={() => onNewBookingForClient(selectedClient)}
                    className="inline-flex items-center gap-1.5 rounded-lg bg-[#0B1938] dark:bg-sky-600 px-3 py-2 text-xs font-medium text-white hover:bg-[#132957] cursor-pointer"
                  >
                    <Plus className="h-3.5 w-3.5" />
                    Réserver
                  </button>
                </div>
              </div>

              {/* Contact actions */}
              <div className="flex flex-wrap items-center gap-2.5">
                {selectedClient.phone && (
                  <>
                    <a
                      href={`tel:${selectedClient.phone.replace(/\s+/g, '')}`}
                      className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 dark:border-slate-700 px-3 py-2 text-xs font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 font-mono"
                    >
                      <Phone className="h-3.5 w-3.5 text-sky-600" />
                      {selectedClient.phone}
                    </a>
                    <a
                      href={`sms:${selectedClient.phone.replace(/\s+/g, '')}`}
                      className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 dark:border-slate-700 px-3 py-2 text-xs font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800"
                    >
                      <MessageSquare className="h-3.5 w-3.5 text-sky-600" />
                      Envoyer SMS
                    </a>
                  </>
                )}
                {selectedClient.email && (
                  <a
                    href={`mailto:${selectedClient.email}`}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 dark:border-slate-700 px-3 py-2 text-xs font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800"
                  >
                    <Mail className="h-3.5 w-3.5 text-sky-600" />
                    {selectedClient.email}
                  </a>
                )}
              </div>

              {selectedClient.preferredAddress && (
                <div className="flex items-start gap-2 text-sm text-slate-600 dark:text-slate-300">
                  <MapPin className="h-4 w-4 text-slate-400 shrink-0 mt-0.5" />
                  <span>Adresse habituelle : {selectedClient.preferredAddress}</span>
                </div>
              )}

              {/* Notes */}
              <div className="rounded-xl bg-slate-50 dark:bg-slate-900/60 border border-slate-200/70 dark:border-slate-800 p-4">
                <p className="text-xs font-semibold text-slate-700 dark:text-slate-300">
                  Informations utiles & préférences
                </p>
                <p className="mt-1.5 text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
                  {selectedClient.notes || 'Aucune note enregistrée pour ce client.'}
                </p>
              </div>

              {/* Client KPIs */}
              <div className="grid grid-cols-2 gap-4 border-y border-slate-200 dark:border-slate-800 py-4">
                <div>
                  <p className="text-xs text-slate-500 dark:text-slate-400">Courses enregistrées</p>
                  <p className="mt-1 font-display text-2xl font-bold text-slate-900 dark:text-white tabular-nums">
                    {clientBookings.length}
                  </p>
                </div>
                <div>
                  <p className="text-xs text-slate-500 dark:text-slate-400">Total généré</p>
                  <p className="mt-1 font-display text-2xl font-bold text-slate-900 dark:text-white tabular-nums">
                    {formatCurrency(clientRevenue)}
                  </p>
                </div>
              </div>

              {/* Ride history */}
              <div>
                <h3 className="font-display text-sm font-semibold text-slate-900 dark:text-white mb-2">
                  Historique des courses
                </h3>
                {clientBookings.length === 0 ? (
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    Aucune réservation liée à ce client.
                  </p>
                ) : (
                  <ul className="divide-y divide-slate-100 dark:divide-slate-800/80">
                    {clientBookings.map((b) => {
                      const service = SERVICE_TYPES[b.serviceType];
                      return (
                        <li key={b.id}>
                          <button
                            type="button"
                            onClick={() => onSelectBooking(b)}
                            className="flex w-full items-center justify-between gap-3 py-3 text-left hover:bg-slate-50 dark:hover:bg-slate-800/40 rounded-lg px-2 -mx-2 transition-colors cursor-pointer"
                          >
                            <div className="min-w-0">
                              <p className="text-xs font-medium text-slate-900 dark:text-white truncate">
                                <span className="font-mono tabular-nums">
                                  {formatDateShortFR(b.date)} · {b.pickupTime}
                                </span>{' '}
                                — {service.shortLabel}
                              </p>
                              <p className="text-xs text-slate-500 dark:text-slate-400 truncate mt-0.5">
                                {b.pickupAddress} → {b.destination}
                              </p>
                            </div>
                            <div className="text-right shrink-0">
                              <p className="font-mono text-xs font-semibold text-slate-900 dark:text-white tabular-nums">
                                {formatCurrency(b.price)}
                              </p>
                              <p className={`text-[11px] font-medium ${BOOKING_STATUSES[b.status].textClass}`}>
                                {BOOKING_STATUSES[b.status].label}
                              </p>
                            </div>
                          </button>
                        </li>
                      );
                    })}
                  </ul>
                )}
              </div>

              <div className="pt-2 border-t border-slate-100 dark:border-slate-800 flex justify-end">
                <button
                  type="button"
                  onClick={() => onDeleteClient(selectedClient.id)}
                  className="inline-flex items-center gap-1.5 text-xs font-medium text-rose-600 dark:text-rose-400 hover:underline cursor-pointer"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                  Supprimer cette fiche client
                </button>
              </div>
            </div>
          ) : (
            <div className="py-12 text-center text-sm text-slate-500 dark:text-slate-400">
              Sélectionnez ou créez une fiche client.
            </div>
          )}
        </section>
      </div>

      {/* Add/Edit Client Modal */}
      {showForm && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 backdrop-blur-sm p-4">
          <div className="w-full max-w-md rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0E1A30] shadow-2xl overflow-hidden">
            <div className="flex items-center justify-between border-b border-slate-200 dark:border-slate-800 px-5 py-4">
              <h2 className="font-display text-base font-bold text-slate-900 dark:text-white">
                {editingClient ? 'Modifier la fiche client' : 'Nouvelle fiche client'}
              </h2>
              <button
                type="button"
                onClick={() => setShowForm(false)}
                className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
                aria-label="Fermer"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <form onSubmit={handleSubmit} className="p-5 space-y-3.5">
              <div>
                <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                  Nom complet *
                </label>
                <input
                  type="text"
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-2 text-sm text-slate-900 dark:text-white"
                />
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                    Téléphone
                  </label>
                  <input
                    type="tel"
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-2 text-sm font-mono text-slate-900 dark:text-white"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                    Société
                  </label>
                  <input
                    type="text"
                    value={company}
                    onChange={(e) => setCompany(e.target.value)}
                    className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-2 text-sm text-slate-900 dark:text-white"
                  />
                </div>
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                  E-mail
                </label>
                <input
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-2 text-sm text-slate-900 dark:text-white"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                  Adresse habituelle de prise en charge
                </label>
                <input
                  type="text"
                  value={preferredAddress}
                  onChange={(e) => setPreferredAddress(e.target.value)}
                  className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-2 text-sm text-slate-900 dark:text-white"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                  Informations utiles / préférences
                </label>
                <textarea
                  rows={3}
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  placeholder="Siège enfant, facturation entreprise, langue parlée, préférences..."
                  className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-2 text-sm text-slate-900 dark:text-white resize-none"
                />
              </div>
              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setShowForm(false)}
                  className="rounded-lg border border-slate-300 dark:border-slate-700 px-4 py-2 text-xs font-medium text-slate-700 dark:text-slate-200 cursor-pointer"
                >
                  Annuler
                </button>
                <button
                  type="submit"
                  className="rounded-lg bg-[#0B1938] dark:bg-sky-600 px-4 py-2 text-xs font-medium text-white hover:bg-[#132957] cursor-pointer"
                >
                  Enregistrer
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
