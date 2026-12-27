import {
  Bell,
  Calendar,
  ClipboardList,
  Home,
  Moon,
  Plus,
  Search,
  Settings,
  Sun,
  Users,
  X,
} from 'lucide-react';
import {useEffect, useMemo, useState} from 'react';
import {
  AppData,
  AppSettings,
  AvailabilitySlot,
  Booking,
  BookingStatus,
  Client,
  ServiceType,
  ViewId,
} from './types';
import {createSampleData} from './lib/constants';
import {
  detectAllConflicts,
  getMinutesUntil,
  toISODate,
} from './lib/dateUtils';
import {
  exportBackupJSON,
  loadAppData,
  parseBackupJSON,
  saveAppData,
} from './lib/storage';
import {playReminderChime, showBrowserNotification} from './lib/notifications';
import {DashboardView} from './components/DashboardView';
import {CalendarView} from './components/CalendarView';
import {UpcomingView} from './components/UpcomingView';
import {ClientsView} from './components/ClientsView';
import {SettingsView} from './components/SettingsView';
import {BookingModal} from './components/BookingModal';
import {AvailabilityModal} from './components/AvailabilityModal';
import {BookingDetailDrawer} from './components/BookingDetailDrawer';
import {OfflineBanner, PWAInstallButton} from './components/PWAControls';

const NAV_ITEMS: {id: ViewId; label: string; shortLabel: string; icon: typeof Home}[] = [
  {id: 'dashboard', label: "Aujourd'hui", shortLabel: 'Accueil', icon: Home},
  {id: 'calendar', label: 'Calendrier', shortLabel: 'Agenda', icon: Calendar},
  {id: 'upcoming', label: 'Prochaines courses', shortLabel: 'Courses', icon: ClipboardList},
  {id: 'clients', label: 'Clients', shortLabel: 'Clients', icon: Users},
  {id: 'settings', label: 'Paramètres', shortLabel: 'Réglages', icon: Settings},
];

const LOGO_PATH = '/assets/aistudio/image_d9518133.png';

interface ActiveReminder {
  key: string;
  booking: Booking;
  minutesLeft: number;
}

export default function App() {
  const [data, setData] = useState<AppData>(() => loadAppData());
  const [activeView, setActiveView] = useState<ViewId>('dashboard');
  const [selectedDate, setSelectedDate] = useState<string>(() => toISODate(new Date()));
  const [globalSearch, setGlobalSearch] = useState('');
  const [now, setNow] = useState<Date>(() => new Date());

  // Modals / Drawers
  const [bookingModalOpen, setBookingModalOpen] = useState(false);
  const [editingBooking, setEditingBooking] = useState<Booking | null>(null);
  const [prefillDate, setPrefillDate] = useState<string | undefined>(undefined);
  const [prefillTime, setPrefillTime] = useState<string | undefined>(undefined);
  const [prefillClient, setPrefillClient] = useState<Client | null>(null);
  const [prefillService, setPrefillService] = useState<ServiceType | undefined>(undefined);

  const [detailBookingId, setDetailBookingId] = useState<string | null>(null);
  const [availabilityModalOpen, setAvailabilityModalOpen] = useState(false);
  const [availabilityDate, setAvailabilityDate] = useState<string | undefined>(undefined);

  // Reminder alert banner
  const [activeReminder, setActiveReminder] = useState<ActiveReminder | null>(null);

  // Sync theme class on <html>
  useEffect(() => {
    const root = document.documentElement;
    if (data.settings.theme === 'dark') {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
  }, [data.settings.theme]);

  // Handle Android / PWA home screen shortcuts (?action=new, ?view=calendar, etc.)
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const viewParam = params.get('view') as ViewId | null;
    const actionParam = params.get('action');
    if (viewParam && ['dashboard', 'calendar', 'upcoming', 'clients', 'settings'].includes(viewParam)) {
      setActiveView(viewParam);
    }
    if (actionParam === 'new') {
      setEditingBooking(null);
      setPrefillDate(toISODate(new Date()));
      setBookingModalOpen(true);
    }
  }, []);

  // Persist to localStorage on every state update
  useEffect(() => {
    saveAppData(data);
  }, [data]);

  // Clock & Reminder Engine (runs every 20 seconds while app is open)
  useEffect(() => {
    const checkReminders = () => {
      const current = new Date();
      setNow(current);

      const firedSet = new Set(data.firedReminders);
      const newlyFired: string[] = [];

      for (const b of data.bookings) {
        if (b.status === BookingStatus.CANCELLED || b.status === BookingStatus.COMPLETED) continue;
        if (!b.reminderMinutes || b.reminderMinutes <= 0) continue;

        const minutesLeft = getMinutesUntil(b, current);
        const key = `${b.id}_${b.date}_${b.pickupTime}_${b.reminderMinutes}`;

        if (minutesLeft <= b.reminderMinutes && minutesLeft >= -5 && !firedSet.has(key)) {
          newlyFired.push(key);
          setActiveReminder({key, booking: b, minutesLeft});

          if (data.settings.soundEnabled) {
            playReminderChime();
          }
          if (data.settings.browserNotificationsEnabled) {
            showBrowserNotification(
              `Course VTC dans ${Math.max(0, minutesLeft)} min`,
              `${b.pickupTime} · ${b.clientName} — ${b.pickupAddress}`,
              key
            );
          }
        }
      }

      if (newlyFired.length > 0) {
        setData((prev) => ({
          ...prev,
          firedReminders: [...prev.firedReminders, ...newlyFired].slice(-200),
        }));
      }
    };

    checkReminders();
    const timer = window.setInterval(checkReminders, 20000);
    return () => window.clearInterval(timer);
  }, [data.bookings, data.firedReminders, data.settings.soundEnabled, data.settings.browserNotificationsEnabled]);

  const conflictsMap = useMemo(() => detectAllConflicts(data.bookings), [data.bookings]);

  const detailBooking = useMemo(
    () => data.bookings.find((b) => b.id === detailBookingId) || null,
    [data.bookings, detailBookingId]
  );

  // Handlers
  const openNewBooking = (
    date?: string,
    time?: string,
    client?: Client | null,
    service?: ServiceType
  ) => {
    setEditingBooking(null);
    setPrefillDate(date || selectedDate);
    setPrefillTime(time);
    setPrefillClient(client || null);
    setPrefillService(service);
    setBookingModalOpen(true);
  };

  const openEditBooking = (booking: Booking) => {
    setDetailBookingId(null);
    setEditingBooking(booking);
    setPrefillClient(null);
    setBookingModalOpen(true);
  };

  const handleSaveBooking = (
    draft: Omit<Booking, 'createdAt' | 'updatedAt'> & {createdAt?: string}
  ) => {
    const stamp = new Date().toISOString();
    setData((prev) => {
      let linkedClientId = draft.clientId;
      let nextClients = prev.clients;

      // Auto-create or update client card if client doesn't exist yet
      if (!linkedClientId) {
        const existingClient = prev.clients.find(
          (c) => c.name.toLowerCase() === draft.clientName.toLowerCase()
        );
        if (existingClient) {
          linkedClientId = existingClient.id;
        } else {
          const newClient: Client = {
            id: `cli-${Date.now()}`,
            name: draft.clientName,
            phone: draft.clientPhone,
            preferredAddress: draft.pickupAddress,
            notes: '',
            createdAt: stamp,
          };
          linkedClientId = newClient.id;
          nextClients = [...prev.clients, newClient];
        }
      }

      const fullBooking: Booking = {
        ...draft,
        clientId: linkedClientId,
        createdAt: draft.createdAt || stamp,
        updatedAt: stamp,
      };

      const exists = prev.bookings.some((b) => b.id === fullBooking.id);
      const nextBookings = exists
        ? prev.bookings.map((b) => (b.id === fullBooking.id ? fullBooking : b))
        : [...prev.bookings, fullBooking];

      return {
        ...prev,
        bookings: nextBookings,
        clients: nextClients,
      };
    });
  };

  const handleDuplicateBooking = (booking: Booking) => {
    const stamp = new Date().toISOString();
    const copy: Booking = {
      ...booking,
      id: `bk-${Date.now()}`,
      status: BookingStatus.UPCOMING,
      createdAt: stamp,
      updatedAt: stamp,
    };
    setData((prev) => ({
      ...prev,
      bookings: [...prev.bookings, copy],
    }));
    setDetailBookingId(copy.id);
  };

  const handleDeleteBooking = (id: string) => {
    setData((prev) => ({
      ...prev,
      bookings: prev.bookings.filter((b) => b.id !== id),
    }));
    setDetailBookingId(null);
  };

  const handleQuickStatus = (id: string, status: BookingStatus) => {
    setData((prev) => ({
      ...prev,
      bookings: prev.bookings.map((b) =>
        b.id === id ? {...b, status, updatedAt: new Date().toISOString()} : b
      ),
    }));
  };

  const handleUpdateNotes = (id: string, notes: string) => {
    setData((prev) => ({
      ...prev,
      bookings: prev.bookings.map((b) =>
        b.id === id ? {...b, notes, updatedAt: new Date().toISOString()} : b
      ),
    }));
  };

  const handleSaveAvailability = (slot: AvailabilitySlot) => {
    setData((prev) => ({
      ...prev,
      availabilities: [...prev.availabilities, slot],
    }));
  };

  const handleDeleteAvailability = (id: string) => {
    setData((prev) => ({
      ...prev,
      availabilities: prev.availabilities.filter((s) => s.id !== id),
    }));
  };

  const handleSaveClient = (client: Client) => {
    setData((prev) => {
      const exists = prev.clients.some((c) => c.id === client.id);
      return {
        ...prev,
        clients: exists
          ? prev.clients.map((c) => (c.id === client.id ? client : c))
          : [...prev.clients, client],
      };
    });
  };

  const handleDeleteClient = (id: string) => {
    setData((prev) => ({
      ...prev,
      clients: prev.clients.filter((c) => c.id !== id),
    }));
  };

  const handleUpdateSettings = (patch: Partial<AppSettings>) => {
    setData((prev) => ({
      ...prev,
      settings: {
        ...prev.settings,
        ...patch,
      },
    }));
  };

  const handleExportJSON = () => {
    const timestamp = exportBackupJSON(data);
    handleUpdateSettings({lastBackupAt: timestamp});
  };

  const handleImportJSON = (text: string): {ok: boolean; message: string} => {
    try {
      const parsed = parseBackupJSON(text);
      setData(parsed);
      return {
        ok: true,
        message: `Sauvegarde restaurée : ${parsed.bookings.length} réservations et ${parsed.clients.length} clients importés.`,
      };
    } catch (err) {
      return {
        ok: false,
        message: err instanceof Error ? err.message : 'Impossible de lire ce fichier de sauvegarde.',
      };
    }
  };

  const handleLoadSampleData = () => {
    const sample = createSampleData();
    setData({
      ...sample,
      settings: {
        ...sample.settings,
        theme: data.settings.theme,
        driver: data.settings.driver.name ? data.settings.driver : sample.settings.driver,
      },
    });
  };

  const handleClearAllData = () => {
    setData((prev) => ({
      ...prev,
      bookings: [],
      clients: [],
      availabilities: [],
      firedReminders: [],
    }));
  };

  const conflictCount = useMemo(() => {
    const today = toISODate(now);
    let n = 0;
    for (const b of data.bookings) {
      if (b.status !== BookingStatus.CANCELLED && b.date >= today && (conflictsMap.get(b.id) || []).length > 0) {
        n++;
      }
    }
    return n;
  }, [data.bookings, conflictsMap, now]);

  return (
    <div className="min-h-screen flex bg-[#F6F8FB] dark:bg-[#070F1F] text-[#0B162C] dark:text-[#F1F5F9]">
      {/* Desktop Sidebar */}
      <aside className="hidden lg:flex lg:flex-col lg:w-64 lg:shrink-0 border-r border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0A1426] sticky top-0 h-screen">
        <div className="flex items-center gap-3 px-5 py-5 border-b border-slate-100 dark:border-slate-800/80">
          <img
            src={LOGO_PATH}
            alt="Logo VTC-PLANNING"
            className="h-11 w-11 rounded-xl object-cover shrink-0 shadow-sm"
            referrerPolicy="no-referrer"
          />
          <div className="min-w-0">
            <p className="font-display text-sm font-extrabold tracking-tight text-slate-900 dark:text-white truncate">
              VTC-PLANNING
            </p>
            <p className="text-[11px] text-slate-500 dark:text-slate-400 truncate">
              Organiser ses journées
            </p>
          </div>
        </div>

        <nav className="flex-1 p-3 space-y-1">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const active = activeView === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setActiveView(item.id)}
                className={`w-full flex items-center justify-between gap-3 rounded-lg px-3 py-2.5 text-sm font-medium transition-colors cursor-pointer whitespace-nowrap ${
                  active
                    ? 'bg-[#0B1938] text-white dark:bg-sky-600'
                    : 'text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800/70'
                }`}
              >
                <span className="flex items-center gap-3">
                  <Icon className="h-4 w-4 shrink-0" />
                  {item.label}
                </span>
                {item.id === 'calendar' && conflictCount > 0 && (
                  <span
                    className={`font-mono text-[11px] font-semibold tabular-nums ${
                      active ? 'text-amber-300' : 'text-rose-600 dark:text-rose-400'
                    }`}
                  >
                    {conflictCount}
                  </span>
                )}
              </button>
            );
          })}
        </nav>

        <div className="p-4 border-t border-slate-100 dark:border-slate-800/80 space-y-3">
          <PWAInstallButton compact />
          <div className="flex items-center justify-between text-xs text-slate-500 dark:text-slate-400">
            <span className="truncate">barbeiroorganizado.online</span>
            <button
              type="button"
              onClick={() =>
                handleUpdateSettings({
                  theme: data.settings.theme === 'dark' ? 'light' : 'dark',
                })
              }
              className="rounded-lg p-1.5 hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-600 dark:text-slate-300 cursor-pointer shrink-0"
              aria-label="Basculer thème clair/sombre"
            >
              {data.settings.theme === 'dark' ? (
                <Sun className="h-4 w-4 text-amber-400" />
              ) : (
                <Moon className="h-4 w-4" />
              )}
            </button>
          </div>
        </div>
      </aside>

      {/* Main Content Area */}
      <div className="flex-1 flex flex-col min-w-0">
        {/* Compact Top Bar */}
        <header className="sticky top-0 z-30 flex items-center justify-between gap-4 border-b border-slate-200 dark:border-slate-800 bg-white/95 dark:bg-[#0A1426]/95 backdrop-blur-md px-4 sm:px-6 h-14 no-print">
          <div className="flex items-center gap-2.5 min-w-0 lg:hidden">
            <img
              src={LOGO_PATH}
              alt="Logo VTC-PLANNING"
              className="h-8 w-8 rounded-lg object-cover shrink-0"
              referrerPolicy="no-referrer"
            />
            <span className="font-display text-sm font-bold text-slate-900 dark:text-white whitespace-nowrap truncate">
              VTC-PLANNING
            </span>
          </div>

          <div className="hidden lg:flex items-center relative w-full max-w-md">
            <Search className="h-4 w-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="search"
              value={globalSearch}
              onChange={(e) => {
                setGlobalSearch(e.target.value);
                if (e.target.value.trim() && activeView !== 'upcoming') {
                  setActiveView('upcoming');
                }
              }}
              placeholder="Recherche rapide d’une réservation..."
              className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 pl-9 pr-3 py-1.5 text-sm text-slate-900 dark:text-white focus:border-sky-500 focus:outline-none"
            />
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() =>
                handleUpdateSettings({
                  theme: data.settings.theme === 'dark' ? 'light' : 'dark',
                })
              }
              className="lg:hidden rounded-lg p-2 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
              aria-label="Basculer thème clair/sombre"
            >
              {data.settings.theme === 'dark' ? (
                <Sun className="h-4 w-4 text-amber-400" />
              ) : (
                <Moon className="h-4 w-4" />
              )}
            </button>
            <button
              type="button"
              onClick={() => openNewBooking(selectedDate)}
              className="inline-flex items-center gap-1.5 rounded-lg bg-[#0B1938] dark:bg-sky-600 px-3 py-2 text-xs font-medium text-white hover:bg-[#132957] dark:hover:bg-sky-500 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Plus className="h-4 w-4" />
              <span className="hidden sm:inline">Ajouter une réservation</span>
              <span className="sm:hidden">Réserver</span>
            </button>
          </div>
        </header>

        {/* Active Reminder Banner */}
        {activeReminder && (
          <div className="bg-sky-600 text-white px-4 sm:px-6 py-3 flex items-center justify-between gap-4 no-print">
            <div className="flex items-center gap-3 min-w-0">
              <Bell className="h-4 w-4 shrink-0" />
              <p className="text-xs sm:text-sm font-medium truncate">
                Rappel course :{' '}
                <strong className="font-mono tabular-nums">{activeReminder.booking.pickupTime}</strong>{' '}
                · {activeReminder.booking.clientName} ({activeReminder.booking.pickupAddress})
              </p>
            </div>
            <div className="flex items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={() => {
                  setDetailBookingId(activeReminder.booking.id);
                  setActiveReminder(null);
                }}
                className="rounded-md bg-white/15 px-2.5 py-1 text-xs font-semibold hover:bg-white/25 cursor-pointer whitespace-nowrap"
              >
                Voir la fiche
              </button>
              <button
                type="button"
                onClick={() => setActiveReminder(null)}
                className="rounded-md p-1 hover:bg-white/15 cursor-pointer"
                aria-label="Fermer le rappel"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
          </div>
        )}

        {/* Main Viewport */}
        <main className="flex-1 px-4 sm:px-6 lg:px-8 py-6 pb-24 lg:pb-10 max-w-7xl w-full mx-auto">
          {activeView === 'dashboard' && (
            <DashboardView
              bookings={data.bookings}
              availabilities={data.availabilities}
              conflictsMap={conflictsMap}
              driver={data.settings.driver}
              now={now}
              onSelectBooking={(b) => setDetailBookingId(b.id)}
              onNewBooking={(d, t, svc) => openNewBooking(d, t, null, svc)}
              onQuickStatus={handleQuickStatus}
              onNavigate={setActiveView}
              onAddAvailability={(d) => {
                setAvailabilityDate(d);
                setAvailabilityModalOpen(true);
              }}
            />
          )}

          {activeView === 'calendar' && (
            <CalendarView
              bookings={data.bookings}
              availabilities={data.availabilities}
              conflictsMap={conflictsMap}
              driver={data.settings.driver}
              selectedDate={selectedDate}
              onChangeDate={setSelectedDate}
              onSelectBooking={(b) => setDetailBookingId(b.id)}
              onNewBooking={(d, t) => openNewBooking(d, t)}
              onAddAvailability={(d) => {
                setAvailabilityDate(d);
                setAvailabilityModalOpen(true);
              }}
              onDeleteAvailability={handleDeleteAvailability}
            />
          )}

          {activeView === 'upcoming' && (
            <UpcomingView
              bookings={data.bookings}
              conflictsMap={conflictsMap}
              driver={data.settings.driver}
              globalSearch={globalSearch}
              onSelectBooking={(b) => setDetailBookingId(b.id)}
              onNewBooking={() => openNewBooking(selectedDate)}
              onQuickStatus={handleQuickStatus}
            />
          )}

          {activeView === 'clients' && (
            <ClientsView
              clients={data.clients}
              bookings={data.bookings}
              onSaveClient={handleSaveClient}
              onDeleteClient={handleDeleteClient}
              onNewBookingForClient={(client) => openNewBooking(selectedDate, undefined, client)}
              onSelectBooking={(b) => setDetailBookingId(b.id)}
            />
          )}

          {activeView === 'settings' && (
            <SettingsView
              data={data}
              onUpdateSettings={handleUpdateSettings}
              onExportJSON={handleExportJSON}
              onImportJSON={handleImportJSON}
              onLoadSampleData={handleLoadSampleData}
              onClearAllData={handleClearAllData}
            />
          )}
        </main>
      </div>

      {/* Mobile Bottom Tab Bar */}
      <nav
        aria-label="Navigation principale mobile"
        className="lg:hidden fixed bottom-0 left-0 right-0 z-40 border-t border-slate-200 dark:border-slate-800 bg-white/95 dark:bg-[#0A1426]/95 backdrop-blur-md pb-safe no-print"
      >
        <div className="grid grid-cols-5 h-16">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const active = activeView === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setActiveView(item.id)}
                className={`flex flex-col items-center justify-center gap-1 min-h-[44px] transition-colors cursor-pointer ${
                  active
                    ? 'text-[#0B1938] dark:text-sky-400 font-semibold'
                    : 'text-slate-500 dark:text-slate-400'
                }`}
              >
                <Icon className="h-5 w-5" />
                <span className="text-[10px] leading-none">{item.shortLabel}</span>
              </button>
            );
          })}
        </div>
      </nav>

      {/* Modals & Drawers */}
      <BookingModal
        isOpen={bookingModalOpen}
        editingBooking={editingBooking}
        prefillDate={prefillDate}
        prefillTime={prefillTime}
        prefillClient={prefillClient}
        prefillService={prefillService}
        existingBookings={data.bookings}
        availabilities={data.availabilities}
        clients={data.clients}
        settings={data.settings}
        onClose={() => setBookingModalOpen(false)}
        onSave={handleSaveBooking}
      />

      <AvailabilityModal
        isOpen={availabilityModalOpen}
        defaultDate={availabilityDate}
        onClose={() => setAvailabilityModalOpen(false)}
        onSave={handleSaveAvailability}
      />

      <BookingDetailDrawer
        booking={detailBooking}
        conflicts={detailBooking ? conflictsMap.get(detailBooking.id) || [] : []}
        onClose={() => setDetailBookingId(null)}
        onEdit={openEditBooking}
        onDuplicate={handleDuplicateBooking}
        onDelete={handleDeleteBooking}
        onChangeStatus={handleQuickStatus}
        onUpdateNotes={handleUpdateNotes}
      />

      <OfflineBanner />
    </div>
  );
}
