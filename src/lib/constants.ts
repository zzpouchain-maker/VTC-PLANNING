import {AppData, AppSettings, BookingStatus, ServiceType} from '../types';

export interface ServiceTypeMeta {
  id: ServiceType;
  label: string;
  shortLabel: string;
  hex: string;
  bgClass: string;
  textClass: string;
  borderClass: string;
  dotClass: string;
}

export const SERVICE_TYPES: Record<ServiceType, ServiceTypeMeta> = {
  [ServiceType.AIRPORT]: {
    id: ServiceType.AIRPORT,
    label: 'Transfert aéroport',
    shortLabel: 'Aéroport',
    hex: '#0284C7',
    bgClass: 'bg-sky-50 dark:bg-sky-950/60',
    textClass: 'text-sky-800 dark:text-sky-200',
    borderClass: 'border-sky-200 dark:border-sky-800/80',
    dotClass: 'bg-sky-500',
  },
  [ServiceType.STATION]: {
    id: ServiceType.STATION,
    label: 'Transfert gare',
    shortLabel: 'Gare',
    hex: '#0D9488',
    bgClass: 'bg-teal-50 dark:bg-teal-950/60',
    textClass: 'text-teal-800 dark:text-teal-200',
    borderClass: 'border-teal-200 dark:border-teal-800/80',
    dotClass: 'bg-teal-500',
  },
  [ServiceType.CITY]: {
    id: ServiceType.CITY,
    label: 'Course ville',
    shortLabel: 'Ville',
    hex: '#475569',
    bgClass: 'bg-slate-100 dark:bg-slate-800/70',
    textClass: 'text-slate-800 dark:text-slate-200',
    borderClass: 'border-slate-200 dark:border-slate-700',
    dotClass: 'bg-slate-500',
  },
  [ServiceType.HOURLY]: {
    id: ServiceType.HOURLY,
    label: 'Mise à disposition',
    shortLabel: 'MAD',
    hex: '#7C3AED',
    bgClass: 'bg-violet-50 dark:bg-violet-950/60',
    textClass: 'text-violet-800 dark:text-violet-200',
    borderClass: 'border-violet-200 dark:border-violet-800/80',
    dotClass: 'bg-violet-500',
  },
  [ServiceType.EVENT]: {
    id: ServiceType.EVENT,
    label: 'Événement / Mariage',
    shortLabel: 'Événement',
    hex: '#D97706',
    bgClass: 'bg-amber-50 dark:bg-amber-950/60',
    textClass: 'text-amber-900 dark:text-amber-200',
    borderClass: 'border-amber-200 dark:border-amber-800/80',
    dotClass: 'bg-amber-500',
  },
  [ServiceType.LEISURE]: {
    id: ServiceType.LEISURE,
    label: 'Loisirs / Sorties',
    shortLabel: 'Loisirs',
    hex: '#EA580C',
    bgClass: 'bg-orange-50 dark:bg-orange-950/60',
    textClass: 'text-orange-900 dark:text-orange-200',
    borderClass: 'border-orange-200 dark:border-orange-800/80',
    dotClass: 'bg-orange-500',
  },
  [ServiceType.LONG_DISTANCE]: {
    id: ServiceType.LONG_DISTANCE,
    label: 'Longue distance',
    shortLabel: 'Longue dist.',
    hex: '#2563EB',
    bgClass: 'bg-blue-50 dark:bg-blue-950/60',
    textClass: 'text-blue-800 dark:text-blue-200',
    borderClass: 'border-blue-200 dark:border-blue-800/80',
    dotClass: 'bg-blue-600',
  },
  [ServiceType.CORPORATE]: {
    id: ServiceType.CORPORATE,
    label: 'Client entreprise',
    shortLabel: 'Entreprise',
    hex: '#0F766E',
    bgClass: 'bg-emerald-50 dark:bg-emerald-950/60',
    textClass: 'text-emerald-800 dark:text-emerald-200',
    borderClass: 'border-emerald-200 dark:border-emerald-800/80',
    dotClass: 'bg-emerald-600',
  },
};

export const SERVICE_TYPE_LIST: ServiceTypeMeta[] = Object.values(SERVICE_TYPES);

export interface StatusMeta {
  id: BookingStatus;
  label: string;
  textClass: string;
  dotClass: string;
  subtleBg: string;
}

export const BOOKING_STATUSES: Record<BookingStatus, StatusMeta> = {
  [BookingStatus.UPCOMING]: {
    id: BookingStatus.UPCOMING,
    label: 'À venir',
    textClass: 'text-sky-700 dark:text-sky-300',
    dotClass: 'bg-sky-500',
    subtleBg: 'bg-sky-50 dark:bg-sky-950/50',
  },
  [BookingStatus.CONFIRMED]: {
    id: BookingStatus.CONFIRMED,
    label: 'Confirmé',
    textClass: 'text-emerald-700 dark:text-emerald-300',
    dotClass: 'bg-emerald-500',
    subtleBg: 'bg-emerald-50 dark:bg-emerald-950/50',
  },
  [BookingStatus.COMPLETED]: {
    id: BookingStatus.COMPLETED,
    label: 'Terminé',
    textClass: 'text-slate-600 dark:text-slate-300',
    dotClass: 'bg-slate-400',
    subtleBg: 'bg-slate-100 dark:bg-slate-800/60',
  },
  [BookingStatus.CANCELLED]: {
    id: BookingStatus.CANCELLED,
    label: 'Annulé',
    textClass: 'text-rose-700 dark:text-rose-300',
    dotClass: 'bg-rose-500',
    subtleBg: 'bg-rose-50 dark:bg-rose-950/50',
  },
};

export const BOOKING_STATUS_LIST: StatusMeta[] = Object.values(BOOKING_STATUSES);

export const REMINDER_OPTIONS = [
  {value: 0, label: 'Désactivé'},
  {value: 10, label: '10 min avant'},
  {value: 15, label: '15 min avant'},
  {value: 30, label: '30 min avant'},
  {value: 60, label: '1 heure avant'},
  {value: 120, label: '2 heures avant'},
  {value: 1440, label: 'La veille (24h)'},
];

export const DAYS_FR_SHORT = ['Dim', 'Lun', 'Mar', 'Mer', 'Jeu', 'Ven', 'Sam'];
export const DAYS_FR_FULL = ['Dimanche', 'Lundi', 'Mardi', 'Mercredi', 'Jeudi', 'Vendredi', 'Samedi'];
export const MONTHS_FR = [
  'Janvier',
  'Février',
  'Mars',
  'Avril',
  'Mai',
  'Juin',
  'Juillet',
  'Août',
  'Septembre',
  'Octobre',
  'Novembre',
  'Décembre',
];

export const DEFAULT_SETTINGS: AppSettings = {
  theme: 'light',
  defaultBufferMinutes: 15,
  defaultDurationMinutes: 45,
  defaultReminderMinutes: 30,
  soundEnabled: true,
  browserNotificationsEnabled: false,
  weeklySchedule: {
    1: {enabled: true, start: '06:30', end: '21:00'},
    2: {enabled: true, start: '06:30', end: '21:00'},
    3: {enabled: true, start: '06:30', end: '21:00'},
    4: {enabled: true, start: '06:30', end: '21:00'},
    5: {enabled: true, start: '06:30', end: '22:00'},
    6: {enabled: true, start: '08:00', end: '23:00'},
    0: {enabled: false, start: '09:00', end: '18:00'},
  },
  driver: {
    name: '',
    businessName: 'VTC-PLANNING',
    phone: '',
    email: '',
    vehicle: 'Berline hybride',
    city: '',
    licenseNumber: '',
  },
};

function offsetDateISO(daysFromToday: number): string {
  const d = new Date();
  d.setDate(d.getDate() + daysFromToday);
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

export function createSampleData(): AppData {
  const nowIso = new Date().toISOString();
  const today = offsetDateISO(0);
  const tomorrow = offsetDateISO(1);
  const inTwoDays = offsetDateISO(2);
  const inThreeDays = offsetDateISO(3);
  const yesterday = offsetDateISO(-1);

  const clients = [
    {
      id: 'cli-1',
      name: 'Claire Moreau',
      phone: '06 42 18 90 34',
      email: 'claire.moreau@horizon-conseil.fr',
      company: 'Horizon Conseil',
      preferredAddress: '18 Avenue Montaigne, Paris 8e',
      notes: 'Voyage fréquemment vers CDG Terminal 2E. Facture mensuelle souhaitée.',
      createdAt: nowIso,
    },
    {
      id: 'cli-2',
      name: 'Julien Lefèvre',
      phone: '06 71 04 55 19',
      email: 'j.lefevre@atelier-nord.fr',
      company: 'Atelier Nord',
      preferredAddress: 'Gare de Lyon, Hall 1',
      notes: '2 valises cabine en général. Apprécie le silence durant le trajet.',
      createdAt: nowIso,
    },
    {
      id: 'cli-3',
      name: 'Nadia Benali',
      phone: '07 82 33 14 70',
      email: 'nadia.benali@email.fr',
      company: '',
      preferredAddress: '45 Rue de Rivoli, Paris 4e',
      notes: 'Siège enfant requis (groupe 2/3) lorsqu’elle voyage en famille.',
      createdAt: nowIso,
    },
    {
      id: 'cli-4',
      name: 'Laurent Girard',
      phone: '06 15 67 28 42',
      email: 'lgirard@maison-girard.com',
      company: 'Maison Girard',
      preferredAddress: 'Hôtel Le Bristol, Rue du Faubourg Saint-Honoré',
      notes: 'Client VIP événementiel. Tenue de ville exigée.',
      createdAt: nowIso,
    },
  ];

  const bookings = [
    {
      id: 'bk-1',
      clientId: 'cli-1',
      clientName: 'Claire Moreau',
      clientPhone: '06 42 18 90 34',
      date: today,
      pickupTime: '08:15',
      durationMinutes: 55,
      bufferMinutes: 20,
      pickupAddress: '18 Avenue Montaigne, Paris 8e',
      destination: 'Aéroport Paris-CDG, Terminal 2E',
      serviceType: ServiceType.AIRPORT,
      price: 85,
      notes: 'Vol AF1120 — Pancarte nominative non nécessaire, attente devant le porche.',
      status: BookingStatus.CONFIRMED,
      reminderMinutes: 30,
      createdAt: nowIso,
      updatedAt: nowIso,
    },
    {
      id: 'bk-2',
      clientId: 'cli-2',
      clientName: 'Julien Lefèvre',
      clientPhone: '06 71 04 55 19',
      date: today,
      pickupTime: '11:00',
      durationMinutes: 35,
      bufferMinutes: 15,
      pickupAddress: 'Gare de Lyon, Sortie Cour de l’Horloge',
      destination: '24 Rue du Quatre-Septembre, Paris 2e',
      serviceType: ServiceType.STATION,
      price: 45,
      notes: 'TGV INOUI 6612 en provenance de Lyon Part-Dieu.',
      status: BookingStatus.CONFIRMED,
      reminderMinutes: 30,
      createdAt: nowIso,
      updatedAt: nowIso,
    },
    {
      id: 'bk-3',
      clientId: 'cli-3',
      clientName: 'Nadia Benali',
      clientPhone: '07 82 33 14 70',
      date: today,
      pickupTime: '14:30',
      durationMinutes: 45,
      bufferMinutes: 20,
      pickupAddress: '45 Rue de Rivoli, Paris 4e',
      destination: 'Aéroport d’Orly, Terminal 3',
      serviceType: ServiceType.AIRPORT,
      price: 68,
      notes: 'Prévoir siège enfant (groupe 2/3) + 2 grandes valises.',
      status: BookingStatus.UPCOMING,
      reminderMinutes: 30,
      createdAt: nowIso,
      updatedAt: nowIso,
    },
    {
      id: 'bk-4',
      clientId: 'cli-4',
      clientName: 'Laurent Girard',
      clientPhone: '06 15 67 28 42',
      date: today,
      pickupTime: '18:00',
      durationMinutes: 120,
      bufferMinutes: 20,
      pickupAddress: 'Hôtel Le Bristol, Paris 8e',
      destination: 'Palais des Congrès & retour Paris 8e',
      serviceType: ServiceType.HOURLY,
      price: 190,
      notes: 'Mise à disposition 2 heures pour soirée professionnelle.',
      status: BookingStatus.CONFIRMED,
      reminderMinutes: 60,
      createdAt: nowIso,
      updatedAt: nowIso,
    },
    {
      id: 'bk-5',
      clientId: 'cli-1',
      clientName: 'Claire Moreau',
      clientPhone: '06 42 18 90 34',
      date: tomorrow,
      pickupTime: '09:30',
      durationMinutes: 40,
      bufferMinutes: 15,
      pickupAddress: 'La Défense, Tour First',
      destination: 'Gare du Nord, Accès Dépose-Minute',
      serviceType: ServiceType.CORPORATE,
      price: 58,
      notes: 'Eurostar 11h13 vers Londres.',
      status: BookingStatus.CONFIRMED,
      reminderMinutes: 30,
      createdAt: nowIso,
      updatedAt: nowIso,
    },
    {
      id: 'bk-6',
      clientId: 'cli-4',
      clientName: 'Laurent Girard',
      clientPhone: '06 15 67 28 42',
      date: tomorrow,
      pickupTime: '16:00',
      durationMinutes: 95,
      bufferMinutes: 30,
      pickupAddress: 'Paris 8e, Place de la Concorde',
      destination: 'Château de Chantilly',
      serviceType: ServiceType.LONG_DISTANCE,
      price: 165,
      notes: 'Trajet aller simple. Retour prévu par le client en fin de soirée.',
      status: BookingStatus.UPCOMING,
      reminderMinutes: 60,
      createdAt: nowIso,
      updatedAt: nowIso,
    },
    {
      id: 'bk-7',
      clientId: 'cli-3',
      clientName: 'Nadia Benali',
      clientPhone: '07 82 33 14 70',
      date: inTwoDays,
      pickupTime: '13:15',
      durationMinutes: 180,
      bufferMinutes: 20,
      pickupAddress: 'Mairie du 16e arrondissement',
      destination: 'Domaine des Roses, Yvelines',
      serviceType: ServiceType.EVENT,
      price: 290,
      notes: 'Mariage — Décoration ruban blanc sur les rétroviseurs fournie.',
      status: BookingStatus.CONFIRMED,
      reminderMinutes: 60,
      createdAt: nowIso,
      updatedAt: nowIso,
    },
    {
      id: 'bk-8',
      clientId: 'cli-2',
      clientName: 'Julien Lefèvre',
      clientPhone: '06 71 04 55 19',
      date: inThreeDays,
      pickupTime: '10:00',
      durationMinutes: 30,
      bufferMinutes: 15,
      pickupAddress: 'Boulogne-Billancourt, Avenue Jean Jaurès',
      destination: 'Place de l’Étoile, Paris 17e',
      serviceType: ServiceType.CITY,
      price: 38,
      notes: 'Rendez-vous client à 10h45.',
      status: BookingStatus.UPCOMING,
      reminderMinutes: 15,
      createdAt: nowIso,
      updatedAt: nowIso,
    },
    {
      id: 'bk-9',
      clientId: 'cli-1',
      clientName: 'Claire Moreau',
      clientPhone: '06 42 18 90 34',
      date: yesterday,
      pickupTime: '17:30',
      durationMinutes: 50,
      bufferMinutes: 15,
      pickupAddress: 'Aéroport Paris-CDG, Terminal 2F',
      destination: '18 Avenue Montaigne, Paris 8e',
      serviceType: ServiceType.AIRPORT,
      price: 85,
      notes: 'Payé par carte à bord — facture envoyée.',
      status: BookingStatus.COMPLETED,
      reminderMinutes: 30,
      createdAt: nowIso,
      updatedAt: nowIso,
    },
    {
      id: 'bk-10',
      clientId: 'cli-3',
      clientName: 'Nadia Benali',
      clientPhone: '07 82 33 14 70',
      date: inTwoDays,
      pickupTime: '19:30',
      durationMinutes: 60,
      bufferMinutes: 15,
      pickupAddress: '45 Rue de Rivoli, Paris 4e',
      destination: 'Théâtre du Châtelet & Restaurant bords de Seine',
      serviceType: ServiceType.LEISURE,
      price: 55,
      notes: 'Sortie soirée spectacle — possibilité de retour vers 23h00.',
      status: BookingStatus.UPCOMING,
      reminderMinutes: 30,
      createdAt: nowIso,
      updatedAt: nowIso,
    },
  ];

  const availabilities = [
    {
      id: 'av-1',
      date: today,
      startTime: '12:00',
      endTime: '14:00',
      type: 'free' as const,
      label: 'Créneau libre midi',
    },
    {
      id: 'av-2',
      date: tomorrow,
      startTime: '11:30',
      endTime: '15:00',
      type: 'free' as const,
      label: 'Disponible après-midi',
    },
    {
      id: 'av-3',
      date: inTwoDays,
      startTime: '08:00',
      endTime: '12:00',
      type: 'unavailable' as const,
      label: 'Révision véhicule',
    },
  ];

  return {
    version: 1,
    bookings,
    clients,
    availabilities,
    settings: DEFAULT_SETTINGS,
    firedReminders: [],
  };
}
