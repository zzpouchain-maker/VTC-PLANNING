import {
  Bell,
  Calendar,
  Download,
  FileDown,
  FileSpreadsheet,
  Info,
  Moon,
  RotateCcw,
  ShieldCheck,
  Smartphone,
  Sun,
  Trash2,
  Upload,
  X,
} from 'lucide-react';
import {ChangeEvent, useRef, useState} from 'react';
import {AppData, AppSettings} from '../types';
import {DAYS_FR_FULL, REMINDER_OPTIONS} from '../lib/constants';
import {
  getNotificationPermission,
  playReminderChime,
  requestNotificationPermission,
  showBrowserNotification,
} from '../lib/notifications';
import {downloadICS, exportBookingsCSV, exportPlanningPDF} from '../lib/exports';
import {VTC_MEDIA} from '../lib/media';
import {PWAInstallButton} from './PWAControls';
import {SafeImage} from './SafeImage';

interface SettingsViewProps {
  data: AppData;
  onUpdateSettings: (patch: Partial<AppSettings>) => void;
  onExportJSON: () => void;
  onImportJSON: (text: string) => {ok: boolean; message: string};
  onLoadSampleData: () => void;
  onClearAllData: () => void;
}

export function SettingsView({
  data,
  onUpdateSettings,
  onExportJSON,
  onImportJSON,
  onLoadSampleData,
  onClearAllData,
}: SettingsViewProps) {
  const {settings, bookings} = data;
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [notifStatus, setNotifStatus] = useState(getNotificationPermission());
  const [feedback, setFeedback] = useState<string | null>(null);
  const [confirmClear, setConfirmClear] = useState(false);
  const [showPrivacyModal, setShowPrivacyModal] = useState(false);

  const showTempMessage = (msg: string) => {
    setFeedback(msg);
    setTimeout(() => setFeedback(null), 4000);
  };

  const handleRequestNotifications = async () => {
    const res = await requestNotificationPermission();
    setNotifStatus(res);
    if (res === 'granted') {
      onUpdateSettings({browserNotificationsEnabled: true});
      showBrowserNotification(
        'VTC-PLANNING — Notifications activées',
        'Vous recevrez vos rappels de course lorsque l’application est ouverte.'
      );
      showTempMessage('Notifications navigateur activées avec succès.');
    } else if (res === 'denied') {
      showTempMessage('Autorisation refusée. Activez-la dans les réglages de votre navigateur.');
    } else {
      showTempMessage('Notifications non prises en charge par ce navigateur.');
    }
  };

  const handleTestReminder = () => {
    if (settings.soundEnabled) playReminderChime();
    const sent = showBrowserNotification(
      'Rappel test — VTC-PLANNING',
      'Exemple d’alerte 30 min avant une prise en charge.'
    );
    showTempMessage(
      sent
        ? 'Notification test envoyée.'
        : 'Signal sonore testé (activez les notifications navigateur pour afficher une alerte système).'
    );
  };

  const handleFileImport = (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      const result = onImportJSON(String(reader.result || ''));
      showTempMessage(result.message);
    };
    reader.readAsText(file);
    e.target.value = '';
  };

  const orderedWeekDays = [1, 2, 3, 4, 5, 6, 0]; // Lundi → Dimanche

  return (
    <div className="space-y-6 max-w-4xl">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="font-display text-2xl font-bold text-slate-900 dark:text-white">
            Paramètres et notifications
          </h1>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
            Configuration locale, rappels, disponibilités types, sauvegardes et synchronisation
          </p>
        </div>
        <button
          type="button"
          onClick={() => onUpdateSettings({theme: settings.theme === 'dark' ? 'light' : 'dark'})}
          className="inline-flex items-center gap-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#0E1A30] px-3.5 py-2 text-xs font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 cursor-pointer whitespace-nowrap shrink-0"
        >
          {settings.theme === 'dark' ? (
            <>
              <Sun className="h-4 w-4 text-amber-500" />
              Passer en mode jour
            </>
          ) : (
            <>
              <Moon className="h-4 w-4 text-slate-600" />
              Passer en mode nuit
            </>
          )}
        </button>
      </div>

      {feedback && (
        <div className="rounded-xl border border-sky-200 dark:border-sky-800 bg-sky-50 dark:bg-sky-950/50 px-4 py-3 text-xs font-medium text-sky-900 dark:text-sky-100">
          {feedback}
        </div>
      )}

      {/* Driver profile */}
      <section className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0E1A30] overflow-hidden">
        <div className="relative h-28 overflow-hidden bg-[#071226]">
          <SafeImage
            src={VTC_MEDIA.roadTwilight}
            alt="Route VTC au crépuscule"
            className="absolute inset-0 h-full w-full object-cover"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-[#050E24]/90 via-[#050E24]/50 to-transparent" aria-hidden="true" />
          <div className="relative z-10 flex h-full flex-col justify-end px-5 sm:px-6 pb-4 text-white">
            <h2 className="font-display text-base font-semibold">
              Profil chauffeur (en-tête PDF)
            </h2>
            <p className="text-xs text-slate-200 mt-0.5">
              Ces informations apparaissent sur vos plannings PDF exportés et restent stockées uniquement sur cet appareil.
            </p>
          </div>
        </div>
        <div className="p-5 sm:p-6 space-y-4">

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
              Nom du chauffeur
            </label>
            <input
              type="text"
              value={settings.driver.name}
              onChange={(e) =>
                onUpdateSettings({driver: {...settings.driver, name: e.target.value}})
              }
              placeholder="Ex. Marc Dubois"
              className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-2 text-sm text-slate-900 dark:text-white"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
              Nom commercial / Société
            </label>
            <input
              type="text"
              value={settings.driver.businessName}
              onChange={(e) =>
                onUpdateSettings({driver: {...settings.driver, businessName: e.target.value}})
              }
              placeholder="Ex. VTC-PLANNING"
              className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-2 text-sm text-slate-900 dark:text-white"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
              Téléphone professionnel
            </label>
            <input
              type="tel"
              value={settings.driver.phone}
              onChange={(e) =>
                onUpdateSettings({driver: {...settings.driver, phone: e.target.value}})
              }
              placeholder="06 00 00 00 00"
              className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-2 text-sm font-mono text-slate-900 dark:text-white"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
              Véhicule
            </label>
            <input
              type="text"
              value={settings.driver.vehicle}
              onChange={(e) =>
                onUpdateSettings({driver: {...settings.driver, vehicle: e.target.value}})
              }
              placeholder="Ex. Mercedes Classe E / Berline hybride"
              className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-2 text-sm text-slate-900 dark:text-white"
            />
          </div>
        </div>
        </div>
      </section>

      {/* Defaults & Reminders */}
      <section className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0E1A30] p-5 sm:p-6 space-y-5">
        <div>
          <h2 className="font-display text-base font-semibold text-slate-900 dark:text-white">
            Rappels & temps de battement par défaut
          </h2>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
            Valeurs pré-remplies automatiquement lors de la création d’une réservation.
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div>
            <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
              Durée par défaut (min)
            </label>
            <input
              type="number"
              min={10}
              max={480}
              step={5}
              value={settings.defaultDurationMinutes}
              onChange={(e) =>
                onUpdateSettings({defaultDurationMinutes: Math.max(10, Number(e.target.value) || 45)})
              }
              className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-2 text-sm font-mono tabular-nums text-slate-900 dark:text-white"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
              Battement par défaut (min)
            </label>
            <input
              type="number"
              min={0}
              max={180}
              step={5}
              value={settings.defaultBufferMinutes}
              onChange={(e) =>
                onUpdateSettings({defaultBufferMinutes: Math.max(0, Number(e.target.value) || 0)})
              }
              className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-2 text-sm font-mono tabular-nums text-slate-900 dark:text-white"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
              Rappel avant course
            </label>
            <select
              value={settings.defaultReminderMinutes}
              onChange={(e) => onUpdateSettings({defaultReminderMinutes: Number(e.target.value)})}
              className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-2 text-sm text-slate-900 dark:text-white"
            >
              {REMINDER_OPTIONS.map((o) => (
                <option key={o.value} value={o.value}>
                  {o.label}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-4 border-t border-slate-100 dark:border-slate-800 pt-4">
          <div className="space-y-1">
            <p className="text-sm font-medium text-slate-900 dark:text-white">
              Notifications navigateur :{' '}
              <span
                className={
                  notifStatus === 'granted'
                    ? 'text-emerald-600 dark:text-emerald-400'
                    : notifStatus === 'denied'
                    ? 'text-rose-600 dark:text-rose-400'
                    : 'text-slate-500'
                }
              >
                {notifStatus === 'granted'
                  ? 'Autorisées'
                  : notifStatus === 'denied'
                  ? 'Bloquées'
                  : notifStatus === 'unsupported'
                  ? 'Non disponibles'
                  : 'Non configurées'}
              </span>
            </p>
            <label className="inline-flex items-center gap-2 text-xs text-slate-600 dark:text-slate-300 cursor-pointer">
              <input
                type="checkbox"
                checked={settings.soundEnabled}
                onChange={(e) => onUpdateSettings({soundEnabled: e.target.checked})}
                className="rounded border-slate-300 text-sky-600"
              />
              Jouer un signal sonore doux lors d’un rappel
            </label>
          </div>
          <div className="flex items-center gap-2 flex-wrap">
            {notifStatus !== 'granted' && notifStatus !== 'unsupported' && (
              <button
                type="button"
                onClick={handleRequestNotifications}
                className="inline-flex items-center gap-1.5 rounded-lg bg-[#0B1938] dark:bg-sky-600 px-3.5 py-2 text-xs font-medium text-white hover:bg-[#132957] cursor-pointer"
              >
                <Bell className="h-3.5 w-3.5" />
                Activer les notifications
              </button>
            )}
            <button
              type="button"
              onClick={handleTestReminder}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 dark:border-slate-700 px-3.5 py-2 text-xs font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 cursor-pointer"
            >
              Tester un rappel
            </button>
          </div>
        </div>

        {/* Technical honesty note about closed-browser notifications */}
        <div className="flex items-start gap-2.5 rounded-xl bg-slate-50 dark:bg-slate-900/60 border border-slate-200/80 dark:border-slate-800 p-3.5 text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
          <Info className="h-4 w-4 text-sky-600 dark:text-sky-400 shrink-0 mt-0.5" />
          <p>
            <strong className="text-slate-900 dark:text-white">Rappels fiables sans serveur payant :</strong>{' '}
            les alertes navigateur fonctionnent tant que VTC-PLANNING est ouvert (ou installé en tâche de fond). Pour recevoir une alarme même lorsque le navigateur et le téléphone sont verrouillés, utilisez le bouton <strong>.ICS</strong>, <strong>Google Agenda</strong> ou <strong>Outlook</strong> sur chaque course — l’alarme intégrée (<code>VALARM</code>) est alors prise en charge gratuitement par votre téléphone.
          </p>
        </div>
      </section>

      {/* Weekly typical availability */}
      <section className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0E1A30] p-5 sm:p-6 space-y-4">
        <div>
          <h2 className="font-display text-base font-semibold text-slate-900 dark:text-white">
            Horaires habituels de disponibilité
          </h2>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
            Définissez vos plages types de travail. Vous pouvez aussi ajouter des créneaux libres ou indisponibles ponctuels dans le calendrier.
          </p>
        </div>
        <div className="divide-y divide-slate-100 dark:divide-slate-800">
          {orderedWeekDays.map((dayIndex) => {
            const sched = settings.weeklySchedule[dayIndex] || {
              enabled: true,
              start: '08:00',
              end: '19:00',
            };
            return (
              <div
                key={dayIndex}
                className="flex flex-wrap items-center justify-between gap-3 py-2.5 text-sm"
              >
                <label className="flex items-center gap-2.5 w-36 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={sched.enabled}
                    onChange={(e) =>
                      onUpdateSettings({
                        weeklySchedule: {
                          ...settings.weeklySchedule,
                          [dayIndex]: {...sched, enabled: e.target.checked},
                        },
                      })
                    }
                    className="rounded border-slate-300 text-sky-600"
                  />
                  <span
                    className={`font-medium ${
                      sched.enabled
                        ? 'text-slate-900 dark:text-white'
                        : 'text-slate-400 line-through'
                    }`}
                  >
                    {DAYS_FR_FULL[dayIndex]}
                  </span>
                </label>

                {sched.enabled ? (
                  <div className="flex items-center gap-2 font-mono text-xs">
                    <input
                      type="time"
                      value={sched.start}
                      onChange={(e) =>
                        onUpdateSettings({
                          weeklySchedule: {
                            ...settings.weeklySchedule,
                            [dayIndex]: {...sched, start: e.target.value},
                          },
                        })
                      }
                      className="rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-2.5 py-1.5 text-slate-900 dark:text-white"
                    />
                    <span className="text-slate-400">à</span>
                    <input
                      type="time"
                      value={sched.end}
                      onChange={(e) =>
                        onUpdateSettings({
                          weeklySchedule: {
                            ...settings.weeklySchedule,
                            [dayIndex]: {...sched, end: e.target.value},
                          },
                        })
                      }
                      className="rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-2.5 py-1.5 text-slate-900 dark:text-white"
                    />
                  </div>
                ) : (
                  <span className="text-xs text-slate-400">Repos</span>
                )}
              </div>
            );
          })}
        </div>
      </section>

      {/* Calendar sync & Exports */}
      <section className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0E1A30] p-5 sm:p-6 space-y-4">
        <div>
          <h2 className="font-display text-base font-semibold text-slate-900 dark:text-white">
            Synchronisation externe & exports
          </h2>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
            Compatible Google Agenda, Microsoft Outlook, Apple Calendrier et tableurs — 100 % gratuit, sans frais d’API ni compte requis.
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <button
            type="button"
            onClick={() => downloadICS(bookings, `vtc-planning-complet.ics`)}
            className="inline-flex items-center justify-center gap-2 rounded-lg border border-slate-200 dark:border-slate-700 px-4 py-2.5 text-xs font-medium text-slate-800 dark:text-slate-100 hover:bg-slate-50 dark:hover:bg-slate-800 cursor-pointer"
          >
            <Calendar className="h-4 w-4 text-sky-600" />
            Tout exporter (.ICS)
          </button>
          <button
            type="button"
            onClick={() => exportPlanningPDF(bookings, settings.driver, 'Planning complet VTC-PLANNING')}
            className="inline-flex items-center justify-center gap-2 rounded-lg border border-slate-200 dark:border-slate-700 px-4 py-2.5 text-xs font-medium text-slate-800 dark:text-slate-100 hover:bg-slate-50 dark:hover:bg-slate-800 cursor-pointer"
          >
            <FileDown className="h-4 w-4 text-sky-600" />
            Planning complet (.PDF)
          </button>
          <button
            type="button"
            onClick={() => exportBookingsCSV(bookings)}
            className="inline-flex items-center justify-center gap-2 rounded-lg border border-slate-200 dark:border-slate-700 px-4 py-2.5 text-xs font-medium text-slate-800 dark:text-slate-100 hover:bg-slate-50 dark:hover:bg-slate-800 cursor-pointer"
          >
            <FileSpreadsheet className="h-4 w-4 text-sky-600" />
            Export Excel (.CSV)
          </button>
        </div>
      </section>

      {/* Local Backup & Restore */}
      <section className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0E1A30] p-5 sm:p-6 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <div>
            <h2 className="font-display text-base font-semibold text-slate-900 dark:text-white">
              Base de données locale & sauvegardes
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5 tabular-nums">
              {bookings.length} réservations · {data.clients.length} clients · {data.availabilities.length} disponibilités
              {settings.lastBackupAt
                ? ` · Dernière sauvegarde : ${new Date(settings.lastBackupAt).toLocaleDateString('fr-FR')}`
                : ''}
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={() => {
              onExportJSON();
              showTempMessage('Sauvegarde JSON téléchargée sur votre appareil.');
            }}
            className="inline-flex items-center gap-2 rounded-lg bg-[#0B1938] dark:bg-sky-600 px-4 py-2.5 text-xs font-medium text-white hover:bg-[#132957] cursor-pointer"
          >
            <Download className="h-4 w-4" />
            Sauvegarder mes données (.JSON)
          </button>

          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            className="inline-flex items-center gap-2 rounded-lg border border-slate-300 dark:border-slate-700 px-4 py-2.5 text-xs font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 cursor-pointer"
          >
            <Upload className="h-4 w-4" />
            Restaurer une sauvegarde
          </button>
          <input
            ref={fileInputRef}
            type="file"
            accept="application/json,.json"
            onChange={handleFileImport}
            className="hidden"
          />

          <button
            type="button"
            onClick={() => {
              onLoadSampleData();
              showTempMessage('Données de démonstration rechargées.');
            }}
            className="inline-flex items-center gap-2 rounded-lg border border-slate-200 dark:border-slate-700 px-3.5 py-2.5 text-xs font-medium text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800 cursor-pointer"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            Charger exemples
          </button>

          {confirmClear ? (
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => {
                  onClearAllData();
                  setConfirmClear(false);
                  showTempMessage('Toutes les données locales ont été effacées.');
                }}
                className="rounded-lg bg-rose-600 px-3.5 py-2.5 text-xs font-medium text-white hover:bg-rose-700 cursor-pointer"
              >
                Confirmer l’effacement
              </button>
              <button
                type="button"
                onClick={() => setConfirmClear(false)}
                className="rounded-lg border border-slate-300 dark:border-slate-700 px-3 py-2.5 text-xs font-medium text-slate-700 dark:text-slate-200 cursor-pointer"
              >
                Annuler
              </button>
            </div>
          ) : (
            <button
              type="button"
              onClick={() => setConfirmClear(true)}
              className="inline-flex items-center gap-1.5 rounded-lg px-3 py-2.5 text-xs font-medium text-rose-600 dark:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/50 cursor-pointer"
            >
              <Trash2 className="h-3.5 w-3.5" />
              Tout effacer
            </button>
          )}
        </div>
      </section>

      {/* Install PWA & Autonomous License */}
      <section className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0E1A30] p-5 sm:p-6 space-y-4">
        <div>
          <h2 className="font-display text-base font-semibold text-slate-900 dark:text-white">
            Application autonome & installation
          </h2>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5 leading-relaxed">
            Installez VTC-PLANNING sur votre smartphone ou ordinateur pour un accès rapide hors connexion.
          </p>
        </div>

        <PWAInstallButton />

        <div className="border-t border-slate-100 dark:border-slate-800 pt-4 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs text-slate-500 dark:text-slate-400">
          <span>
            <strong className="text-slate-800 dark:text-slate-200">VTC-PLANNING</strong> · barbeiroorganizado.online
          </span>
          <span>Achat unique 19,90 € · 100 % local, sans abonnement ni frais serveur</span>
        </div>
      </section>

      {/* Google Play Readiness & Privacy */}
      <section className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0E1A30] p-5 sm:p-6 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <div>
            <h2 className="font-display text-base font-semibold text-slate-900 dark:text-white flex items-center gap-2">
              <Smartphone className="h-4 w-4 text-sky-600 dark:text-sky-400" />
              Publication Google Play &amp; Confidentialité
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
              Package Android : <span className="font-mono text-slate-700 dark:text-slate-200">online.barbeiroorganizado.vtcplanning</span> · Mode hors connexion activé
            </p>
          </div>
          <button
            type="button"
            onClick={() => setShowPrivacyModal(true)}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 dark:border-slate-700 px-3 py-2 text-xs font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 cursor-pointer whitespace-nowrap self-start sm:self-auto"
          >
            <ShieldCheck className="h-3.5 w-3.5 text-emerald-600 dark:text-emerald-400" />
            Politique de confidentialité
          </button>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
          <a
            href="/store/play-icon-512x512.png"
            download="vtc-planning-icone-512x512.png"
            className="inline-flex items-center justify-center gap-2 rounded-lg border border-slate-200 dark:border-slate-700 px-3.5 py-2.5 font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800"
          >
            <Download className="h-3.5 w-3.5 text-sky-600" />
            Icône Play Store (512×512)
          </a>
          <a
            href="/store/feature-graphic-1024x500.png"
            download="vtc-planning-banniere-1024x500.png"
            className="inline-flex items-center justify-center gap-2 rounded-lg border border-slate-200 dark:border-slate-700 px-3.5 py-2.5 font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800"
          >
            <Download className="h-3.5 w-3.5 text-sky-600" />
            Bannière Play Store (1024×500)
          </a>
          <a
            href="/confidentialite.html"
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center justify-center gap-2 rounded-lg border border-slate-200 dark:border-slate-700 px-3.5 py-2.5 font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800"
          >
            <ShieldCheck className="h-3.5 w-3.5 text-emerald-600" />
            Page /confidentialite.html
          </a>
        </div>

        <p className="text-xs text-slate-500 dark:text-slate-400 leading-relaxed">
          Tous les fichiers requis (manifeste Android TWA avec captures d’écran et raccourcis, <code className="font-mono">assetlinks.json</code>, politique de confidentialité et configuration <code className="font-mono">capacitor.config.ts</code>) sont prêts pour générer votre fichier <code className="font-mono">.aab</code> sans frais récurrents.
        </p>
      </section>

      {/* In-app Privacy Policy Modal */}
      {showPrivacyModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4 backdrop-blur-sm">
          <div className="w-full max-w-lg max-h-[85vh] flex flex-col rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0E1A30] shadow-2xl overflow-hidden">
            <div className="flex items-center justify-between border-b border-slate-200 dark:border-slate-800 px-5 py-4">
              <h3 className="font-display text-base font-bold text-slate-900 dark:text-white">
                Politique de confidentialité — VTC-PLANNING
              </h3>
              <button
                type="button"
                onClick={() => setShowPrivacyModal(false)}
                className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
                aria-label="Fermer"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <div className="overflow-y-auto p-5 space-y-3 text-xs sm:text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
              <p>
                <strong className="text-slate-900 dark:text-white">Stockage 100 % local :</strong>{' '}
                toutes vos réservations, fiches clients, numéros de téléphone, disponibilités et notes sont stockés exclusivement sur votre appareil. Aucune donnée n’est collectée, vendue ou envoyée sur un serveur tiers.
              </p>
              <p>
                <strong className="text-slate-900 dark:text-white">Aucune publicité ni traceur :</strong>{' '}
                l’application fonctionne sans compte utilisateur, sans suivi analytique et sans publicité.
              </p>
              <p>
                <strong className="text-slate-900 dark:text-white">Autorisations :</strong>{' '}
                les notifications sont uniquement locales avant vos courses ; les boutons Appel, SMS et Maps ouvrent vos applications système à votre demande ; les exports PDF, CSV, .ICS et JSON restent sous votre contrôle.
              </p>
              <p>
                <strong className="text-slate-900 dark:text-white">Suppression :</strong>{' '}
                vous pouvez effacer toutes vos données à tout moment via le bouton « Tout effacer » ci-dessus.
              </p>
            </div>
            <div className="border-t border-slate-200 dark:border-slate-800 px-5 py-3 flex justify-end">
              <button
                type="button"
                onClick={() => setShowPrivacyModal(false)}
                className="rounded-lg bg-[#0B1938] dark:bg-sky-600 px-4 py-2 text-xs font-medium text-white cursor-pointer"
              >
                Fermer
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
