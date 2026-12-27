import {AppData, AppSettings} from '../types';
import {createSampleData, DEFAULT_SETTINGS} from './constants';

const STORAGE_KEY = 'vtc_planning_data_v1';

export function loadAppData(): AppData {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) {
      const sample = createSampleData();
      saveAppData(sample);
      return sample;
    }
    const parsed = JSON.parse(raw) as Partial<AppData>;
    const mergedSettings: AppSettings = {
      ...DEFAULT_SETTINGS,
      ...(parsed.settings || {}),
      driver: {
        ...DEFAULT_SETTINGS.driver,
        ...(parsed.settings?.driver || {}),
      },
      weeklySchedule: {
        ...DEFAULT_SETTINGS.weeklySchedule,
        ...(parsed.settings?.weeklySchedule || {}),
      },
    };
    return {
      version: parsed.version || 1,
      bookings: Array.isArray(parsed.bookings) ? parsed.bookings : [],
      clients: Array.isArray(parsed.clients) ? parsed.clients : [],
      availabilities: Array.isArray(parsed.availabilities) ? parsed.availabilities : [],
      settings: mergedSettings,
      firedReminders: Array.isArray(parsed.firedReminders) ? parsed.firedReminders : [],
    };
  } catch {
    return createSampleData();
  }
}

export function saveAppData(data: AppData): void {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
  } catch {
    // Storage quota full or blocked — fail silently without crashing
  }
}

export function exportBackupJSON(data: AppData): string {
  const payload = JSON.stringify(data, null, 2);
  const blob = new Blob([payload], {type: 'application/json;charset=utf-8'});
  const url = URL.createObjectURL(blob);
  const stamp = new Date().toISOString().slice(0, 10);
  const a = document.createElement('a');
  a.href = url;
  a.download = `vtc-planning-sauvegarde-${stamp}.json`;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
  return new Date().toISOString();
}

export function parseBackupJSON(text: string): AppData {
  const parsed = JSON.parse(text) as Partial<AppData>;
  if (!parsed || typeof parsed !== 'object' || !Array.isArray(parsed.bookings)) {
    throw new Error('Format de sauvegarde invalide (liste de réservations introuvable).');
  }
  return {
    version: parsed.version || 1,
    bookings: parsed.bookings,
    clients: Array.isArray(parsed.clients) ? parsed.clients : [],
    availabilities: Array.isArray(parsed.availabilities) ? parsed.availabilities : [],
    settings: {
      ...DEFAULT_SETTINGS,
      ...(parsed.settings || {}),
      driver: {
        ...DEFAULT_SETTINGS.driver,
        ...(parsed.settings?.driver || {}),
      },
      weeklySchedule: {
        ...DEFAULT_SETTINGS.weeklySchedule,
        ...(parsed.settings?.weeklySchedule || {}),
      },
    },
    firedReminders: Array.isArray(parsed.firedReminders) ? parsed.firedReminders : [],
  };
}
