export enum BookingStatus {
  UPCOMING = 'upcoming',
  CONFIRMED = 'confirmed',
  COMPLETED = 'completed',
  CANCELLED = 'cancelled',
}

export enum ServiceType {
  AIRPORT = 'airport',
  STATION = 'station',
  CITY = 'city',
  HOURLY = 'hourly',
  EVENT = 'event',
  LEISURE = 'leisure',
  LONG_DISTANCE = 'long_distance',
  CORPORATE = 'corporate',
}

export type CalendarViewMode = 'day' | 'week' | 'month';

export type ViewId = 'dashboard' | 'calendar' | 'upcoming' | 'clients' | 'settings';

export type ThemeMode = 'light' | 'dark';

export interface Booking {
  id: string;
  clientId?: string;
  clientName: string;
  clientPhone: string;
  date: string; // YYYY-MM-DD
  pickupTime: string; // HH:MM
  durationMinutes: number; // Estimated duration of the ride
  bufferMinutes: number; // Driver-entered buffer/turnaround time after ride
  pickupAddress: string;
  destination: string;
  serviceType: ServiceType;
  price: number; // Euros
  notes: string;
  status: BookingStatus;
  reminderMinutes: number; // 0 = disabled, otherwise minutes before pickup
  createdAt: string;
  updatedAt: string;
}

export interface Client {
  id: string;
  name: string;
  phone: string;
  email?: string;
  company?: string;
  preferredAddress?: string;
  notes: string;
  createdAt: string;
}

export interface AvailabilitySlot {
  id: string;
  date: string; // YYYY-MM-DD
  startTime: string; // HH:MM
  endTime: string; // HH:MM
  type: 'free' | 'unavailable';
  label?: string;
}

export interface DaySchedule {
  enabled: boolean;
  start: string; // HH:MM
  end: string; // HH:MM
}

export interface DriverProfile {
  name: string;
  businessName: string;
  phone: string;
  email: string;
  vehicle: string;
  city: string;
  licenseNumber?: string;
}

export interface AppSettings {
  theme: ThemeMode;
  defaultBufferMinutes: number;
  defaultDurationMinutes: number;
  defaultReminderMinutes: number;
  soundEnabled: boolean;
  browserNotificationsEnabled: boolean;
  weeklySchedule: Record<number, DaySchedule>; // 0 = Dimanche ... 6 = Samedi
  driver: DriverProfile;
  lastBackupAt?: string;
}

export interface AppData {
  version: number;
  bookings: Booking[];
  clients: Client[];
  availabilities: AvailabilitySlot[];
  settings: AppSettings;
  firedReminders: string[]; // `${bookingId}_${date}_${pickupTime}_${reminderMinutes}`
}

export interface BookingConflict {
  bookingId: string;
  otherBookingId: string;
  otherClientName: string;
  otherTime: string;
  kind: 'overlap' | 'tight_buffer';
  gapMinutes: number; // negative if overlap, positive if smaller than required buffer
  requiredBuffer: number;
}
